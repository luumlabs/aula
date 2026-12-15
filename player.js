const video = document.querySelector('video')
const tourPoster = video.poster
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

// Native controls cover the wordmark on small screens. Keep the native player
// for deep links, playback and browsers with JavaScript turned off.
function showPlayer() {
  playTour.hidden = true
  video.hidden = false
}
playTour.addEventListener('click', () => {
  showPlayer()
  video.focus({ preventScroll: true })
  video.play().catch(() => { /* Native controls remain available. */ })
})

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

function select(hash, play) {
  const tab = tabs.find(a => '#' + a.dataset.tab === hash) || tabs[0]
  const cue = chapters.find(a => a.getAttribute('href') === hash)
  const tour = tab === tabs[0]
  if (play || cue || !tour) showPlayer()
  lang.href = other + (cue || !tour ? hash : '')
  for (const a of tabs) {
    if (a === tab) a.setAttribute('aria-current','true')
    else a.removeAttribute('aria-current')
  }
  if (current !== tab.dataset.tab) {
    video.pause()
    current = tab.dataset.tab
    video.src = tab.href
    video.poster = tour ? tourPoster : tab.href.replace(/mp4$/, 'jpg')
    video.setAttribute('aria-label', 'Aula · ' + tab.textContent)
    for (const track of video.querySelectorAll('track')) {
      track.track.mode = tour && track.srclang === 'es' && spanish ? 'showing' : 'disabled'
      if (tour) track.setAttribute('src', 'tour-' + track.srclang + '.vtt')
      else track.removeAttribute('src')
    }
    video.load()
    download.href = tour ? full : tab.href
    format.textContent = tour ? mainFormat : '0:27 · ' + tab.textContent
    device.hidden = tour
    device.querySelector('h2').textContent = 'Aula · ' + tab.textContent
    document.querySelector('#chapters').hidden = !tour
  }
  if (cue) video.currentTime = Number(cue.dataset.time)
  if (play) video.play().catch(() => { /* The native play control stays available. */ })
  highlight()
}
for (const a of [...tabs, ...chapters]) {
  a.addEventListener('click', event => {
    if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    const hash = a.dataset.tab ? '#' + a.dataset.tab : a.hash
    history.replaceState(null, '', hash)
    select(hash, true)
    if (video.getBoundingClientRect().top < 0) video.scrollIntoView({block:'center'})
  })
}
window.addEventListener('hashchange', () => select(location.hash, false))
video.addEventListener('timeupdate', highlight)
playTour.hidden = false
video.hidden = true
select(location.hash, false)
