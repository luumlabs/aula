// Texto de una línea antes de cortar el pasaje. La notación original sigue en el mensaje y en el inciso.
import { fenceCloses, fenceOpening, type Fence } from '../content/codeFences'

const symbols: Record<string, string> = {
  sqrt: '√', pi: 'π', theta: 'θ', alpha: 'α', beta: 'β', Delta: 'Δ', sigma: 'σ', mu: 'μ',
  infty: '∞', times: '×', cdot: '·', div: '÷', pm: '±', leq: '≤', geq: '≥', le: '≤', ge: '≥',
  ne: '≠', neq: '≠', approx: '≈', sum: '∑', int: '∫', to: '→', rightarrow: '→', left: '', right: ''
}
const group = (value: string) => /^(?:\p{L}|\d+(?:[.,]\d+)?)$/u.test(value.trim()) ? value.trim() : '(' + value.trim() + ')'

function formula(raw: string): string {
  let text = raw.trim().replace(/\^(?:\{([23])\}|([23])(?!\d))/g, (_, a, b) => (a ?? b) === '2' ? '²' : '³')
  for (let pass = 0; pass < 4; pass++) {
    const next = text.replace(/\\sqrt(?:\[([34])\])?\s*\{([^{}]+)\}/g,
      (_, order, inner) => (order === '3' ? '∛' : order === '4' ? '∜' : '√') + group(inner))
      .replace(/\\(?:d|t)?frac\s*\{([^{}]+)\}\s*\{([^{}]+)\}/g, (_, a, b) => group(a) + '/' + group(b))
    if (next === text) break
    text = next
  }
  return text.replace(/\\([a-zA-Z]+)/g, (raw, key) => Object.hasOwn(symbols, key) ? symbols[key]! : raw)
}

export function previewMath(text: string): string {
  if (!/[\\$]/.test(text)) return text
  let open: Fence | undefined
  return text.split('\n').map(line => {
    if (open) {
      if (fenceCloses(line, open)) open = undefined
      return line
    }
    open = fenceOpening(line)
    if (open) return line
    return line.replace(/\x60[^\x60]*\x60|\\\((.{1,1500}?)\\\)|\\\[(.{1,1500}?)\\\]|\$\$([^$]{1,1500})\$\$|(?<!\\)\$(?!\s)([^$]{1,1500}?)(?<!\s)\$|\\sqrt(?:\[[34]\])?\{[^{}]{1,500}\}/g,
      (raw, inline, display, block, math) => raw.startsWith('\x60') ? raw : formula(inline ?? display ?? block ?? math ?? raw))
  }).join('\n')
}
