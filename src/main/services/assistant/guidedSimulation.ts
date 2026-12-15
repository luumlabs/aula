import { isJSONObject, type JSONObject } from '@engine/base/json'
import { sceneExample } from '@engine/drawing/sceneExamples'
import { UnitTable } from '@engine/math'
import type { ContentValidator } from '@engine/content/validator'
import { messageText, msg } from '@shared/ai/types'
import { tr } from '@shared/ai/i18n'
import type { ChatModel } from '../ai/model'
import { AIError } from '../ai/errors'
import { tryParseLenientJSON } from '../ai/core/repair'
import { composeVisualTool } from '../tools/composeVisual'
import { simpleScene } from '../tools/simpleScene'
import { siteArguments, siteContract, type SiteRequest } from './guidedSite'
import type { SimulationRequest } from './simulationRequest'

// Generate data only. The local engine can constrain the decoder to this one
// shape. Other providers get the same compact example without a tool catalog.
function contract(q: SimulationRequest, repair: boolean) {
  const str = { type: 'string' }, num = { type: 'number' }
  const list = { type: 'array', items: str, minItems: q.stages?.length ?? 2, maxItems: q.stages?.length ?? 8 }
  const properties: JSONObject = { title: str, input: str }
  let guide: string
  switch (q.shape) {
    case 'double':
      Object.assign(properties, { second: str, output: str, min: num, max: num, kMin: num, kMax: num, formula: str })
      guide = 'Two independent sliders. x is the FIRST quantity, k the SECOND in request order. Use BOTH.'
      break
    case 'single':
      Object.assign(properties, { output: str, min: num, max: num, formula: str })
      guide = 'One slider x. Put fixed rates and conversion factors as numbers in formula.'
      break
    case 'stages':
      if (repair && q.stages) {
        const es = /[¿¡áéíóúñ]|\b(?:simula|crea|quiero|hazme)\b/i.test(q.text)
        const keys = q.stages.map((_, i) => 'answer' + (i + 1))
        const fields: JSONObject = { title: str }
        keys.forEach(k => { fields[k] = str })
        return {
          system: es ? 'Eres docente. Escribe un título breve y una sola frase de máximo 10 palabras por respuesta. Devuelve un objeto JSON.'
            : 'Teach this topic. Give a short title and one concrete answer of at most 10 words per question. Return a JSON object.',
          questions: q.stages.map((stage, i) => keys[i] + (es ? ' ¿Qué ocurre durante «' + stage + '»? Usa menos de diez palabras.' : ' What happens during “' + stage + '”? Use fewer than ten words.')).join('\n'),
          schema: { type: 'object', properties: fields, required: Object.keys(fields), additionalProperties: false } as JSONObject
        }
      }
      const pair = { type: 'object', properties: { stage: str, outcome: str }, required: ['stage', 'outcome'], additionalProperties: false }
      Object.assign(properties, { output: str }, q.stages ? { results: list } : { pairs: { ...list, items: pair } })
      guide = q.stages && /\b(?:verb[os]?|verbs|conjuga\w*)\b/i.test(q.text)
        ? 'Use the requested subject and verb in each result. Give simple past for yesterday, present for today, future for tomorrow. Example: {"title":"Tense","input":"When","output":"Verb","results":["I walked","I walk","I will walk"]}. Use the requested verb, in this order: ' + JSON.stringify(q.stages)
        : q.stages
        ? 'Give a short answer for EACH item. Never copy the item itself as the answer. Example for ice, water, steam: {"title":"Water","input":"State","output":"Shape","results":["Fixed shape","Takes container shape","Fills container"]}. Your items, in order: ' + JSON.stringify(q.stages)
        : 'List all important stages in order. For each, explain what happens in one short sentence. Example: {"title":"Pottery","input":"Stage","output":"What happens","pairs":[{"stage":"Forming","outcome":"Shape the soft clay."},{"stage":"Drying","outcome":"Water evaporates."},{"stage":"Firing","outcome":"Heat hardens the clay."}]}'
      break
    case 'relative':
      Object.assign(properties, q.two ? { second: str } : {}, { output: str, rule: { type: 'string', enum: q.two ? ['both', 'either'] : ['more', 'less', 'peak'] } })
      guide = 'Qualitative illustration. Name title, input, ' + (q.two ? 'second, ' : '') + 'output. Choose rule. ' +
        (q.two ? 'both means both inputs are necessary. either means the stronger one alone suffices.'
          : 'more for increasing, less for decreasing, peak for strongest in the middle.') + ' No numbers or units.'
      break
    case 'open':
      guide = 'Choose ONE format fitting the topic. For words, phases or options: {"title":"Water","input":"State","output":"Example","stages":["Solid","Liquid","Gas"],"results":["Ice","Rain","Steam"]}. For numbers provide title, input, output, min, max and formula as an expression in x. For two inputs add second,kMin,kMax and use x and k. For qualitative changes use stages and results without invented numbers.'
      break
  }
  if (q.shape === 'single' || q.shape === 'double') {
    guide = guide + ' Return the fields ' + Object.keys(properties).join(', ') +
      '. Input and output are short labels including units. The formula must contain only the right-hand expression. '
    if (q.formula) guide += 'Use this rule exactly: ' + q.formula
  }
  if (/[¿¡áéíóúñ]|\b(?:simula|crea|quiero|hazme)\b/i.test(q.text)) guide += ' Escribe título, nombres y propiedades en español. Respeta el idioma que se practica.'
  if (q.ranges.length) guide += ' Required ranges in order (x then k): ' + JSON.stringify(q.ranges)
  const schema: JSONObject | undefined = q.shape === 'open' ? undefined : { type: 'object', properties, required: Object.keys(properties), additionalProperties: false }
  return {
    schema,
    system: 'Design one interactive teaching simulation. Return only a JSON object, no code or prose. Write labels of at most 28 characters in the student’s language. Keep given values and units. Never invent data. Use * for multiplication and ^ for powers. ' + guide
  }
}

