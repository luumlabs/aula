import { test, expect } from 'playwright/test'
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { go, homeWithDemoCourse, launch } from './helpers'

type TestWindow = { aula: { invoke(method: string, args?: unknown): Promise<unknown> } }

function profile() {
  const home = homeWithDemoCourse()
  writeFileSync(join(home, 'settings.json'), JSON.stringify({ version: 2, onboarded: true, general: { language: 'es' }, persistent: { enabled: true } }))
  return home
}

test('la búsqueda pública en pantalla pequeña mantiene el borrador privado y respeta la desactivación', async () => {
  const { app, page } = await launch({ home: profile() })
  try {
    await go(page, { name: 'chat' })
    await page.setViewportSize({ width: 390, height: 844 })
    const draft = page.locator('textarea').first()
    await draft.fill('Explícame mis notas de clase')
    const open = page.getByRole('button', { name: 'Buscar en internet', exact: true })
    await open.click()
    const modal = page.getByRole('dialog')
    const field = modal.getByRole('textbox')
    await expect(field).toHaveValue('')
    await modal.getByRole('button', { name: 'YouTube' }).click()
    await expect(modal).toContainText('YouTube recibe')
    await modal.getByRole('switch').click()
    await expect(modal).toContainText('Solo DuckDuckGo')
    await field.fill('student@example.org')
    await field.press('Enter')
    await expect(modal.getByRole('alert')).toContainText('Quita los datos personales')
    await expect.poll(() => modal.evaluate(m => m.scrollWidth <= m.clientWidth + 1)).toBe(true)
    await field.press('Escape')
    await expect(modal).toBeHidden()
    await expect(draft).toHaveValue('Explícame mis notas de clase')
    await page.evaluate(() => (globalThis as unknown as TestWindow).aula.invoke('settings.update', { data: { webSearch: false } }))
    await expect(open).toBeHidden()
    const disabled = await page.evaluate(() => (globalThis as unknown as TestWindow).aula.invoke('search.public', {
      query: 'student@example.org', source: 'reddit', index: 'expanded', key: 'aula-test-disabled-search'
    }))
    expect(disabled).toMatchObject({ ok: true, value: { results: [], issue: 'disabled' } })
  } finally { await app.close() }
})

test('los controles de atención cambian el presupuesto real, se guardan y permiten desactivar seguimientos', async () => {
  const home = profile()
  const { app, page } = await launch({ home })
  try {
    await go(page, { name: 'inbox' })
    await page.getByRole('button', { name: 'Qué hace y cuándo' }).click()
    const style = page.getByRole('button', { name: 'Ritmo de los avisos' })
    await style.click()
    await page.getByRole('option', { name: /Discreta/ }).click()
    await expect(style).toContainText('Discreta')
    const toggle = page.getByRole('switch', { name: 'Que Aula se programe seguimientos' })
    await toggle.click()
    await expect(toggle).toHaveAttribute('aria-checked', 'false')
    await expect(page.getByText(/Los seguimientos de Aula quedan en pausa/)).toBeVisible()
  } finally { await app.close() }
  const second = await launch({ home })
  try {
    const snap = await second.page.evaluate(() => (globalThis as unknown as TestWindow).aula.invoke('automations.snapshot'))
    expect(snap).toMatchObject({ ok: true, value: { proactive: {
      style: 'discreet', dailyTokenLimit: 60000, noticesPerHour: 1, maxFollowupsPerDay: 2, followups: false
    }, followupsLeft: 0 } })
  } finally { await second.app.close() }
})
