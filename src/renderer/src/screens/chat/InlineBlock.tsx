// La respuesta ya viene normalizada y validada por el mismo lector que usa el historial.
import { lazy, Suspense, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import type { ChatPart } from '@engine/assistant/parser'
import type { TutorContext } from '@shared/assistant/types'
import { Button, Card, Spinner } from '@renderer/design'
import { makeBlockContext } from '@renderer/blocks/types'
import { BlockBoundary } from '@renderer/blocks/UnknownBlock'
import { useChatActions } from './actions'

const SafeBlockView = lazy(() => import('../../blocks/BlockView').then((m) => ({ default: m.SafeBlockView })))
const SlideDeckView = lazy(() => import('../../blocks/visual/SlidesBlock').then((m) => ({ default: m.SlideDeckView })))

/** Contexto al marcar y preguntar sobre una figura que apareció dentro de una conversación (chat o tutor). */
export function chatFigureContext(packId: string | null, blockId: string, markedFigure?: TutorContext['markedFigure']): TutorContext {
  return {
    ...(packId ? { courseID: packId } : {}),
    screen: 'chat',
    blockID: blockId,
    ...(markedFigure ? { markedFigure } : {})
  }
}

export function InlineBlock({ part, packId, language, live = false }: { part: Exclude<ChatPart, { kind: 'markdown' }>; packId: string | null; language: string; live?: boolean }) {
  const { t } = useTranslation('chat')
  const actions = useChatActions()
  const ctx = useMemo(
    () =>
      makeBlockContext(packId, language, {
        mode: 'chat',
        onAskTutor:
          actions && !live
            ? (blockId, message, _from, markedFigure) => actions.ask(message, chatFigureContext(packId, blockId, markedFigure))
            : undefined
      }),
    [packId, language, actions, live]
  )
  if (part.kind === 'invalid') return (
    <Card padded="sm" className="my-3 t-ui text-text2">
      <details>
        <summary className="cursor-pointer">{t('block.invalid')}</summary>
        <pre className="mt-2 t-mono overflow-auto max-h-40">{part.raw}</pre>
      </details>
      {actions && !live && <Button size="sm" className="mt-2" onClick={() => actions.ask(t('block.retryRequest'))}>{t('block.retry')}</Button>}
    </Card>
  )
  return (
    <div className="my-3">
      <Suspense fallback={<div className="grid place-items-center h-24 text-text3"><Spinner /></div>}>
        {part.kind === 'slides' ? (
          <BlockBoundary title={t('block.invalid')} detail={t('block.retry')} compact>
            <SlideDeckView key={part.deck.id} deck={part.deck} ctx={ctx} compact />
          </BlockBoundary>
        ) : <SafeBlockView block={part.block} ctx={ctx} />}
      </Suspense>
    </div>
  )
}
