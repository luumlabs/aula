// Aula controla los dibujos y las interacciones. Un modelo solo aporta texto y nombres de objetos.
import type { StudyPageSpec } from '@shared/figures'
import { FigureValidationError } from '@shared/figures'
import { isObjectName, objectShape } from './objects'
import { DEFAULT_SHAPE_CONTEXT } from './shapes'

const palette: Record<string, string> = {
  paper: '#fffaf0', ink: '#3e332d', text: '#3e332d', gray: '#978f82', grey: '#978f82', green: '#689274',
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
  return { title, language, scenes }
}
