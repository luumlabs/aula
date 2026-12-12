// Un solo paso del plan que cabe en la agenda de hoy. Reservar abre un borrador editable.
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { HomeSummary } from '@shared/ipc/home'
import { AulaMark, Button, Icon, Menu } from '@renderer/design'
import { fmtTime } from '@renderer/lib/format'
import { useEventSheet } from '../calendar/sheet'
import { startPlanItem } from './actions'

export function StudySuggestion({ data }: { data: HomeSummary }) {
  const { t } = useTranslation('inbox')
  const [index, setIndex] = useState(0)
  const [hidden, setHidden] = useState(false)
  const choices = data.studyWindows ?? []
  const slot = choices[index] ?? choices[0]
  const item = data.plan.find(p => p.id === slot?.itemId)
  if (hidden || !slot || !item || Date.parse(slot.start) < Date.now() - 60_000) return null
  const begin = new Date(slot.start)
  const end = new Date(slot.end)
  const startNow = begin.getTime() - Date.now() < 60_000
  const draft = () => useEventSheet.getState().open({
    mode: 'new', start: begin, study: { kind: 'study', title: item.title, packID: item.courseId, end }
  })
  return (
    <section data-study-window aria-label={t('window.label')} className="mb-5 flex items-start gap-3 border-b border-rule pb-4">
      <span className="shrink-0 pt-1"><AulaMark size={36} state="idle" /></span>
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline flex-wrap gap-x-2">
          <span className="t-title2 tabular text-text">{fmtTime(begin)} – {fmtTime(end)}</span>
          <span className="t-marginal text-text2">{t('window.duration', { minutes: item.minutes })}</span>
        </div>
        <p className="t-callout mt-1 text-text break-words"><strong>{item.courseTitle}</strong> · {item.title}</p>
        <p className="t-ui text-text2 mt-0.5 break-words">{slot.before ? t('window.before', { title: slot.before }) : t(`window.${slot.reason}`)}</p>
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {startNow && <Button variant="secondary" size="sm" icon={<Icon name="play" size={13} />} onClick={() => startPlanItem(item)}>{t('window.start')}</Button>}
          <Button variant={startNow ? 'ghost' : 'secondary'} size="sm" icon={<Icon name="calendar" size={14} />} onClick={draft}>{t('window.reserve')}</Button>
          <Menu align="end" items={[
            ...(choices.length > 1 ? [{ label: t('window.other'), onSelect: () => setIndex((index + 1) % choices.length) }] : []),
            { label: t('window.hide'), onSelect: () => setHidden(true) }
          ]} trigger={open => <Button variant="ghost" size="sm" aria-label={t('window.more')} onClick={open}><Icon name="more" size={16} /></Button>} />
        </div>
      </div>
    </section>
  )
}
