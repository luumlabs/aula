import { useEffect, type RefObject } from 'react'
import { useTranslation } from 'react-i18next'
import type { AssistantThread } from '@shared/assistant/types'
import { toast } from '@renderer/design'
import { REVEAL_MESSAGE } from './scroll'

export interface ChatTarget {
  threadId: string
  messageId: string
}

/** El hilo anterior puede seguir visible durante la salida animada. Una rama puede compartir el ID del mensaje. */
export function useMessageJump(root: RefObject<HTMLElement | null>, thread: AssistantThread | null, target: ChatTarget | null) {
  const { t } = useTranslation('chat')
  const ready = !!target && target.threadId === thread?.id
  const exists = ready && thread?.messages.some((m) => m.id === target.messageId)
  useEffect(() => {
    const parent = root.current
    if (!parent || !ready || !target) return
    if (!exists) { toast.error(t('history.changed')); return }
    let node: HTMLElement | null = null
    let frame = 0
    const selector = '[data-chat-thread="' + CSS.escape(target.threadId) + '"] [data-message-id="' + CSS.escape(target.messageId) + '"]'
    const find = () => {
      node = parent.querySelector<HTMLElement>(selector)
      if (!node) return
      observer.disconnect()
      clearTimeout(timeout)
      frame = requestAnimationFrame(() => {
        if (!node?.isConnected) return
        node.dispatchEvent(new Event(REVEAL_MESSAGE, { bubbles: true }))
        node.dataset.chatTarget = 'true'
        node.tabIndex = -1
        node.focus({ preventScroll: true })
        node.scrollIntoView({ block: 'start', behavior: 'instant' })
      })
    }
    const observer = new MutationObserver(find)
    const timeout = setTimeout(() => { observer.disconnect(); toast.error(t('history.changed')) }, 4000)
    observer.observe(parent, { subtree: true, childList: true })
    find()
    return () => {
      cancelAnimationFrame(frame)
      clearTimeout(timeout)
      observer.disconnect()
      if (node) { delete node.dataset.chatTarget; node.removeAttribute('tabindex') }
    }
  }, [root, ready, exists, target, t])
}
