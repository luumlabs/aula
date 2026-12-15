import { supportsChatTunnel, type RentalInstance, type RentalOverview, type RentalStopResult } from '@shared/ai/rentedGPU'
import { AulaError } from '../errors'
import { obj, tryParseJSON } from './core/json'
import { AIError } from './errors'
import { defaultHTTPOptions, type FetchFn } from './http/options'
import { requestData } from './http/requester'

interface Session {
  id: string
  token: string
  controller: AbortController
  instances: RentalInstance[]
  busy: boolean
}

function failure(code = 'rental_unavailable'): AulaError {
  // Ningún texto de la cuenta, enlace de acceso o error bruto llega al IPC ni al registro.
  return new AulaError(code, 'VRAMfarm')
}

function label(value: unknown): string | undefined {
  if (typeof value === 'string' && /^[a-zA-Z0-9][a-zA-Z0-9 ._()+-]{0,95}$/.test(value) && !/gf_live_/i.test(value)) return value
}

function natural(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0
}

function amount(value: unknown): number | undefined {
  if (typeof value === 'number' && Number.isFinite(value) && value >= 0) return value
}

function instance(value: unknown): RentalInstance {
  const row = obj(value)
  if (!row || !natural(row.id) || !row.id) throw failure()
  const status = row.status
  return {
    id: row.id,
    status: status === 'running' || status === 'provisioning' || status === 'stopped' ? status : 'unknown',
    gpu: label(row.gpu_name) ?? label(row.gpu),
    cards: natural(row.gpu_count) && row.gpu_count > 0 ? row.gpu_count : undefined,
    template: label(row.template),
    hourlyEUR: amount(row.price_eur_hour),
    chargedEUR: amount(row.cost_eur),
    trafficEUR: amount(row.traffic_eur)
  }
}

function active(row: RentalInstance): boolean {
  return row.status === 'running' || row.status === 'provisioning'
}

/** Una sesión por ventana. El token nunca se guarda en ajustes ni se usa para inferencia. */
export class RentalSession {
  private current?: Session

  constructor(private readonly fetch?: FetchFn) {}

  private async request(session: Session, path: '/account' | '/instances' | `/instances/${number}` | '/instances/stop', id?: number) {
    if (this.current !== session || session.controller.signal.aborted) throw failure()
    const headers: Record<string, string> = { Accept: 'application/json', Authorization: 'Bearer ' + session.token }
    const init: RequestInit = { method: 'GET', credentials: 'omit', headers }
    if (path === '/instances/stop') {
      headers['Content-Type'] = 'application/json'
      init.method = 'POST'
      init.body = JSON.stringify({ id })
    }
    try {
      const options = defaultHTTPOptions({ maxRetries: 0, ...(this.fetch ? { fetch: this.fetch } : {}) })
      const response = await requestData('https://vramfarm.com/api' + path, init, options,
        { provider: 'VRAMfarm', model: '', secrets: [session.token] }, 10, session.controller.signal)
      if (this.current !== session) throw failure()
      return obj(tryParseJSON(new TextDecoder().decode(response.body)))
    } catch (err) {
      if (err instanceof AIError && err.status === 401) throw failure('rental_auth')
      if (err instanceof AIError && err.status === 429) throw failure('rental_limit')
      throw failure()
    }
  }

  async connect(id: string, token: string): Promise<RentalOverview> {
    if (typeof id !== 'string' || !/^[a-f\d-]{36}$/i.test(id) ||
        typeof token !== 'string' || !/^gf_live_[a-zA-Z0-9._~-]{8,500}$/.test(token)) throw failure('rental_auth')
    this.disconnect()
    const session: Session = { id, token, controller: new AbortController(), busy: false, instances: [] }
    this.current = session
    try {
      return await this.refresh(id)
    } catch (err) {
      if (this.current === session) this.disconnect()
      throw err
    }
  }

  disconnect(id?: string): void {
    const session = this.current
    if (!session || (id !== undefined && session.id !== id)) return
    this.current = undefined
    session.token = ''
    session.controller.abort()
  }

  private lock(id: string): Session {
    const session = this.current
    if (!session || session.id !== id || session.busy) throw failure()
    session.busy = true
    return session
  }

  async refresh(id: string): Promise<RentalOverview> {
    const session = this.lock(id)
    try {
      const account = await this.request(session, '/account')
      if (!account || typeof account.verified !== 'boolean' || typeof account.ssh_key_set !== 'boolean' ||
          typeof account.balance_eur !== 'number' || !Number.isFinite(account.balance_eur) ||
          !natural(account.active_instances) || !natural(account.max_active_instances)) throw failure()
      const list = await this.request(session, '/instances')
      if (!Array.isArray(list?.instances)) throw failure()
      const instances = list.instances.map(instance)
      if (new Set(instances.map((s) => s.id)).size !== instances.length) throw failure()
      session.instances = instances.sort((a, b) => Number(active(b)) - Number(active(a)) || b.id - a.id)
      return {
        verified: account.verified,
        sshKeySet: account.ssh_key_set,
        balanceEUR: account.balance_eur,
        active: account.active_instances,
        limit: account.max_active_instances,
        instances: session.instances,
        checked: Date.now()
      }
    } finally {
      session.busy = false
    }
  }

  async tunnel(sessionId: string, id: number): Promise<{ sshPort: number }> {
    const session = this.lock(sessionId)
    try {
      if (!session.instances.some((row) => row.id === id && supportsChatTunnel(row))) throw failure()
      const data = await this.request(session, `/instances/${id}`)
      const row = instance(data)
      const ssh = obj(obj(data?.access)?.ssh)
      // Solo se devuelve el puerto de la pasarela documentada. Nunca un comando, credencial ni host arbitrario.
      if (row.id !== id || !supportsChatTunnel(row) || ssh?.host !== 'vramfarm.com' || ssh.user !== 'root' ||
          !natural(ssh.port) || ssh.port < 1 || ssh.port > 65535) throw failure()
      return { sshPort: ssh.port }
    } finally {
      session.busy = false
    }
  }

  async stop(sessionId: string, id: number, confirm: (id: number) => Promise<boolean>): Promise<RentalStopResult> {
    const session = this.lock(sessionId)
    try {
      const row = session.instances.find((s) => s.id === id)
      if (!row || !active(row)) throw failure()
      const check = async () => {
        const current = instance(await this.request(session, `/instances/${id}`))
        if (current.id !== id) throw failure()
        session.instances = session.instances.map((s) => s.id === id ? current : s)
        return current
      }
      if (!await confirm(id)) return { state: 'cancelled' }
      const before = await check()
      if (!active(before)) return { state: 'checked', instance: before }
      // Incluso si la respuesta se perdió, comprobar ese mismo ID. Nunca repetir un POST.
      await this.request(session, '/instances/stop', id).catch(() => undefined)
      return { state: 'checked', instance: await check() }
    } catch {
      return { state: 'unconfirmed' }
    } finally {
      session.busy = false
    }
  }
}
