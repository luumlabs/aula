// El reloj es entero. Cualquier fotograma se obtiene sin reproducir los anteriores.
import type { DrawingBlock } from '@shared/schema/common'
import type { ShotAction } from '@shared/schema/drawing'
import { isObjectName } from './objects'

export const FILM_FPS = 8
export interface Shot {
  asset: string
  title: string
  caption: string
  action: ShotAction
  start: number
  frames: number
}
export interface Film {
  lab?: DrawingBlock['lab']
  pages?: DrawingBlock['pages']
  shots: Shot[]
  frames: number
}

// Un único criterio para validar el guion y ofrecer el repaso.
export function distinctShotTitles(titles: readonly string[]): boolean {
  return new Set(titles.map(t => t.normalize('NFC').trim().replace(/\s+/g, ' ').toLowerCase())).size === titles.length
}

function direction(asset: string): ShotAction {
  switch (asset) {
    case 'sun': case 'rocket': case 'moon': return 'rise'
    case 'rain': case 'drop': return 'fall'
    case 'gear': case 'turbine': return 'spin'
    case 'bulb': case 'flame': case 'heart': case 'speaker': return 'glow'
    case 'tree': case 'leaf': case 'sprout': case 'seed': return 'grow'
    case 'wave': case 'panel': case 'battery': case 'server': return 'flow'
    default: return 'still'
  }
}

/** Si un paso pierde su protagonista al editar el curso, queda disponible el dibujo con sus pasos. */
export function filmFromDrawing(drawing: DrawingBlock): Film | undefined {
  const { steps, items } = drawing
  if ((drawing.playback !== 'film' && drawing.playback !== 'page') || !steps || steps.length < 2 || steps.length > 6 || drawing.params?.length || drawing.time) return
  const shots: Shot[] = []
  let frames = 0
  for (const step of steps) {
    const id = step.highlight?.[0]
    const actor = id && items.find((it) => it.id === id && it.kind === 'object')
    if (!actor || !actor.object || !isObjectName(actor.object) || !step.title?.trim() || !step.md?.trim()) return
    const asset = actor.object.trim().toLowerCase()
    const length = Math.min(14, Math.max(4, 1 + Math.ceil(Array.from(step.md).length / 14))) * FILM_FPS
    shots.push({ asset, title: step.title, caption: step.md, action: step.action ?? direction(asset), start: frames, frames: length })
    frames += length
  }
  return { shots, frames, lab: drawing.lab, pages: drawing.pages }
}

export function filmFrame(film: Film, at: number, reduced = false) {
  const frame = Math.min(film.frames - 1, Math.max(0, Math.floor(at)))
  const index = film.shots.findIndex((s) => frame < s.start + s.frames)
  const shot = film.shots[index]
  const local = frame - shot.start
  // El cartel y el modo sin movimiento enseñan el dibujo terminado.
  const still = reduced || frame === 0
  const progress = still ? 1 : Math.min(1, local / 14)
  const lift = (1 - progress) ** 2
  const phase = still ? 0 : (local % 16) * Math.PI / 8
  return {
    index, shot, local, cel: still ? 0 : Math.floor(local / 2) % 4,
    draw: still ? 1 : Math.min(1, (local + 1) / 7),
    fill: still ? 1 : Math.min(1, Math.max(0, (local - 3) / 5)),
    dy: shot.action === 'rise' ? 39 * lift : shot.action === 'fall' ? -39 * lift : 0,
    scale: shot.action === 'grow' ? 1 - 0.62 * lift : 1,
    turn: still || shot.action !== 'spin' ? 0 : (local * 9) % 360,
    glow: shot.action === 'glow' ? (0.74 + 0.24 * Math.sin(phase)) * progress : 0,
    flow: shot.action === 'flow' ? (still ? 0.55 : local % 18 / 18) : undefined
  }
}
