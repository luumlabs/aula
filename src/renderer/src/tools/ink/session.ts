import type { InkExplanation, InkTask } from '@shared/ai/ink'
import type { Stroke } from './math'

export type Mode = 'write' | 'sketch' | 'free'
export type Page = {
  ink: Stroke[]
  text?: string
  mode?: Mode
  via?: 'vision' | 'keyboard'
  work?: InkExplanation
  task?: InkTask
}
export type Notebook = { page: Page; past: Page[]; future: Page[]; unit: number }

// Borradores de sesión independientes por actividad. No se guardan imágenes en disco.
const notebooks = new Map<string, Notebook>()
export function openNotebook(scope: string): Notebook {
  return notebooks.get(scope) ?? { page: { ink: [] }, past: [], future: [], unit: 50 }
}
export function saveNotebook(scope: string, next: Notebook) {
  notebooks.delete(scope)
  notebooks.set(scope, next)
  if (notebooks.size > 12) notebooks.delete(notebooks.keys().next().value!)
}
export function moveNotebook(scope: string, to?: string) {
  const book = notebooks.get(scope)
  notebooks.delete(scope)
  if (book && to) saveNotebook(to, book)
}
