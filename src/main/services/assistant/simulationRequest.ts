import { UnitTable } from '@engine/math'
import type { Example } from '@engine/drawing/sceneExamples'
import type { AssistantMessage } from '@shared/assistant/types'
import type { ChatModel } from '../ai/model'

export interface SimulationRequest {
  text: string
  ranges: [number, number][]
  shape: 'single' | 'double' | 'stages' | 'open' | 'relative'
  stages?: string[]
  formula?: string
  preset?: string
  example?: Example
  two: boolean
  units: string[]
}

export function needsGuidance(model: ChatModel) {
  const window = model.capabilities.contextWindow
  return !model.runAgent && (['aula-local', 'ollama', 'lmstudio'].includes(model.kind) ||
    (window > 0 && window <= 12_000) || !model.capabilities.tools ||
    /(?:^|[-_/. :])[0-7](?:\.\d+)?b(?:$|[-_/. :])/i.test(model.model))
}

const fold = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
const rangePattern = /(?<![\p{L}\d.,])([+-]?\d+(?:[.,]\d+)?)\s*(?:\b(?:a|hasta|y|to|and)\b|[-–—~至到])\s*([+-]?\d+(?:[.,]\d+)?)(?!\d|[.,]\d)/gu

function rangesOf(text: string): [number, number][] {
  return Array.from(text.matchAll(rangePattern), ([, a, b]) => [Number(a.replace(',', '.')), Number(b.replace(',', '.'))])
}

function timeScale(name: string) {
  const unit = UnitTable.parse(name)
  if (unit?.dimension.every((v, i) => v === (i === 2 ? 1 : 0))) return unit.factor
}

