import { mountLab } from './labRuntime.mjs'
// El chat y los archivos sin conexión comparten el mismo DOM. Todo texto del modelo es inerte.
export function mountActivity(root, data) {
  const el = (parent, tag, cls, text) => {
    const node = document.createElement(tag)
    node.className = cls
    if (text !== undefined) node.textContent = text
    parent.append(node)
    return node
  }
  const button = (parent, text, action) => {
    const b = el(parent, 'button', '', text)
    b.type = 'button'
    b.onclick = action
    return b
  }
  root.replaceChildren()
  if (data.pages || data.navigation) mountStudySite(root, data, el, button)
  else mountChapter(root, data, el, button)
}

// En la práctica, ocultar la solución si el modelo la incluyó en la pista.
// La lectura y la corrección siempre muestran la frase completa.
export function practiceClue(title, caption) {
  const term = title.normalize('NFC').trim()
  const han = /\p{Script=Han}/u.test(term)
  if (!term || (!han && term.length < 2) || term.length > 100) return caption
  const literal = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const pattern = han ? literal : '(?<![\\p{L}\\p{N}])' + literal + '(?:es|s)?(?![\\p{L}\\p{N}])'
  const hidden = caption.normalize('NFC').replace(new RegExp(pattern, 'giu'), '____')
  return /[\p{L}\p{N}]/u.test(hidden) ? hidden : caption
}

function mountChapter(root, data, el, button, completed) {
  const { scenes, language } = data
  const t = ({
    es: ['Explorar', 'Practicar', 'Anterior', 'Siguiente', '¿A qué concepto corresponde?', 'Bien. Sigue con el siguiente.', 'Prueba otra opción.', 'Has emparejado todos los conceptos.', 'Volver a practicar', 'Aciertos al primer intento', 'Pista', 'Volver a estudiar'],
    en: ['Explore', 'Practice', 'Previous', 'Next', 'Which concept does this describe?', 'Correct. Try the next one.', 'Try another answer.', 'You matched every concept.', 'Practice again', 'Correct on the first try', 'Hint', 'Study again'],
    'zh-CN': ['探索', '练习', '上一步', '下一步', '这段描述对应哪个概念？', '答对了，请继续。', '请再试一次。', '所有概念都已配对。', '再练一次', '首次答对', '提示', '重新学习']
  })[language]
  const picture = (parent, n, cls) => {
    const img = el(parent, 'img', cls)
    img.alt = ''
    img.src = scenes[n].picture
  }
  let index = 0, practice = false, order = [], cursor = 0, score = 0, missed = false
  const n = scenes.length
  const shuffle = () => {
    const list = scenes.map((_, i) => i)
    for (let i = n - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      ;[list[i], list[j]] = [list[j], list[i]]
    }
    return list
  }
  const head = el(root, 'header', 'ap-head')
  el(head, 'strong', '', data.title)
  const tabs = el(head, 'nav', '')
  tabs.setAttribute('aria-label', data.title)
  const panel = el(root, 'section', 'al-panel')
  const lesson = el(root, 'div', 'ap-lesson')
  let activeLab = !!data.lab
  const labTab = data.lab && button(tabs, ({es:'Simular', en:'Simulate', 'zh-CN':'模拟'})[language], () => { activeLab = true; render() })
  if (data.lab) mountLab(panel, data, el, button)
  const explore = button(tabs, t[0], () => { activeLab = false; practice = false; render() })
  const start = () => { activeLab = false; practice = true; order = shuffle(); cursor = 0; score = 0; missed = false; render() }
  const quiz = button(tabs, t[1], start)
  const stage = el(lesson, 'section', 'ap-stage')
  const feedback = el(lesson, 'div', 'ap-feedback')
  feedback.setAttribute('role', 'status')
  const row = el(lesson, 'div', 'ap-row')
  const controls = el(lesson, 'div', 'ap-controls')
  function render() {
    panel.hidden = !activeLab
    lesson.hidden = activeLab
    labTab?.setAttribute('aria-pressed', String(activeLab))
    explore.setAttribute('aria-pressed', String(!practice && !activeLab))
    quiz.setAttribute('aria-pressed', String(practice && !activeLab))
    if (activeLab) return
    for (const area of [stage, row, controls, feedback]) area.replaceChildren()
    if (practice && data.check) {
      const { question, options, answer, explanation } = data.check
      el(stage, 'h2', '', question)
      row.classList.add('ap-options')
      for (const [i, option] of options.entries()) {
        const b = button(row, option, () => {
          if (i + 1 !== answer) {
            b.disabled = true
            feedback.textContent = t[6]
            row.querySelector('button:enabled')?.focus()
            return
          }
          for (const other of row.children) other.disabled = other !== b
          b.setAttribute('aria-pressed', 'true')
          b.onclick = null
          feedback.textContent = '✓ ' + explanation
          button(controls, t[8], () => { start(); row.firstChild.focus() })
          completed?.()
        })
      }
      return
    }
    row.classList.remove('ap-options')
    const done = practice && cursor === n
    const active = practice ? order[cursor] : index
    if (done) {
      completed?.()
      el(stage, 'h2', '', t[7])
      el(stage, 'p', '', t[9] + ' · ' + score + ' / ' + n)
      button(controls, t[11], () => { practice = false; index = 0; render() })
      button(controls, t[8], start)
      return
    }
    const item = scenes[active]
    const art = el(stage, 'div', 'ap-art')
    if (!practice) picture(art, active, 'ap-main')
    else el(art, 'span', '', '?')
    const copy = el(stage, 'div', 'ap-copy')
    copy.setAttribute('aria-live', 'polite')
    el(copy, 'small', '', String((practice ? cursor : index) + 1).padStart(2, '0') + ' / ' + String(n).padStart(2, '0'))
    el(copy, 'h2', '', practice ? t[4] : item.title)
    const clue = el(copy, 'p', '', practice ? practiceClue(item.title, item.caption) : item.caption)
    const hint = () => { art.replaceChildren(); picture(art, active, 'ap-main') }
    for (const i of (practice ? shuffle() : scenes.map((_, i) => i))) {
      const b = button(row, '', () => {
        if (!practice) { index = i; render(); row.children[i].focus(); return }
        if (i !== active) {
          b.disabled = true
          missed = true
          feedback.textContent = t[6]
          row.querySelector('button:enabled')?.focus()
          return
        }
        clue.textContent = item.caption
        if (!missed) score++
        feedback.textContent = t[5]
        b.setAttribute('aria-pressed', 'true')
        for (const option of row.children) option.disabled = option !== b
        b.onclick = null
        hint()
        controls.replaceChildren()
        const next = button(controls, t[3] + ' →', () => { cursor++; missed = false; render(); (row.firstChild || controls.firstChild).focus() })
        next.focus()
      })
      picture(b, i, 'ap-small')
      el(b, 'span', '', scenes[i].title)
      b.setAttribute('aria-pressed', String(!practice && i === index))
    }
    if (practice) button(controls, t[10], () => { missed = true; hint() })
    else {
      button(controls, '← ' + t[2], () => { index--; render(); row.children[index].focus() }).disabled = index === 0
      button(controls, index === n - 1 ? t[1] : t[3] + ' →', () => {
        if (index === n - 1) { start(); row.firstChild.focus() }
        else { index++; render(); controls.lastChild.focus() }
      })
    }
  }
  render()
}

