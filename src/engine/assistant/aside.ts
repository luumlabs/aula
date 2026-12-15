// El inciso solo ve el trozo de texto que se enseña, nunca un bloque ejecutable, una tarjeta o un adjunto.
import type { AssistantMessage } from '@shared/assistant/types'
import { replyText } from './visibleReply'
import { redactSecrets } from './text'
import { studentTextOf } from './trust'

export const ASIDE_QUESTIONS = 6
export const ASIDE_CHARS = 1200

export function asidePassages(m: AssistantMessage): string[] {
  if (m.failed || m.interrupted || m.origin || m.turnRootID || !m.text.trim()) return []
  const text = redactSecrets(m.role === 'user' ? studentTextOf(m) : replyText(m.text)).text.trim()
  const parts: string[] = []
  let start = 0
  while (start < text.length) {
    let end = start + 1800
    if (end < text.length) {
      const cut = [text.lastIndexOf('\n', end), text.lastIndexOf(' ', end), text.lastIndexOf('。', end)].find(i => i > start + 850)
      if (cut !== undefined) end = cut + 1
      else if (/[\uD800-\uDBFF]/.test(text[end - 1]!)) end--
    }
    const part = text.slice(start, end).trim()
    if (part) parts.push(part)
    start = end
  }
  return parts
}
