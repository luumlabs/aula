import { afterEach, describe, expect, it, vi } from 'vitest'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { asidePassages } from '@engine/assistant/aside'
import { sendsToAI } from '@shared/ai/consent'
import { messageText } from '@shared/ai/types'
import { makePack } from '@shared/schema'
import { estimateMessages } from '../ai/loop/contextManager'
import { Library } from '../store/library'
import { MockChatModel, step, type Step } from '../ai/testing/mocks'
import { newMessage, newThread } from './models'
import { AssistantService } from './service'

const cleanup: Array<() => void> = []
afterEach(() => { for (const fn of cleanup.splice(0)) fn() })

function setup(script: Step[] = [step({ text: '<think>privado</think>Porque 5 × 5 = 25.' })], courseID?: string) {
  const root = mkdtempSync(join(tmpdir(), 'aula-inciso-'))
  const library = new Library(root)
  if (courseID) library.createPack(makePack({ id: courseID, title: 'Álgebra' }))
  const model = new MockChatModel(script)
  const create = () => new AssistantService({ root, library: () => library, model: async () => model })
  const service = create()
  cleanup.push(() => { service.shutdown(); rmSync(root, { recursive: true, force: true }) })
  const store = courseID ? service.courseStore(courseID)! : service.global
  const passage = 'La raíz cuadrada de 25 es 5.'
  const source = newMessage('assistant', passage + '\n<tool_call>acción oculta</tool_call>', {
    steps: [], notices: ['nota aparte'], context: { selection: 'otro secreto' }
  })
  const parent = newThread({ courseID, messages: [newMessage('user', 'Pregunta privada'), source] })
  store.save(parent)
  const args = { id: 'inciso', threadId: parent.id, messageId: source.id, passage, text: '¿Por qué?', turn: 0 }
  return { service, create, model, args, store, parent, source }
}