// En el ZIP, los enlaces solo pueden apuntar a otro capítulo local. El fragmento
// lleva las prácticas terminadas sin usar cookies, almacenamiento ni red.
function mountStudySite(root, data, el, button) {
  const ui = {
    es: ['Páginas', 'Prácticas completadas', 'Página anterior', 'Página siguiente', 'Volver al inicio'],
    en: ['Pages', 'Practice completed', 'Previous page', 'Next page', 'Back to start'],
    'zh-CN': ['页面', '已完成练习', '上一页', '下一页', '返回首页']
  }[data.language]
  const file = data.navigation
  const titles = file ? file.titles : data.pages.map(page => page.title)
  const cache = new Map()
  let index = file?.index ?? 0
  let mask = file && /^#done=\d{1,2}$/.test(location.hash) ? Number(location.hash.slice(6)) : 0
  const banner = el(root, 'div', 'ap-banner')
  el(banner, 'h2', '', file ? file.title : data.title)
  const progress = el(banner, 'span', '')
  progress.setAttribute('role', 'status')
  const nav = el(root, 'nav', 'ap-index')
  nav.setAttribute('aria-label', ui[0])
  const viewer = el(root, 'div', 'ap-viewer')
  const turn = el(root, 'div', 'ap-turn')
  const link = (parent, i, label) => {
    if (!file) return button(parent, label, () => show(i, true))
    const anchor = el(parent, 'a', '', label)
    anchor.href = (i ? 'page-' + (i + 1) + '.html' : 'index.html') + (mask ? '#done=' + mask : '')
    return anchor
  }
  function updateIndex() {
    nav.replaceChildren()
    let done = 0
    titles.forEach((title, i) => {
      const entry = link(nav, i)
      const passed = mask & (1 << i)
      if (passed) done++
      el(entry, 'span', 'ap-number', passed ? '✓' : String(i + 1).padStart(2, '0'))
      el(entry, 'span', '', title)
      if (i === index) entry.setAttribute('aria-current', 'page')
    })
    progress.textContent = ui[1] + ' · ' + done + ' / ' + titles.length
    turn.replaceChildren()
    if (index > 0) link(turn, index - 1, '← ' + ui[2])
    if (index + 1 < titles.length) link(turn, index + 1, ui[3] + ' →')
    else link(turn, 0, ui[4] + ' ↺')
  }
  // En la vista previa y el HTML único se conserva la práctica, incluso a mitad
  // de una pregunta, y las medidas de cada experimento al pasar de página.
  function show(i, focus) {
    index = i
    updateIndex()
    if (!cache.has(i)) {
      const page = document.createElement('div')
      mountChapter(page, file ? data : data.pages[i], el, button, () => {
        mask |= 1 << i
        updateIndex()
      })
      cache.set(i, page)
    }
    viewer.replaceChildren(cache.get(i))
    if (focus) {
      const title = viewer.querySelector('.ap-head strong')
      title.tabIndex = -1
      title.focus({ preventScroll: true })
      if (root.getBoundingClientRect().top < 0) root.scrollIntoView({ block: 'start' })
    }
  }
  show(index, false)
}