function prepare(q: SimulationRequest, data: JSONObject) {
  const a = { ...data }
  if (q.stages && a.answer1) a.results = q.stages.map((_, i) => a['answer' + (i + 1)])
  if (q.shape === 'relative') {
    // A frequent small-model mistake is putting both control names in one
    // slot, then repeating a name or the type of illustration in the other.
    if (q.two) {
      for (const label of [a.input, a.second]) {
        if (typeof label !== 'string') continue
        const names = label.split(/\s+(?:and|y)\s+|和/i).map(s => s.replace(/^(?:the|el|la|los|las)\s+/i, '').trim())
        if (names.length === 2 && names.every(n => n && n.length <= 22)) {
          ;[a.input, a.second] = names
          break
        }
      }
    }
    const labels = [a.input, ...(q.two ? [a.second] : []), a.output]
    const rules = q.two ? ['both', 'either'] : ['more', 'less', 'peak']
    if (typeof a.rule !== 'string' || !rules.includes(a.rule) || new Set(labels).size !== labels.length ||
        labels.some(label => typeof label !== 'string' || /[\d%]/.test(label))) throw Error('Give distinct names without measurements and choose one rule.')
    return {
      kind: 'scene', title: a.title, labels, controls: q.two ? [{}, {}] : [{}], responses: [{ rule: a.rule }],
      explanation: tr('Comparación cualitativa. Los niveles ilustran la relación y no representan mediciones.',
        'Qualitative comparison. The levels illustrate the relationship without predicting measurements.',
        '定性比较。各等级仅用于说明关系，不代表实际测量值。')
    } as JSONObject
  }
  if (Array.isArray(a.pairs) && a.pairs.every(isJSONObject)) {
    // Some small decoders put 'Name - description' entirely in the stage field.
    const rows = a.pairs.map(p => {
      const match = typeof p.stage === 'string' && /^(.{1,36}?)\s+[-–—]\s+(.+)$/.exec(p.stage)
      return match ? { stage: match[1], outcome: match[2] } : p
    })
    a.stages = rows.map(p => p.stage)
    a.results = rows.map(p => p.outcome)
  }
  if (q.stages) a.stages = q.stages
  if (Array.isArray(a.stages) && Array.isArray(a.results)) {
    const stages = a.stages.map(s => String(s).trim().toLowerCase())
    if (typeof a.input === 'string' && typeof a.output === 'string' && stages.includes(a.input.toLowerCase()) &&
      a.input.toLowerCase() === a.output.toLowerCase()) throw Error('Give one explanation per stage.')
    if (a.results.every(v => stages.includes(String(v).trim().toLowerCase()))) throw Error('Describe what changes at each stage. Do not repeat the stage names.')
    if (typeof a.input === 'string' && stages.every(s => String(a.input).toLowerCase().includes(s))) {
      a.input = tr('Etapa', 'Stage', '阶段')
    }
    a.results = a.results.map((v, i) => {
      const parts = typeof v === 'string' && v.match(/^(.+?)\s*:\s*(.+)$/)
      const result = parts && parts[1].toLowerCase() === stages[i] ? parts[2] : v
      if (typeof result !== 'string') throw Error('Each answer must be a short text.')
      // Reduce a paragraph only at a complete sentence boundary.
      return result.length > 140 ? result.match(/^.{8,138}?[.!?。！？](?=\s|$)/u)?.[0] ?? result : result
    })
  }
  if (q.shape === 'stages' && Array.isArray(a.results)) {
    if (a.results.every(v => /^(?:past|present|future|pasado|presente|futuro)( simple)?$/i.test(String(v))) && /\b(?:verbo|verb)\b/i.test(q.text))
      throw Error('Conjugate the verb itself including the subject.')
    if (typeof a.input !== 'string' || a.input.length > 28) a.input = tr('Etapa', 'Stage', '阶段')
    if (typeof a.output !== 'string' || a.output.length > 28 || /^(?:title|titulo|título):/i.test(a.output)) a.output = tr('Resultado', 'Result', '结果')
  }
  if (q.shape === 'stages' && !Array.isArray(a.results)) throw Error('Give results as an array of short answers.')
  if (q.shape === 'single' || q.shape === 'double') {
    if (q.formula) a.formula = q.formula
    for (const [i, unit] of q.units.entries()) {
      const key = i === 0 ? 'input' : 'second'
      let label = a[key]
      if (!unit || typeof label !== 'string') continue
      if (/^[xkt](?:\s*\([^()]+\))?$/i.test(label)) label = tr('Tiempo', 'Time', '时间')
      const suffix = /\s*\(([^()]+)\)$/.exec(label)
      const given = suffix && UnitTable.parse(suffix[1])
      if (!given || given.factor !== UnitTable.parse(unit)?.factor) a[key] = label.slice(0, suffix?.index) + ' (' + unit + ')'
    }
    if (typeof a.formula !== 'string' || Array.isArray(a.stages) || Array.isArray(a.results)) throw Error('Use a numeric formula, not a list.')
    if (q.ranges[0]) [a.min, a.max] = q.ranges[0]
    if (q.ranges[1]) [a.kMin, a.kMax] = q.ranges[1]
  }
  for (const key of ['min', 'max', 'kMin', 'kMax']) {
    const v = a[key]
    if (typeof v === 'string' && /^[+-]?\d+(?:[.,]\d+)?$/.test(v.trim())) a[key] = Number(v.replace(',', '.'))
  }
  if (typeof a.formula === 'string') a.formula = a.formula.replace(/[×·]/g, '*').replaceAll('÷', '/').replaceAll('−', '-').replaceAll('**', '^')
  const scene = simpleScene(a)
  if (q.shape === 'double' && scene.kMin === undefined) throw Error('Include both input names, both ranges and use both x and k.')
  if (q.shape === 'single' && scene.kMin !== undefined) throw Error('Use x only. Replace k with the fixed number.')
  if (Array.isArray(scene.labels)) {
    const names = scene.labels.map(label => String(label).replaceAll('_', ' ').replace(/([a-z])\^2\b/gi, '$1²').trim())
    if (q.formula && names.at(-1)!.length === 1 && typeof a.title === 'string' && a.title.length <= 28) names[names.length - 1] = a.title
    if (new Set(names.map(s => s.toLowerCase())).size !== names.length) throw Error('Give different names for each input and output.')
    scene.labels = names
  }
  return scene
}

