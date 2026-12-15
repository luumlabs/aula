// Un proyecto es una lista acotada de páginas. No hay rutas, enlaces ni código en el formato.
import { isObj, vNum } from './coding'
import { decodeLab, type LabSpec } from './lab'

export const MAX_STUDY_PAGES = 6
export type StudyCheck = { question: string; options: string[]; answer: number; explanation: string }
export type StudyChapter = {
  title: string
  scenes: Array<{ title: string; caption: string; asset: string }>
  lab?: LabSpec
  check?: StudyCheck
}

const text = (s: unknown, max: number): s is string => typeof s === 'string' && s.length <= max && !!s.trim()
const distinct = (names: string[]) => new Set(names.map(s => s.normalize('NFC').trim().toLowerCase().replace(/\s+/g, ' '))).size === names.length

export function decodeStudyCheck(raw: unknown): StudyCheck | undefined {
  if (!isObj(raw) || !text(raw.question, 260) || !text(raw.explanation, 500)) return
  const { options } = raw
  const answer = vNum(raw.answer)
  if (!Array.isArray(options) || options.length < 2 || options.length > 4 ||
    !Array.from(options).every(x => text(x, 100)) || !distinct(options) ||
    answer == null || !Number.isInteger(answer) || answer < 1 || answer > options.length) return
  return { question: raw.question.trim(), options: options.map(s => s.trim()), answer, explanation: raw.explanation.trim() }
}

// La lectura de una lección antigua o dañada conserva la lámina de la primera página.
export function decodeStudyPages(raw: unknown): StudyChapter[] | undefined {
  if (!Array.isArray(raw) || raw.length < 2 || raw.length > MAX_STUDY_PAGES) return
  const pages: StudyChapter[] = []
  for (const page of raw) {
    if (!isObj(page) || !text(page.title, 200) || !Array.isArray(page.scenes) ||
      page.scenes.length < 2 || page.scenes.length > 6 || page.pages !== undefined) return
    const scenes: StudyChapter['scenes'] = []
    for (const item of page.scenes) {
      if (!isObj(item) || !text(item.title, 100) || !text(item.caption, 1200) || !text(item.asset, 60)) return
      scenes.push({ title: item.title.trim(), caption: item.caption.trim(), asset: item.asset.trim() })
    }
    if (!distinct(scenes.map(s => s.title))) return
    const lab = decodeLab(page.lab)
    const check = decodeStudyCheck(page.check)
    if ((page.lab !== undefined && !lab) || (page.check !== undefined && !check)) return
    pages.push({ title: page.title.trim(), scenes, ...(lab && { lab }), ...(check && { check }) })
  }
  return distinct(pages.map(p => p.title)) ? pages : undefined
}
