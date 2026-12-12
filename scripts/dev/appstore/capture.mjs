// Run from the repo root after npm run build. Capture the compiled client and paired device UI with sample data only.
import { _electron as electron } from 'playwright'
import { cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import assert from 'node:assert/strict'

const [root, lang = 'en', device] = process.argv.slice(2)
assert(root && /^(en|es)$/.test(lang))
const es = lang === 'es'
const sizes = { mac: [1440, 900, 2], iphone: [440, 956, 3], ipad: [1376, 1032, 2] }
assert(Object.hasOwn(sizes, device), 'Usage: node scripts/dev/appstore/capture.mjs <raw> en|es mac|iphone|ipad')
const id = 'exam-2-math112'
const home = mkdtempSync(join(tmpdir(), 'aula-press-'))
writeFileSync(join(home, 'settings.json'), JSON.stringify({ version: 2, onboarded: true, general: { language: lang } }))
cpSync(resolve('resources/demo-course/Packs'), join(home, 'Packs'), { recursive: true })
const app = await electron.launch({
  args: [resolve('.'), '--use-mock-keychain', '--hide-scrollbars', '--force-color-profile=srgb', '--disable-renderer-backgrounding'],
  env: {
    ...process.env,
    AULA_HOME: home,
    AULA_SEED: 'demo',
    AULA_HIDDEN: '1',
    AULA_DEMO: '1',
    AULA_FAKE_AI: '1',
    AULA_NO_UPDATES: '1',
    AULA_NO_LOGIN_ITEM: '1',
    AULA_SKIP_ONBOARDING: '1',
    AULA_THEME: 'light'
  }
})
try {
  const main = await app.firstWindow()
  await main.waitForFunction(() => !!window.__aula)
  await main.waitForTimeout(1800)
  const rpc = (method, args) =>
    main.evaluate(
      async ([m, a]) => {
        const r = await window.aula.invoke(m, a)
        if (!r.ok) throw Error(m)
        return r.value
      },
      [method, args]
    )

  const [width, height, scale] = sizes[device]
  const dir = resolve(root, device + '-' + lang)
  mkdirSync(dir, { recursive: true })
  let p = main
  if (device !== 'mac') {
    const base = (await rpc('remote.setEnabled', { enabled: true })).localURL
    const code = (await rpc('remote.startPairing')).pairing.code
    const opened = app.waitForEvent('window')
    await app.evaluate(
      async ({ BrowserWindow }, [url, width, height, device]) => {
        const w = new BrowserWindow({
          width,
          height,
          show: false,
          webPreferences: { partition: 'store-' + device, backgroundThrottling: false }
        })
        await w.loadURL(url)
      },
      [base + '/pair', width, height, device]
    )
    p = await opened
    if (
      !(await p.evaluate(
        async ([code, platform]) =>
          (
            await fetch('/pair/complete', {
              method: 'POST',
              credentials: 'same-origin',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ code, name: 'Aula Preview', platform })
            })
          ).ok,
        [code, device]
      ))
    )
      throw Error('pairing')
    await p.goto(base + '/')
  }
  const cdp = await p.context().newCDPSession(p)
  const size = async (deviceScaleFactor) =>
    cdp.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor, mobile: false })
  await size(scale)
  await p.waitForFunction(() => !!window.__aula)
  p.setDefaultTimeout(8000)
  const sleep = (ms) => p.waitForTimeout(ms)
  const go = async (route, ms = 1250) => {
    await p.evaluate((r) => window.__aula.navigate(r), route)
    await sleep(ms)
  }
  const seek = (slider, i) =>
    slider.evaluate((el, v) => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, v)
      el.dispatchEvent(new Event('input', { bubbles: true }))
    }, i)
  async function shot(name, quality = 96) {
    const r = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality, fromSurface: true, captureBeyondViewport: false })
    writeFileSync(join(dir, name + '.jpg'), Buffer.from(r.data, 'base64'))
  }
  const log = (...a) => console.log(device, lang, ...a)
  await sleep(1000)
  await go({ name: 'home' })
  await shot('today')
  for (let j = 0; j < 15; j++) {
    await sleep(65)
    await shot('home' + j, 90)
  }
  await go({ name: 'course', id, tab: 'overview' })
  await shot('course')
  await go({ name: 'chat' })
  const input = p.locator('textarea').last()

  await input.fill(es ? 'Haz un vídeo animado sobre la energía solar' : 'Make an animated video about solar energy')
  await input.press('Enter')
  const film = p.locator('.aula-film').last()
  const slider = film.locator('input[type=range]')
  await slider.waitFor()
  await sleep(800)
  const max = Number(await slider.getAttribute('max'))
  await film.evaluate((el) => el.scrollIntoView({ block: 'center' }))
  await sleep(450)
  log('film', max, await film.boundingBox())
  assert(max > 0 && max < 400)
  writeFileSync(join(dir, 'frames.json'), JSON.stringify({ count: 1 + Math.floor(max / 2) }))
  for (const [j, z] of [0.26, 0.53, 0.88].entries()) {
    await seek(slider, Math.round(max * z))
    await sleep(190)
    await shot('solar' + j)
  }
  for (let j = 0; j <= max; j += 2) {
    await seek(slider, j)
    await sleep(24)
    assert.equal(await slider.inputValue(), String(j))
    await shot('f' + j / 2, 90)
  }
  await film.locator('.film-memory').click()
  const pool = film.locator('.film-recall-pool')
  const order = es ? ['Sol', 'Panel solar', 'Bombilla'] : ['Sun', 'Solar panel', 'Lamp']
  await sleep(400)
  await film.evaluate((el) => el.scrollIntoView({ block: 'center' }))
  for (let j = 0; j <= 3; j++) {
    if (j) await pool.getByRole('button', { name: order[j - 1], exact: true }).click()
    await p.mouse.move(1, 440)
    await sleep(390)
    await shot('mem' + j)
  }
  await film.locator('.film-recall-actions button').last().click()
  await sleep(550)
  await shot('memory')
  log('memory', await film.boundingBox())
  await go({ name: 'tools', tool: 'intuition' })
  const board = p.locator('.intuition')
  await p.locator('.intuition-tabs button').nth(1).click()
  await sleep(800)
  const g = await board.locator('.intuition-graph svg').boundingBox()
  log('graph', g)
  await shot('g0')
  await p.mouse.move(g.x + 1, g.y + g.height - 1)
  await p.mouse.down()
  for (let j = 1; j <= 24; j++) {
    await p.mouse.move(g.x + (j * (g.width - 1)) / 24, g.y + 2 + Math.sin(j * 0.4) * 2 + (1 - j / 24) * (g.height - 4))
    await shot('g' + j, 90)
  }
  await p.mouse.up()
  await board.locator('button.primary').click()
  await p.mouse.move(1, 440)
  await sleep(700)

  for (let j = 0; j <= 30; j++) {
    await seek(board.locator('input[type=range]'), j * 3)
    await sleep(33)
    await shot('h' + j, 90)
  }
  await go({ name: 'chat' })
  await input.fill(es ? 'Hazme un cuestionario rápido' : 'Give me a quick quiz')
  await input.press('Enter')
  const quiz = p.locator('[data-studyset="quiz"]').last()
  await quiz.waitFor()
  await sleep(800)
  await quiz
    .locator('button')
    .filter({ hasText: /Start|Empezar/ })
    .first()
    .click()
  await sleep(900)
  const snapQuiz = async (name) => {
    await p.mouse.move(1, 440)
    await quiz.evaluate((el) => el.scrollIntoView({ block: 'center' }))
    await sleep(530)
    await shot(name)
    log(name, await quiz.boundingBox())
  }
  await snapQuiz('quiz0')
  await quiz.locator('[role="radio"]').filter({ hasText: '±2' }).first().click()
  await snapQuiz('quiz1')
  await quiz
    .locator('button')
    .filter({ hasText: /Check|Comprobar/ })
    .first()
    .click()
  await snapQuiz('quiz')
  log('done')
  if (p !== main) await p.close()
} finally {
  await app.close()
  rmSync(home, { recursive: true, force: true })
}
