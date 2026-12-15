// Compile a bounded graph. Models may describe relationships, never programs.
// The player receives an indexed table, with no parser or dynamic code.
import { MathParser, evaluateDouble, freeVariables, nodeCount, functionNames } from '@engine/math'
import type { SceneSpec } from '@shared/schema/scene'
import { isObjectName } from './objects'

const functions = new Set([
  'sqrt',
  'cbrt',
  'abs',
  'sin',
  'cos',
  'tan',
  'asin',
  'acos',
  'atan',
  'exp',
  'ln',
  'log',
  'log10',
  'log2',
  'min',
  'max',
  'pow'
])
const lerp = (a: number, b: number, t: number) => a + (b - a) * t
export const RULES = ['more', 'less', 'peak', 'switch', 'both', 'either'] as const

export function compileScene(spec: SceneSpec, count: number) {
  if (count !== spec.controls.length + spec.responses.length) throw Error('The scene and labels must have the same number of objects.')
  const controls = spec.controls.map((c, i) => {
    const n = c.stops.length ? c.stops.length - 1 : i === 0 ? 100 : 40
    return {
      ...c,
      initial: Math.round(((c.start - c.min) * n) / (c.max - c.min)),
      samples: Array.from({ length: n + 1 }, (_, i) => (i === n ? c.max : lerp(c.min, c.max, i / n)))
    }
  })
  const responses = spec.responses.map((r, i) => {
    if (!r.frames.every(isObjectName)) throw Error('Use only built-in assets in frames.')
    const relative = RULES.some((s) => s === r.rule)
    if (relative && r.unit) throw Error('Relative responses have no physical units. Use an explicit formula to report measurements.')
    if ((r.rule === 'both' || r.rule === 'either') && controls.length !== 2) throw Error('Use two controls for both or either.')
    const tree = relative ? undefined : MathParser.parse(r.rule)
    if (tree) {
      const allowed = ['x', ...(controls.length === 2 ? ['k'] : []), ...'abcd'.slice(0, i)]
      const vars = freeVariables(tree)
      if (
        !vars.size ||
        [...vars].some((v) => !allowed.includes(v)) ||
        nodeCount(tree) > 48 ||
        [...functionNames(tree)].some((f) => !functions.has(f))
      ) {
        throw Error(
          'Response ' + (i + 1) + ' can reference only ' + allowed.join(', ') + ' and simple math. Check the variable names and order.'
        )
      }
    }
    return { ...r, relative, tree, lo: Infinity, hi: -Infinity, table: [] as number[] }
  })
  const xs = controls[0].samples,
    ks = controls[1]?.samples ?? [0]
  for (const [j, k] of ks.entries())
    for (const [i, x] of xs.entries()) {
      const u = i / (xs.length - 1),
        v = j / Math.max(1, ks.length - 1)
      const env: Record<string, number> = { x, k }
      for (const [index, r] of responses.entries()) {
        const value = r.tree
          ? evaluateDouble(r.tree, env)
          : r.rule === 'less'
            ? 1 - u
            : r.rule === 'peak'
              ? 4 * u * (1 - u)
              : r.rule === 'both'
                ? u * v
                : r.rule === 'either'
                  ? Math.max(u, v)
                  : r.rule === 'switch'
                    ? Number(u >= 0.5)
                    : u
        if (!Number.isFinite(value) || Math.abs(value) > 1e10)
          throw Error('Response ' + (index + 1) + ' is undefined or too large at x=' + x + ' and k=' + k + '. Change the range or rule.')
        r.lo = Math.min(value, r.lo)
        r.hi = Math.max(value, r.hi)
        r.table.push(value)
        env['abcd'[index]] = value
      }
    }
  if (responses.every((r) => r.hi === r.lo)) throw Error('At least one object must change. Check the rules and ranges.')
  if (ks.length > 1 && !responses.some((r) => r.table.some((y, i) => y !== r.table[i % xs.length])))
    throw Error('The second control has no effect. Use k, both or either.')
  if (!responses.some((r) => r.table.some((y, i) => y !== r.table[i - (i % xs.length)])))
    throw Error('Use the first control x in at least one response.')
  return {
    id: 'scene',
    setting: spec.setting,
    explanation: spec.explanation,
    controls,
    responses: responses.map(({ table, lo, hi, states, frames, effect, unit, relative, rule }) => ({
      table,
      lo,
      hi,
      states,
      frames,
      effect,
      unit,
      relative,
      rule
    }))
  }
}

