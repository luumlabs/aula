// Lienzo real de Electron, con datos desechables y sin acceso a modelos del usuario.
import { test, expect, type Page } from 'playwright/test'
import { go, homeWithDemoCourse, launch } from './helpers'

async function draw(page: Page, points: number[][]) {
  const pad = page.locator('[data-ink-pad]')
  const box = (await pad.boundingBox())!
  for (const [i, [x, y]] of points.entries()) {
    await page.mouse.move(box.x + box.width * x / 600, box.y + box.height * y / 400, { steps: i ? 4 : 1 })
    if (!i) await page.mouse.down()
  }
  await page.mouse.up()
}

test('pizarra libre, tinta real, escala independiente y trazos recuperables', async () => {
  const { page, app } = await launch()
  const errors: string[] = []
  page.on('pageerror', e => errors.push(e.message))
  try {
    await go(page, { name: 'home' })
    await page.getByRole('button', { name: 'Open sketchboard' }).click()
    const reading = page.locator('.ib-formula')
    await expect(page.locator('[data-ink-pad]')).toBeVisible()
    await draw(page, [[110, 90], [180, 175]])
    await draw(page, [[195, 96], [108, 189]])
    await expect(reading).toContainText('x')
    await page.keyboard.press('Control+z')
    await expect(reading).not.toContainText('x')
    await page.getByRole('button', { name: 'Redo', exact: true }).click()
    await expect(reading).toContainText('x')
    await page.getByRole('button', { name: 'Zoom in', exact: true }).click()
    await page.getByRole('button', { name: 'Clear page' }).click()
    await draw(page, Array.from({ length: 25 }, (_, i) => [50 + i * 20, 325 - i * 10]))
    await expect(reading).toContainText('0.5')
    await expect(page.locator('.ib-overlay')).toBeVisible()
    await page.getByRole('button', { name: 'Use vision' }).click()
    await expect(page.getByText(/Only the drawing/)).toBeVisible()
    await page.getByRole('button', { name: 'Analyze', exact: true }).click()
    await expect(page.getByText(/couldn’t read/)).toBeVisible()
    await expect(reading).toContainText('0.5')
    await page.getByRole('button', { name: 'Ask Aula', exact: true }).click()
    await expect(page.getByRole('textbox', { name: 'Message Aula…' })).toHaveValue(/0.5x/)
    await expect(page.locator('[data-role="user"]')).toHaveCount(0)
    expect(errors).toEqual([])
  } finally { await app.close() }
})

test('el chat conserva el borrador y el curso conserva el texto pendiente', async () => {
  const { page, app } = await launch()
  try {
    await go(page, { name: 'chat' })
    const box = page.getByRole('textbox', { name: 'Message Aula…' })
    await box.fill('My work')
    const open = page.getByRole('button', { name: 'Write by hand' })
    await open.click()
    await page.locator('.ib-examples button').first().click()
    await page.keyboard.press('Escape')
    await expect(box).toHaveValue('My work')
    await open.click()
    await page.getByRole('button', { name: 'Insert into message' }).click()
    await expect(box).toHaveValue('My work\ny^2=x+y+1')
    await expect(page.locator('[data-role="user"]')).toHaveCount(0)
    await go(page, { name: 'create' })
    const toggle = page.getByRole('switch', { name: 'Practice by hand' })
    await toggle.click()
    await page.getByRole('button', { name: 'Paste text' }).click()
    const pending = page.locator('main textarea').first()
    await pending.fill('Previous notes')
    await page.getByRole('button', { name: 'Add a handwritten formula' }).click()
    await page.getByRole('button', { name: 'Type instead' }).click()
    await page.getByRole('textbox', { name: 'Edit formula' }).fill('y=x^3-2')
    await page.getByRole('button', { name: 'Add to materials' }).click()
    await expect(pending).toHaveValue('Previous notes')
    await expect(toggle).toHaveAttribute('aria-checked', 'true')
    await expect(page.getByText('y=x^3-2', { exact: false }).first()).toBeVisible()
  } finally { await app.close() }
})

