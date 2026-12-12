// A small model only has to fill a pair of columns or give one expression.
// No inference of missing facts. The usual scene compiler validates every point.
import type { JSONObject } from '@engine/base/json'

export const simpleGuide = 'Create an interactive simulation. Copy ONE format. For phases, words or choices use {"title":"Tense","input":"When","output":"Verb","stages":["Yesterday","Today","Tomorrow"],"results":["I walked","I walk","I will walk"]}. For TWO sliders use {"title":"Area","input":"Width (m)","min":1,"max":10,"second":"Height (m)","kMin":1,"kMax":5,"output":"Area (m²)","formula":"x*k"}. For one slider use {"title":"Ride","input":"Time (s)","output":"Distance (m)","min":1,"max":10,"formula":"5*x"}. Use short labels. No = in formulas. Respond in the student’s language.'
const text = { type: 'string' }, number = { type: 'number' }, list = { type: 'array', items: text }
export const simpleSchema: JSONObject = {
  type: 'object', additionalProperties: false, required: ['title', 'input', 'output'],
  properties: { title: text, input: text, output: text, stages: list, results: list, min: number, max: number, second: text, kMin: number, kMax: number, formula: text }
}

function shortName(raw: unknown, steps: string[] = []) {
  if (typeof raw !== 'string' || !raw.trim()) throw Error('Give input and output names.')
  let name = raw.trim()
  // Some models repeat the full list of stages in parentheses after the axis name.
  const suffix = /\s*\(([^()]+)\)$/.exec(name)
  if (suffix && steps.length && steps.every(step => suffix[1].includes(step))) name = name.slice(0, suffix.index).trim()
  if (!name || name.length > 28) throw Error('Use at most 28 characters for each name. Put stage names in stages only.')
  return name
}

// Bind names like "tempo" or "v*t" only when there is one unambiguous match.
// All expressions still go through the bounded math parser and the finite grid check.
function expression(raw: string, labels: string[]) {
  if (raw.length > 180) throw Error('Give a short formula using x and optionally k.')
  const normalized = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[_\s]+/g, ' ').trim()
  const names = labels.map(s => normalized(s.replace(/\s*\([^()]+\)$/, '')))
  const output = names.pop()
  const sides = raw.split('=')
  if (sides.length === 2 && ['y', output, output?.[0], ...(output?.split(' ') ?? [])].includes(normalized(sides[0]))) raw = sides[1]
  return raw.trim().replace(/[\p{L}_][\p{L}\d_]*/gu, (word, offset) => {
    const key = normalized(word)
    if (['x', 'k', 'pi', 'e'].includes(key) || /^\s*\(/.test(raw.trim().slice(offset + word.length))) return word
    const indices = names.map((name, i) => name === key || name[0] === key || name.split(' ').includes(key) ? i : -1).filter(i => i >= 0)
    return indices.length === 1 ? ['x', 'k'][indices[0]] : word
  })
}

export function simpleScene(a: JSONObject): JSONObject {
  const output = shortName(a.output)
  const two = a.second !== undefined && a.second !== ''
  if ((Array.isArray(a.stages) && a.stages.length) || (Array.isArray(a.results) && a.results.length)) {
    if (!Array.isArray(a.stages) || !Array.isArray(a.results) || a.stages.length !== a.results.length ||
        a.stages.length < 2 || a.stages.length > 8 || !a.stages.every(s => typeof s === 'string') || two) {
      throw Error('Give one input, 2–8 stage names and exactly one result per stage.')
    }
    const stages = a.stages.map(s => String(s).trim())
    if (new Set(stages).size !== stages.length || new Set(a.results.map(v => String(v).trim())).size < 2) {
      throw Error('Use distinct stage names and show at least two different outcomes.')
    }
    return {
      kind: 'scene', title: a.title, labels: [shortName(a.input, stages), output],
      controls: [{ stops: stages, start: 0 }], responses: [{ rule: 'more', states: a.results, effect: 'still' }]
    }
  }
  if (typeof a.formula !== 'string' || typeof a.min !== 'number' || typeof a.max !== 'number' ||
      (two && (typeof a.kMin !== 'number' || typeof a.kMax !== 'number')) ||
      (!two && (a.kMin !== undefined || a.kMax !== undefined))) {
    throw Error('For numbers use min, max, formula in x. For two inputs add second, kMin, kMax and use x and k. Or use stages and results.')
  }
  const labels = [shortName(a.input), ...(two ? [shortName(a.second)] : []), output]
  let formula = expression(a.formula, labels)
  if (two && a.kMin === a.kMax && typeof a.kMin === 'number' && Number.isFinite(a.kMin)) {
    // A fixed scale such as 24 frames/s is a constant, not an adjustable input.
    formula = formula.replace(/\bk\b/g, '(' + a.kMin + ')')
    return { kind: 'scene', title: a.title, labels: [labels[0], output], formula, xMin: a.min, xMax: a.max }
  }
  return { kind: 'scene', title: a.title, labels, formula, xMin: a.min, xMax: a.max, ...(two ? { kMin: a.kMin!, kMax: a.kMax! } : {}) }
}
