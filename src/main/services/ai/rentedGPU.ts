import { tunnelBaseURL, type RentalCatalog, type RentalOffer } from '@shared/ai/rentedGPU'
import { arr, obj, str } from './core/json'
import { defaultHTTPOptions, type HTTPOptions } from './http/options'
import { requestData } from './http/requester'

const CATALOG = 'https://vramfarm.com/api/offer-types'

async function getJSON(url: string, overrides: Partial<HTTPOptions>): Promise<unknown> {
  const response = await requestData(url, { method: 'GET', credentials: 'omit', headers: { Accept: 'application/json' } },
    defaultHTTPOptions({ maxRetries: 0, ...overrides }), { provider: 'VRAMfarm', model: '' }, 8)
  return JSON.parse(new TextDecoder().decode(response.body))
}

function natural(n: unknown, min: number): n is number {
  return typeof n === 'number' && Number.isSafeInteger(n) && n >= min
}

export async function rentalCatalog(overrides: Partial<HTTPOptions> = {}): Promise<RentalCatalog> {
  const data = obj(await getJSON(CATALOG, overrides))
  if (!data || typeof data.live !== 'boolean' || !natural(data.updated, 1) || Number.isNaN(new Date(data.updated).getTime()) || !Array.isArray(data.types)) throw new Error('Invalid GPU catalog')
  const offers: RentalOffer[] = []
  if (data.live) {
    for (const item of data.types) {
      const v = obj(item)
      if (!v || typeof v.gpu_name !== 'string' || !v.gpu_name.trim() || v.gpu_name.length > 120 ||
        !natural(v.num_gpus, 1) || !natural(v.vram, 1) || !natural(v.available, 0) ||
        typeof v.price !== 'number' || !Number.isFinite(v.price) || v.price < 0) throw new Error('Invalid GPU offer')
      offers.push({ gpu: v.gpu_name, cards: v.num_gpus, vramPerCard: v.vram, hourlyEUR: v.price, available: v.available })
    }
  }
  return { live: data.live, updated: data.updated, offers: offers.sort((a, b) => a.hourlyEUR - b.hourlyEUR) }
}

/** Read only advertised model IDs over an already-open tunnel. No completions, uploads or billing actions. */
export async function tunnelModels(port: number, overrides: Partial<HTTPOptions> = {}): Promise<string[]> {
  const payload = obj(await getJSON(tunnelBaseURL(port) + '/models', overrides))
  const models = arr(payload?.data)
  if (!models) throw new Error('Invalid model catalog')
  const ids = models.map((m) => str(obj(m)?.id)?.trim()).filter((id): id is string => !!id && id.length <= 500 && !/\p{Cc}/u.test(id))
  return [...new Set(ids)].sort()
}
