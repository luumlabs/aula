import { lstat, readFile, readdir } from 'node:fs/promises'
import { join } from 'node:path'
import { setImmediate as yieldToIO } from 'node:timers/promises'
import { foldPlain } from '@engine/assistant/fold'
import { previewMath } from '@engine/assistant/previewMath'
import { replyText } from '@engine/assistant/visibleReply'
import { redactSecrets } from '@engine/assistant/text'
import { CHAT_HISTORY_PAGE, CHAT_HISTORY_QUERY, type ChatHistoryHit, type ChatHistoryLine, type ChatHistoryPage } from '@shared/assistant/historySearch'
import { UPDATES_THREAD } from '@shared/automations/types'
import type { AssistantStore } from './store'

type Row = Record<string, unknown>
const row = (raw: unknown): raw is Row => !!raw && typeof raw === 'object' && !Array.isArray(raw)
const privateRow = (r: Row) => !!(r.hidden || r.internal || r.incognito || r.private)
const compact = (text: string) => text.replace(/\s+/g, ' ').trim().normalize('NFC')

/** Lista cerrada antes del decodificador tolerante, que convierte roles desconocidos en assistant. */
function visible(raw: unknown): (ChatHistoryLine & { id: string }) | undefined {
  if (!row(raw) || privateRow(raw) || raw.origin || raw.failed || raw.turnRootID || raw.toolCallId || raw.toolName || (raw.role !== 'user' && raw.role !== 'assistant') ||
      typeof raw.id !== 'string' || !raw.id || raw.id.length > 100 || typeof raw.text !== 'string') return
  let text = raw.text
  if (raw.role === 'assistant') text = replyText(text)
  else if (row(raw.context)) {
    const marked = raw.context.markedFigure
    if (row(marked) && typeof marked.studentText === 'string') text = marked.studentText
    else if (raw.context.blockID || marked) return
  }
  text = compact(previewMath(redactSecrets(text).text))
  if (text) return { id: raw.id, role: raw.role, text }
}

function slice(text: string, start: number, end: number): string {
  if (start > 0 && /[\uDC00-\uDFFF]/.test(text[start])) start--
  if (end < text.length && /[\uDC00-\uDFFF]/.test(text[end])) end++
  return (start > 0 ? '…' : '') + text.slice(start, end) + (end < text.length ? '…' : '')
}

function context(line: ChatHistoryLine): ChatHistoryLine {
  return { role: line.role, text: slice(line.text, 0, 180) }
}

/** El pliegue puede cambiar posiciones (p. ej. ligaduras). La coincidencia conserva las grafías del mensaje. */
function excerpt(text: string, needle: string): Pick<ChatHistoryHit, 'before' | 'match' | 'after'> | undefined {
  const folded = foldPlain(text)
  const at = folded.indexOf(needle)
  if (at < 0) return
  let start = at
  let end = at + needle.length
  if (folded.length !== text.length) {
    let pos = 0
    start = end = 0
    for (const ch of text) {
      const width = foldPlain(ch).length
      if (pos >= at + needle.length && width) break
      end += ch.length
      pos += width
      if (pos <= at) start = end
    }
  }
  return {
    before: slice(text.slice(0, start), Math.max(0, start - 72), start),
    match: slice(text.slice(start, end), 0, CHAT_HISTORY_QUERY * 2),
    after: slice(text.slice(end), 0, 110)
  }
}

interface Entry { path: string; stamp: string; time: number }

async function entry(path: string): Promise<Entry | undefined> {
  try {
    const info = await lstat(path, { bigint: true })
    if (info.isFile()) return { path, time: Number(info.mtimeMs), stamp: [info.ino, info.size, info.mtimeNs, info.ctimeNs].join(':') }
  } catch { /* Ya se borró. */ }
}

