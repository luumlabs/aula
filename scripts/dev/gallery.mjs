// Render the visual README using Aula UI captures, its typefaces and the published previews.
// See docs/media/landing/README.md. No accounts, live AI calls or user files.
import { chromium } from 'playwright'
import { execFileSync } from 'node:child_process'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve, join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { extraGallery } from './gallery-extras.mjs'

const [, , work, encoder] = process.argv
if (!work || !encoder) throw Error('Pass the directory with frames and clips, and the showcase encoder')
const url = path => pathToFileURL(resolve(path)).href
const media = 'docs/media'
const dest = join(media, 'landing/gallery')
mkdirSync(dest, { recursive: true })
const font = (family, style = 'normal') => url(`node_modules/@fontsource-variable/${family}/files/${family}-latin-wght-${style}.woff2`)
const css = `
@font-face{font-family:Inter;src:url(${font('inter')});font-weight:100 900}
@font-face{font-family:News;src:url(${font('newsreader')});font-weight:200 800}
@font-face{font-family:News;src:url(${font('newsreader','italic')});font-style:italic;font-weight:200 800}
*{box-sizing:border-box}
body{margin:0;color:#2c2925;font:500 23px/1.25 Inter}
main{width:100%;height:100%;overflow:hidden;display:flex;position:relative;align-items:center;justify-content:space-between}
h1,h2,p{margin:0}
h1,h2{font-family:News;font-weight:500;line-height:1;letter-spacing:-.05em}
h1{font-size:158px;font-weight:590}
h2{font-size:60px}
i{font-family:News;font-weight:460;color:var(--ink);letter-spacing:-.035em}
.hero{background:#fcfaf5;padding:0 77px;--ink:#b0462d}
.hero img{width:650px;mix-blend-mode:multiply;margin-right:-27px;margin-top:14px}
.hero h2{font-size:48px;margin-top:-6px;white-space:nowrap}
.hero a{border-radius:50px;margin-top:40px;padding:19px 32px;display:inline-flex;align-items:center;gap:13px;background:#ad4126;color:white;font-size:26px;font-weight:580}
.hero small{font-weight:460;font-size:20px;display:block;margin-top:21px;color:#635e54}
.lecture{--ink:#ad4126;background:#fcf2df;padding:0 35px 0 51px}
.lecture h2{font-size:60px;line-height:1.06;white-space:nowrap}
.lecture p{font-size:25px;color:#62554b;margin-top:24px}
.lecture svg{width:470px;flex-shrink:0}
.lecture #played rect,.lecture #rays{animation:none}
.lecture #played rect{transform:translateX(var(--offset))}
.lecture #rays{transform-origin:85px 65px;transform:rotate(var(--tilt))}
.materials{width:446px;margin-right:51px}
.cover{background-color:var(--paper);padding:34px 40px;gap:24px;background-image:linear-gradient(#59451908 1px,transparent 1px),linear-gradient(90deg,#59451908 1px,transparent 1px);background-size:30px 30px}
.cover section{position:relative;flex:1;max-width:326px}
.cover h2{font-size:53px}
.cover i{display:inline-block}
.art{margin:0 0 23px;width:124px;height:102px}
.window{background:#f5f5f5;overflow:hidden;box-shadow:0 15px 29px -10px #30231b30,0 0 0 1px #47342324;border-radius:16px}
.window img{width:100%;display:block}
.demo{width:555px;display:grid;place-items:center;height:404px}
.demo img{width:100%;height:404px;object-fit:contain}
.wide{width:593px}
.wide img{width:100%}
.progress{display:flex;align-items:center;gap:8px;margin-top:31px}
.progress span{height:6px;width:40px;background:#28252223;border-radius:4px}
.progress .on{background:var(--ink)}
.reverse{flex-direction:row-reverse}
.reverse section{max-width:310px}
.device{flex-direction:column;padding:36px 0 34px}
.device div{display:flex;align-items:center;height:335px}
video{display:block;box-shadow:0 16px 23px -8px #33242042,0 0 0 1px #1b1917;border:8px solid #292723;border-radius:21px;background:#fcfaf5}
.preview video{width:100%;box-shadow:none;border:0;border-radius:0}
.preview span{position:absolute;left:72px;bottom:52px;display:flex;align-items:center;gap:16px;border-radius:50px;padding:21px 32px;background:#ad4126;color:white;font:600 28px/1.2 Inter}
.preview small{font-size:24px;font-weight:460;font-variant-numeric:tabular-nums}
.mac{width:443px;border-radius:14px}
.ipad{width:412px}
.iphone{height:336px;border-width:6px;border-radius:27px}
.device p{font-size:29px;display:flex;align-items:center;gap:13px}
.device small{font-size:23px;color:#565046}
.model{--ink:#ad4126;background:#f9f3e7;padding:48px 62px;gap:56px}
.model h2{font-size:53px;white-space:nowrap}
.model h2 i{font-size:61px}
.model aside{width:460px}
.model small{color:#595348;font:540 21px/1.4 Inter}
.bar{display:grid;align-items:center;grid-template-columns:102px 1fr 110px;gap:15px;margin-top:16px;font-size:21px;font-variant-numeric:tabular-nums}
.bar b{height:18px;border-radius:4px;background:#759b90}
.bar span{text-align:right}
`

