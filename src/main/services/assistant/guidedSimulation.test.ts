import { describe, expect, it } from 'vitest'
import { ContentValidator } from '@engine/content/validator'
import { messageText } from '@shared/ai/types'
import { AIError } from '../ai/errors'
import { MockChatModel, step } from '../ai/testing/mocks'
import { newMessage } from './models'
import { guidedSimulation } from './guidedSimulation'
import { needsGuidance, simulationRequest } from './simulationRequest'

const ask = (s: string) => simulationRequest(newMessage('user', s), [])
const validator = ContentValidator.withMath()
const data = { title: 'Trabajo', input: 'Fuerza (N)', second: 'Distancia (m)', output: 'Trabajo (J)', formula: 'x*k' }
const question = 'Simula el trabajo. Dos controles, fuerza de 2 a 5 N y distancia de 1 a 4 m.'
const run = (model: MockChatModel, text = question, signal = new AbortController().signal) =>
  guidedSimulation(ask(text)!, model, validator, signal, 'sim', () => {})
const answer = (a: object) => step({ text: JSON.stringify(a) })

describe('focused chat simulations', () => {
  it.each([
    '¿Qué es una simulación?', 'No quiero una simulación.', 'Simula una entrevista de trabajo',
    'Create a course with an interactive simulation', 'Build a simulation using the previous file',
    'Simula la lección según mis fuentes', 'Haz una simulación y guarda el resultado',
    'Make a quiz about simulations', 'What is a simulation?', 'Simula un examen',
    'Simula un circuito con tres controles', '请搜索模拟实验', 'Simula el tema anterior'
  ])('preserves the normal agent for %s', text => expect(ask(text)).toBeUndefined())

  it('keeps decimal signs, intervals, named stages and explicit formulas', () => {
    expect(ask('Hazme una simulación de −2,5 a 1,5. y = x^2')?.ranges).toEqual([[-2.5, 1.5]])
    expect(ask('Make an interactive simulation from -2 to 3. y = x^2')?.formula).toBe('x^2')
    expect(ask('Simula y = 2,5*x^2-4 con x de -3 a 5')).toMatchObject({ ranges: [[-3, 5]], formula: '2.5*x^2-4' })
    expect(ask('Simulate y = sqrt(x) from 0 to 9')).toMatchObject({ ranges: [[0, 9]], formula: 'sqrt(x)' })
    expect(ask('模拟从0到10秒')?.ranges).toEqual([[0, 10]])
    expect(ask('Crea una simulación entre ayer, hoy y mañana, y ver la forma del verbo.')?.stages).toEqual(['ayer', 'hoy', 'mañana'])
    expect(ask('Simula la arcilla entre modelado, secado y cocción y observar sus propiedades.')?.stages).toEqual(['modelado', 'secado', 'cocción'])
  })
  it('uses capacity and provider features independently of the context size', () => {
    const model = new MockChatModel([])
    expect(needsGuidance(model)).toBe(false)
    model.model = 'org/model-2.6B-Q4_K'
    expect(needsGuidance(model)).toBe(true)
    model.model = 'other'
    model.capabilities.tools = false
    expect(needsGuidance(model)).toBe(true)
  })
  it('recovers missing limits, enforces both controls and repairs privately with no catalog', async () => {
    const model = new MockChatModel([answer({ ...data, formula: 'x' }), answer({ ...data, min: -99, max: 1, formula: 'x × k' })], { tools: false, jsonMode: false })
    expect(await run(model)).toMatchObject({ lab: {
      controls: [{ min: 2, max: 5 }, { min: 1, max: 4 }],
      responses: [{ rule: 'x * k' }]
    } })
    expect(model.requests).toHaveLength(2)
    expect(model.requests[0].tools).toBeUndefined()
    expect(model.requests[0].jsonMode).toBe(false)
    expect(messageText(model.requests[1].messages[0])).toMatch(/second control/)
  })
  it('uses the supplied expression and rejects an undefined grid', async () => {
    const model = new MockChatModel([answer({ title: 'Wave', input: 'x', output: 'y', formula: '3*x' })])
    expect(await run(model, 'Simulate from 1 to 2. y = 1/x')).toMatchObject({ lab: { responses: [{ rule: '1/x' }] } })
    expect(await run(model, 'Simulate from -1 to 1. y = 1/x')).toBeUndefined()
  })
  it('shows the illustrated solar lab without a generation round', async () => {
    const model = new MockChatModel([])
    expect(await run(model, 'Simula un panel solar y una bombilla al mover el sol')).toMatchObject({ lab: { experiment: 'solar' } })
    expect(model.callCount).toBe(0)
  })
  it('never accepts mismatched columns, truncated data or code', async () => {
    const model = new MockChatModel([answer({ title: 'States', input: 'Matter', output: 'Shape', results: ['a', 'b'] }), step({ text: '{"code":"run()"}', finish: 'length' })])
    expect(await run(model, 'Simulate the phases: ice, water and steam.')).toBeUndefined()
    expect(model.callCount).toBe(2)
  })
  it('keeps unrelated service errors and cancellation out of the repair loop', async () => {
    const fail = new AIError('network', 'offline')
    const model = new MockChatModel(() => { throw fail })
    await expect(run(model)).rejects.toBe(fail)
    await expect(run(model, question, AbortSignal.abort())).rejects.toMatchObject({ kind: 'cancelled' })
    expect(model.callCount).toBe(1)
  })
})