// Match a stated rate to its time interval or to the duration of ONE
// occurrence. Require a matching noun and no unaccounted quantities. This
// works for e.g. pages/hour, items/minute, km/h and their unit conversions.
function rateRule(text: string, count: number) {
  if (!count || /[=+%]|initial|inicial|accel|aceler|discount|descuento|remaining|restante/.test(text)) return
  let index = 0
  const tagged = text.replace(rangePattern, () => index++ === 0 ? '@' : '#')
  const m = /([@#]|\d+(?:[.,]\d+)?)\s*([a-z]+)\s*(?:\/|\bper\b|\bpor\b)\s*([a-z]+)/.exec(tagged)
  if (!m || /\d/.test(tagged.replace(m[0], ''))) return
  const [, rate, what, per] = m
  const seconds = timeScale(per)
  if (!seconds) return
  const rest = tagged.replace(m[0], ' ')
  const words = rest.match(/[a-z]+/g) ?? []
  if (!words.some(word => word.replace(/s$/, '') === what.replace(/s$/, ''))) return
  if (rate === '@' && count === 1) {
    const one = /\b(?:one|a|un|una|each|cada)\s+([a-z]+)\s+(?:in|en)\s+([a-z]+)/.exec(rest)
    if (!one || one[1] !== what.replace(/s$/, '')) return
    const target = timeScale(one[2])
    if (target) return (seconds / target) + '/x'
    return
  }
  const time = /[@#]\s*([a-z]+)/.exec(rest)
  const duration = time && timeScale(time[1])
  if (!duration) return
  const scale = duration / seconds
  if (count === 2 && (rate === '@' || rate === '#')) return scale === 1 ? 'x*k' : 'x*k*' + scale
  if (count === 1 && Number(rate.replace(',', '.')) > 0) return (Number(rate.replace(',', '.')) * scale) + '*x'
}

// Direct textbook relationships only. Avoid replacing an expression or
// changing units when another dimension, quantity or conversion is requested.
function areaRule(text: string, count: number) {
  if (!/\barea\b/.test(text) || /[=%]|diagonal|perimet|ratio|cost|precio|inscri|circumscri|surface|total|volum|difference|diferencia/.test(text)) return
  const rest = text.replace(rangePattern, '').replace(/(?:cm|m|mm|km)(?:\^?2|²)/g, '')
  if (/\d/.test(rest)) return
  const units = new Set((text.match(/\b(?:[cmk]?m|(?:centi|milli|kilo)?met(?:er|re|ro)s?)(?=\b|2)/g) ?? []).map(s => UnitTable.parse(s.replace(/metres$/, 'metre'))?.factor))
  if (units.size > 1 || units.has(undefined)) return
  if (count === 1 && /\b(?:a square|the square|cuadrado)\b/.test(text) && /\b(?:side|lado)\b/.test(text)) return 'x^2'
  if (count === 1 && /\b(?:circle|circulo)\b/.test(text) && /\b(?:radius|radio)\b/.test(text)) return 'pi*x^2'
  if (count === 2 && /\b(?:triangle|triangulo)\b/.test(text) && /\bbase\b/.test(text) && /\b(?:height|altura)\b/.test(text)) return 'x*k/2'
  if (count === 2 && /\b(?:rectangle|rectangulo)\b/.test(text) && /width|ancho|base/.test(text) && /height|length|altura|largo/.test(text)) return 'x*k'
}

// Keep explicit lists in the student's order. Leave ambiguous prose to the model.
function stagesOf(text: string) {
  const list = /\b(?:entre |between |(?:etapas|fases|stages|phases|opciones|choices)\s*:\s*)([^.;:!?\n]{2,170})/iu.exec(text)?.[1]
  if (!list || /\d/.test(list)) return
  const names = list.split(/,?\s+(?:y|and)\s+(?:ver|observar|mostrar|see|show|watch|observe)\b/i)[0]
  const parts = names.split(/\s*,\s*(?:(?:and|or|y|o)\s+)?|\s+(?:y|and|or|o)\s+/i).map(s => s.trim())
  if (parts.length < 3 || parts.length > 8 || !parts.every(s => s && s.length <= 36 && s.split(/\s+/).length <= 4)) return
  return parts
}

function standalone(s: string) {
  if (/^(?:¿\s*)?(?:what (?:is|are|does|can)|how to|how would|how did|what if|how (?:can|do|does)|que es|como (?:se|puedo|funciona)|por que|explain (?:what|how to)|explicame (?:que|como hacer)|什么是)/.test(s)) return false
  if (/^(?:let me|i want to|quiero|dejame|permiteme) (?:move|drag|vary|slide|adjust|mover|variar|arrastrar|ajustar)\b.{1,180}\b(?:para (?:ver|observar)|to (?:see|watch)|and (?:watch|see)|y (?:ver|observar))\b/.test(s)) return true
  return /^(?:(?:hola|oye|please|hey|por favor)[, !]+)*(?:simula(?:me)?|simulate|(?:una? )?simula(?:cion|dor)|(?:an? )?(?:interactive )?simulat(?:ion|or))\b/.test(s) ||
    /\b(?:haz(?:me)?|crea(?:me)?|quiero|genera|dame|arma|muestra(?:me)?|necesito|usa|make|build|show|give|use|create|generate|want|need|can you|podrias|puedes)\b.{0,68}\b(?:simula(?:cion|dor|r)|simulate|simulator|simulation|(?:escena|experimento) interactiv[ao]|interactive (?:scene|experiment))\b/.test(s) ||
    /(?:创建|做|生成|制作|演示|给我).{0,30}(?:模拟|仿真|互动实验)|^(?:请)?模拟/.test(s)
}

// Negative instructions, work in another surface and references to past
// messages should keep the complete conversation and tool permissions.
export function requiresContext(s: string) {
  return /https?:|@|\x60|不要|考试|课程|网页|搜索|资料|文件/.test(s) ||
    /\b(?:no|not|don't|don’t|without|never|avoid|conversacion|entrevista|dialogue|conversation|exam(?:en)?|interview|roleplay|simulacro|quiz|test|flashcards?|tarjetas)\b/.test(s) ||
    /\b(?:anota|manda|guarda|save|export\w*|curso|course|lesson|leccion|busca|search|fuentes|sources|segun|according|apuntes|notas|notes|materiales|materials|pdf|archivo|file|web|youtube|calendar\w*|memoria|recuerda|remember)\b/.test(s) ||
    /\b(?:codigo|code|ejecuta|programa|send|email|delete|borra|remind|agenda|slides|diapositivas|genera un video|film|animation|animacion|python|javascript|html)\b/.test(s) ||
    /\b(?:previous|above|earlier|anterior|antes|based on|en base a|lo que|that simulation|esa simulacion|la misma|the same|esta (?:figura|imagen|pagina)|this (?:figure|image|page)|lo mismo|otra vez|again|debug|corrige|fix|two simulations|dos simulaciones)\b/.test(s)
}

// Reserve the illustrated labs for matching, unconstrained requests.
function presetFor(s: string) {
  if (/\d|formula|controles|sliders|calcula|calculate|watts?|vatios|rendimiento|efficiency/.test(s)) return
  if (/panel(?:es)? solar|solar panel|太阳能板/.test(s) && /sol\b|sun|luz|light|bombilla|bulb|太阳/.test(s)) return 'solar'
  if (/\b(?:palanca|lever)\b/.test(s) && /equilibr|balanc|torque/.test(s)) return 'balance'
  if (/\b(?:dilution|dilucion)\b/.test(s) && /concentra|solut/.test(s)) return 'dilution'
  if (/longitud de onda|wavelength/.test(s) && /sonido|sound/.test(s)) return 'wave'
}

// The same multi-response scenes are also available from the flask.
// Use them only when the requested relationships and defaults fit.
function exampleFor(s: string): Example | undefined {
  if (/\d|formula|rendimiento|kg|years?|anos|vatios|calcula/.test(s)) return
  if (/\b(?:tempo|bpm)\b/.test(s) && /compas|beats per bar|beats in (?:a|the) bar/.test(s)) return 'rhythm'
  if (/manzano|apple tree|apple orchard|huerto de manzanas/.test(s) && /luz|light|sun/.test(s) && /agua|water/.test(s)) return 'orchard'
}

export function plain(m: AssistantMessage) {
  return m.role === 'user' && !m.context && !m.origin && !m.turnRootID && !m.attachments.length && !m.mentions.length
}

export function simulationRequest(message: AssistantMessage, history: AssistantMessage[]): SimulationRequest | undefined {
  if (!plain(message)) return
  let text = message.text.trim()
  if (!text || text.length > 1200 || requiresContext(fold(text))) return
  const previous = history.at(-1), original = history.at(-2)
  if (!standalone(fold(text))) {
    // Reuse only our own unanswered simulation question and the student's request.
    if (!previous || !original || !plain(original) || previous.role !== 'assistant' || previous.failed || previous.interrupted ||
        previous.steps.length !== 1 || previous.steps[0].id !== 'sim-' + original.id || previous.steps[0].ok !== false ||
        !standalone(fold(original.text)) || requiresContext(fold(original.text)) || original.text.length + text.length > 1200 ||
        !/[\d=,，]|(?:etapas|fases|stages|phases|formula)/i.test(fold(text))) return
    text = original.text + '\n' + text
  }
  const source = fold(text.replaceAll('−', '-')).replace(/从(?=\d)/g, ' ')
  // Extract the complete expression first. A subtraction inside an equation
  // must never silently become an interval for the second slider.
  const equation = /(?:^|[\s:])(?:y|f\(x(?:,\s*k)?\))\s*=\s*((?:(?:sqrt|sin|cos|tan|abs|ln|log|exp|pi)|[xke\d()+*/^.\t −-]|(?<=\d),(?=\d))+)(?=[,;?!\n]|$|\s+(?:from|with|con|para|entre|de|en)\b)/.exec(source)
  const explicit = equation?.[1]?.trim().replace(/\.$/, '').replaceAll(',', '.')
  const s = equation ? source.replace(equation[0], ' ') : source
  const ranges = rangesOf(s)
  const units = Array.from(s.matchAll(rangePattern), m => {
    const token = /^\s*([a-z]+(?:\/[a-z]+)?)/.exec(s.slice(m.index + m[0].length))?.[1]
    return token && timeScale(token) ? token : ''
  })
  if (ranges.length > 2 || /\b(?:3|three|tres) (?:independent )?(?:controls|controles|sliders|variables)\b/.test(s)) return
  const formula = explicit || rateRule(s, ranges.length) || areaRule(s, ranges.length)
  const two = ranges.length === 2 || /\b(?:2|dos|two|both|ambos) (?:independent )?(?:controls|sliders|controles|variables|deslizadores|inputs)\b|两个.{0,4}(?:滑块|变量)/.test(s) || !!formula?.includes('k')
  const stages = !ranges.length && !two ? stagesOf(text) : undefined
  const relative = !ranges.length && !formula && !stages && /\b(?:cualitativ[oa]|qualitative|qualitatively|sin cifras|sin numeros|relative levels)\b|定性/.test(s)
  const shape = relative ? 'relative' : two ? 'double' : ranges.length || formula ? 'single'
    : stages || /(?:etapas|fases|pasado|verbo|stages|phases|verb|tenses|阶段)/.test(s) ? 'stages' : 'open'
  return { text, ranges, units, shape, two, formula, stages, preset: shape === 'open' ? presetFor(s) : undefined, example: !stages && !ranges.length ? exampleFor(s) : undefined }
}