test('un solo papel entiende el teclado progresivo y resuelve la ecuación del ejemplo', async () => {
  const { page, app } = await launch()
  try {
    await go(page, { name: 'tools', tool: 'ink' })
    await page.locator('.ib-examples button').first().click()
    await page.getByRole('button', { name: 'Solve', exact: true }).click()
    await page.getByRole('button', { name: 'Next', exact: true }).click()
    await page.getByRole('button', { name: 'Next', exact: true }).click()
    await expect(page.locator('.ib-hand')).toHaveAttribute('aria-label', 'x=y^2-y-1')
    await page.getByRole('button', { name: 'Clear page' }).click()
    await page.getByRole('button', { name: 'Type instead' }).click()
    const edit = page.getByRole('textbox', { name: 'Edit formula' })
    for (const formula of ['y=sqrt(x)', '2=x+1']) {
      await edit.fill('')
      await edit.pressSequentially(formula)
      await expect(edit).toHaveValue(formula)
      await expect(page.locator('.ib-reply svg.ib-paper')).toBeVisible()
    }
    await edit.fill('Why does it rain?')
    await edit.press('Enter')
    await page.getByRole('button', { name: 'Diagram', exact: true }).click()
    await expect(page.locator('.ib-vision')).toContainText('aula-fake')
    await page.getByRole('button', { name: 'Dismiss', exact: true }).click()
    await expect(page.locator('.ib-formula')).toContainText('Why does it rain?')
  } finally { await app.close() }
})

test('el lápiz y el dedo no arrastran el diálogo ni pierden la tinta al rotar', async () => {
  const { page, app } = await launch()
  try {
    await page.setViewportSize({ width: 375, height: 667 })
    await go(page, { name: 'chat' })
    await page.getByRole('button', { name: 'Write by hand' }).click()
    const pad = page.locator('[data-ink-pad]')
    await expect(pad).toBeVisible()
    await page.waitForTimeout(450)
    const r = (await pad.boundingBox())!
    const client = await page.context().newCDPSession(page)
    await client.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 2 })
    const touch = (x: number, y: number, id = 1) => ({ x: r.x + x, y: r.y + y, id })
    await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [touch(50, 30)] })
    await client.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [touch(50, 80)] })
    await client.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [touch(50, 155)] })
    await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    await expect(page.locator('.ib-formula')).toContainText('1')
    expect(Math.abs((await pad.boundingBox())!.y - r.y)).toBeLessThan(3)
    for (const [type, y] of [['mousePressed', 30], ['mouseMoved', 112], ['mouseReleased', 148]] as const) {
      await client.send('Input.dispatchMouseEvent', { type, x: r.x + 110, y: r.y + y, pointerType: 'pen', button: 'left', buttons: type === 'mouseReleased' ? 0 : 1, force: 0.6 })
    }
    await expect(page.locator('.ib-formula')).toContainText('11')
    await page.setViewportSize({ width: 844, height: 390 })
    await expect(page.locator('.ib-formula')).toContainText('11')
    await page.getByRole('button', { name: 'Insert into message' }).click()
    await expect(page.getByRole('textbox', { name: 'Message Aula…' })).toHaveValue('11')
  } finally { await app.close() }
})

test('corrige cos 210° a mano junto al tutor y comprueba solo al pedirlo', async () => {
  const { page, app } = await launch({ home: homeWithDemoCourse() })
  try {
    await go(page, { name: 'study', id: 'exam-2-math112', mode: 'practice', skill: 'exact-trig-values' })
    const field = page.locator('main input[data-answer-field]').first()
    await field.fill('1/2')
    await field.press('Enter')
    await expect(page.getByRole('button', { name: 'Explain my mistake' })).toBeVisible()
    await page.getByRole('button', { name: 'Ask the tutor' }).click()
    await expect(page.locator('aside[aria-label="Your tutor"]')).toBeVisible()
    await page.getByRole('button', { name: 'Write by hand' }).first().click()
    await expect(page.locator('[data-ink-pad]')).toBeVisible()
    await page.waitForTimeout(450)
    // −√3 sobre 2. El radical abarca el 3 y la barra separa el denominador.
    for (const stroke of [
      [[127,182],[172,180]],
      [[224,137],[236,130],[250,164],[279,95],[335,94]],
      [[287,112],[300,108],[312,112],[313,122],[297,132],[310,135],[311,146],[302,155],[291,155],[285,151]],
      [[210,183],[348,181]],
      [[253,222],[259,210],[276,204],[288,207],[289,221],[252,267],[296,266]]
    ]) await draw(page, stroke)
    await expect(page.locator('.ib-cuts')).toHaveCount(0)
    const use = page.getByRole('button', { name: 'Use as answer' })
    await expect(use).toBeInViewport({ ratio: 0.95 })
    await use.click()
    await expect(field).toHaveValue('-√3/2')
    await page.getByRole('button', { name: /^Check/ }).click()
    await expect(page.getByText('Correct', { exact: true })).toBeVisible()
  } finally { await app.close() }
})
