// Record a chat quiz and a flashcard review with the bundled course, in disposable profiles.
import { _electron as electron } from 'playwright'
import { cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'

if (!process.argv[2]) throw Error('Pass a temporary directory for the frames')
const id = 'exam-2-math112'
for (const language of ['en', 'es']) {
  const dir = resolve(process.argv[2], language)
  const home = mkdtempSync(join(tmpdir(), 'aula-gallery-'))
  mkdirSync(dir, { recursive: true })
  cpSync(resolve('resources/demo-course/Packs'), join(home, 'Packs'), { recursive: true })
  writeFileSync(join(home, 'settings.json'), JSON.stringify({ version: 2, onboarded: true, general: { language, name: 'Maya' } }))
  const app = await electron.launch({
    args: [resolve('.'), '--use-mock-keychain', '--hide-scrollbars'],
    env: {
      ...process.env, AULA_HOME: home, AULA_THEME: 'light', AULA_HIDDEN: '1', AULA_SKIP_ONBOARDING: '1',
      AULA_FAKE_AI: '1', AULA_NO_UPDATES: '1', AULA_NO_LOGIN_ITEM: '1'
    }
  })
  try {
    const page = await app.firstWindow()
    page.setDefaultTimeout(15000)
    await page.setViewportSize({ width: 1100, height: 900 })
    await page.waitForFunction(() => !!window.__aula)
    const go = async route => {
      await page.evaluate(r => window.__aula.navigate(r), route)
      await page.waitForTimeout(650)
    }
    const snap = async (name, clip) => {
      await page.mouse.move(2, 2)
      await page.waitForTimeout(750)
      await page.screenshot({ path: join(dir, name + '.png'), clip })
    }
    await go({ name: 'chat' })
    const box = page.locator('textarea').last()
    await box.fill(language === 'es' ? 'Hazme un cuestionario rápido' : 'Give me a quick quiz')
    await box.press('Enter')
    const quiz = page.locator('[data-studyset="quiz"]')
    const start = quiz.getByRole('button', { name: /Start|Empezar/ }).first()
    await start.waitFor()
    await snap('quiz-0', { x: 301, y: 60, width: 784, height: 380 })
    await start.click()
    const correct = quiz.getByRole('radio').filter({ hasText: '±2' })
    await correct.waitFor()
    const question = { x: 336, y: 230, width: 743, height: 525 }
    await snap('quiz-1', question)
    await correct.click()
    await snap('quiz-2', question)
    await quiz.getByRole('button', { name: /^(Check|Comprobar)/ }).click()
    await quiz.getByRole('button', { name: /Next|Siguiente/ }).waitFor()
    await snap('quiz-3', question)

    await go({ name: 'study', id, mode: 'cards' })
    const card = { x: 196, y: 131, width: 708, height: 531 }
    await snap('cards-0', card)
    await page.keyboard.press('Space')
    const good = page.getByRole('button', { name: /Good|Bien/ }).first()
    await good.waitFor()
    await snap('cards-1', card)
    await good.click()
    await snap('cards-2', card)
  } finally {
    await app.close()
    rmSync(home, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 })
  }
}