function check(signal: AbortSignal) {
  if (signal.aborted) throw new AIError('cancelled', 'Cancelled.', { code: 'cancelled' })
}

export async function guidedSimulation(q: SimulationRequest | SiteRequest, model: ChatModel, validator: ContentValidator, signal: AbortSignal, callId: string, retry: () => void) {
  const site = q.shape === 'site'
  const budget = site ? Math.max(600, 320 * q.count) : 600
  const local = model.kind === 'aula-local'
  // Some local templates begin reasoning even with enable_thinking off.
  // Limit that budget only on this engine and only for data generation.
  let constrained = local && q.shape !== 'open'
  let feedback = ''
  for (let attempt = 0; attempt < 2; attempt++) {
    check(signal)
    if (attempt) retry()
    const { system, schema, questions } = site ? siteContract(q, !!attempt) : contract(q, !!attempt)
    let args: JSONObject | undefined
    if (!site && q.example) args = sceneExample(q.example, tr('es', 'en', 'zh-CN')) as JSONObject
    else if (!site && q.preset) args = { kind: 'lab', experiment: q.preset }
    else {
      try {
        const response = await model.complete({
          model: model.model, messages: [msg.system(questions ? system : system + feedback), msg.user(questions ? q.text + '\n' + questions : q.text)],
          temperature: 0, maxTokens: Math.min(model.capabilities.maxOutputTokens || budget, budget), timeoutSec: 120,
          jsonMode: !constrained && model.capabilities.jsonMode,
          ...(local ? { extraBody: {
            chat_template_kwargs: { enable_thinking: false }, reasoning_budget_tokens: 0,
            ...(constrained && schema ? { response_format: { type: 'json_schema', json_schema: { name: site ? 'site' : 'simulation', schema, strict: true } } } : {})
          } } : {})
        }, { signal })
        check(signal)
        if (response.finish === 'contentFilter') throw new AIError('badResponse', tr('El proveedor bloqueó la respuesta.', 'The provider blocked the answer.', '服务商已拦截回复。'))
        const data = tryParseLenientJSON(messageText(response.message))
        if (response.finish === 'length' || !isJSONObject(data)) throw Error('Return one complete short JSON object.')
        args = site ? siteArguments(q, data) : prepare(q, data)
      } catch (err) {
        check(signal)
        if (err instanceof AIError) {
          if (!constrained || ![400, 422].includes(err.status ?? 0)) throw err
          constrained = false
        } else feedback = ' Fix: ' + String(err).slice(0, 180)
        continue
      }
    }
    // Hold the draft privately until the usual compiler and chat validator
    // approve the whole block. No partial JSON ever reaches Segment.
    let block: JSONObject | undefined
    const tool = composeVisualTool({ validator: () => validator }, b => { block = b })
    const result = await tool.run(args, { signal, callId })
    check(signal)
    if (block) return block
    feedback = ' Fix these fields: ' + (typeof result === 'string' ? result : result.text).slice(0, 200)
  }
  return undefined
}

