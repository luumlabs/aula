import { useTranslation } from 'react-i18next'
import { PROACTIVE_STYLE_PRESETS, styleLimits, type AutomationsSnapshot, type ProactiveSettings } from '@shared/automations'
import { Select, Switch } from '@renderer/design'
import { uiLocale } from '@renderer/lib/format'

export function AttentionControls({ snapshot: s, update }: { snapshot: AutomationsSnapshot; update: (p: Partial<ProactiveSettings>) => void }) {
  const { t } = useTranslation('inbox')
  const p = s.proactive
  const numbers = new Intl.NumberFormat(uiLocale())
  const limits = (tokens: number, notices: number, followups: number) => t('attention.limits', { tokens: numbers.format(tokens), notices, followups })
  return (
    <div className="mt-4 space-y-3">
      <Select label={t('attention.title')} value={p.style} onChange={style => update({ style })}
        options={[...PROACTIVE_STYLE_PRESETS, ...(p.style === 'custom' ? ['custom' as const] : [])].map(value => {
          const l = styleLimits(value)
          return { value, label: value === 'custom' ? t('attention.custom') : t(`settingsCard.styles.${value === 'discreet' ? 'quiet' : value}`), hint: l ? limits(l.dailyTokens, l.noticesPerHour, l.followupsPerDay) : undefined }
        })} />
      <p className="t-footnote text-text2">{limits(p.dailyTokenLimit, p.noticesPerHour, p.maxFollowupsPerDay)}</p>
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <div className="t-callout font-medium">{t('settingsCard.followups')}</div>
          <p className="mt-1 t-ui text-text2">{t(p.followups ? 'settingsCard.followupsHint' : 'attention.followupOff')}</p>
          {s.active && p.followups && <p className="mt-1 t-footnote text-text3">{t('attention.left', { count: s.followupsLeft })}</p>}
        </div>
        <Switch size="sm" checked={p.followups} label={t('settingsCard.followups')} onChange={followups => update({ followups })} />
      </div>
    </div>
  )
}
