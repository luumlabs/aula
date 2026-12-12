import { mountScene } from './sceneRuntime.mjs'
import { dragTarget, valuesAtPoint, paintExperiment } from './labArt.mjs'

// No parser in exported documents. For a custom curve even the possible points
// are calculated by Aula before export. Everything here also runs in the app.
export function measureLab(lab, values) {
  const [a, b, blocked] = values
  switch (lab.id) {
    case 'solar':
      return Math.abs(a - b) >= 90 ? 0 : (100 - blocked) * Math.cos(((a - b) * Math.PI) / 180)
    case 'balance':
      return 9.81 * (a * b - 6)
    case 'dilution':
      return (1000 * b) / a
    case 'area':
      return a * b
    case 'wave':
      return 340 / a
    case 'growth':
      return 100 * (1 + b / 100) ** a
    case 'curve':
      return (lab.rows?.[b] ?? lab.series)[a]
  }
}
function goalMet(lab, values, result, saved) {
  switch (lab.id) {
    case 'solar':
      return result >= 95
    case 'balance':
      return Math.abs(result) < 1e-9
    case 'dilution':
      return result === 10
    case 'wave':
      return values[0] === 340
    case 'area':
      return result === 24 && saved?.result === 24 && saved.values[0] !== values[0]
    case 'growth':
      return result >= 200
    case 'curve':
      return result === (lab.hi ?? Math.max(...lab.series))
  }
}

function decisions(root, data, ui, el, button) {
  const { scenes } = data
  const cards = el(root, 'div', 'al-decisions')
  const results = el(root, 'div', 'al-outcomes')
  results.setAttribute('aria-live', 'polite')
  let selected = []
  const buttons = scenes.map(({ title, picture }, i) => {
    const b = button(cards, '', () => {
      selected = selected.includes(i) ? selected.filter((n) => n !== i) : [...selected.slice(-1), i]
      update()
    })
    const img = el(b, 'img', '')
    img.alt = ''
    img.src = picture
    el(b, 'span', '', title)
    return b
  })
  const update = () => {
    buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(selected.includes(i))))
    results.replaceChildren()
    for (const n of selected) {
      const card = el(results, 'div', '')
      el(card, 'strong', '', scenes[n].title)
      el(card, 'p', '', scenes[n].caption)
    }
  }
  update()
  button(root, ui.reset, () => {
    selected = []
    update()
  })
  el(root, 'p', 'al-note', data.lab.note)
}

