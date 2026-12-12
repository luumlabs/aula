import { describe, expect, it, vi } from 'vitest'
import { searchChannels, type Lookup } from './searchChannels'
import { parseExa } from './expandedIndex'
import { videoListings, videoText } from './youtube'
import { LiveWebAccess } from './web'

const row = (url: string) => ({ url, title: 'Calculus', snippet: 'The chain rule' })
const thread = 'https://www.reddit.com/r/learnmath/comments/abc123/chain_rule/'
const id = 'abc123_-xyz'
const video = 'https://www.youtube.com/watch?v=' + id

describe('public search', () => {
  it('mixes real threads into web results once, drops tracking and filters the forum from web_only', async () => {
    const lookup = vi.fn<Lookup>(async (_, __, channel) => channel === 'reddit'
      ? [row(thread), row('https://old.reddit.com/comments/abc123'), row('https://reddit.com.evil.example/comments/aaa')]
      : [row('https://example.org/page?utm_source=ignored'), row(thread), row('https://example.org/page#part')])
    const pair = await searchChannels('calculus', 'web', 5, lookup)
    expect(pair.results.map(r => r.url)).toEqual(['https://example.org/page', thread])
    expect(lookup.mock.calls[1][0]).toBe('site:reddit.com calculus')
    const plain = await searchChannels('calculus', 'web_only', 4, lookup)
    expect(plain.results.map(r => r.kind)).toEqual(['page'])
    await searchChannels('site:mit.edu calculus', 'web', 3, lookup)
    expect(lookup).toHaveBeenCalledTimes(4)
  })

  it('does not send empty, private or oversized queries', async () => {
    const lookup = vi.fn<Lookup>()
    for (const q of ['   ', 'a'.repeat(501), 'notes /Users/ada/private', 'contact student@example.org', 'a\nb']) {
      expect((await searchChannels(q, 'web', 5, lookup)).issue).toBeTruthy()
    }
    expect(lookup).not.toHaveBeenCalled()
  })

  it('keeps only public links and verifies each restricted channel independently', async () => {
    const good = [video, 'https://x.com/science/status/123', 'https://arxiv.org/abs/1234.56789']
    const lookup: Lookup = async () => [...good, 'https://youtu.be/' + id, 'https://x.com/science', 'https://arxiv.org.example.org/',
      'https://youtube.com.evil.example/watch?v=' + id, 'https://www.youtube.com/playlist?list=example'].map(row)
    for (const [i, channel] of (['youtube', 'social', 'academic'] as const).entries()) {
      expect((await searchChannels('test', channel, 10, lookup)).results.map(x => x.url)).toEqual([good[i]])
    }
    const invalid = ['http://127.0.0.1/a', 'https://a:b@example.org/', 'http://machine.local', 'https://example.org/?token=sensitive', 'file:///tmp/index']
    expect((await searchChannels('test', 'web_only', 5, async () => invalid.map(row))).results).toEqual([])
  })

  it('does not retry on limits or cancellation, keeps results when a second channel fails', async () => {
    const limited = vi.fn(async () => { throw Object.assign(new Error(), { status: 429 }) })
    expect((await searchChannels('test', 'web', 5, limited)).issue).toBe('limit')
    expect(limited).toHaveBeenCalledOnce()
    const page = await searchChannels('test', 'web', 5, async (_, __, c) => c === 'reddit' ? limited() : [row('https://example.org')])
    expect(page.partial).toBe(true)
    expect(page.results).toHaveLength(1)
    const ctl = new AbortController()
    await expect(searchChannels('test', 'web', 5, async () => { ctl.abort(); return [] }, ctl.signal)).rejects.toThrow()
  })

  it('keeps the expanded index opt-in, and honors changes between lookups', async () => {
    const exa = vi.fn(async () => [row(thread)])
    const web = new LiveWebAccess({ exa })
    const duck = vi.spyOn(web, 'search').mockResolvedValue([row(thread)])
    await web.discover('test', 'reddit', 4)
    expect(duck).toHaveBeenCalledOnce()
    expect(exa).not.toHaveBeenCalled()
    let enabled = true
    const expanded = new LiveWebAccess({ index: () => enabled ? 'expanded' : 'disabled', exa: async () => { enabled = false; return exa() } })
    expect((await expanded.discover('test', 'web', 4)).partial).toBe(true)
    expect((await expanded.discover('test', 'web', 4)).issue).toBe('disabled')
    expect(exa).toHaveBeenCalledOnce()
    await expect(expanded.fetch(video, 5000)).rejects.toThrow(/disabled/)
    await expect(expanded.search('test', 2)).rejects.toThrow(/disabled/)
  })

  it('parses Exa JSON and SSE without treating arbitrary tool content as results', () => {
    const reply = JSON.stringify({ id: 1, result: { content: [
      { type: 'text', text: 'Title: Math\nURL: https://example.org\nAuthor: X\nExample\nTitle: Book\nURL: https://example.edu\nQ' },
      { type: 'resource', text: 'Title: Noise\nURL: https://example.net' }
    ] } })
    expect(parseExa(reply)).toEqual(parseExa('event: message\r\ndata: ' + reply + '\r\n\r\n'))
    expect(parseExa(reply).map(x => x.snippet)).toEqual(['Example', 'Q'])
    expect(() => parseExa('{"id":1,"error":"rate limited"}')).toThrow()
  })
})

