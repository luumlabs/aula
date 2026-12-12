// Solo metadatos que llegaron de Commons. El modelo y el cliente no eligen la licencia ni la ruta de descarga.
import type { ImageResult, WebAccess } from './context'
import { queryIssue } from './searchChannels'

function commonsFile(raw: string): boolean {
  try {
    const url = new URL(raw)
    return !url.username && !url.password && !url.port && url.protocol === 'https:' &&
      ['upload.wikimedia.org', 'thumb.wikimedia.org'].includes(url.hostname) && url.pathname.startsWith('/wikipedia/commons/')
  } catch { return false }
}

export function usablePicture(image: ImageResult): boolean {
  return commonsFile(image.url) && /^https:\/\/commons\.wikimedia\.org\/wiki\/File:/i.test(image.pageURL) &&
    (/^(?:cc0|public domain|pd)(?:\s+1\.0)?$/i.test(image.license) ||
      (!!image.author.trim() && /^cc by(?:-sa)?(?: [1-4]\.\d)?(?: [a-z]{2})?$/i.test(image.license))) &&
    Math.min(image.width, image.height) >= 160 && Math.max(image.width, image.height) / Math.min(image.width, image.height) <= 5
}

export async function courseImages(web: WebAccess, query: string, limit: number, signal?: AbortSignal): Promise<ImageResult[]> {
  if (queryIssue(query)) return []
  const rows = await web.searchImages(query, Math.min(10, Math.max(6, limit * 2)), signal)
  const found = new Set<string>()
  const words = query.toLowerCase().match(/[\p{L}\p{N}]{3,}/gu) ?? []
  const score = (image: ImageResult) => {
    const name = image.title.toLowerCase()
    return words.filter(w => name.includes(w)).length * 3 + Number(image.width >= 640) -
      (/logo|flag of|icon|screenshot/i.test(name) && !/logo|flag|icon|screenshot/i.test(query) ? 4 : 0)
  }
  return rows.filter(r => {
    if (!usablePicture(r) || found.has(r.pageURL)) return false
    found.add(r.pageURL)
    return true
  }).sort((a, b) => score(b) - score(a)).slice(0, limit)
}

export function thumbnailURL(raw: string): string {
  if (!commonsFile(raw)) throw new Error('Unsupported image host')
  const url = new URL(raw)
  url.search = ''
  if (url.pathname.includes('/thumb/')) url.pathname = url.pathname.replace(/\/\d+px-([^/]+)$/, '/250px-$1')
  else {
    const name = url.pathname.split('/').at(-1)!
    url.hostname = 'thumb.wikimedia.org'
    url.pathname = url.pathname.replace('/commons/', '/commons/thumb/') + '/250px-' + name
  }
  return url.href
}
