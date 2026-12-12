// Búsqueda pública de Aula. El índice propone enlaces. El canal y su identidad
// se validan aquí, aunque el buscador ignore site: o devuelva el mismo hilo dos veces.
import type { PublicHit, SearchPage, SearchSource } from '@shared/ipc/search'
import { isSecretURL, secretReason } from '@engine/assistant/privacy'
import { isNonPublicAddress } from '../ingest/extract/web'
import type { WebResult } from './context'

type Listing = WebResult & Partial<Pick<PublicHit, 'author' | 'duration'>>
export type Lookup = (query: string, limit: number, channel: SearchSource) => Promise<Listing[]>
const redditHosts = new Set(['reddit.com', 'www.reddit.com', 'old.reddit.com', 'np.reddit.com', 'new.reddit.com', 'm.reddit.com', 'redd.it'])
const youtubeHosts = new Set(['www.youtube.com', 'youtube.com', 'm.youtube.com', 'music.youtube.com', 'youtu.be'])
const sites = {
  reddit: ['reddit.com'],
  youtube: ['youtube.com'],
  social: ['x.com', 'bsky.app', 'threads.com', 'instagram.com', 'tiktok.com'],
  academic: ['arxiv.org', 'pubmed.ncbi.nlm.nih.gov', 'pmc.ncbi.nlm.nih.gov', 'doi.org', 'semanticscholar.org']
}
const matchDomain = (h: string, domain: string) => h === domain || h.endsWith('.' + domain)
const clean = (s: string, length: number) => s.replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069\s]+/gu, ' ').trim().slice(0, length)

export function youtubeID(u: URL): string | undefined {
  if (!youtubeHosts.has(u.hostname) || u.port || u.username || u.password) return
  const id = u.hostname === 'youtu.be' ? u.pathname.slice(1) : u.pathname === '/watch' ? u.searchParams.get('v')
    : /^\/(?:shorts|live|embed)\/([\w-]+)\/?$/.exec(u.pathname)?.[1]
  return id && /^[\w-]{11}$/.test(id) ? id : undefined
}

function threadID(u: URL): string | undefined {
  if (!redditHosts.has(u.hostname)) return
  if (u.hostname === 'redd.it') return /^\/([a-z0-9]+)\/?$/i.exec(u.pathname)?.[1].toLowerCase()
  const m = /^\/(?:r\/[\w-]+\/)?comments\/([a-z0-9]+)(?:\/[^/]*)?(?:\/([a-z0-9]+))?\/?$/i.exec(u.pathname)
  return m && m[1] ? [m[1], m[2]].filter(Boolean).join('/').toLowerCase() : undefined
}

function isPost(u: URL): boolean {
  const h = u.hostname.replace(/^www\./, '')
  if (h === 'x.com' || h === 'twitter.com') return /^\/\w+\/status\/\d+/.test(u.pathname)
  if (h === 'bsky.app') return /^\/profile\/[^/]+\/post\/[\w-]+/.test(u.pathname)
  if (h === 'threads.net' || h === 'threads.com') return /^\/@[^/]+\/post\/[\w-]+/.test(u.pathname)
  if (h === 'instagram.com') return /^\/(?:p|reel)\/[\w-]+/.test(u.pathname)
  if (h === 'tiktok.com') return /^\/@[^/]+\/video\/\d+/.test(u.pathname)
  return false
}

function classify(raw: Listing, channel: SearchSource): { key: string; hit: PublicHit } | null {
  if (!raw.url || raw.url.length > 3000 || /[\s<>\\]/.test(raw.url)) return null
  let u: URL
  try { u = new URL(raw.url) } catch { return null }
  const host = u.hostname.replace(/\.$/, '')
  if (!/^https?:$/.test(u.protocol) || u.username || u.password || u.port || !host.includes('.') ||
    isNonPublicAddress(host) || /\.(?:local|internal|localhost|lan|home|onion)$/i.test(host) || isSecretURL(u.href, false)) return null
  for (const key of [...u.searchParams.keys()]) {
    if (/^(?:token|api_?key|auth|sid|password|key|signature|sig|access_token|session|x-amz-.+)$/i.test(key)) return null
    if (/^(?:utm_.+|fbclid|gclid|mc_[ce]id)$/i.test(key)) u.searchParams.delete(key)
  }
  const video = youtubeID(u)
  const thread = threadID(u)
  const social = isPost(u)
  const paper = sites.academic.some(domain => matchDomain(host, domain))
  if (channel === 'youtube' && !video || channel === 'reddit' && !thread || channel === 'web_only' && (matchDomain(host, 'reddit.com') || host === 'redd.it') ||
      channel === 'social' && !social || channel === 'academic' && !paper) return null
  const kind = video ? 'video' : thread ? 'thread' : social ? 'post' : paper ? 'paper' : 'page'
  const url = video ? 'https://www.youtube.com/watch?v=' + video : u.href
  const key = thread ? 'reddit/' + thread : url.split('#')[0].replace(/\/$/, '')
  const title = clean(raw.title, 200) || host
  return { key, hit: { title, url, kind, snippet: clean(raw.snippet, 500),
    ...(raw.author && { author: clean(raw.author, 80) }), ...(raw.duration && { duration: clean(raw.duration, 18) }) } }
}

export function queryIssue(q: string): SearchPage['issue'] {
  if (!q.trim() || q.length > 500 || /[\u0000-\u001f]/.test(q)) return 'invalid'
  if (secretReason(q) || /[\w.+-]+@[\w.-]+\.[a-z]{2,}/i.test(q) || /(?:^|\s)(?:\/(?:Users|home)\/|[A-Z]:\\Users\\)/i.test(q)) return 'private'
  return undefined
}

export async function searchChannels(query: string, source: SearchSource, limit: number, lookup: Lookup, signal?: AbortSignal): Promise<SearchPage> {
  const q = query.trim()
  const issue = queryIssue(q)
  if (issue) return { results: [], issue }
  const count = Math.min(10, Math.max(1, Math.trunc(limit) || 5))
  const paired = source === 'web' && count > 1 && !/(?:^|[\s(])-?site:/i.test(q)
  let fault: SearchPage['issue']
  const read = async (channel: SearchSource, n: number) => {
    signal?.throwIfAborted()
    const domains = channel === 'web' || channel === 'web_only' ? [] : sites[channel]
    const filter = domains.map(s => 'site:' + s).join(' OR ')
    const terms = filter ? (domains.length > 1 ? '(' + filter + ') ' : filter + ' ') + q : q
    try {
      const rows = await lookup(terms, n, channel)
      signal?.throwIfAborted()
      return rows.map(row => classify(row, channel)).filter(x => x !== null)
    } catch (err) {
      signal?.throwIfAborted()
      const status = (err as { status?: number })?.status
      fault = status === 429 || status === 403 || status === 202 || (err as { kind?: string })?.kind === 'rateLimited' ? 'limit' : 'unavailable'
      return []
    }
  }
  const primary = await read(source, source === 'web_only' ? Math.min(10, count + 2) : count)
  const forum = paired && !fault ? await read('reddit', Math.min(3, count - 1)) : []
  const first = primary.find(x => x.hit.kind !== 'thread')
  const merged = paired ? [...(first ? [first] : []), ...forum.slice(0, Math.ceil(count / 3)), ...primary, ...forum] : primary
  const unique = new Map<string, PublicHit>()
  for (const { key, hit } of merged) if (!unique.has(key)) unique.set(key, hit)
  const results = [...unique.values()].slice(0, count)
  return { results, ...(fault ? results.length ? { partial: true } : { issue: fault } : {}) }
}
