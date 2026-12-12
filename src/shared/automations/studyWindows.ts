// Cruza el plan con toda la agenda local, no solo las ocho fechas de Inicio.
// El primer hueco es el más próximo. En un mismo hueco manda el examen más cercano.
import type { HomeEvent, HomeSummary, StudyWindow } from '../ipc/home'
import { isSampleCourse } from '../samples'
import type { QuietHours } from './types'
import { atMinutes, NIGHT_QUIET, timeMinutes } from './time'

const MIN = 60_000
interface Busy { start: number; end: number; title?: string }
type DayPlan = Pick<HomeSummary, 'today' | 'plan' | 'exams'>

export function studyWindows(home: DayPlan, events: readonly HomeEvent[], now: number, zone: string, quiet: QuietHours): StudyWindow[] {
  if (home.today.minutesDone >= home.today.minutesGoal) return []
  const midnight = atMinutes(now, 0, zone, 1)
  const busy: Busy[] = []
  const booked = new Set<string>()
  const deadlines = new Map<string, number>()
  const exam = (id: string, start: number): void => {
    if (start >= now && start < (deadlines.get(id) ?? Infinity)) deadlines.set(id, start)
  }
  for (const x of home.exams) exam(x.courseId, Date.parse(x.date))
  for (const e of events) {
    if (e.done || isSampleCourse(e.courseId)) continue
    const start = Date.parse(e.start)
    if (!Number.isFinite(start)) continue
    if (e.kind === 'exam' && e.courseId) exam(e.courseId, start)
    if (start >= midnight) continue
    const explicit = Date.parse(e.end ?? '')
    const end = e.allDay ? Math.max(atMinutes(start, 0, zone, 1), explicit || 0)
      : explicit > start ? explicit : start + (e.kind === 'assignment' || e.kind === 'task' ? 1 : 60) * MIN
    if (end <= now) continue
    if (e.kind === 'study' && e.courseId) booked.add(e.courseId)
    // Las fechas de entrega sin hora son plazos, no ocupan el día entero.
    if (e.allDay && (e.kind === 'assignment' || e.kind === 'task')) continue
    busy.push({ start: e.allDay ? atMinutes(start, 0, zone) : start, end, title: e.title })
  }
  for (const q of [quiet, NIGHT_QUIET]) {
    const from = timeMinutes(q.from), to = timeMinutes(q.to)
    if (!q.enabled || from === to) continue
    for (const d of [-1, 0]) {
      busy.push({ start: atMinutes(now, from, zone, d), end: atMinutes(now, to, zone, d + Number(to < from)) })
    }
  }
  busy.push({ start: midnight, end: midnight })
  busy.sort((a, b) => a.start - b.start)
  const pending = home.plan.filter(p => !p.done && !isSampleCourse(p.courseId) && !booked.has(p.courseId) && p.minutes > 0 && Number.isFinite(p.minutes))
  const near = (id: string): number => {
    const at = deadlines.get(id)
    return at !== undefined && at - now <= 72 * 60 * MIN ? at : Infinity
  }
  pending.sort((a, b) => near(a.courseId) - near(b.courseId))
  const result: StudyWindow[] = []
  let cursor = Math.ceil(now / MIN) * MIN
  for (const block of busy) {
    if (cursor >= midnight || result.length === 3) break
    if (block.start > cursor) {
      for (const item of pending) {
        const end = cursor + Math.ceil(item.minutes) * MIN
        if (end > block.start || end > near(item.courseId)) continue
        const reason = Number.isFinite(near(item.courseId)) ? 'exam' : item.kind === 'cards' || item.kind === 'mistakes' ? 'review' : 'plan'
        result.push({ itemId: item.id, start: new Date(cursor).toISOString(), end: new Date(end).toISOString(), reason,
          ...(block.title && block.start - end <= 60 * MIN ? { before: block.title } : {}) })
        break
      }
    }
    cursor = Math.max(cursor, Math.ceil(block.end / MIN) * MIN)
  }
  return result
}
