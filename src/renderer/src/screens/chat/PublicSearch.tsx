// Búsqueda explícita, independiente del modelo. Nunca se precarga ni se envía el borrador del chat.
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { SEARCH_SOURCES, type SearchPage, type SearchSource, type PublicHit } from '@shared/ipc/search'
import { AulaMark, Button, Dialog, Icon, IconButton, Switch, TextField, cx, toast } from '@renderer/design'
import { api } from '@renderer/lib/api'
import { useSettings } from '@renderer/lib/settings'

export function PublicSearch({ insert }: { insert: (urls: string[]) => void }) {
  const { t } = useTranslation('chat')
  const [open, setOpen] = useState(false)
  const enabled = useSettings(s => s.settings?.data.webSearch)
  if (!enabled) return null
  return (
    <>
      <IconButton label={t('discover.title')} onClick={() => setOpen(true)}><Icon name="globe" size={17} /></IconButton>
      {open && <SearchSheet close={() => setOpen(false)} insert={insert} />}
    </>
  )
}

type Scope = SearchSource | 'images'
const materialScopes: readonly Scope[] = ['images', 'academic', 'web_only', 'youtube', 'web', 'reddit', 'social']

export function SearchSheet({ close, insert, course = false }: { close: () => void; insert: (values: string[]) => void; course?: boolean }) {
  const { t } = useTranslation('chat')
  const [q, setQ] = useState('')
  const [scope, setScope] = useState<Scope>(course ? 'images' : 'web')
  const [duck, setDuck] = useState(false)
  const [page, setPage] = useState<SearchPage>()
  const [busy, setBusy] = useState(false)
  const [chosen, setChosen] = useState<PublicHit[]>([])
  const current = useRef<string | null>(null)
  const cancel = () => {
    const key = current.current
    current.current = null
    if (key) void api.invoke('search.cancel', { key }).catch(() => {})
  }
  useEffect(() => cancel, [])
  const clear = () => { cancel(); setBusy(false); setPage(undefined) }
  const submit = async () => {
    if (!q.trim() || busy) return
    const key = Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join('')
    current.current = key
    setBusy(true)
    setPage(undefined)
    try {
      const result = await api.invoke('search.public', { query: q.trim(), source: scope, index: duck ? 'duck' : 'expanded', key, course })
      if (key === current.current) setPage(result)
    } catch {
      if (key === current.current) setPage({ results: [], issue: 'unavailable' })
    } finally {
      if (key === current.current) { current.current = null; setBusy(false) }
    }
  }
  const toggle = (hit: PublicHit) => setChosen(prev => prev.some(x => x.url === hit.url) ? prev.filter(x => x.url !== hit.url) : [...prev, hit])
  const footer = chosen.length ? (
    <div className="flex items-center gap-2 flex-wrap">
      <Button variant="ghost" onClick={() => setChosen([])}>{t('discover.clear')}</Button>
      <Button onClick={() => { insert(chosen.map(hit => course ? hit.selection! : hit.url)); close() }}>{t(course ? 'discover.import' : 'discover.attach', { count: chosen.length })}</Button>
    </div>
  ) : undefined
  return (
    <Dialog open onClose={close} size="lg" title={t(course ? 'discover.course' : 'discover.title')} footer={footer}>
      <div className="min-w-0">
        <form className="flex gap-2 items-center" onSubmit={e => { e.preventDefault(); void submit() }}>
          <div className="min-w-0 flex-1">
            <TextField autoFocus maxLength={500} icon={<Icon name="search" size={15} />} value={q}
              aria-label={t('discover.query')} placeholder={t('discover.query')} onChange={e => { clear(); setQ(e.target.value) }} />
          </div>
          {busy ? <Button type="button" variant="secondary" onClick={clear}>{t('stop')}</Button>
            : <Button type="submit" disabled={!q.trim()}>{t('search')}</Button>}
        </form>
        <div className="flex flex-wrap gap-1 mt-3">
          {(course ? materialScopes : SEARCH_SOURCES).map(source => (
            <button type="button" aria-pressed={scope === source} key={source} onClick={() => { clear(); setScope(source) }}
              className={cx('px-2.5 py-1.5 t-ui rounded-full font-medium outline-none focus-visible:ring-2 focus-visible:ring-accent-line',
                scope === source ? 'bg-accent-wash text-accent-text' : 'hover:bg-fill2 text-text2')}>{t('discover.' + source)}</button>
          ))}
        </div>
        <div className="border-t border-rule pt-3 mt-3 flex items-center gap-3">
          <p className="flex-1 t-footnote text-text2">{t(scope === 'images' ? 'discover.commons' : duck ? 'discover.duck' : scope === 'youtube' ? 'discover.direct' : 'discover.exa')}</p>
          {scope !== 'images' && <><span className="t-ui text-text2">DuckDuckGo</span>
          <Switch size="sm" checked={duck} label={t('discover.privateIndex')} onChange={v => { clear(); setDuck(v) }} /></>}
        </div>
        <div aria-live="polite">
          {busy && <div className="flex items-center gap-3 py-6"><AulaMark size={34} state="working" />{t('discover.searching')}</div>}
          {page?.issue && <p role="alert" className="t-callout text-warning pt-4">{t('discover.' + page.issue)}</p>}
          {page?.partial && <p className="t-ui text-text2 pt-3">{t('discover.partial')}</p>}
          {page && !page.issue && !page.results.length && <p className="t-callout pt-4">{t('discover.empty')}</p>}
        </div>
        {!!page?.results.length && (
          <>
            <div className="t-footnote text-text2 mt-4">{t(course ? 'discover.courseTip' : 'discover.tip')}</div>
            <ul className="max-h-[40dvh] overflow-y-auto overscroll-contain mt-2">
              {page.results.map(hit => <Listing key={hit.url} hit={hit} chosen={chosen.some(x => x.url === hit.url)} full={chosen.length >= 5} toggle={() => toggle(hit)} />)}
            </ul>
          </>
        )}
      </div>
    </Dialog>
  )
}

