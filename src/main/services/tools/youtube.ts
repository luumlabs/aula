// Solo datos abiertos del HTML. Nunca se evalúa el JavaScript del sitio ni se carga su reproductor.
import { isJSONObject as obj } from '@engine/base/json'
import type { PublicHit } from '@shared/ipc/search'

const str = (x: unknown) => typeof x === 'string' ? x : ''
const arr = (x: unknown) => Array.isArray(x) ? x as unknown[] : []
const field = (x: unknown, key: string): unknown => obj(x) ? x[key] : undefined
const label = (x: unknown) => str(field(x, 'simpleText')) || arr(field(x, 'runs')).map(r => str(field(r, 'text'))).join('')

function embedded(html: string, marker: RegExp): unknown {
  const match = marker.exec(html)
  if (!match) return
  const start = match.index + match[0].length - 1
  let depth = 0, quoted = false
  for (let i = start; i < html.length; i++) {
    const c = html[i]
    if (quoted && c === '\\') { i++; continue }
    if (c === '"') quoted = !quoted
    if (quoted) continue
    if (c === '{') depth++
    if (c === '}' && --depth === 0) {
      try { return JSON.parse(html.slice(start, i + 1)) } catch { return }
    }
  }
}

export function videoListings(html: string, limit: number): PublicHit[] {
  const data = embedded(html, /(?:var\s+)?ytInitialData\s*=\s*\{/)
  if (!obj(data)) throw new Error('YouTube search unavailable')
  const hits: PublicHit[] = []
  const seen = new Set<string>()
  const visit = (node: unknown, depth: number): void => {
    if (depth > 32 || hits.length >= limit) return
    if (Array.isArray(node)) { for (const n of node) visit(n, depth + 1); return }
    if (!obj(node)) return
    const video = node.videoRenderer
    if (obj(video)) {
      const id = str(video.videoId)
      const title = label(video.title)
      if (!/^[\w-]{11}$/.test(id) || !title || seen.has(id)) return
      seen.add(id)
      hits.push({ kind: 'video', title, url: 'https://www.youtube.com/watch?v=' + id, duration: label(video.lengthText),
        author: label(video.ownerText) || label(video.longBylineText),
        snippet: label(field(arr(video.detailedMetadataSnippets)[0], 'snippetText')) || label(video.descriptionSnippet) })
      return
    }
    for (const [key, v] of Object.entries(node)) if (!/promoted|adSlot|sponsored/i.test(key)) visit(v, depth + 1)
  }
  visit(data.contents, 0)
  return hits
}

export function captionText(raw: string): string {
  const data: unknown = JSON.parse(raw)
  const lines: string[] = []
  let length = 0
  for (const event of arr(field(data, 'events'))) {
    const ms = field(event, 'tStartMs')
    if (typeof ms !== 'number' || !Number.isFinite(ms) || ms < 0) continue
    const text = arr(field(event, 'segs')).map(s => str(field(s, 'utf8'))).join('').replace(/\s+/g, ' ').trim()
    if (!text) continue
    const seconds = Math.floor(ms / 1000)
    const line = '[' + Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0') + '] ' + text
    lines.push(line)
    length += line.length
    if (length > 24000) break
  }
  return lines.join('\n')
}

export async function videoText(html: string, id: string, getCaptions: (url: string) => Promise<string>, signal?: AbortSignal): Promise<string> {
  const player = embedded(html, /(?:var\s+)?ytInitialPlayerResponse\s*=\s*\{/)
  const video = field(player, 'videoDetails')
  if (!obj(video) || video.videoId !== id || !str(video.title)) throw new Error('YouTube video unavailable. Do not infer its contents.')
  const head = 'YouTube · ' + str(video.title) + '\nChannel: ' + str(video.author)
  const tracks = arr(field(field(field(player, 'captions'), 'playerCaptionsTracklistRenderer'), 'captionTracks'))
  const track = tracks.find(x => field(x, 'kind') !== 'asr') ?? tracks[0]
  const raw = str(field(track, 'baseUrl'))
  if (raw) {
    try {
      const url = new URL(raw)
      if (url.origin === 'https://www.youtube.com' && !url.username && !url.password && url.pathname === '/api/timedtext' &&
          url.searchParams.get('v') === id && url.searchParams.getAll('v').length === 1) {
        url.searchParams.set('fmt', 'json3')
        const captions = captionText(await getCaptions(url.href))
        if (captions) return head + '\nPublic captions (' + str(field(track, 'languageCode')) + (field(track, 'kind') === 'asr' ? ', auto-generated' : '') + ') [minutes:seconds]\n' + captions
      }
    } catch { signal?.throwIfAborted() }
  }
  return head + '\nDESCRIPTION ONLY. No transcript was available. Do not describe the video as watched or quote its speech.\n' + str(video.shortDescription).slice(0, 6000)
}