describe('YouTube public data', () => {
  const track = 'https://www.youtube.com/api/timedtext?v=' + id
  const player = (url: string) => 'var ytInitialPlayerResponse = ' + JSON.stringify({
    videoDetails: { videoId: id, title: 'a } "lecture"', author: 'Ada', shortDescription: 'Chain rule' },
    captions: { playerCaptionsTracklistRenderer: { captionTracks: [{ baseUrl: url, languageCode: 'en' }] } }
  }) + ';'
  it('recognizes organic videos, skips ad slots and duplicates, and never evaluates script', () => {
    const clip = { videoRenderer: { videoId: id, title: { runs: [{ text: 'Math' }] }, lengthText: { simpleText: '9:08' } } }
    const data = { contents: [{ adSlotRenderer: { videoRenderer: { ...clip.videoRenderer, videoId: 'abcdefghijk' } } }, clip, clip] }
    const hits = videoListings('var ytInitialData = ' + JSON.stringify(data) + '; throw new Error()', 5)
    expect(hits).toMatchObject([{ title: 'Math', url: video, duration: '9:08' }])
    expect(() => videoListings('consent required', 2)).toThrow()
  })

  it('returns timed captions only for this video', async () => {
    const get = vi.fn(async () => JSON.stringify({ events: [{ tStartMs: 72000, segs: [{ utf8: 'Chain ' }, { utf8: 'rule' }] }] }))
    expect(await videoText(player(track), id, get)).toContain('[1:12] Chain rule')
    expect(get).toHaveBeenCalledWith(track + '&fmt=json3')
    for (const url of [track + '&v=' + id, track.replace(id, 'abcdefghijk'), 'https://example.org/api/timedtext?v=' + id]) {
      expect(await videoText(player(url), id, get)).toContain('DESCRIPTION ONLY')
    }
    expect(get).toHaveBeenCalledOnce()
    expect(await videoText(player(track), id, async () => '')).toContain('DESCRIPTION ONLY')
    await expect(videoText(player(track), 'abcdefghijk', get)).rejects.toThrow()
  })

  it('refuses to follow redirects for captions and does not mistake a blocked page for a source', async () => {
    const fetch = vi.fn(async (url: string) => url === video
      ? new Response(player(track), { headers: { 'content-type': 'text/html' } })
      : Response.redirect('https://other.example.org/', 302))
    const web = new LiveWebAccess({ fetch, validate: async raw => new URL(raw) })
    expect(await web.fetch(video, 5000)).toContain('DESCRIPTION ONLY')
    expect(fetch).toHaveBeenCalledTimes(2)
    const blocked = new LiveWebAccess({ fetch: async () => new Response('Access denied'), validate: async raw => new URL(raw) })
    await expect(blocked.fetch(thread, 5000)).rejects.toThrow(/No readable content/)
  })
})
