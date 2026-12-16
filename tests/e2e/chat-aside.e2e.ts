// Prueba la conversación real y la serialización del inciso, con modelo simulado y perfil desechable.
import { test, expect } from 'playwright/test'
import { readdirSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { go, homeWithDemoCourse, launch } from './helpers'

test('preguntar al margen mientras responde, guardar y volver al mensaje sin tocar el borrador', async () => {
  // El modelo simulado debe seguir escribiendo mientras Playwright abre el inciso de la pregunta.
  const { app, page, home } = await launch({ env: { AULA_HIDDEN: '1', AULA_NO_UPDATES: '1', AULA_NO_LOGIN_ITEM: '1', AULA_FAKE_AI_DELAY_MS: '300' } })
  try {
    await go(page, { name: 'chat' })
    const box = page.getByRole('textbox', { name: 'Message Aula…' })
    await box.fill('Explain square roots')
    await box.press('Enter')
    // El botón de la pregunta desaparece cuando se habilita el de la respuesta. Nunca sustituir uno por el otro.
    const side = (role: 'user' | 'assistant') => page.locator('[data-chat-thread] > div')
      .filter({ has: page.locator(`[data-role="${role}"]`) }).getByRole('button', { name: 'Ask on the side' })
    // En una ventana oculta el compositor puede limitar los fotogramas. Intro no depende de su ritmo.
    await side('user').press('Enter')
    const dialog = page.getByRole('dialog', { name: 'Ask on the side' })
    const input = dialog.getByRole('textbox')
    await expect(dialog).toContainText('Explain square roots')
    await input.fill('Short question')
    await input.press('Enter')
    await expect(dialog).toContainText('Simulated reply from Aula')
    await page.keyboard.press('Escape')
    await expect(dialog).toHaveCount(0)
    await expect(page.locator('[data-role="assistant"][data-streaming="false"]')).toBeVisible({ timeout: 45000 })
    const files = () => readdirSync(join(home, 'Assistant', 'threads')).filter(f => !f.startsWith('.') && f.endsWith('.json'))
    expect(files()).toHaveLength(1)
    await box.fill('Keep this draft here')
    await page.setViewportSize({ width: 390, height: 820 })
    await side('assistant').click()
    await expect(dialog).toContainText('The curve starts at zero')
    await input.fill('Why is the root positive?')
    await input.press('Enter')
    await expect(dialog).toContainText('Simulated reply from Aula')
    await input.fill('Can it be zero?')
    await input.press('Enter')
    await expect(dialog).toContainText('Can it be zero?')
    await expect.poll(() => dialog.evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1)
    await dialog.getByRole('button', { name: 'Save as a new chat' }).click()
    await expect(dialog).toHaveCount(0)
    await expect(box).toHaveValue('Keep this draft here')
    expect(files()).toHaveLength(2)
    const branch = page.locator('[data-chat-thread]').getByRole('button', { name: 'Why is the root positive?' })
    await branch.click()
    await expect(page.locator('[data-role="user"]')).toHaveCount(2)
    await expect(page.locator('[data-role="user"]').last()).toHaveText('Can it be zero?')
    await page.getByRole('button', { name: /Back to “Explain square roots/ }).click()
    await expect(page.locator('[data-role="assistant"][data-chat-target]')).toBeInViewport()
    await expect(box).toHaveValue('Keep this draft here')
  } finally {
    await app.close()
    rmSync(home, { recursive: true, force: true, maxRetries: 3 })
  }
})

test('en el tutor estrecho Escape cierra solo el inciso y conserva la pregunta a medio escribir', async () => {
  const { app, page, home } = await launch({ home: homeWithDemoCourse(), env: { AULA_HIDDEN: '1', AULA_NO_UPDATES: '1', AULA_NO_LOGIN_ITEM: '1' } })
  try {
    await page.setViewportSize({ width: 940, height: 820 })
    await go(page, { name: 'study', id: 'exam-2-math112', mode: 'practice', skill: 'exact-trig-values' })
    await page.locator('[data-tutor-button]').click()
    const box = page.getByRole('textbox', { name: 'Message Aula…' })
    await box.fill('Give me a hint')
    await box.press('Enter')
    await expect(page.locator('[data-role="assistant"][data-streaming="false"]')).toBeVisible({ timeout: 45000 })
    await box.fill('My next idea')
    await page.getByRole('button', { name: 'Ask on the side' }).last().click()
    const side = page.getByRole('dialog', { name: 'Ask on the side' })
    await expect(side.getByRole('textbox')).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(side).toHaveCount(0)
    await expect(box).toHaveValue('My next idea')
    await page.keyboard.press('Escape')
    await expect(box).toHaveCount(0)
  } finally {
    await app.close()
    rmSync(home, { recursive: true, force: true, maxRetries: 3 })
  }
})
