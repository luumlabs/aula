// Build the GitHub Pages player in a staging folder that already contains the approved edits.
import { createHash } from 'node:crypto'
import { copyFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { exportLabs } from './gallery-labs.mjs'

const dest = process.argv[2]
if (!dest || !existsSync(join(dest, 'clips/missing-piece.mp4'))) throw Error('Pass a staging directory containing clips/missing-piece.mp4')
if (!existsSync(join(dest, 'clips/missing-piece-720.mp4'))) throw Error('Missing clips/missing-piece-720.mp4')
const repo = 'https://github.com/luumlabs/aula'
const site = 'https://luumlabs.github.io/aula/'
// These IDs are public links from the gallery and earlier editions.
const chapters = [
  ['start', 0, 'The missing piece', 'La pieza que falta'],
  ['course', 26.42, 'Recordings to courses', 'De una grabación a un curso'],
  ['chat', 44.5, 'Chat, hints and short films', 'Chat, pistas y cortos'],
  ['explore', 65.08, 'Solar lab and mini sites', 'Panel solar y webs interactivas'],
  ['draw', 89.92, 'Sketch a prediction', 'Dibuja una predicción'],
  ['notes', 93.08, 'Notes and study tools', 'Apuntes y herramientas'],
  ['review', 103.08, 'Mistakes, cards and exams', 'Errores, tarjetas y exámenes'],
  ['stats', 115.42, 'Progress and Canvas', 'Progreso y Canvas'],
  ['local', 123.58, 'Memory and local AI', 'Memoria e IA local'],
  ['devices', 133.5, 'Phone and tablet', 'Móvil y tableta']
]
const clock = seconds => Math.floor(seconds / 60) + ':' + String(Math.floor(seconds % 60)).padStart(2, '0')
const copy = (src, name) => copyFileSync(src, join(dest, name))
const assets = 'docs/media/tour/'
const assetURL = file => file + '?v=' + createHash('sha256').update(readFileSync(assets + file)).digest('hex').slice(0,10)
for (const f of ['site.css', 'player.js', 'book.jpg', 'recording.svg']) copy(assets + f, f)
for (const film of ['missing-piece', 'trailer']) {
  copy('docs/media/landing/' + film + '.jpg', 'clips/' + film + '.jpg')
  for (const lang of ['en', 'es']) {
    const track = film + '-' + lang + '.vtt'
    copy(assets + track, track)
  }
}
for (const family of ['inter', 'newsreader']) {
  const folder = 'node_modules/@fontsource-variable/' + family
  copy(folder + '/files/' + family + '-latin-wght-normal.woff2', family + '.woff2')
  copy(folder + '/LICENSE', family + '-license.txt')
}
copy('node_modules/@fontsource-variable/newsreader/files/newsreader-latin-wght-italic.woff2', 'italic.woff2')
copy('src/renderer/src/design/paint/arch-small-light.webp', 'arch.webp')
copy('src/renderer/src/screens/settings/faro.webp', 'faro.webp')
copy('docs/media/landing/icon-176.png', 'icon.png')
// Keep old links live. A new painting gets a new URL for preview caches.
const cover = readFileSync('docs/media/social-preview.png')
const poster = 'aula-' + createHash('sha256').update(cover).digest('hex').slice(0, 12) + '.png'
writeFileSync(join(dest, poster), cover)
writeFileSync(join(dest, 'share.png'), cover)
writeFileSync(join(dest, '.nojekyll'), '')
await exportLabs(dest)
for (const lang of ['en', 'es']) {
  const es = lang === 'es'
  const tr = (en, esText) => es ? esText : en
  const file = tr('index.html', 'es.html')
  const page = site + tr('', file)
  copy('docs/media/demo/aula-' + lang + '.mp4', 'clips/demo-' + lang + '.mp4')
  const name = tr('Aula · Free, open-source AI tutor', 'Aula · Tutor de IA gratuito y de código abierto')
  const description = tr(
    'Turn lecture recordings, whiteboard photos, slides and PDFs into a course with interactive lessons, flashcards and mock exams. Study with local AI or your own provider.',
    'Convierte grabaciones de clase, fotos de la pizarra, diapositivas y PDF en un curso con lecciones, tarjetas y simulacros. Estudia con IA local o con tu proveedor.'
  )
  const alt = tr(
    'Aula’s watercolor arch and sunrise between a book, a paper plane and a ringed planet.',
    'El arco y el amanecer de Aula en acuarela entre un libro, un avión de papel y un planeta con anillos.'
  )
  const metadata = {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name, description, url: page, inLanguage: lang,
    primaryImageOfPage: { '@type': 'ImageObject', url: site + poster, width: 1280, height: 640, caption: alt },
    about: { '@type': 'Thing', name: 'Aula', url: repo, image: site + poster }
  }
  const deviceNames = {tour: tr('Film', 'Película'), trailer: '30 s', mac:'Mac', iphone:'iPhone', ipad:'iPad'}
  const readme = repo + '/blob/main/' + tr('README.md', 'README.es.md')
  const title = tr('Aula · The Missing Piece', 'Aula · La pieza que falta')
  const install = repo + '/blob/main/docs/' + tr('INSTALL.md','INSTALL.es.md')
  const faro = 'https://github.com/luumlabs/Faro' + tr('', '/blob/main/README.es.md')
  const demos = [
    ['course', tr('Build a course','Crea un curso'), tr('Give Aula your notes and an exam date. Open the first lesson and see which topics still need work.', 'Dale a Aula tus apuntes y la fecha del examen. Abre la primera lección y descubre qué temas te falta dominar.')],
    ['chat', tr('Ask your tutor','Pregunta al tutor'), tr('Ask for another example or a two-question quiz. Get feedback on the very step where you got stuck.', 'Pide otro ejemplo o una prueba de dos preguntas. Aula te explica justo el paso en el que te atascaste.')],
    ['cards', tr('Recall from memory','Repasa con tarjetas'), tr('Try to answer before you flip a card. Mark how hard it was so Aula can schedule your next review.', 'Intenta responder antes de darle la vuelta a la tarjeta. Indica cuánto te costó para que Aula programe el próximo repaso.')],
    ['exam', tr('Sit a mock exam','Simula el examen'), tr('Set a timer and test yourself. Go back through your mistakes before the real exam.', 'Pon el cronómetro y ponte a prueba. Vuelve a los errores antes del examen de verdad.')]
  ]
  for (const [id] of demos) copy('docs/media/screenshots/' + id + '-light-' + lang + '.png', id + '-' + lang + '.png')
  const faq = [
    [tr('Is Aula free?', '¿Es gratis?'), tr('Yes. Aula is open source. You can use a model on your own computer for free. If you choose a cloud provider, its rates may apply.', 'Sí. Aula es de código abierto. Puedes usar un modelo en tu ordenador gratis. Si eliges un proveedor en la nube, puede cobrarte por el uso.')],
    [tr('Can I study offline?', '¿Puedo estudiar sin internet?'), tr('Yes. Download a local model first. With your materials saved on the computer, you can study and ask questions offline. Web search and online providers need a connection.', 'Sí. Descarga primero un modelo local. Con tus materiales en el ordenador podrás estudiar y hacer preguntas sin conexión. Las búsquedas en internet y los proveedores en línea sí requieren conexión.')],
    [tr('Where do my notes go?', '¿Dónde se guardan mis apuntes?'), tr('Your library lives on the computer or server running Aula. When you choose an online AI service, it receives your questions and the material needed to answer them.', 'Tu biblioteca se queda en el ordenador o servidor donde ejecutas Aula. Si eliges un servicio de IA en línea, recibirá tus preguntas y el material necesario para responderlas.')],
    [tr('Which AI model should I choose?', '¿Qué modelo de IA me conviene?'), tr('Start with the model guide in Aula. It checks the memory available and helps you pick a version that fits your hardware. You can change models later.', 'Empieza con el asistente de modelos de Aula. Comprueba la memoria disponible y te ayuda a elegir una variante para tu equipo. Puedes cambiarla más adelante.') + ' <a href="' + readme + '#qwen4-35b-a3b">' + tr('Guide to Qwen4-35B-A3B', 'Guía de Qwen4-35B-A3B') + ' ↗</a>'],
    [tr('Can I use my phone or tablet?', '¿Puedo usar el móvil o la tableta?'), tr('Yes. Pair a browser on your phone or tablet with Aula on your computer or server. Keep the host running while you study.', 'Sí. Vincula el navegador del móvil o la tableta con Aula en tu ordenador o servidor. Mantenlo encendido mientras estudias.') + ' <a href="' + repo + '/blob/main/docs/DEVICES.md">' + tr('Pair a device','Vincular un dispositivo') + ' ↗</a>']
  ]
  const downloads = repo + '/releases/download/v0.3.11/'
  const tracks = film => `<track kind="subtitles" label="Español" srclang="es" src="${film}-es.vtt"${es ? ' default' : ''}>
              <track kind="captions" label="English" srclang="en" src="${film}-en.vtt"${es ? '' : ' default'}>`
  const buttons = Object.entries(deviceNames).map(([id, name]) => {
    const clip = id === 'tour' ? 'missing-piece' : id === 'trailer' ? 'trailer' : id + '-' + lang
    for (const ext of ['jpg', 'mp4']) {
      if (!existsSync(join(dest, 'clips', clip + '.' + ext))) throw Error('Missing ' + clip + '.' + ext)
    }
    return '<a href="clips/' + clip + '.mp4" data-tab="' + id + '">' + name + '</a>'
  }).join('\n')
  const list = chapters.map(([id, time, en, esp]) =>
    '<a href="#' + id + '" data-time="' + time + '"><span>' + clock(time) + '</span>' + tr(en, esp) + '</a>'
  ).join('\n')
  const transcript = tr('English narration and captions', 'Narración en inglés y subtítulos en español')
  const logo = '<a class="logo" href="#top"><span aria-hidden="true"></span>Aula</a>'
  const download = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4"/></svg>'
  const github = '<svg aria-hidden="true" viewBox="0 0 24 24"><path fill="currentColor" stroke="none" d="M12 .6A11.7 11.7 0 0 0 8.3 23.4c.6.1.8-.3.8-.6v-2.3c-3.3.7-4-1.4-4-1.4-.5-1.4-1.3-1.8-1.3-1.8-1.1-.7.1-.7.1-.7 1.2.1 1.8 1.2 1.8 1.2 1 1.8 2.7 1.3 3.4 1 .1-.7.4-1.2.7-1.5-2.6-.3-5.4-1.3-5.4-5.8 0-1.3.5-2.4 1.2-3.2-.1-.3-.5-1.5.2-3.2 0 0 1-.3 3.3 1.2a11.4 11.4 0 0 1 6 0c2.2-1.5 3.2-1.2 3.2-1.2.7 1.7.3 2.9.1 3.2.8.8 1.3 1.9 1.3 3.2 0 4.5-2.8 5.5-5.4 5.8.4.4.8 1.1.8 2.2v3.3c0 .3.2.7.8.6A11.7 11.7 0 0 0 12 .6Z"/></svg>'
  const body = `<!doctype html>
<html lang="${lang}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>${name}</title>
  <meta name="description" content="${description}">
  <meta name="robots" content="max-image-preview:large">
  <link rel="canonical" href="${page}">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="Aula">
  <meta property="og:url" content="${page}">
  <meta property="og:locale" content="${tr('en_US','es_ES')}">
  <meta property="og:locale:alternate" content="${tr('es_ES','en_US')}">
  <meta property="og:title" content="${name}">
  <meta property="og:description" content="${description}">
  <meta property="og:image" content="${site}${poster}">
  <meta property="og:image:type" content="image/png">
  <meta property="og:image:width" content="1280">
  <meta property="og:image:height" content="640">
  <meta property="og:image:alt" content="${alt}">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${name}">
  <meta name="twitter:description" content="${description}">
  <meta name="twitter:image" content="${site}${poster}">
  <meta name="twitter:image:alt" content="${alt}">
  <script type="application/ld+json">${JSON.stringify(metadata)}</script>
  <link rel="icon" type="image/png" sizes="176x176" href="icon.png">
  <link rel="apple-touch-icon" href="icon.png">
  <link rel="alternate" hreflang="en" href="${site}">
  <link rel="alternate" hreflang="es" href="${site}es.html">
  <link rel="preload" href="newsreader.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="preload" href="italic.woff2" as="font" type="font/woff2" crossorigin>
  <meta name="theme-color" content="#fcfaf5">
  <link rel="stylesheet" href="${assetURL('site.css')}">
  <script src="${assetURL('player.js')}" defer></script>
</head>
<body id="top">
  <a class="skip" href="#main">${tr('Skip to content','Ir al contenido')}</a>
  <header class="wrap mast">
    ${logo}
    <nav id="navigation" aria-label="${tr('Main','Principal')}">
      <a href="#tour">${tr('Video tour','Vídeos')}</a>
      <a href="#learn">${tr('Features','Funciones')}</a>
      <a href="#lab">${tr('Try it','Pruébalo')}</a>
      <a href="#faq">${tr('FAQ','Preguntas')}</a>
      <a href="#faro">Faro</a>
    </nav>
    <div class="actions">
      <a id="lang" href="${tr('es.html','index.html')}" lang="${tr('es','en')}">
        <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4.1" ry="9"/><path d="M3 12h18"/></svg>
        ${tr('Español','English')}
      </a>
      <a class="github" href="${repo}" aria-label="GitHub">${github}<span>GitHub</span></a>
      <button type="button" id="menu" aria-controls="navigation" aria-expanded="false" aria-label="${tr('Menu','Menú')}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 6h20M2 12h20M2 18h20"/></svg></button>
    </div>
  </header>
  <main id="main">
    <section class="wrap hero">
      <div>
        <h1>${tr('Your notes,','Tus apuntes')}<br><em>${tr('brought to life.','cobran vida.')}<svg viewBox="0 0 350 25" preserveAspectRatio="none" aria-hidden="true"><path d="M4 20Q126 -5 338 11 Q363 14 332 15Q133 5 10 24Z" fill="#eda14a" opacity=".68"/><path d="M10 19Q146 -5 342 14" stroke="#cf7625" stroke-width="1.4" fill="none"/></svg></em></h1>
        <p>${tr('Aula turns <a href="#recordings">lecture recordings</a>, whiteboard photos, notes and PDFs into interactive lessons, flashcards and practice exams.', 'Aula convierte <a href="#recordings">grabaciones de clase</a>, fotos de la pizarra, apuntes y PDF en lecciones interactivas, tarjetas y simulacros de examen.')}</p>
        <div class="cta">
          <a class="button primary" href="#download">${download}${tr('Download Aula','Descargar Aula')}</a>
          <a class="button play" href="#tour" id="play-tour"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M10 8.5L16 12 10 15.5Z" fill="currentColor"/></svg>${tr('Watch the film','Ver película')} <small>2:36</small></a>
        </div>
        <div class="promise"><svg viewBox="0 0 23 21" aria-hidden="true"><path d="M2 10l6 7L21 3M3 11l5 5L19 4"/></svg>${tr('Free and open source','Gratis y de código abierto')}</div>
      </div>
      <img class="painting" src="book.jpg" width="1536" height="1024" fetchpriority="high" alt="${tr('A sunlit valley and Aula’s arch rise from an open book.','Un valle al amanecer y el arco de Aula nacen de un libro abierto.')}">
    </section>
    <section class="theater" id="tour" aria-label="${title}">
      <div class="wrap">
        <div class="line">
          <h2>${tr('See Aula in action','Aula en acción')}</h2>
          <nav class="switch" aria-label="${tr('Video selection','Elegir vídeo')}">${buttons}</nav>
        </div>
        <div class="watch">
          <div>
            <video controls playsinline preload="none" src="clips/missing-piece-720.mp4" poster="clips/missing-piece.jpg" aria-label="${title}">
              ${tracks('missing-piece')}
            </video>
            <template id="trailer-player">
              <video controls playsinline preload="none" src="clips/trailer.mp4" poster="clips/trailer.jpg" aria-label="${tr('Aula trailer', 'Tráiler de Aula')}">
                ${tracks('trailer')}
              </video>
            </template>
            <p id="error" role="status" hidden></p>
            <div class="meta">
              <span id="format" data-trailer="0:30 · ${transcript}">2:36 · ${transcript}</span>
              <button hidden id="share" type="button" aria-live="polite">${tr('Copy link','Copiar enlace')}</button>
              <a id="direct" href="clips/missing-piece.mp4">${tr('Open video','Abrir vídeo')} ↗</a>
              <a id="mp4" href="${downloads}Aula-The-Missing-Piece-CC.mp4" data-trailer="${downloads}Aula-30s-CC.mp4" download>${tr('Download MP4','Descargar MP4')}</a>
            </div>
          </div>
          <aside>
            <div id="chapters">
              <h3>${tr('Chapters','Capítulos')}</h3>
              ${list}
            </div>
            <div id="trailer-info" hidden>
              <h3>${tr('Aula in 30 seconds','Aula en 30 segundos')}</h3>
              <p>${tr('A robin wants to finish his book. Can you figure out how to light the lamp?', 'Un petirrojo quiere terminar su libro. ¿Se te ocurre cómo encender la lámpara?')}</p>
              <a href="#tour" id="watch-film">${tr('Watch the full film','Ver la película completa')} · 2:36 →</a>
            </div>
            <div id="device" hidden>
              <h3></h3>
              <p>${tr('Scrub through a solar panel explanation, sketch a prediction and put the steps back in order.', 'Recorre la explicación del panel solar, dibuja una predicción y ordena las escenas de memoria.')}</p>
              <p>${tr('On a phone or tablet, connect to Aula running on your computer or server.', 'Desde el móvil o la tableta, conéctate a Aula en tu ordenador o servidor.')}</p>
              <a href="${repo}/blob/main/docs/DEVICES.md">${tr('Connect a device','Conectar un dispositivo')} →</a>
            </div>
          </aside>
        </div>
        <p class="fine">${tr('Example courses, simulated AI answers and some sped-up steps.', 'Cursos de ejemplo y respuestas de IA simuladas. Algunos pasos se han acelerado.')}</p>
      </div>
    </section>
    <section class="wrap recordings" id="recordings">
      <img src="${assetURL('recording.svg')}" width="570" height="346" loading="lazy" alt="">
      <div>
        <h2>${tr('Recorded a lecture?<br><em>Turn it into a course.</em>', '¿Grabaste la clase?<br><em>Conviértela en un curso.</em>')}</h2>
        <p>${tr('Open <strong>New course</strong> and drop in the audio or video. Add a photo of the board or your professor’s slides. When you review a lesson, click a recording citation to hear that part again.', 'Abre <strong>Nuevo curso</strong> y arrastra el audio o el vídeo. Puedes añadir una foto de la pizarra o las diapositivas del profesor. Al repasar una lección, pulsa una cita de la grabación para volver a escuchar ese momento.')}</p>
        <details class="hint">
          <summary>${tr('How does Aula get the transcript?', '¿Cómo obtiene Aula la transcripción?')}</summary>
          <p>${tr('On your computer, put matching .vtt or .srt captions next to the recording, for example <code>lecture.m4a</code> and <code>lecture.vtt</code>. Aula can read them without sending the audio for transcription.', 'En tu ordenador, coloca los subtítulos .vtt o .srt junto a la grabación con el mismo nombre, por ejemplo <code>clase.m4a</code> y <code>clase.vtt</code>. Aula puede leerlos sin enviar el audio a transcribir.')}</p>
          <p>${tr('Without captions, connect a Groq, OpenAI or Mistral API key in <strong>Settings → Your AI</strong>. The service receives the audio for transcription and may charge for it.', 'Si no tienes subtítulos, añade una clave de API de Groq, OpenAI o Mistral en <strong>Ajustes → Tu IA</strong>. El servicio recibe el audio para transcribirlo y puede cobrar por ello.')}</p>
        </details>
      </div>
    </section>
    <section class="wrap spread" id="learn">
      <div>
        <h2>${tr('An exam on <em>Friday?</em>','¿Examen el <em>viernes?</em>')}</h2>
        <p>${tr('Take a look inside a study session.','Así es una sesión de estudio con Aula.')}</p>
        <div class="steps">
          ${demos.map(([id, label, detail], i) => `<details ${i === 0 ? 'open' : ''} name="journey" data-screen="${id}">
            <summary><span>0${i+1}</span>${label}</summary>
            <p>${detail}</p>
            <a class="screen" href="${id}-${lang}.png" target="_blank" rel="noopener">
              <img loading="lazy" width="1440" height="900" src="${id}-${lang}.png" alt="${label} · ${tr('Open full screenshot','Ver captura completa')}">
            </a>
          </details>`).join('\n')}
        </div>
      </div>
    </section>
    <section class="wrap lab" id="lab">
      <div>
        <span class="tag">${tr('Try a lesson','Prueba una lección')}</span>
        <h2>${tr('Can you get to <em>half power?</em>', '¿Puedes lograr el <em>50 %</em> de potencia?')}</h2>
        <p>${tr('Move the sun and watch the bulb. At what angle does the panel deliver 50% of its peak power?', 'Mueve el sol y observa la bombilla. ¿A qué ángulo entrega el panel la mitad de su potencia máxima?')}</p>
        <details class="hint"><summary>${tr('Why does this work?', '¿Por qué ocurre esto?')}</summary><p>${tr('For a horizontal panel under constant direct sunlight, relative power follows the sine of the sun’s elevation. At 30°, sin(30°) = 0.5. This example ignores weather, reflections and electrical losses.', 'Con un panel horizontal y luz directa constante, la potencia relativa sigue el seno de la altura del sol. A 30°, sen(30°) = 0,5. El ejemplo ignora el clima, los reflejos y las pérdidas eléctricas.')}</p></details>
      </div>
      <div class="experiment">
        ${readFileSync(assets + 'sun.svg','utf8').trim()}
        <div class="readings"><label for="angle">${tr('Sun angle','Ángulo solar')} <output id="degrees" for="angle">55°</output></label>
          <span>${tr('Power','Potencia')} <output id="power" for="angle">82%</output></span>
        </div>
        <input type="range" id="angle" min="0" max="90" step="1" value="55" disabled>
        <p id="answer" role="status">${tr('Enable JavaScript to move the sun.', 'Activa JavaScript para mover el sol.')}</p>
      </div>
    </section>
    <section class="get" id="download">
      <div class="wrap">
        <div><h2>${tr('Make Aula <em>yours.</em>', 'Estudia con <em>Aula.</em>')}</h2>
          <p>${tr('Start with two sample courses or bring your own class notes.', 'Empieza con dos cursos de ejemplo o trae tus propios apuntes.')}</p>
          <a class="button primary" href="${repo}/releases/latest">${download}${tr('Get the latest release','Descargar última versión')}</a>
          <p id="download-notice" role="status"></p>
        </div>
        <div class="files">
          <a href="${repo}/releases/latest" data-file="Aula-VERSION-mac.dmg"><strong>macOS</strong><span>Apple Silicon · Intel</span><b>.dmg ↓</b></a>
          <a href="${repo}/releases/latest" data-file="Aula-Setup-VERSION.exe"><strong>Windows</strong><span>10 · 11</span><b>.exe ↓</b></a>
          <details>
            <summary><strong>Linux</strong><span>x64 · ARM64</span></summary>
            <a href="${repo}/releases/latest" data-file="Aula-VERSION-linux-x86_64.AppImage">Linux x64 <b>AppImage ↓</b></a>
            <a href="${repo}/releases/latest" data-file="Aula-VERSION-linux-arm64.AppImage">Linux ARM64 <b>AppImage ↓</b></a>
            <a href="${repo}/releases/latest" data-file="Aula-VERSION-linux-amd64.deb">Debian / Ubuntu x64 <b>.deb ↓</b></a>
          </details>
          <a href="${repo}/releases/latest" data-file="Aula-VERSION-android.apk"><strong>Android</strong><span>8+</span><b>.apk ↓</b></a>
          <a href="${repo}/blob/main/docs/DEVICES.md"><strong>iPhone / iPad</strong><span>${tr('Pair in Safari','Vincular en Safari')}</span><b>↗</b></a>
        </div>
      </div>
    </section>
    <section class="wrap faq" id="faq">
      <div><h2>${tr('Questions?', '¿Tienes dudas?')}</h2><a href="${repo}/blob/main/docs/SUPPORT.md${tr('','#espa%C3%B1ol')}">${tr('Help and support', 'Ayuda y soporte')} ↗</a></div>
      <div>${faq.map(([question, answer]) => `<details><summary>${question}</summary><p>${answer}</p></details>`).join('\n')}</div>
    </section>
    <section class="wrap faro" id="faro">
      <img loading="lazy" src="faro.webp" width="288" height="288" alt="">
      <div>
        <span class="tag">${tr('Also by Luum Labs', 'Otro proyecto de Luum Labs')}</span>
        <h2>${tr('Meet <em>Faro.</em>','Conoce <em>Faro.</em>')}</h2>
        <p>${tr('Ask Faro to plan a trip on your Mac, then change the route from your phone. An open-source AI assistant that keeps working on Mac or Linux while you’re away.', 'Pídele a Faro que organice un viaje en tu Mac y cambia la ruta desde el móvil. Un asistente de IA libre que sigue trabajando en Mac o Linux cuando sales de casa.')}</p>
        <a class="button" href="${faro}">${tr('Explore Faro','Descubrir Faro')} ↗</a>
      </div>
    </section>
  </main>
  <footer class="wrap">
    ${logo}
    <span>© Luum Labs</span>
    <a href="${repo}/blob/main/docs/PRIVACY.md${tr('','#espa%C3%B1ol')}">${tr('Privacy','Privacidad')}</a>
    <a href="${install}">${tr('Install guide','Instalación')}</a>
    <a href="https://github.com/sponsors/luumlabs">GitHub Sponsors</a>
    <a href="${repo}">GitHub ↗</a>
    <a href="${faro}">Faro ↗</a>
  </footer>
</body>
</html>`
  writeFileSync(join(dest, file), body + '\n')
}