export function mountLab(root, data, el, button) {
  const { lab, language } = data
  const ui = {
    es: {
      reset: 'Reiniciar',
      pin: 'Guardar medida',
      remove: 'Quitar medida',
      goal: 'Reto',
      done: 'Conseguido',
      model: 'Cómo funciona',
      other: 'Guarda esta medida y prueba otra forma.',
      saved: 'Medida guardada'
    },
    en: {
      reset: 'Reset',
      pin: 'Pin reading',
      remove: 'Unpin reading',
      goal: 'Challenge',
      done: 'Solved',
      model: 'How it works',
      other: 'Pin this reading and try another shape.',
      saved: 'Pinned reading'
    },
    'zh-CN': {
      reset: '重置',
      pin: '保留读数',
      remove: '取消保留',
      goal: '挑战',
      done: '已达成',
      model: '原理',
      other: '保留这个读数，再尝试另一种形状。',
      saved: '已保留读数'
    }
  }[language]
  if (lab.id === 'scene') return mountScene(root, data, ui, el, button)
  const top = el(root, 'div', 'al-top')
  el(top, 'p', 'al-hint', lab.hint)
  if (lab.id === 'choices') return decisions(root, data, ui, el, button)
  const numeric = el(top, 'div', 'al-result')
  el(numeric, 'span', '', lab.output)
  const out = el(numeric, 'output', '')
  out.setAttribute('aria-label', lab.output)
  const canvas = el(root, 'canvas', 'al-canvas')
  canvas.width = 1400
  canvas.height = 620
  canvas.setAttribute('role', 'img')
  const knobs = el(root, 'div', 'al-controls')
  const values = lab.knobs.map((k) => k.initial)
  let pinned
  const format = (n) => Number(n.toPrecision(5)).toLocaleString(language, { maximumSignificantDigits: 5 })
  const quantity = (n, unit) =>
    (lab.id === 'curve'
      ? format(n)
      : n.toLocaleString(language, { maximumFractionDigits: lab.id === 'wave' ? 3 : lab.id === 'solar' ? 1 : 2 })) +
    (unit ? (unit === '°' ? '' : ' ') + unit : '')
  const ranges = lab.knobs.map((k, i) => {
    const wrap = el(knobs, 'label', '')
    const desc = el(wrap, 'span', '')
    el(desc, 'span', '', k.name)
    const current = el(desc, 'b', '')
    const slider = el(wrap, 'input', '')
    slider.type = 'range'
    slider.min = k.min
    slider.max = k.max
    slider.step = k.step
    slider.setAttribute('aria-label', k.name)
    slider.oninput = () => {
      values[i] = slider.valueAsNumber
      update()
    }
    return { slider, current }
  })
  const saved = el(root, 'div', 'al-saved')
  saved.setAttribute('role', 'status')
  const bottom = el(root, 'div', 'al-bottom')
  const goal = el(bottom, 'div', 'al-goal')
  const actions = el(bottom, 'div', 'al-actions')
  const pin = button(actions, ui.pin, () => {
    pinned = pinned ? undefined : { values: [...values], result: measureLab(lab, values) }
    update()
  })
  button(actions, ui.reset, () => {
    lab.knobs.forEach((k, i) => {
      values[i] = k.initial
    })
    pinned = undefined
    update()
  })
  const more = el(root, 'details', 'al-theory')
  el(more, 'summary', '', ui.model)
  el(more, 'p', 'al-note', lab.note)
  const label = (v, i) => quantity(lab.domain ? (i === 1 ? lab.parameters : lab.domain)[v] : v, lab.knobs[i].unit)
  const summary = (arr) => arr.map((v, i) => lab.knobs[i].name + ' ' + label(v, i)).join(' · ')
  function update() {
    const result = measureLab(lab, values)
    const success = goalMet(lab, values, result, pinned)
    const reading = quantity(result, lab.unit)
    out.textContent = reading
    canvas.setAttribute('aria-label', summary(values) + ' · ' + lab.output + ' ' + reading)
    ranges.forEach(({ slider, current }, i) => {
      slider.value = values[i]
      current.textContent = label(values[i], i)
      slider.setAttribute('aria-valuetext', current.textContent)
    })
    goal.dataset.solved = String(success)
    goal.textContent =
      (success ? '✓ ' + ui.done : ui.goal) + ' · ' + (lab.id === 'area' && result === 24 && !pinned ? ui.other : lab.goal)
    pin.textContent = pinned ? ui.remove : ui.pin
    pin.setAttribute('aria-pressed', String(!!pinned))
    saved.hidden = !pinned
    saved.textContent = pinned ? ui.saved + ' · ' + summary(pinned.values) + ' → ' + quantity(pinned.result, lab.unit) : ''
    paintExperiment(canvas, lab, values, result, pinned)
  }
  let drag = null,
    target
  function move(e) {
    if (e.pointerId !== drag) return
    const rect = canvas.getBoundingClientRect()
    if (!rect.width || !rect.height) return
    const x = ((e.clientX - rect.left) * 700) / rect.width,
      y = ((e.clientY - rect.top) * 310) / rect.height
    target ??= dragTarget(lab.id, x, y, values)
    const point = valuesAtPoint(target, x, y, values)
    let changed = false
    point.forEach((raw, i) => {
      const { min, max, step } = lab.knobs[i]
      const n = Number(Math.max(min, Math.min(max, min + step * Math.round((raw - min) / step))).toFixed(6))
      if (Number.isFinite(n) && n !== values[i]) {
        values[i] = n
        changed = true
      }
    })
    if (changed) update()
  }
  canvas.onpointerdown = (e) => {
    if (drag !== null || e.button !== 0) return
    target = undefined
    drag = e.pointerId
    canvas.setPointerCapture(drag)
    move(e)
  }
  canvas.onpointermove = move
  canvas.onpointercancel =
    canvas.onlostpointercapture =
    canvas.onpointerup =
      (e) => {
        if (e.pointerId === drag) drag = null
      }
  update()
}
