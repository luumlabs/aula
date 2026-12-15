import { test, expect } from 'playwright/test'
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import JSZip from 'jszip'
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
    await expect(activity.locator('output')).toHaveText('66.9 %')
    await activity.getByRole('slider', { name: 'Light blocked' }).press('End')
    await expect(activity.locator('output')).toHaveText('0 %')
    await activity.getByRole('button', { name: 'Explore' }).click()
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
    await expect(root.locator('canvas')).toBeVisible()
    const sun = root.getByRole('slider', { name: 'Sun' })
    const blocked = root.getByRole('slider', { name: 'Light blocked' })
    await blocked.press('Home')
    const canvas = root.locator('canvas')
    const bulb = () => canvas.evaluate(el => {
      type Surface = { getContext(type: '2d'): { getImageData(x: number, y: number, w: number, h: number): { data: Uint8ClampedArray } } }
      const c = (el as unknown as Surface).getContext('2d')
      return Array.from(c.getImageData(1130,280,1,1).data)
    })
    const rect = (await canvas.boundingBox())!
    const point = (x: number, y: number) => ({ x: rect.width*x/700, y: rect.height*y/310 })
    const start = point(131,88), end = point(246,44)
    await offline.mouse.move(rect.x+start.x,rect.y+start.y)
    await offline.mouse.down()
    await offline.mouse.move(rect.x+end.x,rect.y+end.y,{ steps: 6 })
    await offline.mouse.up()
    await expect(sun).toHaveValue('0')
    await expect(root.locator('output')).toHaveText('100 %')
    const lit = await bulb()
    await root.getByRole('button', { name: 'Pin reading' }).click()
    await canvas.click({position: point(418,216)})
    await expect(root.locator('output')).toHaveText('0 %')
    await expect(root.locator('.al-saved')).toContainText('100 %')
    const dark = await bulb()
    expect(dark[2]).toBeGreaterThan(dark[0] - 5)
    expect(lit[0] - lit[2]).toBeGreaterThan(70)
    await root.getByRole('button', { name: 'Explore' }).click()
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

test('el ZIP del laboratorio abre index.html desde el disco con sus estilos, simulación y práctica', async () => {
  const { app, page, home } = await launch()
  try {
    await go(page, { name: 'chat' })
    await page.getByRole('button', { name: 'Lab', exact: true }).click()
    const path = join(home, 'solar.zip')
    await app.evaluate(({ dialog }, filePath) => {
      dialog.showSaveDialog = (async () => ({ canceled: false, filePath })) as typeof dialog.showSaveDialog
    }, path)
    await page.getByRole('button', { name: 'Save project ZIP' }).click()
    await expect.poll(() => existsSync(path)).toBe(true)
    const zip = await JSZip.loadAsync(readFileSync(path))
    for (const name of ['index.html', 'style.css', 'activity.js']) {
      writeFileSync(join(home, name), await zip.file(name)!.async('nodebuffer'))
    }
    const next = app.waitForEvent('window')
    await app.evaluate(async ({ BrowserWindow }, file) => {
      const preview = new BrowserWindow({ show: false, webPreferences: { sandbox: true, contextIsolation: true, nodeIntegration: false } })
      await preview.loadFile(file)
    }, join(home, 'index.html'))
    const offline = await next
    const root = offline.locator('.aula-page')
    await expect(root).toHaveCSS('container-type', 'inline-size')
    await expect(root.locator('output')).toHaveText('66.9 %')
    await root.getByRole('slider', { name: 'Light blocked' }).press('End')
    await expect(root.locator('output')).toHaveText('0 %')
    await root.getByRole('button', { name: 'Practice' }).click()
    await root.getByRole('button', { name: 'Hint' }).click()
    await expect(root.locator('.ap-art img')).toBeVisible()
    await offline.close()
  } finally { await app.close() }
})

