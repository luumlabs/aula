import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AssistantTurnTrust } from '@engine/assistant'
import type { AssistantCalendar, CampusEvent } from '@engine/calendar'
import { ContentValidator } from '@engine/content/validator'
import type { JSONObject } from '@shared/ai/json'
import { messageText } from '@shared/ai/types'
import { MockChatModel, reply } from '../../ai/testing/mocks'
import { estimateMessages, estimateTools } from '../../ai/loop/contextManager'
import { Library } from '../../store/library'
import { AssistantBroker } from '../broker'
import { newMessage, newThread } from '../models'
import { runTurn, type TurnEvents } from '../session'
import { AssistantStore } from '../store'
import { defaultSettings } from '@shared/settings'
import { StudyCalendarService, type CalendarServiceOptions } from '../../calendar/service'
import * as settings from '../../settings'
import { outputText } from '../toolkit'
import { calendarEventsTool } from './read'

let root: string
const day = '2026-10-12'
const at = (time: string) => new Date(day + 'T' + time + 'Z')
const iso = (time: string) => day + 'T' + time + '+00:00'
const setup = (opts: Partial<CalendarServiceOptions> = {}) => new StudyCalendarService({ root, timeZone: 'UTC', library: null, ...opts })
const busy = (start: string, end: string): CampusEvent => ({
  start: at(start), end: at(end), title: 'Privado', id: start, platformID: 'privada', allDay: false, kind: 'event', isExam: false
})

async function call(calendar: AssistantCalendar | undefined, args: JSONObject) {
  const trust = new AssistantTurnTrust([], false)
  const tool = calendarEventsTool({ calendar, trust })
  const result = await tool.run(args, { signal: new AbortController().signal, callId: 'agenda' })
  return JSON.parse(outputText(result)) as JSONObject
}

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'aula-focus-'))
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(at('08:44:01'))
  vi.spyOn(settings, 'getSettings').mockReturnValue(defaultSettings())
})
afterEach(() => {
  vi.restoreAllMocks()
  vi.useRealTimers()
  rmSync(root, { recursive: true, force: true })
})

