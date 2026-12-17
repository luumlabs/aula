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
  await playing('missing-piece-720.mp4')
  assert.equal(await page.locator('video').evaluate(v => v.textTracks[0].mode), 'showing')
  await tap('[data-tab=trailer]')
  await playing('trailer.mp4')
  assert.ok(await page.locator('#trailer-info').isVisible())
  assert.equal(await page.locator('#direct').getAttribute('href'), new URL('clips/trailer.mp4', base).href)
  assert.match(await page.locator('#mp4').getAttribute('href'), /Aula-30s-CC\.mp4$/)
  assert.ok(await page.locator('video').evaluate(v => v.textTracks[0].mode === 'showing' && Math.abs(v.duration - 30) < 0.1))
  await tap('#watch-film')
  await playing('missing-piece-720.mp4')
  assert.ok(await page.locator('#chapters').isVisible())
  assert.match(await page.locator('#mp4').getAttribute('href'), /Aula-The-Missing-Piece-CC\.mp4$/)
  await tap('a[href="#stats"]')
  await playing('missing-piece-720.mp4', 115.75)
  for (const device of ['iphone', 'ipad', 'mac']) {
    await tap('[data-tab=' + device + ']')
    await playing(device + '-es.mp4')
    assert.equal(await page.locator('video track').count(), 0)
  }
  await page.goBack()
  await page.waitForSelector('[data-tab=ipad][aria-current=true]')
  await tap('[data-tab=tour]')
  await playing('missing-piece-720.mp4')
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
      return v.paused && Math.abs(v.currentTime - 44.5) < 0.3
    })
  }
  await atChat()
  await tap('#lang')
  await page.waitForURL(es + '#chat')
  await atChat()

  await page.goto(new URL('index.html#trailer', base).href)
  await page.waitForSelector('[data-tab=trailer][aria-current=true]')
  await tap('[data-tab=trailer]')
  await playing('trailer.mp4')
  assert.equal(await page.locator('video').evaluate(v => v.textTracks[1].mode), 'showing')
  assert.ok((await page.locator('#lang').getAttribute('href')).endsWith('#trailer'))

  // The README opens the standalone files directly, including on narrow phones.
  for (const lang of ['en', 'es']) {
    for (const site of ['garden', 'studio']) {
      await page.goto(new URL(site + '-' + lang + '.html', base).href)
      const nav = page.locator('.ap-index button')
      const count = site === 'garden' ? 3 : 6
      assert.equal(await nav.count(), count)
      const answers = ['8 m', '70%', lang === 'es' ? 'Aumentar el riego' : 'Water the tree']
      for (let i = 0; i < count; i++) {
        await nav.nth(i).tap()
        const slider = page.locator('.ap-viewer input[type=range]').first()
        await slider.fill(await slider.getAttribute('min'))
        const before = await page.locator('.ap-viewer').innerText()
        await slider.fill(await slider.getAttribute('max'))
        assert.notEqual(await page.locator('.ap-viewer').innerText(), before)
        if (site === 'garden') {
          await page.getByRole('button', { name: lang === 'es' ? 'Practicar' : 'Practice', exact: true }).tap()
          await page.getByRole('button', { name: answers[i], exact: true }).tap()
          assert.ok((await page.locator('.ap-banner').innerText()).includes((i + 1) + ' / 3'))
        }
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
      }
    }
  }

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
  await offline.route('**/missing-piece-720.mp4', route => route.fulfill({ status: 404, body: '' }))
  await offline.goto(es)
  await offline.locator('#play-tour').tap()
  await offline.waitForFunction(() => {
    const v = document.querySelector('video')
    return v.currentSrc.endsWith('/missing-piece.mp4') && !v.paused && v.currentTime > 0.3
  })
  assert.deepEqual(errors, [])
  console.log('WebKit passed the interactive galleries, README demos, tour, device clips, history, subtitles, language switch, solar lab and 1080p fallback.')
} finally {
  await browser.close()
}
