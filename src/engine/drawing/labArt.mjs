// 700 × 310 paper coordinates, independent of screen density. The inverse maps are
// shared with pointer input, including touch. Rounding and range limits live in the controls.
const radians = Math.PI / 180
const sunCX = 246,
  sunCY = 216,
  orbit = 172
const ox = 95,
  oy = 272,
  cell = 42
const chartLeft = 72,
  chartWidth = 580
const waveLeft = 48,
  waveWidth = 600
// Capture the panel's normal separately from the sun so a fast stroke cannot
// accidentally switch targets. Dragging the outer sky always moves the sun.
export function dragTarget(id, x, y, values) {
  if (id !== 'solar') return id
  const t = values[1] * radians
  return Math.hypot(x - sunCX - 79 * Math.sin(t), y - sunCY + 79 * Math.cos(t)) <= 30 ? 'panel' : 'solar'
}
export function valuesAtPoint(id, x, y, previous) {
  switch (id) {
    case 'panel':
      return [previous[0], Math.atan2(x - sunCX, Math.max(0, sunCY - y)) / radians]
    case 'solar':
      return [Math.atan2(x - sunCX, Math.max(0, sunCY - y)) / radians]
    case 'balance':
      return [(x - 350) / 88]
    case 'area':
      return [(x - ox) / cell, (oy - y) / cell]
    case 'dilution':
      return [(270 - y) / 0.235]
    case 'wave':
      return [(340 * waveWidth) / (16 * Math.max(1, x - waveLeft)), 155 - y]
    case 'growth':
      return [((x - chartLeft) / chartWidth) * 20]
    case 'curve':
      return [((x - chartLeft) / chartWidth) * 80]
    default:
      return previous
  }
}

// Seeded brush marks stay put under the pointer, including when a page is reopened.
function paperBrush(c) {
  let state = 667
  const rand = () => (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296
  const ink = '#443930',
    terra = '#b84c2d',
    blue = '#426888',
    green = '#548073'
  function path(d, fill, stroke = ink, width = 2.4) {
    const p = new Path2D(d)
    if (fill) {
      c.fillStyle = fill
      c.fill(p)
    }
    if (stroke) {
      c.lineWidth = width
      c.strokeStyle = stroke
      c.stroke(p)
    }
  }
  function line(pts, color = ink, width = 2.3) {
    c.beginPath()
    for (let i = 0; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1])
    c.strokeStyle = color
    c.lineWidth = width
    c.stroke()
  }
  function dot(x, y, r, fill, stroke, width = 2) {
    c.beginPath()
    c.arc(x, y, r, 0, 2 * Math.PI)
    if (fill) {
      c.fillStyle = fill
      c.fill()
    }
    if (stroke) {
      c.strokeStyle = stroke
      c.lineWidth = width
      c.stroke()
    }
  }
  function wash(x, y, rx, ry, color, alpha) {
    c.save()
    c.globalAlpha *= alpha / 6
    c.fillStyle = color
    for (let k = 0; k < 11; k++) {
      c.beginPath()
      for (let j = 0; j < 36; j++) {
        const a = (j * Math.PI) / 18,
          r = 0.72 + rand() * 0.34
        c.lineTo(x + Math.cos(a) * rx * r, y + Math.sin(a) * ry * r)
      }
      c.closePath()
      c.fill()
    }
    c.restore()
  }
  function halo(x, y, r, alpha) {
    const g = c.createRadialGradient(x, y, 0, x, y, r)
    g.addColorStop(0, '#fff38e')
    g.addColorStop(0.38, '#ffcb43b0')
    g.addColorStop(1, '#ffb31c00')
    c.save()
    c.globalAlpha *= alpha
    dot(x, y, r, g)
    c.restore()
  }
  function handle(x, y) {
    dot(x, y, 17, '#bb482538')
    dot(x, y, 10, terra, '#fffaf1', 3)
    dot(x, y, 3, '#fffaf1')
  }
  function text(s, x, y, size = 20, color = ink) {
    c.fillStyle = color
    c.textAlign = 'center'
    c.font = '500 ' + size + 'px system-ui'
    c.fillText(s, x, y)
  }
  function guide(pts) {
    c.setLineDash([5, 7])
    line(pts, '#63584d9c', 1.7)
    c.setLineDash([])
  }
  function tree(x, y, h) {
    line([x, y, x + 1, y - h * 0.7], '#6c594b', 1.8)
    for (let i = 0; i < 3; i++) {
      const yy = y - h * (0.8 - i * 0.23)
      wash(x, yy, h * (0.11 + i * 0.038), h * 0.24, green, 0.55)
      line([x - h * (0.1 + i * 0.038), yy + h * 0.14, x, yy - h * 0.18, x + h * (0.1 + i * 0.038), yy + h * 0.15], '#49685aab', 1.2)
    }
  }
  c.lineJoin = 'round'
  c.lineCap = 'round'
  c.fillStyle = '#fcf8ed'
  c.fillRect(0, 0, 700, 310)
  return { c, rand, ink, terra, blue, green, path, line, dot, wash, halo, handle, text, guide, tree }
}