describe('calendar_events con focus', () => {
  it('une solapamientos, redondea hacia dentro, admite encaje exacto y nunca modifica las citas', async () => {
    const cal = setup()
    cal.add({ title: 'Secreto', notes: 'Texto privado', start: at('09:30'), end: at('10:10') })
    cal.add({ title: 'Solapa', start: at('09:45'), end: at('10:20:01') })
    cal.add({ title: 'Reunión', start: at('11:10:59'), end: at('11:50') })
    const file = readFileSync(cal.fileURL, 'utf8')
    const r = await call(cal.forAssistant(), { focus: '45', to: day + 'T12:30' })
    expect(r).toMatchObject({
      ok: true, from: iso('08:45'), focus_minutes: 45, matching_gaps: 2, longest_minutes: 49,
      examples: [
        { start: iso('08:45'), end: iso('09:30'), latest_start: iso('08:45') },
        { start: iso('10:21'), end: iso('11:06'), latest_start: iso('10:25') }
      ]
    })
    expect(JSON.stringify(r)).not.toMatch(/Secreto|privado|Solapa|Reunión/i)
    expect(readFileSync(cal.fileURL, 'utf8')).toBe(file)
    expect(await call(cal.forAssistant(), { days_ahead: 1 })).toMatchObject({ ok: true, count: 3, events: expect.any(Array) })
  })

  it('jamás suma trozos separados y ofrece el tramo más largo cuando no cabe la sesión', async () => {
    const cal = setup()
    cal.add({ title: 'Clase', start: at('09:20'), end: at('10:00') })
    const r = await call(cal.forAssistant(), { focus: 45, to: day + 'T10:30' })
    expect(r).toMatchObject({ fits: false, examples: [], longest_minutes: 35, short_by_minutes: 10,
      shorter_option: { start: iso('08:45'), end: iso('09:20') } })
  })

  it('incluye las repeticiones, las citas del día previo y las de varios días con final exclusivo', async () => {
    const cal = setup().forAssistant()
    await cal.addEvent({ title: 'Viaje', allDay: true, start: new Date('2026-10-11'), end: new Date('2026-10-13') })
    await cal.addEvent({ title: 'Diaria', start: at('08:00'), end: at('09:30'), recurrence: 'FREQ=DAILY;COUNT=4' })
    await cal.addEvent({ title: 'Plazo', start: new Date('2026-10-13'), allDay: true, kind: 'assignment' })
    const r = await call(cal, { focus: 30, days_ahead: 2 })
    expect(r).toMatchObject({ fits: true, matching_gaps: 1, examples: [
      { start: '2026-10-13T09:30+00:00', end: '2026-10-13T10:00+00:00', latest_start: '2026-10-13T21:30+00:00' }
    ] })
  })

  it('lee más de 120 citas y ajusta el inicio si la consulta tarda', async () => {
    const events = [...Array.from({ length: 120 }, () => busy('08:15', '08:30')), busy('09:00', '09:30')]
    const cal = setup({ platforms: { isConfigured: () => true, events: async () => {
      vi.setSystemTime(at('08:50:01'))
      return events
    } } }).forAssistant()
    const r = await call(cal, { focus: 10, to: iso('10:00') })
    expect(r).toMatchObject({ from: iso('08:51'), matching_gaps: 1, examples: [
      { start: iso('09:30'), end: iso('09:40'), latest_start: iso('09:50') }
    ] })
    expect(JSON.stringify(r)).not.toContain('Privado')
  })

  it('cuenta un evento largo aún en curso y los cambios locales que llegan durante la consulta', async () => {
    const cal = setup({ platforms: { isConfigured: () => true, events: async () => {
      cal.add({ title: 'Última hora', start: at('10:00'), end: at('11:00') })
      return [{ ...busy('00:00', '10:00'), start: new Date('2026-09-10T01:00Z') }]
    } } })
    const r = await call(cal.forAssistant(), { focus: 30 })
    expect(r.examples).toMatchObject([{ start: iso('11:00') }])
  })

  it('si falla una actualización manual no da por buena la copia anterior de las plataformas', async () => {
    let online = true
    const cal = setup({ platforms: { isConfigured: () => true, events: async () => {
      if (!online) throw new Error('Privado')
      return [busy('09:00', '10:00')]
    } } })
    const calendar = cal.forAssistant()
    expect((await call(calendar, { focus: 30 })).ok).toBe(true)
    online = false
    await cal.refreshFeeds()
    expect((await call(calendar, { focus: 30 })).ok).toBe(false)
    online = true
    await cal.refreshFeeds()
    expect((await call(calendar, { focus: 30 })).ok).toBe(true)
  })

  it('aplica las horas de silencio en la zona del calendario durante el cambio de hora', async () => {
    vi.setSystemTime(new Date('2026-10-31T21:00Z'))
    settings.getSettings().persistent.quietHours = { from: '21:30', to: '08:30' }
    const cal = setup({ timeZone: 'America/New_York' }).forAssistant()
    const r = await call(cal, { focus: 60, days_ahead: 2 })
    expect(r).toMatchObject({ to: '2026-11-02T00:00-05:00', matching_gaps: 2, examples: [
      { start: '2026-10-31T17:00-04:00', latest_start: '2026-10-31T20:30-04:00' },
      { start: '2026-11-01T08:30-05:00', latest_start: '2026-11-01T20:30-05:00' }
    ] })
  })

  it('explica la estimación si una cita no tiene fin y nunca reserva automáticamente', async () => {
    const cal = setup()
    cal.add({ title: 'Clase', start: at('09:00') })
    const r = await call(cal.forAssistant(), { focus: 45 })
    expect(r).toMatchObject({ caution: expect.stringContaining('one hour'), examples: [{ start: iso('10:00') }] })
    expect(cal.ownEvents()).toHaveLength(1)
  })

  it('no infiere disponibilidad si falta una fuente o falla, ni revela detalles del error', async () => {
    const failing = setup({ platforms: {
      isConfigured: () => true, events: async () => [busy('11:00', '12:00')],
      lastStatus: () => [{ accountId: 'uno', label: 'Privado', events: 0, ok: false, error: 'Secreto' }]
    } }).forAssistant()
    const broken = setup({ subscriptions: { events: () => { throw new Error('Secreto') } } }).forAssistant()
    const missing = { ...setup().forAssistant(), intervals: undefined }
    // La segunda consulta también debe detectar el fallo con la respuesta en caché.
    for (const cal of [failing, failing, broken, missing, undefined]) {
      const r = await call(cal, { focus: 60 })
      expect(r.ok).toBe(false)
      expect(JSON.stringify(r)).not.toMatch(/Secreto|Privado|examples/)
    }
  })

  it('rechaza duraciones, horas inexistentes y rangos no válidos antes de leer la agenda', async () => {
    const calendar = setup({ timeZone: 'America/New_York' }).forAssistant()
    const read = vi.fn(calendar.intervals!)
    calendar.intervals = read
    const invalid: JSONObject[] = [
      { focus: 0 }, { focus: 721 }, { focus: 30.5 }, { focus: 'hola' }, { focus: 60, days_ahead: 8 },
      { focus: 60, from: '2026-02-31' }, { focus: 60, to: '2026-10-11' }, { focus: 60, to: '2026-12-20' },
      { focus: 60, from: '2027-03-14T02:30' }, { focus: 60, to: '2026-10-15', days_ahead: 2 }
    ]
    for (const args of invalid) expect((await call(calendar, args)).ok).toBe(false)
    expect(read).not.toHaveBeenCalled()
  })
})

