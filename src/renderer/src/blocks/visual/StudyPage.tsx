import { useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { mountActivity } from '@engine/drawing/activity.mjs'
import '@engine/drawing/activity.css'
import { studyPage } from '@engine/drawing/studyPage'
import type { StudyPageSpec } from '@shared/figures'
import type { Film } from '@engine/drawing/film'
import { api } from '@renderer/lib/api'
import { Button, toast } from '@renderer/design'

export function StudyPage({ film, title, onInteract }: { film: Film; title: string; onInteract: () => void }) {
  const { i18n } = useTranslation('visual')
  const spec = useMemo(() => ({
    lab: film.lab, title: title.trim().slice(0, 200) || 'Aula', language: i18n.language,
    scenes: film.shots.map(shot => ({ asset: shot.asset, title: shot.title.slice(0, 100), caption: shot.caption.slice(0, 1200) }))
  }), [film, title, i18n.language])
  return <PageSurface spec={spec} onInteract={onInteract} />
}

export function PageSurface({ spec, onInteract }: { spec: StudyPageSpec; onInteract?: () => void }) {
  const { t } = useTranslation('visual')
  const [saving, setSaving] = useState<'html' | 'zip' | null>(null)
  const root = useRef<HTMLDivElement>(null)
  // Con una fórmula obsoleta se conservan la lectura y la práctica también al exportar.
  const { page, source } = useMemo(() => {
    try { return { page: studyPage(spec), source: spec } }
    catch {
      const source = { ...spec, lab: undefined }
      return { page: studyPage(source), source }
    }
  }, [spec])
  useEffect(() => {
    const target = root.current!
    mountActivity(target, page)
    return () => target.replaceChildren()
  }, [page])
  const save = async (format: 'html' | 'zip') => {
    setSaving(format)
    try {
      const result = await api.invoke('figures.save', { format, page: source, suggestedName: source.title })
      if (result) toast.success(t('activity.saved'), format === 'zip' ? t('activity.unpack') : undefined)
    } catch { toast.error(t('figureExport.failed')) }
    finally { setSaving(null) }
  }
  return <div data-study-page>
    <div ref={root} className="aula-page" onClick={onInteract} />
    {!api.remote && <div className="mt-2 flex flex-wrap justify-end gap-2">
      <Button size="sm" variant="secondary" disabled={!!saving} loading={saving === 'html'} onClick={() => void save('html')}>{t('activity.save')}</Button>
      <Button size="sm" variant="secondary" disabled={!!saving} loading={saving === 'zip'} title={t('activity.zipHint')} onClick={() => void save('zip')}>{t('activity.zip')}</Button>
    </div>}
  </div>
}
