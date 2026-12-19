// Todos los cálculos usan el mismo árbol de expresiones que la graficadora, nunca código del modelo.
import { MathParser } from '@engine/math/parse/parser'
import { E, freeVariables, type Expr } from '@engine/math/core/expr'
import { toLatex } from '@engine/math/print/latex'
import { trace, type Pt } from '../../blocks/plot/compile'
import { toClosure } from '../grapher/lib/compile'
import { roots } from '../grapher/lib/notable'

export type Point = Pt
export type Stroke = Point[]
export const W = 600, H = 400
export const toPaper = ({ x, y }: Point, unit: number) => ({ x: W / 2 + x * unit, y: H / 2 - y * unit })
export const fromPaper = ({ x, y }: Point, unit: number) => ({ x: (x - W / 2) / unit, y: (H / 2 - y) / unit })
export const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)
export const pretty = (v: number) => Number(Math.abs(v) < 0.001 && Math.abs(v) >= 1e-10 ? v.toPrecision(4) : v.toFixed(3)).toString()
export interface Plot {
  latex: string
  paths: Stroke[]
  cuts: Point[]
  value?: number
  expression?: string
  vertical: boolean
  visible: boolean
  note: string | null
}

function supported(e: Expr): boolean {
  if (e.type === 'call') return /^(sin|cos|tan|asin|acos|atan|sqrt|cbrt|abs|ln|log|exp|sinh|cosh|tanh)$/.test(e.name) && e.args.every(supported)
  if (e.type === 'binary') return supported(e.left) && supported(e.right)
  if (e.type === 'unary') return e.op !== 'factorial' && supported(e.arg)
  return e.type !== 'variable' || e.name === 'x' || e.name === 'y'
}

type Field = (x: number, y: number) => number

// Celdas de nivel cero. Se refina cada arista y se descartan saltos (p. ej. polos).
// Funciona también si a una misma abscisa le corresponden varias ordenadas.
function contour(f: Field, rx: number, ry: number): Stroke[] {
  const nx = 144, ny = 96
  const dx = 2 * rx / nx, dy = 2 * ry / ny
  const grid = Array.from({ length: ny + 1 }, (_, j) => Array.from({ length: nx + 1 }, (_, i) => {
    const x = i * dx - rx, y = j * dy - ry
    return { x, y, z: f(x, y) }
  }))
  const paths: Stroke[] = []
  for (let j = 0; j < ny; j++) {
    for (let i = 0; i < nx; i++) {
      const corners = [grid[j][i], grid[j][i + 1], grid[j + 1][i + 1], grid[j + 1][i]]
      if (corners.some(p => !Number.isFinite(p.z))) continue
      const hits: Stroke = []
      for (let k = 0; k < 4; k++) {
        let a = corners[k], b = corners[(k + 1) % 4]
        if ((a.z < 0) === (b.z < 0)) continue
        const span = Math.abs(a.z - b.z)
        for (let s = 0; s < 12; s++) {
          const x = (a.x + b.x) / 2, y = (a.y + b.y) / 2
          const m = { x, y, z: f(x, y) }
          if ((m.z < 0) === (a.z < 0)) a = m
          else b = m
        }
        const p = Math.abs(a.z) < Math.abs(b.z) ? a : b
        if (Math.abs(p.z) <= span * 0.002) hits.push({ x: p.x, y: p.y })
      }
      if (hits.length === 4 && (f(corners[0].x + dx / 2, corners[0].y + dy / 2) < 0) !== (corners[0].z < 0)) hits.push(hits.shift()!)
      if (hits.length === 2 || hits.length === 4) paths.push(hits.slice(0, 2))
      if (hits.length === 4) paths.push(hits.slice(2))
    }
  }
  return paths
}

