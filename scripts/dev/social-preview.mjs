// Portada social y montaje de las dos demos con las capturas de showcase.mjs.
// npx electron scripts/dev/social-preview.mjs [salida.png] | --tour DIRECTORIO CODIFICADOR
import { app, BrowserWindow, nativeImage } from 'electron'
import { execFileSync } from 'node:child_process'
import { copyFileSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const media = resolve('docs/media')
const landing = join(media, 'landing')
const uri = (path) => pathToFileURL(resolve(path)).href
const args = process.argv.slice(2)
const tour = args.indexOf('--tour')
const font = (name, style) => {
  const family = name.toLowerCase()
  const path = 'node_modules/@fontsource-variable/' + family + '/files/' + family + '-latin-wght-' + style + '.woff2'
  return 'data:font/woff2;base64,' + readFileSync(path).toString('base64')
}

// El lienzo sólo añade la rotulación. El vídeo, la práctica y la curva vienen del propio reproductor y de Intuición.
async function setup(icon, sprite, fonts) {
  const image = async (url) => {
    const el = new Image()
    el.src = url
    await el.decode()
    return el
  }
  const badge = await image(icon),
    strip = await image(sprite)
  for (const [name, style, url] of fonts) {
    document.fonts.add(await new FontFace(name, 'url(' + url + ')', { style, weight: '100 900' }).load())
  }
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')
  const rounded = (x, y, w, h, r) => {
    ctx.beginPath()
    ctx.roundRect(x, y, w, h, r)
  }
  const arch = (frame, x, y, size) => {
    const w = strip.width / 8,
      h = strip.height / 3
    ctx.drawImage(strip, (frame % 8) * w, Math.floor(frame / 8) * h, w, h, x, y, size, size)
  }
  const ink = '#29231f',
    rust = '#ab492c',
    paper = '#faf7f0'
  const line = (text, x, y, font, max, color = ink) => {
    ctx.fillStyle = color
    ctx.font = font
    if (ctx.measureText(text).width > max) throw new Error('Rótulo largo: ' + text)
    ctx.fillText(text, x, y)
  }
  window.render = async ({ url, variant, text, pose, section }) => {
    const src = url ? await image(url) : null
    const social = variant === 'social'
    const mark = variant === 'mark'
    const memory = variant === 'memory'
    canvas.width = mark ? 176 : memory ? 660 : 1280
    canvas.height = mark ? 176 : memory ? 479 : social ? 640 : 720
    const mid = canvas.height / 2
    ctx.imageSmoothingQuality = 'high'
    ctx.fillStyle = paper
    if (mark) {
      rounded(0, 0, 176, 176, 40)
      ctx.fillStyle = '#fdfbf7'
      ctx.fill()
      arch(pose, 22, 22, 132)
    } else if (memory) {
      ctx.fillRect(0, 0, 660, 479)
      ctx.drawImage(src, 0, Math.round(mid - src.height / 2))
    } else {
      ctx.fillRect(0, 0, 1280, mid * 2)
      if (social) ctx.drawImage(badge, 52, 46, 116, 116)
      else arch(pose, 68, 62, 77)
      line('Aula', social ? 176 : 162, 130, '530 68px Newsreader', 300)
      const [a, b, c, d, e, f] = text
      line(a, 70, mid - 65, '490 56px Newsreader', 458)
      line(b, 70, mid - 3, 'italic 500 56px Newsreader', 458, rust)
      for (const [i, t] of [c, d, e].entries()) if (t) line(t, 72, mid + 64 + i * 34, '420 23px Inter', 448, '#514941')
      if (social) line(f, 72, 569, '500 18px Inter', 500, '#695f54')
      else {
        for (let i = 0; i < 5; i++) {
          ctx.fillStyle = i <= section ? rust : '#ded6c8'
          rounded(72 + i * 31, 628, 24, 5, 2.5)
          ctx.fill()
        }
        line(f, 245, 637, '550 18px Inter', 300, '#6c5748')
      }
      const k = Math.min(695 / src.width, (mid * 2 - 88) / src.height)
      const w = Math.round(k * src.width),
        h = Math.round(k * src.height)
      const x = Math.round(877 - w / 2),
        y = Math.round(mid - h / 2)
      ctx.save()
      ctx.shadowColor = '#5d3c2130'
      ctx.shadowOffsetY = 19
      ctx.shadowBlur = 38
      ctx.fillStyle = '#fffdfa'
      rounded(x, y, w, h, 20)
      ctx.fill()
      ctx.restore()
      ctx.clip()
      ctx.drawImage(src, x, y, w, h)
    }
    return canvas.toDataURL('image/png').split(',')[1]
  }
}

const titles = {
  en: [
    [
      'How does the sun',
      'light a lamp?',
      'Ask for an animated video.',
      'Pause it, go back or jump',
      'straight to the solar panel.',
      'Animation'
    ],
    [
      'What came',
      'second?',
      'Put the scenes back in order.',
      'If you miss one, replay just',
      'that part of the explanation.',
      'Recall'
    ],
    [
      'Sketch your',
      'prediction.',
      'Water flows at a steady rate.',
      'Will the water level rise',
      'at a steady rate, too?',
      'Intuition'
    ],
    [
      'One fifth full.',
      'How high?',
      'At 20% of the volume, the',
      'water is already more than',
      'halfway up the glass.',
      'Intuition'
    ],
    [
      'From your notes',
      'to a course.',
      'Bring a PDF or class slides.',
      'Study with short lessons,',
      'practice and timed exams.',
      'Courses'
    ],
    [
      'What should I',
      'review today?',
      'Aula schedules your cards',
      'and brings back questions',
      'you found difficult.',
      'Daily review'
    ]
  ],
  es: [
    [
      'Del sol a',
      'una bombilla.',
      'Pide un vídeo animado.',
      'Haz una pausa, retrocede o',
      'salta directo al panel solar.',
      'Animación'
    ],
    [
      '¿Qué pasó',
      'después?',
      'Ordena las escenas de memoria.',
      'Si fallas un paso, vuelve a ver',
      'justo esa parte de la explicación.',
      'Memoria'
    ],
    [
      'Dibuja tu',
      'predicción.',
      'El agua entra a ritmo constante.',
      '¿Subirá también el nivel del',
      'agua a ritmo constante?',
      'Intuición'
    ],
    [
      'Un quinto del',
      'volumen.',
      'Con solo un 20 % del volumen,',
      'el agua ya supera la mitad',
      'de la altura de la copa.',
      'Intuición'
    ],
    [
      'De tus apuntes',
      'a un curso.',
      'Trae un PDF o diapositivas.',
      'Estudia con lecciones breves,',
      'ejercicios y simulacros.',
      'Cursos'
    ],
    ['¿Qué repaso', 'hoy?', 'Aula programa tus tarjetas', 'y recupera las preguntas', 'que te costaron más.', 'Repaso diario']
  ]
}

app.dock?.hide()
app
  .whenReady()
  .then(async () => {
    const page = new BrowserWindow({ show: false, webPreferences: { sandbox: true } })
    // Página local estática para que las imágenes file: se puedan pintar sin desactivar la seguridad.
    await page.loadFile(join(media, 'aula-icon.png'))
    const run = (fn, ...values) => page.webContents.executeJavaScript('(' + fn + ')(...' + JSON.stringify(values) + ')')
    await run(
      setup,
      uri(join(media, 'aula-icon.png')),
      uri('src/renderer/src/design/paint/arch-light.webp'),
      [
        ['Inter', 'normal'],
        ['Newsreader', 'normal'],
        ['Newsreader', 'italic']
      ].map(([name, style]) => [name, style, font(name, style)])
    )
    const render = async (file, data) => {
      const png = Buffer.from(await run((o) => window.render(o), data), 'base64')
      writeFileSync(file, file.endsWith('.jpg') ? nativeImage.createFromBuffer(png).toJPEG(91) : png)
    }
    if (tour !== -1) {
      const root = resolve(args[tour + 1]),
        encoder = resolve(args[tour + 2])
      const encode = (dir, name, shots, ext = 'gif') => {
        const plan = join(dir, name + '.json')
        writeFileSync(plan, JSON.stringify(shots))
        const file = name + '.' + ext
        execFileSync(encoder, [plan, join(dir, file)], { stdio: 'inherit' })
        copyFileSync(join(dir, file), join(media, ext === 'gif' ? 'landing' : 'demo', file))
      }
      const shot = (name, ticks = 1) => ({ file: name + '.png', ticks })
      const all = (n, fn) => Array.from({ length: n }, (_, i) => fn(i))
      const poses = [8, 9, 10, 11, 16, 17, 18, 19, 20, 21, 22, 23, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]
      for (const pose of new Set(poses)) await render(join(root, 'mark-' + pose + '.png'), { variant: 'mark', pose })
      encode(
        root,
        'arch',
        poses.map((p, i) => shot('mark-' + p, i === poses.length - 1 ? 18 : p < 8 ? 1 : p < 12 ? 3 : 2))
      )
      for (const lang of ['en', 'es']) {
        const dir = join(root, lang)
        const local = (name) => uri(join(dir, name))
        const count = readdirSync(dir).filter((x) => /^film-\d+\.png$/.test(x)).length
        const film = all(count, (i) => shot('film-' + i))
        const draw = all(60, (i) => shot('draw-' + i, i === 0 ? 12 : i === 17 ? 10 : i === 59 ? 28 : 1))
        const quiz = all(5, (i) => shot('memory-' + i, [12, 7, 7, 10, 24][i]))
        for (const [name, shots, still] of [
          ['solar', film, 60],
          ['intuition', draw, 59],
          ['recall', [shot('film-' + (count - 1), 12), ...quiz, shot('film-60', 18)], 2]
        ]) {
          writeFileSync(
            join(landing, name + '-' + lang + '.jpg'),
            nativeImage.createFromPath(join(dir, shots[still].file)).toJPEG(90)
          )
          if (name === 'recall')
            for (const [i, item] of shots.entries()) {
              const file = 'quiz-' + i + '.png'
              await render(join(dir, file), { variant: 'memory', url: local(item.file) })
              shots[i] = { ...item, file }
            }
          encode(dir, name + '-' + lang, shots)
        }
        const frames = []
        const add = async (n, source, ticks, pose = 8) => {
          const label = 'clip-' + frames.length
          await render(join(dir, label + '.png'), {
            text: titles[lang][n],
            url: source,
            pose,
            section: [0, 1, 2, 2, 3, 4][n]
          })
          frames.push(shot(label, ticks))
        }
        for (const [i, item] of film.entries()) await add(0, local(item.file), 1, i < 8 ? i : 8 + (Math.floor(i / 3) % 4))
        for (const item of quiz) await add(1, local(item.file), item.ticks)
        for (let i = 52; i < 68; i++) await add(1, local('film-' + i + '.png'), 1)
        for (const [i, item] of draw.entries()) await add(i === 59 ? 3 : 2, local(item.file), item.ticks)
        for (const [n, key, ticks] of [
          [4, 'course', 32],
          [4, 'learn', 24],
          [5, 'cards', 24],
          [5, 'home', 32]
        ]) {
          await add(n, uri(join(media, 'screenshots', key + '-light-' + lang + '.png')), ticks)
        }
        encode(dir, 'aula-' + lang, frames, 'mp4')
      }
    }
    const file = args.find((s) => s.endsWith('.png')) || join(media, 'social-preview.png')
    await render(file, {
      variant: 'social',
      url: uri(join(landing, 'solar-en.jpg')),
      text: [
        'An AI tutor that',
        'draws with you.',
        'Turn your notes into lessons,',
        'watercolor animations and',
        'interactive experiments.',
        'Free & open source   ·   Windows, macOS, Linux'
      ]
    })
    console.log('✓', file)
  })
  .catch((error) => {
    console.error(error)
    app.exit(1)
  })
  .finally(() => app.quit())
