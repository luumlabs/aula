import { distance, fromPaper, sample, type Stroke } from './math'

// Ajuste de mínimos cuadrados con pivoteo, en coordenadas centradas y escaladas.
// Una matriz singular (por ejemplo un trazo vertical) no es un polinomio en ese eje.
function solve(rows: number[][], target: number[]): number[] | null {
  const n = rows[0].length
  const m = rows[0].map((_, i) => Array.from({ length: n + 1 }, (_, j) =>
    rows.reduce((sum, row, k) => sum + row[i] * (j === n ? target[k] : row[j]), 0)))
  for (let k = 0; k < n; k++) {
    let pivot = k
    for (let i = k + 1; i < n; i++) if (Math.abs(m[i][k]) > Math.abs(m[pivot][k])) pivot = i
    if (Math.abs(m[pivot][k]) < 1e-8) return null
    ;[m[k], m[pivot]] = [m[pivot], m[k]]
    const divisor = m[k][k]
    for (let j = k; j <= n; j++) m[k][j] /= divisor
    for (let i = 0; i < n; i++) {
      if (i === k) continue
      const factor = m[i][k]
      for (let j = k; j <= n; j++) m[i][j] -= factor * m[k][j]
    }
  }
  return m.map(row => row[n])
}

const rounded = (v: number) => Math.abs(v) < 1e-9 ? 0 : Number(v.toPrecision(4))
function polynomial(c: number[], variable: string): string {
  let result = ''
  for (let i = c.length - 1; i >= 0; i--) {
    const a = rounded(c[i])
    if (!a) continue
    result += (a < 0 ? '-' : result ? '+' : '') + (i && Math.abs(a) === 1 ? '' : Math.abs(a)) +
      (i ? variable + (i > 1 ? '^' + i : '') : '')
  }
  return result || '0'
}

