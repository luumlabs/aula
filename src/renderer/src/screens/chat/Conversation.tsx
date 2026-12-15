// La conversación en vivo (la usan el chat y el tutor del estudio): los mensajes, la respuesta que aún no existe (la línea de
// «pensando» aparece en cuanto envías), lo que espera en cola y el desplazamiento que sigue a lo que llega sin pelear contigo
// (si subes a leer, te deja y aparece «Ir al final», en la esquina de arriba a la derecha de la caja de escribir: no en medio
// de lo que estás leyendo).
import { memo, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { AnimatePresence, motion } from 'motion/react'
import { Icon, cx, spring } from '@renderer/design'
import { api } from '@renderer/lib/api'
import { isDeviceDemo } from '@renderer/lib/demo'
import { UPDATES_THREAD } from '@shared/automations/types'
import { asidePassages } from '@engine/assistant/aside'
import { AsideDialog, type AsideTarget } from './AsideDialog'
import type { AssistantMessage, AssistantThreadSummary } from '@shared/assistant/types'
import type { Conversation as Conv } from './data'
import { Message, PendingReply, QueuedMessage } from './Message'
import { useStickToBottom } from './scroll'

export interface ConversationProps {
  conv: Conv
  threads?: AssistantThreadSummary[]
  onOpenAt?: (threadId: string, messageId?: string) => void
  language: string
  onCancelQueued: (id: string) => void
  /** Lo que se enseña sin mensajes. */
  empty: ReactNode
  className?: string
  /** Clases del contenido (ancho de lectura, márgenes). */
  contentClassName?: string
  gapClassName?: string
  /** El ancho de la caja de escribir de debajo (el «Ir al final» se alinea con su borde derecho). */
  jumpClassName?: string
}

export function Conversation({ conv, threads, onOpenAt, language, onCancelQueued, empty, className, contentClassName, gapClassName = 'gap-7', jumpClassName = 'px-4' }: ConversationProps) {
  const { t } = useTranslation('chat')
  const { thread, busy, queued, liveId, pendingSince } = conv
  const scroller = useRef<HTMLDivElement>(null)
  const content = useRef<HTMLDivElement>(null)
  const { stuck, held, toBottom } = useStickToBottom(scroller, content, thread?.id)
  const messages = thread?.messages ?? []
  const isEmpty = messages.length === 0 && queued.length === 0 && !pendingSince

  // al enviar (un mensaje tuyo nuevo, o a la cola), de vuelta al final; la respuesta crece debajo sin cortar tu pregunta
  const lastUser = [...messages].reverse().find((m) => m.role === 'user')?.id
  const sentCount = useRef({ user: lastUser, queued: queued.length })
  useEffect(() => {
    const before = sentCount.current
    sentCount.current = { user: lastUser, queued: queued.length }
    const sent = !!lastUser && lastUser !== before.user && lastUser.startsWith('local-')
    if (sent || queued.length > before.queued) toBottom(true, sent)
  }, [lastUser, queued.length, toBottom])

  const threadId = thread?.id
  const [aside, setAside] = useState<AsideTarget | null>(null)
  useEffect(() => { setAside(null) }, [threadId])
  const parent = thread?.branchOf
  const back = parent && threads?.find(t => t.id === parent.threadId && t.courseID === thread?.courseID)
  const branches = useMemo(() => {
    const map = new Map<string, AssistantThreadSummary[]>()
    for (const t of threads ?? []) {
      const anchor = t.branchOf
      if (!anchor || anchor.threadId !== threadId || t.courseID !== thread?.courseID) continue
      const list = map.get(anchor.messageId) ?? []
      list.push(t)
      map.set(anchor.messageId, list)
    }
    return map
  }, [threads, threadId, thread?.courseID])
  const retryableId = conv.retryableId
  const retryFn = conv.retry
  const handleRetry = useCallback(() => {
    if (threadId && retryableId) void retryFn(threadId, retryableId)
  }, [threadId, retryableId, retryFn])

  return (
    <div className={cx('relative flex min-h-0 flex-1 flex-col', className)}>
      {aside && aside.threadId === threadId && <AsideDialog target={aside} onClose={() => setAside(null)} />}
      {back && onOpenAt && (
        <button type="button" className="mx-auto mb-2 flex max-w-full items-center gap-1.5 rounded-full bg-accent-wash px-3 py-1.5 t-ui text-accent-text hover:underline" onClick={() => onOpenAt(back.id, parent.messageId)}>
          <Icon name="return" size={14} /><span className="truncate">{t('aside.back', { title: back.title })}</span>
        </button>
      )}
      <div ref={scroller} className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden" style={{ overflowAnchor: 'none' }}>
        <div ref={content} className={contentClassName}>
          {/* Al cambiar de hilo no puede quedar pendiente la salida del estado vacío entre dos lecturas IPC. */}
          <AnimatePresence key={thread?.id ?? 'opening'} initial={false}>
            {isEmpty ? (
              <motion.div key="empty" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, transition: { duration: 0.15 } }}>
                {empty}
              </motion.div>
            ) : (
              <motion.div data-chat-thread={thread?.id} key={thread?.id ?? 'thread'} className={cx('flex flex-col', gapClassName)} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.2 }}>
                {messages.map(m => {
                  if (m.id !== liveId && isBlankReply(m)) return null
                  const canAsk = !isDeviceDemo(api.remote) && threadId !== UPDATES_THREAD && m.id !== liveId && !m.failed && !m.interrupted && !m.origin && !m.turnRootID &&
                    !!m.text.trim() && (m.role === 'assistant' || (busy.busy && m.id === lastUser && !m.context?.blockID))
                  const children = branches.get(m.id)
                  return (
                    <div key={m.id} className="min-w-0">
                      <Message
                        m={m}
                        threadId={thread!.id}
                        streaming={m.id === liveId}
                        label={m.id === liveId ? busy.label : undefined}
                        language={language}
                        onRetry={m.id === retryableId ? handleRetry : undefined}
                      />
                      {(canAsk || children) && (
                        <div className={cx('mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 t-ui', m.role === 'user' ? 'justify-end' : 'pl-8')}>
                          {canAsk && <AsideButton m={m} threadId={thread!.id} open={setAside} />}
                          {onOpenAt && children?.map(child => (
                            <button key={child.id} type="button" className="flex min-h-7 min-w-0 max-w-full items-center gap-1.5 rounded-lg px-1 text-accent-text hover:underline" onClick={() => onOpenAt(child.id)}>
                              <Icon name="arrow-up-right" size={14} /><span className="truncate">{child.title}</span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )
                })}
                <AnimatePresence initial={false}>
                  {pendingSince && <PendingReply key="pending" since={pendingSince} label={busy.label} />}
                </AnimatePresence>
                <AnimatePresence initial={false}>
                  {queued.map((m) => (
                    <QueuedMessage key={m.id} m={m} onCancel={() => onCancelQueued(m.id)} />
                  ))}
                </AnimatePresence>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
      {/* subiste a leer (o la respuesta sigue debajo de tu pregunta): volver al final (con un punto de sol si Aula sigue
          escribiendo), pegado a la esquina de la caja */}
      <div className={cx('pointer-events-none absolute inset-x-0 bottom-0 z-10 mx-auto flex w-full justify-end', jumpClassName)}>
        <AnimatePresence>
          {(!stuck || held) && !isEmpty && (
            <motion.button
              key="jump"
              type="button"
              onClick={() => toBottom()}
              className="pointer-events-auto mb-2 mr-3 flex h-7 items-center gap-1.5 rounded-full border-[0.5px] border-line bg-raised pl-2 pr-2.5 t-ui text-text2 shadow-[var(--e2)] hover:text-text"
              initial={{ opacity: 0, y: 6, scale: 0.94 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 6, scale: 0.94 }}
              transition={spring.snappy}
              data-testid="chat-jump"
            >
              {liveId || pendingSince ? <span className="h-1.5 w-1.5 rounded-full bg-sun" aria-hidden /> : null}
              <Icon name="arrow-down" size={13} />
              {liveId || pendingSince ? t('jumpLive') : t('jump')}
            </motion.button>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}

/** Una tarjeta o ilustración sin texto explicativo no ofrece una pregunta sobre un pasaje vacío. */
const AsideButton = memo(function AsideButton({ m, threadId, open }: { m: AssistantMessage; threadId: string; open: (target: AsideTarget) => void }) {
  const { t } = useTranslation('chat')
  const parts = useMemo(() => asidePassages(m), [m])
  if (!parts.length) return null
  return (
    <button type="button" aria-haspopup="dialog"
      className="flex min-h-7 items-center gap-1.5 rounded-lg px-1 text-text3 hover:bg-fill1 hover:text-text phone:min-h-10"
      onClick={() => open({ threadId, messageId: m.id, parts })}>
      <Icon name="chat" size={14} />{t('aside.title')}
    </button>
  )
})

/** Una respuesta de Aula que terminó sin nada (p. ej. un intento que falló antes de escribir): no se enseña una «Aula» vacía. */
export function isBlankReply(m: AssistantMessage): boolean {
  return m.role === 'assistant' && !m.failed && !m.interrupted && !m.text.trim() && !m.cards.length && !m.steps.length && !m.notices.length
}
