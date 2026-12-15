import { visualFence } from './parser'
import { fenceCloses, fenceOpening, type Fence } from '../content/codeFences'

// Algunos modelos antiguos dejaron etiquetas anidadas, o una llamada cortada antes del cierre.
function withoutInternal(text: string): string {
  const stack: string[] = []
  let pos = 0
  let result = ''
  const tags = /<(\/?)(tool_calls?|tool_results?|function_call|think|thinking|analysis|internal)\b[^<>]*(?:>|$)/gi
  for (const tag of text.matchAll(tags)) {
    const name = tag[2].toLowerCase()
    if (!stack.length) result += text.slice(pos, tag.index) + ' '
    if (tag[1]) {
      if (stack.at(-1) === name) stack.pop()
    } else if (!tag[0].endsWith('/>')) stack.push(name)
    pos = tag.index + tag[0].length
  }
  return stack.length ? result : result + text.slice(pos)
}

/** Los JSON visuales y las llamadas antiguas no son palabras de la respuesta. El código didáctico sí. */
export function replyText(text: string): string {
  const prose: string[] = []
  let open: Fence | undefined
  let skip = false
  for (const line of text.split('\n')) {
    if (open) {
      if (!skip) prose.push(line)
      if (fenceCloses(line, open)) { open = undefined; skip = false }
    } else {
      open = fenceOpening(line)
      if (open) skip = !!visualFence(open.info) || /^(?:tool_calls?|tool_results?|tools?|analysis|think|thinking|internal)\b/i.test(open.info)
      if (!skip) prose.push(line)
    }
  }
  return withoutInternal(prose.join('\n').replace(/<[｜|]?DSML[｜|]?[\s\S]*/i, ''))
}
