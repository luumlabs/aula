// Partes de una respuesta del chat y del tutor (port de AssistantParser.swift y TutorMessageParser): Markdown, un bloque visual
// de Aula (```aula-block {json}```) o unas mini diapositivas (```aula-slides {…}```). Lo inválido se descarta sin romper el resto
// y un bloque cortado a medias (mientras llega) se enseña como texto. Se leen también los lenguajes de versiones anteriores.
import type { JSONValue } from '@engine/base/json'
import { JSONRepair } from '@engine/base/jsonRepair'
import { fenceOpening, fenceCloses, type Fence } from '@engine/content/codeFences'
import { ContentNormalizer } from '@engine/content/normalizer'
import { ContentValidator } from '@engine/content/validator'
import { decodeBlock, type Block } from '@shared/schema/blocks'
import { decodeDeck, type Deck } from '@shared/schema/cards'

export type AssistantPart = { kind: 'markdown'; text: string } | { kind: 'block'; block: Block } | { kind: 'slides'; deck: Deck }

export const AulaFence = {
  block: 'aula-block',
  slides: 'aula-slides',
  /** Lenguajes de los bloques que escribían las versiones anteriores (chats, notas y documentos ya guardados). */
  legacyBlocks: ['mimir-block', 'estudio-block'],
  legacySlides: ['mimir-slides', 'estudio-slides'],
  isBlock(lang: string): boolean {
    return lang === AulaFence.block || AulaFence.legacyBlocks.includes(lang)
  },
  isSlides(lang: string): boolean {
    return lang === AulaFence.slides || AulaFence.legacySlides.includes(lang)
  }
}

const defaultValidator = ContentValidator.withMath()

/** Bloques y presentaciones ya analizados (por su JSON): mientras llega la respuesta el texto se vuelve a separar con cada trozo. */
const blockCache = new Map<string, Block | null>()
const deckCache = new Map<string, Deck | null>()

function hasErrors(issues: { severity: string }[]): boolean {
  return issues.some((i) => i.severity === 'error')
}

/** Un bloque del JSON que escribió la IA (normalizado como en las lecciones). */
export function decodeAIBlock(v: JSONValue): Block | undefined {
  return decodeBlock(ContentNormalizer.block(v))
}

export function parseBlock(raw: string, validator: ContentValidator = defaultValidator): Block | undefined {
  const hit = validator === defaultValidator ? blockCache.get(raw) : undefined
  if (hit !== undefined) return hit ?? undefined
  let b: Block | undefined
  try {
    const value = JSONRepair.parse(raw)
    if (value && typeof value === 'object' && !Array.isArray(value)) b = decodeAIBlock(value)
  } catch {
    b = undefined
  }
  const ok = b !== undefined && !hasErrors(validator.checkBlock(b, 'chat'))
  if (blockCache.size > 300) blockCache.clear()
  if (validator === defaultValidator && raw.length <= 64_000) blockCache.set(raw, ok ? b! : null)
  return ok ? b : undefined
}

/** Mini presentación: hasta 12 diapositivas; las que no tienen nada que enseñar se quitan. */
export function parseDeck(raw: string, validator: ContentValidator = defaultValidator): Deck | undefined {
  const hit = validator === defaultValidator ? deckCache.get(raw) : undefined
  if (hit !== undefined) return hit ?? undefined
  let d: Deck | undefined
  try {
    let v = JSONRepair.parse(raw)
    if (Array.isArray(v)) v = { title: '', slides: v }
    d = decodeDeck(ContentNormalizer.deck(v))
  } catch {
    d = undefined
  }
  if (d) {
    const clean = (bs: Block[]): Block[] => bs.filter((b) => !hasErrors(validator.checkBlock(b, 'slide')))
    d.slides = d.slides.slice(0, 12).map((s) => ({ ...s, blocks: clean(s.blocks), right: clean(s.right) }))
      .filter((s) => s.blocks.length > 0 || s.right.length > 0 || (s.title ?? '') !== '')
    if (!d.slides.length) d = undefined
  }
  if (deckCache.size > 100) deckCache.clear()
  if (validator === defaultValidator && raw.length <= 128_000) deckCache.set(raw, d ?? null)
  return d
}

export type ChatPart = AssistantPart | { kind: 'invalid'; raw: string }

export function visualFence(info: string): 'block' | 'slides' | undefined {
  const lang = info.trim().toLowerCase().split(/\s+/, 1)[0]
  if (AulaFence.isBlock(lang)) return 'block'
  if (AulaFence.isSlides(lang)) return 'slides'
  return undefined
}

/** Un único lector para la interfaz, el historial y los documentos. Una valla dentro de un ejemplo de código es código. */
export function chatParts(text: string, validator: ContentValidator = defaultValidator, final = true): ChatPart[] {
  const lines = text.split('\n')
  const parts: ChatPart[] = []
  let open: (Fence & { at: number }) | undefined
  let start = 0
  const prose = (end: number): void => {
    const md = lines.slice(start, end).join('\n')
    if (md.trim()) parts.push({ kind: 'markdown', text: md })
  }
  for (let i = 0; i < lines.length; i++) {
    if (!open) {
      const f = fenceOpening(lines[i])
      if (f) open = { ...f, at: i }
      continue
    }
    if (!fenceCloses(lines[i], open)) continue
    const kind = visualFence(open.info)
    if (kind) {
      prose(open.at)
      const raw = lines.slice(open.at + 1, i).join('\n')
      const block = kind === 'block' ? parseBlock(raw, validator) : undefined
      const deck = kind === 'slides' ? parseDeck(raw, validator) : undefined
      if (block) parts.push({ kind: 'block', block })
      else if (deck) parts.push({ kind: 'slides', deck })
      else parts.push({ kind: 'invalid', raw })
      start = i + 1
    }
    open = undefined
  }
  if (final && open && visualFence(open.info)) {
    prose(open.at)
    parts.push({ kind: 'invalid', raw: lines.slice(open.at + 1).join('\n') })
  } else prose(lines.length)
  return parts
}

export function messageParts(text: string, validator: ContentValidator = defaultValidator): AssistantPart[] {
  return chatParts(text, validator, false)
    .filter((p): p is AssistantPart => p.kind !== 'invalid')
    .map((p) => p.kind === 'markdown' ? { ...p, text: p.text.trim() } : p)
}

/** Texto sin los bloques visuales (para copiar, la vista previa de la lista, la memoria y el historial de la IA). */
export function plainText(text: string): string {
  return messageParts(text).flatMap((p) => (p.kind === 'markdown' ? [p.text] : p.kind === 'slides' && p.deck.title ? [p.deck.title] : [])).join('\n\n')
}

/** Los bloques de una respuesta que no pasan el validador (para que la IA los corrija si hiciera falta). */
export function invalidFences(text: string, validator: ContentValidator = defaultValidator): string[] {
  return chatParts(text, validator).flatMap((p) => p.kind === 'invalid' ? [p.raw.slice(0, 200)] : [])
}

export const AssistantMessageParser = { parts: messageParts, plain: plainText, block: parseBlock, deck: parseDeck }
