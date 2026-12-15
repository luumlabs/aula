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
    await expect(page.locator('code').filter({ hasText: 'ExitOnForwardFailure' })).toContainText(`127.0.0.1:${port}:127.0.0.1:11434`)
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

test('filters public rental offers by quantization, context, per-card VRAM and hourly price', async () => {
  const { app, page, home } = await launch()
  try {
    await app.evaluate(() => {
      const state = globalThis as typeof globalThis & { offerReads: number }
      const realFetch = globalThis.fetch
      state.offerReads = 0
      globalThis.fetch = (url, init) => {
        if (String(url) !== 'https://vramfarm.com/api/offer-types') return realFetch(url, init)
        state.offerReads++
        return Promise.resolve(Response.json({ live: true, updated: 1700000000000, types: [
          { gpu_name: 'A100', num_gpus: 1, vram: 80, price: 2, available: 3 },
          { gpu_name: 'A40', num_gpus: 1, vram: 48, price: 0.8, available: 2 },
          { gpu_name: 'RTX 3090', num_gpus: 2, vram: 24, price: 0.45, available: 1 },
          { gpu_name: 'Cheap H100', num_gpus: 1, vram: 80, price: 0.1, available: 0 }
        ] }))
      }
    })
    await go(page, { name: 'settings', section: 'ai' })
    await page.getByRole('button', { name: /GPU alquilada|Rented GPU/i }).click()
    await page.getByRole('button', { name: /Ver ofertas de GPU|Show GPU offers/i }).click()
    const list = page.getByRole('list', { name: /Available GPU offers|Ofertas de GPU disponibles/i })
    const chooseModel = async (name: RegExp) => {
      await page.getByRole('button', { name: /Filtrar ofertas por modelo|Filter offers by GGUF/i }).click()
      await page.getByRole('option', { name }).click()
    }
    await expect(list.getByRole('listitem')).toHaveCount(4)
    await chooseModel(/Qwen4-35B-A3B · Q4_K_M/)
    const cheapest = /Lowest starting price|Menor precio inicial/i
    await expect(list.getByRole('listitem')).toHaveCount(2)
    await expect(list.getByText(cheapest).locator('..')).toContainText('A40')
    await chooseModel(/Qwen4-35B-A3B · Q8_0/)
    await expect(list.getByRole('listitem')).toHaveCount(1)
    await expect(list.getByText(cheapest).locator('..')).toContainText('A100')
    await chooseModel(/Qwen3\.8 27B/)
    await expect(list.getByText(cheapest).locator('..')).toContainText('2 × RTX 3090')
    await page.getByRole('button', { name: /Context per request|Contexto por petición/i }).click()
    await page.getByRole('option', { name: /131[., ]?072/ }).click()
    await expect(list.getByText(cheapest).locator('..')).toContainText('A40')
    const ceiling = page.getByRole('textbox', { name: /Maximum server price|Precio máximo del servidor/i })
    await ceiling.fill('0,70')
    await expect(page.getByRole('status').filter({ hasText: /No available server|Ningún servidor disponible/i })).toBeVisible()
    await ceiling.fill('0.80')
    await expect(list.getByRole('listitem')).toHaveCount(1)
    await expect(list).toContainText('A40')
    await chooseModel(/All GPU offers|Todas las ofertas de GPU/i)
    await expect(list.getByRole('listitem')).toHaveCount(4)
    expect(await app.evaluate(() => (globalThis as typeof globalThis & { offerReads: number }).offerReads)).toBe(1)
  } finally {
    await app.close()
    rmSync(home, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 })
  }
})

