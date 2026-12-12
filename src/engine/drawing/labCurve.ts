import type { LabSpec } from '@shared/schema/lab'
import { MathParser, evaluateDouble, freeVariables, nodeCount, functionNames } from '@engine/math'
import { sampleCurve } from '@engine/learn/intuition'

type Curve = Extract<LabSpec, { experiment: 'curve' }>
const allowed = new Set([
  'sqrt',
  'cbrt',
  'abs',
  'sin',
  'cos',
  'tan',
  'asin',
  'acos',
  'atan',
  'exp',
  'ln',
  'log',
  'log10',
  'log2',
  'min',
  'max',
  'pow'
])
const positions = (lo: number, hi: number, n: number) =>
  Array.from({ length: n + 1 }, (_, i) => (i === n ? hi : lo + ((hi - lo) * i) / n))

// All custom evaluation happens here. The offline player only gets numbers and indexes
// into the same finite grid. Never interpolate through a pole or a missing value.
export function labCurve({ formula, xMin, xMax, kMin, kMax }: Curve) {
  if (kMin === undefined && kMax === undefined) {
    const trial = sampleCurve(formula, xMin, xMax)
    return trial && { domain: trial.x, series: trial.y }
  }
  if (kMin === undefined || kMax === undefined || formula.length > 160) return
  for (const [lo, hi] of [
    [xMin, xMax],
    [kMin, kMax]
  ]) {
    const scale = Math.max(1, Math.abs(lo), Math.abs(hi))
    if (!Number.isFinite(scale) || scale > 1e9 || hi - lo < 1e-6 * scale) return
  }
  try {
    const tree = MathParser.parse(formula)
    const vars = freeVariables(tree)
    if (
      vars.size !== 2 ||
      !vars.has('x') ||
      !vars.has('k') ||
      nodeCount(tree) > 72 ||
      [...functionNames(tree)].some((f) => !allowed.has(f))
    )
      return
    const domain = positions(xMin, xMax, 80)
    const parameters = positions(kMin, kMax, 20)
    const rows = parameters.map((k) => domain.map((x) => evaluateDouble(tree, { x, k })))
    const all = rows.flat()
    if (all.some((v) => !Number.isFinite(v) || Math.abs(v) > 1e10)) return
    const lo = Math.min(...all),
      hi = Math.max(...all)
    if (hi - lo < 1e-8 || hi - lo < 1e-5 * Math.max(Math.abs(lo), Math.abs(hi))) return
    // Values change discretely with k. Abrupt jumps between adjacent x samples
    // would be particularly misleading as a continuous line.
    if (rows.some((row) => row.some((v, i) => i > 0 && Math.abs(row[i - 1] - v) > 0.25 * (hi - lo)))) return
    return { domain, parameters, rows, lo, hi }
  } catch {
    return
  }
}
