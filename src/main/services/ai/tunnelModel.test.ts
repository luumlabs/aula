import { describe, expect, it, vi } from 'vitest'
import { remoteCall } from '../remote/policy'
import { tunnelModel } from './tunnelModel'
import type { FetchFn } from './http/options'

const selected = { port: 19434, model: 'qwen3:8b' }
const model = { name: selected.model, model: selected.model, details: { quantization_level: 'Q4_K_M' } }
const tags = { models: [model] }
const idle = { models: [] }
const running = { models: [{ ...model, size_vram: 5_100_000_000, context_length: 8192 }] }

function fixture(...results: unknown[]) {
  return vi.fn<FetchFn>(async () => Response.json(results.shift()))
}

describe('modelos instalados de Ollama en el túnel de alquiler', () => {
  it('consulta la cuantización, memoria y contexto cargados, sin claves ni inferencia', async () => {
    const fetch = fixture(tags, running)
    expect(await tunnelModel({ ...selected, action: 'inspect' }, fetch)).toEqual({
      loaded: true, vramBytes: 5_100_000_000, context: 8192, quantization: 'Q4_K_M'
    })
    expect(fetch.mock.calls.map(([url]) => url)).toEqual(['http://127.0.0.1:19434/api/tags', 'http://127.0.0.1:19434/api/ps'])
    for (const [, init] of fetch.mock.calls) expect(init).toMatchObject({
      method: 'GET', credentials: 'omit', redirect: 'error', headers: { Accept: 'application/json' }
    })
  })

  it('precarga con el contexto elegido y devuelve el contexto real', async () => {
    const fetch = fixture(tags, idle, { done: true }, running)
    expect(await tunnelModel({ ...selected, action: 'load', context: 32_768 }, fetch)).toMatchObject({ loaded: true, context: 8192 })
    expect(fetch.mock.calls[2][0]).toBe('http://127.0.0.1:19434/api/generate')
    const init = fetch.mock.calls[2][1]
    expect(init).toMatchObject({ method: 'POST', credentials: 'omit', redirect: 'error' })
    expect(init?.headers).toEqual({ Accept: 'application/json', 'Content-Type': 'application/json' })
    expect(JSON.parse(String(init?.body))).toEqual({ model: selected.model, stream: false, keep_alive: '5m', options: { num_ctx: 32_768 } })
    expect(fetch.mock.calls.at(-1)?.[0]).toBe('http://127.0.0.1:19434/api/ps')
  })

  it('libera la memoria sin borrar archivos y vuelve a consultar el estado', async () => {
    const fetch = fixture(tags, running, { done: true }, idle)
    expect(await tunnelModel({ ...selected, action: 'unload' }, fetch)).toMatchObject({ loaded: false })
    expect(JSON.parse(String(fetch.mock.calls[2][1]?.body))).toEqual({ model: selected.model, stream: false, keep_alive: 0 })
    const noOp = fixture(tags, idle)
    await tunnelModel({ ...selected, action: 'unload' }, noOp)
    expect(noOp).toHaveBeenCalledTimes(2)
  })

  it('solo permite puertos, contextos, acciones e identificadores válidos', async () => {
    const fetch = fixture()
    for (const arg of [{ model: '../../other' }, { model: 'qwen:cloud' }, { model: 'qwen:8b-cloud' }, { model: 'user@host:12' },
      { port: 65536 }, { port: '1234:80' }, { context: 65537 }, { action: 'pull' }]) {
      await expect(tunnelModel({ ...selected, action: 'load', ...arg } as never, fetch)).rejects.toThrow()
    }
    expect(fetch).not.toHaveBeenCalled()
    expect(remoteCall('ai.tunnelModel', selected, { owner: true }).verdict).toBe('allow')
    expect(remoteCall('ai.tunnelModel', selected, { manageAI: true }).verdict).toBe('deny')
    expect(remoteCall('ai.tunnelModel', selected).verdict).toBe('deny')
  })

  it('sin instalación local comprobada no modifica nada', async () => {
    for (const models of [[], [{ ...model, remote_host: 'https://example.test' }], [{ ...model, remote_model: 'remote' }], [{ ...model, name: 'different' }]]) {
      const fetch = fixture({ models })
      await expect(tunnelModel({ ...selected, action: 'load' }, fetch)).rejects.toThrow()
      expect(fetch).toHaveBeenCalledTimes(1)
    }
  })
})
