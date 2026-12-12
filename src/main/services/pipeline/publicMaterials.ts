// Un resultado temporal es una autorización opaca para importar esa fuente concreta.
// No se aceptan rutas, fichas de autor ni licencias proporcionadas por el cliente.
import { randomUUID } from 'node:crypto'
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { assetCredit, imageSize } from '@engine/content'
import type { PublicHit, SearchPage } from '@shared/ipc/search'
import type { ImageResult, WebAccess } from '../tools/context'
import { courseImages, thumbnailURL, usablePicture } from '../tools/courseImages'
import { imageKind, MAX_IMAGE_BYTES } from '../tools/media'
import { queryIssue } from '../tools/searchChannels'
import { ingestText, saveIngestedSource } from '../ingest'

export interface PublicMaterial {
  title: string
  url: string
  image?: ImageResult
  video?: boolean
}

const pending = new Map<string, { at: number; source: PublicMaterial }>()
function remember(source: PublicMaterial): string {
  const key = randomUUID()
  if (pending.size >= 240) pending.delete(pending.keys().next().value!)
  pending.set(key, { source, at: Date.now() })
  return key
}

export function selectedMaterials(keys: string[]): PublicMaterial[] | null {
  if (!Array.isArray(keys) || !keys.length || keys.length > 5 || new Set(keys).size !== keys.length) return null
  const out: PublicMaterial[] = []
  for (const key of keys) {
    const row = pending.get(key)
    if (!row || Date.now() - row.at > 30 * 60_000) return null
    if (!out.some(x => x.url === row.source.url)) out.push(row.source)
  }
  return out
}

export function selectable(page: SearchPage): SearchPage {
  return { ...page, results: page.results.map(hit => ({ ...hit, selection: remember({ title: hit.title, url: hit.url, video: hit.kind === 'video' }) })) }
}

export async function imagePage(web: WebAccess, query: string, signal: AbortSignal): Promise<SearchPage> {
  const issue = queryIssue(query)
  if (issue) return { results: [], issue }
  const candidates = await courseImages(web, query, 6, signal)
  const results: PublicHit[] = []
  for (let i = 0; i < candidates.length; i += 3) {
    signal.throwIfAborted()
    results.push(...await Promise.all(candidates.slice(i, i + 3).map(async image => {
      const title = image.title.replace(/\.(?:svg|png|jpe?g|webp|gif)$/i, '').slice(0, 180)
      const hit: PublicHit = {
        kind: 'image', title, url: image.pageURL, snippet: image.description.slice(0, 260), author: image.author, license: image.license,
        selection: remember({ title, url: image.pageURL, image })
      }
      try {
        const { data } = await web.fetchData(thumbnailURL(image.url), 450_000, signal)
        const ext = imageKind(data), size = imageSize(data)
        if (ext && size && size[0] * size[1] < 2_000_000) hit.thumbnail = 'data:image/' + (ext === 'jpg' ? 'jpeg' : ext) + ';base64,' + Buffer.from(data).toString('base64')
      } catch { signal.throwIfAborted() }
      return hit
    })))
  }
  return { results }
}

export async function importPublic(dir: string, id: string, source: PublicMaterial, web: WebAccess, signal: AbortSignal) {
  const { image, title, url } = source
  const opts = { register: false, signal, trust: 'web' as const, url }
  if (!image) {
    const text = await web.fetch(url, 60_000, signal)
    const result = ingestText(text, title, { sourceID: id })
    result.kind = 'web'
    if (source.video && text.includes('DESCRIPTION ONLY.')) result.warnings.push('YouTube · ' + text.split('DESCRIPTION ONLY.')[1].split('\n')[0].trim())
    return saveIngestedSource(dir, result, opts)
  }
  if (!usablePicture(image)) throw new Error('Missing source or license')
  const { data } = await web.fetchData(image.url, MAX_IMAGE_BYTES, signal)
  const ext = imageKind(data), size = imageSize(data)
  if (!ext || !size || Math.min(...size) < 100 || size[0] * size[1] > 24_000_000) throw new Error('Invalid picture')
  const credit = assetCredit({ ...image, kind: 'image' })!
  const result = ingestText([title, credit, image.description, image.pageURL].join('\n'), title, { sourceID: id })
  result.kind = 'image'
  const tmp = mkdtempSync(join(tmpdir(), 'aula-picture-'))
  try {
    const originalPath = join(tmp, 'commons.' + ext)
    writeFileSync(originalPath, data)
    return saveIngestedSource(dir, result, { ...opts, note: credit, originalPath })
  } finally { rmSync(tmp, { recursive: true, force: true }) }
}
