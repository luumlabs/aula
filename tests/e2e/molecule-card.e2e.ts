import { expect, test } from 'playwright/test'
import { readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { go, homeWithDemoCourse, launch } from './helpers'

test('shows the same molecule in a lesson, labeled diagram, flashcard and printed course; the front withholds the answer', async () => {
  test.setTimeout(90_000)
  const pack = 'exam-2-math112', skill = 'reference-angles'
  const sample = JSON.parse(readFileSync(resolve(__dirname, '../../docs/examples/functional-group-card.json'), 'utf8'))
  sample.figure.alt = 'This deliberately gives away the hydroxyl group.'
  sample.figure.drawing.items[0].name = 'Private author note'
  const home = homeWithDemoCourse(), folder = join(home, 'Packs', pack)
  for (const name of readdirSync(join(folder, 'skills'))) {
    const file = join(folder, 'skills', name), data = JSON.parse(readFileSync(file, 'utf8'))
    data.cards = data.id === skill ? [sample] : []
    if (data.id === skill) data.lesson = [
      { type: 'drawing', id: 'molecule-lesson', title: 'Two-carbon chain', ...sample.figure.drawing },
      { type: 'labeled', id: 'molecule-labeled', title: 'The terminal group', alt: 'Chain terminating in O–H', labels: 'numbers', practice: true, drawing: sample.figure.drawing, parts: sample.figure.parts }
    ]
    writeFileSync(file, JSON.stringify(data))
  }
  const progressFile = join(folder, 'progress.json'), progress = JSON.parse(readFileSync(progressFile, 'utf8'))
  writeFileSync(progressFile, JSON.stringify({ ...progress, settings: { ...progress.settings, lessonMode: 'reading' } }))
  const { app, page } = await launch({ home })
  try {
    await go(page, { name: 'study', id: pack, mode: 'learn', skill })
    for (const kind of ['drawing', 'labeled']) {
      const block = page.locator(`[data-block="${kind}"]`).first()
      await expect(block.getByText('O', { exact: true })).toBeVisible()
      await expect(block.getByText('H', { exact: true })).toBeVisible()
      await expect(block.locator('svg path[d^="M"]').first()).toBeAttached()
    }
    await go(page, { name: 'study', id: pack, mode: 'cards', skill })
    const front = page.getByRole('button', { name: 'Question', exact: true })
    await expect(front).toHaveAccessibleDescription(/Which functional group/)
    await expect(front).not.toHaveAccessibleDescription(/hydroxyl|CCO|private author/i)
    const image = front.getByRole('img', { name: /80%.*62%/ })
    await expect(image).toBeVisible()
    await expect(image.getByText('O', { exact: true })).toBeVisible()
    expect(await image.locator('svg').count()).toBeGreaterThanOrEqual(2)
    await expect(image.locator('[data-ask-label]')).toHaveCount(0)
    expect(await front.ariaSnapshot()).not.toMatch(/hydroxyl|private author|CCO/i)
    await front.press('Enter')
    await expect(page.getByRole('button', { name: 'Answer', exact: true })).toHaveAccessibleDescription(/hydroxyl group/i)

    // Observe the actual hidden Chromium page at the instant Aula hands it to printToPDF.
    await app.evaluate(({ app: electron }) => {
      electron.on('browser-window-created', (_event, window) => {
        const print = window.webContents.printToPDF.bind(window.webContents)
        window.webContents.printToPDF = async (settings) => {
          const probe = await window.webContents.executeJavaScript(`(() => {
            const front = document.querySelector('.pd-card:not(.pd-back)'), back = document.querySelector('.pd-card.pd-back')
            return { front: front?.textContent, image: front?.querySelector('[role="img"]')?.getAttribute('aria-label'), paths: front?.querySelectorAll('svg path').length, back: back?.textContent }
          })()`)
          Object.assign(electron, { moleculePrintProbe: probe })
          return print(settings)
        }
      })
    })
    const saved = await page.evaluate(async (id) => {
      const client = (globalThis as unknown as { aula: { invoke(m: string, a: unknown): Promise<{ ok: boolean }> } }).aula
      return await client.invoke('documents.save', { request: { kind: 'flashcards', courseID: id, format: 'pdf' }, target: 'course' })
    }, pack)
    expect(saved.ok).toBe(true)
    const print = await app.evaluate(({ app: electron }) => (electron as unknown as { moleculePrintProbe: { front: string; image: string; paths: number; back: string } }).moleculePrintProbe)
    expect(print.front).toContain('Which functional group')
    expect(print.image).toMatch(/80%.*62%/)
    expect(print.front + print.image).not.toMatch(/hydroxyl|CCO|private author/i)
    expect(print.paths).toBeGreaterThanOrEqual(3)
    expect(print.back).toMatch(/hydroxyl group/i)
  } finally {
    await app.close()
    rmSync(home, { recursive: true, force: true })
  }
})
