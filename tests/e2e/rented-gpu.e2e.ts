import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { rmSync } from 'node:fs'
import { test, expect } from 'playwright/test'
import { go, launch } from './helpers'

test('browses public GPU offers on demand and connects a model through an existing tunnel', async () => {
  const requests: string[] = []
  const server = createServer((req, res) => {
    requests.push(req.method + ' ' + req.url)
    res.writeHead(req.url === '/v1/models' ? 200 : 404, { 'content-type': 'application/json' })
    res.end(JSON.stringify({ data: [{ id: 'fixture-model' }] }))
  })
  await new Promise<void>((ok) => server.listen(0, '127.0.0.1', ok))
  const port = (server.address() as AddressInfo).port
  const { app, page, home } = await launch({ env: { AULA_FAKE_AI: '0' } })
  let firstClosed = false
  let reopened: Awaited<ReturnType<typeof launch>> | undefined
  try {
    await app.evaluate(() => {
      const realFetch = globalThis.fetch
      const state = globalThis as typeof globalThis & { catalogReads: number }
      state.catalogReads = 0
      globalThis.fetch = (input, init) => {
        if (String(input) !== 'https://vramfarm.com/api/offer-types') return realFetch(input, init)
        state.catalogReads++
        if (state.catalogReads === 1) return Promise.resolve(new Response(null, { status: 502 }))
        return Promise.resolve(Response.json({ live: true, updated: 1700000000000, types: [
          { gpu_name: 'RTX 3090', num_gpus: 2, vram: 24, price: 0.45, available: 3 }
        ] }))
      }
    })
    await go(page, { name: 'settings', section: 'ai' })
    await page.getByRole('button', { name: /GPU alquilada|Rented GPU/i }).click()
    expect(await app.evaluate(() => (globalThis as typeof globalThis & { catalogReads: number }).catalogReads)).toBe(0)
    await page.getByRole('button', { name: /Ver ofertas de GPU|Show GPU offers/i }).click()
    await expect(page.getByRole('alert').filter({ hasText: /catálogo de GPU|GPU catalog/i })).toBeVisible()
    await page.getByRole('button', { name: /Actualizar ofertas|Refresh offers/i }).click()
    const row = page.getByRole('listitem').filter({ hasText: 'RTX 3090' })
    await expect(row).toContainText('2 × RTX 3090')
    await expect(row).toContainText(/0[.,]45/)
    await expect(row).toContainText(/24 GB/)
    await expect(row).toContainText(/(?:available|disponibles): 3/i)
    await page.getByRole('spinbutton', { name: /Puerto local del túnel|Local tunnel port/i }).fill(String(port))
    await page.getByRole('button', { name: /Buscar modelos por el túnel|Find models through the tunnel/i }).click()
    await expect(page.getByText('fixture-model', { exact: true })).toBeVisible()
    expect(requests).toEqual(['GET /v1/models'])
    await page.getByRole('button', { name: /Usar este modelo remoto|Use this remote model/i }).click()
    await expect(page.getByRole('status').filter({ hasText: /(?:activo|model): fixture-model/i })).toBeVisible()
    await app.close()
    firstClosed = true
    reopened = await launch({ home, env: { AULA_FAKE_AI: '0' } })
    await go(reopened.page, { name: 'settings', section: 'ai' })
    await expect(reopened.page.getByRole('status').filter({ hasText: /(?:activo|model): fixture-model/i })).toBeVisible()
    const info = await reopened.page.evaluate(async () => {
      const bridge = (globalThis as unknown as { aula: { invoke(m: string): Promise<{ value: { id: string; billing: string; active: boolean }[] }> } }).aula
      return (await bridge.invoke('ai.providers')).value.find((p) => p.id === 'custom-vramfarm-tunnel')
    })
    expect(info).toMatchObject({ billing: 'rental', active: true })
    const access = await reopened.page.evaluate(async () => {
      const bridge = (globalThis as unknown as { aula: { invoke(m: string, args?: unknown): Promise<{ value: unknown }> } }).aula
      const host = (await bridge.invoke('remote.setEnabled', { enabled: true })).value as { localURL: string }
      const pair = (await bridge.invoke('remote.startPairing')).value as { pairing: { code: string } }
      return { port: new URL(host.localURL).port, code: pair.pairing.code }
    })
    const origin = 'http://127.0.0.1:' + access.port
    const pairResponse = await fetch(origin + '/pair/complete', { method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ code: access.code, name: 'Test device', platform: 'iphone' }) })
    const device = await pairResponse.json() as { ok: boolean; token: string }
    expect(device.ok).toBe(true)
    const call = async (method: string) => (await fetch(origin + '/rpc', { method: 'POST', headers: {
      'content-type': 'application/json', authorization: 'Bearer ' + device.token
    }, body: JSON.stringify({ method }) })).json()
    expect(await call('ai.consent')).toMatchObject({ ok: true, value: { needed: true, recipients: [{ name: 'VRAMfarm', uses: ['answers'] }] } })
    expect(await call('ai.choices')).toMatchObject({ ok: true, value: expect.arrayContaining([expect.objectContaining({ label: 'VRAMfarm', billing: 'rental' })]) })
    expect(await call('ai.tunnelModels')).toMatchObject({ ok: false })
  } finally {
    await reopened?.app.close()
    if (!firstClosed) await app.close().catch(() => undefined)
    await new Promise<void>((resolve) => { server.close(() => resolve()); server.closeAllConnections() })
    rmSync(home, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 })
  }
})