// The small-model shortcut accepts labels alone. Do not send them out for an
// asset search. For unfamiliar concepts, a neutral numbered token is clearer
// than a random picture.
const concepts: Record<string, string> = {
  sol: 'sun',
  sunlight: 'sun',
  luz: 'sun',
  light: 'sun',
  solar: 'sun',
  太阳: 'sun',
  光: 'sun',
  bombilla: 'bulb',
  lamp: 'bulb',
  电灯: 'bulb',
  agua: 'drop',
  water: 'drop',
  水: 'drop',
  lluvia: 'rain',
  雨: 'rain',
  viento: 'wind',
  风: 'wind',
  planta: 'sprout',
  plant: 'sprout',
  植物: 'sprout',
  arbol: 'tree',
  树: 'tree',
  hoja: 'leaf',
  semilla: 'seed',
  flor: 'flower',
  fruta: 'apple',
  fruto: 'apple',
  cosecha: 'apple',
  fruit: 'apple',
  duracion: 'clock',
  duration: 'clock',
  cuando: 'clock',
  etapa: 'clock',
  stage: 'clock',
  fase: 'clock',
  phase: 'clock',
  video: 'book',
  fotogramas: 'book',
  frames: 'book',
  palabra: 'message',
  word: 'message',
  tiempo: 'clock',
  time: 'clock',
  tempo: 'note',
  musica: 'note',
  music: 'note',
  时间: 'clock',
  ondas: 'wave',
  sonido: 'speaker',
  sound: 'speaker',
  libro: 'book',
  texto: 'book',
  lectura: 'book',
  read: 'book',
  books: 'book',
  书: 'book',
  verbo: 'pen',
  verb: 'pen',
  frase: 'message',
  sentence: 'message',
  dinero: 'coin',
  precio: 'coin',
  cost: 'coin',
  price: 'coin',
  money: 'coin',
  population: 'people',
  poblacion: 'people',
  personas: 'people',
  人口: 'people',
  fabrica: 'factory',
  maquina: 'gear',
  motor: 'gear',
  turbina: 'turbine',
  energy: 'battery',
  energia: 'battery',
  power: 'battery',
  ciudad: 'city',
  reloj: 'clock',
  coche: 'car',
  auto: 'car',
  vehiculo: 'car',
  velocidad: 'car',
  speed: 'car',
  distancia: 'compass',
  distance: 'compass',
  tren: 'train',
  barco: 'boat',
  puente: 'bridge',
  tierra: 'globe',
  earth: 'globe',
  luna: 'moon',
  estrella: 'star',
  atomo: 'atom',
  molecula: 'molecule',
  altura: 'mountain',
  aire: 'wind',
  temperatura: 'thermometer',
  temperature: 'thermometer',
  rio: 'river',
  oceano: 'wave',
  sea: 'wave',
  evaporacion: 'drop', evaporation: 'drop', 蒸发: 'drop',
  transpiracion: 'leaf', transpiration: 'leaf', 蒸腾: 'leaf',
  nubes: 'cloud', nube: 'cloud', condensacion: 'cloud', condensation: 'cloud', 凝结: 'cloud',
  precipitacion: 'rain', precipitation: 'rain', 降水: 'rain',
  infiltracion: 'ground', infiltration: 'ground', 下渗: 'ground',
  escorrentia: 'river', runoff: 'river', 地表径流: 'river',
  fotosintesis: 'sprout', photosynthesis: 'sprout', 光合作用: 'sprout',
  clorofila: 'leaf', chlorophyll: 'leaf', 叶绿素: 'leaf',
  glucosa: 'molecule', glucose: 'molecule', 葡萄糖: 'molecule',
  oxigeno: 'molecule', oxygen: 'molecule', 氧气: 'molecule',
  planeta: 'planet', planetas: 'planet', planets: 'planet', 行星: 'planet',
  orbit: 'planet', orbita: 'planet', 轨道: 'planet',
  satelite: 'moon', satellite: 'moon', 卫星: 'moon', 月球: 'moon', 地球: 'globe',
  pila: 'battery', voltaje: 'battery', voltage: 'battery', 电池: 'battery',
  intensidad: 'wave', frecuencia: 'wave', frequency: 'wave', 频率: 'wave',
  amplitud: 'wave', amplitude: 'wave', 振幅: 'wave', pitch: 'note', tono: 'note', 音调: 'note',
  escritura: 'pen', writing: 'pen', poetry: 'scroll', poesia: 'scroll', 诗歌: 'scroll',
  demanda: 'basket', demand: 'basket', 需求: 'basket', oferta: 'factory', supply: 'factory', 供给: 'factory'
}
export function chooseObject(label: string, i: number) {
  for (const key of label
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .split(/[^\p{L}]+/u)) {
    if (isObjectName(key)) return key
    if (Object.hasOwn(concepts, key)) return concepts[key]
  }
  return 'token' + (i + 1)
}
