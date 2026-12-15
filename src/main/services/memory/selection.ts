// La vista previa y los turnos usan exactamente la misma selección. Los motivos son códigos, no texto del estudiante.
import { contentHash, sensitiveReason } from '@engine/assistant'
import type { MemoryReason, MemorySelection } from '@shared/ipc/memory'
import { isActive, isCoreKind, modelSafe, purposeCourse, type MemoryPurpose, type MemoryRecord } from './models'
import { assembleMemory } from './prompts'
import { diversify, rankMemories, recency } from './ranker'

export function isTrivialQuery(q: string): boolean {
  const t = q.trim().toLowerCase().replace(/[.!?¡¿,;:…\s]+/g, ' ').trim()
  if (/\p{Script=Han}/u.test(t)) {
    const compact = t.replace(/[\s\p{P}]/gu, '')
    return Array.from(compact).length < 2 || /^(?:好|好的|行|可以|收到|明白了?|知道了|了解了?|没问题)?(?:谢谢你?|多谢|感谢)?$/.test(compact)
  }
  if (Array.from(t).length < 4) return true
  return /^(ok|okay|okey|vale|va|gracias|muchas gracias|thanks|thank you|thx|si|sí|no|yes|yep|nope|perfecto|genial|bien|de acuerdo|entendido|listo|hecho|claro|cool|nice|great|got it|sounds good)( (gracias|thanks))?$/.test(t)
}

/** En el tutor nunca se mezclan asignaturas. Un curso nuevo solo puede aprovechar práctica afín de otra asignatura. */
function eligible(r: MemoryRecord, purpose: MemoryPurpose, course: string | undefined): boolean {
  if (purpose.kind === 'courseCreation') {
    if (r.sensitive || sensitiveReason(r.text) || (r.courseTitle && sensitiveReason(r.courseTitle)) || r.focus) return false
    if (r.courseID && r.courseID !== course) return r.source === 'practice' && !r.editedByStudent && ['difficulty', 'mistake', 'strength'].includes(r.kind)
    return ['learning', 'preference', 'goal', 'mistake', 'difficulty', 'strength'].includes(r.kind)
  }
  if (r.courseID && (course || r.focus)) return r.courseID === course
  return true
}

export function selectMemory(records: readonly MemoryRecord[], vectors: ReadonlyMap<string, number[]>, queryVector: number[] | undefined,
  query: string, purpose: MemoryPurpose, budget: number, now: Date): { text: string; selection: MemorySelection[] } {
  const course = purposeCourse(purpose)
  const active = records.filter(r => isActive(r, now) && modelSafe(r) && eligible(r, purpose, course))
  if (!active.length || budget <= 80) return { text: '', selection: [] }
  const strength = (r: MemoryRecord) => r.confidence * 0.6 + recency(r.updatedAt, now) * 0.4 + (r.editedByStudent ? 0.2 : 0)
  const byStrength = (a: MemoryRecord, b: MemoryRecord) => strength(b) - strength(a)
  const ordered: MemoryRecord[] = []
  const reasons = new Map<string, MemoryReason>()
  const texts = new Set<string>()
  const add = (r: MemoryRecord | undefined, reason: MemoryReason) => {
    if (!r || reasons.has(r.id)) return
    const key = contentHash(r.text)
    if (texts.has(key)) return
    texts.add(key)
    reasons.set(r.id, reason)
    ordered.push(r)
  }
  // Una prioridad temporal del curso gana a una general. Al caducar deja de participar sin tocar el perfil.
  const focus = active.filter(r => r.focus).sort((a, b) =>
    Number(!!b.courseID) - Number(!!a.courseID) || b.updatedAt.localeCompare(a.updatedAt)).slice(0, 3)
  for (const r of focus) add(r, 'focus')
  // Una preferencia temporal con la misma clave eclipsa la normal sin editarla.
  const saved = active.filter(r => !r.focus && !focus.some(f => f.key && f.key === r.key && f.courseID === r.courseID))
  const relevant = !isTrivialQuery(query)
    ? diversify(rankMemories(query, saved, vectors, queryVector, now, course), vectors, 6).map(h => h.record)
    : []
  const study = course ? saved.filter(r => r.courseID === course).sort(byStrength).slice(0, 4) : []
  const profile = saved.filter(r => !r.courseID && isCoreKind(r.kind)).sort(byStrength).slice(0, 5)
  const exams = saved.filter(r => r.kind === 'exam').sort((a, b) => {
    if ((a.courseID === course) !== (b.courseID === course)) return a.courseID === course ? -1 : 1
    return (a.expiresAt ? Date.parse(a.expiresAt) : Infinity) - (b.expiresAt ? Date.parse(b.expiresAt) : Infinity)
  }).slice(0, purpose.kind === 'assistant' ? 4 : 2)
  // Intercalar en vez de llenar primero todo el espacio con un perfil largo.
  for (let i = 0; i < Math.max(relevant.length, study.length, profile.length, exams.length); i++) {
    add(relevant[i], 'match')
    add(study[i], 'course')
    add(profile[i], 'profile')
    add(exams[i], 'exam')
  }
  saved.filter(r => !r.courseID && ['goal', 'schedule', 'platform'].includes(r.kind)).sort(byStrength).slice(0, 3).forEach(r => add(r, 'plan'))
  const { text, used } = assembleMemory(ordered, purpose, budget)
  return { text, selection: used.map(id => ({ id, reason: reasons.get(id)! })) }
}