// Short pen-and-wash marks echo the paper plane, flashcard and pencil in the app.
const marks = {
  course: `<path fill="#fffdf5" d="M59 24Q38 6 6 14L10 78Q35 72 60 90Q77 73 111 75L116 10Q83 7 59 24Z"/><path d="M59 24L60 88M14 29Q31 25 50 36M16 42Q32 39 49 48M17 54Q35 52 46 59M72 48L82 37L90 44L103 28M73 61L99 54"/><path fill="#dc7452" d="M94 10L92 32L86 26L79 34L81 14Z"/>`,
  quiz: `<path fill="#f5cd73" d="M10 31Q7 13 31 11L81 12Q103 13 102 34L101 52Q97 70 75 69L45 70L21 86L26 68Q9 65 9 49Z"/><path fill="#fffdf3" d="M60 59Q62 45 78 46L99 47Q114 49 112 68Q111 81 101 82L104 94L86 84L74 84Q58 83 60 59Z"/><path d="M40 31Q45 17 58 26Q67 35 53 41L51 48M51 56L51 57M74 65L82 73L98 57"/>`,
  cards: `<path fill="#7ba499" d="M5 32L83 7L104 68L24 92Z"/><path fill="#fffdf5" d="M28 11L115 26L104 88L17 73Z"/><path d="M42 31L95 41M38 43L86 52M37 55L67 60"/><path fill="#f2af42" d="M96 58L97 67L106 71L96 74L91 82L89 72L81 68L91 66Z"/>`,
  exam: `<circle cx="58" cy="54" r="38" fill="#fdfbf5"/><path fill="#dc7452" d="M58 54V25A29 29 0 0 1 84 67Z"/><path d="M58 54L52 33M58 54L83 50M52 6H66M58 6V16M86 28L95 18M91 14L100 22M29 55H34M59 79V84M18 12L28 22M10 30L21 33"/>`
}
function ink(name) {
  return `<svg class="art" viewBox="0 0 120 100">
    <filter id="ink"><feTurbulence baseFrequency=".047" numOctaves="3" seed="16"/><feDisplacementMap in="SourceGraphic" scale="4.2" xChannelSelector="R" yChannelSelector="G"/></filter>
    <g fill="none" stroke="#38322e" stroke-width="3.2" stroke-linejoin="round" stroke-linecap="round" filter="url(#ink)">${marks[name]}</g>
    </svg>`
}
const browser = await chromium.launch({ channel:'chrome', args: ['--allow-file-access-from-files', '--disable-gpu'] })
try {
  const page = await browser.newPage()
  await page.goto(url('docs/media/landing/README.md'))
  async function render(output, width, height, body) {
    await page.setViewportSize({ width, height })
    await page.setContent(`<!doctype html><meta charset="utf-8"><style>html,body{height:100%}${css}</style>${body}`)
    await page.evaluate(async () => {
      await Promise.all([...document.images].map(img => img.decode()))
      await document.fonts.ready
      const clip = document.querySelector('video')
      if (clip) await new Promise((ok, fail) => {
        clip.onseeked = ok
        clip.onerror = fail
        clip.currentTime = Number(clip.dataset.frame)
      })
      const time = document.querySelector('.preview small')
      if (time) time.textContent = Math.floor(clip.duration / 60) + ':' + String(Math.floor(clip.duration % 60)).padStart(2, '0')
    })
    // Chrome may retain a tile from the previous frame after a viewport resize.
    await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))))
    await page.screenshot({path: output, fullPage: true, ...(output.endsWith('.jpg') ? {quality: 93} : {})})
  }
  for (const lang of ['en','es']) {
    const es = lang === 'es'
    const tr = (en, spanish) => es ? spanish : en
    const dir = resolve(work, lang)
    const out = (name, ext = 'jpg') => join(dest, name + '-' + lang + '.' + ext)
    const screen = name => url(join(media,'screenshots',name + '-light-' + lang + '.png'))
    const photo = name => url(join(media,'landing',name + '-' + lang + '.jpg'))
    const frame = name => url(join(dir,name + '.png'))
    await extraGallery({ browser, render, dir, dest, work, lang, frame, out, url, tr, encoder })
    await render(out('demo'), 1280, 720, `<main class="preview">
      <video muted src="${url(join(media, 'demo', 'aula-' + lang + '.mp4'))}" data-frame="7"></video>
      <span><svg width="24" height="26" viewBox="0 0 24 26"><path fill="white" d="M2 1L23 13L2 25Z"/></svg>
        ${tr('Watch demo','Ver demo')} <small></small></span></main>`)
    // Keep the invitation readable as the ink travels across the voice memo, even on the first frame.
    const art = readFileSync(join(media, 'tour/recording.svg'), 'utf8')
    const recording = []
    for (let i = 0; i <= 8; i++) {
      const file = 'recording-' + i + '.png'
      const body = `<main class="lecture" style="--offset:${(i-8)*25}px;--tilt:${[0,-6,4,0][i%4]}deg">
        <section><h2>${tr('Recorded a lecture?<br><i>Turn it into a course.</i>', '¿Grabaste la clase?<br><i>Conviértela en un curso.</i>')}</h2>
        <p>${tr('Audio · Photos · Video · PDFs','Audio · Fotos · Vídeo · PDF')}</p></section>${art}</main>`
      await render(join(dir, file), 1120, 354, body)
      if (i === 8) await render(out('recording'), 1120, 354, body)
      recording.push({file, ticks:i === 8 ? 12 : 3})
    }
    const script = join(dir, 'recording.json')
    writeFileSync(script, JSON.stringify(recording))
    execFileSync(encoder, [script, out('recording','gif')])
    await render(out('cover'), 1400, 505, `<main class="hero">
      <div><h1>Aula</h1><h2>${tr('Your free <i>AI tutor.</i>','Tu tutor de <i>IA gratis.</i>')}</h2>
      <a><svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4"/></svg>${tr('Download Aula','Descargar Aula')}</a>
      <small>macOS &nbsp; · &nbsp; Windows &nbsp; · &nbsp; Linux</small></div>
      <img src="${url(media+'/tour/book.jpg')}"></main>`)

    for (const [device, label, time, color] of [['mac','Mac',3,'#e1ebeb'],['iphone','iPhone',23,'#f3e4d5'],['ipad','iPad',16,'#e2ebdd']]) {
      const src = url(join(work,'clips',device+'-'+lang+'.mp4'))
      await render(out(device), 512, 496, `<main class="device" style="background:${color}">
        <div><video muted class="${device}" src="${src}" data-frame="${time}"></video></div>
        <p><svg width="27" height="27" viewBox="0 0 30 30"><circle cx="15" cy="15" r="15" fill="#a94026"/><path d="M12 8L22 15L12 22Z" fill="white"/></svg>${label} <small>0:27</small></p></main>`)
    }

    // Ticks are eighths of a second. The final answer and each new screen get a reading pause.
    const sequences = [
      ['course', '#e2eced', '#235e71', [
        [url(out('materials')), tr('Add audio<br><i>and photos.</i>','Añade audio<br><i>y fotos.</i>'), 25],
        [screen('course'), tr('Build your<br><i>course.</i>','Crea tu<br><i>curso.</i>'), 23],
        [screen('learn'), tr('Start a<br><i>lesson.</i>','Empieza la<br><i>lección.</i>'), 24]
      ]],
      ['quiz', '#f7ecd7', '#964020', [
        [frame('quiz-0'), tr('Ask for<br><i>a quiz.</i>','Pide una<br><i>prueba.</i>'), 17],
        [frame('quiz-1'), tr('Find the<br><i>roots.</i>', 'Busca las<br><i>raíces.</i>'), 21],
        [frame('quiz-2'), tr('Pick an<br><i>answer.</i>','Elige una<br><i>respuesta.</i>'), 9],
        [frame('quiz-3'), tr('Check it<br><i>in chat.</i>','Corrige en<br><i>el chat.</i>'), 24]
      ]],
      ['cards', '#e3ecdf', '#396149', [
        [frame('cards-0'), tr('Think<br><i>first.</i>','Primero,<br><i>recuerda.</i>'), 19],
        [frame('cards-1'), tr('Flip the<br><i>card.</i>','Gira la<br><i>tarjeta.</i>'), 23],
        [frame('cards-2'), tr('Keep<br><i>practicing.</i>','Sigue<br><i>repasando.</i>'), 14]
      ]],
      ['exam', '#f6e6dc', '#994323', [
        [photo('notes'), tr('Review<br><i>formulas.</i>','Repasa las<br><i>fórmulas.</i>'), 20],
        [photo('exam'), tr('Take a<br><i>mock exam.</i>','Haz un<br><i>simulacro.</i>'), 21],
        [screen('exam'), tr('Beat the<br><i>clock.</i>','Mide tu<br><i>tiempo.</i>'), 21]
      ]]
    ]
    for (const [name, paper, color, states] of sequences) {
      const shots = []
      for (const [index, [src, title, ticks]] of states.entries()) {
        const file = name + '-page-' + index + '.png'
        const dots = states.map((_, i) => `<span class="${i===index?'on':''}"></span>`).join('')
        const style = name === 'course' ? (index === 0 ? 'materials' : 'wide') : 'demo'
        const flip = ['quiz','exam'].includes(name) ? 'reverse' : ''
        const html = `<main class="cover ${flip}" style="--paper:${paper};--ink:${color}">
          <section>${ink(name)}<h2>${title}</h2><div class="progress">${dots}</div></section>
          <div class="window ${style}"><img src="${src}"></div></main>`
        await render(join(dir, file), 960, 470, html)
        if (index === (name === 'quiz' ? 3 : 1)) await render(out(name), 960, 470, html)
        shots.push({file, ticks})
      }
      const plan = join(dir, name + '.json')
      writeFileSync(plan, JSON.stringify(shots))
      execFileSync(encoder, [plan, out(name,'gif')])
    }

    // Pull the download sizes from the model guide. Disk usage and RAM are different.
    const guide = readFileSync(es ? 'docs/FEATURES.es.md' : 'docs/FEATURES.md', 'utf8')
    const qwen = guide.split('### Qwen4-35B-A3B')[1].split('###')[0]
    const variants = [...qwen.matchAll(/^\| (Q\w+) \| ([\d.,]+) GB \|/gm)]
      .map(([, name, size]) => [name, Number(size.replace(',', '.'))])
    if (variants.length !== 4) throw Error('Review the Qwen comparison chart layout')
    const maxSize = Math.max(...variants.map(([, gb]) => gb))
    const bars = variants.map(([name, gb]) => `<div class="bar">${name}
      <b style="width:${gb/maxSize*100}%"></b><span>${gb.toFixed(1).replace('.',tr('.',','))} GB</span></div>`).join('')
    await render(out('models'), 1080, 333, `<main class="model">
      <section><h2><i>${tr('Local AI','IA local')}</i><br>Qwen4-35B-A3B</h2>
      <small>${tr('Compare models for your computer →','Compara modelos para tu equipo →')}</small></section>
      <aside><small>${tr('Download size','Tamaño de la descarga')}</small>${bars}</aside></main>`)
  }
} finally {
  await browser.close()
}
