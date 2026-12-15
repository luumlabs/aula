// Un modelo solo elige conceptos y datos. Aula coloca las ilustraciones y comprueba el bloque
// con las mismas reglas que la lección. No hay red, ejecución de código ni escritura en el curso.
import { isJSONObject, type JSONObject, type JSONValue } from '@engine/base/json'
import { decodeAIBlock } from '@engine/assistant/parser'
import { decodeStudyCheck, MAX_STUDY_PAGES, type StudyChapter } from '@shared/schema/study'
import { distinctShotTitles, filmFromDrawing } from '@engine/drawing/film'
import { isObjectName, OBJECT_NAMES } from '@engine/drawing/objects'
import { sampleCurve, worldIds, WORLDS } from '@engine/learn/intuition'
import { LABS, decodeLab } from '@shared/schema/lab'
import { tr } from '@shared/ai/i18n'
import { sceneSpec, EFFECTS, SETTINGS } from '@shared/schema/scene'
import { chooseObject, compileScene } from '@engine/drawing/scene'
import { labCurve } from '@engine/drawing/labCurve'
import { labCatalog } from '@engine/drawing/labCatalog'
import { SHOT_ACTIONS } from '@shared/schema/drawing'
import type { AgentTool } from '../ai/model'
import { simpleGuide, simpleScene, simpleSchema } from './simpleScene'
import { defineTool, ToolOut, type ToolContext } from './context'

const listOfText = { type: 'array', items: { type: 'string' } }
const number = { type: 'number' }
const pageRecipe = {
  type: 'object', additionalProperties: false,
  properties: {
    title: { type: 'string' }, labels: listOfText, captions: listOfText, assets: listOfText,
    experiment: { type: 'string', enum: [...LABS] }, formula: { type: 'string' }, xMin: number, xMax: number,
    kMin: number, kMax: number, xUnit: { type: 'string' }, yUnit: { type: 'string' }, kUnit: { type: 'string' },
    check: {
      type: 'object', additionalProperties: false, required: ['question', 'options', 'answer', 'explanation'],
      properties: {
        question: { type: 'string' }, options: listOfText, answer: { type: 'integer', minimum: 1, maximum: 4 },
        explanation: { type: 'string' }
      }
    }
  }
}

const schema: JSONObject = {
  type: 'object', additionalProperties: false,
  properties: {
    kind: { type: 'string', enum: ['sequence', 'film', 'page', 'site', 'lab', 'scene', 'comparison', 'trend', 'prediction', 'custom'] },
    pages: { type: 'array', minItems: 2, maxItems: MAX_STUDY_PAGES, items: pageRecipe,
      description: 'For site only. Each page takes a lab experiment or title, 2–6 labels and matching captions. Optional check replaces matching with one question, 2–4 options, 1-based answer and explanation.' },
    setting: {type:'string',enum:[...SETTINGS]},
    explanation: {type:'string',description:'Scene assumptions or what to try, up to 400 characters.'},
    controls: {type:'array',description:'For scene only. First 1–2 labels become draggable inputs x,k. One by default. Optionally supply stops for named stages.',items:{type:'object',additionalProperties:false,properties:{
      min:{type:'number'},max:{type:'number'},start:{type:'number'},unit:{type:'string'},stops:{type:'array',items:{type:'string'}}
    }}},
    responses: {type:'array',description:'One per remaining label. Use simple rules for qualitative models. Formula variables x,k and earlier outputs a,b,c,d. Optional states and frames run from lowest to highest.',items:{type:'object',additionalProperties:false,properties:{
      rule:{type:'string',description:'more, less, peak, switch, both, either or math like x*k or a/2'},effect:{type:'string',enum:[...EFFECTS]},
      unit:{type:'string'},states:{type:'array',items:{type:'string'}},frames:{type:'array',items:{type:'string'}}
    }}},
    experiment: { type: 'string', enum: [...LABS], description: 'Lab preset. Solar, balance, dilution, wave, area and growth need no other arguments. For curve supply formula,xMin,xMax and optionally xUnit,yUnit. For choices use a question as title, labels for choices and captions for possible consequences.' },
    kMin: { type: 'number', description: 'For a second variable k, give its range kMin to kMax.' }, kMax: { type: 'number' }, kUnit: { type: 'string', maxLength: 16 },
    xUnit: { type: 'string', maxLength: 16 }, yUnit: { type: 'string', maxLength: 16 },
    world: { type: 'string', enum: worldIds, description: 'Prediction preset. Or supply formula, xMin and xMax instead.' },
    formula: { type: 'string', description: 'One smooth function of x, in radians.' },
    xMin: { type: 'number' }, xMax: { type: 'number' },
    language: { type: 'string', enum: ['en', 'es', 'zh-CN'], description: 'Optional language for preset lab captions.' },
    title: { type: 'string', description: 'One short, specific title in the student’s language.' },
    labels: { type: 'array', items: { type: 'string' }, description: 'In reading order. Keep each short.' },
    assets: { type: 'array', items: { type: 'string', enum: [...OBJECT_NAMES] }, description: 'Sequence, film or page. One object per label.' },
    captions: { type: 'array', items: { type: 'string' }, description: 'Film or page. One sentence per scene (up to 180 characters). Explain the change.' },
    actions: { type: 'array', items: { type: 'string', enum: [...SHOT_ACTIONS] }, description: 'Optional film motion per scene. Omit to use automatic direction.' },
    values: { type: 'array', items: { type: 'number' }, description: 'Comparison or trend only. Use supplied data.' },
    unit: { type: 'string', description: 'Shared unit of the values.' },
    highlight: { type: 'integer', minimum: 1, description: 'Optional position to emphasize, counting from 1.' },
    block: { type: 'object', additionalProperties: true, description: 'Custom only. A complete native figure from block_reference.' }
  },
  required: ['kind']
}