function solarScene(b, [angle, tilt, blocked], result) {
  const { c, rand, ink, blue, path, line, dot, wash, halo, tree } = b
  const power = result / 100
  const sx = sunCX + Math.sin(angle * radians) * orbit,
    sy = sunCY - Math.cos(angle * radians) * orbit
  const t = tilt * radians
  wash(231, 115, 340, 135, '#83bddb', 0.28)
  wash(420, 88, 304, 87, '#a9cdd8', 0.22)
  wash(117, 219, 290, 95, '#f4b46f', 0.36)
  wash(563, 202, 194, 122, '#eac08b', 0.25)
  path(
    'M0 230 L52 176 90 200 148 138 186 176 226 159 303 224 382 164 425 193 477 130 566 215 616 168 700 215 V310 H0Z',
    '#7595a94d',
    null
  )
  path('M0 270 Q55 189 171 252 T354 241 Q470 193 551 239 Q629 204 700 205 V310 H0Z', '#74a18c77', null)
  path('M0 272 Q114 237 212 272 Q315 301 441 261 T700 262 V310 H0Z', '#bfd1a3bb', null)
  for (const [x, y, h] of [
    [15, 265, 41],
    [37, 268, 64],
    [66, 276, 28],
    [436, 264, 32],
    [460, 260, 55],
    [479, 262, 33],
    [643, 268, 50],
    [675, 270, 70]
  ])
    tree(x, y, h)
  for (let i = 0; i < 36; i++) {
    const x = rand() * 700,
      y = 279 + rand() * 30
    line([x, y, x + 18 * rand(), y - 2 * rand()], '#52725a70', 1.5)
  }
  // Sun trajectory and shaft of direct light.
  c.setLineDash([3, 8])
  c.strokeStyle = '#6e6057a6'
  c.lineWidth = 1.9
  c.beginPath()
  c.arc(sunCX, sunCY, orbit, Math.PI, 2 * Math.PI)
  c.stroke()
  c.setLineDash([])
  const dx = 69 * Math.cos(t),
    dy = 69 * Math.sin(t)
  c.save()
  c.globalAlpha = power
  path(
    'M' + sx + ' ' + sy + ' L' + (sunCX - dx) + ' ' + (sunCY - dy) + ' L' + (sunCX + dx) + ' ' + (sunCY + dy) + ' Z',
    '#fff294a0',
    null
  )
  for (let j = -1; j <= 1; j++) line([sx, sy, sunCX + dx * j * 0.78, sunCY + dy * j * 0.78], '#eda92b', 2)
  c.restore()
  halo(sx, sy, 66, 0.86)
  wash(sx, sy, 28, 28, '#ffbc31', 0.9)
  dot(sx, sy, 21, '#ffbe3cb0', '#744725', 2.7)
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6,
      end = i % 2 ? 35 : 39
    line([sx + Math.cos(a) * 27, sy + Math.sin(a) * 27, sx + Math.cos(a) * end, sy + Math.sin(a) * end], '#8f5429', 2.6)
  }
  if (blocked > 0) {
    const x = (sunCX + sx) / 2,
      y = (sunCY + sy) / 2 - 8
    c.save()
    c.globalAlpha = blocked / 100
    for (const [u, v, r] of [
      [-29, 0, 26],
      [0, -12, 33],
      [26, 0, 28],
      [3, 8, 41]
    ])
      wash(x + u, y + v, r, r * 0.65, '#8498ab', 1)
    c.restore()
  }
  wash(250, 286, 119, 10, '#4c635c', 0.35)
  wash(561, 284, 87, 11, '#4c635c', 0.35)
  // Panel normal, stand, flexible wire and hand-inked cells.
  const wire = 'M242 235 C282 332 371 236 433 274 S517 274 568 257'
  path(wire, null, ink, 6)
  if (power > 0) {
    c.save()
    c.globalAlpha = power
    c.setLineDash([6, 11])
    path(wire, null, '#ffdf83', 3)
    c.restore()
  }
  path('M235 210 L255 210 260 274 285 279 285 285 207 285 207 279 231 274Z', '#b9a38e')
  c.save()
  c.translate(sunCX, sunCY)
  c.rotate(t)
  c.setLineDash([4, 5])
  line([0, -8, 0, -79], blue, 2.3)
  c.setLineDash([])
  b.handle(0, -79)
  path('M-82 -16 L82 -16 73 17 -91 17Z', '#376881', ink, 3)
  for (let i = 0; i < 6; i++)
    for (let j = 0; j < 2; j++) {
      const x = -79 + 26.5 * i - 4 * j,
        y = -13 + 14.5 * j
      path('M' + x + ' ' + y + 'h24l-3 12h-24Z', (i + j) % 2 ? '#89afc7' : '#729ab9', '#d4e3dc', 0.85)
    }
  line([-91, 17, -89, 21, 74, 21, 82, -15], ink, 2.8)
  c.restore()
  // The lamp stays put. Only its transmitted light, filament and rays vary.
  c.save()
  c.translate(565, 159)
  halo(0, 0, 140, power)
  c.save()
  c.globalAlpha = power
  for (let i = 0; i < 11; i++) {
    const a = i * 0.422 - 3.67
    line([62 * Math.cos(a), 62 * Math.sin(a), (68 + power * 20) * Math.cos(a), (68 + power * 20) * Math.sin(a)], '#ce7624', 3)
  }
  c.restore()
  path('M-47 121 L-39 105 Q0 94 39 105 L47 121Z', '#bb7655')
  path('M-24 68 L23 68 28 105 -28 105Z', '#907d6a')
  path('M-21 64 C-23 34 -47 35 -47 -4 C-47 -65 45 -67 47 -5 C48 28 23 37 22 64 Z', '#e5e9e4', ink, 3.5)
  c.save()
  c.globalAlpha = power
  wash(0, -2, 46, 48, '#ffcb36', 1)
  halo(0, 1, 57, 1)
  c.restore()
  path('M-8 62 L-18 -1 Q-13 -12 -8 0 Q-3 10 2 0 Q7 -12 12 0 Q17 8 19 -3 L8 62', null, '#885031', 2.7)
  path('M-29 -9 Q-27 -24 -13 -29', null, '#ffffff', 6)
  for (let i = 0; i < 3; i++) line([-21, 72 + i * 10, 21, 68 + i * 10], ink, 3.2)
  c.restore()
}

