import { test, expect } from 'playwright/test'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { go, launch } from './helpers'

test('fotograma, lámina y pregunta con imagen marcada desde la película del chat', async () => {
  test.setTimeout(120_000)
  const { app, page, home } = await launch({ env: { AULA_FAKE_AI_DELAY_MS: '5' } })
  try {
    const errors: string[] = []
    page.on('pageerror', e => errors.push(e.message))
    await go(page, { name: 'chat' })
    const box = page.getByRole('textbox', { name: 'Message Aula…' })
    await box.fill('Make an animated video about solar energy')
    await box.press('Enter')
    const film = page.locator('.aula-film')
    await expect(film).toContainText('Sunlight carries energy')
    await film.getByRole('button', { name: 'Next step' }).click()
    const save = async (choice: string, name: string) => {
      const path = join(home, name)
      await app.evaluate(({ dialog }, filePath) => {
        dialog.showSaveDialog = (async () => ({ canceled: false, filePath })) as typeof dialog.showSaveDialog
      }, path)
      await film.getByRole('button', { name: 'Export figure' }).click()
      await page.getByRole('menuitem', { name: choice }).click()
      await expect.poll(() => existsSync(path)).toBe(true)
      return readFileSync(path)
    }
    const sheet = (await save('All steps · SVG', 'all.svg')).toString()
    expect(sheet).toMatch(/Sunlight carries energy.*Solar panel.*circuit closes/s)
    expect(sheet).not.toMatch(/data-ask|script|foreignObject|var\(--/)
    const shot = (await save('Current frame · SVG', 'frame.svg')).toString()
    expect(shot).toContain('pathLength="1"')
    expect(shot).not.toContain('Lamp')
    const png = await save('All steps · PNG', 'all.png')
    expect(png.readUInt32BE(16)).toBeGreaterThanOrEqual(916)
    expect(png.readUInt32BE(20)).toBeGreaterThanOrEqual(618)
    await test.info().attach('storyboard.png', { body: png, contentType: 'image/png' })
    await expect(film).toHaveAttribute('data-scene', '1')
    const reply = page.locator('[data-role="assistant"]').first()
    await reply.getByRole('button', { name: 'Mark and ask the tutor' }).click()
    const overlay = reply.locator('[data-ask-overlay]')
    await expect(overlay).toBeFocused()
    await overlay.press('ArrowRight')
    await overlay.press('Enter')
    const attach = page.getByRole('button', { name: 'Attach marked image' })
    const preview = page.getByRole('img', { name: /tutor will receive/ })
    await expect(preview).toHaveCount(0)
    await attach.click()
    await expect(preview).toBeVisible()
    await page.getByRole('button', { name: 'Remove image' }).click()
    await expect(preview).toHaveCount(0)
    await attach.click()
    await expect(preview).toBeVisible()
    await overlay.press('ArrowRight')
    await overlay.press('Enter')
    await expect(preview).toHaveCount(0)
    await attach.click()
    await expect(preview).toBeVisible()
    await reply.getByPlaceholder('What would you like to know about what you marked?').fill('How do these work together?')
    await reply.getByRole('button', { name: 'Ask the tutor', exact: true }).click()
    const sent = page.locator('[data-role="user"]').filter({ hasText: 'How do these work together?' })
    await expect(sent).toBeVisible()
    const threads = join(home, 'Assistant', 'threads')
    await expect.poll(() => readdirSync(threads).filter(f => f.endsWith('.json')).map(f => readFileSync(join(threads, f), 'utf8')).join('')).toContain('Aula-marked.png')
    expect(errors).toEqual([])
  } finally { await app.close() }
})

test('una página pedida al tutor funciona en el chat y en un HTML local sin red', async () => {
  const { app, page, home } = await launch({ env: { AULA_FAKE_AI_DELAY_MS: '5' } })
  try {
    await go(page, { name: 'chat' })
    const box = page.getByRole('textbox', { name: 'Message Aula…' })
    await box.fill('Make an interactive HTML page about solar energy')
    await box.press('Enter')
    const activity = page.locator('.aula-page')
    await expect(activity).toContainText('Sunlight carries energy')
    await activity.getByRole('button', { name: 'Next →' }).click()
    await expect(activity).toContainText('The cells in the panel')
    const path = join(home, 'solar.html')
    await app.evaluate(({ dialog }, filePath) => {
      dialog.showSaveDialog = (async () => ({ canceled: false, filePath })) as typeof dialog.showSaveDialog
    }, path)
    await page.getByRole('button', { name: 'Save HTML page' }).click()
    await expect.poll(() => existsSync(path)).toBe(true)
    const win = app.waitForEvent('window')
    await app.evaluate(async ({ BrowserWindow }, file) => {
      const preview = new BrowserWindow({ show: false, webPreferences: { sandbox: true, contextIsolation: true, nodeIntegration: false } })
      await preview.loadFile(file)
    }, path)
    const offline = await win
    await offline.setViewportSize({ width: 375, height: 760 })
    const root = offline.locator('.aula-page')
    await expect(root).toContainText('Sunlight carries energy')
    await expect(root.locator('img')).toHaveCount(4)
    expect(await root.evaluate(m => m.clientWidth >= m.scrollWidth)).toBe(true)
    await root.getByRole('button', { name: 'Practice' }).click()
    for (let i = 0; i < 3; i++) {
      const prompt = await root.locator('.ap-copy p').innerText()
      const answer = prompt.includes('Sunlight carries') ? 'Sun' : prompt.includes('cells in the panel') ? 'Solar panel' : 'Lamp'
      if (i === 1) await root.getByRole('button', { name: 'Hint' }).click()
      await root.getByRole('button', { name: answer, exact: true }).click()
      await root.getByRole('button', { name: 'Next →' }).click()
    }
    await expect(root).toContainText('Correct on the first try · 2 / 3')
    await offline.close()
  } finally { await app.close() }
})
