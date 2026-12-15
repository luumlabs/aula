// Repaso del perfil, solo al principio de la bandeja sin filtros. El botón de cierre no modifica mensajes ni avisos.
import { useId, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button, Card, Icon, cx } from '@renderer/design'
import type { InboxEntry } from '@shared/automations'
import type { InboxReview } from '@shared/automations/review'
import { inboxOps, openAutomation } from './actions'
import { KIND_ICONS, outcomeTone, whenText } from './format'

export function ReviewCard({ review, reviewedAt, onOpen }: { review: InboxReview; reviewedAt?: string; onOpen: (entry: InboxEntry) => void }) {
  const { t } = useTranslation('inbox')
  const [details, setDetails] = useState(false)
  const title = useId()
  const list = useId()
  const reason = useId()
  const { first, pending, checks, blocked, quiet } = review
  // La tarjeta del recordatorio lleva el nombre de la cita. El titular original («en dos horas») puede estar desfasado.
  const headline = first?.kind === 'reminder' && first.eventAt ? first.message?.cards[0]?.title || first.title : first?.title
  const summary = [
    pending ? t('review.pending', { count: pending }) : '',
    blocked ? t('review.blocked', { count: blocked }) : '',
    quiet ? t('review.quiet', { count: quiet }) : ''
  ].filter(Boolean).join(' · ')
  return (
    <section aria-labelledby={title}>
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5">
          <h2 id={title} className="t-title2 text-text">{reviewedAt ? t('review.since', { when: whenText(t, reviewedAt) }) : t('review.title')}</h2>
          <Button variant="ghost" size="sm" icon={<Icon name="check" size={14} />} onClick={() => inboxOps.review(review.through)}
            title={t('review.closeHint')} aria-description={t('review.closeHint')}>{t('review.close')}</Button>
        </div>
        {!!summary && <p className="mt-1 t-ui text-text2">{summary}</p>}
        {first && (
          <button type="button" onClick={() => onOpen(first)} aria-label={t('review.open', { title: headline })} aria-describedby={reason}
            className="mt-2 -mx-2 flex w-[calc(100%+1rem)] gap-3 items-center rounded-[12px] px-2 py-2.5 hover:bg-fill1 text-left">
            <Icon name={KIND_ICONS[first.kind]} size={18} className="shrink-0 text-text2" />
            <span className="flex-1 min-w-0">
              <span id={reason} className="block break-words t-caption text-text2">
                {[first.priority === 2 ? t('review.priority') : t(`kinds.${first.kind}`), first.course,
                  first.eventAt ? t('review.date', { when: whenText(t, first.eventAt) }) : t('review.received', { when: whenText(t, first.date) })].filter(Boolean).join(' · ')}
              </span>
              <span className="t-callout text-text font-semibold line-clamp-2 break-words">{headline}</span>
            </span>
            <Icon name="chevron-right" size={15} className="shrink-0 text-text3" />
          </button>
        )}
        {checks.length > 0 && (
          <>
            <button type="button" className={cx('flex items-center gap-2 w-full text-left py-2 t-ui text-text2 hover:text-text', first ? 'border-t border-line-soft mt-1' : 'mt-2')}
              onClick={() => setDetails(!details)} aria-expanded={details} aria-controls={list}>
              <Icon name="history" size={15} className="shrink-0" />
              <span className="flex-1">{t('review.checks', { count: checks.length })}</span>
              <Icon name={details ? 'chevron-up' : 'chevron-down'} size={14} />
            </button>
            <ul id={list} hidden={!details}>
              {details && checks.map(({ automation, at, outcome }) => (
                <li key={automation.id}>
                  <button type="button" onClick={() => openAutomation(automation.id)} className="flex items-center text-left w-full rounded-[12px] hover:bg-fill1 py-2 px-2 gap-2">
                    <span className="flex-1 min-w-0">
                      <span className="block truncate t-ui font-medium text-text">{automation.routine ? t(`routines.${automation.routine}`) : automation.title}</span>
                      <span className="flex flex-wrap gap-x-2 t-footnote text-text3">
                        <span style={{ color: outcomeTone(outcome) ?? undefined }}>{t(`automations.outcomes.${outcome}`)}</span>
                        <time dateTime={at}>{whenText(t, at)}</time>
                      </span>
                    </span>
                    <span className="sr-only">{t('automations.history')}</span>
                    <Icon name="chevron-right" size={14} className="shrink-0 text-text3" />
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
      </Card>
    </section>
  )
}
