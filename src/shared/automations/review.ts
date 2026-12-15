// Repaso de «Novedades». Lee el estado ya cargado de las automatizaciones, sin pedir otra ejecución, abrir plataformas
// ni recorrer los archivos del historial. Solo se conoce la última pasada de cada una.
import { byAttention, countsAsUnread, needsYou, staleEvent } from './inbox'
import type { AutomationItemView, AutomationOutcome, InboxEntry, ISODate } from './types'

export interface ReviewedCheck {
  automation: AutomationItemView['automation']
  at: ISODate
  outcome: AutomationOutcome
  blocked: boolean
}

export interface InboxReview {
  through: ISODate
  pending: number
  first?: InboxEntry
  checks: ReviewedCheck[]
  blocked: number
  quiet: number
}

export function inboxReview(entries: readonly InboxEntry[], items: readonly AutomationItemView[], reviewedAt: ISODate | undefined, now: number): InboxReview | null {
  const since = (reviewedAt && Date.parse(reviewedAt)) || 0
  let through = since
  const pending: InboxEntry[] = []
  for (const e of entries) {
    const at = Date.parse(e.date)
    if (!(at > since) || !countsAsUnread(e, now) || staleEvent(e, now)) continue
    pending.push(e)
    through = Math.max(through, at)
  }
  const checks: ReviewedCheck[] = []
  for (const { automation, lastRun, lastOutcome } of items) {
    if (!lastRun || !lastOutcome || !(Date.parse(lastRun) > since)) continue
    // Las comprobaciones internas de fechas sin resultado no dejan historial ni son una novedad.
    if ((automation.routine === 'deadlineReminders' || automation.routine === 'examOffers') && lastOutcome === 'nothingNew') continue
    const blocked = lastOutcome === 'failed' || lastOutcome === 'needsSignIn' || lastOutcome === 'budget'
    checks.push({ automation, at: lastRun, outcome: lastOutcome, blocked })
    through = Math.max(through, Date.parse(lastRun))
  }
  if (through === since) return null
  pending.sort((a, b) => Number(needsYou(b, now)) - Number(needsYou(a, now)) || byAttention(a, b))
  checks.sort((a, b) => Number(b.blocked) - Number(a.blocked) || Date.parse(b.at) - Date.parse(a.at))
  return {
    through: new Date(through).toISOString(), pending: pending.length, first: pending[0], checks,
    blocked: checks.filter((c) => c.blocked).length, quiet: checks.filter((c) => c.outcome === 'nothingNew').length
  }
}
