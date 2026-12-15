/** Opt in with AULA_LAB_ROOT and AULA_LAB_MODELS. Uses installed weights, never downloads. */
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { messageParts } from '@engine/assistant'
import { compileScene } from '@engine/drawing/scene'
import { LocalAIService } from '@main/services/local-ai/service'
import { createAulaLocalChatModel } from '@main/services/local-ai/provider'
import { Library } from '@main/services/store/library'
import { newMessage, newThread } from '@main/services/assistant/models'
import { AssistantService } from '@main/services/assistant/service'

const home = process.env.AULA_LAB_ROOT
const ids = process.env.AULA_LAB_MODELS?.split(',').map(s => s.trim()).filter(Boolean)
if (!ids?.length) throw Error('Set AULA_LAB_MODELS to one or more installed model IDs.')
for (const id of ids) describe('Local chat / ' + id, () => {
  let app: LocalAIService, chat: AssistantService, root: string
  let calls = 0
  beforeAll(() => {
    if (!home) throw Error('Set AULA_LAB_ROOT to the test Models directory.')
    app = new LocalAIService({ root: home })
    expect(app.installed().map(m => m.id)).toContain(id)
    const model = createAulaLocalChatModel({ id: 'aula-local', kind: 'aula-local', model: id, label: 'Aula', enabled: true }, app)
    const complete = model.complete.bind(model)
    model.complete = async (req, opts) => {
      calls++
      const result = await complete(req, opts)
      if (process.env.AULA_LAB_TRACE) console.log(id, JSON.stringify(result.message.content).slice(0, 600))
      return result
    }
    root = mkdtempSync(join(tmpdir(), 'aula-lab-chat-'))
    const library = new Library(root)
    chat = new AssistantService({
      root, library: () => library, model: async () => model, memory: () => undefined,
      settings: () => ({ appLanguage: 'es', dailyMinutes: 45, allowWeb: false })
    })
  })
  afterAll(() => {
    app?.shutdown()
    if (root) rmSync(root, { recursive: true, force: true })
  })

  it('side chat / keeps enough room for the visible answer and a follow-up', async () => {
    const passage = 'El área de un cuadrado es la longitud de un lado multiplicada por sí misma. Para recuperar el lado se usa la raíz cuadrada del área.'
    const m = newMessage('assistant', passage)
    const t = newThread({ messages: [m] })
    chat.global.save(t)
    const source = { id: 'study', threadId: t.id, messageId: m.id, passage }
    calls = 0
    try {
      const first = await chat.asides.ask('learner', { ...source, turn: 0, text: 'Si el área es de 49 cm², ¿cuántos centímetros mide el lado? Explícamelo en una frase con cifras.' })
      expect(first.answer).toMatch(/\b7\b/)
      const next = await chat.asides.ask('learner', { ...source, turn: 1, text: 'Si duplico el lado que acabas de calcular, ¿cuál es la nueva área? Da el número y sus unidades.' })
      expect(next.answer).toMatch(/\b196\b/)
      expect(calls).toBe(2)
      expect(chat.thread(t.id)!.messages).toHaveLength(1)
      expect(chat.thread(chat.asides.save('learner', source.id))!.messages).toHaveLength(4)
    } finally { chat.asides.close('learner', source.id) }
  }, 220_000)

  it.each([
    ['Crea un sitio web de tres páginas sobre el ciclo del agua', 3],
    ['Make a two-page interactive website about the solar system', 2],
    ['Make a three-page interactive website about the history of printing', 3]
  ] as const)('website / %s', async (text, count) => {
    const t = chat.newThread()
    const timeout = setTimeout(() => chat.stop(t.id), 110_000)
    calls = 0
    try {
      chat.send({ threadId: t.id, text })
      await chat.idle(t.id)
      const answer = chat.thread(t.id)!.messages.at(-1)!
      expect(answer.failed || answer.interrupted).toBe(false)
      const blocks = messageParts(answer.text).filter(p => p.kind === 'block')
      expect(blocks, answer.text.slice(0, 140)).toHaveLength(1)
      expect(answer.steps.map(s => [s.tool, s.ok])).toEqual([['compose_visual', true]])
      expect(calls).toBeGreaterThan(0)
      expect(calls).toBeLessThanOrEqual(2)
      const b = blocks[0].block
      if (b.type !== 'drawing' || !b.pages || b.playback !== 'page') throw Error('Expected a study website')
      expect(b.pages).toHaveLength(count)
      expect(new Set(b.pages.map(p => p.title.toLowerCase())).size).toBe(count)
      for (const page of b.pages) expect(page.scenes.length).toBeGreaterThanOrEqual(2)
      console.log(id, calls, b.title, b.pages.map(p => p.title))
    } finally { clearTimeout(timeout) }
  }, 120_000)

  async function scene(text: string) {
    const t = chat.newThread()
    const timeout = setTimeout(() => chat.stop(t.id), 110_000)
    calls = 0
    try {
      chat.send({ threadId: t.id, text })
      await chat.idle(t.id)
      const answer = chat.thread(t.id)!.messages.at(-1)!
      const parts = messageParts(answer.text)
      const blocks = parts.filter(p => p.kind === 'block')
      expect(answer.failed || answer.interrupted).toBe(false)
      expect(blocks, answer.text.slice(0, 140)).toHaveLength(1)
      expect(parts.filter(p => p.kind === 'markdown').map(p => p.text).join('')).not.toMatch(/"formula"|"results"|tool_call/)
      expect(answer.steps.map(s => [s.tool, s.ok])).toEqual([['simulate', true]])
      expect(calls).toBeGreaterThan(0)
      expect(calls).toBeLessThanOrEqual(2)
      const b = blocks[0].block
      if (b.type !== 'drawing' || b.lab?.experiment !== 'scene' || b.playback !== 'page') throw Error('Expected a playable scene')
      const lab = b.lab
      console.log(id, calls, b.title, lab.responses[0].rule, lab.controls[0].stops, lab.responses[0].states)
      return { ...compileScene(lab, lab.controls.length + lab.responses.length), labels: b.steps?.map(s => s.title ?? '') ?? [] }
    } finally { clearTimeout(timeout) }
  }

  function grid(s: Awaited<ReturnType<typeof scene>>, ranges: number[][], expected: (x: number, k: number) => number) {
    expect(s.controls.map(c => [c.min, c.max])).toEqual(ranges)
    const table = (s.controls[1]?.samples ?? [0]).flatMap(k => s.controls[0].samples.map(x => expected(x, k)))
    expect(s.responses[0].table).toHaveLength(table.length)
    expect(Math.max(...table.map((y, i) => Math.abs(y - s.responses[0].table[i])))).toBeLessThan(1e-7)
  }

  it('cinema / fixed rate', async () => {
    grid(await scene('Usa la herramienta simulate para crear una simulación interactiva. Quiero cambiar la duración de un vídeo de 1 a 10 segundos y ver el número de fotogramas a 24 fotogramas por segundo.'), [[1, 10]], x => 24 * x)
  }, 120000)
  it('motion / independent sliders', async () => {
    grid(await scene('Simula la distancia de un tren. Quiero DOS controles independientes. Primero tiempo entre 0 y 4 horas. Segundo velocidad entre 60 y 100 km/h. Quiero mover los dos y ver la distancia en km.'), [[0, 4], [60, 100]], (x, k) => x * k)
  }, 120000)
  it('language / matched forms', async () => {
    const s = await scene('Crea una simulación interactiva para aprender inglés. Quiero mover el tiempo entre ayer, hoy y mañana, y ver la forma del verbo to play que corresponde a I.')
    expect(s.controls[0].stops.join(' ')).toMatch(/(ayer.*hoy.*mañana|yesterday.*today.*tomorrow)/i)
    expect(s.responses[0].states.map(v => v.toLowerCase())).toEqual([expect.stringMatching(/\bplayed\b/), expect.stringMatching(/\bplay\b/), expect.stringMatching(/\bwill play\b/)])
  }, 120000)
  it('craft / ordered phases', async () => {
    const s = await scene('Crea una simulación interactiva de las fases de la cerámica. Quiero arrastrar el proceso entre modelado, secado y cocción y observar una propiedad de la pieza en cada fase.')
    expect(s.controls[0].stops.join(' ')).toMatch(/modelado.*secado.*cocci[oó]n/i)
    expect(new Set(s.responses[0].states).size).toBe(3)
    expect(s.responses[0].states.map(v => v.toLowerCase())).not.toEqual(s.controls[0].stops)
    expect(s.responses[0].states[1]).toMatch(/humedad|agua|sec|moisture|dry/i)
  }, 120000)
  it('geometry / nonlinear, no formula supplied', async () => {
    grid(await scene('Make an interactive simulation of the area of a square. Vary side length from 2 to 12 cm to see the area in square centimetres.'), [[2, 12]], x => x ** 2)
  }, 120000)
  it('music / inverse', async () => {
    grid(await scene('Create an interactive simulation showing the duration of one beat in seconds as tempo goes from 60 to 180 beats per minute.'), [[60, 180]], x => 60 / x)
  }, 120000)
  it('commerce / two sliders, sum rather than product', async () => {
    grid(await scene('Create an interactive simulation to see total cost. The book costs from 5 to 20 euros and shipping costs from 1 to 6 euros. Give me two sliders.'), [[5, 20], [1, 6]], (x, k) => x + k)
  }, 120000)
  it('measurement / unit conversion', async () => {
    grid(await scene('Simula cuántas páginas leo si leo 2 páginas por minuto durante un tiempo de 0 a 3 horas.'), [[0, 3]], x => 120 * x)
  }, 120000)
  it('open subject / no bounds or example table supplied', async () => {
    const s = await scene('Make an interactive simulation of the stages of a butterfly life cycle. Show what happens in each stage.')
    expect(s.controls[0].stops.join(' ')).toMatch(/egg.*(larva|caterpillar).*(pupa|chrysalis).*(adult|butterfly)/i)
    expect(s.responses[0].states).toHaveLength(s.controls[0].stops.length)
  }, 120000)
  it('qualitative / two required factors, no invented measurements', async () => {
    const s = await scene('Simula de forma cualitativa cómo el agua y la luz juntas favorecen el crecimiento de una planta. Usa dos controles independientes. Hacen falta ambas.')
    expect(s.controls).toHaveLength(2)
    expect(s.labels.slice(0, 2).join(' ')).toMatch(/^(agua|water) (luz|light)$/i)
    expect(s.responses[0]).toMatchObject({ relative: true, rule: 'both', unit: '' })
    expect(s.responses[0].table.at(-1)).toBe(1)
  }, 120000)
})
