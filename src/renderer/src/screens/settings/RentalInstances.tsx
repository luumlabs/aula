import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { supportsChatTunnel, type RentalOverview } from '@shared/ai/rentedGPU'
import { Button, TextField } from '@renderer/design'
import { api, isAulaError } from '@renderer/lib/api'
import { canFrom } from '@renderer/lib/device'

type Notice = { kind: 'unavailable' | 'auth' | 'limit' | 'gateway' } | { kind: 'unconfirmed' | 'confirmed'; id: number }

export function RentalInstances({ localPort }: { localPort?: number }) {
  const { t, i18n } = useTranslation('settings')
  const token = useRef<HTMLInputElement>(null)
  const session = useRef<string | null>(null)
  const [overview, setOverview] = useState<RentalOverview>()
  const [gateway, setGateway] = useState<{ id: number; sshPort: number }>()
  const [busy, setBusy] = useState<'connect' | 'refresh' | 'gateway' | number>()
  const [notice, setNotice] = useState<Notice>()
  const [stale, setStale] = useState(false)
  const eur = new Intl.NumberFormat(i18n.language, { style: 'currency', currency: 'EUR', maximumFractionDigits: 4 })

  function disconnect() {
    const id = session.current
    session.current = null
    if (id) void api.invoke('ai.rentalDisconnect', { session: id }).catch(() => undefined)
  }

  useEffect(() => disconnect, [])
  if (!canFrom(api.role, 'ai.rentalConnect')) return null

  async function read() {
    const current = session.current
    const id = current ?? crypto.randomUUID()
    const credential = token.current?.value.trim() ?? ''
    if (token.current) token.current.value = ''
    session.current = id
    setGateway(undefined)
    setBusy(current ? 'refresh' : 'connect')
    setNotice(undefined)
    try {
      const result = current
        ? await api.invoke('ai.rentalRefresh', { session: id })
        : await api.invoke('ai.rentalConnect', { session: id, token: credential })
      setOverview(result)
      setStale(false)
    } catch (err) {
      const code = isAulaError(err) ? err.code : undefined
      if (!current || code === 'rental_auth') {
        disconnect()
        setOverview(undefined)
      }
      setNotice({ kind: code === 'rental_auth' ? 'auth' : code === 'rental_limit' ? 'limit' : 'unavailable' })
    } finally {
      setBusy(undefined)
    }
  }

  async function prepare(id: number) {
    if (!session.current) return
    setBusy('gateway')
    setGateway(undefined)
    try {
      const { sshPort } = await api.invoke('ai.rentalTunnel', { session: session.current, id })
      setGateway({ id, sshPort })
      if (notice?.kind === 'gateway') setNotice(undefined)
    } catch {
      setNotice({ kind: 'gateway' })
    } finally {
      setBusy(undefined)
    }
  }

  async function stop(id: number) {
    if (!session.current || !overview) return
    setBusy(id)
    try {
      const result = await api.invoke('ai.rentalStop', { session: session.current, id })
      if (result.state === 'cancelled') return
      setStale(true)
      setGateway(undefined)
      if (result.state === 'checked') {
        setOverview({ ...overview, instances: overview.instances.map((s) => s.id === id ? result.instance : s) })
      }
      setNotice({ kind: result.state === 'checked' && result.instance.status === 'stopped' ? 'confirmed' : 'unconfirmed', id })
    } catch {
      setStale(true)
      setGateway(undefined)
      setNotice({ kind: 'unconfirmed', id })
    } finally {
      setBusy(undefined)
    }
  }

  return <div className="w-full space-y-2.5">
    {!overview ? <>
      <p className="t-footnote text-text2">{t('ai.rental.tokenHint')}</p>
      <TextField ref={token} label={t('ai.rental.token')} type="password" autoComplete="off" spellCheck={false}
        maxLength={512} disabled={!!busy} placeholder="gf_live_…" />
      <Button size="sm" loading={busy === 'connect'} onClick={() => void read()}>{t('ai.rental.read')}</Button>
    </> : <>
      {!stale && <p className="t-footnote text-text2">{t('ai.rental.snapshot', { date: new Date(overview.checked).toLocaleString(i18n.language),
        balance: eur.format(overview.balanceEUR), active: overview.active, limit: overview.limit })}</p>}
      {!overview.verified && <p className="t-footnote text-danger">{t('ai.rental.verify')}</p>}
      {!overview.sshKeySet && <p className="t-footnote text-danger">{t('ai.rental.key')}</p>}
      {overview.instances.length > 0 ? <ul className="max-h-64 overflow-auto divide-y divide-fill1" aria-label={t('ai.rental.instances')}>
        {overview.instances.map((row) => <li key={row.id} className="flex flex-wrap items-center justify-between gap-2 py-2 t-footnote">
          <div className="min-w-0 break-words">
            <strong>#{row.id} · {t(`ai.rental.state.${row.status}`)}</strong>
            <p>{[row.gpu && (row.cards ? row.cards + ' × ' : '') + row.gpu, row.template].filter(Boolean).join(' · ')}</p>
            <p className="text-text2">{[
              row.hourlyEUR !== undefined && t('ai.rental.rate', { amount: eur.format(row.hourlyEUR) }),
              row.chargedEUR !== undefined && t('ai.rental.charged', { amount: eur.format(row.chargedEUR) }),
              row.trafficEUR !== undefined && t('ai.rental.traffic', { amount: eur.format(row.trafficEUR) })
            ].filter(Boolean).join(' · ')}</p>
          </div>
          {supportsChatTunnel(row) && <Button size="sm" variant="ghost" disabled={!!busy || !localPort}
            onClick={() => void prepare(row.id)}>{t('ai.rental.prepareTunnel', { id: row.id })}</Button>}
          {(row.status === 'running' || row.status === 'provisioning') && <Button size="sm" variant="secondary"
            disabled={!!busy} loading={busy === row.id} onClick={() => void stop(row.id)}>{t('ai.rental.stop', { id: row.id })}</Button>}
        </li>)}
      </ul> : <p className="t-footnote text-text2">{t('ai.rental.noInstances')}</p>}
      {gateway && localPort && <>
        <p className="t-footnote text-text2">{t('ai.rental.readyTunnel', { id: gateway.id })}</p>
        <code dir="ltr" className="block w-full whitespace-normal break-words p-2 rounded bg-fill1 t-footnote select-all">ssh -o ExitOnForwardFailure=yes -N -L 127.0.0.1:{localPort}:127.0.0.1:11434 -p {gateway.sshPort} root@vramfarm.com</code>
      </>}
      <div className="flex flex-wrap items-center gap-2">
        <Button size="sm" disabled={!!busy} loading={busy === 'refresh'} onClick={() => void read()}>{t('ai.rental.refreshInstances')}</Button>
        <Button size="sm" variant="ghost" disabled={!!busy} onClick={() => { disconnect(); setOverview(undefined); setNotice(undefined) }}>
          {t('ai.rental.disconnect')}
        </Button>
      </div>
    </>}
    {notice && <p className={notice.kind === 'confirmed' ? 't-footnote text-accent-text' : 't-footnote text-danger'}
      role={notice.kind === 'confirmed' ? 'status' : 'alert'}>{t(`ai.rental.notice.${notice.kind}`, { id: 'id' in notice ? notice.id : undefined })}</p>}
  </div>
}
