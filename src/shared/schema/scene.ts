import { isObj, vNum } from './coding'

export const SETTINGS = ['paper', 'nature', 'ocean', 'city', 'space'] as const
export const EFFECTS = ['grow', 'rise', 'light', 'turn', 'orbit', 'travel', 'fill', 'count', 'fade', 'still'] as const
export type Control = { min: number; max: number; start: number; unit: string; stops: string[] }
export type Response = {
  rule: string
  effect: (typeof EFFECTS)[number]
  unit: string
  states: string[]
  frames: string[]
}
export type SceneSpec = {
  experiment: 'scene'
  setting: (typeof SETTINGS)[number]
  controls: Control[]
  responses: Response[]
  explanation: string
}

function field(x: unknown, limit: number, fallback = '') {
  if (x === undefined) return fallback
  if (typeof x !== 'string' || x.length > limit || /[\n\r]/.test(x)) throw Error('Short plain text expected.')
  return x.trim()
}
function strings(x: unknown, len: number) {
  if (x === undefined) return []
  if (!Array.isArray(x) || x.length > 8 || x.length === 1) throw Error('Use 2–8 stages.')
  return Array.from(x, (v) => {
    const s = field(v, len)
    if (!s) throw Error('Each stage needs a value.')
    return s
  })
}
function option<T extends string>(x: unknown, options: readonly T[], fallback: T): T {
  if (x === undefined) return fallback
  const value = options.find((o) => o === x)
  if (!value) throw Error('Choose one of ' + options.join(', '))
  return value
}

export function sceneSpec(raw: Record<string, unknown>, count?: number): SceneSpec {
  const inputs = raw.controls ?? [{}]
  if (!Array.isArray(inputs) || inputs.length < 1 || inputs.length > 2) throw Error('Use one or two controls for the first labels.')
  const outputs = raw.responses ?? (count ? Array.from({ length: count - inputs.length }, () => ({})) : [])
  if (
    !Array.isArray(outputs) ||
    outputs.length < 1 ||
    outputs.length + inputs.length > 6 ||
    (count !== undefined && count !== outputs.length + inputs.length)
  )
    throw Error('Provide one response per remaining label. Use at most six labels in total.')
  const controls = Array.from(inputs, (item) => {
    if (!isObj(item)) throw Error('A control must be an object.')
    const stops = strings(item.stops, 48)
    const min = vNum(item.min ?? 0),
      max = vNum(item.max ?? (stops.length ? stops.length - 1 : 100))
    if (min == null || max == null || max - min < 1e-6 || Math.max(Math.abs(min), Math.abs(max)) > 1e8)
      throw Error('Choose a finite increasing range.')
    const start = vNum(item.start ?? min + (max - min) * 0.4)
    if (start == null || start < min || start > max) throw Error('Set start within the control range.')
    return { min, max, start, unit: field(item.unit, 16), stops }
  })
  const responses = Array.from(outputs, (item) => {
    if (!isObj(item)) throw Error('A response must be an object.')
    const rule = field(item.rule, 120, 'more')
    if (!rule) throw Error('Use more, less, peak, both, either, switch, or a formula in x and optionally k.')
    return {
      rule,
      effect: option(item.effect, EFFECTS, 'grow'),
      unit: field(item.unit, 16),
      states: strings(item.states, 140),
      frames: strings(item.frames, 40)
    }
  })
  return {
    experiment: 'scene',
    controls,
    responses,
    setting: option(raw.setting, SETTINGS, 'paper'),
    explanation: field(raw.explanation, 400)
  }
}
