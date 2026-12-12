// La galería de Aula se compone a partir de la aplicación. Ver README.md para grabar y montar.
import { _electron as electron } from 'playwright'
import { readFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { tmpdir } from 'node:os'
import { build } from 'esbuild'
import assert from 'node:assert/strict'
const [folder, ...names] = process.argv.slice(2)
assert(folder)
const root = resolve(folder)
const preview = { mac: [1920, 1080], ipad: [1600, 1200], iphone: [886, 1920] }
const screen = { mac: [2880, 1800], ipad: [2752, 2064], iphone: [1320, 2868], compact: [1206, 2622] }
const list = (n, fn) => Array.from({ length: n }, (_, i) => fn(i))
const hold = (s, n) => Array(n).fill(s)
const pages = [
  [
    'solar2',
    'Lecciones|animadas.',
    'Animated|lessons.',
    'Vuelve a cada paso tantas veces como quieras.',
    'Replay each step as often as you like.'
  ],
  [
    'h15',
    'Dibuja tu|respuesta.',
    'Sketch your|answer.',
    'Traza una curva y compara cómo sube el agua.',
    'Draw a curve and see how the water rises.'
  ],
  [
    'solar1',
    'Compatible con|Qwen4-35B-A3B',
    'Works with|Qwen4-35B-A3B',
    'Conecta Aula a un servidor local como LM Studio.',
    'Connect Aula to a local server like LM Studio.'
  ],
  [
    'mem1',
    '¿Qué pasó|primero?',
    'What came|first?',
    'Ordena las escenas del vídeo de memoria.',
    'Put the scenes back in order from memory.'
  ],
  [
    'quiz',
    'Ponlo a|prueba.',
    'Test what|you know.',
    'Resuelve un test en el chat y revisa la solución.',
    'Take a quiz in chat and check the solution.'
  ],
  [
    'course',
    'Del temario|al examen.',
    'From notes|to exam day.',
    'Crea un curso con tus apuntes y sigue tu progreso.',
    'Make a course from your notes and track your progress.'
  ],
  [
    'today',
    'Tu plan|de hoy.',
    'Your plan|for today.',
    'Aula organiza lecciones y repasos según tus fechas.',
    'Aula plans lessons and reviews around your deadlines.'
  ]
]
function timeline(n) {
  assert(Number.isInteger(n) && n > 0 && n <= 200)
  return [
    [
      0,
      0,
      'Del sol a la|bombilla.',
      'From sunlight|to light bulb.',
      'Sigue la energía paso a paso.',
      'Follow the energy, step by step.',
      list(n, (i) => 'f' + i),
      0.034
    ],
    [
      7.75,
      3,
      '¿Recuerdas|el orden?',
      'Remember|the order?',
      'Reconstruye la historia.',
      'Rebuild the story.',
      [...hold('mem0', 13), ...hold('mem1', 9), ...hold('mem2', 8), ...hold('mem3', 6), ...hold('memory', 14)],
      0.025
    ],
    [
      12.45,
      1,
      '¿Cómo sube|el agua?',
      'How does the|water rise?',
      'Dibuja. Compara. Experimenta.',
      'Sketch. Compare. Experiment.',
      [...hold('g0', 10), ...list(25, (i) => 'g' + i), ...list(31, (i) => 'h' + i), ...hold('h30', 6)],
      0.008
    ],
    [
      19.05,
      4,
      '¿Lo tienes|claro?',
      'Ready for|a quiz?',
      'Prueba en el chat.',
      'Try one in chat.',
      [...hold('quiz0', 20), ...hold('quiz1', 8), ...hold('quiz', 23)],
      0.007
    ],
    [
      23.9,
      6,
      'Un día|a la vez.',
      'One day|at a time.',
      'Tu plan de estudio en Aula.',
      'Your study plan in Aula.',
      list(15, (i) => 'home' + i),
      0.025
    ]
  ]
}
// En puntos CSS. Se mantiene el mismo encuadre al pasar de un fotograma a otro.
function region(device, index, motion, es) {
  const phone = device === 'iphone',
    mac = device === 'mac'
  const offset = mac ? 32 : 0
  const film = 840 + offset
  const center = mac ? 720 : 688
  const rect = (cx, y, w, h) => [cx - w / 2, y, w, h]
  if (phone) {
    return [
      [0, 83, 440, 702],
      [6, 98, 428, 660],
      [0, 0, 440, 778],
      [0, 82, 440, 713],
      [0, 84, 440, 739],
      [0, 0, 440, es ? 779 : 799],
      [0, 0, 440, es ? 711 : 690]
    ][index]
  }
  return [
    rect(film, 194, 730, 532),
    rect(center, 132, 705, motion ? 688 : 623),
    rect(film, 116, 808, 678),
    rect(film, 192, 734, 491),
    rect(film, mac ? (motion ? 200 : 233) : 195, 766, mac ? (motion ? 606 : 573) : 585),
    [0, 0, mac ? 1440 : 1376, 801],
    rect(center, 52, 1170, mac ? 840 : 673)
  ][index]
}
// Marca en las coordenadas reales del gesto. Al barajar la app las opciones, la
// casilla pulsada es la que cambia entre las dos capturas, en cada dispositivo.
async function gestures(p, device, j, raw) {
  if (![1, 2, 3].includes(j)) return []
  const phone = device === 'iphone',
    mac = device === 'mac'
  const scale = phone ? 3 : 2,
    mid = phone ? 230 : mac ? 872 : 840
  const tap = (frame, x, y, drag = false) => ({ frame, x: x * scale, y: y * scale, drag })
  async function changed(from, to, points) {
    return await p.evaluate(
      async ({ a, b, scale, points }) => {
        const image = async (url) => {
          const i = new Image()
          i.src = url
          await i.decode()
          const c = document.createElement('canvas')
          c.width = i.width / scale
          c.height = i.height / scale
          const d = c.getContext('2d', { willReadFrequently: true })
          d.drawImage(i, 0, 0, c.width, c.height)
          return d
        }
        const one = await image(a),
          two = await image(b)
        function score([x, y]) {
          const read = (c) => c.getImageData(x - 28, y - 21, 56, 42).data
          const left = read(one),
            right = read(two)
          return left.reduce((sum, l, i) => sum + Math.abs(l - right[i]), 0)
        }
        return points.sort((u, v) => score(v) - score(u))[0]
      },
      { a: data(join(root, raw, from + '.jpg'), 'image/jpeg'), b: data(join(root, raw, to + '.jpg'), 'image/jpeg'), points, scale }
    )
  }
  if (j === 1) {
    const taps = []
    const cells = [-1, 0, 1].map((k) => [mid + k * (phone ? 109 : 211), phone ? 504 : 437])
    for (const [i, t] of [13, 22, 30].entries()) taps.push(tap(t, ...(await changed('mem' + i, 'mem' + (i + 1), cells))))
    taps.push(tap(36, mid + (phone ? 108 : 259), phone ? 605 : 536))
    return taps
  }
  if (j === 3) {
    const start = phone ? 506 : mac ? 571 : 434
    const opts = list(3, (i) => [mid - (phone ? 134 : 320), start + i * 64])
    return [tap(20, ...(await changed('quiz0', 'quiz1', opts))), tap(28, phone ? 230 : mid + 287, phone ? 730 : mac ? 757 : 620)]
  }
  const [x, y, w, h] = phone ? [93, 478, 285, 144] : [mac ? 463 : 431, 463, 552, 220]
  return list(25, (i) => tap(10 + i, x + (i * w) / 24, y + h * (1 - i / 24), true))
}

const data = (file, mime) => 'data:' + mime + ';base64,' + readFileSync(file).toString('base64')
const put = (file, url) => writeFileSync(file, Buffer.from(url.split(',')[1], 'base64'))
const tmp = mkdtempSync(join(tmpdir(), 'aula-gallery-'))
const entry = join(tmp, 'main.cjs')
writeFileSync(
  entry,
  `const {app,BrowserWindow}=require('electron')
app.setPath('userData',${JSON.stringify(tmp)})
app.dock?.hide()
app.commandLine.appendSwitch('force-color-profile','srgb')
app.whenReady().then(()=>{const w=new BrowserWindow({show:false,webPreferences:{backgroundThrottling:false,sandbox:true}});w.loadURL('about:blank')})`
)
const app = await electron.launch({ args: [entry] })
try {
  const p = await app.firstWindow()
  const ink = await build({
    stdin: {
      contents: "import {underlineInk} from './src/renderer/src/design/paint/drawings'; window.brush = underlineInk",
      resolveDir: resolve('.'),
      loader: 'ts'
    },
    bundle: true,
    platform: 'browser',
    write: false
  })
  await p.addScriptTag({ content: ink.outputFiles[0].text })
  const fonts = [
    ['News', 'newsreader', 'normal'],
    ['News', 'newsreader', 'italic'],
    ['Inter', 'inter', 'normal']
  ].map(([name, f, style]) => [
    name,
    style,
    data('node_modules/@fontsource-variable/' + f + '/files/' + f + '-latin-wght-' + style + '.woff2', 'font/woff2')
  ])
  await p.evaluate(
    async ({ fonts, src }) => {
      for (const [name, style, url] of fonts) {
        const font = new FontFace(name, 'url(' + url + ')', { style, weight: '100 900' })
        document.fonts.add(await font.load())
      }
      window.logo = new Image()
      window.logo.src = src
      await window.logo.decode()
    },
    { fonts, src: data('src/renderer/src/design/paint/arch-light.webp', 'image/webp') }
  )
  async function paint({ width: W, height: H, phone, index, crop, source, title, sub }) {
    const movie = !source,
      L = phone ? 440 : 1440,
      K = W / L,
      V = H / K
    const canvas = (w = W, h = H) => Object.assign(document.createElement('canvas'), { width: w, height: h })
    const out = canvas(),
      c = out.getContext('2d'),
      accent = canvas(),
      a = accent.getContext('2d')
    c.scale(K, K)
    a.scale(K, K)
    c.imageSmoothingQuality = 'high'
    const colors = [
      ['#a64126', '#8dbdda', '#ffc461'],
      ['#225a72', '#fac464', '#78b7ce'],
      ['#904128', '#f38a65', '#f8c56f'],
      ['#355f51', '#7eb99e', '#ffc260'],
      ['#703d57', '#d19fb4', '#ffbd76'],
      ['#2f5778', '#96b0d4', '#8abbad'],
      ['#a6442a', '#ea9279', '#90bbd0']
    ]
    const [red, dye, second] = colors[index],
      black = '#292520'
    let s = 6784 + index * 105
    const r = () => (s = (Math.imul(1664525, s) + 1013904223) >>> 0) / 4294967296
    c.fillStyle = '#fbf7ee'
    c.fillRect(0, 0, L, V)
    // Veladuras irregulares de baja opacidad y fibra del papel, sólo en el fondo.
    function pool(x, y, w, h, color, density) {
      c.save()
      c.translate(x, y)
      c.rotate(-0.23)
      c.scale(w, h)
      c.fillStyle = color
      c.globalAlpha = density
      for (let j = 0; j < 28; j++) {
        c.beginPath()
        const scale = 0.66 + r() * 0.43,
          shift = r() * 0.4 - 0.2
        for (let i = 0; i <= 240; i++) {
          const t = (i * Math.PI) / 120
          const radius = scale + 0.09 * Math.sin(t * 4) + 0.02 * Math.cos(t * 16) + r() * 0.05
          c.lineTo(radius * Math.cos(t) + shift, radius * Math.sin(t))
        }
        c.closePath()
        c.fill()
      }
      c.restore()
    }
    pool(0.81 * L, 0.73 * V, 0.69 * L, 0.48 * V, dye, 0.036)
    pool(0.06 * L, 0.94 * V, 0.46 * L, 0.21 * V, second, 0.028)
    pool(0.98 * L, 0.07 * V, 0.29 * L, 0.34 * V, second, 0.017)
    pool(0.06 * L, 0.01 * V, 0.27 * L, 0.13 * V, dye, 0.009)
    const pixels = c.getImageData(0, 0, W, H),
      b = pixels.data
    for (let i = 0; i < b.length; i += 4) {
      const noise = (r() + r() - 1) * 9
      b[i] += noise
      b[i + 1] += noise
      b[i + 2] += noise
    }
    c.putImageData(pixels, 0, 0)
    // Logotipo generado del mismo atlas de acuarela que Hoy y el chat.
    const size = Math.round((phone ? 37 : 66) * K)
    function stamp(i) {
      const n = canvas(size, size),
        d = n.getContext('2d')
      d.imageSmoothingQuality = 'high'
      const tile = window.logo.width / 8
      d.drawImage(window.logo, (i % 8) * tile, Math.floor(i / 8) * tile, tile, tile, 0, 0, size, size)
      return n
    }
    const left = phone ? L / 2 : 69,
      iconX = phone ? left - 49 : left - 5,
      iconY = phone ? 24 : V * 0.09
    const mark = [Math.round(iconX * K), Math.round(iconY * K)]
    const font = (pt, em = false, weight = 510, family = 'News') => {
      c.font = (em ? 'italic ' : '') + weight + ' ' + pt + 'px ' + family
      c.letterSpacing = -pt * (family === 'News' ? 0.036 : 0.012) + 'px'
    }
    if (!movie) c.drawImage(stamp(8), iconX, iconY, size / K, size / K)
    font(phone ? 29 : 51, false, 560)
    c.fillStyle = black
    c.fillText('Aula', iconX + (size / K) * 1.14, iconY + (size / K) * 0.786)
    const rows = title.split('|')
    const maxWidth = phone ? 393 : movie ? 421 : 459
    let pt = phone ? 55 : movie ? 89 : 102
    function widths() {
      return rows.map((word, i) => {
        font(pt, !!i, i ? 440 : 515)
        return c.measureText(word).width
      })
    }
    pt *= Math.min(1, maxWidth / Math.max(...widths()))
    let baseline = (phone ? 121 : V * 0.445) + (phone ? 0 : (94 - pt) * 0.31)
    const line = []
    c.textAlign = phone ? 'center' : 'left'
    for (const [i, word] of rows.entries()) {
      const italic = i > 0 && index !== 2
      font(pt, italic, i ? 455 : 515)
      c.fillStyle = i ? red : black
      c.fillText(word, left, baseline)
      if (i) {
        const w = c.measureText(word).width
        const x = left - (phone ? w / 2 : 0),
          h = pt * 0.145
        const y = baseline + pt * (index === 2 ? 0.195 : 0.128)
        line.push(Math.floor((x - 2) * K), Math.ceil((x + w + 3) * K))
        a.save()
        a.translate(x, y)
        a.fillStyle = red
        a.globalAlpha = 0.72
        for (const stroke of window.brush(w, h, 'gallery' + index).strokes) a.fill(new Path2D(stroke.d))
        a.restore()
      } else baseline += pt * 0.98
    }
    if (!movie) c.drawImage(accent, 0, 0, L, V)
    const bodyPt = phone ? 17 : movie ? 29 : 30
    font(bodyPt, false, 440, 'Inter')
    c.fillStyle = '#494338'
    let str = '',
      y = baseline + (phone ? 43 : pt * 0.39 + 43)
    function writeRow() {
      if (c.measureText(str).width > maxWidth) throw Error('Text overflow ' + str)
      c.fillText(str, left, y)
      y += bodyPt * 1.34
    }
    for (const word of sub.split(' ')) {
      const trial = str ? str + ' ' + word : word
      if (str && c.measureText(trial).width > (phone ? 360 : maxWidth - 12)) {
        writeRow()
        str = word
      } else str = trial
    }
    writeRow()
    const ratio = crop[2] / crop[3]
    const wide = movie ? 844 : 809
    let w = phone ? 399 : Math.min(wide, V * 0.885 * ratio)
    let h = w / ratio
    let x = phone ? (L - w) / 2 : (movie ? 971 : 992) - w / 2
    const top = phone ? Math.max(y + 4, Math.min((V - h) * 0.8, movie ? 289 : 299, V - h - 24)) : (V - h) / 2
    if (phone && top + h > V - 16) {
      h = V - 16 - top
      crop[3] = (h * crop[2]) / w
    }
    if (!phone && y > V - 20) throw Error('Caption overflow ' + title)
    const rad = phone ? 24 : 32
    const box = [x, top, w, h].map((n) => n * K)
    c.save()
    c.beginPath()
    c.roundRect(x, top, w, h, rad)
    c.shadowColor = '#422b1745'
    c.shadowBlur = K * (phone ? 23 : 48)
    c.shadowOffsetY = K * (phone ? 12 : 25)
    c.fillStyle = '#fff'
    c.fill()
    c.restore()
    c.save()
    c.beginPath()
    c.roundRect(x, top, w, h, rad)
    c.clip()
    if (source) {
      const img = new Image()
      img.src = source
      await img.decode()
      if (crop[0] < 0 || crop[1] < 0 || crop[0] + crop[2] > img.width + 0.01 || crop[1] + crop[3] > img.height + 0.01)
        throw Error('Bad crop ' + title)
      c.drawImage(img, ...crop, x, top, w, h)
    } else c.clearRect(x - 2, top - 2, w + 4, h + 4)
    c.restore()
    c.beginPath()
    c.roundRect(x, top, w, h, rad)
    c.strokeStyle = '#67462028'
    c.lineWidth = 0.8
    c.stroke()
    if (source) return { image: out.toDataURL('image/jpeg', 0.955) }
    return {
      image: out.toDataURL(),
      stroke: accent.toDataURL(),
      box,
      crop,
      line,
      mark,
      marks: index === 0 ? Array.from({ length: 20 }, (_, i) => stamp(i < 12 ? i : i + 4).toDataURL()) : []
    }
  }
  for (const name of names.length ? names : ['mac-es', 'iphone-es', 'ipad-es', 'mac-en', 'iphone-en', 'ipad-en']) {
    assert(/^(iphone|ipad|mac)-(en|es)$/.test(name))
    const [device, lang] = name.split('-')
    const es = lang === 'es',
      phone = device === 'iphone'
    const dir = join(root, 'final', name)
    const relative = 'art/' + name + '/'
    const raw = 'raw/' + name + '/'
    mkdirSync(dir, { recursive: true })
    mkdirSync(join(root, relative), { recursive: true })
    const area = (i, motion) => region(device, i, motion, es).map((n) => n * (phone ? 3 : 2))
    for (const slot of phone ? [device, 'compact'] : [device]) {
      const [width, height] = screen[slot],
        dest = join(root, 'final', slot + '-' + lang)
      mkdirSync(dest, { recursive: true })
      for (const [index, row] of pages.entries()) {
        const source = data(join(root, raw, row[0] + '.jpg'), 'image/jpeg')
        let sub = row[es ? 3 : 4]
        if (index === 2 && device !== 'mac')
          sub = es ? 'El modelo se ejecuta en el ordenador conectado a Aula.' : 'The model runs on the computer paired with Aula.'
        if (index === 5 && device !== 'mac')
          sub = es ? 'Crea el curso en tu ordenador y estudia aquí.' : 'Create a course on your computer and study here.'
        const shot = await p.evaluate(paint, {
          phone,
          width,
          height,
          source,
          index,
          crop: area(index, false),
          title: row[es ? 1 : 2],
          sub
        })
        put(join(dest, '0' + (index + 1) + '-' + row[0] + '.jpg'), shot.image)
      }
    }
    const [width, height] = preview[device]
    const clips = [],
      marks = list(20, (i) => relative + 'arch-' + i + '.png')
    const times = timeline(JSON.parse(readFileSync(join(root, raw, 'frames.json'), 'utf8')).count)
    for (const [j, [at, index, esTitle, enTitle, esSub, enSub, frames, zoom]] of times.entries()) {
      const title = es ? esTitle : enTitle
      let sub = es ? esSub : enSub
      if (j === 4)
        sub =
          device === 'mac'
            ? es
              ? 'Usa tu modelo local o conecta un proveedor de IA.'
              : 'Use a local model or connect an AI provider.'
            : es
              ? 'Vincula Aula con tu ordenador para usar la IA.'
              : 'Pair Aula with your computer to use AI.'
      const {
        image,
        box,
        line,
        mark,
        crop,
        stroke,
        marks: logos
      } = await p.evaluate(paint, { width, height, phone, index, crop: area(index, true), title, sub })
      const matte = relative + 'paper-' + j + '.png',
        ink = relative + 'ink-' + j + '.png'
      put(join(root, matte), image)
      put(join(root, ink), stroke)
      logos.forEach((v, i) => put(join(root, marks[i]), v))
      const files = frames.map((f) => raw + f + '.jpg')
      const end = j + 1 < times.length ? times[j + 1][0] + 0.3 : 27
      clips.push({
        src: title,
        at,
        from: 0,
        to: end - at,
        dissolveIn: j ? 0.3 : 0,
        strip: { touches: await gestures(p, device, j, raw), files, crop, box, zoom, matte, mark, marks, stroke: ink, line }
      })
    }
    const edl = {
      width,
      height,
      fps: 30,
      bitrate: 12000000,
      duration: 27,
      clips,
      overlays: [],
      audio: 'preview-27s.wav',
      audioFadeOut: 1.5
    }
    writeFileSync(join(root, name + '.json'), JSON.stringify(edl, null, 2) + '\n')
    console.log(name, 'OK')
  }
} finally {
  await app.close()
  rmSync(tmp, { recursive: true, force: true })
}
