import { describe, expect, it, vi } from 'vitest'
import { rentalEstimate } from '@shared/ai/rentedGPU'
import { remoteCall } from '../remote/policy'
import { RentalSession } from './rentalSession'
import type { FetchFn } from './http/options'

const id = 'd041608b-5a4b-4056-a824-dd6a93d84f15'
const token = 'gf_live_' + 'x'.repeat(24)
const account = { email: 'private@example.test', verified: true, balance_eur: 123, ssh_key_set: true, active_instances: 1, max_active_instances: 4 }
const running = { id: 42, status: 'running', gpu_name: 'RTX 3090', gpu_count: 2, template: 'chat', price_eur_hour: 0.75, cost_eur: 0.45, traffic_eur: 0.02 }
const stopped = { ...running, status: 'stopped' }
const list = { instances: [running] }

function fixture(...responses: unknown[]) {
  const fetch = vi.fn<FetchFn>(async () => {
    const value = responses.shift()
    if (value instanceof Error) throw value
    return value instanceof Response ? value : Response.json(value)
  })
  const session = new RentalSession(fetch)
  return { fetch, session, posts: () => fetch.mock.calls.filter(([, init]) => init?.method === 'POST') }
}

describe('sesión local de VRAMfarm', () => {
  it('presupuesta el servidor entero con un mínimo de 15 minutos', () => {
    expect(rentalEstimate(1.2, 10)).toBeCloseTo(0.30)
    expect(rentalEstimate(1.2, 45)).toBeCloseTo(0.90)
    expect(rentalEstimate(1.2, 60.1)).toBeCloseTo(1.22)
  })

  it('rechaza el control remoto incluso desde un teléfono propietario o con permiso de IA', () => {
    for (const method of ['ai.rentalConnect', 'ai.rentalRefresh', 'ai.rentalTunnel', 'ai.rentalStop', 'ai.rentalDisconnect']) {
      for (const opts of [{}, { manageAI: true }, { owner: true }]) expect(remoteCall(method, {}, opts).verdict).toBe('deny')
    }
  })

  it('solo pide la cuenta y la lista al origen fijo y proyecta datos no sensibles', async () => {
    const { session, fetch } = fixture(account, { instances: [
      { id: 41, status: 'stopped' },
      { ...running, access: { ssh: { command: 'private' }, jupyter: 'private' }, error: token },
      { id: 43, status: 'bad', gpu: token, template: token, cost_eur: '0.02' }
    ] })
    const result = await session.connect(id, token)
    expect(result).toMatchObject({ verified: true, sshKeySet: true, balanceEUR: 123, active: 1, limit: 4 })
    expect(result.instances[0]).toMatchObject({ id: 42, status: 'running', gpu: 'RTX 3090', cards: 2, hourlyEUR: 0.75, chargedEUR: 0.45, trafficEUR: 0.02 })
    expect(result.instances[1]).toMatchObject({ id: 43, status: 'unknown', chargedEUR: undefined })
    expect(JSON.stringify(result)).not.toMatch(/private|gf_live_/)
    expect(fetch.mock.calls.map(([url]) => url)).toEqual(['https://vramfarm.com/api/account', 'https://vramfarm.com/api/instances'])
    for (const [, init] of fetch.mock.calls) expect(init).toMatchObject({
      method: 'GET', credentials: 'omit', redirect: 'error', headers: { Authorization: 'Bearer ' + token }
    })
    session.disconnect(id)
    await expect(session.refresh(id)).rejects.toThrow()
    expect(fetch).toHaveBeenCalledTimes(2)
  })

  it('descarta los errores y respuestas peligrosas sin guardarlos en la sesión', async () => {
    const { session, fetch } = fixture(Response.json({ error: token }, { status: 401 }), account, { instances: [running, running] })
    await expect(session.connect(id, token + '\ninvalid')).rejects.toMatchObject({ code: 'rental_auth' })
    expect(fetch).not.toHaveBeenCalled()
    await expect(session.connect(id, token)).rejects.toMatchObject({ code: 'rental_auth', message: 'VRAMfarm' })
    await expect(session.connect(id, token)).rejects.toMatchObject({ code: 'rental_unavailable' })
    await expect(session.refresh(id)).rejects.toThrow()
    expect(fetch).toHaveBeenCalledTimes(3)
  })

  it('exige el ID conocido y la confirmación local, sin enviar siquiera la parada si ya se detuvo', async () => {
    const { session, posts } = fixture(account, list, stopped)
    await session.connect(id, token)
    const confirm = vi.fn(async () => false)
    expect(await session.stop(id, 1, confirm)).toEqual({ state: 'unconfirmed' })
    expect(confirm).not.toHaveBeenCalled()
    expect(await session.stop(id, 42, confirm)).toEqual({ state: 'cancelled' })
    expect(confirm).toHaveBeenCalledWith(42)
    expect(await session.stop(id, 42, async () => true)).toMatchObject({ state: 'checked', instance: { status: 'stopped' } })
    expect(posts()).toHaveLength(0)
  })

  it('no duplica la orden si hay dos clics o si se pierde la respuesta y comprueba el mismo ID', async () => {
    const { session, posts, fetch } = fixture(account, list, running, new Error(token), stopped)
    await session.connect(id, token)
    const first = session.stop(id, 42, async () => true)
    await expect(session.stop(id, 42, async () => true)).rejects.toThrow()
    expect(await first).toMatchObject({ state: 'checked', instance: { id: 42, status: 'stopped' } })
    expect(posts()).toEqual([['https://vramfarm.com/api/instances/stop', expect.objectContaining({
      redirect: 'error', credentials: 'omit', body: '{"id":42}', headers: expect.objectContaining({ Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' })
    })]])
    expect(fetch.mock.calls.at(-1)?.[0]).toBe('https://vramfarm.com/api/instances/42')
  })

  it.each([new Error('offline'), { ...stopped, id: 41 }, new Response(null, { status: 404 })])('no equipara un POST aceptado a facturación detenida (%#)', async (result) => {
    const { session, posts } = fixture(account, list, running, { ok: true }, result)
    await session.connect(id, token)
    expect(await session.stop(id, 42, async () => true)).toEqual({ state: 'unconfirmed' })
    expect(posts()).toHaveLength(1)
  })

  it('muestra running si el proveedor no ha terminado y conserva la sesión para consultar de nuevo', async () => {
    const { session } = fixture(account, list, running, { ok: true }, running, { ...account, active_instances: 0 }, { instances: [stopped] })
    await session.connect(id, token)
    expect(await session.stop(id, 42, async () => true)).toMatchObject({ state: 'checked', instance: { status: 'running' } })
    expect(await session.refresh(id)).toMatchObject({ active: 0, instances: [{ status: 'stopped' }] })
  })

  it('solo extrae el puerto para una instancia Chat en marcha en la pasarela documentada', async () => {
    const ssh = { host: 'vramfarm.com', user: 'root', port: 31001, command: 'private' }
    const data = { ...running, access: { ssh, app: 'private-url' } }
    const { session } = fixture(account, list, data, { ...data, id: 77 }, { ...data, template: 'custom' },
      { ...data, access: { ssh: { ...ssh, host: 'other.example' } } }, { ...data, access: { ssh: { ...ssh, port: 'invalid' } } })
    await session.connect(id, token)
    expect(await session.tunnel(id, 42)).toEqual({ sshPort: 31001 })
    for (let n = 0; n < 4; n++) await expect(session.tunnel(id, 42)).rejects.toThrow()
  })

  it('anula una confirmación pendiente cuando se cierra la sección', async () => {
    const { session, fetch } = fixture(account, list, running)
    await session.connect(id, token)
    const result = await session.stop(id, 42, async () => { session.disconnect(id); return true })
    expect(result.state).toBe('unconfirmed')
    expect(fetch).toHaveBeenCalledTimes(2)
  })
})
