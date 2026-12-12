// Una cuadrícula compartida por la tinta, la reproducción y la comparación. La IA no
// califica el dibujo y los trazos no salen de la pantalla ni se guardan en el curso.
import type { PlotSpec } from '@shared/schema/plot'
import { MathParser, evaluateDouble, freeVariables, toLatex, nodeCount, functionNames } from '@engine/math'

export const WORLDS = {
  solar: { expr: '100*cos(x*pi/180)', lo: 0, hi: 90, top: 100, unit: '°', output: '%' },
  cone: { expr: '100*(x/100)^(1/3)', lo: 0, hi: 100, top: 100, unit: '%', output: '%' },
  garden: { expr: 'x^2', lo: 0, hi: 10, top: 100, unit: ' m', output: ' m²' },
  lamp: { expr: '100/x^2', lo: 1, hi: 5, top: 100, unit: ' m', output: '%' }
} as const
export type World = keyof typeof WORLDS
export const worldIds = Object.keys(WORLDS) as World[]
export const N = 80
export interface Trial {
  expr: string
  tex: string
  world?: World
  x: number[]
  y: number[]
  floor: number
  top: number
  unit: string
  output: string
  invertible: boolean
}
export const bound = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))
const line = (a: number, b: number, t: number) => a + (b - a) * t

const simple = new Set(['sqrt','cbrt','abs','sin','cos','tan','asin','acos','atan','exp','ln','log','log10','log2','sinh','cosh','tanh','min','max','pow'])

/** Solo funciones escalares en un intervalo cerrado. El sobremuestreo descarta polos,
 * saltos bruscos y oscilaciones que se confundirían con una curva distinta al trazarla. */
export function sampleCurve(expr: string, lo: number, hi: number, degrees = false, preset?: string): Trial | undefined {
  if (!expr || expr.length > 160 || !(hi > lo) || !Number.isFinite(hi - lo) || Math.max(Math.abs(lo), Math.abs(hi)) > 1e9) return
  try {
    const tree = MathParser.parse(expr)
    if ([...functionNames(tree)].some(name => !simple.has(name)) || nodeCount(tree) > 72 || [...freeVariables(tree)].join(',') !== 'x') return
    const x: number[] = [], y: number[] = [], dense: number[] = []
    for (let i = 0; i <= 8 * N; i++) {
      const v = i === 8 * N ? hi : line(lo, hi, i / (8 * N))
      const result = evaluateDouble(tree, { x: v }, degrees ? 'degrees' : 'radians')
      if (!Number.isFinite(result) || Math.abs(result) > 1e10) return
      dense.push(result)
      if (i % 8 === 0) { x.push(v); y.push(result) }
    }
    const min = Math.min(...dense), max = Math.max(...dense), span = max - min
    if (span < 1e-8 || span < Math.max(Math.abs(min), Math.abs(max)) * 1e-5 || hi - lo < 1e-6 * Math.max(1, Math.abs(lo), Math.abs(hi))) return
    const world = worldIds.find((id) => {
      const w = WORLDS[id]
      return id === preset && !degrees && w.expr === expr && w.lo === lo && w.hi === hi
    })
    if (preset !== undefined && !world) return
    for (let i = 1; i < dense.length; i++) {
      if (Math.abs(dense[i] - dense[i - 1]) > 0.12 * span) return
      const j = Math.floor(i / 8)
      if (i % 8 && Math.abs(dense[i] - line(y[j], y[j + 1], (i % 8) / 8)) > span * 0.09) return
    }
    if (world === 'solar') y[N] = 0
    const dir = Math.sign(y[N] - y[0])
    const invertible = dense.slice(1).every((v, i) => (v - dense[i]) * dir > 0)
    const w = world && WORLDS[world]
    return {
      expr, x, y, world, invertible, tex: world === 'cone' ? 'y=100\\sqrt[3]{x/100}' : 'y=' + toLatex(tree),
      floor: w ? 0 : min, top: w ? w.top : max, unit: w ? w.unit : '', output: w ? w.output : ''
    }
  } catch { return }
}

export function trialFor(plot: PlotSpec): Trial | undefined {
  if (plot.curves.length !== 1 || plot.parametric.length || plot.polar.length) return
  const c = plot.curves[0]
  const lo = c.domainMin ?? plot.xMin, hi = c.domainMax ?? plot.xMax
  if (lo == null || hi == null || c.domainMinOpen || c.domainMaxOpen) return
  return sampleCurve(c.expr, Math.max(lo, plot.xMin ?? lo), Math.min(hi, plot.xMax ?? hi), c.degrees, plot.prediction ? plot.predictionWorld : undefined)
}

// Los extremos son los dos datos de partida. Entre los puntos que marca el
// estudiante interpolamos, sin consultar el resultado de la función.
export type Ink = (number | null)[]
export function blank(t: Trial): Ink {
  const a: Ink = Array(N + 1).fill(null)
  a[0] = t.y[0]
  a[N] = t.y[N]
  return a
}
export function stroke(t: Trial, ink: Ink, index: number, value: number, previous?: number): Ink {
  if (!Number.isFinite(index) || !Number.isFinite(value)) return ink
  const i = bound(Math.round(index), 1, N - 1)
  const a = ink.slice()
  a[i] = bound(value, t.floor, t.top)
  if (previous != null && previous !== i && a[previous] != null) {
    const from = a[previous]
    for (let j = Math.min(i, previous) + 1; j < Math.max(i, previous); j++) {
      a[j] = line(from, a[i], (j - previous) / (i - previous))
    }
  }
  return a
}
export function interpolate(ink: Ink): number[] {
  const path: number[] = []
  let last = 0
  ink.forEach((v, i) => {
    if (v == null) return
    for (let j = last + 1; j < i; j++) path[j] = line(path[last], v, (j - last) / (i - last))
    path[i] = v
    last = i
  })
  return path
}

export function compare(t: Trial, sketch: number[]) {
  const gap = t.y.map((v, i) => Math.abs(v - sketch[i]))
  const peak = gap.indexOf(Math.max(...gap))
  const error = gap[peak] / (t.top - t.floor)
  // La segunda pregunta invierte los ejes cerca del mayor desacuerdo. Evitar
  // ambos anclajes y las zonas indistinguibles al redondear.
  const target = bound(Math.round((error <= 0.04 ? N * .38 : peak) / 4) * 4, 8, N - 8)
  const chord = t.y.map((_, i) => line(t.y[0], t.y[N], i / N))
  const linear = error > .1 && sketch.every((v, i) => Math.abs(chord[i] - v) < .055 * (t.top - t.floor))
  return { peak: error < 1e-8 ? N / 2 : peak, close: error <= 0.04, target, linear }
}
