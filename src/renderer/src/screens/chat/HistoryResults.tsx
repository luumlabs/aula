import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { foldPlain } from '@engine/assistant/fold'
import { redactSecrets } from '@engine/assistant/text'
import type { AssistantThreadSummary } from '@shared/assistant/types'
import { CHAT_HISTORY_PAGE, type ChatHistoryHit, type ChatHistoryLine, type ChatHistoryPage } from '@shared/assistant/historySearch'
import { Button, Icon, Spinner } from '@renderer/design'
import { api } from '@renderer/lib/api'
import { isDemo } from '@renderer/lib/demo'
import { fmtDate } from '@renderer/lib/format'
import './historySearch.css'

interface Props {
  query: string
  threads: AssistantThreadSummary[]
  onOpenAt: (threadId: string, messageId?: string) => void
}

function Highlight({ hit }: { hit: ChatHistoryHit }) {
  return <>{hit.before}<mark>{hit.match}</mark>{hit.after}</>
}

function Nearby({ line }: { line: ChatHistoryLine }) {
  const { t } = useTranslation('chat')
  return <p className="text-text2"><span className="block t-caption">{t('history.' + line.role)}</span>{line.text}</p>
}

/** En el panel se lee un pasaje sin tocar la conversación ni el texto que se está escribiendo. */
export function HistoryResults({ query, threads, onOpenAt }: Props) {
  const { t } = useTranslation('chat')
  const [page, setPage] = useState<ChatHistoryPage>()
  const [offset, setOffset] = useState(0)
  const [expanded, setExpanded] = useState<ChatHistoryHit>()
  const [error, setError] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const root = useRef<HTMLDivElement>(null)
  const byId = useMemo(() => new Map(threads.map((thread) => [thread.id, thread])), [threads])
  const titles = useMemo(() => {
    const needle = foldPlain(query)
    if (!needle) return []
    return threads.flatMap((thread) => {
      if (!thread.courseID && !isDemo()) return []
      const title = redactSecrets(thread.title).text
      if (!foldPlain(title).includes(needle)) return []
      return [{ id: thread.id, title, courseTitle: thread.courseTitle && redactSecrets(thread.courseTitle).text }]
    })
  }, [query, threads])
  const hits = page?.hits.filter((hit) => {
    const current = byId.get(hit.threadId)
    return current && !current.courseID
  }) ?? []

  useEffect(() => {
    let alive = true
    let pending = false
    setExpanded(undefined)
    setError(false)
    setPage(undefined)
    const timer = setTimeout(() => {
      if (isDemo()) { setPage({ hits: [], more: false }); return }
      pending = true
      void api.invoke('chat.search', { query, offset }).then((result) => {
        if (alive) setPage(result)
      }).catch(() => {
        if (alive) setError(true)
      }).finally(() => { pending = false })
    }, 200)
    return () => {
      alive = false
      clearTimeout(timer)
      if (pending) void api.invoke('chat.search', { query: '' }).catch(() => undefined)
    }
  }, [query, offset, attempt, threads])

  useEffect(() => {
    if (!expanded) return
    root.current?.querySelector('[data-chat-passage]')?.scrollIntoView({ block: 'nearest' })
  }, [expanded])

  const changePage = (start: number) => {
    setOffset(start)
    root.current?.parentElement?.scrollTo({ top: 0 })
    root.current?.closest('[data-thread-list]')?.querySelector('input')?.focus()
  }
  const move = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.nativeEvent.isComposing) return
    const parent = root.current?.closest('[data-thread-list]')
    if (!parent) return
    const buttons = [...parent.querySelectorAll<HTMLButtonElement>('[data-chat-result]')]
    const at = buttons.indexOf(event.target as HTMLButtonElement)
    if (event.key === 'Escape' && expanded) {
      event.preventDefault()
      event.stopPropagation()
      root.current?.querySelector<HTMLButtonElement>('[aria-expanded="true"]')?.focus()
      setExpanded(undefined)
    }
    if (at === -1 || (event.key !== 'ArrowUp' && event.key !== 'ArrowDown')) return
    event.preventDefault()
    const next = event.key === 'ArrowUp' ? at - 1 : at + 1
    if (next < 0) parent.querySelector('input')?.focus()
    else buttons[next]?.focus()
  }

  return <div ref={root} onKeyDown={move} className="chat-history t-ui">
    <div role="status" className="px-2 pb-1 t-footnote text-text3">
      {!page && !error ? <span className="flex items-center gap-2"><Spinner size={12} />{t('history.searching')}</span>
        : error ? <>{t('history.error')} <Button variant="plain" size="sm" onClick={() => setAttempt((n) => n + 1)}>{t('common:actions.retry')}</Button></>
          : !hits.length && (!titles.length || offset) ? t('history.empty')
            : t('history.scope')}
    </div>
    {hits.map((hit) => {
      const thread = byId.get(hit.threadId)!
      const show = expanded === hit
      return <div key={JSON.stringify([hit.threadId, hit.messageId])} className="border-b border-rule py-1">
        <button type="button" data-chat-result aria-expanded={hit.messageId ? show : undefined}
          className="w-full rounded-[10px] px-2 py-2 text-left hover:bg-fill1"
          onClick={() => hit.messageId ? setExpanded(show ? undefined : hit) : onOpenAt(thread.id)}>
          <span className="flex items-baseline justify-between gap-1">
            <strong className="truncate text-text">{hit.role === 'title' ? <Highlight hit={hit} /> : hit.threadTitle || t('newThread')}</strong>
            <span className="shrink-0 t-caption">{fmtDate(hit.date || thread.updated, { day: 'numeric', month: 'short' })}</span>
          </span>
          {hit.messageId && !show && <span className="block mt-1 text-text2">
            <span className="font-medium">{t('history.' + hit.role)}</span> · <Highlight hit={hit} />
          </span>}
          <span className="mt-1 flex items-center justify-between gap-2 t-caption text-accent-text">
            {t(!hit.messageId ? 'history.open' : show ? 'history.hide' : 'history.peek')}
            <Icon size={12} name={!hit.messageId ? 'chevron-right' : show ? 'chevron-up' : 'chevron-down'} />
          </span>
        </button>
        {show && <div data-chat-passage className="space-y-2 px-2 pb-2 selectable">
          {hit.previous && <Nearby line={hit.previous} />}
          <p className="border-l-2 border-accent pl-2 text-text"><span className="block t-caption">{t('history.' + hit.role)}</span><Highlight hit={hit} /></p>
          {hit.next && <Nearby line={hit.next} />}
          <Button size="sm" variant="secondary" onClick={() => onOpenAt(thread.id, hit.messageId)}>{t('history.jump')}</Button>
        </div>}
      </div>
    })}
    {(page || error) && offset === 0 && titles.map((thread) => <button key={thread.id} type="button" data-chat-result
      onClick={() => onOpenAt(thread.id)} className="w-full rounded-[10px] px-2 py-2 text-left hover:bg-fill1">
      <strong className="block text-text">{thread.title}</strong>
      <span className="t-caption">{thread.courseTitle || t('history.open')}</span>
    </button>)}
    {page && (offset > 0 || page.more) && <div className="flex flex-wrap gap-1 justify-between py-2">
      {offset > 0 && <Button size="sm" variant="ghost" onClick={() => changePage(offset - CHAT_HISTORY_PAGE)}>{t('history.previous')}</Button>}
      {page.more && <Button size="sm" variant="ghost" onClick={() => changePage(offset + CHAT_HISTORY_PAGE)}>{t('history.next')}</Button>}
    </div>}
  </div>
}
