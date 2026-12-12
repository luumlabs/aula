import { test, expect } from 'playwright/test'
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { go, homeWithDemoCourse, launch } from './helpers'

test('简体中文 se aplica al cambiar el ajuste y permanece al volver a abrir Aula', async () => {
  const home = homeWithDemoCourse()
  writeFileSync(join(home, 'settings.json'), JSON.stringify({ version: 2, onboarded: true, general: { language: 'en' } }))
  const first = await launch({ home })
  try {
    await go(first.page, { name: 'settings', section: 'general' })
    await first.page.getByRole('button', { name: 'Aula’s language' }).click()
    await first.page.getByRole('option', { name: '简体中文' }).click()
    await expect(first.page.locator('html')).toHaveAttribute('lang', 'zh-CN')
    await expect(first.page.getByRole('button', { name: '界面语言' })).toContainText('简体中文')
    await go(first.page, { name: 'tools', tool: 'formulas' })
    await first.page.getByPlaceholder(/搜索公式/).fill('单摆')
    await expect(first.page.getByText('单摆周期', { exact: true }).first()).toBeVisible()
  } finally { await first.app.close() }
  const { app, page } = await launch({ home })
  try {
    await go(page, { name: 'chat' })
    await expect(page.locator('html')).toHaveAttribute('lang', 'zh-CN')
    await expect(page.getByRole('textbox', { name: '给 Aula 发消息…' })).toBeVisible()
  } finally { await app.close() }
})
