import { useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { mountActivity } from '@engine/drawing/activity.mjs'
import '@engine/drawing/activity.css'
import { studyDocument } from '@engine/drawing/studyPage'
import type { StudyDocument, StudyPageSpec } from '@shared/figures'
import type { Film } from '@engine/drawing/film'
import { api } from '@renderer/lib/api'
import { Button, toast, useTheme } from '@renderer/design'

export function StudyPage({ film, title, onInteract }: { film: Film; title: string; onInteract: () => void }) {
  const { i18n } = useTranslation('visual')
  const page = useMemo<StudyPageSpec>(() => ({
    lab: film.lab, title: title.trim().slice(0, 200) || 'Aula', language: i18n.language,
    scenes: film.shots.map(shot => ({ asset: shot.asset, title: shot.title.slice(0, 100).trim(), caption: shot.caption.slice(0, 1200).trim() }))
  }), [film, title, i18n.language])
  const spec = useMemo(() => film.pages
    ? { pages: film.pages, title: page.title, language: page.language }
    : page, [film.pages, page])
  return <PageSurface spec={spec} fallback={page} onInteract={onInteract} />
}

type Props = { spec: StudyDocument; fallback?: StudyPageSpec; onInteract?: () => void }

export function PageSurface({ spec, fallback, onInteract }: Props) {
  const { t } = useTranslation('visual')
  const { dark, reducedMotion } = useTheme()
  const [saving, setSaving] = useState<'html' | 'zip' | null>(null)
  const root = useRef<HTMLDivElement>(null)
  // Una fórmula obsoleta no impide leer la lámina original. Nunca se exporta
  // silenciosamente un proyecto parcial como si estuviera completo.
  // El lector del chat reconstruye el bloque con cada palabra. Solo el contenido
  // de la actividad debe reiniciar sus controles, pestañas y progreso.
  const content = JSON.stringify(spec)
  const prepared = useMemo(() => {
    try { return { page: studyDocument(spec), source: spec } }
    catch {
      const first = 'pages' in spec ? fallback : spec
      if (!first) return
      const source = { ...first, lab: undefined }
      try { return { page: studyDocument(source), source: 'pages' in spec ? undefined : source } }
      catch { return }
    }
  }, [content])
  useEffect(() => {
    if (!prepared) return
    const target = root.current!
    mountActivity(target, prepared.page)
    return () => target.replaceChildren()
  }, [prepared])
  const source = prepared?.source
  const project = source && 'pages' in source
  const save = async (format: 'html' | 'zip') => {
    if (!source) return
    setSaving(format)
    try {
      const result = await api.invoke('figures.save', { format, page: source, suggestedName: source.title })
      if (result) toast.success(t(project ? 'activity.projectSaved' : 'activity.saved'), format === 'zip' ? t('activity.unpack') : undefined)
    } catch { toast.error(t('figureExport.failed')) }
    finally { setSaving(null) }
  }
  return <div data-study-page>
    {!source && <p role="alert" className="t-ui text-text2">{t('activity.invalid')}</p>}
    {prepared && <div ref={root} className="aula-page" data-dark={dark} data-reduced={reducedMotion} onClick={onInteract} />}
    {source && !api.remote && <div className="mt-2 flex flex-wrap items-center justify-end gap-2">
      {project && <span className="t-ui text-text2 grow">{t('activity.formats')}</span>}
      <Button size="sm" variant="secondary" disabled={!!saving} loading={saving === 'html'} onClick={() => void save('html')}>{t(project ? 'activity.single' : 'activity.save')}</Button>
      <Button size="sm" variant="secondary" disabled={!!saving} loading={saving === 'zip'} title={t('activity.zipHint')} onClick={() => void save('zip')}>{t('activity.zip')}</Button>
    </div>}
  </div>
}