describe('grounding in the requested quantities', () => {
  it('converts time scales only for an identified rate and matching quantity', async () => {
    expect(ask('Simula los litros acumulados a 3,5 litros por minuto durante 0 a 2 horas')?.formula).toBe('210*x')
    expect(ask('Simulate elapsed time from 0 to 2 hours at 4 pages per minute')?.formula).toBeUndefined()
    expect(ask('Simulate the duration of one cycle in seconds from 2 to 6 cycles per hour')?.formula).toBe('3600/x')
    expect(ask('Simulate total pages starting with 50 pages, then read 10 pages per hour from 1 to 4 hours')?.formula).toBeUndefined()
    const model = new MockChatModel([answer({ title: 'Ruta', input: 'Tiempo (min)', output: 'Páginas', min: 0, max: 120, formula: '3*x' })])
    expect(await run(model, 'Simula las páginas leídas a 3 páginas por minuto de 0 a 2 horas')).toMatchObject({
      lab: { responses: [{ rule: '180*x' }], controls: [{ min: 0, max: 2 }] },
      steps: [{ title: 'Tiempo (horas)' }, { title: 'Páginas' }]
    })
  })
  it('handles square, circle, triangle, and explicit exceptions', () => {
    expect(ask('Make an interactive simulation of the area of a square. Vary side length from 2 to 12 cm to see the area in square centimetres.')?.formula).toBe('x^2')
    expect(ask('Simula el área de un círculo de radio de 2 a 10 cm')?.formula).toBe('pi*x^2')
    expect(ask('Simula el área de un cuadrado de lado de 2 a 10 cm')?.formula).toBe('x^2')
    expect(ask('Simulate area of a triangle. Base from 3 to 5, height from 4 to 9.')?.formula).toBe('x*k/2')
    expect(ask('Simulate the area in cm² for a square of side 2 to 4 m')?.formula).toBeUndefined()
    expect(ask('Simulate the area of a rectangle with width 1 to 8 and height 2 to 9. y = 2*x*k')?.formula).toBe('2*x*k')
  })
  it('preserves named variables and does not resolve ambiguous names', async () => {
    const model = new MockChatModel([answer({ ...data, input: 'Rental charge', second: 'Rental days', output: 'Total cost', formula: 'total_cost = rental_charge * rental_days' })])
    expect(await run(model, 'Simulate rental cost with two sliders, 1 to 5 and 2 to 6')).toMatchObject({ lab: { responses: [{ rule: 'x * k' }] } })
    const ambiguous = new MockChatModel([answer({ ...data, input: 'Daily cost', second: 'Extra cost', formula: 'cost + k' })])
    expect(await run(ambiguous)).toBeUndefined()
  })
  it('preserves multi-output examples and leaves custom ranges alone', async () => {
    const model = new MockChatModel([])
    const result = await run(model, 'Déjame mover el tempo y los pulsos de un compás para ver cuántos segundos dura.')
    expect(result).toMatchObject({ lab: { responses: [{ rule: '60/x' }, { rule: 'a*k' }] } })
    expect(ask('Simulate tempo from 75 to 120 bpm and beats per bar')?.example).toBeUndefined()
    expect(ask('Simula un panel solar de 1 a 10 vatios con la luz del sol')?.preset).toBeUndefined()
  })
})
