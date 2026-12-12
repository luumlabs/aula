// El mismo índice público de Faro, consultado desde Node. Dirección y método fijos.
// No se ejecutan herramientas ni se siguen direcciones propuestas por el servidor.
import { isJSONObject } from '@engine/base/json'
import type { WebResult } from './context'

const failed = (status: number) => Object.assign(new Error('Search index unavailable'), { status })

export function parseExa(text: string): WebResult[] {
  const frames = text.split(/\r?\n/).filter(l => l.startsWith('data:')).map(l => l.slice(5).trim())
  const reply: unknown = JSON.parse(frames.at(-1) ?? text)
  if (!isJSONObject(reply) || reply.id !== 1 || !isJSONObject(reply.result) || reply.result.isError || !Array.isArray(reply.result.content)) {
    throw failed(/rate.?limit|quota|too many requests/i.test(text) ? 429 : 502)
  }
  const rows: WebResult[] = []
  for (const part of reply.result.content) {
    if (!isJSONObject(part) || part.type !== 'text' || typeof part.text !== 'string') continue
    for (const block of part.text.trim().split(/\r?\n(?=Title: )/)) {
      const match = /^Title: ([^\n]*)\r?\nURL: (https?:\/\/[^\s]+)\s*([\s\S]*)$/.exec(block)
      if (!match) continue
      const title = match[1].trim()
      const body = match[3].split(/\r?\n/).filter(line => line.trim() && !/^(?:Published|Author|Highlights|Text):/.test(line) && line !== '# ' + title)
      rows.push({ title, url: match[2], snippet: body.join(' ').slice(0, 1000) })
      if (rows.length >= 10) return rows
    }
  }
  if (!rows.length && !/no results (?:were )?found/i.test(text)) throw failed(502)
  return rows
}

export async function exaSearch(query: string, limit: number, signal?: AbortSignal): Promise<WebResult[]> {
  const deadline = AbortSignal.timeout(14_000)
  const res = await fetch('https://mcp.exa.ai/mcp', {
    method: 'POST', redirect: 'error', credentials: 'omit', signal: signal ? AbortSignal.any([deadline, signal]) : deadline,
    headers: { 'Content-Type': 'application/json', Accept: 'application/json, text/event-stream' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'web_search_exa', arguments: { query, numResults: limit } } })
  })
  if (!res.ok || !res.body) { await res.body?.cancel(); throw failed(res.status) }
  const reader = res.body.getReader()
  const decoder = new TextDecoder()
  let size = 0, text = ''
  for (;;) {
    const { value, done } = await reader.read()
    if (done) break
    size += value.byteLength
    if (size > 2_000_000) { await reader.cancel(); throw failed(413) }
    text += decoder.decode(value, { stream: true })
  }
  return parseExa(text + decoder.decode()).slice(0, limit)
}
