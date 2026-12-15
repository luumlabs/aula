/** A saved SSH tunnel uses its own provider so a loopback socket retains its remote recipient and hourly billing. */
export const VRAMFARM_TUNNEL_ID = 'custom-vramfarm-tunnel'

export function tunnelBaseURL(port: number): string {
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('Invalid tunnel port')
  return `http://127.0.0.1:${port}/v1`
}

export function isVRAMfarmTunnel(p: { id: string; baseURL?: string }): boolean {
  return p.id === VRAMFARM_TUNNEL_ID && /^http:\/\/127\.0\.0\.1(?::\d+)?\/v1$/.test(p.baseURL ?? '')
}

export interface RentalOffer {
  gpu: string
  cards: number
  vramPerCard: number
  hourlyEUR: number
  available: number
}

export interface RentalModelPlan {
  id: string
  label: string
  weightsBytes: number
  contexts: { tokens: number; kvBytes: number; minimumVRAMBytes: number }[]
}

export interface RentalCatalog {
  /** Los hosts anteriores al filtro de modelos solo devuelven las ofertas. */
  models?: RentalModelPlan[]
  live: boolean
  updated: number
  offers: RentalOffer[]
}

/** El proveedor declara GB por tarjeta y el precio por el servidor completo. No se suman las tarjetas. */
export function matchingRentalOffers(offers: RentalOffer[], minimumVRAMBytes: number, hourlyLimit: number | null): RentalOffer[] {
  return offers.filter((offer) => offer.available > 0 && offer.vramPerCard * 1e9 >= minimumVRAMBytes &&
    (hourlyLimit === null || offer.hourlyEUR <= hourlyLimit)).sort((a, b) => a.hourlyEUR - b.hourlyEUR)
}

/** Estimación por el servidor completo. El proveedor factura por minuto, con un mínimo de 15. */
export function rentalEstimate(hourlyEUR: number, minutes: number): number {
  return hourlyEUR * Math.max(15, Math.ceil(minutes)) / 60
}

export interface RentalInstance {
  id: number
  status: 'provisioning' | 'running' | 'stopped' | 'unknown'
  gpu?: string
  cards?: number
  template?: string
  hourlyEUR?: number
  chargedEUR?: number
  trafficEUR?: number
}

export function supportsChatTunnel(row: RentalInstance): boolean {
  return row.status === 'running' && (row.template === 'chat' || row.template === 'chat-pro' || row.template === 'chat-mimo')
}

export interface RentalOverview {
  verified: boolean
  sshKeySet: boolean
  balanceEUR: number
  active: number
  limit: number
  instances: RentalInstance[]
  checked: number
}

export type RentalStopResult =
  | { state: 'cancelled' | 'unconfirmed' }
  | { state: 'checked'; instance: RentalInstance }

export const RENTAL_LOAD_CONTEXTS = [4096, 8192, 16_384, 32_768, 65_536, 131_072] as const

export interface TunnelModelState {
  loaded: boolean
  vramBytes?: number
  context?: number
  quantization?: string
}

export type TunnelModelAction =
  | { action: 'inspect' | 'unload'; port: number; model: string }
  | { action: 'load'; port: number; model: string; context?: number }