/** Solo ficheros actuales del chat general, nunca el índice, los respaldos, los borradores ni los chats del tutor. */
async function files(store: AssistantStore, signal?: AbortSignal): Promise<Entry[]> {
  let names: string[]
  try { names = await readdir(store.threadsDirectory) } catch (err) {
    if ((err as NodeJS.ErrnoException).code === 'ENOENT') return []
    throw err
  }
  const result: Entry[] = []
  for (let i = 0; i < names.length; i += 32) {
    if (signal?.aborted) return []
    const page = names.slice(i, i + 32).filter((name) => !name.startsWith('.') && name.endsWith('.json'))
    for (const file of await Promise.all(page.map((name) => entry(join(store.threadsDirectory, name))))) if (file) result.push(file)
  }
  return result.sort((a, b) => b.time - a.time || a.path.localeCompare(b.path))
}

/** Se lee un solo hilo cada vez. También en conversaciones largas se cede el turno para atender IPC o cancelar. */
export async function searchHistory(store: AssistantStore, query: string, offset = 0, signal?: AbortSignal): Promise<ChatHistoryPage> {
  const empty = { hits: [], more: false }
  if (signal?.aborted || store.courseID || query.length > CHAT_HISTORY_QUERY || !Number.isSafeInteger(offset) || offset < 0) return empty
  const needle = foldPlain(compact(previewMath(query)))
  if (!needle || /\p{Surrogate}/u.test(needle)) return empty
  const matches: { file: Entry; hit: ChatHistoryHit }[] = []
  const add = (file: Entry, hit: ChatHistoryHit) => {
    if (offset > 0) offset--
    else matches.push({ file, hit })
  }
  for (const file of await files(store, signal)) {
    if (signal?.aborted) return empty
    let data: unknown
    try { data = JSON.parse(await readFile(file.path, { encoding: 'utf8', signal })) } catch { continue }
    if (!row(data) || privateRow(data) || data.courseID || typeof data.id !== 'string' || !data.id || data.id.length > 100 ||
        store.path(data.id) !== file.path || data.id === UPDATES_THREAD || !Array.isArray(data.messages)) continue
    const threadId = data.id
    const title = typeof data.title === 'string' ? compact(previewMath(redactSecrets(data.title).text)) : ''
    let next: ChatHistoryLine | undefined
    let pending: ChatHistoryHit | undefined
    let found = false
    let budget = 0
    for (let i = data.messages.length - 1; i >= 0; i--) {
      if (budget > 80_000 || i % 128 === 0) {
        await yieldToIO()
        if (signal?.aborted) return empty
        budget = 0
      }
      const raw: unknown = data.messages[i]
      const line = visible(raw)
      if (!line) continue
      budget += line.text.length
      if (pending) { pending.previous = context(line); pending = undefined }
      const fragment = excerpt(line.text, needle)
      if (fragment) {
        found = true
        const date = row(raw) && typeof raw.date === 'string' ? Date.parse(raw.date) : NaN
        pending = {
          threadId, messageId: line.id, role: line.role, ...fragment, ...(next ? { next } : {}),
          ...(title ? { threadTitle: slice(title, 0, 120) } : {}),
          ...(Number.isFinite(date) ? { date: new Date(date).toISOString() } : {})
        }
        add(file, pending)
        if (matches.length > CHAT_HISTORY_PAGE) break
      }
      next = context(line)
    }
    if (!found && title) {
      const fragment = excerpt(title, needle)
      if (fragment) add(file, { threadId, role: 'title', ...fragment })
    }
    if (matches.length > CHAT_HISTORY_PAGE) break
  }
  // Una búsqueda larga puede coincidir con una edición o un borrado. No devolver fragmentos que ya no existen.
  const fresh = new Set<Entry>()
  await Promise.all([...new Set(matches.map((m) => m.file))].map(async (file) => {
    if ((await entry(file.path))?.stamp === file.stamp) fresh.add(file)
  }))
  if (signal?.aborted) return empty
  const hits = matches.filter((m) => fresh.has(m.file)).map((m) => m.hit)
  return { hits: hits.slice(0, CHAT_HISTORY_PAGE), more: hits.length > CHAT_HISTORY_PAGE }
}
