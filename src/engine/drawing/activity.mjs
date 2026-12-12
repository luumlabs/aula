import { mountLab } from './labRuntime.mjs'
// Same DOM in a lesson and in a standalone file. Model text is only assigned to textContent.
export function mountActivity(root, data) {
  const { scenes, language } = data
  const t = ({
    es: ['Explorar', 'Practicar', 'Anterior', 'Siguiente', '¿A qué concepto corresponde?', 'Bien. Sigue con el siguiente.', 'Prueba otra opción.', 'Has emparejado todos los conceptos.', 'Volver a practicar', 'Aciertos al primer intento', 'Pista', 'Volver a estudiar'],
    en: ['Explore', 'Practice', 'Previous', 'Next', 'Which concept does this describe?', 'Correct. Try the next one.', 'Try another answer.', 'You matched every concept.', 'Practice again', 'Correct on the first try', 'Hint', 'Study again'],
    'zh-CN': ['探索', '练习', '上一步', '下一步', '这段描述对应哪个概念？', '答对了，请继续。', '请再试一次。', '所有概念都已配对。', '再练一次', '首次答对', '提示', '重新学习']
  })[language]
  root.replaceChildren()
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
    const done = practice && cursor === n
    const active = practice ? order[cursor] : index
    if (done) {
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
    el(copy, 'p', '', item.caption)
    const hint = () => { art.replaceChildren(); picture(art, active, 'ap-main') }
    for (const i of (practice ? shuffle() : scenes.map((_, i) => i))) {
      const b = button(row, '', () => {
        if (!practice) { index = i; render(); row.children[i].focus(); return }
        if (i !== active) { b.disabled = true; missed = true; feedback.textContent = t[6]; return }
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
      button(controls, '← ' + t[2], () => { index--; render() }).disabled = index === 0
      button(controls, index === n - 1 ? t[1] : t[3] + ' →', () => { if (index === n - 1) start(); else { index++; render() } })
    }
  }
  render()
}
