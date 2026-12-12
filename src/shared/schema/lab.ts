// Keep saved courses declarative. No code, URLs or drawing commands from the model.
import { sceneSpec, type SceneSpec } from './scene'
import { enumOf, isObj, vNum } from './coding'

export const LABS = ['solar', 'balance', 'dilution', 'wave', 'area', 'growth', 'curve', 'choices'] as const
export type Experiment = (typeof LABS)[number]
export type LabSpec =
  | SceneSpec
  | { experiment: Exclude<Experiment, 'curve'> }
  | {
      experiment: 'curve'
      formula: string
      xMin: number
      xMax: number
      xUnit: string
      yUnit: string
      kMin?: number
      kMax?: number
      kUnit?: string
    }

export function decodeLab(raw: unknown): LabSpec | undefined {
  if (!isObj(raw)) return
  if (raw.experiment === 'scene') {
    try { return sceneSpec(raw) } catch { return }
  }
  const experiment = enumOf(raw, 'experiment', LABS)
  if (!experiment) return
  if (experiment !== 'curve') return { experiment }
  const { formula, xUnit = '', yUnit = '' } = raw
  const xMin = vNum(raw.xMin),
    xMax = vNum(raw.xMax)
  if (
    typeof formula !== 'string' ||
    !formula.trim() ||
    formula.length > 160 ||
    xMin == null ||
    xMax == null ||
    xMin >= xMax ||
    typeof xUnit !== 'string' ||
    typeof yUnit !== 'string' ||
    xUnit.length > 16 ||
    yUnit.length > 16
  )
    return
  const kMin = vNum(raw.kMin),
    kMax = vNum(raw.kMax),
    kUnit = raw.kUnit ?? ''
  if (raw.kMin !== undefined || raw.kMax !== undefined || raw.kUnit !== undefined) {
    if (kMin == null || kMax == null || kMin >= kMax || typeof kUnit !== 'string' || kUnit.length > 16) return
    return { experiment, formula, xMin, xMax, xUnit, yUnit, kMin, kMax, kUnit }
  }
  return { experiment, formula, xMin, xMax, xUnit, yUnit }
}
