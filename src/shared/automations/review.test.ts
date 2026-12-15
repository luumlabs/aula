import { describe, expect, it } from 'vitest'
import { defaultSchedule } from './defaults'
import { needsYou, visibleEntries } from './inbox'
import { inboxReview } from './review'
import type { AutomationItemView, AutomationOutcome, InboxEntry } from './types'

const now = Date.parse('2026-12-08T16:30:00Z')
const time = (minutes: number) => new Date(now + minutes * 60_000).toISOString()
const entry = (id: string, o: Partial<InboxEntry> = {}): InboxEntry => ({
  id, threadID: 'test', kind: 'reminder', priority: 2, title: 'Entrega', preview: '', source: 'Calendario',
  date: time(-10), read: false, archived: false, resurfaced: false, dedupeKey: id, notified: false, ...o
})
const check = (id: string, outcome: AutomationOutcome, at: number): AutomationItemView => ({
  automation: {
    id, title: id, instruction: '', enabled: true, origin: 'student', untilFound: false, notify: 'news', schedule: defaultSchedule('daily'),
    capabilities: ['platform'], created: time(-30), updated: time(-30), platformIDs: []
  },
  running: false, completed: false, runCount: 20, consecutiveFailures: 0, lastRun: time(at), lastOutcome: outcome
})

describe('repaso de Novedades', () => {
  it('ordena por prioridad y luego por la cita real, sin deducir plazos del título', () => {
    const entries = [
      entry('texto', { title: '¡Urgente, queda un minuto!', date: time(-1) }),
      entry('lejos', { eventAt: time(90), date: time(-2) }),
      entry('primero', { eventAt: time(30), date: time(-3) }),
      entry('oferta', { kind: 'offer', priority: 1, eventAt: time(10) })
    ]
    expect(visibleEntries(entries, { filter: 'attention', now }).map((e) => e.id)).toEqual(['primero', 'lejos', 'texto', 'oferta'])
    expect(inboxReview(entries, [], undefined, now)).toMatchObject({ pending: 4, first: { id: 'primero' }, through: time(-1) })
    expect(entries[0].id).toBe('texto')
  })

  it('mantiene el historial pero no recomienda avisos pasados, sustituidos, pospuestos, archivados, leídos o ya repasados', () => {
    const entries = [
      entry('pasado', { eventAt: time(0) }), entry('antiguo', { superseded: true }), entry('más tarde', { snoozedUntil: time(5) }),
      entry('archivo', { archived: true }), entry('leído', { read: true }), entry('visto', { date: time(-15) })
    ]
    expect(needsYou(entries[0], now)).toBe(false)
    expect(needsYou(entries[1], now)).toBe(false)
    expect(visibleEntries(entries, { now }).map((e) => e.id)).toContain('pasado')
    expect(inboxReview(entries, [], time(-15), now)).toBeNull()
    const back = { ...entries[2], date: time(6), resurfaced: true }
    expect(inboxReview([back], [], time(1), now + 360_000)?.first?.id).toBe('más tarde')
  })

  it('cuenta el último resultado de cada automatización, destaca bloqueos, y no necesita avisos ni otra ejecución', () => {
    const items = [check('viejo', 'failed', -15), check('hecho', 'done', -1), check('sin cambios', 'nothingNew', -6), check('sesión', 'needsSignIn', -9)]
    const review = inboxReview([], items, time(-15), now)
    expect(review).toMatchObject({ pending: 0, blocked: 1, quiet: 1, through: time(-1) })
    expect(review?.checks.map((x) => x.automation.id)).toEqual(['sesión', 'hecho', 'sin cambios'])
    expect(inboxReview([], items, review?.through, now)).toBeNull()
    expect(inboxReview([entry('nuevo', { date: time(0) })], items, review?.through, now)).toMatchObject({ pending: 1, checks: [] })
  })

  it('una comprobación interna del calendario sin nada que avisar no vuelve a abrir el repaso', () => {
    const item = check('fechas', 'nothingNew', -1)
    item.automation.routine = 'examOffers'
    expect(inboxReview([], [item], undefined, now)).toBeNull()
  })
})