const custom = new Set(['plot', 'explore', 'chart', 'diagram', 'drawing', 'map', 'labeled', 'timeline', 'model3d', 'structure', 'datastructure', 'simulation', 'numberline'])
const strings = (v: JSONValue | undefined): string[] => Array.isArray(v) && v.every((x) => typeof x === 'string') ? v.map((s) => s.trim()) : []

export function composeScene(a: JSONObject): JSONObject {
  if (a.input !== undefined && a.labels === undefined) a = simpleScene(a)
  const labels = strings(a.labels)
  if(labels.length<2 || labels.length>6 || labels.some(s=>!s||s.length>28)) throw Error('Give 2–6 short labels. Put controls first, then the objects that react.')
  const direct = a.formula !== undefined
  const second = a.kMin !== undefined || a.kMax !== undefined
  if(direct && (a.responses !== undefined || a.controls !== undefined || labels.length !== (second?3:2))) throw Error('For one formula provide only input label(s), one output label and the ranges. For several responses place each formula in its response rule.')
  const spec = sceneSpec(direct ? { ...a, controls:[
    {min:a.xMin,max:a.xMax,unit:a.xUnit},
    ...(second ? [{min:a.kMin,max:a.kMax,unit:a.kUnit}]:[])
  ], responses:[{rule:a.formula,unit:a.yUnit}] } : a, labels.length)
  compileScene(spec, labels.length)
  const assets = a.assets === undefined ? labels.map(chooseObject) : strings(a.assets)
  const captions = a.captions ?? labels.map((label,i)=>{
    const control=spec.controls[i]
    const r=spec.responses[i-spec.controls.length]
    if(control)return tr('Arrastra para cambiar','Drag to change','拖动以调整')+' '+label
    if(r.states.length)return (label+' · '+r.states.join(' → ')).slice(0,180)
    const rule = ({ more:tr('aumenta','increases','增加'), less:tr('disminuye','decreases','减少'), peak:tr('máximo a mitad','peaks halfway','中间达到峰值'), both:tr('combina los dos factores','combines both inputs','组合两项输入'), either:tr('el mayor nivel','higher level','较高值'), switch:tr('cambia a mitad','switches halfway','中间切换') } as Record<string,string>)[r.rule] ?? r.rule
    return label+' · '+rule
  })
  const page=compose({kind:'page',title:a.title??'',labels,assets,captions},true)
  return {...page,lab:spec}
}

