import { distance, sample, type Stroke } from './math'

// Un vocabulario pequeño que también funciona sin modelo y sin red. Los glifos sirven
// tanto para las plantillas como para mostrar ejemplos editables con tinta de verdad.
const shapes: Record<string, string[]> = {
  '0': ['5,0 2,1 0,5 1,9 4,10 7,8 8,3 7,1 5,0'],
  '1': ['0,3 3,0 3,10', '0,3 3,0 3,10 0,10 6,10', '1,0 0,10'],
  '2': ['0,3 1,1 4,0 6,1 6,3 0,10 7,10', '1,2 3,0 5,0 7,2 5,5 0,9 2,9 7,10'],
  '3': ['0,1 3,0 6,1 6,3 3,5 6,6 6,8 4,10 1,10 0,9', '0,0 6,0 2,5 5,5 7,7 5,10 0,10'],
  '4': ['5,0 0,7 8,7 6,7 6,1 6,10','1,0 0,6 7,6 6,6 6,1 6,10'],
  '5': ['6,0 1,0 0,5 3,4 6,5 7,7 5,10 2,10 0,9'],
  '6': ['6,0 3,1 0,6 1,9 4,10 7,8 6,5 3,4 0,6'],
  '7': ['0,0 7,0 2,10'],
  '8': ['4,5 0,2 2,0 5,0 7,2 5,4 1,7 1,9 4,10 7,9 7,7 4,5','4,0 1,1 1,3 6,7 6,9 4,10 1,10 0,8 1,6 7,2 6,0 4,0'],
  '9': ['6,4 4,6 1,6 0,3 2,0 5,0 6,2 5,7 3,10','6,2 3,0 0,1 0,4 2,6 5,5 6,1 6,10'],
  '/': ['6,0 0,10'],
  '(': ['4,0 1,3 0,6 1,9 3,11'],
  ')': ['0,0 3,3 4,6 3,9 1,11'],
  '√': ['0,6 2,5 4,10 8,0 16,0','0,6 2,5 4,10 9,0'],
  y: ['0,0 1,4 3,5 6,3 7,0 5,9 2,12 0,11 1,9 5,7','0,0 2,5 5,5 7,0 4,10 1,12'],
  x: ['0,1 2,0 4,3 5,7 8,7 6,6 3,3 0,7 3,4 8,0'],
  '+': ['0,4 8,4|4,0 4,8'],
  '-': ['0,4 7,4'],
  '=': ['0,3 8,3|0,6 8,6'],
  '×': ['0,1 7,9|7,1 0,9']
}

function decode(path: string): Stroke[] {
  return path.split('|').map(part => part.split(' ').map(tuple => {
    const [x, y] = tuple.split(',').map(Number)
    return { x, y }
  }))
}

export function example(which: 'square' | 'side' | 'fraction'): Stroke[] {
  const ink: Stroke[] = []
  function draw(glyph: string, x: number, y: number, scale = 7) {
    for (const line of decode(shapes[glyph === 'x' ? '×' : glyph][0])) {
      ink.push(line.map(p => ({ x: x + scale * (p.x + (8 - p.y) * 0.065), y: y + scale * (p.y + Math.sin(p.x) * 0.16) })))
    }
  }
  if (which === 'fraction') {
    draw('y', 104, 179); draw('=', 184, 181); draw('1', 291, 119)
    ink.push([{ x: 258, y: 211 }, { x: 361, y: 209 }])
    draw('2', 280, 233); draw('x', 395, 175)
  } else if (which === 'side') {
    draw('y', 36, 164); draw('2', 100, 131, 4.5); draw('=', 151, 168)
    draw('x', 230, 164); draw('+', 299, 169); draw('y', 376, 163)
    draw('+', 452, 167); draw('1', 527, 158)
  } else {
    draw('y', 86, 178, 8); draw('=', 182, 180, 8); draw('x', 284, 172, 8)
    draw('2', 355, 128, 5); draw('-', 416, 181, 8); draw('1', 492, 166, 8)
  }
  return ink
}

