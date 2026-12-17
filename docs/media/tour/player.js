// WebKit can stall at 0:00 if a playing movie loses its subtitle tracks and
// gets them back. Keep both captioned films intact and reuse a separate player
// for the silent device clips. Only the active player is mounted.
const movie = document.querySelector('video')
const trailer = document.querySelector('#trailer-player').content.querySelector('video')
const clip = movie.cloneNode(false)
clip.removeAttribute('src')
let video = movie
const playTour = document.querySelector('#play-tour')
const tabs = [...document.querySelectorAll('[data-tab]')]
const chapters = [...document.querySelectorAll('[data-time]')]
const lang = document.querySelector('#lang')
const other = lang.getAttribute('href')
const format = document.querySelector('#format')
const download = document.querySelector('#mp4')
const mainFormat = format.textContent
const full = download.href
const device = document.querySelector('#device')
const spanish = document.documentElement.lang === 'es'
let current = 'tour'

const share = document.querySelector('#share')
const copyLabel = share.textContent
const page = document.querySelector('link[rel="canonical"]').href
let resetLabel
share.hidden = false
share.addEventListener('click', async () => {
  // Keep the chosen chapter or device, never tracking parameters or an arbitrary fragment.
  const hash = location.hash
  const known = tabs.some(a => '#' + a.dataset.tab === hash) || chapters.some(a => a.hash === hash)
  const url = page + (known ? hash : '')
  try {
    await navigator.clipboard.writeText(url)
    share.textContent = spanish ? 'Enlace copiado' : 'Link copied'
    clearTimeout(resetLabel)
    resetLabel = setTimeout(() => { share.textContent = copyLabel }, 2000)
  } catch {
    window.prompt(copyLabel, url)
  }
})

function highlight() {
  const chapter = chapters.filter(a => Number(a.dataset.time) <= video.currentTime + 0.015).at(-1)
  for (const a of chapters) {
    if (chapter === a) a.setAttribute('aria-current','time')
    else a.removeAttribute('aria-current')
  }
}

const primary = video.src
const direct = document.querySelector('#direct')
const notice = document.querySelector('#error')
const msg = (en, es) => spanish ? es : en
let seekTo = null
let wantsPlay = false
let lastPosition = 0

function status(text) {
  notice.textContent = text
  notice.hidden = !text
}

function play() {
  wantsPlay = video === movie
  const src = video.src
  // Call play() on the tap itself. Awaiting metadata here loses user activation on iOS.
  video.play().catch(err => {
    if (src !== video.src || err.name === 'AbortError' || video.error) return
    status(msg('Tap Play on the video or use Open video.', 'Pulsa reproducir en el vídeo o usa Abrir vídeo.'))
  })
}
function seek() {
  if (video !== movie || seekTo === null || !video.readyState) return
  video.currentTime = seekTo
  lastPosition = seekTo
  seekTo = null
}
movie.addEventListener('loadedmetadata', seek)
// WebKit sometimes skips the default track on a preload=none video.
for (const player of [movie, trailer]) {
  player.addEventListener('loadedmetadata', () => {
    if (![...player.textTracks].some(track => track.mode === 'showing')) {
      player.querySelector('track[default]').track.mode = 'showing'
    }
  }, { once: true })
}
for (const player of [movie, trailer, clip]) {
  player.addEventListener('playing', () => { if (player === video) status('') })
  player.addEventListener('error', () => {
    if (player === video && player.error) onError()
  })
}
movie.addEventListener('pause', () => { if (!movie.error && movie.paused) wantsPlay = false })
movie.addEventListener('play', () => { wantsPlay = true })
movie.addEventListener('timeupdate', () => {
  if (movie.readyState && !movie.error) lastPosition = movie.currentTime
  if (video === movie) highlight()
})
function onError() {
  const resume = wantsPlay
  if (video === movie && movie.src === primary) {
    status(msg('Trying the original video…', 'Cargando el vídeo original…'))
    seekTo ??= lastPosition
    movie.src = tabs[0].href
    direct.href = tabs[0].href
    movie.load()
    if (resume) play()
    else status(msg('Tap Play to watch the original.', 'Pulsa reproducir para ver el original.'))
  } else {
    status(msg('The player could not load this file. Use Open video below.', 'El reproductor no pudo cargar este archivo. Usa Abrir vídeo debajo.'))
  }
}

function select(hash, autoplay) {
  const tab = tabs.find(a => '#' + a.dataset.tab === hash)
  const cue = chapters.find(a => a.hash === hash)
  const known = tab || cue || ['#recordings', '#learn', '#lab', '#faq', '#faro', '#download'].includes(hash)
  lang.href = other + (known ? hash : '')
  if (!tab && !cue) return
  const selected = tab || tabs[0]
  const tour = selected === tabs[0]
  const short = selected.dataset.tab === 'trailer'
  for (const a of tabs) {
    if (a === selected) a.setAttribute('aria-current','true')
    else a.removeAttribute('aria-current')
  }
  if (current !== selected.dataset.tab || video.error) {
    video.pause()
    status('')
    current = selected.dataset.tab
    wantsPlay = false
    lastPosition = 0
    seekTo = null
    const next = tour ? movie : short ? trailer : clip
    if (next !== video) video.replaceWith(next)
    video = next
    if (tour) {
      if (movie.error) {
        movie.src = primary
        movie.load()
      }
    } else if (short) {
      if (trailer.error) trailer.load()
    } else {
      clip.dataset.device = current
      clip.poster = selected.href.replace(/mp4$/, 'jpg')
      clip.setAttribute('aria-label', 'Aula · ' + selected.textContent)
      clip.src = selected.href
      clip.load()
    }
    direct.href = selected.href
    download.href = tour ? full : short ? download.dataset.trailer : selected.href
    format.textContent = tour ? mainFormat : short ? format.dataset.trailer : '0:27 · ' + selected.textContent
    device.hidden = tour || short
    document.querySelector('#trailer-info').hidden = !short
    device.querySelector('h3').textContent = 'Aula · ' + selected.textContent
    document.querySelector('#chapters').hidden = !tour
  }
  if (cue) {
    seekTo = Number(cue.dataset.time)
    if (!video.readyState) video.preload = 'metadata'
    seek()
  } else if (short || (tour && hash === '#tour')) {
    seekTo = null
    if (video.readyState) video.currentTime = 0
  }
  if (autoplay) play()
  highlight()
  const box = video.getBoundingClientRect()
  if (!autoplay || box.top < 0 || box.bottom > innerHeight) video.scrollIntoView({block:'center'})
}