export type Fit = { formula: string; error: number; family: 'line' | 'quadratic' | 'cubic' | 'circle' | 'wave' | 'absolute' }
export function fitCurve(ink: Stroke[], unit: number): Fit | null {
  const strokes = ink.filter(s => s.length > 1).map(s => sample(s, 60))
  const points = strokes.flat()
  if (!points.length || !(unit > 0)) return null
  const span = (a: number[]) => Math.max(...a) - Math.min(...a)
  const width = span(points.map(p => p.x)), height = span(points.map(p => p.y))
  const size = Math.max(width, height)
  if (size < 40) return null
  const xy = points.map(p => fromPaper(p, unit))
  const fits: (Fit & { score: number })[] = []
  function add(formula: string, family: Fit['family'], errors: number[], cost: number) {
    const error = Math.sqrt(errors.reduce((s, v) => s + v * v, 0) / errors.length)
    if (error * unit > Math.min(17, size * 0.075) || !Number.isFinite(error)) return
    fits.push({ formula, family, error, score: error * unit + cost })
  }
  for (const swap of [false, true]) {
    if ((swap ? height : width) < size * 0.24) continue
    const u = xy.map(p => swap ? p.y : p.x), v = xy.map(p => swap ? p.x : p.y)
    const center = (Math.max(...u) + Math.min(...u)) / 2, scale = span(u) / 2
    const z = u.map(x => (x - center) / scale)
    const variable = swap ? 'y' : 'x', prefix = swap ? 'x=' : 'y='
    for (const degree of [1, 2, 3]) {
      const result = solve(z.map(t => [1, t, t * t, t ** 3].slice(0, degree + 1)), v)
      if (!result) continue
      const [a, b, c = 0, d = 0] = result
      const k = -center / scale
      const coefs = [a + k * (b + k * (c + k * d)), (b + 2 * k * c + 3 * k * k * d) / scale,
        (c + 3 * k * d) / scale ** 2, d / scale ** 3].slice(0, degree + 1)
      // Solo redondear a términos sencillos cuando el cambio no llega a dos píxeles.
      const base = Math.max(...u.map(Math.abs))
      const simplified = coefs.map((a, i) => {
        const simple = Math.round(a * 4) / 4
        return Math.abs(a - simple) * base ** i * unit < 1.75 ? simple : rounded(a)
      })
      const errors = u.map((x, i) => simplified.reduceRight((y, a) => y * x + a, 0) - v[i])
      add(prefix + polynomial(simplified, variable), degree === 1 ? 'line' : degree === 2 ? 'quadratic' : 'cubic', errors, (degree - 1) * 3 + (swap ? 0.8 : 0))
    }
    for (let i = -16; i <= 16; i++) {
      const h = rounded(center + scale * i / 20)
      const r = solve(u.map(x => [1, Math.abs(x - h)]), v)
      if (!r) continue
      const [b, a] = r.map(rounded)
      const term = 'abs(' + polynomial([-h, 1], variable) + ')'
      add(prefix + polynomial([b, a], term), 'absolute', u.map((x, j) => b + a * Math.abs(x - h) - v[j]), 3.5 + (swap ? 1 : 0))
    }
    if (swap) continue
    // Buscar ondas solo si hay al menos un período observable.
    for (let f = 0.25; f <= 6; f += 0.125) {
      if (f * scale < Math.PI) continue
      const result = solve(u.map(t => [1, Math.sin(f * t), Math.cos(f * t)]), v)
      if (!result) continue
      const [bias, s, c] = result
      const a = rounded(Math.hypot(s, c)), b = rounded(Math.atan2(c, s)), h = rounded(bias)
      const wave = (x: number) => a * Math.sin(f * x + b) + h
      add(`y=${a}*sin(${polynomial([b, f], 'x')})${h ? (h < 0 ? '' : '+') + h : ''}`, 'wave', u.map((x, i) => wave(x) - v[i]), 6)
    }
  }
  if (Math.min(width, height) > size * 0.72 && (strokes.length > 1 || distance(points[0], points[points.length - 1]) < size * 0.4)) {
    const circle = solve(xy.map(({ x, y }) => [2 * x, 2 * y, 1]), xy.map(({ x, y }) => x * x + y * y))
    if (circle) {
      const [x, y, k] = circle.map(rounded)
      const r2 = rounded(k + x * x + y * y)
      const term = (v: string, center: number) => Math.abs(center) < 1e-8 ? v + '^2' : '(' + polynomial([-center, 1], v) + ')^2'
      add(term('x', x) + '+' + term('y', y) + '=' + r2, 'circle', xy.map(p => distance(p, { x, y }) - Math.sqrt(r2)), 1)
    }
  }
  return fits.sort((a, b) => a.score - b.score)[0] ?? null
}

// Distancia al dibujo en *ambos* ejes, para aceptar también circunferencias y curvas verticales.
// El residuo algebraico de una ecuación no mide distancia y cambia al multiplicar por una constante.
export function agrees(ink: Stroke[], paths: Stroke[], unit: number): boolean {
  const strokes = ink.filter(s => s.length > 1)
  if (!strokes.length || !paths.length) return false
  const probes = strokes.flatMap(s => sample(s, Math.ceil(100 / strokes.length))).map(p => fromPaper(p, unit))
  let sum = 0, far = 0
  for (const p of probes) {
    let best = Infinity
    for (const line of paths) for (let i = 1; i < line.length; i++) {
      const a = line[i - 1], b = line[i]
      const x = b.x - a.x, y = b.y - a.y
      const t = Math.min(1, Math.max(0, ((p.x - a.x)*x + (p.y - a.y)*y) / (x*x + y*y || 1)))
      best = Math.min(best, Math.hypot(a.x + t*x - p.x, a.y + t*y - p.y))
    }
    sum += best * unit
    if (best * unit > 26) far++
  }
  return sum / probes.length < 14 && far < probes.length * 0.08
}