function Listing({ hit, chosen, full, toggle }: { hit: PublicHit; chosen: boolean; full: boolean; toggle: () => void }) {
  const { t } = useTranslation('chat')
  const host = new URL(hit.url).hostname.replace(/^www\./, '')
  const icon = hit.kind === 'image' ? 'image' : hit.kind === 'video' ? 'play' : hit.kind === 'thread' || hit.kind === 'post' ? 'chat' : hit.kind === 'paper' ? 'sources' : 'globe'
  return (
    <li className="py-3 border-t border-line-soft flex items-start gap-3">
      {hit.thumbnail ? <button type="button" aria-pressed={chosen} disabled={!chosen && full} onClick={toggle} className="w-28 phone:w-20 shrink-0 rounded-lg overflow-hidden bg-white">
        <img src={hit.thumbnail} alt={hit.title} className="w-full h-20 phone:h-16 object-contain" />
      </button> : <Icon name={icon} size={17} className="mt-1 text-accent-text shrink-0" />}
      <div className="min-w-0 flex-1">
        <div className="t-caption text-text2 flex gap-1">
          <span className="truncate">{[hit.license || host, hit.author].filter(Boolean).join(' · ')}</span>
          {hit.duration && <span className="shrink-0">· {hit.duration}</span>}
        </div>
        <a href={hit.url} rel="noopener noreferrer" target="_blank" className="text-left t-headline hover:underline break-words line-clamp-2" title={hit.url}
          onClick={e => {
            if (api.remote) return
            e.preventDefault()
            void api.invoke('app.openExternal', { url: hit.url }).catch(e => toast.error(String(e)))
          }}>{hit.title} <Icon name="external" className="inline" size={12} /></a>
        {hit.snippet && <p className="text-text2 t-ui line-clamp-2 mt-1 break-words">{hit.snippet}</p>}
      </div>
      <button type="button" aria-pressed={chosen} disabled={!chosen && full} aria-label={t(chosen ? 'discover.remove' : 'discover.add', { title: hit.title })}
        className={cx('shrink-0 rounded-full p-2.5 disabled:opacity-40', chosen ? 'bg-accent text-on-accent' : 'bg-fill1 hover:bg-fill2')} onClick={toggle}>
        <Icon name={chosen ? 'check' : 'plus'} size={15} />
      </button>
    </li>
  )
}
