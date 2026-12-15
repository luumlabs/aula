// Cruza el plan con toda la agenda local, no solo las ocho fechas de Inicio.
// El primer hueco es el más próximo. En un mismo hueco manda el examen más cercano.
import type { HomeEvent, HomeSummary, StudyWindow } from '../ipc/home'
import { isSampleCourse } from '../samples'
import type { QuietHours } from './types'
import { atMinutes, NIGHT_QUIET, timeMinutes } from './time'

const MIN = 60_000
interface Busy { start: number; end: number; title?: string }
interface Gap { start: number; end: number; before?: string }
type StudyBlock = Pick<HomeEvent, 'start' | 'end' | 'allDay' | 'done' | 'courseId'> & { kind: string; title?: string }
type DayPlan = Pick<HomeSummary, 'today' | 'plan' | 'exams'>

/** Huecos continuos [inicio, fin) en minutos completos. Inicio busca en el día actual, el chat en hasta siete días. */
export function studyGaps(events: readonly StudyBlock[], from: number, until: number, zone: string, quiet: QuietHours | null) {
  const busy: Busy[] = []
  const booked = new Set<string>()
  let estimatedEnds = false
  for (const e of events) {
    if (e.done || isSampleCourse(e.courseId)) continue
    const start = Date.parse(e.start)
    if (!Number.isFinite(start) || start >= until) continue
    // Las fechas de entrega sin hora son plazos, no ocupan el día entero.
    const deadline = e.kind === 'assignment' || e.kind === 'task'
    if (e.allDay && deadline) continue
    const explicit = Date.parse(e.end ?? '')
    const end = e.allDay ? Math.max(atMinutes(start, 0, zone, 1), explicit || 0)
      : explicit > start ? explicit : start + (deadline ? 1 : 60) * MIN
    if (end <= from) continue
    if (!e.allDay && !deadline && !(explicit > start)) estimatedEnds = true
    if (e.kind === 'study' && e.courseId) booked.add(e.courseId)
    busy.push({ start: e.allDay ? atMinutes(start, 0, zone) : start, end, title: e.title })
  }
  for (const q of [quiet, NIGHT_QUIET]) {
    if (!q?.enabled) continue
    const start = timeMinutes(q.from), end = timeMinutes(q.to)
    if (start === end) continue
    // La noche anterior puede extenderse al primer día. Contamos días civiles incluso si cambia la hora.
    for (let d = -1; atMinutes(from, 0, zone, d) < until; d++) {
      busy.push({ start: atMinutes(from, start, zone, d), end: atMinutes(from, end, zone, d + Number(end < start)) })
    }
  }
  busy.push({ start: until, end: until })
  busy.sort((a, b) => a.start - b.start)
  const gaps: Gap[] = []
  let cursor = Math.ceil(from / MIN) * MIN
  for (const block of busy) {
    if (cursor >= until) break
    const end = Math.floor(block.start / MIN) * MIN
    if (end > cursor) gaps.push({ start: cursor, end, ...(block.title ? { before: block.title } : {}) })
    cursor = Math.max(cursor, Math.ceil(block.end / MIN) * MIN)
  }
  return { gaps, booked, estimatedEnds }
}

export function studyWindows(home: DayPlan, events: readonly HomeEvent[], now: number, zone: string, quiet: QuietHours): StudyWindow[] {
  if (home.today.minutesDone >= home.today.minutesGoal) return []
  const { gaps, booked } = studyGaps(events, now, atMinutes(now, 0, zone, 1), zone, quiet)
  const deadlines = new Map<string, number>()
  const exam = (id: string, start: number): void => {
    if (start >= now && start < (deadlines.get(id) ?? Infinity)) deadlines.set(id, start)
  }
  for (const x of home.exams) exam(x.courseId, Date.parse(x.date))
  for (const e of events) {
    if (!e.done && e.kind === 'exam' && e.courseId) exam(e.courseId, Date.parse(e.start))
  }
  const pending = home.plan.filter(p => !p.done && !isSampleCourse(p.courseId) && !booked.has(p.courseId) && p.minutes > 0 && Number.isFinite(p.minutes))
  const near = (id: string): number => {
    const at = deadlines.get(id)
    return at !== undefined && at - now <= 72 * 60 * MIN ? at : Infinity
  }
  pending.sort((a, b) => near(a.courseId) - near(b.courseId))
  const result: StudyWindow[] = []
  for (const gap of gaps) {
    if (result.length === 3) break
    for (const item of pending) {
      const end = gap.start + Math.ceil(item.minutes) * MIN
      if (end > gap.end || end > near(item.courseId)) continue
      const reason = Number.isFinite(near(item.courseId)) ? 'exam' : item.kind === 'cards' || item.kind === 'mistakes' ? 'review' : 'plan'
      result.push({ itemId: item.id, start: new Date(gap.start).toISOString(), end: new Date(end).toISOString(), reason,
        ...(gap.before && gap.end - end <= 60 * MIN ? { before: gap.before } : {}) })
      break
    }
  }
  return result
}
