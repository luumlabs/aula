import { useMemo, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { sampleCurve, WORLDS, worldIds, type World } from '@engine/learn/intuition'
import { navigate } from '@renderer/app/router'
import { Board } from './Board'

export default function Intuition() {
  const { t } = useTranslation('tools', { keyPrefix: 'intuition' })
  const [world, setWorld] = useState<World | 'custom'>('solar')
  const [custom, setCustom] = useState({ expr: 'sqrt(x)', lo: 0, hi: 9 })
  const [invalid, setInvalid] = useState(false)
  const def = world === 'custom' ? custom : WORLDS[world]
  const trial = useMemo(() => sampleCurve(def.expr, def.lo, def.hi, false, world === 'custom' ? undefined : world), [def, world])
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const data = new FormData(e.currentTarget)
    const num = (key: string) => Number(String(data.get(key)).trim().replace(',', '.') || 'nan')
    const expr = String(data.get('expr')).trim(), lo = num('lo'), hi = num('hi')
    const ok = sampleCurve(expr, lo, hi)
    setInvalid(!ok)
    if (ok) setCustom({ expr, lo, hi })
  }
  return <section className="intuition-tool">
    <div role="group" aria-label={t('worlds')} className="intuition-tabs">
      {[...worldIds, 'custom' as const].map(id => <button type="button" key={id} aria-pressed={world === id} onClick={() => { setWorld(id); setInvalid(false) }}>
        {id === 'custom' ? t('custom') : t(id + '.name')}
      </button>)}
    </div>
    {world === 'custom' && <form onSubmit={submit}>
      <label>{t('formula')}<input name="expr" maxLength={160} autoCapitalize="off" spellCheck={false} defaultValue={custom.expr} /></label>
      <label>{t('left')}<input name="lo" inputMode="decimal" defaultValue={custom.lo}/></label>
      <label>{t('rightEnd')}<input name="hi" inputMode="decimal" defaultValue={custom.hi}/></label>
      <button type="submit">{t('start')}</button>
    </form>}
    {(invalid || !trial) && <p role="alert">{t('invalid')}{trial && ' ' + t('kept')}</p>}
    {trial && <Board key={JSON.stringify(def)} trial={trial} draft={prompt => navigate({ name: 'chat', prompt })}/>}
  </section>
}
