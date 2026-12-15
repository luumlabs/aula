/** Cada página solo lleva pasajes breves. Los mensajes, herramientas y adjuntos completos se quedan en el host. */
export const CHAT_HISTORY_PAGE = 24
export const CHAT_HISTORY_QUERY = 120

export interface ChatHistoryLine {
  role: 'user' | 'assistant'
  text: string
}

export interface ChatHistoryHit {
  threadId: string
  /** Sin ancla si coincide únicamente el título. */
  messageId?: string
  /** En las coincidencias de mensaje, el título ya depurado y la fecha del propio mensaje. */
  threadTitle?: string
  date?: string
  role: ChatHistoryLine['role'] | 'title'
  before: string
  match: string
  after: string
  previous?: ChatHistoryLine
  next?: ChatHistoryLine
}

export interface ChatHistoryPage {
  hits: ChatHistoryHit[]
  more: boolean
}