function bench(b, id, [a, v], result) {
  const { c, ink, green, blue, terra, wash, line, path, dot, guide, text, handle, tree } = b
  wash(315, 135, 375, 155, '#aeced9', 0.24)
  wash(408, 255, 371, 64, '#d8af77', 0.24)
  if (id === 'balance') {
    const slope = Math.sign(result) * 0.13
    const x = 350 + 88 * a,
      y = 168 + (x - 350) * slope
    wash(350, 270, 218, 17, '#7b6452', 0.24)
    path('M297 264 L350 163 403 264Z', '#d7945e')
    guide([55, 168, 645, 168])
    line([55, 168 - 295 * slope, 645, 168 + 295 * slope], ink, 13)
    line([55, 166 - 295 * slope, 645, 166 + 295 * slope], '#bd8a59', 7)
    for (let i = -3; i <= 3; i++) dot(350 + i * 88, 168 + i * 88 * slope, 3, ink)
    dot(350, 168, 8, '#f2dca3', ink)
    for (const [xx, yy, m, color] of [
      [174, 168 - 176 * slope, 3, blue],
      [x, y, v, terra]
    ]) {
      const h = 24 + m * 8
      path('M' + (xx - 34) + ' ' + (yy - 6) + 'v-' + h + 'h68v' + h + 'Z', color)
      text(m + ' kg', xx, yy - 2 - h * 0.5, 19, '#fff')
    }
    handle(x, y - 44 - v * 8)
  } else if (id === 'dilution') {
    const y = 270 - a * 0.235
    wash(345, 278, 186, 17, '#807164', 0.33)
    path('M239 22 L257 40 257 251 Q257 273 282 273 H417 Q442 273 442 251 L442 23', '#f6fdff99', ink, 3.4)
    c.save()
    c.globalAlpha = 1 - 1 / (1 + result / 14)
    path('M261 ' + y + ' Q350 ' + (y + 10) + ' 438 ' + y + ' L438 252 Q438 268 417 268 H281 Q261 268 261 250 Z', '#4262af', null)
    c.restore()
    line([261, y, 438, y], blue)
    for (let i = 1; i <= 10; i++) {
      const yy = 270 - 23.5 * i
      line([258, yy, 258 + (i % 2 ? 11 : 24), yy], ink, 1.6)
      if (i % 2 === 0) text(i * 100 + ' mL', 193, yy + 7, 18)
    }
    path('M421 49 L421 235', null, '#fff9', 8)
    handle(435, y)
  } else if (id === 'area') {
    for (let i = 0; i < 12; i++)
      for (let j = 0; j < 6; j++) {
        const x = ox + i * cell,
          y = oy - j * cell
        c.strokeStyle = '#92745755'
        c.strokeRect(x, y - cell, cell, cell)
        if (i < a && j < v) {
          wash(x + 21, y - 21, 28, 28, green, 0.48)
          path('M' + (x + 20) + ' ' + (y - 11) + 'q-19 -14 -10 -19 q12 2 10 19 q2 -17 14 -15 q0 12 -14 15', '#689066', '#47684d', 1.5)
        }
      }
    c.strokeStyle = ink
    c.lineWidth = 2.5
    c.strokeRect(ox, oy - v * cell, a * cell, v * cell)
    handle(ox + a * cell, oy - v * cell)
    tree(642, 259, 119)
    tree(670, 273, 55)
  } else if (id === 'wave') {
    const period = (waveWidth * 340) / (a * 4)
    guide([waveLeft, 155, waveLeft + waveWidth, 155])
    const pts = []
    for (let i = 0; i <= waveWidth; i++) pts.push(waveLeft + i, 155 - v * Math.sin((2 * Math.PI * i) / period))
    line(pts, '#4988a542', 13)
    line(pts, blue, 3)
    guide([waveLeft, 282, waveLeft + period, 282])
    for (const x of [waveLeft, waveLeft + period]) line([x, 273, x, 291], terra, 2.6)
    handle(waveLeft + period / 4, 155 - v)
  }
}

