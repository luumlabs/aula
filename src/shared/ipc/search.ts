// Búsqueda en toda la biblioteca (⌘K): lecciones, ejercicios, glosario, fórmulas y materiales de todos los cursos (BM25).
// Lo implementa src/main/services/search/library.ts.

export type LibraryHitKind = 'lesson' | 'exercise' | 'glossary' | 'formula' | 'material'

export interface LibraryHit {
  /** Único en la lista («<curso>/<tipo>/<…>»). */
  id: string
  kind: LibraryHitKind
  courseID: string
  courseTitle: string
  /** Tema, término, fórmula o material. */
  title: string
  /** ≈ 200 caracteres alrededor de la coincidencia, con las coincidencias entre `**…**`. */
  snippet: string
  /** Lección o ejercicio: el tema al que pertenece. */
  skillID?: string
  /** Material: la fuente y su página. */
  sourceID?: string
  page?: number
  score: number
}

export interface LibrarySearchResult {
  hits: LibraryHit[]
  /** Cursos que aún se están indexando (la interfaz vuelve a preguntar en un momento). */
  pending: number
}

/** Límite de resultados que se pueden pedir. */
export const LIBRARY_SEARCH_MAX = 50

/** Solo búsqueda pública. La búsqueda local de la biblioteca nunca llama a este servicio. */
export const SEARCH_SOURCES = ['web', 'web_only', 'youtube', 'reddit', 'social', 'academic'] as const
export type SearchSource = (typeof SEARCH_SOURCES)[number]
export type SearchIndex = 'expanded' | 'duck'
export interface PublicHit {
  url: string
  title: string
  snippet: string
  kind: 'page' | 'video' | 'thread' | 'post' | 'paper' | 'image'
  selection?: string
  thumbnail?: string
  license?: string
  author?: string
  duration?: string
}
export interface SearchPage {
  results: PublicHit[]
  partial?: boolean
  issue?: 'unavailable' | 'limit' | 'private' | 'disabled' | 'invalid'
}

declare module './contract' {
  interface RpcMethods {
    /** Busca en todos los cursos. `q` vacía o de menos de 2 caracteres → sin resultados. */
    'search.query': { args: { q: string; limit?: number }; result: LibrarySearchResult }
    'search.public': { args: { query: string; source: SearchSource | 'images'; index: SearchIndex; key: string; course?: boolean }; result: SearchPage }
    'search.cancel': { args: { key: string }; result: void }
  }
}
export {}
