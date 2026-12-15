// Aula controla los dibujos y las interacciones. Un modelo solo aporta texto y nombres de objetos.
import { compileScene } from './scene'
import { decodeLab } from '@shared/schema/lab'
import { labCurve } from './labCurve'
import { labCatalog } from './labCatalog'
import { decodeStudyCheck, decodeStudyPages } from '@shared/schema/study'
import type { StudyDocument, StudyPageSpec } from '@shared/figures'
import { FigureValidationError } from '@shared/figures'
import { isObjectName, objectShape } from './objects'
import { DEFAULT_SHAPE_CONTEXT } from './shapes'

const palette: Record<string, string> = {
  terracotta: '#c26043', paper: '#fffaf0', ink: '#3e332d', text: '#3e332d', gray: '#978f82', grey: '#978f82', green: '#689274',
  teal: '#41847d', red: '#c66147', accent: '#bd593b', blue: '#6b97ba', sky: '#88b6d7', brown: '#94613e',
  violet: '#9b82b7', purple: '#9275ac', amber: '#edaa36', yellow: '#f8c55f', orange: '#e08442', white: '#fffdfa'
}
const paint = (v: string | undefined, backup: string) => v && /^#[\da-f]{3,8}$/i.test(v) ? v : palette[v ?? ''] ?? backup

function picture(asset: string): string {
  const shape = objectShape({ kind: 'object', object: asset, x: 0, y: 0, w: 100 }, DEFAULT_SHAPE_CONTEXT)
  const paths = shape.paths.map(p => {
    const fill = p.fill ? paint(p.fill.color, '#de9a71') : 'none'
    const line = p.fillOnly ? 'none' : paint(p.stroke, '#40332d')
    return '<path d="' + p.d + '" stroke="' + line + '" stroke-width="' + (p.width * 1.18) +
      '" fill="' + fill + '" fill-opacity="' + Math.min(1, (p.fill?.opacity ?? 0.55) * 1.65) + '"/>'
  }).join('')
  const labels = shape.labels.map(l => '<text x="' + l.x + '" y="' + l.y + '" text-anchor="middle" font-size="' + l.size + '">' +
    l.text.replaceAll('&', '&amp;').replaceAll('<', '&lt;') + '</text>').join('')
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-62 -62 124 124" stroke-linecap="round" stroke-linejoin="round">' + paths + labels + '</svg>'
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)
}

function label(s: unknown, max: number) {
  if (typeof s !== 'string' || !s.trim() || s.length > max) throw new FigureValidationError()
  return s.trim()
}

export function studyPage(input: StudyPageSpec) {
  if (!input || !Array.isArray(input.scenes) || input.scenes.length < 2 || input.scenes.length > 6) throw new FigureValidationError()
  const title = label(input.title, 200)
  const language = input.language === 'es' ? 'es' : input.language === 'zh-CN' ? 'zh-CN' : 'en'
  const scenes = Array.from(input.scenes, scene => {
    if (!scene || typeof scene.asset !== 'string' || scene.asset.length > 60 || !isObjectName(scene.asset)) throw new FigureValidationError()
    return { title: label(scene.title, 100), caption: label(scene.caption, 1200), picture: picture(scene.asset.trim().toLowerCase()) }
  })
  const check = decodeStudyCheck(input.check)
  if (input.check !== undefined && !check) throw new FigureValidationError()
  return { title, language, scenes, lab: studyLab(input, language), ...(check && { check }) }
}

// Reconstruimos los datos también en el proceso principal. No se aceptan enlaces del renderer.
export function studyDocument(input: StudyDocument) {
  if (!input || typeof input !== 'object') throw new FigureValidationError()
  if (!('pages' in input)) return studyPage(input)
  const title = label(input.title, 200)
  const chapters = decodeStudyPages(input.pages)
  if (!chapters || 'scenes' in input) throw new FigureValidationError()
  const pages = chapters.map(page => studyPage({ ...page, language: input.language }))
  return { title, language: pages[0].language, pages }
}

function studyLab(input: StudyPageSpec, language: string) {
  const assets = input.scenes.map(s => s.asset.trim().toLowerCase())
  const lab = input.lab === undefined && ['sun', 'panel', 'bulb'].every(a => assets.includes(a))
    ? { experiment: 'solar' as const } : decodeLab(input.lab)
  if (!lab) {
    if (input.lab !== undefined) throw new FigureValidationError()
    return
  }
  const t = (es: string, en: string, zh: string) => language === 'es' ? es : language === 'zh-CN' ? zh : en
  if (lab.experiment === 'scene') {
    try {
      const compiled = compileScene(lab, assets.length)
      return { ...compiled, id: 'scene' as const, responses: compiled.responses.map(r=>({...r,frames:r.frames.map(name=>picture(name.trim().toLowerCase()))})) }
    } catch { throw new FigureValidationError() }
  }
  const catalog = labCatalog(lab.experiment, t)
  const { hint, note } = catalog
  if (lab.experiment === 'choices') return { id: lab.experiment, hint, note }
  if (lab.experiment === 'curve') {
    const trial = labCurve(lab)
    if (!trial) throw new FigureValidationError()
    const knobs = [{ name: input.scenes[0].title, unit: lab.xUnit, min: 0, max: trial.domain.length - 1, step: 1, initial: Math.floor((trial.domain.length - 1) / 3) }]
    if (trial.parameters) knobs.push({name: input.scenes[2]?.title ?? 'k', unit: lab.kUnit ?? '', min: 0, max: trial.parameters.length - 1, step: 1, initial: 10})
    return {
      id: lab.experiment, hint, goal: catalog.goal, ...trial, knobs,
      note: trial.parameters ? t('Se calculan 81 posiciones para cada uno de los 21 valores de k. Guarda una medida y cambia k para comparar las curvas.', '81 positions for each of 21 values of k. Pin a reading and change k to compare curves.', '每个参数 k 对应 81 个位置，共 21 个参数值。保留读数后改变 k 来比较曲线。') : note,
      output: input.scenes[1].title, unit: lab.yUnit
    }
  }
  return { id: lab.experiment, hint, note, knobs: catalog.knobs, output: catalog.output, unit: catalog.unit, goal: catalog.goal }
}