test('el laboratorio permite probar fórmulas y decisiones sin enviar el borrador', async () => {
  const { app, page } = await launch()
  try {
    await go(page, { name: 'chat' })
    const draft = page.getByRole('textbox', { name: 'Message Aula…' })
    await draft.fill('This stays here')
    await page.getByRole('button', { name: 'Lab', exact: true }).click()
    const dialog = page.getByRole('dialog')
    await expect(dialog.locator('canvas')).toBeVisible()
    const choose = async (name: string) => {
      await dialog.getByRole('button', { name: 'Experiment' }).click()
      await page.getByRole('option', { name }).click()
    }
    await choose('Custom function')
    await dialog.getByLabel('y = f(x)').fill('1/x')
    await dialog.getByRole('button', { name: 'Apply' }).click()
    await expect(dialog.getByRole('alert')).toBeVisible()
    await dialog.getByLabel('y = f(x)').fill('x^3')
    await dialog.getByRole('button', { name: 'Apply' }).click()
    await dialog.getByRole('slider').press('End')
    await expect(dialog.locator('output')).toHaveText('125')
    await dialog.getByLabel('y = f(x)').fill('x*k')
    await dialog.getByRole('button', { name: 'Apply' }).click()
    await dialog.getByRole('slider', { name: 'x', exact:true }).press('End')
    await dialog.getByRole('button', { name: 'Pin reading' }).click()
    await dialog.getByRole('slider', { name: 'k', exact:true }).press('End')
    await expect(dialog.locator('output')).toHaveText('50')
    await expect(dialog.locator('.al-saved')).toContainText('25')
    await choose('Storytelling')
    for (const name of ['I', 'You', 'She']) await dialog.getByRole('button', { name, exact: true }).click()
    await expect(dialog.locator('.al-outcomes div')).toHaveCount(2)
    await expect(dialog.locator('.al-outcomes')).toContainText('She missed')
    await page.keyboard.press('Escape')
    await expect(draft).toHaveValue('This stays here')
  } finally { await app.close() }
})

test('escena nueva de música en el chat y HTML exportado, dos controles y dos efectos encadenados', async () => {
  const { app, page, home } = await launch({ env: { AULA_FAKE_AI_DELAY_MS: '5' } })
  try {
    await go(page, { name: 'chat' })
    const draft = page.getByRole('textbox', { name: 'Message Aula…' })
    await draft.fill('Make a simulation of musical tempo')
    await draft.press('Enter')
    const scene = page.locator('.as-world')
    await expect(scene).toBeVisible()
    await page.getByRole('slider', { name:'Tempo' }).press('End')
    await expect(page.locator('.as-reading output').last()).toHaveText('1.5 s')
    const path = join(home, 'rhythm.html')
    await app.evaluate(({ dialog }, filePath) => {
      dialog.showSaveDialog = (async () => ({ canceled: false, filePath })) as typeof dialog.showSaveDialog
    }, path)
    await page.getByRole('button', { name: 'Save HTML page' }).click()
    await expect.poll(() => existsSync(path)).toBe(true)
    const next = app.waitForEvent('window')
    await app.evaluate(async ({ BrowserWindow }, file) => {
      const preview = new BrowserWindow({ show: false, webPreferences: { sandbox:true, contextIsolation:true, nodeIntegration:false } })
      await preview.loadFile(file)
    }, path)
    const offline = await next
    await offline.setViewportSize({width:360,height:790})
    const beats=offline.getByRole('slider',{name:'Beats'})
    await beats.press('Home')
    await expect(offline.locator('.as-reading output').last()).toHaveText('1.2 s')
    await offline.getByRole('button',{name:'Pin reading'}).click()
    await offline.getByRole('slider',{name:'Tempo'}).press('Home')
    await expect(offline.locator('.as-reading output').last()).toHaveText('2 s')
    await expect(offline.locator('.al-saved')).toContainText('1.2 s')
    await offline.close()
  } finally { await app.close() }
})

