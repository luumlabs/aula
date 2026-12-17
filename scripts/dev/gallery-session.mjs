// Capture a populated study session with the bundled trigonometry course, never the user's profile.
import { _electron as electron } from 'playwright'
import { cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'

const [, , work, ...languages] = process.argv
if (!work) throw Error('Pass a temporary directory')
for (const language of languages.length ? languages : ['en', 'es']) {
  const tr = (en, es) => language === 'es' ? es : en
  const dir = resolve(work, language)
  const home = mkdtempSync(join(tmpdir(), 'aula-gallery-'))
  mkdirSync(dir, { recursive: true })
  cpSync(resolve('resources/demo-course/Packs'), join(home, 'Packs'), { recursive: true })
  writeFileSync(join(home, 'settings.json'), JSON.stringify({ version: 2, onboarded: true, general: { language, name: 'Maya' } }))
  const app = await electron.launch({
    args: [resolve('.'), '--use-mock-keychain', '--hide-scrollbars'],
    env: {
      ...process.env, AULA_HOME: home, AULA_THEME: 'light', AULA_HIDDEN: '1', AULA_SKIP_ONBOARDING: '1',
      AULA_FAKE_AI: '1', AULA_NO_UPDATES: '1', AULA_NO_LOGIN_ITEM: '1', AULA_SEED: 'demo', AULA_DEMO: '1'
    }
  })
  try {
    const id = 'exam-2-math112'
    const page = await app.firstWindow()
    page.setDefaultTimeout(12000)
    await page.setViewportSize({ width: 1150, height: 900 })
    await page.waitForFunction(() => !!window.__aula)
    const go = async route => {
      await page.evaluate(r => window.__aula.navigate(r), route)
      await page.waitForTimeout(1000)
    }
    const snap = async (name, pause = 650, clip) => {
      await page.mouse.move(3, 3)
      await page.waitForTimeout(pause)
      await page.screenshot({ path: join(dir, name + '.png'), clip })
      console.log(language, name)
    }
    const button = name => page.getByRole('button', { name, exact: true })
    await go({ name: 'settings', section: 'memory' })
    const memory = page.locator('[data-settings-section="memory"]')
    const set = async (label, name) => {
      await memory.getByRole('button', { name: label, exact: true }).click()
      await page.getByRole('option', { name }).click()
    }
    await set(tr('Use in', 'Usar en'), 'MATH 101')
    await set(tr('Duration', 'Duración'), tr('Focus for 24 hours', 'Prioridad de 24 h'))
    const note = tr('Practise radians on the unit circle today', 'Practicar radianes en el círculo unitario hoy')
    await memory.getByPlaceholder(tr('Something to remember', 'Algo que deba recordar')).fill(note)
    await snap('focus')
    await memory.getByRole('button', { name: tr('Remember', 'Recordar'), exact: true }).click()
    await memory.getByText(note).first().waitFor()
    await snap('remember')
    await button(tr('Try a question', 'Probar una pregunta')).click()
    await memory.getByPlaceholder(tr('What should I review today?', '¿Qué debería repasar hoy?')).fill(
      tr('How can I practise radians?', '¿Cómo puedo practicar radianes?'))
    await set(tr('Preview in', 'Probar en'), 'MATH 101')
    await memory.getByText(tr('Current priority', 'Prioridad actual')).first().waitFor()
    await snap('memory')

    await go({ name: 'documents' })
    await snap('documents')
    await button(tr('Create document', 'Crear documento')).click()
    await page.getByRole('dialog').locator('img[draggable="false"]').waitFor({ timeout: 30000 })
    await snap('export')
    await page.keyboard.press('Escape')
    await page.waitForTimeout(450)
    await page.getByText('Unit 3 lecture notes', { exact: true }).first().click()
    await snap('reader', 1800)
    for (const name of ['home', 'calendar', 'inbox', 'stats', 'tools']) {
      await go({ name })
      await snap(name)
      if (name === 'inbox') {
        await page.getByText(tr('Automations', 'Automatizaciones'), { exact: true }).first().click()
        await snap('automations')
      }
    }
    await go({ name: 'course', id, tab: 'mistakes' })
    await snap('mistakes')
    await go({ name: 'study', mode: 'mistakes', id })
    await snap('retry')
    await go({ name: 'settings', section: 'persistent' })
    await snap('routines')

    for (const tool of ['periodic', 'chemistry', 'physics', 'geometry', 'formulas', 'stats', 'matrix', 'units', 'timer', 'calculator']) {
      await go({ name: 'tools', tool })
      if (tool === 'calculator') {
        const expression = page.getByLabel(tr('Expression', 'Operación'), { exact: true })
        await expression.fill('sqrt(3^2 + 4^2)')
        await expression.press('Enter')
        await expression.fill('1/3 + 1/6')
      }
      await snap('tool-' + tool)
    }
    await go({ name: 'tools', tool: 'grapher' })
    await snap('tool-grapher')
    const amplitude = page.locator('input[type=range]').first()
    const plot = await button('π').locator('../..').boundingBox()
    for (let i = 0; i < 13; i++) {
      await amplitude.fill(String(1 + i * 0.25))
      await snap('plot-' + i, 160, plot)
    }
    await go({ name: 'tools', tool: 'molecules' })
    const canvas = page.locator('canvas:visible, svg:has(#flat-shine)').first()
    await canvas.waitFor()
    const formula = page.getByPlaceholder(/^SF6/)
    await formula.fill('SF6')
    await formula.press('Enter')
    await snap('tool-molecules', 1500)
    const { x, y, width, height } = await canvas.boundingBox()
    await page.mouse.move(x + width / 2 - 140, y + height / 2)
    await page.mouse.down()
    for (let i = 0; i < 16; i++) {
      await page.mouse.move(x + width / 2 - 140 + i * 20, y + height / 2 + 60 * Math.sin(i * Math.PI / 15))
      await page.waitForTimeout(145)
      await canvas.screenshot({ path: join(dir, 'spin-' + i + '.png') })
    }
    await page.mouse.up()
  } finally {
    await app.close()
    rmSync(home, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 })
  }
}
