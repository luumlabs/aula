import { proseNotation } from '@engine/content/mathNotation'
import { mapOutsideCode } from '@engine/content/codeFences'
import type { Film } from '@engine/drawing/film'
import { parseRichText, richPlainText } from '@shared/schema/richText'
import type { FigureMeasure } from '@renderer/lib/figureExport/snapshot'

// La columna de texto ocupa 376 unidades. Los títulos y pies se miden con la misma
// fuente portable del SVG. Los términos largos y el chino pueden partirse sin espacios.
function lines(text: string, size: number, bold: boolean, measure: FigureMeasure): string[] {
  // El SVG portable solo admite texto. Las raíces y fracciones simples conservan el signo y la agrupación.
  const source = mapOutsideCode(text.slice(0, 4096), s => proseNotation(s)
    .replace(/\\(?:d|t)?frac\{([^{}]+)\}\{([^{}]+)\}/g, '($1)/($2)')
    .replace(/\\sqrt(?:\[([234])\])?\{([^{}]+)\}/g, (_, degree, radicand) =>
      (degree === '3' ? '∛' : degree === '4' ? '∜' : '√') + '(' + radicand + ')'))
  const plain = richPlainText(parseRichText(source)).trim().replace(/\s+/g, ' ')
  const out: string[] = []
  let truncated = text.length > 4096
  let current = ''
  for (const word of plain.split(' ')) {
    const next = current ? current + ' ' + word : word
    if (measure(next, size, bold) <= 368) { current = next; continue }
    if (current) out.push(current)
    current = ''
    for (const char of word) {
      if (current && measure(current + char, size, bold) > 368) { out.push(current); current = '' }
      current += char
      if (out.length >= 12) break
    }
    if (out.length >= 12) { truncated = true; break }
  }
  if (current) out.push(current)
  if (out.length <= 12 && !truncated) return out
  const clipped = out.slice(0, 12)
  if (clipped.length) clipped[clipped.length - 1] = Array.from(clipped.at(-1)!).slice(0, -2).join('') + '…'
  return clipped
}

export function storyboard(film: Film, measure: FigureMeasure) {
  let height = 0
  const rows = film.shots.map(shot => {
    const title = lines(shot.title, 20, true, measure)
    const caption = lines(shot.caption, 16, false, measure)
    const y = height
    const h = Math.max(206, 62 + 26 * title.length + 22 * caption.length)
    height += h
    return { y, h, title, caption }
  })
  return { rows, height }
}