function composeLab(a: JSONObject): JSONObject {
  const experiment = a.experiment ?? (a.formula ? 'curve' : a.world)
  const lab = decodeLab({ ...a, experiment })
  if (!lab || lab.experiment === 'scene') throw new Error('Choose experiment from ' + LABS.join(', ') + '. For curve include formula, xMin and xMax.')
  if (lab.experiment !== 'curve' && [a.formula, a.xMin, a.xMax, a.xUnit, a.yUnit, a.kMin, a.kMax, a.kUnit].some(x => x !== undefined)) {
    throw new Error('Only experiment=curve accepts a custom formula, range or units.')
  }
  const local = (es: string, en: string, zh: string) => a.language === 'en' ? en : a.language === 'es' ? es : a.language === 'zh-CN' ? zh : tr(es, en, zh)
  const defaults = labCatalog(lab.experiment, local)
  let { title = defaults.title, labels, captions, assets } = a
  if (lab.experiment === 'curve') {
    if (!labCurve(lab)) throw new Error('Use a smooth function of x with finite values over the interval. For x and k include both kMin and kMax.')
    title ??= 'y = ' + lab.formula.slice(0, 96)
    labels ??= ['x', 'y']
    if (!Array.isArray(labels) || labels.length !== 2) throw new Error('Provide two short labels, input then output.')
    assets ??= ['gear', 'bulb']
    captions ??= [local('La variable que puedes cambiar.', 'The variable you control.', '可以改变的变量。'), local('Resultado', 'Output', '函数值') + ' · ' + lab.formula]
    if (lab.kMin !== undefined && Array.isArray(assets) && Array.isArray(captions)) {
      labels = [...labels, 'k']
      captions = [...captions, local('Al cambiar este parámetro se obtiene otra curva.', 'Change this parameter for a different curve.', '改变此参数，得到另一条曲线。')]
      assets = [...assets, 'spring']
    }
  } else if (lab.experiment === 'choices') {
    if (!Array.isArray(labels) || !Array.isArray(captions)) throw new Error('Supply a title, labels for decisions and captions for possible outcomes.')
    assets ??= ['book', 'globe', 'person', 'house', 'tree', 'gear'].slice(0, labels.length)
  } else if (defaults.scenes) {
    labels ??= defaults.scenes.map(s => s.title)
    assets ??= defaults.scenes.map(s => s.asset)
    captions ??= defaults.scenes.map(s => s.caption)
  }
  const page = compose({ kind: 'page', title: title ?? '', labels: labels ?? [], captions: captions ?? [], assets: assets ?? [] })
  return { ...page, lab: { ...lab } }
}

// La primera lámina sigue siendo legible en clientes anteriores. Las páginas
// completas se guardan como datos, nunca como bloques anidados o direcciones.
function composeSite(a: JSONObject): JSONObject {
  if (typeof a.title !== 'string' || !a.title.trim() || a.title.length > 100 ||
      !Array.isArray(a.pages) || a.pages.length < 2 || a.pages.length > MAX_STUDY_PAGES) {
    throw Error('Give a site title and 2–6 pages.')
  }
  const pages: StudyChapter[] = []
  let cover: JSONObject | undefined
  for (const recipe of a.pages) {
    if (!isJSONObject(recipe) || Object.keys(recipe).some(key => !Object.hasOwn(pageRecipe.properties, key))) {
      throw Error('Each page must be a plain page or lab recipe. Do not include kind, code or links.')
    }
    const source = recipe.experiment !== undefined || recipe.formula !== undefined
      ? composeLab({ ...recipe, language: a.language ?? tr('es', 'en', 'zh-CN') })
      : compose({ ...recipe, kind: 'page', assets: recipe.assets ?? strings(recipe.labels).map(chooseObject) }, true)
    const drawing = decodeAIBlock(source)
    const film = drawing?.type === 'drawing' && filmFromDrawing(drawing)
    if (!film || typeof source.title !== 'string') throw Error('Check the page labels and illustrations.')
    const check = decodeStudyCheck(recipe.check)
    if (recipe.check !== undefined && !check) throw Error('For a check give a question, 2–4 distinct options, a 1-based answer and an explanation.')
    pages.push({
      title: source.title,
      scenes: film.shots.map(({ title, caption, asset }) => ({ title, caption, asset })),
      ...(film.lab && { lab: film.lab }), ...(check && { check })
    })
    cover ??= source
  }
  if (!distinctShotTitles(pages.map(page => page.title))) throw Error('Give each page a distinct title.')
  return { ...cover, title: a.title.trim(), pages }
}

