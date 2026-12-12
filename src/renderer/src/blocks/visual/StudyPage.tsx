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
  const [saving, setSaving] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const target = root.current!
    // A malformed or obsolete formula in a saved lesson must not hide its reading and quiz.
    let page
    try { page = studyPage(spec) }
    catch { page = studyPage({ ...spec, lab: undefined }) }
    mountActivity(target, page)
    return () => target.replaceChildren()
  }, [spec])
  const save = async () => {
    setSaving(true)
    try {
      const result = await api.invoke('figures.save', { format: 'html', page: spec, suggestedName: spec.title })
      if (result) toast.success(t('activity.saved'))
    } catch { toast.error(t('figureExport.failed')) }
    finally { setSaving(false) }
  }
  return <div data-study-page>
    <div ref={root} className="aula-page" onClick={onInteract} />
    {!api.remote && <div className="mt-2 flex justify-end">
      <Button size="sm" variant="secondary" loading={saving} onClick={() => void save()}>{t('activity.save')}</Button>
    </div>}
  </div>
}