test('consulta cargos, pide confirmación nativa y exige que VRAMfarm confirme la parada del mismo ID', async () => {
  const { app, page, home } = await launch()
  try {
    await app.evaluate(({ dialog }) => {
      const state = globalThis as typeof globalThis & { rentalOps: string[] }
      state.rentalOps = []
      let stopped = false
      let confirmations = 0
      dialog.showMessageBox = (async (_win: unknown, box: { message: string; defaultId: number; cancelId: number }) => {
        if (!box.message.includes('#42') || box.defaultId !== 0 || box.cancelId !== 0) throw new Error('Unexpected confirmation')
        state.rentalOps.push('confirm')
        return { response: confirmations++ === 0 ? 0 : 1, checkboxChecked: false }
      }) as typeof dialog.showMessageBox
      globalThis.fetch = async (url, init) => {
        const target = new URL(String(url))
        if (target.origin !== 'https://vramfarm.com' || init?.redirect !== 'error' || init.credentials !== 'omit') throw new Error('Blocked')
        if (new Headers(init.headers).get('Authorization') !== 'Bearer gf_live_' + 'x'.repeat(24)) throw new Error('Unexpected auth')
        state.rentalOps.push(init.method + ' ' + target.pathname)
        const row = { id: 42, status: stopped ? 'stopped' : 'running', template: 'chat', gpu_name: 'A40', gpu_count: 1, price_eur_hour: 0.8,
          cost_eur: 2.35, traffic_eur: 0.01, access: { jupyter: 'private-link', ssh: { host: 'vramfarm.com', user: 'root', port: 31001, command: 'private-command' } } }
        switch (target.pathname) {
          case '/api/account': return Response.json({ email: 'private-email', balance_eur: 45, verified: true, ssh_key_set: true, active_instances: stopped ? 0 : 1, max_active_instances: 4 })
          case '/api/instances': return Response.json({ instances: [row] })
          case '/api/instances/42': return Response.json(row)
          case '/api/instances/stop':
            if (init.method !== 'POST' || init.body !== '{"id":42}') throw new Error('Unexpected stop')
            stopped = true
            throw new Error('Lost response')
          default: throw new Error('Blocked')
        }
      }
    })
    await go(page, { name: 'settings', section: 'ai' })
    await page.getByRole('button', { name: /GPU alquilada|Rented GPU/i }).click()
    await page.getByRole('button', { name: /Gestionar mis instancias|Manage my instances/i }).click()
    await page.getByLabel(/Token de API de VRAMfarm|VRAMfarm API token/i).fill('gf_live_' + 'x'.repeat(24))
    await page.getByRole('button', { name: /Consultar mis instancias|View my instances/i }).click()
    const list = page.getByRole('list', { name: /Mis instancias de VRAMfarm|My VRAMfarm instances/i })
    await expect(list).toContainText(/2[.,]35/)
    await list.getByRole('button', { name: /Preparar túnel #42|Prepare tunnel #42/i }).click()
    await expect(page.locator('code').filter({ hasText: '31001' })).toContainText('127.0.0.1:19434:127.0.0.1:11434 -p 31001 root@vramfarm.com')
    await expect(page.locator('body')).not.toContainText('private-')
    const stop = list.getByRole('button', { name: /Detener #42|Stop #42/i })
    await stop.click()
    await expect(stop).toBeEnabled()
    await stop.click()
    await expect(page.getByRole('status').filter({ hasText: /#42.*(detenida|stopped)/i })).toBeVisible()
    await expect(stop).toHaveCount(0)
    await expect(page.getByText(/1 de 4 servidores activos|1 of 4 servers active/i)).toHaveCount(0)
    await page.getByRole('button', { name: /Actualizar estado y costes|Refresh status and costs/i }).click()
    await expect(page.getByText(/0 de 4 servidores activos|0 of 4 servers active/i)).toBeVisible()
    await page.getByRole('button', { name: /^(Olvidar token|Forget token)$/i }).click()
    await expect(page.getByLabel(/Token de API de VRAMfarm|VRAMfarm API token/i)).toHaveValue('')
    expect(await app.evaluate(() => (globalThis as typeof globalThis & { rentalOps: string[] }).rentalOps)).toEqual([
      'GET /api/account', 'GET /api/instances', 'GET /api/instances/42', 'confirm', 'confirm', 'GET /api/instances/42', 'POST /api/instances/stop', 'GET /api/instances/42',
      'GET /api/account', 'GET /api/instances'
    ])
  } finally {
    await app.close()
    rmSync(home, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 })
  }
})

test('precarga y libera un modelo de Ollama a través del túnel y muestra su memoria real', async () => {
  const { app, page, home } = await launch()
  try {
    await app.evaluate(() => {
      const state = globalThis as typeof globalThis & { ollamaRequests: unknown[] }
      state.ollamaRequests = []
      let loaded = false
      globalThis.fetch = async (url, init) => {
        const target = new URL(String(url))
        if (target.origin !== 'http://127.0.0.1:19434' || init?.redirect !== 'error' || new Headers(init?.headers).has('Authorization')) throw new Error('Blocked')
        const model = { name: 'fixture:8b', details: { quantization_level: 'Q4_K_M' } }
        switch (target.pathname) {
          case '/v1/models': return Response.json({ data: [{ id: model.name }] })
          case '/api/tags': return Response.json({ models: [model] })
          case '/api/ps': return Response.json({ models: loaded ? [{ ...model, size_vram: 5_500_000_000, context_length: 8192 }] : [] })
          case '/api/generate': {
            const body = JSON.parse(String(init.body))
            state.ollamaRequests.push(body)
            loaded = body.keep_alive !== 0
            return Response.json({ done: true })
          }
          default: throw new Error('Blocked')
        }
      }
    })
    await go(page, { name: 'settings', section: 'ai' })
    await page.getByRole('button', { name: /GPU alquilada|Rented GPU/i }).click()
    await page.getByRole('button', { name: /Buscar modelos por el túnel|Find models through the tunnel/i }).click()
    await page.getByRole('button', { name: /Consultar memoria de Ollama|Check Ollama memory/i }).click()
    await page.getByRole('button', { name: /Contexto de la precarga|Preload context/i }).click()
    await page.getByRole('option', { name: /8[., ]?192/ }).click()
    await page.getByRole('button', { name: /Precargar modelo|Preload model/i }).click()
    await expect(page.getByRole('button', { name: /Consultar memoria de Ollama|Check Ollama memory/i })).toBeDisabled()
    await page.getByRole('button', { name: /Confirmar precarga|Confirm preload/i }).click()
    await expect(page.getByRole('status').filter({ hasText: /5[.,]5 GB.*VRAM/i })).toBeVisible()
    await page.getByRole('button', { name: /Liberar memoria del modelo|Free model memory/i }).click()
    await page.getByRole('button', { name: /Confirmar liberación|Confirm unload/i }).click()
    await expect(page.getByRole('status').filter({ hasText: /fuera de memoria|unloaded/i })).toBeVisible()
    expect(await app.evaluate(() => (globalThis as typeof globalThis & { ollamaRequests: unknown[] }).ollamaRequests)).toEqual([
      { model: 'fixture:8b', stream: false, keep_alive: '5m', options: { num_ctx: 8192 } },
      { model: 'fixture:8b', stream: false, keep_alive: 0 }
    ])
  } finally {
    await app.close()
    rmSync(home, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 })
  }
})
