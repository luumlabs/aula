import { memo, useId, useRef, useState, type PointerEvent } from 'react'
import { distance, H, pretty, toPaper, W, type Plot, type Point, type Stroke } from './math'

const ticks = (radius: number) => Array.from({ length: radius * 2 - 1 }, (_, i) => i - radius + 1).filter(Boolean)
const step = (unit: number) => 50 / unit
const limit = (v: number) => Math.round(Math.max(-5000, Math.min(5000, v)) * 10) / 10
const coords = (p: Point) => limit(p.x) + ' ' + limit(p.y)

function path(s: Stroke) {
  if (!s.length) return ''
  return 'M' + s.map(coords).join('L') + (s.length === 1 ? 'l0.1 0' : '')
}

export const Ruling = memo(function Ruling({ unit }: { unit?: number }) {
  const grid = useId()
  return <>
    <defs>
      <pattern id={grid} width={unit ? 50 : 25} height={unit ? 50 : 25} patternUnits="userSpaceOnUse">
        {unit ? <path d="M0 50V0H50" stroke="currentColor" opacity=".17" fill="none" strokeWidth="2" /> :
          <circle cx="12.5" cy="12.5" r="1.55" fill="currentColor" opacity=".16" />}
      </pattern>
    </defs>
    <rect width={W} height={H} fill={`url(#${grid})`} />
    {unit && <g className="ib-axis" fontSize="19" fill="var(--text2)" style={{ fontVariantNumeric: 'tabular-nums' }}>
      <path d="M0 200H595m-10 -5 10 5-10 5 M300 400V5m-5 10 5-10 5 10" stroke="currentColor" strokeWidth="1.6" opacity=".65" fill="none"/>
      {ticks(6).map(i => <text key={i} x={300 + i * 50} y={222} textAnchor="middle">{i * step(unit)}</text>)}
      {ticks(4).map(i => <text key={i} x={290} y={207 - i * 50} textAnchor="end">{i * step(unit)}</text>)}
      <text x="575" y="185" fontStyle="italic">x</text><text x="314" y="23" fontStyle="italic">y</text>
    </g>}
  </>
})

function point(e: PointerEvent<SVGSVGElement>, native = e.nativeEvent) {
  const r = e.currentTarget.getBoundingClientRect()
  return {
    x: Math.max(0, Math.min(W, (native.clientX - r.left) * W / r.width)),
    y: Math.max(0, Math.min(H, (native.clientY - r.top) * H / r.height))
  }
}

interface PadProps {
  ink: Stroke[]
  ghost?: Stroke[]
  unit?: number
  label: string
  onStroke(s: Stroke): void
  onBegin(x: number, y: number): void
}

export function Pad({ ink, ghost, unit, label, onStroke, onBegin }: PadProps) {
  const active = useRef<{ id: number; stroke: Stroke } | null>(null)
  const live = useRef<SVGPathElement>(null)
  const hint = useRef<SVGGElement>(null)
  function down(e: PointerEvent<SVGSVGElement>) {
    if (e.button !== 0 || (!e.isPrimary && e.pointerType !== 'pen') || (active.current && e.pointerType !== 'pen')) return
    e.preventDefault()
    onBegin(e.clientX, e.clientY)
    e.currentTarget.focus({ preventScroll: true })
    e.currentTarget.setPointerCapture(e.pointerId)
    active.current = { id: e.pointerId, stroke: [point(e)] }
    hint.current?.setAttribute('visibility', 'hidden')
    live.current?.setAttribute('d', path(active.current.stroke))
  }
  function move(e: PointerEvent<SVGSVGElement>) {
    const a = active.current
    if (!a || a.id !== e.pointerId) return
    const all = e.nativeEvent.getCoalescedEvents?.() ?? []
    const r = e.currentTarget.getBoundingClientRect()
    for (const native of all.length ? all : [e.nativeEvent]) {
      if (native.clientX < r.left || native.clientX > r.right || native.clientY < r.top || native.clientY > r.bottom) {
        commit(e)
        return
      }
      const p = point(e, native)
      if (a.stroke.length < 1800 && distance(a.stroke[a.stroke.length - 1], p) >= 1.25) a.stroke.push(p)
    }
    live.current?.setAttribute('d', path(a.stroke))
  }
  function finish(e: PointerEvent<SVGSVGElement>) {
    if (!active.current || active.current.id !== e.pointerId) return
    if (e.type === 'pointerup') move(e)
    commit(e)
  }
  function commit(e: PointerEvent<SVGSVGElement>) {
    if (!active.current || active.current.id !== e.pointerId) return
    const stroke = active.current.stroke
    active.current = null
    live.current?.removeAttribute('d')
    hint.current?.removeAttribute('visibility')
    onStroke(e.type === 'pointerup' || stroke.length > 1 ? stroke : [])
  }
  return <svg role="img" aria-label={label} tabIndex={0} className="ib-paper ib-pad" data-no-swipe="" data-ink-pad="" viewBox="0 0 600 400"
    onPointerDown={down} onPointerMove={move} onPointerUp={finish} onLostPointerCapture={finish} onPointerCancel={finish} onContextMenu={e => e.preventDefault()}>
    <Ruling unit={unit} />
    <g fill="none" strokeLinecap="round" strokeLinejoin="round" stroke="currentColor" strokeWidth="3.5">
      {ghost && <g ref={hint} opacity=".46">{ghost.map((s, i) => <path key={i} d={path(s)} pathLength="1" className="ib-reveal" style={{ animationDelay: i * 75 + 'ms' }} />)}</g>}
      {ink.map((s, i) => <path key={i} d={path(s)} />)}
      <path ref={live} />
    </g>
  </svg>
}