describe('preguntas al margen', () => {
  it('requiere permiso para preguntar, no para cerrar o guardar', () => {
    expect(sendsToAI('chat.askAside', {})).toBe(true)
    expect(sendsToAI('chat.closeAside', {})).toBe(false)
    expect(sendsToAI('chat.saveAside', {})).toBe(false)
  })
  it('aísla del hilo, no envía pasos ni herramientas, recuerda solo el inciso y lo descarta al cerrar', async () => {
    const { args, service, store, model, parent } = setup()
    const initial = readFileSync(store.path(parent.id))
    const result = await service.asides.ask('a', args)
    expect(result.answer).toBe('Porque 5 × 5 = 25.')
    expect(model.requests[0]!.tools).toBeUndefined()
    expect(model.requests[0]!.messages.map(messageText).join(' ')).toContain(args.passage)
    expect(JSON.stringify(model.requests)).not.toMatch(/privad|oculta|nota aparte|otro secreto/)
    await service.asides.ask('a', { ...args, turn: 1, text: '¿Y de 36?' })
    expect(model.requests[1]!.messages.map(messageText).join(' ')).toContain(result.answer)
    service.asides.close('a', args.id)
    expect(() => service.asides.save('a', args.id)).toThrow()
    expect(service.threads()).toHaveLength(1)
    expect(readFileSync(store.path(parent.id))).toEqual(initial)
  })
  it('rechaza textos inyectados, referencias obsoletas o un dispositivo distinto', async () => {
    const { service, args, model } = setup()
    for (const patch of [{ passage: 'sustituido' }, { threadId: 'x' }, { messageId: 'x' }, { turn: 1 }, { turn: 6 }, { text: 'a'.repeat(1201) }]) {
      await expect(service.asides.ask('a', { ...args, ...patch })).rejects.toThrow()
    }
    expect(model.callCount).toBe(0)
    await service.asides.ask('a', args)
    expect(() => service.asides.save('b', args.id)).toThrow()
    service.asides.close('b', args.id)
    await expect(service.asides.ask('a', args)).rejects.toThrow()
    expect(model.callCount).toBe(1)
    service.delete(args.threadId)
    expect(() => service.asides.save('a', args.id)).toThrow()
    expect(service.threads()).toEqual([])
  })
  it.each([undefined, 'algebra'])('solo guarda los intercambios, en su ámbito %s y con el vínculo al reabrir', async courseID => {
    const { service, args, store, create } = setup(undefined, courseID)
    const { question, answer } = await service.asides.ask('a', { ...args, text: 'Mi contraseña de Canvas es abcD1234!' })
    expect(question).not.toContain('abcD1234')
    const id = service.asides.save('a', args.id)
    expect(() => service.asides.save('a', args.id)).toThrow()
    const reopened = create()
    expect(reopened.thread(id)!.messages.map(m => m.text)).toEqual([question, answer])
    expect(reopened.threads().find(t => t.id === id)!.branchOf).toEqual({ threadId: args.threadId, messageId: args.messageId })
    expect(readFileSync(store.path(id), 'utf8')).not.toContain(args.passage)
    if (courseID) {
      expect(reopened.global.threads()).toEqual([])
      expect(reopened.latestTutorThread(courseID).id).toBe(args.threadId)
    }
    reopened.shutdown()
  })
  it('oculta credenciales al renombrar cualquiera de los extremos del enlace', async () => {
    const { service, args } = setup()
    await service.asides.ask('a', args)
    const child = service.asides.save('a', args.id)
    for (const id of [args.threadId, child]) {
      service.rename(id, 'Mi contraseña de Canvas es abcD1234!')
      expect(service.thread(id)!.title).not.toContain('abcD1234')
    }
    expect(JSON.stringify(service.threads())).not.toContain('abcD1234')
  })
  it('cerrar un inciso cancela solo esa petición, incluso con otra en curso', async () => {
    const { service, args, model } = setup([{ hang: true }, { hang: true }])
    const pending = service.asides.ask('a', args)
    const other = service.asides.ask('b', args)
    await vi.waitFor(() => expect(model.callCount).toBe(2))
    await expect(service.asides.ask('a', args)).rejects.toMatchObject({ code: 'busy' })
    service.asides.close('a', args.id)
    await expect(pending).rejects.toThrow()
    expect(model.cancelled).toBe(1)
    service.shutdown()
    await expect(other).rejects.toThrow()
    expect(model.cancelled).toBe(2)
  })
  it('limita el razonamiento previo solo en el motor local y sin llamadas extra', async () => {
    const { model, args, service } = setup()
    await service.asides.ask('a', args)
    expect(model.requests[0]!.extraBody).toBeUndefined()
    Object.assign(model, { kind: 'aula-local' })
    await service.asides.ask('b', args)
    expect(model.requests[1]!.extraBody).toEqual({ chat_template_kwargs: { enable_thinking: false }, reasoning_budget_tokens: 0 })
    expect(model.callCount).toBe(2)
  })
  it('reserva salida y quita parejas completas del historial en modelos pequeños con texto chino', async () => {
    const { service, args, model } = setup([step({ text: '例子'.repeat(400) })])
    model.capabilities.contextWindow = 4096
    for (let turn = 0; turn < 6; turn++) {
      await service.asides.ask('a', { ...args, turn, text: '提问'.repeat(330) })
      const r = model.requests.at(-1)!
      expect(estimateMessages(r.messages, true) + r.maxTokens!).toBeLessThan(4096)
      expect(r.messages.length % 2).toBe(0)
    }
    expect(model.requests.at(-1)!.messages.length).toBe(4)
    model.capabilities.contextWindow = 2048
    await expect(service.asides.ask('b', { ...args, text: '问题'.repeat(550) })).rejects.toMatchObject({ code: 'ai_context' })
    expect(model.callCount).toBe(6)
  })
  it('recorta en pasajes sin truncar caracteres y omite bloques y contexto incrustado', () => {
    const long = '🌅'.repeat(1200)
    const parts = asidePassages(newMessage('assistant', long + '\n```aula-block\n{"content":"dato"}\n```'))
    expect(parts.length).toBe(2)
    expect(parts.join('')).toBe(long)
    expect(asidePassages(newMessage('user', 'figura', { context: { blockID: 'block' } }))).toEqual([])
    expect(asidePassages(newMessage('assistant', 'error', { failed: true }))).toEqual([])
  })
})
