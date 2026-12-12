// Inputs are draggable actors. Effects share the same drawing vocabulary in every subject.
// Local DOM only. Model strings enter as text, and pictures come from Aula's own paths.
export function mountScene(root, data, ui, el, button) {
  const { scenes, language, lab } = data
  const { controls, responses } = lab
  const t = (es, en, zh) => (language === 'es' ? es : language === 'zh-CN' ? zh : en)
  const N = controls.length
  const positions = controls.map((c) => c.initial)
  const values = (c) => c.samples.length - 1
  const bucket = (arr, u) => arr[Math.round((arr.length - 1) * u)]
  const number = (v, unit) => v.toLocaleString(language, { maximumSignificantDigits: 5 }) + (unit ? ' ' + unit : '')
  const qualitative = t(
    ['Muy bajo', 'Bajo', 'Medio', 'Alto', 'Muy alto'],
    ['Very low', 'Low', 'Medium', 'High', 'Very high'],
    ['很低', '低', '中', '高', '很高']
  )
  const norm = (i) => positions[i] / values(controls[i])
  const controlText = (c, i) =>
    c.stops.length
      ? c.stops[positions[i]]
      : c.unit || !responses.every((r) => r.relative)
        ? number(c.samples[positions[i]], c.unit)
        : bucket(qualitative, norm(i))
  el(
    root,
    'p',
    'as-hint',
    t(
      'Arrastra los objetos de la izquierda o usa los controles.',
      'Drag the objects on the left or use the controls.',
      '拖动左边的物体，或使用下方的控件。'
    )
  )
  const world = el(root, 'div', 'as-world')
  world.dataset.setting = lab.setting
  const backdrop = el(world, 'div', 'as-backdrop')
  const slots = scenes.map((scene, i) => {
    const input = i < N
    const part = el(world, 'div', input ? 'as-rail' : 'as-actor')
    const r = responses[i - N]
    if (input) part.dataset.noSwipe = ''
    if (input) el(part, 'span', 'as-track')
    const mark = el(part, 'div', 'as-mark')
    const n = r?.effect === 'count' ? 9 : 1
    if (n > 1) mark.classList.add('as-group')
    const images = Array.from({ length: n }, () => {
      const img = el(mark, 'img', '')
      img.alt = ''
      img.draggable = false
      img.src = scene.picture
      return img
    })
    if (input) el(mark, 'span', 'as-handle')
    el(part, 'b', 'as-name', scene.title)
    return { part, mark, images }
  })
  const readouts = el(root, 'div', 'as-readouts')
  const outputs = responses.map((r, j) => {
    const row = el(readouts, 'div', 'as-reading')
    const name = scenes[N + j].title
    el(row, 'span', '', name)
    const output = el(row, 'output', '')
    output.setAttribute('aria-label', name)
    const note = el(row, 'div', 'as-caption')
    return { output, note }
  })
  const knobs = el(root, 'div', 'al-controls')
  let snapshot = '',
    ticker
  const ranges = controls.map((c, i) => {
    const label = el(knobs, 'label', '')
    const line = el(label, 'span', '')
    el(line, 'span', '', scenes[i].title)
    const value = el(line, 'b', '')
    const slider = el(label, 'input', '')
    slider.type = 'range'
    slider.min = 0
    slider.max = values(c)
    slider.step = 1
    slider.setAttribute('aria-label', scenes[i].title)
    slider.oninput = () => {
      stop()
      positions[i] = slider.valueAsNumber
      update()
    }
    const { part } = slots[i]
    let pointer
    function drag(e) {
      if (pointer !== e.pointerId) return
      const box = part.getBoundingClientRect()
      const next = Math.max(0, Math.min(1, (0.75 - (e.clientY - box.top) / box.height) / 0.51))
      positions[i] = Math.round(next * values(c))
      update()
    }
    part.onpointerdown = (e) => {
      if (pointer !== undefined || e.button !== 0) return
      stop()
      pointer = e.pointerId
      part.setPointerCapture(pointer)
      drag(e)
    }
    part.onpointermove = drag
    part.onpointerup =
      part.onlostpointercapture =
      part.onpointercancel =
        (e) => {
          if (e.pointerId === pointer) pointer = undefined
        }
    return { slider, value }
  })
  const saved = el(root, 'div', 'al-saved')
  saved.setAttribute('role', 'status')
  const actions = el(root, 'div', 'al-actions as-actions')
  let reading = ''
  const play = button(actions, '', () => {
    if (ticker !== undefined) return stop()
    const c = controls[0]
    if (positions[0] === values(c)) positions[0] = 0
    ticker = setInterval(
      () => {
        if (!root.isConnected || root.hidden || document.hidden) return stop()
        positions[0]++
        if (positions[0] >= values(c)) stop()
        update()
      },
      Math.max(70, Math.round(5500 / values(c)))
    )
    update()
  })
  function stop() {
    clearInterval(ticker)
    ticker = undefined
    play.textContent = t('Reproducir', 'Play', '播放')
  }
  const pin = button(actions, ui.pin, () => {
    snapshot = snapshot ? '' : reading
    update()
  })
  button(actions, ui.reset, () => {
    stop()
    snapshot = ''
    controls.forEach((c, i) => {
      positions[i] = c.initial
    })
    update()
  })
  const details = el(root, 'details', 'al-theory')
  el(details, 'summary', '', ui.model)
  if (lab.explanation) el(details, 'p', 'al-note', lab.explanation)
  const letters = ['x', 'k'].slice(0, N).concat(['a', 'b', 'c', 'd', 'f'].slice(0, responses.length))
  if (responses.some((r) => !r.relative)) el(details, 'p', 'al-note', scenes.map((s, i) => letters[i] + ' = ' + s.title).join(' · '))
  const rules = t(
    ['crece', 'disminuye', 'máximo a mitad', 'cambia a mitad', 'producto de ambos niveles', 'el mayor nivel'],
    ['increases', 'decreases', 'peaks halfway', 'switches halfway', 'product of both levels', 'the higher level'],
    ['增加', '减少', '中间达到峰值', '中间切换', '两者的乘积', '较高的值']
  )
  responses.forEach((r, j) =>
    el(
      details,
      'p',
      'al-note',
      scenes[N + j].title + ' · ' + (r.relative ? rules[['more', 'less', 'peak', 'switch', 'both', 'either'].indexOf(r.rule)] : r.rule)
    )
  )
  if (responses.some((r) => r.relative))
    el(
      details,
      'p',
      'al-note',
      t(
        'Los niveles relativos ilustran la relación propuesta. No son mediciones.',
        'Relative levels illustrate the proposed relationship. They are not measurements.',
        '相对水平仅用于说明关系，并非测量结果。'
      )
    )
  function update() {
    const at = positions[0] + (positions[1] ?? 0) * controls[0].samples.length
    const lines = []
    controls.forEach((c, i) => {
      const { slider, value } = ranges[i]
      slider.value = positions[i]
      slider.setAttribute('aria-valuetext', controlText(c, i))
      value.textContent = controlText(c, i)
      slots[i].mark.style.top = 75 - 51 * norm(i) + '%'
      lines.push(scenes[i].title + ' ' + value.textContent)
    })
    responses.forEach((r, j) => {
      const { mark, images } = slots[N + j],
        { output, note } = outputs[j]
      const v = r.table[at]
      const u = r.hi === r.lo ? 0.5 : (v - r.lo) / (r.hi - r.lo)
      const frame = r.frames.length ? bucket(r.frames, u) : scenes[N + j].picture
      for (const [k, img] of images.entries()) {
        if (img.getAttribute('src') !== frame) img.src = frame
        if (r.effect === 'count') img.style.opacity = k < Math.round(9 * u) ? '1' : '0.09'
      }
      let motion = ''
      switch (r.effect) {
        case 'rise':
          motion = 'translateY(' + (38 - 80 * u) + '%)'
          break
        case 'grow':
          motion = 'scale(' + (0.46 + 0.68 * u) + ')'
          break
        case 'turn':
          motion = 'rotate(' + 300 * u + 'deg)'
          break
        case 'orbit':
          motion = 'translate(' + Math.sin(u * 5.3) * 21 + '%,' + Math.cos(u * 5.3) * 37 + '%)'
          break
        case 'travel':
          motion = 'translateX(' + (u - 0.5) * 42 + '%)'
          break
        case 'fade':
          mark.style.opacity = 0.12 + 0.88 * u
          break
        case 'light':
          mark.style.filter = 'drop-shadow(0 0 ' + u * 23 + 'px rgba(255,170,20,' + u + ')) brightness(' + (0.65 + 0.57 * u) + ')'
          break
        case 'fill':
          mark.style.background = 'linear-gradient(0deg,#599ecf88 ' + 100 * u + '%,#ffffff40 ' + 100 * u + '%)'
          break
      }
      mark.style.transform = 'translate(-50%,-50%) ' + motion
      output.textContent = r.relative ? bucket(r.states.length ? r.states : qualitative, u) : number(v, r.unit)
      note.textContent = !r.relative && r.states.length ? bucket(r.states, u) : ''
      lines.push(scenes[N + j].title + ' ' + output.textContent + (note.textContent ? ' · ' + note.textContent : ''))
    })
    reading = lines.join(' · ')
    backdrop.style.opacity = 0.35 + 0.65 * norm(0)
    play.textContent = ticker !== undefined ? t('Pausa', 'Pause', '暂停') : t('Reproducir', 'Play', '播放')
    pin.textContent = snapshot ? ui.remove : ui.pin
    pin.setAttribute('aria-pressed', String(!!snapshot))
    saved.hidden = !snapshot
    saved.textContent = snapshot ? ui.saved + ' · ' + snapshot : ''
  }
  update()
}