function box(s: Stroke) {
  const xs = s.map(p => p.x), ys = s.map(p => p.y)
  const l = Math.min(...xs), r = Math.max(...xs), t = Math.min(...ys), b = Math.max(...ys)
  const w = r - l, h = b - t
  return { s, l, r, t, b, w, h, x: (l + r) / 2, y: (t + b) / 2, bar: w > 3 * h && w > 10 }
}
type Box = ReturnType<typeof box>
function normalized(g: Box) {
  const scale = Math.max(g.w, g.h, 1)
  return sample(g.s, 24).map(p => ({ x: (p.x - g.x) / scale, y: (p.y - g.y) / scale }))
}
const templates = Object.entries(shapes).flatMap(([symbol, paths]) => paths.filter(p => !p.includes('|')).map(p => ({
  symbol, line: normalized(box(decode(p)[0]))
})))

function recognize(g: Box): string {
  if (g.bar) return '-'
  if (Math.max(g.h, g.w) < 9) return '.'
  if (g.w < 0.22 * g.h) return '1'
  const line = normalized(g)
  let best = 0.185, winner = '?'
  for (const { symbol, line: pattern } of templates) {
    // Un óvalo puede empezar en cualquier punto.
    for (let k = 0; k < (symbol === '0' ? line.length : 1); k++) {
      let forward = 0, reverse = 0
      line.forEach((p, i) => {
        forward += distance(p, pattern[(i + k) % line.length])
        reverse += distance(p, pattern[(line.length - 1 - i + k) % line.length])
      })
      const score = Math.min(forward, reverse) / line.length
      if (score < best) { best = score; winner = symbol }
    }
  }
  return winner
}

const slope = (g: Box) => {
  const first = g.s[0], last = g.s[g.s.length - 1]
  return (last.x - first.x) * (last.y - first.y)
}
function pair(a: Box, b: Box): string | null {
  const overlap = Math.min(a.r, b.r) - Math.max(a.l, b.l)
  if (a.bar && b.bar && overlap > Math.max(a.w, b.w) * 0.55 && Math.abs(a.y - b.y) < Math.max(a.w, b.w) * 0.9) return '='
  if (overlap < -2 || a.b < b.t || b.b < a.t) return null
  const [low, tall] = a.h < b.h ? [a, b] : [b, a]
  const join = low.s.find(p => p.y === low.b)
  if (join && low.h > 0 && low.s[0].y < low.y && low.s[low.s.length - 1].y < low.y &&
    tall.t > low.y && Math.abs(join.x - tall.x) < low.w * 0.3 && tall.w < tall.h * 0.45) return 'y'
  if (low.bar && low.y >= tall.b - tall.h * 0.1 && tall.w < tall.h * 0.55 && recognize(tall) === '1') return '1'
  if (low.bar && tall.w < tall.h * 0.45 && low.y > tall.t + tall.h * 0.15 && low.y < tall.b - tall.h * 0.12) return '+'
  if (low.w > 0.55 * low.h && low.h > tall.h * 0.5 && tall.w < tall.h * 0.35 && low.s.length > 2) return '4'
  if (slope(a) * slope(b) < 0 && overlap > 0.3 * Math.min(a.w, b.w)) {
    const rising = slope(a) < 0 ? a : b
    const falling = rising === a ? b : a
    return rising.b - falling.b > rising.h * 0.26 ? 'y' : 'x'
  }
  return null
}