for (const a of [playTour, document.querySelector('#watch-film'), ...tabs, ...chapters]) {
  a.addEventListener('click', event => {
    if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    const hash = a.dataset.tab ? '#' + a.dataset.tab : a.hash
    if (location.hash !== hash) history.pushState(null, '', hash)
    select(hash, true)
  })
}
window.addEventListener('hashchange', () => select(location.hash, false))
select(location.hash, false)

const menu = document.querySelector('#menu')
const nav = document.querySelector('#navigation')
function setOpen(open) {
  menu.setAttribute('aria-expanded', String(open))
  nav.classList.toggle('open', open)
}
menu.addEventListener('click', () => setOpen(!nav.classList.contains('open')))
nav.addEventListener('click', () => setOpen(false))
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && nav.classList.contains('open')) {
    setOpen(false)
    menu.focus()
  }
})
document.documentElement.classList.add('js')

// Keep one full-size screenshot alongside the four steps, also in older Safari.
const steps = [...document.querySelectorAll('[data-screen]')]
for (const step of steps) {
  step.querySelector('summary').addEventListener('click', event => {
    event.preventDefault()
    for (const item of steps) item.open = item === step
    if (step.getBoundingClientRect().top < 0) step.scrollIntoView({block:'start'})
  })
}

const angle = document.querySelector('#angle')
const sky = document.querySelector('#sky')
const sun = document.querySelector('#sun')
const answer = document.querySelector('#answer')
function updateLight() {
  const value = Number(angle.value)
  const radians = value * Math.PI / 180
  const flux = Math.sin(radians)
  sun.setAttribute('transform', 'translate(' + (165 + 196 * Math.cos(radians)) + ' ' + (256 - 196 * flux) + ')')
  document.querySelector('#beams').setAttribute('transform', 'rotate(' + -value + ' 165 256)')
  document.querySelector('#beams').style.opacity = flux
  document.querySelector('#halo').style.opacity = flux
  document.querySelector('#glass').setAttribute('fill', 'rgb(' + [219+36*flux,225-20*flux,220-176*flux].map(Math.round).join(',') + ')')
  angle.setAttribute('aria-valuetext', value + '°')
  document.querySelector('#degrees').value = value + '°'
  document.querySelector('#power').value = Math.round(flux*100) + msg('%', ' %')
  const hint = value === 30 ? msg('Exactly! Half power at 30°.', '¡Exacto! La mitad de potencia a 30°.') :
    value < 30 ? msg('Raise the sun a little.', 'Sube el sol un poco.') : msg('Lower the sun a little.', 'Baja el sol un poco.')
  if (answer.textContent !== hint) answer.textContent = hint
}
sun.addEventListener('pointerdown', event => sun.setPointerCapture(event.pointerId))
sun.addEventListener('pointermove', event => {
  if (!sun.hasPointerCapture(event.pointerId)) return
  const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(sky.getScreenCTM().inverse())
  const elevation = Math.atan2(Math.max(0,256 - point.y), Math.max(0,point.x - 165))
  angle.value = Math.round(elevation * 180 / Math.PI)
  updateLight()
})
angle.disabled = false
angle.addEventListener('input', updateLight)
updateLight()

// Only ask GitHub for the current release after a download click. Construct
// the link from the fixed filename and a stable version, never a remote URL.
// The release page is also usable without JS or when the public API is busy.
const downloadNotice = document.querySelector('#download-notice')
let lookup
for (const link of document.querySelectorAll('[data-file]')) {
  link.addEventListener('click', async event => {
    if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    lookup?.abort()
    const request = new AbortController()
    lookup = request
    const timer = setTimeout(() => request.abort(), 5000)
    downloadNotice.textContent = msg('Finding the latest installer…', 'Buscando el instalador más reciente…')
    try {
      const result = await fetch('https://api.github.com/repos/luumlabs/aula/releases/latest', {
        credentials: 'omit', referrerPolicy: 'no-referrer', signal: request.signal
      })
      if (!result.ok) throw Error('Release unavailable')
      const {tag_name: tag, assets} = await result.json()
      if (!/^v\d+\.\d+\.\d+$/.test(tag)) throw Error('Unexpected release tag')
      const name = link.dataset.file.replace('VERSION', tag.slice(1))
      if (!assets.some(asset => asset.name === name && asset.state === 'uploaded')) throw Error('Missing installer')
      if (lookup !== request) return
      downloadNotice.textContent = msg('Downloading ', 'Descargando ') + name
      location.assign('https://github.com/luumlabs/aula/releases/download/' + tag + '/' + name)
    } catch {
      if (lookup === request) {
        downloadNotice.textContent = msg('Opening all downloads…', 'Abriendo todas las descargas…')
        location.assign(link.href)
      }
    } finally {
      clearTimeout(timer)
    }
  })
}
