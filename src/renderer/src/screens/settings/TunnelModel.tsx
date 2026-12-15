import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { RENTAL_LOAD_CONTEXTS, type TunnelModelState } from '@shared/ai/rentedGPU'
import { Button, Select } from '@renderer/design'
import { api } from '@renderer/lib/api'
import { canFrom } from '@renderer/lib/device'

type Action = 'inspect' | 'load' | 'unload'

export function TunnelModel({ port, model }: { port: number; model: string }) {
  const { t, i18n } = useTranslation('settings')
  const [state, setState] = useState<TunnelModelState>()
  const [context, setContext] = useState('')
  const [pending, setPending] = useState<Action>()
  const [busy, setBusy] = useState<Action>()
  const [error, setError] = useState(false)
  const num = new Intl.NumberFormat(i18n.language, { maximumFractionDigits: 2 })
  if (!canFrom(api.role, 'ai.tunnelModel')) return null

  async function run(action: Action) {
    setPending(undefined)
    setBusy(action)
    setError(false)
    try {
      const updated = await api.invoke('ai.tunnelModel', action === 'load'
        ? { port, model, action, context: context ? Number(context) : undefined }
        : { port, model, action })
      setState(updated)
      setError(action !== 'inspect' && updated.loaded !== (action === 'load'))
    } catch {
      setError(true)
      setState(undefined)
    } finally {
      setBusy(undefined)
    }
  }

  return <div className="w-full space-y-2">
    <Button size="sm" variant="ghost" disabled={!!busy || !!pending} loading={busy === 'inspect'} onClick={() => void run('inspect')}>
      {t('ai.rental.ollama.inspect')}
    </Button>
    {state && <>
      <p role="status" className="t-footnote text-text2">{[
        t(state.loaded ? 'ai.rental.ollama.loaded' : 'ai.rental.ollama.idle'), state.quantization,
        state.vramBytes !== undefined && t('ai.rental.ollama.vram', { value: num.format(state.vramBytes / 1e9) }),
        state.context !== undefined && t('ai.rental.ollama.actual', { value: num.format(state.context) })
      ].filter(Boolean).join(' · ')}</p>
      <p className="t-footnote text-text3">{t('ai.rental.ollama.hint')}</p>
      {!state.loaded && !busy && !pending && <Select label={t('ai.rental.ollama.context')} value={context} onChange={setContext}
        options={[{ value: '', label: t('ai.rental.ollama.default') },
          ...RENTAL_LOAD_CONTEXTS.map((v) => ({ value: String(v), label: num.format(v) }))]} />}
      {pending ? <>
        <p className="t-footnote text-text2 break-words">{t('ai.rental.ollama.check', { model, port })}</p>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" onClick={() => void run(pending)}>{t(pending === 'load' ? 'ai.rental.ollama.confirmLoad' : 'ai.rental.ollama.confirmUnload')}</Button>
          <Button size="sm" variant="ghost" onClick={() => setPending(undefined)}>{t('common:actions.cancel')}</Button>
        </div>
      </> : <Button size="sm" disabled={!!busy} loading={!!busy && busy !== 'inspect'} onClick={() => setPending(state.loaded ? 'unload' : 'load')}>
        {t(state.loaded ? 'ai.rental.ollama.unload' : 'ai.rental.ollama.load')}
      </Button>}
    </>}
    {error && <p role="alert" className="t-footnote text-danger">{t('ai.rental.ollama.error')}</p>}
  </div>
}
