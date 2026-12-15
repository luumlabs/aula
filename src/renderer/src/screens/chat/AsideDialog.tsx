// Un espacio breve y privado en el margen de una respuesta. El compositor original se queda montado.
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { IDs } from '@engine/base/ids'
import { ASIDE_CHARS, ASIDE_QUESTIONS } from '@engine/assistant/aside'
import type { AsideReply } from '@shared/ipc/assistant'
import { AulaMark, Button, Dialog, Icon, IconButton, toast } from '@renderer/design'
import { canAutoFocus } from '@renderer/design/input'
import { api } from '@renderer/lib/api'
import { askAIConsent, isConsentDeclined } from '@renderer/lib/aiConsent'
import { RichText } from '@renderer/lib/RichText'

export interface AsideTarget { threadId: string; messageId: string; parts: string[] }

export function AsideDialog({ target, onClose }: { target: AsideTarget; onClose: () => void }) {
  const { t } = useTranslation('chat')
  const [id] = useState(() => IDs.short(24))
  const [part, setPart] = useState(0)
  const [turns, setTurns] = useState<AsideReply[]>([])
  const [text, setText] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState<'asking' | 'saving' | null>(null)
  const input = useRef<HTMLTextAreaElement>(null)
  const last = useRef<HTMLDivElement>(null)
  const mounted = useRef(false)
  const lock = useRef(false)
  const { threadId, messageId, parts } = target
  const full = turns.length >= ASIDE_QUESTIONS
  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
      void api.invoke('chat.closeAside', { id }).catch(() => undefined)
    }
  }, [id])
  useEffect(() => {
    if (turns.length) last.current?.scrollIntoView({ block: 'nearest' })
    if (!busy && canAutoFocus() && turns.length) input.current?.focus({ preventScroll: true })
  }, [turns, busy])

  const ask = async () => {
    if (!text.trim() || lock.current || full) return
    lock.current = true
    setBusy('asking')
    setError('')
    try {
      await askAIConsent('chat.askAside')
      if (!mounted.current) return
      const reply = await api.invoke('chat.askAside', { id, threadId, messageId, passage: parts[part]!, turn: turns.length, text })
      if (mounted.current) {
        setTurns(before => [...before, reply])
        setText('')
      }
    } catch (e) {
      if (mounted.current && !isConsentDeclined(e)) setError((e as Error).message)
    } finally {
      lock.current = false
      if (mounted.current) setBusy(null)
    }
  }
  const save = async () => {
    if (lock.current || !turns.length || text.trim()) return
    lock.current = true
    setBusy('saving')
    setError('')
    try {
      await api.invoke('chat.saveAside', { id })
      if (mounted.current) {
        toast.success(t('aside.saved'))
        onClose()
      }
    } catch (e) {
      if (mounted.current) setError((e as Error).message)
    } finally {
      lock.current = false
      if (mounted.current) setBusy(null)
    }
  }
  const close = () => { if (busy !== 'saving') onClose() }

  return (
    <Dialog open onClose={close} title={<span className="flex items-center gap-2"><AulaMark size={28} state={busy === 'asking' ? 'thinking' : 'idle'} />{t('aside.title')}</span>}>
      <div className="space-y-4">
        <div className="rounded-xl border-l-2 border-accent bg-accent-wash px-3.5 py-3">
          {parts.length > 1 && (
            <div className="mb-1.5 flex items-center gap-1 t-caption">
              <span className="mr-auto">{t('aside.part', { n: part + 1, total: parts.length })}</span>
              {!turns.length && <>
                <IconButton size="sm" label={t('aside.prev')} disabled={!!busy || !part} onClick={() => setPart(part - 1)}><Icon name="chevron-left" size={14} /></IconButton>
                <IconButton size="sm" label={t('aside.next')} disabled={!!busy || part === parts.length - 1} onClick={() => setPart(part + 1)}><Icon name="chevron-right" size={14} /></IconButton>
              </>}
            </div>
          )}
          <div key={part} className="selectable max-h-[16vh] overflow-auto break-words t-callout text-text2"><RichText text={parts[part]!} /></div>
        </div>
        <p className="t-ui text-text2">{t('aside.scope')}</p>
        {!!turns.length && <div className="selectable max-h-[34vh] space-y-4 overflow-auto overscroll-contain" aria-live="polite">
          {turns.map(({ question, answer }, index) => (
            <div key={index} ref={index === turns.length - 1 ? last : undefined} className="space-y-2 break-words">
              <div className="ml-auto w-fit max-w-[90%] rounded-2xl rounded-br-md bg-bubble px-3 py-2 t-callout">{question}</div>
              <div className="t-body"><RichText text={answer} /></div>
            </div>
          ))}
        </div>}
        {error && <p className="t-callout text-danger" role="alert">{error}</p>}
        {!full && <textarea
          ref={input} rows={2} maxLength={ASIDE_CHARS} value={text} readOnly={!!busy}
          className="block min-h-16 w-full resize-none rounded-2xl border border-line bg-surface px-3.5 py-3 t-body focus:border-accent focus:outline-none"
          aria-label={t('aside.title')} placeholder={turns.length ? t('aside.follow') : t('aside.placeholder')}
          onChange={e => setText(e.target.value)}
          onKeyDown={e => {
            if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing && e.keyCode !== 229) { e.preventDefault(); void ask() }
          }}
        />}
        {!!turns.length && !!text.trim() && !busy && <p className="t-caption text-text2">{t('aside.draft')}</p>}
        {full && <p className="t-ui text-text2">{t('aside.full')}</p>}
        <div className="flex flex-wrap items-center justify-end gap-2">
          {!!turns.length && <Button variant="secondary" className="mr-auto" disabled={!!busy || !!text.trim()} loading={busy === 'saving'} onClick={() => void save()}>{t('aside.save')}</Button>}
          {busy === 'asking'
            ? <Button variant="secondary" onClick={close}>{t('aside.cancel')}</Button>
            : !full && <Button disabled={!text.trim() || !!busy} onClick={() => void ask()} icon={<Icon name="arrow-up-right" size={15} />}>{t('aside.ask')}</Button>}
        </div>
      </div>
    </Dialog>
  )
}