export function plot(raw: string, unit = 50): Plot | null {
  const input = raw.trim().replace(/^f\s*\(\s*x\s*\)\s*=/i, 'y=')
  if (!input || input.length > 144 || !(unit > 0)) return null
  try {
    const equation = input.includes('=')
    const { lhs, rhs } = equation ? MathParser.parseEquation(input) : { lhs: E.variable('y'), rhs: MathParser.parse(input) }
    if (!supported(lhs) || !supported(rhs)) return null
    const vars = freeVariables(rhs)
    const constant = !equation && !vars.size
    if (equation && !vars.size && !freeVariables(lhs).size) return null
    const left = toClosure(lhs), right = toClosure(rhs)
    if ((!vars.size && !Number.isFinite(right({}))) || (!freeVariables(lhs).size && !Number.isFinite(left({})))) return null
    // Un resultado numérico no es una recta horizontal. Solo y = k tiene gráfica.
    if (constant) return {
      paths: [], cuts: [], value: right({}), vertical: false, visible: false, expression: input,
      latex: toLatex(rhs), note: MathParser.ambiguityNote(input)
    }
    // Un cero de multiplicidad par no cambia de signo en los bordes de la celda.
    for (const [a, b] of [[lhs, rhs], [rhs, lhs]]) {
      if (a.type === 'binary' && a.op === 'pow' && a.right.type === 'number' && a.right.value.doubleValue > 0 &&
        Number.isInteger(a.right.value.doubleValue) && b.type === 'number' && b.value.doubleValue === 0) {
        const base = toClosure(a.left)
        return implicitZero((x, y) => base({ x, y }), unit, toLatex(lhs) + '=' + toLatex(rhs))
      }
    }
    const residual = (x: number, y: number) => left({ x, y }) - right({ x, y })
    const rx = W / 2 / unit, ry = H / 2 / unit
    const explicit = lhs.type === 'variable' && !vars.has(lhs.name)
    const vertical = explicit && lhs.name === 'x'
    const range = vertical ? ry : rx, height = vertical ? rx : ry
    const paths = explicit
      ? trace(t => {
        const v = right(vertical ? { y: t } : { x: t })
        return Number.isFinite(v) ? v : null
      }, -range, range, 900, -height * 0.03, height * 0.03).map(path => vertical ? path.map(({ x, y }) => ({ x: y, y: x })) : path)
      : contour(residual, rx, ry)
    const cuts = intercepts(residual, rx, ry)
    if (explicit && vars.size) for (const line of paths) for (const p of [line[0], line[line.length - 1]]) {
      if (Math.abs(vertical ? p.y : p.x) < range && Math.abs(vertical ? p.x : p.y) < 0.0001 && cuts.length < 10 && cuts.every(c => distance(c, p) > 0.0001)) cuts.push(p)
    }
    const expression = !equation ? input : explicit && !vertical ? input.slice(input.indexOf('=') + 1).trim() : undefined
    const visible = paths.some(line => line.some((p, i) => {
      const y = vertical ? p.x : p.y
      return Math.abs(y) <= height || (i > 0 && y * (vertical ? line[i - 1].x : line[i - 1].y) < 0)
    }))
    return { paths, visible, cuts, vertical, expression, latex: toLatex(lhs) + '=' + toLatex(rhs), note: MathParser.ambiguityNote(expression ?? input) }
  } catch {
    return null
  }
}

function implicitZero(f: Field, unit: number, latex: string): Plot {
  const rx = W / 2 / unit, ry = H / 2 / unit
  const paths = contour(f, rx, ry)
  return { paths, visible: paths.length > 0, cuts: intercepts(f, rx, ry), vertical: false, latex, note: null }
}

function intercepts(residual: Field, rx: number, ry: number): Point[] {
    const cuts: Point[] = []
    for (const axis of ['x', 'y']) {
      const r = axis === 'x' ? rx : ry
      const f = (v: number) => axis === 'x' ? residual(v, 0) : residual(0, v)
      for (const v of roots(f, -r, r, 2 * r)) {
        const p = axis === 'x' ? { x: v, y: 0 } : { x: 0, y: v }
        if (Math.abs(f(v)) < 1e-6 && cuts.every(c => distance(c, p) > 0.0001)) cuts.push(p)
        if (cuts.length >= 10) break
      }
    }
    return cuts
}

// Muestreo por distancia, independiente de velocidad de escritura y frecuencia del dispositivo.
export function sample(stroke: Stroke, n: number): Stroke {
  const lengths = [0]
  for (let i = 1; i < stroke.length; i++) lengths.push(lengths[i - 1] + distance(stroke[i - 1], stroke[i]))
  const total = lengths[lengths.length - 1]
  if (!total) return Array<Point>(n).fill(stroke[0])
  let i = 1
  return Array.from({ length: n }, (_, k) => {
    const at = k * total / (n - 1)
    while (i < stroke.length - 1 && lengths[i] < at) i++
    const t = (at - lengths[i - 1]) / (lengths[i] - lengths[i - 1] || 1)
    const a = stroke[i - 1], b = stroke[i]
    return { x: a.x + t * (b.x - a.x), y: a.y + t * (b.y - a.y) }
  })
}
