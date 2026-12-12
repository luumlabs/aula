import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { AutomationItemView } from '@shared/automations'
import { Button, Icon, toast } from '@renderer/design'
import { api } from '@renderer/lib/api'
import { fmtTime } from '@renderer/lib/format'

/** Solo enseña fases confirmadas por el motor y el orden efectivo de la cola. */
export function CheckActivity({ items }: { items: AutomationItemView[] }) {
  const [expanded, setExpanded] = useState(false)
  const { t } = useTranslation('inbox')
  const active = items.filter(x => x.activity).sort((a, b) => (a.activity?.position ?? 0) - (b.activity?.position ?? 0))
  if (!active.length) return null
  return (
    <div className="mt-3 border-t border-rule" aria-live="polite" data-checks>
      {(expanded ? active : active.slice(0, 3)).map(({ automation: a, activity }) => activity && (
        <div key={activity.runKey} className="py-2.5 flex flex-wrap items-center gap-2 border-b border-line-soft">
          <div className="flex-1 min-w-[8rem]">
            <div className="t-callout font-medium break-words line-clamp-2">{a.routine ? t(`routines.${a.routine}`) : a.title}</div>
            <div className="t-ui text-text2">{t(`active.${activity.phase}`, { position: activity.position })}</div>
            <div className="t-caption text-text3 tabular">{fmtTime(activity.since)}{activity.steps > 0 && ' · ' + t('active.steps', { count: activity.steps })}</div>
          </div>
          {activity.phase !== 'stopping' && activity.phase !== 'delivering' && (
            <Button size="sm" variant="secondary" onClick={async () => {
              try {
                const result = await api.invoke('automations.stopRun', { id: a.id, runKey: activity.runKey })
                if (!result.stopped) toast.info(t('active.ended'))
              } catch (err) { toast.error(err instanceof Error ? err.message : String(err)) }
            }}><Icon name="close" size={12} />{t(activity.phase === 'queued' ? 'active.remove' : 'active.stop')}</Button>
          )}
        </div>
      ))}
      {active.length > 3 && <Button size="sm" variant="ghost" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>{expanded ? t('proactive.lessDetail') : t('active.all', { total: active.length })}</Button>}
    </div>
  )
}