function plotScene(b, lab, values, result, pinned) {
  const { c, wash, line, guide, blue, text, handle } = b
  const ys = lab.rows?.[values[1]] ?? lab.series ?? Array.from({ length: 21 }, (_, i) => 100 * (1 + values[1] / 100) ** i)
  const low = lab.lo ?? (lab.series ? Math.min(...ys) : 0)
  const high = lab.hi ?? Math.max(...ys, lab.id === 'growth' && pinned ? 100 * (1 + pinned.values[1] / 100) ** 20 : -Infinity)
  const x = (i) => chartLeft + (i / (ys.length - 1)) * chartWidth
  const y = (v) => 260 - ((v - low) / (high - low)) * 218
  wash(361, 151, 388, 166, '#a0c8cd', 0.28)
  for (let j = 0; j <= 4; j++) guide([chartLeft, 42 + j * 54.5, chartLeft + chartWidth, 42 + j * 54.5])
  line([chartLeft, 33, chartLeft, 260, chartLeft + chartWidth, 260])
  if (low < 0 && high > 0) line([chartLeft, y(0), chartLeft + chartWidth, y(0)], '#534b3d88', 1.6)
  if (pinned) {
    const before =
      lab.rows?.[pinned.values[1]] ?? lab.series ?? Array.from({ length: 21 }, (_, i) => 100 * (1 + pinned.values[1] / 100) ** i)
    c.setLineDash([6, 6])
    line(
      before.flatMap((v, i) => [x(i), y(v)]),
      '#b58043',
      2.8
    )
    c.setLineDash([])
    b.dot(x(pinned.values[0]), y(pinned.result), 7, '#b58043')
  }
  const pts = ys.flatMap((v, i) => [x(i), y(v)])
  line(pts, '#3b84943b', 13)
  line(pts, blue, 3.4)
  const index = values[0]
  guide([chartLeft, y(result), x(index), y(result), x(index), 260])
  handle(x(index), y(result))
  const fmt = (n) => String(+n.toPrecision(4))
  text(fmt(lab.domain?.[0] ?? 0), chartLeft, 289, 18)
  text(fmt(lab.domain?.at(-1) ?? 20), chartLeft + chartWidth, 289, 18)
  c.textAlign = 'right'
  c.fillText(fmt(high), 61, 48, 57)
  c.fillText(fmt(low), 61, 265, 57)
}

export function paintExperiment(canvas, lab, values, result, pinned) {
  const c = canvas.getContext('2d')
  if (!c) return
  c.save()
  c.setTransform(canvas.width / 700, 0, 0, canvas.height / 310, 0, 0)
  const brush = paperBrush(c)
  if (lab.id === 'solar') solarScene(brush, values, result)
  else if (lab.id === 'curve' || lab.id === 'growth') plotScene(brush, lab, values, result, pinned)
  else bench(brush, lab.id, values, result)
  c.restore()
}
