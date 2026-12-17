// The screenshots and all animation frames come from the desktop app or its exported activities.
import { execFileSync } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { captures, writeIndex } from './gallery-index.mjs'

const styles = `<style>
.spread{background:var(--paper);padding:34px 44px;gap:27px}
.spread h2{font-size:52px;line-height:1.06}
.spread small,.tile small{display:block;font:600 20px/1.3 Inter;color:var(--ink);margin-bottom:20px}
.spread section{flex:1;min-width:0}
.spread .window{width:558px}
.live{background:#fffdf7;padding:28px 36px}
.live h2{font-size:49px}
.live .window{box-shadow:none;border-radius:18px;width:565px;background:transparent}
.live b{display:inline-flex;align-items:center;gap:16px;background:var(--ink);border-radius:40px;font:600 22px Inter;color:white;margin-top:26px;padding:15px 22px}
.live svg{width:18px;height:18px}
.tile{flex-direction:column;align-items:start;padding:24px 30px 30px;gap:14px;background:var(--paper)}
.tile h2{font-size:44px}
.tile small{margin:0;font-size:19px}
.tile .window{width:100%;box-shadow:0 1px 3px #20120424}
.tile img{object-fit:contain;height:386px;background:white}
</style>`

export async function extraGallery({ browser, render, dir, dest, work, lang, frame, out, url, tr, encoder }) {
  const screens = join(dest, 'screens')
  mkdirSync(screens, { recursive: true })
  for (const name of captures) {
    await render(join(screens, name + '-' + lang + '.jpg'), 1150, 900, `<main><img src="${frame(name)}"></main>`)
  }
  writeIndex(lang)
  const movie = async (name, width, height, frames, poster, pingPong = false) => {
    const shots = []
    for (const [i, [html, ticks]] of frames.entries()) {
      const file = name + '-view-' + i + '.png'
      await render(join(dir, file), width, height, styles + html)
      if (i === poster) await render(out(name), width, height, styles + html)
      shots.push({ file, ticks })
    }
    if (pingPong) shots.push(...shots.slice(1, -1).reverse())
    const plan = join(dir, name + '-view.json')
    writeFileSync(plan, JSON.stringify(shots))
    execFileSync(encoder, [plan, out(name, 'gif')])
  }
  const pairs = [
    ['day', '#f4e5d8', '#9e462a', tr('Your week', 'Tu semana'), [
      ['home', tr('What’s due<br><i>today?</i>', '¿Qué toca<br><i>hoy?</i>')],
      ['calendar', tr('Find time<br><i>to study.</i>', 'Haz hueco<br><i>para estudiar.</i>')],
      ['inbox', tr('Catch a new<br><i>assignment.</i>', 'Revisa las<br><i>entregas.</i>')],
      ['automations', tr('Check Canvas<br><i>on schedule.</i>', 'Programa<br><i>avisos.</i>')]
    ]],
    ['progress', '#e6ecdf', '#346246', tr('After practice', 'Tras practicar'), [
      ['mistakes', tr('See what<br><i>you missed.</i>', 'Mira en qué<br><i>fallaste.</i>')],
      ['retry', tr('Give it<br><i>another go.</i>', 'Vuelve a<br><i>intentarlo.</i>')],
      ['stats', tr('Track your<br><i>progress.</i>', 'Sigue tu<br><i>progreso.</i>')]
    ]],
    ['paper', '#e6ebf1', '#315574', tr('From notes to print', 'De los apuntes al papel'), [
      ['documents', tr('Gather<br><i>your PDFs.</i>', 'Reúne<br><i>tus PDF.</i>')],
      ['reader', tr('Read and<br><i>annotate.</i>', 'Lee y<br><i>anota.</i>')],
      ['export', tr('Print a<br><i>study guide.</i>', 'Imprime<br><i>una guía.</i>')]
    ]],
    ['memory', '#f6ead4', '#924222', tr('Study memory', 'Memoria de estudio'), [
      ['focus', tr('Pick a goal<br><i>for today.</i>', 'Elige una<br><i>prioridad.</i>')],
      ['remember', tr('Keep it for<br><i>24 hours.</i>', 'Guárdala<br><i>24 horas.</i>')],
      ['memory', tr('Check what<br><i>Aula recalls.</i>', 'Mira qué<br><i>recuerda.</i>')]
    ]]
  ]
  for (const [name, paper, ink, label, states] of pairs) {
    const shots = states.map(([src, title], i) => {
      const steps = states.map((_, n) => `<span class="${i === n ? 'on' : ''}"></span>`).join('')
      const flip = ['memory','paper'].includes(name) ? 'reverse' : ''
      return [`<main class="spread ${flip}" style="--paper:${paper};--ink:${ink}">
        <section><small>${label}</small><h2>${title}</h2><div class="progress">${steps}</div></section>
        <div class="window"><img src="${frame(src)}"></div></main>`, 22]
    })
    await movie(name, 1000, 510, shots, name === 'day' ? 1 : states.length - 1)
  }

  // Move back through the same parameter values so that neither loop jumps at the seam.
  for (const [name, count, paper, ink, label, headline] of [
    ['spin', 16, '#e0ece2', '#316046', tr('Chemistry', 'Química'), tr('Rotate a molecule.', 'Gira una molécula.')],
    ['plot', 13, '#e2eaf2', '#2e526b', tr('Mathematics', 'Matemáticas'), tr('Change the amplitude.', 'Cambia la amplitud.')]
  ]) {
    const shots = Array.from({ length: count }, (_, i) => [
      `<main class="tile" style="--paper:${paper};--ink:${ink}"><small>${label}</small><h2>${headline}</h2>
       <div class="window"><img src="${frame(name + '-' + i)}"></div></main>`,
      i === 0 || i === count - 1 ? 6 : 1
    ])
    await movie(name, 540, 545, shots, name === 'spin' ? 12 : 9, true)
  }

  // Record the very same HTML the reader opens by selecting a preview on GitHub.
  const page = await browser.newPage({ viewport: { width: 820, height: 1200 }, colorScheme: 'light' })
  try {
    for (const name of ['garden', 'studio']) {
      const garden = name === 'garden'
      await page.goto(url(join(work, name + '-' + lang + '.html')))
      const moves = garden
        ? [[0, [7, 6]], [1, [-42, 0]], [2, [5, 32, 65, 100]]]
        : [[0, [2.5, 1.5]], [1, [400, 800]], [2, [170, 340]], [3, [40, 80]], [4, [0, 2]], [5, [1, 3]]]
      const titles = garden ? [
        tr('Plan <i>24 m².</i>', 'Diseña <i>24 m².</i>'),
        tr('Catch the<br><i>sunlight.</i>', 'Capta la<br><i>luz del sol.</i>'),
        tr('Grow an<br><i>apple tree.</i>', 'Cultiva un<br><i>manzano.</i>')
      ] : [
        tr('Balance<br><i>the lever.</i>', 'Equilibra<br><i>la palanca.</i>'),
        tr('Dilute<br><i>a solution.</i>', 'Diluye<br><i>la mezcla.</i>'),
        tr('Change<br><i>the pitch.</i>', 'Cambia<br><i>el tono.</i>'),
        tr('Speed up<br><i>the beat.</i>', 'Acelera<br><i>el ritmo.</i>'),
        tr('Switch<br><i>the tense.</i>', 'Cambia el<br><i>tiempo verbal.</i>'),
        tr('Run a<br><i>print shop.</i>', 'Dirige una<br><i>imprenta.</i>')
      ]
      const label = garden ? tr('An interactive website', 'Una web interactiva') : tr('Six experiments', 'Seis experimentos')
      const cta = garden ? tr('Open the garden', 'Abre el huerto') : tr('Try them', 'Pruébalos')
      const shots = []
      for (const [i, positions] of moves) {
        await page.locator('.ap-index button').nth(i).click()
        for (const [j, value] of positions.entries()) {
          await page.locator('.ap-viewer input[type=range]').first().fill(String(value))
          await page.mouse.move(1, 1)
          await page.waitForTimeout(440)
          await page.evaluate(() => Promise.all([...document.images].map(img => img.decode())))
          const shot = name + '-' + i + '-' + j
          await page.locator('.ap-viewer').screenshot({ path: join(dir, shot + '.png') })
          shots.push([`<main class="spread live ${garden ? '' : 'reverse'}" style="--ink:${garden ? '#346246' : '#a13f26'}">
            <section><small>${label}</small><h2>${titles[i]}</h2>
              <b>${cta}<svg viewBox="0 0 20 20"><path d="M2 10H18M10 2L18 10L10 18" fill="none" stroke="white" stroke-width="2.5"/></svg></b>
            </section><div class="window"><img src="${frame(shot)}"></div></main>`, j + 1 === positions.length ? 15 : 7])
        }
      }
      await movie(name, 1000, 534, shots, garden ? shots.length - 1 : 0)
    }
  } finally {
    await page.close()
  }
}
