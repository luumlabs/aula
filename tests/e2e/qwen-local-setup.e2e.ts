// Exercise the production picker, registry and provider configuration without fetching multi-GB weights in CI.
import { mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, test } from 'playwright/test'
import type { RpcEnvelope, RpcMethod, RpcResult } from '../../src/shared/ipc'
import { go, launch } from './helpers'

for (const family of ['qwen4-35b-a3b', 'qwen3.5-9b']) {
  test('checks memory before selecting an installed ' + family + ' variant', async () => {
    const { app, page, home } = await launch({ env: { AULA_FAKE_AI: '0' } })
    try {
      const call = <M extends RpcMethod>(method: M): Promise<RpcResult<M>> => page.evaluate(async (name) => {
        const { aula } = globalThis as unknown as { aula: { invoke(m: string): Promise<RpcEnvelope<RpcResult<M>>> } }
        const result = await aula.invoke(name)
        if (!result.ok) throw new Error(result.error.message)
        return result.value
      }, method)
      const catalog = await call('local.catalog')
      const variants = catalog.entries.filter((entry) => entry.card.family === family)
      expect(variants).toHaveLength(family === 'qwen4-35b-a3b' ? 4 : 5)
      const { card, fit, downloadProblem } = variants.find((e) => e.card.gguf?.quantization === 'Q4_K_M')!
      const alias = card.id
      const modelDir = join(home, 'Models', alias)
      mkdirSync(modelDir, { recursive: true })
      const file = card.gguf!.path.split('/').at(-1)!
      const projector = card.gguf!.visionProjector!.path.split('/').at(-1)!
      writeFileSync(join(modelDir, file), 'GGUF')
      writeFileSync(join(modelDir, projector), 'GGUF')
      writeFileSync(join(home, 'Models', 'installed.json'), JSON.stringify([{
        id: card.id, alias, card, installedAt: new Date().toISOString(), contextTokens: 16_384,
        file: alias + '/' + file, projector: alias + '/' + projector
      }]))
      await go(page, { name: 'settings', section: 'ai' })
      await page.getByRole('button', { name: /Manage Aula local models|Gestionar modelos locales de Aula/i }).click()
      const row = page.getByTestId('local-model-' + card.id)
      await expect(row.getByText(/Balanced|Equilibrad/i)).toBeVisible()
      const use = row.getByRole('button', { name: /^(Use|Usar)$/i })
      if (fit.level === 'tooBig' || downloadProblem) {
        await expect(use).toBeDisabled()
        await expect(row.getByRole('button', { name: /Delete|Borrar/i })).toBeEnabled()
        return
      }
      await use.click()
      await expect.poll(async () => {
        const { ai } = await call('settings.get')
        return [ai.activeProvider, ai.providers.find((p) => p.id === ai.activeProvider)?.model]
      }).toEqual(['aula-local', alias])
    } finally {
      await app.close()
      rmSync(home, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 })
    }
  })
}

test('compares Qwen variants, changes priorities and explains memory limits without starting a download', async () => {
  const { app, page, home } = await launch()
  try {
    await go(page, { name: 'settings', section: 'ai' })
    await page.getByRole('button', { name: /Manage Aula local models|Gestionar modelos locales de Aula/i }).click()
    const guide = page.getByTestId('local-guide')
    const search = guide.getByRole('searchbox')
    await search.fill('Qwen3.5 9B')
    await guide.getByRole('tab', { name: /Lightweight|Ligero/i }).click()
    await guide.getByRole('button', { name: /Compare 5 variants|Comparar las 5 variantes/i }).click()
    const rows = guide.locator('[data-testid^=local-model-]')
    await expect(rows).toHaveCount(5)
    await expect(rows.first()).toContainText('Q3_K_M')
    await guide.getByRole('tab', { name: /Precision|Precisión/i }).click()
    await expect(rows).toHaveCount(5)
    await expect(guide.getByText('Qwen3.5 9B · Q8_0', { exact: true })).toBeVisible()
    await search.fill('Qwen4 Q8_0')
    await expect(rows).toHaveCount(1)
    await expect(rows.first()).toContainText('GiB')
    await search.fill('zz-unlisted-zz')
    await expect(guide.getByText(/No matches|No hay coincidencias/i)).toBeVisible()
  } finally {
    await app.close()
    rmSync(home, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 })
  }
})
