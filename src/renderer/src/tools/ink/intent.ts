import { fitCurve } from './fit'
import { transcribe } from './handwriting'
import { plot, H, W, type Stroke } from './math'
import type { Mode, Page } from './session'

function bounds(ink: Stroke[]) {
  const points = ink.flat()
  const x = points.map(p => p.x), y = points.map(p => p.y)
  return { left: Math.min(...x), right: Math.max(...x), top: Math.min(...y), bottom: Math.max(...y) }
}

// Solo proponer una curva si es grande y coherente. Priman los símbolos compuestos,
// fracciones y ecuaciones. La elección manual conserva la misma tinta.
export function interpret(page: Page, force?: Mode) {
  const { ink, text } = page
  const override = force ?? page.mode
  const raw = text ?? transcribe(ink)
  const reading = raw.replace(/^([^=]+)=\s*\??$/, (_, lhs: string) => /[xy]/i.test(lhs) ? raw : lhs)
  const math = !!reading && !!plot(reading)
  if (override === 'free' || (!override && text && !math && /[¿?¡!]|\p{L}{4,}|[\u3400-\u9fff]/u.test(text))) return { mode: 'free' as const, text: text ?? '' }
  const box = bounds(ink)
  const size = Math.max(box.right - box.left, box.bottom - box.top)
  const curve = ink.length && !override && text === undefined && !(math && ((ink.length >= 2 && reading.length >= 2) || /^\d+$/.test(reading) && reading !== '0')) &&
    !/[=^]/.test(reading) && !reading.startsWith('((') && (size > 155 || (!math && size > 105))
  if (curve || override === 'sketch') {
    const fit = fitCurve(ink, 50)
    if (fit || override) return { mode: 'sketch' as const, text: text ?? fit?.formula ?? '', fit }
  }
  if (!override && !math && ink.length > 0 && text === undefined && !/[=^]/.test(reading))
    return { mode: 'free' as const, text: '' }
  return { mode: 'write' as const, text: reading }
}

// Respuesta en el mayor margen libre. Si no cabe se prolonga el papel hacia abajo.
export function spaceFor(ink: Stroke[]) {
  if (!ink.length) return 'center'
  const b = bounds(ink)
  if (b.right < W * 0.54) return 'right'
  if (b.left > W * 0.46) return 'left'
  if (b.bottom < H * 0.5) return 'bottom'
  if (b.top > H * 0.5) return 'top'
  return 'after'
}
