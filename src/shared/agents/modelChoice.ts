import type { FitEstimate, ModelCard } from './index'

export type LocalPriority = 'balanced' | 'light' | 'precision'
export interface ModelChoice {
  card: ModelCard
  fit: FitEstimate
  installed?: boolean
  downloadProblem?: string
}

export function available(choice: ModelChoice): boolean {
  return !choice.downloadProblem && choice.fit.level !== 'tooBig' && (!!choice.installed || choice.fit.diskOK)
}

// Primero se decide dónde se puede ejecutar. Un modelo disponible solo en CPU nunca desplaza a uno acelerado.
function tier(choice: ModelChoice): number {
  if (!available(choice)) return 3
  if (choice.fit.device === 'cpu') return 2
  return choice.fit.level === 'tight' ? 1 : 0
}

function score({ card, fit }: ModelChoice): number {
  // Las variantes muy comprimidas son útiles si no cabe la base. Evitar elegirlas por ahorrar solo unos MB.
  const compact = card.gguf?.quantization === 'Q3_K_M' ? 5 : 0
  return (card.rank ?? 50) + (fit.level === 'works' ? 3 : 0) + compact
}

function precision(choice: ModelChoice): number {
  return Number(/Q(\d)/.exec(choice.card.gguf?.quantization ?? '')?.[1] ?? 0)
}

/** Cada grupo empieza por su mejor variante. Comparamos bits solo entre cuantizaciones del mismo modelo. */
export function modelGroups<T extends ModelChoice>(entries: T[], priority: LocalPriority = 'balanced'): T[][] {
  const families = new Map<string, T[]>()
  for (const entry of entries) {
    const id = entry.card.family ?? entry.card.id
    const family = families.get(id) ?? []
    family.push(entry)
    families.set(id, family)
  }
  const compare = (a: T, b: T, withinFamily: boolean): number => {
    const difference = tier(a) - tier(b)
    if (difference) return difference
    if (tier(a) === 3) return a.fit.memoryBytes - b.fit.memoryBytes
    const installed = Number(!!b.installed) - Number(!!a.installed)
    if (priority === 'balanced' && installed) return installed
    if (priority === 'precision' && withinFamily) return precision(b) - precision(a) || installed
    if (priority === 'light' || a.fit.device === 'cpu') return a.fit.memoryBytes - b.fit.memoryBytes
    return score(a) - score(b) || b.card.parametersB - a.card.parametersB
  }
  return [...families.values()].map((group) => group.sort((a, b) => compare(a, b, true)))
    .sort(([a], [b]) => compare(a, b, false))
}
