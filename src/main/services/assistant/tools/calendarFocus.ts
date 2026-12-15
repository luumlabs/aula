// Modo de solo lectura de calendar_events. La IA recibe ejemplos de huecos, nunca el texto de las citas.
import { parseDate } from '@engine/assistant'
import { localTimeZone, parseInstant, toolISO, type AssistantCalendar } from '@engine/calendar'
import { studyGaps } from '@shared/automations/studyWindows'
import { atMinutes } from '@shared/automations/time'
import { getSettings } from '../../settings'
import { outError, outJSON, type ToolArgs } from '../toolkit'

const MIN = 60_000
const unavailable = () => outError('The calendar could not be checked completely.', 'Do not claim availability or suggest times. Ask the student to check or refresh the calendar.')

/** La zona de la agenda manda salvo que venga explícito el desfase. Rechaza horas locales inexistentes. */
function boundary(raw: string, zone: string): number | undefined {
  const s = raw.trim().replace(' ', 'T')
  if (/(?:Z|[+-]\d{2}:?\d{2})$/i.test(s)) return parseDate(s)?.getTime()
  const date = parseInstant(s, zone)?.date
  if (!date || !toolISO(date, false, zone).startsWith(s.slice(0, 16))) return undefined
  return date.getTime()
}

export async function calendarFocus(cal: AssistantCalendar, a: ToolArgs) {
  const focus = a.number('focus')
  if (!focus || !Number.isInteger(focus) || focus < 5 || focus > 720) return outError('focus must be 5–720 whole minutes.')
  const zone = cal.timeZone ?? localTimeZone()
  const now = Date.now()
  const days = a.v.days_ahead == null ? 1 : a.number('days_ahead')
  if (!days || !Number.isInteger(days) || days < 1 || days > 7 || (a.v.to != null && a.v.days_ahead != null)) {
    return outError('For focus use either to (exclusive) or days_ahead (1–7 calendar days).')
  }
  const from = a.v.from == null ? now : boundary(a.string('from') ?? '', zone)
  if (from === undefined) return outError('Use a valid ISO from date or local time.')
  const to = a.v.to == null ? atMinutes(from, 0, zone, days) : boundary(a.string('to') ?? '', zone)
  if (to === undefined || to <= Math.max(now, from) || to > atMinutes(from, 0, zone, 7)) {
    return outError('Use a future end after from, covering up to 7 calendar days. A date without a time ends the search at its start.')
  }
  if (!cal.intervals) return unavailable()
  try {
    // Incluye los eventos sin hora de fin que podrían solaparse desde la noche anterior.
    const snap = await cal.intervals(new Date(atMinutes(from, 0, zone, -1)), new Date(to))
    if (snap.incomplete) return unavailable()
    const quiet = getSettings().persistent.quietHours
    // Una lectura lenta no puede dejar el primer ejemplo en el pasado.
    const start = Math.ceil(Math.max(Date.now(), from) / MIN) * MIN
    if (start >= to) return outError('There are no whole minutes left in that range.')
    const { gaps, estimatedEnds } = studyGaps(snap.events, start, to, zone, quiet ? { ...quiet, enabled: true } : null)
    const iso = (ms: number): string => toolISO(new Date(ms), false, zone)
    const matches = gaps.filter(g => g.end - g.start >= focus * MIN)
    const examples = matches.slice(0, 3).map(g => ({
      start: iso(g.start), end: iso(g.start + focus * MIN), latest_start: iso(g.end - focus * MIN)
    }))
    const longest = gaps.reduce<typeof gaps[number] | undefined>((best, g) => !best || g.end - g.start > best.end - best.start ? g : best, undefined)
    const longestMinutes = longest ? (longest.end - longest.start) / MIN : 0
    return outJSON({
      ok: true, time_zone: zone, from: iso(start), to: iso(to), focus_minutes: focus, fits: matches.length > 0,
      matching_gaps: matches.length, examples, longest_minutes: longestMinutes,
      ...(matches.length ? {} : { short_by_minutes: focus - longestMinutes }),
      ...(!matches.length && longest && longestMinutes >= 5 ? { shorter_option: { start: iso(longest.start), end: iso(longest.end) } } : {}),
      ...(snap.fetchedAt ? { platforms_read_at: iso(snap.fetchedAt.getTime()) } : {}),
      ...(estimatedEnds ? { caution: 'Some events have no end. Aula counted one hour for those. Confirm their duration.' } : {}),
      scope: 'Only gaps in the Aula calendar outside quiet hours. Confirm availability with the student. Nothing was booked.'
    })
  } catch {
    return unavailable()
  }
}
