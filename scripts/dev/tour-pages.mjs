// Build the GitHub Pages player in a staging folder that already contains the approved edits.
import { copyFileSync, existsSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const dest = process.argv[2]
if (!dest || !existsSync(join(dest, 'clips/tour.mp4'))) throw Error('Pass a staging directory containing clips/tour.mp4')
const repo = 'https://github.com/luumlabs/aula'
const site = 'https://luumlabs.github.io/aula/'
const chapters = [
  ['start', 0, 'Forty minutes to study', 'Cuarenta minutos para estudiar'],
  ['course', 7.54, 'From calendar to course', 'Del calendario al curso'],
  ['review', 25.29, 'Mistakes and flashcards', 'Errores y tarjetas'],
  ['explore', 43.5, 'Crystals, graphs and maps', 'Cristales, gráficas y mapas'],
  ['chat', 60.33, 'Chat, quizzes and films', 'Chat, pruebas y vídeos'],
  ['draw', 74, 'Draw a prediction', 'Dibuja tu predicción'],
  ['notes', 84.83, 'PDFs and mock exams', 'PDF y simulacros'],
  ['stats', 96.33, 'Progress and Canvas', 'Progreso y Canvas'],
  ['local', 108.25, 'Memory and local AI', 'Memoria e IA local'],
  ['devices', 113.33, 'Phone and tablet', 'Móvil y tableta']
]
const clock = seconds => Math.floor(seconds / 60) + ':' + String(Math.floor(seconds % 60)).padStart(2, '0')
const copy = (src, name) => copyFileSync(src, join(dest, name))
const assets = 'docs/media/tour/'
for (const f of ['site.css', 'player.js', 'tour-en.vtt', 'tour-es.vtt']) copy(assets + f, f)
for (const family of ['inter', 'newsreader']) {
  const folder = 'node_modules/@fontsource-variable/' + family
  copy(folder + '/files/' + family + '-latin-wght-normal.woff2', family + '.woff2')
  copy(folder + '/LICENSE', family + '-license.txt')
}
copy('docs/media/landing/icon-176.png', 'icon.png')
copy('docs/media/social-preview.png', 'share.png')
writeFileSync(join(dest, '.nojekyll'), '')
for (const lang of ['en', 'es']) {
  const es = lang === 'es'
  const tr = (en, esText) => es ? esText : en
  const file = tr('index.html', 'es.html')
  const deviceNames = {tour: tr('Full tour', 'Recorrido'), mac:'Mac', iphone:'iPhone', ipad:'iPad'}
  const readme = repo + '/blob/main/' + tr('README.md', 'README.es.md')
  const title = tr('Forty minutes with Aula', 'Cuarenta minutos con Aula')
  const subtitle = tr('A trig exam on Friday. Forty minutes tonight. Where do you start?', 'El examen de trigonometría es el viernes. Hoy tienes cuarenta minutos. ¿Por dónde empiezas?')
  const source = repo + '/releases/download/v0.3.2/Aula-Forty-Minutes-EN.mp4'
  const buttons = Object.entries(deviceNames).map(([id, name]) => {
    const clip = id === 'tour' ? 'tour' : id + '-' + lang
    for (const ext of ['jpg', 'mp4']) {
      if (!existsSync(join(dest, 'clips', clip + '.' + ext))) throw Error('Missing ' + clip + '.' + ext)
    }
    return '<a href="clips/' + clip + '.mp4" data-tab="' + id + '">' + name + '</a>'
  }).join('\n')
  const list = chapters.map(([id, time, en, esp]) =>
    '<a href="#' + id + '" data-time="' + time + '"><span>' + clock(time) + '</span>' + tr(en, esp) + '</a>'
  ).join('\n')
  const transcript = tr('English narration and captions', 'Narración en inglés y subtítulos en español')
  const body = `<!doctype html>
<html lang="${lang}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>${title} · Luum Labs</title>
  <meta name="description" content="${subtitle}">
  <meta property="og:title" content="${title}">
  <meta property="og:description" content="${subtitle}">
  <meta property="og:image" content="${site}share.png">
  <link rel="icon" href="icon.png">
  <link rel="alternate" hreflang="en" href="${site}">
  <link rel="alternate" hreflang="es" href="${site}es.html">
  <link rel="stylesheet" href="site.css">
  <script src="player.js" defer></script>
</head>
<body>
  <header>
    <a class="logo" href="${repo}"><img src="icon.png" alt="" width="50" height="50">Aula</a>
    <a id="lang" href="${tr('es.html','index.html')}" lang="${tr('es','en')}">${tr('Español','English')}</a>
    <a class="download" href="${repo}/releases/latest">${tr('Download Aula','Descargar Aula')}</a>
  </header>
  <main>
    <h1>${title}</h1>
    <p class="lead">${subtitle}</p>
    <nav aria-label="${tr('Video selection','Elegir vídeo')}">${buttons}</nav>
    <section>
      <div>
        <div class="stage">
          <video controls playsinline preload="metadata" src="clips/tour.mp4" poster="clips/tour.jpg" aria-label="${title}">
            <track kind="subtitles" label="Español" srclang="es" src="tour-es.vtt" ${es ? 'default' : ''}>
            <track kind="captions" label="English" srclang="en" src="tour-en.vtt">
          </video>
        </div>
        <div class="meta">
          <span id="format">2:09 · ${transcript}</span>
          <a id="mp4" href="${source}" download>${tr('Download MP4','Descargar MP4')}</a>
        </div>
      </div>
      <aside>
        <div id="chapters">
          <h2>${tr('Chapters','Capítulos')}</h2>
          ${list}
        </div>
        <div id="device" hidden>
          <h2></h2>
          <p>${tr('Scrub through a solar panel explanation, sketch a prediction and put the steps back in order.', 'Recorre la explicación del panel solar, dibuja una predicción y ordena las escenas de memoria.')}</p>
          <p>${tr('On a phone or tablet, connect to Aula running on your computer or server.', 'Desde el móvil o la tableta, conéctate a Aula en tu ordenador o servidor.')}</p>
          <a href="${repo}/blob/main/docs/DEVICES.md">${tr('Connect a device','Conectar un dispositivo')} →</a>
        </div>
      </aside>
    </section>
    <footer>
      <p>${tr('Sample courses and simulated AI responses. Some steps are sped up.', 'Cursos de ejemplo y respuestas de IA simuladas. Algunos pasos se han acelerado.')}</p>
      <a href="${readme}#qwen4-35b-a3b">${tr('Run Qwen4-35B-A3B locally','Usar Qwen4-35B-A3B en local')}</a>
      <a href="${repo}">GitHub ↗</a>
    </footer>
  </main>
</body>
</html>`
  writeFileSync(join(dest, file), body + '\n')
}
