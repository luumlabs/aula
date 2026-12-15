import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { MockChatModel, reply } from '../ai/testing/mocks'
import { outputText } from '../assistant/toolkit'
import { courseBrief } from './index'
import { MemoryService } from './service'
import { memoryTools } from './tools'
import { conversationScope, memoryContext } from './hook'
import { recordView, type MemoryConversation } from './models'

const temp: string[] = []
afterEach(() => { for (const d of temp.splice(0)) rmSync(d, { recursive: true, force: true }) })
function setup() {
  const folder = mkdtempSync(join(tmpdir(), 'aula-layers-'))
  temp.push(folder)
  let time = Date.parse('2026-12-10T08:00:00Z')
  const clock = () => new Date(time)
  const advance = (hours: number) => { time += hours * 3_600_000 }
  return { folder, clock, advance, m: new MemoryService({ folder, clock }) }
}
const tutor = { id: 'physics', title: 'Physics' }

describe('prioridades, cursos y perfil de estudio', () => {
  it('la misma clave y el mismo texto pertenecen a ámbitos distintos; cambiar o borrar en uno no afecta al otro', async () => {
    const { m } = setup()
    const draft = { kind: 'goal', key: 'target', text: 'Reach 80 percent by January', source: 'student' } as const
    const general = await m.remember(draft)
    const a = await m.remember({ ...draft, courseID: 'physics' })
    const b = await m.remember({ ...draft, courseID: 'algebra' })
    expect(m.records()).toHaveLength(3)
    await m.remember({ ...draft, text: 'Reach 95 percent by January', courseID: 'algebra' })
    expect(m.records().find(r => r.id === b.record!.id)?.text).toContain('95')
    const block = await memoryContext(m, 'target percentage in January', tutor)
    expect(block.split('Reach 80')).toHaveLength(2)
    expect(block).not.toContain('Reach 95 percent')
    const tools = memoryTools(m, { source: 'tutor', courseID: 'physics' })
    const run = async (name: string, args: Record<string, string>) => outputText(await tools.find(t => t.name === name)!.run(args, { signal: new AbortController().signal, callId: 't' }))
    // Un ID aleatorio puede contener «95». Verificamos tanto el origen como el contenido de cada resultado.
    for (const query of ['', 'January']) {
      const found = JSON.parse(await run('memory_search', { query })) as { ok: boolean; memories: Array<{ id: string; text: string }> }
      expect(found.ok).toBe(true)
      expect(found.memories.length).toBeGreaterThan(0)
      for (const row of found.memories) {
        expect([general.record!.id, a.record!.id]).toContain(row.id)
        expect(row.text).toBe(draft.text)
      }
    }
    const refused = await run('memory_forget', { id: b.record!.id })
    expect(JSON.parse(refused)).toMatchObject({ ok: false })
    expect(refused).not.toContain('Reach 95 percent')
    expect(m.records()).toHaveLength(3)
    expect(JSON.parse(await run('memory_forget', { id: a.record!.id })).forgotten).toBe(1)
    expect(m.records().filter(r => !r.courseID)).toHaveLength(1)
  })

  it('una prioridad de 24 h o de 7 días caduca sin corregir una preferencia normal, incluso tras reiniciar', async () => {
    const { m, clock, folder, advance } = setup()
    const note = { kind: 'preference', source: 'student', key: 'style' } as const
    await m.remember({ ...note, text: 'I like long explanations' })
    await m.remember({ ...note, text: 'I like short explanations', window: 'day' })
    await m.remember({ ...note, text: 'Focus on magnetic induction', window: 'week', courseID: 'physics' })
    const again = new MemoryService({ folder, clock })
    const read = () => memoryContext(again, 'ok', tutor)
    const block = await read()
    expect(block).toContain('[focus')
    expect(block).toContain('magnetic induction')
    expect(block).toContain('short explanations')
    expect(block).not.toContain('long explanations')
    expect(await memoryContext(again, 'magnetic induction')).not.toContain('magnetic induction')
    expect(await memoryContext(again, 'magnetic induction', { id: 'other', title: 'Other' })).not.toContain('magnetic induction')
    advance(24)
    expect(await read()).not.toContain('short explanations')
    expect(await read()).toContain('long explanations')
    expect(await read()).toContain('magnetic induction')
    advance(144)
    expect(again.records()).toHaveLength(1)
    expect(await read()).toContain('long explanations')
    expect(recordView(again.records()[0], clock()).layer).toBe('profile')
  })

  it('localiza conceptos relacionados en tres idiomas y errores de escritura sin API externa', async () => {
    const { m } = setup()
    await m.remember({ text: 'Me cuesta la fotosíntesis', kind: 'difficulty', source: 'student' })
    await m.remember({ text: 'Tengo un parcial de química el lunes', kind: 'exam', source: 'student' })
    await m.remember({ text: 'Repasar electroencefalograma', kind: 'other', source: 'student' })
    expect((await m.search('chemistry test'))[0]?.record.kind).toBe('exam')
    expect((await m.search('怎么理解光合作用'))[0]?.record.kind).toBe('difficulty')
    expect((await m.search('electroenceflograma'))[0]?.record.kind).toBe('other')
    expect(await m.search('fluorescence')).toHaveLength(0)
  })

  it('previsualizar selecciona las mismas notas que el tutor, sin cambiar archivos, consultar modelos o contar usos', async () => {
    const { m, folder } = setup()
    await m.remember({ text: 'Repasar los circuitos', kind: 'goal', window: 'week', source: 'student' })
    await m.remember({ text: 'Visualizar el campo', kind: 'other', courseID: 'physics', source: 'student' })
    await m.remember({ text: 'Use diagrams first', kind: 'learning', source: 'student' })
    const before = readFileSync(m.disk.recordsPath)
    const model = vi.fn()
    const embed = vi.fn()
    const local = new MemoryService({ folder, clock: () => new Date('2026-12-10T08:00:00Z'), model, embedder: { embed, dimensions: 3, modelID: 'probe' } })
    const { budget, purpose } = conversationScope(tutor)
    const selected = local.preview('campo', purpose, budget)
    expect(selected.map(r => r.reason)).toEqual(['focus', 'match', 'profile'])
    expect(readFileSync(m.disk.recordsPath)).toEqual(before)
    expect(embed).not.toHaveBeenCalled()
    expect(model).not.toHaveBeenCalled()
    const prompt = await memoryContext(m, 'campo', tutor)
    for (const r of m.records()) {
      expect(prompt).toContain(r.text)
      expect(r.uses).toBe(1)
    }
    local.setEnabled(false)
    expect(local.preview('campo', purpose, budget)).toEqual([])
  })

  it('filtra identidad, prioridades, datos sensibles y notas de otro curso al preparar contenido exportable', async () => {
    const { m } = setup()
    for (const text of ['Use examples of insects', 'Explain with simple diagrams']) await m.remember({ text, kind: 'learning', source: 'student' })
    await m.remember({ text: 'Prefer drawing insects today', kind: 'learning', source: 'student', window: 'day' })
    await m.remember({ text: 'He studies with ADHD', kind: 'learning', source: 'student', sensitive: true })
    await m.remember({ text: 'My name is Robin', kind: 'identity', source: 'student' })
    await m.remember({ text: 'Detailed diagrams of beetles', kind: 'learning', source: 'student', courseID: 'b' })
    const req = { packID: 'a', title: 'Insects, diagrams, Robin' }
    expect(courseBrief('author', req, 900, m)).toBe('')
    m.setCoursePersonalization(true)
    expect(new MemoryService({ folder: m.folder }).personalizeCourses).toBe(true)
    const block = courseBrief('author', req, 900, m)
    expect(block).toContain('examples of insects')
    expect(block).not.toMatch(/ADHD|Robin|today|beetles/)
    expect(courseBrief('gatherer', req, 900, m)).toBe('')
    expect(courseBrief('adjudicator', req, 900, m)).toBe('')
  })

  it('al reanudar no vuelve a enviar el texto de la pausa ni una conversación previa al borrado', async () => {
    const { m, clock, folder, advance } = setup()
    const conv: MemoryConversation = { id: 'chat:pause', turns: [], source: 'assistant' }
    m.pause(new Date(clock().getTime() + 86_400_000))
    conv.turns.push({ speaker: 'student', text: 'During pause only', date: clock().toISOString() })
    advance(1)
    m.pause(undefined)
    advance(1)
    conv.turns.push({ speaker: 'student', text: 'After pause', date: clock().toISOString() })
    m.observe(conv, false)
    expect(m.disk.loadPending()[0].turns.map(t => t.text)).toEqual(['', 'After pause'])
    m.forgetAll()
    advance(1)
    conv.turns.push({ speaker: 'student', text: 'New start', date: clock().toISOString() })
    const again = new MemoryService({ folder, clock })
    again.observe(conv, false)
    expect(again.disk.loadPending()[0].turns.map(t => t.text)).toEqual(['', '', 'New start'])
  })

  it('olvidar una sola nota invalida la extracción pendiente aunque se reabra el mismo chat', async () => {
    const { m, folder, clock, advance } = setup()
    const note = await m.remember({ text: 'I prefer examples about cities', source: 'student', kind: 'learning' })
    const conv: MemoryConversation = { id: 'chat:forget', source: 'assistant', turns: [{ speaker: 'student', text: note.record!.text, date: clock().toISOString() }] }
    m.observe(conv, false)
    expect(m.disk.loadPending()).toHaveLength(1)
    m.forget([note.record!.id])
    const again = new MemoryService({ folder, clock })
    expect(again.disk.loadPending()).toHaveLength(0)
    advance(1)
    conv.turns.push({ speaker: 'student', text: 'Explain continents', date: clock().toISOString() })
    again.observe(conv, false)
    expect(again.disk.loadPending()[0].turns.map(t => t.text)).toEqual(['', 'Explain continents'])
  })

  it('una extracción no puede retirar recuerdos ajenos aunque invente sus ids', async () => {
    const { m, folder, clock } = setup()
    const saved = await m.remember({ text: 'Review of chemistry', kind: 'goal', source: 'tutor', courseID: 'chem' })
    const model = new MockChatModel(() => ({ events: reply({ text: JSON.stringify({ memories: [], outdated: [saved.record!.id] }) }) }))
    const again = new MemoryService({ folder, clock, model: async () => model })
    again.observe({ id: 'tutor:p', source: 'tutor', courseID: 'physics', turns: [{ speaker: 'student', text: 'My favorite activity is writing short examples of physics.' }] }, false)
    await again.learn('tutor:p')
    expect(again.records().map(r => r.id)).toEqual([saved.record!.id])
  })
})
