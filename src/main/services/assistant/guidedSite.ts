// Los modelos sin herramientas solo escriben la explicación. Aula elige las
// ilustraciones, construye el ejercicio y valida todas las páginas juntas.
import { isJSONObject, type JSONObject } from '@engine/base/json'
import type { AssistantMessage } from '@shared/assistant/types'
import { MAX_STUDY_PAGES } from '@shared/schema/study'
import { studyVocabulary } from './studyVocabulary'
import { plain, requiresContext } from './simulationRequest'

export type SiteRequest = { shape: 'site'; text: string; count: number }

const counts: Record<string, number> = {
  one: 1, single: 1, una: 1, 一: 1, two: 2, dos: 2, 二: 2, 两: 2, three: 3, tres: 3, 三: 3,
  four: 4, cuatro: 4, 四: 4, five: 5, cinco: 5, 五: 5, six: 6, seis: 6, 六: 6
}

export function siteRequest(message: AssistantMessage): SiteRequest | undefined {
  if (!plain(message)) return
  const text = message.text.trim()
  if (!text || text.length > 1200) return
  const s = text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
  if (!/^(?:(?:please|hey|por favor|hola|oye)[, !]+)*(?:(?:can you |puedes )?(?:make|create|build|generate|design|haz(?:me)?|crea(?:me)?|genera|disena|quiero|necesito)\b|(?:请)?(?:创建|做|生成|制作|给我))/.test(s)) return
  if (!/\b(?:website|(?:interactive|html|multi[- ]page) site|web ?pages?|interactive (?:html )?pages?|html pages?|sitio (?:web|interactivo)|una web|web interactiva|paginas? (?:web|html|interactivas?))\b|互动网页|网站/.test(s)) return
  if (requiresContext(s.replace(/\b(?:web|html)\b|网页/g, '')) ||
    /\b(?:publish|upload|publica|sube|modify|edit|actualizar?|modificar?|editar?|context|contexto|these|those|this|that|estas?|estos?|esas?|esos?|simula\w*|seven|siete|eight|ocho|nine|nueve|ten|diez)\b|发布|上传|模拟|上述|之前/.test(s)) return
  // «Una página web de cuatro páginas» pide cuatro capítulos. El artículo no fija la cantidad.
  const number = /\b(\d+|single|one|two|dos|three|tres|four|cuatro|five|cinco|six|seis)[ -]+(?:(?:interactive|web|html) )*pag(?:es?|inas?)\b/.exec(s)?.[1]
    ?? /(\d+|[一二两三四五六])个?(?:互动)?(?:网)?页/.exec(s)?.[1]
    ?? /\b(una) (?:sola )?pagina\b/.exec(s)?.[1]
  const count = number ? counts[number] ?? Number(number) : /\b(?:website|(?:interactive|html|multi[- ]page) site|sitio (?:web|interactivo)|pages|paginas|una web)\b|网站/.test(s) ? 3 : 1
  if (count < 1 || count > MAX_STUDY_PAGES) return
  return { shape: 'site', text, count }
}

// Pedir las parejas juntas evita el corrimiento de las definiciones cuando el modelo
// añade una introducción. Los nombres ordenan primero el tema en decodificadores locales.
export function siteContract({ count, text }: SiteRequest, repair = false) {
  const str = { type: 'string' }
  const pair = { type: 'object', additionalProperties: false, required: ['concept', 'hint'], properties: { concept: str, hint: str } }
  const pairs = { type: 'array', minItems: 2, maxItems: repair || count > 2 ? 2 : 3, items: pair }
  const chapter = { type: 'object', properties: { heading: str, pairs },
    required: ['heading', 'pairs'], additionalProperties: false }
  const schema: JSONObject = count === 1 ? chapter : {
    type: 'object', additionalProperties: false, required: ['name', 'pages'],
    properties: { name: str, pages: { type: 'array', minItems: count, maxItems: count, items: chapter } }
  }
  const es = /[¿¡áéíóúñ]|\b(?:crea|hazme|genera|quiero|sobre)\b/i.test(text)
  const zh = /\p{Script=Han}/u.test(text)
  const shape = count === 1 ? '' : '{"name":"…","pages":[…]}'
  const system = (es
    ? 'Eres docente. Usa español. Escribe ' + count + ' secciones distintas de un libro de texto sobre el tema pedido. En cada sección define DOS términos concretos de ese apartado. Usa términos nuevos en cada sección. Revisa los hechos. Cada pista explica su concepto sin nombrarlo en una frase de hasta 15 palabras. JSON. '
    : zh
      ? '使用中文制作' + count + '页学习资料。每页标题不同，包含两个不同的简短概念和各自的提示，提示中不要说出答案。不要在不同章节重复相同概念。请确保内容准确。只输出 JSON。'
      : 'You are a careful teacher. Write in the language of the request. Plan ' + count + ' short sections covering different aspects of the topic. Each section compares two distinct key concepts. Use established terms, not names of people or dates. Explain each in one complete factual sentence of 8–15 words. Never repeat a concept. Return JSON. ') +
    (shape ? shape + ' (' + count + ' pages). ' : '') + 'Page format: {"heading":"…","pairs":[{"concept":"…","hint":"…"},{"concept":"…","hint":"…"}]}. Concepts: 1–3 words.' +
    studyVocabulary(text, es ? 'es' : zh ? 'zh-CN' : 'en')
  return { system, schema, questions: undefined }
}

export function siteArguments({ count }: SiteRequest, draft: JSONObject): JSONObject {
  const pages = count === 1 ? [draft] : draft.pages
  if (!Array.isArray(pages) || pages.length !== count || !pages.every(isJSONObject)) {
    throw Error('Give exactly ' + count + ' complete pages.')
  }
  const chapters = pages.map(({ title, heading, pairs, labels, captions }) => {
    if (pairs === undefined) return { title, labels, captions }
    if (!Array.isArray(pairs) || !pairs.every(isJSONObject)) throw Error('Give a concept and hint for each item.')
    const name = heading ?? title
    return {
      // Aula ya numera sus capítulos en el índice.
      title: typeof name === 'string' ? name.replace(/^\d{1,2}[.)]\s+/, '') : name,
      labels: pairs.map(p => p.concept), captions: pairs.map(p => p.hint)
    }
  })
  const concepts = new Set<string>(), hints = new Set<string>(), headings = new Set<string>()
  const key = (v: unknown) => String(v).trim().normalize('NFC').toLowerCase().replace(/\s+/g, ' ')
  for (const c of chapters) {
    if (!Array.isArray(c.labels) || !Array.isArray(c.captions) || c.labels.length !== c.captions.length) throw Error('Give one hint per concept.')
    // Dos capítulos con distinto contenido pueden recibir el mismo nombre.
    // Desambiguar con sus propios términos sin inventar contenido ni reducir el número de páginas.
    if (headings.has(key(c.title)) && c.labels.every(label => typeof label === 'string')) c.title = c.labels.slice(0, 2).join(' · ')
    headings.add(key(c.title))
    for (const [pair, previous] of [[c.labels, concepts], [c.captions, hints]] as const) {
      const items = pair.map(key)
      if (items.every(v => previous.has(v))) throw Error('Do not repeat the same concepts or definitions on another page.')
      items.forEach(v => previous.add(v))
    }
  }
  if (count === 1) return { kind: 'page', ...chapters[0] }
  return { kind: 'site', title: draft.name ?? draft.title, pages: chapters }
}