export function simulationHint(q: SimulationRequest | SiteRequest, success: boolean) {
  if (q.shape === 'site') return success
    ? tr('Compara las pistas con tus apuntes y luego intenta emparejarlas de memoria.', 'Check the clues against your notes, then try matching them from memory.', '先对照笔记核实提示，再凭记忆完成配对。')
    : tr('¿Qué conceptos quieres estudiar en cada página?', 'Which concepts would you like to study on each page?', '每页想学习哪些概念？')
  if (success) {
    if (q.shape === 'stages') return tr('Antes de pasar a la siguiente etapa, intenta anticipar qué cambiará.', 'Before moving to the next stage, predict what will change.', '进入下一阶段前，先预测会发生什么变化。')
    if (q.two || q.example) return tr('Deja fijo un control y mueve el otro. Después intercámbialos y compara.', 'Hold one control steady and move the other. Then switch and compare.', '保持一个控件不动，调整另一个。再交换并比较结果。')
    return tr('Prueba los dos extremos y compara el resultado con el punto medio.', 'Try both ends and compare the result with the midpoint.', '试试两端的数值，再与中点的结果进行比较。')
  }
  if (q.shape === 'stages') return tr('¿Qué etapas quieres comparar y qué debe cambiar en cada una?', 'Which stages should we compare, and what should change at each one?', '你想比较哪些阶段？每个阶段有什么变化？')
  return tr('¿Qué quieres mover, entre qué valores y cómo debería cambiar el resultado?', 'What should move, over which range, and how should the result change?', '你想调整什么、范围多大、结果应该如何变化？')
}
