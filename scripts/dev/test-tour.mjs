// Run against a built Pages site served with byte ranges (see docs/media/landing/README.md).
import assert from 'node:assert/strict'
import { devices, webkit } from 'playwright'

const base = new URL(process.argv[2] || 'http://127.0.0.1:8080/')
const browser = await webkit.launch()
try {
  const page = await browser.newPage(devices['iPhone 15'])
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  const tap = selector => page.locator(selector).tap()
  async function playing(file, from = 0.4) {
    await page.waitForFunction(([filename, seconds]) => {
      const v = document.querySelector('video')
      return v.currentSrc.endsWith(filename) && !v.paused && v.videoWidth > 0 && v.currentTime >= seconds
    }, [file, from])
  }
  const es = new URL('es.html', base).href
  await page.goto(es)
  await tap('.hero a[href="#recordings"]')
  await page.waitForURL(es + '#recordings')
  await page.locator('#recordings img').evaluate(img => img.decode())
  await tap('#recordings summary')
  assert.ok(await page.locator('#recordings details p').first().isVisible())
  assert.ok((await page.locator('#lang').getAttribute('href')).endsWith('#recordings'))
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  await tap('#play-tour')
  await playing('tour-720.mp4')
  assert.equal(await page.locator('video').evaluate(v => v.textTracks[0].mode), 'showing')
  await tap('a[href="#stats"]')
  await playing('tour-720.mp4', 96.7)
  for (const device of ['iphone', 'ipad', 'mac']) {
    await tap('[data-tab=' + device + ']')
    await playing(device + '-es.mp4')
    assert.equal(await page.locator('video track').count(), 0)
  }
  await page.goBack()
  await page.waitForSelector('[data-tab=ipad][aria-current=true]')
  await tap('[data-tab=tour]')
  await playing('tour-720.mp4')
  assert.ok(await page.locator('video').evaluate(v => v.currentTime < 10))
  await page.locator('video').evaluate(v => v.pause())

  await tap('[data-screen=chat] summary')
  assert.ok(await page.locator('[data-screen=chat] img').isVisible())
  for (const [angle, power] of [[0, 0], [30, 50], [90, 100]]) {
    await page.locator('#angle').fill(String(angle))
    assert.equal(await page.locator('#power').innerText(), power + ' %')
  }
  await tap('#menu')
  await tap('#navigation a[href="#faro"]')
  await page.waitForURL(es + '#faro')
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))

  await page.goto(new URL('index.html#chat', base).href)
  async function atChat() {
    await page.waitForFunction(() => {
      const v = document.querySelector('video')
      return v.paused && Math.abs(v.currentTime - 60.33) < 0.3
    })
  }
  await atChat()
  await tap('#lang')
  await page.waitForURL(es + '#chat')
  await atChat()

  // Follow a README link as a top-level navigation, not inside the tour player.
  for (const lang of ['en', 'es']) {
    const file = 'clips/demo-' + lang + '.mp4'
    const url = new URL(file, base).href
    await page.goto('about:blank')
    await page.setContent(`<meta name="viewport" content="width=device-width, initial-scale=1">
      <a style="display:block;padding:50px" href="${url}">Play</a>`)
    await tap('a')
    await page.waitForURL(url)
    await page.locator('video').evaluate(async v => {
      v.muted = true
      v.playsInline = true
      await v.play()
    })
    await playing(file)
    await page.locator('video').evaluate(v => { v.currentTime = 31 })
    await playing(file, 31.25)
  }

  // Use a fresh context so the previous test's video cache cannot mask a 404.
  const offline = await browser.newPage(devices['iPhone 15'])
  await offline.route('**/tour-720.mp4', route => route.fulfill({ status: 404, body: '' }))
  await offline.goto(es)
  await offline.locator('#play-tour').tap()
  await offline.waitForFunction(() => {
    const v = document.querySelector('video')
    return v.currentSrc.endsWith('/tour.mp4') && !v.paused && v.currentTime > 0.3
  })
  assert.deepEqual(errors, [])
  console.log('WebKit passed both README demos, the tour, device clips, history, subtitles, language switch, solar lab and 1080p fallback.')
} finally {
  await browser.close()
}