function compose(a: JSONObject, scene=false): JSONObject {
  if (a.kind === 'site' || (a.kind === 'page' && a.pages !== undefined)) return composeSite(a)
  if (a.kind==='scene'||(a.kind==='lab'&&a.experiment==='scene')) return composeScene(a)
  if (a.kind === 'lab' || (a.kind === 'page' && a.experiment !== undefined)) return composeLab(a)
  if (a.kind === 'page' && a.assets === undefined) return compose({ ...a, assets: strings(a.labels).map(chooseObject) }, true)
  if (a.kind === 'custom') {
    if (!isJSONObject(a.block) || typeof a.block.type !== 'string' || !custom.has(a.block.type)) throw new Error('Use block_reference and supply a native visual block with a type.')
    if (a.block.asset || a.block.source) throw new Error('Choose an offline drawing or a built-in model.')
    return a.block
  }
  const labels = strings(a.labels)
  const n = labels.length, film = a.kind === 'film' || a.kind === 'page', sequence = a.kind === 'sequence' || film
  if (typeof a.title !== 'string' || !a.title.trim() || a.title.length > 100) throw new Error('Provide a title of 1–100 characters.')
  const title = a.title.trim()
  if (a.kind === 'prediction') {
    const id = worldIds.find((id) => id === a.world)
    const world = id && WORLDS[id]
    if ((world && [a.formula, a.xMin, a.xMax].some((v) => v !== undefined)) || (!world && a.world !== undefined)) {
      throw new Error('Choose one world (solar, cone, garden or lamp) without other parameters, or omit world.')
    }
    const expr = world?.expr ?? a.formula, xMin = world?.lo ?? a.xMin, xMax = world?.hi ?? a.xMax
    if (typeof expr !== 'string' || typeof xMin !== 'number' || typeof xMax !== 'number' || !sampleCurve(expr, xMin, xMax, false, id)) {
      throw new Error('Use a smooth, varying formula in x on a finite closed interval, e.g. formula="sqrt(x)", xMin=0, xMax=9. For jumps or poles use graph_function instead.')
    }
    return { type: 'plot', prediction: true, ...(id ? { predictionWorld: id } : {}), title, xMin, xMax, curves: [{ expr }] }
  }
  const limit = film ? 6 : sequence ? 4 : 16
  if (n < 2 || n > limit || labels.some((s) => !s || s.length > (scene ? 28 : sequence ? 14 : 36) || /[\r\n]/.test(s))) {
    throw new Error('Use 2–' + limit + ' nonempty labels, up to ' + (scene ? 28 : sequence ? 14 : 36) + ' characters each.')
  }
  const focus = a.highlight
  if (focus !== undefined && (typeof focus !== 'number' || !Number.isInteger(focus) || focus < 1 || focus > n)) throw new Error('highlight must be a position from 1 to ' + n)
  if (sequence) {
    const assets = strings(a.assets)
    if (assets.length !== n || !assets.every(isObjectName)) throw new Error('Choose one asset per label from ' + OBJECT_NAMES.join(', '))
    if (film && !distinctShotTitles(labels)) throw new Error('Give each scene a distinct short title so the student can put them back in order.')
    const captions = strings(a.captions), actions = strings(a.actions)
    if (film && (captions.length !== n || captions.some((s) => !s || s.length > 180 || /[\r\n]/.test(s)))) throw new Error('Provide one short caption (1–180 characters) per scene.')
    if (film && a.actions !== undefined && (actions.length !== n || actions.some((action) => !SHOT_ACTIONS.some((v) => v === action)))) throw new Error('Omit actions or give one per scene from ' + SHOT_ACTIONS.join(', '))
    const items: JSONObject[] = []
    const step = scene && labels.some(s=>s.length>14)?240:142, columns = n > 4 ? 3 : n
    labels.forEach((label, i) => {
      const x = step * (i % columns + 0.5), y = 60 + 150 * Math.floor(i / columns)
      if (i % columns) items.push({ kind: 'arrow', x1: x - step + 46, y1: y, x2: x - 46, y2: y, stroke: 'accent', width: 2 })
      if (i + 1 === focus) items.push({ kind: 'circle', cx: x, cy: y, r: 43, stroke: 'accent', dashed: true })
      items.push({ kind: 'object', id: 'item' + i, name: label, object: assets[i].toLowerCase(), x, y, w: 76 })
      items.push({ kind: 'text', x, y: y + 62, text: label, size: scene && label.length>14?11:14, anchor: 'center' })
    })
    return {
      type: 'drawing', style: 'hand', title, width: step * columns, height: 150 * Math.ceil(n / columns), items,
      ...(film ? {
        playback: a.kind === 'page' ? 'page' : 'film',
        steps: labels.map((title, i) => ({ title, md: captions[i], highlight: ['item' + i], ...(actions[i] ? { action: actions[i] } : {}) }))
      } : {})
    }
  }
  if (a.kind !== 'comparison' && a.kind !== 'trend') throw new Error('Choose page, prediction, sequence, film, comparison, trend or custom.')
  const values = a.values
  if (!Array.isArray(values) || values.length !== n || !values.every((v) => typeof v === 'number' && Number.isFinite(v))) throw new Error('Provide exactly one finite number for each label.')
  if (new Set(labels).size !== n) throw new Error('Give each category or time step a distinct label.')
  const bar = a.kind === 'comparison'
  return {
    type: 'chart', kind: bar ? 'bar' : 'line', title, unit: typeof a.unit === 'string' ? a.unit.trim() : '',
    horizontal: bar && (n > 5 || labels.some((s) => s.length > 9)),
    series: [{ name: title, points: labels.map((label, i) => ({ label, y: values[i], highlight: i + 1 === focus })) }]
  }
}

