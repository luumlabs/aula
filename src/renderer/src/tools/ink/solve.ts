import { MathParser } from '@engine/math/parse/parser'
import { E, freeVariables, substitute, type Expr } from '@engine/math/core/expr'
import { Polynomial } from '@engine/math/algebra/polynomial'
import { Fraction } from '@engine/math/numbers/fraction'
import { toLatex } from '@engine/math/print/latex'
import { toClosure } from '../grapher/lib/compile'
import { pretty } from './math'

export interface Line {
  key: 'start' | 'collect' | 'move' | 'divide' | 'discriminant' | 'roots' | 'none' | 'identity' | 'isolate' | 'evaluate' | 'verify' | 'setZero' | 'solutions'
  tex: string
  ink?: string
}

function terms(coeffs: readonly Fraction[], variable: string, tex = false) {
  let out = ''
  for (let i = coeffs.length - 1; i >= 0; i--) {
    const c = coeffs[i]
    if (c.isZero) continue
    const abs = c.absolute()!
    out += c.isNegative ? '-' : out ? '+' : ''
    out += i && abs.isInt(1) ? '' : tex ? abs.latex : i && !abs.isInteger ? '(' + abs.plain + ')' : abs.plain
    if (i) out += variable + (i > 1 ? tex ? '^{' + i + '}' : '^' + i : '')
  }
  return out || '0'
}

// Al reducir un polinomio no debemos ampliar su dominio (0^0 está indefinido).
function zeroPower(e: Expr): boolean {
  if (e.type === 'binary') return (e.op === 'pow' && e.right.type === 'number' && e.right.value.isZero) || zeroPower(e.left) || zeroPower(e.right)
  if (e.type === 'unary') return zeroPower(e.arg)
  return false
}

// Las cuentas del desarrollo se hacen con fracciones exactas, no con valores de la gráfica.
// Una expresión fuera de estas familias se deja al tutor. No se inventan pasos.
export function solve(raw: string): Line[] | null {
  try {
    if (raw.length > 144) return null
    const text = raw.trim().replace(/^f\s*\(\s*x\s*\)\s*=/i, 'y=')
    const equation = text.includes('=')
    const { lhs, rhs } = equation ? MathParser.parseEquation(text) : { lhs: MathParser.parse(text), rhs: E.int(0) }
    if (zeroPower(lhs) || zeroPower(rhs)) return null
    const lines: Line[] = [{ key: 'start', tex: toLatex(lhs) + (equation ? '=' + toLatex(rhs) : ''), ink: text }]
    let difference = E.sub(lhs, rhs)
    const vars = freeVariables(difference)
    if (!vars.size && !equation) {
      const v = Polynomial.from(lhs, 'x')?.leading
      if (!v) return null
      return [...lines, { key: 'evaluate', tex: v.latex + (v.isInteger ? '' : ' \\approx ' + pretty(v.doubleValue)), ink: v.isInteger ? v.plain : undefined }]
    }
    if (!vars.size || [...vars].some(v => !['x', 'y'].includes(v))) return null
    if (vars.size === 2) {
      if (lhs.type === 'variable' && !freeVariables(rhs).has(lhs.name)) {
        difference = rhs
        lines.push({ key: 'setZero', tex: toLatex(rhs) + '=0' })
      } else {
        // Si una variable solo aparece de forma lineal y sin productos cruzados,
        // despejarla conservando la otra (p. ej. y²=x+y+1).
        for (const v of ['x', 'y']) {
          const other = v === 'x' ? 'y' : 'x'
          const zero = Polynomial.from(substitute(difference, v, E.int(0)), other)
          if (!zero || zero.degree > 2) continue
          const coeff = linearCoefficient(difference, v)
          if (!coeff || coeff.isZero) continue
          const p = zero.scaled(Fraction.int(-1).divided(coeff)!)
          if (!p) continue
          return [...lines, { key: 'collect', tex: toLatex(difference) + '=0' },
            { key: 'isolate', tex: v + '=' + terms(p.coeffs, other, true), ink: v + '=' + terms(p.coeffs, other) }]
        }
        return null
      }
    } else if (!equation) lines.push({ key: 'setZero', tex: toLatex(lhs) + '=0' })
    const variable = freeVariables(difference).has('x') ? 'x' : 'y'
    const p = Polynomial.from(difference, variable)
    if (!p || p.degree > 2) return null
    const [c = Fraction.ZERO, b = Fraction.ZERO, a = Fraction.ZERO] = p.coeffs
    const f = toClosure(difference)
    if (p.degree < 1) return [...lines, { key: p.isZero ? 'identity' : 'none', tex: c.latex + '=0' }]
    if (equation && vars.size === 1) lines.push({ key: 'collect', tex: terms(p.coeffs, variable, true) + '=0', ink: terms(p.coeffs, variable) + '=0' })
    if (p.degree === 1) {
      const k = c.negated()!, root = k.divided(b)!
      lines.push({ key: 'move', tex: terms([Fraction.ZERO, b], variable, true) + '=' + k.latex, ink: terms([Fraction.ZERO, b], variable) + '=' + k.plain })
      lines.push({ key: 'divide', tex: variable + '=' + root.latex, ink: variable + '=' + root.plain })
      if (!b.multiplied(root)?.adding(c)?.isZero || !(Math.abs(f({ [variable]: root.doubleValue })) < 1e-6)) return null
      const distinct = lines.filter((line, i) => !i || (line.tex !== lines[i - 1].tex && (!line.ink || line.ink !== lines[i - 1].ink)))
      return [...distinct, { key: 'verify', tex: '(' + b.latex + ')(' + root.latex + ')+(' + c.latex + ')=0' }]
    }
    const d = b.power(2)!.subtracting(a.multiplied(c)!.multiplied(Fraction.int(4))!)!
    lines.push({ key: 'discriminant', tex: 'D=b^2-4ac=' + d.latex })
    if (d.isNegative) return [...lines, { key: 'none', tex: 'D<0' }]
    const q = b.negated()!, denom = a.multiplied(Fraction.int(2))!
    const roots = [...new Set([1,-1].map(sign => (q.doubleValue + sign * Math.sqrt(d.doubleValue)) / denom.doubleValue))]
    if (roots.some(x => !Number.isFinite(x) || !(Math.abs(f({ [variable]: x })) < 1e-6))) return null
    lines.push({ key: 'roots', tex: variable + '=\\frac{' + q.latex + '\\pm\\sqrt{' + d.latex + '}}{' + denom.latex + '}' })
    const exact = roots.every(Number.isSafeInteger)
    const solutions = roots.map(v => variable + (exact ? '=' : '\\approx ') + (exact ? String(v) : String(Number(v.toPrecision(6))).replace('e', '\\times 10^{').replace(/(10\^\{[+-]?\d+)$/, '$1}')))
    lines.push({ key: 'solutions', tex: solutions.join(',\\qquad ') })
    return lines
  } catch { return null }
}

function linearCoefficient(expr: Expr, variable: string): Fraction | null {
  if (!freeVariables(expr).has(variable)) return Fraction.ZERO
  if (expr.type === 'binary' && (expr.op === 'add' || expr.op === 'sub')) {
    const a = linearCoefficient(expr.left, variable), b = linearCoefficient(expr.right, variable)
    return a && b ? (expr.op === 'add' ? a.adding(b) : a.subtracting(b)) : null
  }
  const p = Polynomial.from(expr, variable)
  return p && p.degree === 1 ? p.leading : null
}
