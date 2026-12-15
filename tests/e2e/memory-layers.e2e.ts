import { test, expect } from 'playwright/test'
import { join } from 'node:path'
import { go, homeWithDemoCourse, launch, readJSON } from './helpers'

test('una prioridad del tutor se puede probar y olvidar sin compartirla con el chat ni contar usos', async () => {
  const { app, page, home } = await launch({ home: homeWithDemoCourse() })
  try {
    await go(page, { name: 'settings', section: 'memory' })
    const section = page.locator('[data-settings-section="memory"]')
    const button = (name: string) => section.getByRole('button', { name, exact: true })
    const select = async (label: string, name: string) => {
      await button(label).click()
      await page.getByRole('option', { name }).click()
    }
    const toggle = section.getByRole('switch', { name: 'Personalize course creation' })
    await expect(toggle).not.toBeChecked()
    await toggle.click()
    await expect(toggle).toBeChecked()
    const note = 'Practise radians on the unit circle today'
    await select('Use in', 'MATH 101')
    await select('Duration', 'Focus for 24 hours')
    await section.getByPlaceholder('Something to remember').fill(note)
    await button('Remember').click()
    await expect(section.getByText(note)).toBeVisible()
    await button('Try a question').click()
    await section.getByPlaceholder('What should I review today?').fill('How can I practise radians?')
    await expect(section.getByText('Nothing matches.')).toBeVisible()
    await select('Preview in', 'MATH 101')
    await expect(section.getByText('Current priority')).toBeVisible()
    await expect(section.getByText(note)).toBeVisible()
    const records = () => readJSON<{ records: { text: string; uses: number }[] }>(join(home, 'Memory', 'memories.json')).records
    expect(records().find(r => r.text === note)?.uses).toBe(0)
    await button('Forget').click()
    await page.getByRole('dialog').getByRole('button', { name: 'Forget', exact: true }).click()
    await expect(section.getByText(note)).toHaveCount(0)
    expect(records().some(r => r.text === note)).toBe(false)
  } finally { await app.close() }
})