export type ShowVisual = (block: JSONObject) => void

export function composeVisualTool(ctx: Pick<ToolContext, 'validator' | 'bind'>, show?: ShowVisual): AgentTool {
  const destination = show ? 'On success Aula inserts the visual here. Explain the takeaway without copying JSON.' : 'Use the returned block inside your lesson or exercise.'
  return defineTool(ctx, 'compose_visual',
    'To simulate ANY topic choose kind=scene. Provide a title, 2–6 short labels and matching assets. The first object is draggable. Other objects react. Example labels=["Rain","Plant"], assets=["rain","sprout"], responses=[{"rule":"more","effect":"grow","frames":["seed","sprout","tree"]}]. Use controls with stops and response states for nonnumeric subjects. Use formulas only for justified relationships. Never submit code. ' +
    'For live interactive simulations call kind=lab and experiment=solar (drag the sun to light a bulb), balance (lever), dilution, wave, area or growth. These work with just kind and experiment. For any smooth relationship use experiment=curve with formula,xMin,xMax and two short labels (input, output). For a second variable k include kMin,kMax, e.g. x*k for distance at speed k. For qualitative scenarios use experiment=choices with title, labels and hypothetical outcomes in captions. ' +
    'For a multi-page website use kind=site, title and pages. Example pages=[{"title":"Water","labels":["Ice","Steam"],"captions":["Solid water.","Water vapor."]},{"experiment":"dilution"}]. Choose local artwork automatically by omitting assets. Every page is interactive. The student can save one HTML or linked HTML files sharing CSS and JS in a ZIP. ' +
    'For an interactive HTML page use kind=page with title, 2 to 6 short labels, one explanatory caption per label and optionally matching built-in assets. Aula builds navigation, artwork, a matching quiz and offline HTML export. On desktop the student can also save a ZIP with separate HTML, CSS and JS. Never write HTML, CSS or JavaScript. Make and check one offline visual. For a draw-first experiment use kind=prediction with title and world (solar: panel angle, cone: filling, garden: square area, lamp: distance), or title and formula,xMin,xMax. For sequence give title, labels and assets (e.g. ["Sun","Panel","Lamp"] and ["sun","panel","bulb"]). For a step-by-step animated explanation use kind=film: title, 2–6 distinct labels (up to 14 characters each), matching assets and captions in order. E.g. labels=["Seed","Plant"], assets=["seed","leaf"], captions=["The seed absorbs water.","Leaves open to the light."]. No timing or code needed. For comparison (bars) or trend (equally spaced observations), give title, labels and values in the same unit. Never invent measurements. For custom give a native block. ' + destination,
    schema, (a) => {
      const block = compose(a.v)
      const json = JSON.stringify(block)
      if (json.length > 32_000) return ToolOut.error('Simplify the visual to under 32,000 characters.')
      const decoded = decodeAIBlock(block)
      if (!decoded) return ToolOut.error('Cannot read this visual. Check its type with block_reference.')
      const issues = ctx.validator().checkBlock(decoded, 'visual')
      const problems = ToolOut.issues(issues, 6)
      if (issues.some((i) => i.severity === 'error')) return ToolOut.json({ ok: false, problems, fix: 'Correct these fields and call compose_visual again.' })
      show?.(block)
      return ToolOut.json({ ok: true, ...(show ? { shown: true } : { block }), problems, note: destination })
    })
}

/** Small, flat contract for simulations. Reuse the full drawing, validation and insertion path. */
export function simulateTool(ctx: Pick<ToolContext, 'validator' | 'bind'>, show?: ShowVisual): AgentTool {
  const visual = composeVisualTool(ctx, show)
  return {
    name: 'simulate', description: simpleGuide, inputSchema: simpleSchema,
    run(args, call) {
      try {
        return visual.run(simpleScene(args), call)
      } catch (error) {
        return ToolOut.error(error instanceof Error ? error.message : 'Check the simulation inputs.')
      }
    }
  }
}
