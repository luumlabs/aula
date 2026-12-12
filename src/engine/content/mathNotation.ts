// Algunos modelos mezclan notación de calculadora, Unicode y LaTeX.
// Sólo admitimos radicandos entre paréntesis o llaves, o un número tras el símbolo.
const ROOT = /(?<![\p{L}_.\\])(\\?sqrt(?:\[(\d{1,2})\])?|[√∛∜])\s*(?:([({])|(\d+(?:[.,]\d+)?)(?![\p{L}\p{N}_]|[.,]\d))/gu

function roots(text: string, inMath: boolean, depth = 0): string {
  if (depth > 12 || !/sqrt|[√∛∜]/.test(text)) return text
  const start = new RegExp(ROOT)
  let out = '', last = 0
  for (let m; (m = start.exec(text));) {
    const [, symbol, index, open, number] = m
    const degree = symbol === '∛' ? '3' : symbol === '∜' ? '4' : index
    let inner = number, next = start.lastIndex
    if (number) {
      if (symbol.includes('sqrt')) continue // «sqrt2» puede ser un identificador.
    } else {
      const end = open === '(' ? ')' : '}'
      let level = 1, i = start.lastIndex
      for (; i < text.length && i - start.lastIndex < 512; i++) {
        if (text[i] === '\\') { i++; continue }
        if (text[i] === '\n' || text[i] === '$') break
        if (text[i] === open) level++
        if (text[i] === end && --level === 0) break
      }
      if (level || i === start.lastIndex) continue
      inner = text.slice(start.lastIndex, i)
      next = i + 1
    }
    if (!inMath && /[;:"'@]|https?:|[\uE000\uE001]/.test(inner)) continue
    const root = '\\sqrt' + (degree ? '[' + degree + ']' : '') + '{' + roots(inner, true, depth + 1) + '}'
    out += text.slice(last, m.index) + (inMath ? root : '$' + root + '$')
    last = start.lastIndex = next
  }
  return out + text.slice(last)
}

export function mathNotation(tex: string): string {
  if (/\\(?:text|verb|operatorname|mathrm)\b/.test(tex)) return tex
  return roots(tex, true)
}

/** Se aplica solo a la prosa (mapOutsideCode). Se conservan URL, dólares escapados y los delimitadores existentes. */
export function proseNotation(text: string): string {
  if (!/sqrt|[√∛∜]|\\[[(]/.test(text)) return text
  const tokens = /https?:\/\/[^\s]+|(?<!\\)\\\(([^$\n]*?)\\\)|(?<!\\)\\\[([^$]*?)\\\]|(?<!\\)(\${1,2})([^$]+?)\3/g
  let out = '', last = 0
  for (const m of text.matchAll(tokens)) {
    out += roots(text.slice(last, m.index), false)
    if (m[1] !== undefined) out += '$' + mathNotation(m[1]) + '$'
    else if (m[2] !== undefined) {
      // Markdown exige que los delimitadores de bloque estén en líneas propias.
      const after = text[m.index + m[0].length]
      if (out && !out.endsWith('\n')) out += '\n'
      out += '$$\n' + mathNotation(m[2].trim()) + '\n$$'
      if (after && after !== '\n') out += '\n'
    } else if (m[3]) out += m[3] + mathNotation(m[4]) + m[3]
    else out += m[0]
    last = m.index + m[0].length
  }
  return out + roots(text.slice(last), false)
}
