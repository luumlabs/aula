// IPC de la búsqueda en toda la biblioteca (paleta ⌘K). La lógica vive en src/main/services/search/library.ts.
import { handle } from '../rpc'
import { invalidArgs } from '@main/services/errors'
import { log } from '@main/services/log'
import { librarySearch } from '@main/services/search'
import { getSettings, onSettingsChange } from '@main/services/settings'
import { imagePage, selectable } from '@main/services/pipeline/publicMaterials'
import { LiveWebAccess } from '@main/services/tools/web'
import { SEARCH_SOURCES, LIBRARY_SEARCH_MAX } from '@shared/ipc/search'

/** Tras arrancar, se indexa la biblioteca poco a poco para que la primera búsqueda ya sea rápida. */
const WARM_DELAY_MS = 8_000

export function register(): void {
  const pending = new Map<string, AbortController>()
  onSettingsChange(next => {
    if (!next.data.webSearch) for (const controller of pending.values()) controller.abort()
  })
  handle('search.cancel', args => {
    if (typeof args?.key === 'string') pending.get(args.key)?.abort()
  })
  handle('search.public', async args => {
    if (!args || typeof args.query !== 'string' || (args.source !== 'images' && !SEARCH_SOURCES.includes(args.source)) ||
        !['expanded', 'duck'].includes(args.index) || typeof args.key !== 'string' || !/^[a-zA-Z0-9-]{16,64}$/.test(args.key)) return { results: [], issue: 'invalid' }
    if (!getSettings().data.webSearch) return { results: [], issue: 'disabled' }
    if (pending.has(args.key) || pending.size >= 4) return { results: [], issue: 'limit' }
    const ctl = new AbortController()
    pending.set(args.key, ctl)
    try {
      const web = new LiveWebAccess({ index: () => getSettings().data.webSearch ? args.index : 'disabled' })
      if (args.source === 'images') return await imagePage(web, args.query, ctl.signal)
      const page = await web.discover(args.query, args.source, 7, ctl.signal)
      return args.course === true ? selectable(page) : page
    } catch {
      return { results: [], issue: 'unavailable' }
    } finally {
      pending.delete(args.key)
    }
  })
  handle('search.query', (args) => {
    if (!args || typeof args !== 'object' || typeof args.q !== 'string') throw invalidArgs('Búsqueda no válida')
    const limit = args.limit === undefined ? undefined : Number(args.limit)
    if (limit !== undefined && (!Number.isInteger(limit) || limit < 1 || limit > LIBRARY_SEARCH_MAX)) throw invalidArgs('Límite no válido')
    return librarySearch().query(args.q.slice(0, 200), limit === undefined ? {} : { limit })
  })
  const t = setTimeout(() => void librarySearch().warm().catch((err: unknown) => log.warn('search: no se pudo preparar la búsqueda', err)), WARM_DELAY_MS)
  t.unref?.()
}
