import { afterEach, describe, expect, it } from 'vitest'
import { setModelOverride, type ProviderState } from './registry'
import { MockChatModel, step } from './testing/mocks'
import { candidates, inkModel, parseWork, readInk } from './ink'

const png = Buffer.from('89504e470d0a1a0a0000000d49484452000004b000000320', 'hex').toString('base64')
afterEach(() => setModelOverride(null))
describe('visión en pizarra', () => {
  it('considera solo modelos disponibles con visión, respetando la preferencia explícita', () => {
    const state = { enabled: true, supported: true, available: true, priority: 50, kind: 'openai-compatible', provider: { model: 'full', supportsVision: true } } as ProviderState
    const full = { ...state, id: 'full' }
    const small = { ...state, provider: { ...state.provider, model: 'vision-mini' }, id: 'small', priority: 60 }
    const states = [small, full, { ...state, enabled: false }, { ...state, available: false }, { ...state, provider: { ...state.provider, supportsVision: false } }]
    expect(candidates(states)).toEqual([full, small])
    expect(candidates(states, 'small')).toEqual([small, full])
  })
  it('consulta la disponibilidad sin enviar tinta y evita el reenvío si cambia el modelo', async () => {
    const model = new MockChatModel([step({ text: 'y=x^2' })], { vision: true })
    setModelOverride(() => model)
    const target = (await inkModel({ textOnly: false }))!.id
    expect(model.requests).toHaveLength(0)
    await expect(readInk({ png: 'bogus', target })).rejects.toThrow()
    await expect(readInk({ png, target, task: 'arbitrary' })).rejects.toThrow()
    expect(await readInk({ png, target: 'stale' })).toEqual({ status: 'noVision' })
    expect(model.requests).toHaveLength(0)
    expect(await readInk({ png, target, unit: 50 })).toEqual({ status: 'ok', formula: 'y=x^2' })
    expect(model.requests).toHaveLength(1)
    expect(model.requests[0].tools).toBeUndefined()
    expect(model.requests[0].messages.at(-1)?.content).toContainEqual({ type: 'image', image: { base64: png, mediaType: 'image/png' } })
  })
  it('admite preguntas de texto, sin descartar una imagen silenciosamente', async () => {
    const work = { reading: 'Rain', steps: [{ title: 'Clouds', detail: 'Water condenses.' }] }
    const model = new MockChatModel([step({ text: JSON.stringify(work) })])
    setModelOverride(() => model)
    const target = (await inkModel({ textOnly: true }))!.id
    expect(await readInk({ png, target, task: 'map' })).toEqual({ status: 'noVision' })
    expect(await readInk({ target, question: 'Why does it rain?', task: 'map' })).toEqual({ status: 'work', work })
    expect(model.requests).toHaveLength(1)
    expect(parseWork(JSON.stringify({ reading: 'X', steps: [...work.steps, ...work.steps] }), 'hint')?.steps).toHaveLength(1)
    expect(parseWork('bad json', 'read')).toBeNull()
    expect(parseWork('{"reading":"?"}', 'solve')).toBeNull()
  })
})
