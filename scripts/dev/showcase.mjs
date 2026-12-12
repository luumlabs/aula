// Captura la app compilada en perfiles desechables. Ver docs/media/landing/README.md.
import { _electron as electron } from 'playwright'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import assert from 'node:assert/strict'

const [, , output, ...locales] = process.argv
if (!output) throw new Error('Indica la carpeta de trabajo')
for (const language of locales.length ? locales : ['en', 'es']) {
  const es = language === 'es'
  const home = mkdtempSync(join(tmpdir(), 'aula-scene-'))
  const dir = resolve(output, language)
  mkdirSync(dir, { recursive: true })
  writeFileSync(join(home, 'settings.json'), JSON.stringify({ version: 2, onboarded: true, general: { language } }))
  const app = await electron.launch({
    args: [resolve('.'), '--use-mock-keychain', '--hide-scrollbars'],
    env: {
      ...process.env,
      AULA_HOME: home,
      AULA_HIDDEN: '1',
      AULA_FAKE_AI: '1',
      AULA_NO_UPDATES: '1',
      AULA_NO_LOGIN_ITEM: '1',
      AULA_SKIP_ONBOARDING: '1',
      AULA_THEME: 'light'
    }
  })
  try {
    const page = await app.firstWindow()
    page.setDefaultTimeout(15000)
    await page.setViewportSize({ width: 1100, height: 1220 })
    await page.waitForFunction(() => !!window.__aula)
    const navigate = (route) => page.evaluate((r) => window.__aula.navigate(r), route)
    const snap = async (name, loc, height) => {
      const { x, y, width, height: h } = await loc.boundingBox()
      assert(y >= 0 && y + (height || h) < 1220, 'Revisar recorte de ' + name + ' ' + y + ', ' + h)
      await page.screenshot({
        path: join(dir, name + '.png'),
        clip: { x: Math.round(x), y: Math.round(y), width: Math.round(width), height: height || Math.ceil(h) }
      })
    }
    const seek = (slider, frame) =>
      slider.evaluate((el, value) => {
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, value)
        el.dispatchEvent(new Event('input', { bubbles: true }))
      }, frame)

    await navigate({ name: 'chat' })
    const box = page.locator('textarea').last()
    await box.fill(es ? 'Haz un vídeo animado sobre la energía solar' : 'Make an animated video about solar energy')
    await box.press('Enter')
    const film = page.locator('.aula-film')
    const slider = film.locator('input[type="range"]')
    await slider.waitFor()
    await page.waitForTimeout(900)
    const max = Number(await slider.getAttribute('max'))
    assert(max > 0 && max < 400)
    console.log(language, 'frames', max + 1)
    for (let i = 0; i <= max; i++) {
      await seek(slider, i)
      assert.equal(await slider.inputValue(), String(i))
      await snap('film-' + i, film)
    }
    await film.locator('.film-memory').click()
    const pick = film.locator('.film-recall-pool')
    const order = es ? ['Sol', 'Bombilla', 'Panel solar'] : ['Sun', 'Lamp', 'Solar panel']
    for (let i = 0; i <= order.length; i++) {
      if (i) await pick.getByRole('button', { name: order[i - 1], exact: true }).click()
      await page.mouse.move(10, 500)
      await page.waitForTimeout(450)
      await snap('memory-' + i, film)
    }
    const action = film.locator('.film-recall-actions button').last()
    await action.click()
    await page.mouse.move(10, 500)
    await page.waitForTimeout(450)
    await snap('memory-4', film)
    await action.click()
    assert.equal(await film.getAttribute('data-scene'), '1')

    await navigate({ name: 'tools', tool: 'intuition' })
    const board = page.locator('.intuition')
    await page.locator('.intuition-tabs button').nth(1).click()
    await page.waitForTimeout(900)
    const g = await board.locator('.intuition-graph svg').boundingBox()
    // Mismo encuadre antes y después de revelar la curva. Hasta el último rótulo de los ejes.
    const draw = async (i) => snap('draw-' + i, board, 576)
    await draw(0)
    await page.mouse.move(g.x + 1, g.y + g.height - 1)
    await page.mouse.down()
    for (let j = 1; j <= 16; j++) {
      await page.mouse.move(g.x + (j * (g.width - 1)) / 16, g.y + 2 + Math.sin(j * 0.45) * 2 + (1 - j / 16) * (g.height - 4))
      await draw(j)
    }
    await page.mouse.up()
    await board.locator('button.primary').click()
    await page.mouse.move(57, 780)
    await page.waitForTimeout(700)
    await draw(17)
    for (let i = 0; i <= 40; i++) {
      await seek(board.locator('input[type="range"]'), i * 2)
      await draw(i + 18)
    }
    await board.locator('.intuition-row button').nth(1).click()
    await page.mouse.move(56, 750)
    await page.waitForTimeout(850)
    await draw(59)
    assert.match(await board.innerText(), /58[.,]48/)
    console.log(language, '✓')
  } finally {
    await app.close()
    rmSync(home, { recursive: true, force: true })
  }
}
