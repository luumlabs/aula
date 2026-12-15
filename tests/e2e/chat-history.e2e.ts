// El historial se consulta desde otra conversación, sin enviar el borrador ni pedir una respuesta de IA.
import { test, expect } from 'playwright/test'
import { mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { go, homeWithDemoCourse, launch } from './helpers'

function fixture() {
  const home = homeWithDemoCourse()
  const dir = join(home, 'Assistant', 'threads')
  mkdirSync(dir, { recursive: true })
  const now = new Date().toISOString()
  const save = (id: string, title: string, messages: unknown[]) => {
    writeFileSync(join(dir, id + '.json'), JSON.stringify({ id, title, created: now, updated: now, messages }))
  }
  save('draft-source', 'Biology', [{ id: 'beginning', role: 'user', text: 'Review mitochondria.' }])
  save('statistics', 'Statistics', [
    { id: 'question', role: 'user', text: '¿Qué se contrasta?' },
    { id: 'answer', role: 'assistant', text: 'La hipótesis nula. Usa $\\sqrt{n}$.', notices: ['PrivateToolNote'] },
    { id: 'followup', role: 'user', text: 'Pon un ejemplo.' },
    ...Array.from({ length: 35 }, (_, i) => ({ id: 'later' + i, role: 'user', text: 'Otro paso ' + i }))
  ])
  writeFileSync(join(home, 'settings.json'), JSON.stringify({ version: 2, onboarded: true, general: { language: 'en' } }))
  return home
}

for (const narrow of [false, true]) {
  test('El historial muestra contexto y vuelve al borrador · ' + (narrow ? 'panel estrecho' : 'teclado'), async () => {
    const home = fixture()
    const { app, page } = await launch({ home, env: { AULA_HIDDEN: '1', AULA_NO_UPDATES: '1', AULA_NO_LOGIN_ITEM: '1' } })
    try {
      if (narrow) await page.setViewportSize({ width: 390, height: 820 })
      await go(page, { name: 'chat', conversation: 'draft-source' })
      const source = page.locator('[data-chat-thread="draft-source"]')
      await expect(source).toBeVisible()
      const draft = 'Todavía estoy escribiendo…'
      const box = page.getByRole('textbox', { name: 'Message Aula…' })
      await box.fill(draft)
      if (narrow) await page.getByRole('button', { name: /^Conversations/ }).click()
      const list = page.locator('[data-thread-list]:visible')
      const input = list.getByRole('textbox', { name: 'Search chat history' })
      const result = list.locator('[data-chat-result]')
      const passage = list.locator('[data-chat-passage]')
      await input.fill('PrivateToolNote')
      await expect(list.getByRole('status')).toContainText('No matches')
      await input.fill('hipotesis')
      await expect(result.locator('mark')).toHaveText('hipótesis')
      if (narrow) {
        await result.click()
        await expect(passage).toBeVisible()
        await page.keyboard.press('Escape')
        await expect(passage).toHaveCount(0)
        await expect(input).toHaveValue('hipotesis')
        await page.keyboard.press('Escape')
        await expect(input).toHaveValue('')
        await input.fill('hipotesis')
        await result.click()
      } else {
        await input.press('ArrowDown')
        await expect(result).toBeFocused()
        await page.keyboard.press('Enter')
      }
      await expect(passage).toContainText('¿Qué se contrasta?')
      await expect(passage).toContainText('Pon un ejemplo.')
      await expect(passage).toContainText('√n')
      await expect(passage).not.toContainText('PrivateToolNote')
      await expect(source).toBeVisible()
      await expect(box).toHaveValue(draft)
      await passage.getByRole('button', { name: 'Go to message' }).click()
      const anchor = page.locator('[data-chat-thread="statistics"] [data-message-id="answer"][data-chat-target]')
      await expect(anchor).toBeInViewport()
      await expect(source).toHaveCount(0)
      await expect(page.locator('[data-message-id="later34"]')).not.toBeInViewport()
      await expect(box).toHaveValue(draft)
      await page.getByRole('button', { name: 'Back to previous chat' }).click()
      await expect(source).toBeVisible()
      await expect(box).toHaveValue(draft)
      // Un segundo salto a la misma coincidencia no puede quedarse en la apertura de un chat vacío.
      if (!narrow) {
        await passage.getByRole('button', { name: 'Go to message' }).click()
        await expect(anchor).toBeInViewport()
        await expect(box).toHaveValue(draft)
      }
    } finally {
      await app.close()
      rmSync(home, { recursive: true, force: true, maxRetries: 3 })
    }
  })
}