function read(boxes: Box[], depth: number): string {
  const glyphs: (Box & { symbol: string })[] = []
  const rest = new Set(boxes)
  if (depth < 3) {
    for (const bar of boxes.filter(a => a.bar).sort((a, b) => b.w - a.w)) {
      if (!rest.has(bar)) continue
      const group = [...rest].filter(g => g !== bar && Math.abs(g.x - bar.x) < 0.55 * bar.w && g.w < bar.w * 1.1 && Math.abs(g.y - bar.y) < 2.4 * bar.w)
      const above = group.filter(g => g.b < bar.y), below = group.filter(g => g.t > bar.y)
      if (!above.length || !below.length || above.length + below.length !== group.length) continue
      const symbol = `((${read(above, depth + 1)})/(${read(below, depth + 1)}))`
      glyphs.push({ ...bar, symbol })
      rest.delete(bar)
      group.forEach(g => rest.delete(g))
    }
  }
  for (const a of rest) {
    rest.delete(a)
    if (recognize(a) === '√') { glyphs.push({ ...a, symbol: '√' }); continue }
    const b = [...rest].find(g => pair(a, g))
    if (b) {
      glyphs.push({ ...box([...a.s, ...b.s]), symbol: pair(a, b)! })
      rest.delete(b)
    } else glyphs.push({ ...a, symbol: recognize(a) })
  }
  glyphs.sort((a, b) => a.x - b.x)
  let text = '', exponent = false
  for (const [i, g] of glyphs.entries()) {
    const prev = glyphs[i - 1]
    const raised = prev && /[\dxy)]$/.test(prev.symbol) && /^\d$/.test(g.symbol) &&
      g.b < prev.t + prev.h * 0.52 && g.h < prev.h * 0.96
    if (raised) text += '^'
    if (prev?.symbol.startsWith('((') && /^[\dxy(]/.test(g.symbol)) text += '*'
    if (exponent && /^[xy]/.test(g.symbol)) text += '*'
    const next = glyphs[i + 1]
    const product = g.symbol === '.' && prev && next && prev.h > 8 && next.h > 8 &&
      Math.abs(prev.y - g.y) < prev.h * 0.28 && Math.abs(next.y - g.y) < next.h * 0.28
    const comma = g.symbol === '/' && prev && next && g.h < Math.min(prev.h, next.h) * 0.35 &&
      g.y > prev.b - 0.2 * prev.h && g.y > next.b - 0.2 * next.h
    text += product ? '*' : comma ? ',' : g.symbol
    exponent = !!raised
  }
  return text
}

export function transcribe(ink: Stroke[]): string {
  const result = read(ink.filter(s => s.length).map(box).sort((a, b) => a.l - b.l), 0)
  // Preservar la agrupación de fracciones dentro de una expresión.
  return result.replace(/^(-?)\(\((√?\d+)\)\/\((\d+)\)\)$/, '$1$2/$3')
}

// Escritura de Aula: los mismos trazos que se reconocen se pueden volver a dibujar.
// Cuando la notación no pertenece al alfabeto se usa la fórmula tipográfica completa.
export function penLines(raw: string): { width: number; strokes: Stroke[] } | null {
  const s = raw.replace(/\s/g, '').replace(/²/g, '^2').replace(/³/g, '^3').replace(/−/g, '-')
  if (!s || s.length > 23 || /[^0-9xy()+,./=^*-]/.test(s) || /\^(?![23](?:[^\d]|$))/.test(s)) return null
  const strokes: Stroke[] = []
  let x = 1, raised = false
  for (const [i, char] of [...s].entries()) {
    if (char === '^') { raised = true; continue }
    const glyph = char === 'x' ? '×' : char
    const lines = char === '.' || char === '*' ? [[{ x: 0, y: char === '.' ? 10 : 5 }]] :
      char === ',' ? [[{ x: 1, y: 9 }, { x: 0, y: 11 }]] : decode(shapes[glyph][0])
    const k = raised ? 0.63 : 1
    const offset = (raised ? 0 : 4) + 0.23 * Math.sin(i * 17)
    for (const line of lines) strokes.push(line.map(p => ({
      x: x + (p.x + 0.06 * (8 - p.y)) * k, y: offset + p.y * k + Math.sin(p.x + i) * 0.14
    })))
    x += (Math.max(...lines.flat().map(p => p.x)) + 3.2) * k
    raised = false
  }
  return { strokes, width: x }
}