test('el sitio del chat conserva el progreso y se puede recorrer en un HTML o en archivos separados', async () => {
  const { app, page, home } = await launch({ env: { AULA_FAKE_AI_DELAY_MS: '30' } })
  try {
    await go(page, { name: 'chat' })
    const draft = page.getByRole('textbox', { name: 'Message Aula…' })
    await draft.fill('Make a multi-page website about light and area')
    await draft.press('Enter')
    const site = page.locator('.aula-page')
    await site.getByRole('slider', { name: 'Light blocked' }).press('End')
    await expect(page.getByText('Explore both pages.')).toBeVisible()
    await expect(site.locator('output')).toHaveText('0 %')
    await site.getByRole('button', { name: 'Next page' }).click()
    await expect(site.locator('.ap-index [aria-current]')).toContainText('Area')
    await site.getByRole('button', { name: 'Previous page' }).click()
    await expect(site.locator('output')).toHaveText('0 %')
    const save = async (label: string, name: string) => {
      const path = join(home, name)
      await app.evaluate(({ dialog }, filePath) => {
        dialog.showSaveDialog = (async () => ({ canceled: false, filePath })) as typeof dialog.showSaveDialog
      }, path)
      await page.getByRole('button', { name: label }).click()
      await expect.poll(() => existsSync(path)).toBe(true)
      return path
    }
    const single = await save('Save as one HTML', 'site.html')
    const zip = await JSZip.loadAsync(readFileSync(await save('Save project ZIP', 'site.zip')))
    for (const name of ['index.html', 'page-2.html', 'style.css', 'activity.js']) {
      writeFileSync(join(home, name), await zip.file(name)!.async('nodebuffer'))
    }
    for (const separate of [true, false]) {
      const next = app.waitForEvent('window')
      await app.evaluate(async ({ BrowserWindow }, file) => {
        const preview = new BrowserWindow({ show: false, webPreferences: { sandbox: true, contextIsolation: true, nodeIntegration: false } })
        await preview.loadFile(file)
      }, separate ? join(home, 'index.html') : single)
      const offline = await next
      await offline.setViewportSize({ width: 360, height: 780 })
      await offline.emulateMedia({ reducedMotion: 'reduce', colorScheme: 'dark' })
      const root = offline.locator('.aula-page')
      await expect(root.locator('output')).toHaveText('66.9 %')
      await root.getByRole('button', { name: 'Practice', exact: true }).click()
      await root.getByRole('button', { name: 'It gets brighter' }).click()
      await expect(root).toContainText('Try another answer')
      await root.getByRole('button', { name: 'It goes out' }).press('Enter')
      await expect(root).toContainText('Without direct light')
      await expect(root).toContainText('Practice completed · 1 / 2')
      const control = separate ? 'link' : 'button'
      await root.getByRole(control, { name: 'Next page' }).click()
      await expect(root.locator('.ap-index [aria-current]')).toContainText('Area')
      if (separate) await expect(offline).toHaveURL(/page-2\.html#done=1$/)
      await expect(root.locator('canvas')).toBeVisible()
      await expect(root).toContainText('Practice completed · 1 / 2')
      expect(await root.evaluate(m => m.clientWidth >= m.scrollWidth)).toBe(true)
      await root.getByRole(control, { name: 'Back to start' }).click()
      await expect(root.locator('.ap-index [aria-current]')).toContainText('Light')
      await expect(root).toContainText('Practice completed · 1 / 2')
      if (!separate) await expect(root).toContainText('Without direct light')
      await offline.close()
    }
  } finally { await app.close() }
})

test('el laboratorio crea, reordena y quita páginas sin tocar el mensaje pendiente', async () => {
  const { app, page } = await launch()
  try {
    await go(page, { name: 'chat' })
    const draft = page.getByRole('textbox', { name: 'Message Aula…' })
    await draft.fill('Do not send')
    await page.getByRole('button', { name: 'Lab', exact: true }).click()
    const dialog = page.getByRole('dialog')
    await dialog.getByRole('button', { name: 'Add to project' }).click()
    await expect(dialog.getByRole('button', { name: 'Preview project' })).toBeDisabled()
    await dialog.getByLabel('Project title').fill('My experiments')
    await dialog.getByRole('button', { name: 'Experiment' }).click()
    await page.getByRole('option', { name: 'Balancing a lever' }).click()
    await dialog.getByRole('button', { name: 'Add to project' }).click()
    await dialog.getByRole('button', { name: /Move .Balancing a lever. up/ }).click()
    await dialog.getByRole('button', { name: 'Preview project' }).click()
    await expect(dialog.locator('.ap-banner')).toContainText('My experiments')
    await expect(dialog.locator('.ap-index [aria-current]')).toContainText('Balancing a lever')
    await dialog.getByRole('button', { name: 'Edit project' }).click()
    await dialog.getByRole('button', { name: /Remove .Balancing a lever/ }).click()
    await expect(dialog.getByRole('button', { name: 'Preview project' })).toBeDisabled()
    await page.keyboard.press('Escape')
    await expect(draft).toHaveValue('Do not send')
  } finally { await app.close() }
})

test('huerto solar sin modelo, tres problemas explicados y editables', async () => {
  const { app, page } = await launch()
  try {
    await go(page, { name: 'chat' })
    await page.getByRole('button', { name: 'Lab', exact: true }).click()
    const dialog = page.getByRole('dialog')
    await dialog.getByRole('button', { name: 'Try a solar garden' }).click()
    await expect(dialog.locator('.ap-banner')).toContainText('A solar garden')
    for (const [i, answer] of ['8 m', '70%', 'Water the tree'].entries()) {
      if (i) await dialog.getByRole('button', { name: 'Next page' }).click()
      await dialog.getByRole('button', { name: 'Practice', exact: true }).click()
      await dialog.getByRole('button', { name: answer, exact: true }).click()
      await expect(dialog).toContainText('Practice completed · ' + (i + 1) + ' / 3')
    }
    await dialog.getByRole('button', { name: 'Edit project' }).click()
    await expect(dialog.getByLabel('Project title')).toHaveValue('A solar garden')
  } finally { await app.close() }
})
