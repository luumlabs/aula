import { test, expect } from 'playwright/test'
import { rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { go, homeWithDemoCourse, launch } from './helpers'

type LocalWindow = { aula: { invoke(method: 'automations.inbox'): Promise<{ value: { unread: number; reviewedAt?: string } }> } }

test('Novedades permite repasar el historial y abrir el aviso urgente sin leer los demás en pantalla pequeña', async () => {
  const home = homeWithDemoCourse()
  writeFileSync(join(home, 'settings.json'), JSON.stringify({ version: 2, onboarded: true, general: { language: 'en' } }))
  const { app, page } = await launch({ home, env: { AULA_SEED: 'demo', AULA_HIDDEN: '1', AULA_NO_UPDATES: '1', AULA_NO_LOGIN_ITEM: '1' } })
  try {
    const inbox = () => page.evaluate(async () => (await (globalThis as unknown as LocalWindow).aula.invoke('automations.inbox')).value)
    await go(page, { name: 'inbox' })
    const recap = page.getByRole('region', { name: 'Your recap', exact: true })
    await expect(recap).toBeVisible()
    await expect(recap).toContainText('1 check found no changes')
    const unread = (await inbox()).unread
    await recap.getByRole('button', { name: /^Latest results/ }).click()
    await recap.getByRole('button', { name: /Check Canvas.*History/ }).click()
    await expect(page.getByRole('dialog')).toContainText('Check Canvas')
    await page.keyboard.press('Escape')
    await page.getByRole('tab', { name: /^Inbox/ }).click()
    await expect(recap).toBeVisible()
    expect((await inbox()).unread).toBe(unread)
    await page.setViewportSize({ width: 390, height: 844 })
    await expect.poll(() => recap.evaluate((el) => el.scrollWidth <= el.clientWidth + 1)).toBe(true)
    await recap.getByRole('button', { name: /^Open .*1 new assignment/ }).click()
    await expect(page.getByRole('button', { name: 'Reply', exact: true })).toBeVisible()
    await expect.poll(async () => (await inbox()).unread).toBe(unread - 1)
    await recap.getByRole('button', { name: 'Dismiss recap', exact: true }).click()
    await expect(recap).toHaveCount(0)
    const result = await inbox()
    expect(result.unread).toBe(unread - 1)
    expect(result.reviewedAt).toBeTruthy()
    await go(page, { name: 'home' })
    await go(page, { name: 'inbox' })
    await expect(page.getByRole('button', { name: 'Show: All' })).toBeVisible()
    await expect(recap).toHaveCount(0)
  } finally {
    await app.close()
    rmSync(home, { recursive: true, force: true, maxRetries: 3 })
  }
})