it('en un modelo pequeño carga calendar_events y propone un hueco concreto sin enviar el título ni mostrar permisos', async () => {
  const cal = setup()
  cal.add({ title: 'Privado', start: at('09:00'), end: at('11:00') })
  const model = new MockChatModel([
    { events: reply({ calls: [{ id: 'get', name: 'load_tool', args: '{"name":"calendar_events"}' }] }) },
    { events: reply({ calls: [{ id: 'slots', name: 'calendar_events', args: '{"focus":45}' }] }) },
    { events: reply({ text: 'En Aula hay un hueco de 11:00 a 11:45. ¿Te viene bien?' }) }
  ], { tools: true, contextWindow: 8192 })
  const thread = newThread({ messages: [newMessage('user', '¿Cuándo tengo 45 minutos para estudiar hoy?')] })
  const noop = () => undefined
  const events: TurnEvents = { status: noop, step: noop, text: noop, card: noop, notice: noop, provider: noop, attachments: noop, segmentBreak: noop }
  const last = await runTurn({ thread, message: thread.messages[0], broker: new AssistantBroker(), signal: new AbortController().signal }, {
    library: new Library(root), store: new AssistantStore(join(root, 'Assistant')), model, validator: ContentValidator.withMath(), appLanguage: 'es',
    dailyMinutes: 30, allowWeb: false, interactive: false, calendar: cal.forAssistant()
  }, events)
  expect(last.cards).toHaveLength(0)
  expect(messageText(model.requests[0].messages[0])).toContain('calendar_events with focus')
  expect(model.requests[1].tools?.find(t => t.name === 'calendar_events')?.inputSchema.properties).toHaveProperty('focus')
  const result = model.requests[2].messages.filter(m => m.role === 'tool').map(messageText).join(' ')
  expect(result).toContain(iso('11:45'))
  expect(result).not.toContain('Privado')
  for (const request of model.requests) expect(estimateMessages(request.messages, true) + estimateTools(request.tools ?? [], true)).toBeLessThan(6144)
})