// La aguada y el filo comparten la misma línea central. La variación de pincel solo
// afecta al halo, de modo que un punto señalado sigue perteneciendo a la curva.
export const Painting = memo(function Painting({ graph, unit, original, label, ghost, overlay }: {
  graph: Plot | null; unit: number; original?: Stroke[]; label: string; ghost: boolean; overlay?: boolean
}) {
  const [marker, mark] = useState<Point | null>(null)
  const clipId = useId()
  const paths = graph?.paths ?? []
  const d = paths.map(s => path(s.map(p => toPaper(p, unit)))).join('')
  const halo = paths.map(s => path(s.map(p => {
    const { x, y } = toPaper(p, unit)
    return { x: x + 1.7 * Math.sin(y / 13), y: y + 2 * Math.cos(x / 15) }
  }))).join('')
  const cursor = marker && toPaper(marker, unit)
  function inspect(e: PointerEvent<SVGSVGElement>) {
    const p = point(e)
    let best = 60, near: Point | null = null
    for (const line of paths) for (const q of line) {
      const dist = distance(toPaper(q, unit), p)
      if (dist < best) { best = dist; near = q }
    }
    mark(near)
  }
  return <svg className="ib-paper" role="img" aria-label={label} viewBox="0 0 600 400" onPointerDown={inspect} onPointerMove={e => { if (e.pointerType === 'mouse') inspect(e) }} onPointerLeave={e => { if (e.pointerType === 'mouse') mark(null) }}>
    {!overlay && <Ruling unit={unit} />}
    <defs><clipPath id={clipId}><rect width="600" height="400" className="ib-sweep" /></clipPath></defs>
    <g fill="none" strokeLinejoin="round" strokeLinecap="round" opacity={ghost ? 0.72 : 1}>
      {original?.map((s, i) => <path key={i} d={path(s)} stroke="currentColor" strokeWidth="5" opacity=".32" />)}
      <g clipPath={`url(#${clipId})`} stroke="var(--pigment-brick)">
        <path d={halo} strokeWidth="17" opacity=".09" />
        <path d={halo} strokeWidth="9" opacity=".23" />
        <path d={d} strokeWidth="4.3" />
      </g>
      {graph?.cuts.map((p, i) => {
        const { x, y } = toPaper(p, unit)
        return <g key={i}><circle cx={x} cy={y} r="12" fill="var(--pigment-sun)" opacity=".4" /><circle cx={x} cy={y} r="6.5" fill="var(--pigment-sun)" stroke="var(--text)" strokeWidth="2.2" /></g>
      })}
    </g>
    {cursor && marker && <g pointerEvents="none">
      <circle cx={cursor.x} cy={cursor.y} r="7" fill="var(--text)" stroke="var(--surface)" strokeWidth="3" />
      <g transform={`translate(${Math.max(8, Math.min(402, cursor.x - 95))} ${cursor.y < 62 ? cursor.y + 14 : cursor.y - 53})`}>
        <rect width="190" height="38" rx="13" fill="var(--text)" />
        <text textAnchor="middle" x="95" y="26" fontSize="21" fill="var(--surface)">{pretty(marker.x)} , {pretty(marker.y)}</text>
      </g>
    </g>}
  </svg>
})

// Raster privado independiente de la pantalla. La IA no recibe la lección ni la lectura local.
export function pngOf(ink: Stroke[], unit?: number): string {
  const canvas = document.createElement('canvas')
  canvas.width = 1200; canvas.height = 800
  const g = canvas.getContext('2d')!
  g.scale(2, 2)
  g.fillStyle = 'white'
  g.fillRect(0, 0, W, H)
  if (unit) {
    g.font = '16px sans-serif'; g.fillStyle = 'gray'
    for (let i = -6; i <= 6; i++) {
      g.strokeStyle = i ? 'lightgray' : 'gray'
      g.stroke(new Path2D(`M${300 + 50*i} 0v400 M0 ${200 - 50*i}h600`))
      if (i) {
        g.fillText(String(i * step(unit)), 294 + 50*i, 218)
        g.fillText(String(i * step(unit)), 307, 196 - 50*i)
      }
    }
  }
  g.lineCap = 'round'; g.lineJoin = 'round'; g.lineWidth = 5; g.strokeStyle = 'black'
  for (const s of ink) g.stroke(new Path2D(path(s)))
  return canvas.toDataURL('image/png').split(',')[1]
}
