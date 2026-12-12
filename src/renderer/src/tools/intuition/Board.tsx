import { useEffect, useId, useRef, useState, type PointerEvent, type KeyboardEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { ArrowRight, Play, Pause, Undo2, RotateCcw } from 'lucide-react'
import { blank, bound, compare, interpolate, N, stroke, type Ink, type Trial } from '@engine/learn/intuition'
import { useTheme } from '@renderer/design'
import { formatNumber } from '@renderer/blocks/plot/ticks'
import { useInView } from '@renderer/blocks/visual/shared/ui'
import { Tex } from '../shared/Tex'
import { WorldScene } from './WorldScene'
import './intuition.css'

type Mode = 'draw' | 'review' | 'reverse' | 'answer'

export function Board({ trial: s, degrees, onInteract, draft }: { trial: Trial; degrees?: boolean; draft?: (text: string) => void; onInteract?: () => void }) {
  const { t, i18n } = useTranslation('tools', { keyPrefix: 'intuition' })
  const { reducedMotion } = useTheme()
  const ref = useRef<HTMLDivElement>(null), visible = useInView(ref)
  const [mode, setMode] = useState<Mode>('draw')
  const [ink, setInk] = useState<Ink>(() => blank(s))
  const [past, setPast] = useState<Ink[]>([])
  const [at, setAt] = useState(N / 2)
  const [playing, setPlaying] = useState(false)
  // Si la ayuda desaparece al perder el foco, el botón se mueve entre pulsar y soltar.
  const [keyboard, setKeyboard] = useState(false)
  const drag = useRef<{ id: number; prev?: number } | null>(null)
  const help = useId()
  const guess = interpolate(ink), dirty = ink.some((v, i) => v != null && i > 0 && i < N)
  const { peak, target, linear, close } = compare(s, guess)
  const draw = mode === 'draw', review = mode === 'review', solved = mode === 'answer'
  const world = s.world, span = s.top - s.floor
  const xName = world ? t(world + '.x') : 'x', yName = world ? t(world + '.y') : 'y'
  const xText = xName.toLowerCase(), yText = yName.toLowerCase()
  const fmt = (v: number, range: number) => formatNumber(v, i18n.language, bound(4 - Math.floor(Math.log10(range)), 2, 12))
  const unit = (u: string) => i18n.language.startsWith('es') && u === '%' ? ' %' : u
  const X = (i: number) => fmt(s.x[i], s.x[N] - s.x[0]) + unit(s.unit), Y = (v: number) => fmt(v, span) + unit(s.output)
  const px = (i: number) => 600 * i / N, py = (v: number) => 210 * (s.top - v) / span
  const path = (ys: number[]) => ys.map((v, i) => px(i) + ',' + py(v)).join(' ')
  const preview = draw && !dirty && !keyboard ? 0 : at
  const cel = reducedMotion ? 0 : preview % 4

  useEffect(() => {
    if (!playing) return
    if (!visible || document.hidden || reducedMotion) { setPlaying(false); return }
    const pause = () => { if (document.hidden) setPlaying(false) }
    document.addEventListener('visibilitychange', pause)
    const timer = window.setInterval(() => setAt(i => Math.min(N, i + 2)), 125)
    return () => { window.clearInterval(timer); document.removeEventListener('visibilitychange', pause) }
  }, [playing, visible, reducedMotion])
  useEffect(() => { if (at >= N) setPlaying(false) }, [at])
  const jump = (i: number) => { setPlaying(false); setAt(i) }
  const switchTo = (next: Mode) => {
    setMode(next)
    jump(next === 'review' ? peak : next === 'reverse' && target >= N / 2 ? N / 4 : N / 2)
    drag.current = null
    if (next === 'draw') { setKeyboard(false); setInk(blank(s)); setPast([]) }
    onInteract?.()
  }
  const remember = () => setPast(a => [...a.slice(-31), ink])
  const point = (e: PointerEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    if (!r.width || !r.height || drag.current?.id !== e.pointerId) return
    const i = bound(Math.round((e.clientX - r.left) * N / r.width), draw ? 1 : 0, draw ? N - 1 : N)
    jump(i)
    if (draw) {
      const y = s.top - span * (e.clientY - r.top) / r.height
      const prev = drag.current.prev
      setInk(a => stroke(s, a, i, y, prev))
      drag.current.prev = i
    }
  }
  const down = (e: PointerEvent<SVGSVGElement>) => {
    if (!e.isPrimary || e.button !== 0 || drag.current) return
    e.currentTarget.setPointerCapture(e.pointerId)
    drag.current = { id: e.pointerId }
    if (draw) remember()
    point(e)
  }
  const keys = (e: KeyboardEvent<SVGSVGElement>) => {
    if (!draw || !['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Enter', ' '].includes(e.key)) return
    e.preventDefault()
    e.stopPropagation()
    setKeyboard(true)
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { jump(bound(at + (e.key === 'ArrowLeft' ? -1 : 1), 1, N - 1)); return }
    if (!e.repeat) remember()
    const d = e.key === 'ArrowUp' ? 1 : e.key === 'ArrowDown' ? -1 : 0
    setInk(stroke(s, ink, at, guess[at] + span * d / (e.shiftKey ? 10 : 100)))
  }
  const animate = () => {
    if (!playing) setAt(0)
    setPlaying(!playing)
  }
  const cursor = <input type="range" aria-label={review ? t('axis') : xName} min={0} max={N} step={1} value={at}
    aria-valuetext={X(at)} onChange={e => jump(e.target.valueAsNumber)} disabled={solved} />
  const question = () => draft?.(t('prompt', {
    topic: world ? t(world + '.question') : t('curve'),
    expr: s.expr, x: xText, at: X(peak), guess: Y(guess[peak]), actual: Y(s.y[peak])
  }))
  const rule = <div className="intuition-formula"><Tex tex={s.tex}/> {degrees && t('degrees')}</div>
  return <div className="intuition" ref={ref} data-mode={mode}>
    <h3>{draw || review ? (world ? t(world + '.question') : t('curve')) : t('next')}</h3>
    {(draw || review) && (world ? <p>{t(world + '.context')}</p> : rule)}
    {draw || review ? <>
      <div className="intuition-pair">
        {[false, true].slice(0, review ? 2 : 1).map(real => {
          const value = real ? s.y[preview] : guess[preview]
          return <div key={String(real)} className={real ? 'is-model' : 'is-guess'}>
            {world && <WorldScene world={world} x={s.x[preview]} y={value} cel={cel} />}
            <div className="intuition-badge">{real ? t('truth') : t('mine')} <b>{Y(value)}</b></div>
          </div>
        })}
      </div>
      <div className="intuition-readout"><span>{yName} ↑</span><b>{xName} = {X(preview)}</b></div>
      <div className="intuition-graph" data-ask-canvas>
        <span className="iy-max">{Y(s.top)}</span><span className="iy-min">{Y(s.floor)}</span>
        <span className="ix-min">{X(0)}</span><span className="ix-max">{X(N)}</span>
        <span className="ix-title">{xName} →</span>
        <svg viewBox="0 0 600 210" preserveAspectRatio="none" tabIndex={draw ? 0 : undefined}
          role={draw ? 'slider' : 'img'} aria-label={draw ? t('sketch') : t('axis')} aria-describedby={draw ? help : undefined}
          aria-valuemin={draw ? s.floor : undefined} aria-valuemax={draw ? s.top : undefined}
          aria-valuenow={draw ? guess[at] : undefined} aria-valuetext={draw ? X(at) + ', ' + Y(guess[at]) : undefined}
          onFocus={e => { if (draw && e.currentTarget.matches(':focus-visible')) setKeyboard(true) }}
          onKeyDown={keys} onPointerDown={down} onPointerMove={point} onLostPointerCapture={() => { drag.current = null }}>
          <path d="M0 0H600V210H0ZM150 0V210M300 0V210M450 0V210M0 52.5H600M0 105H600M0 157.5H600" stroke="var(--line)"/>
          {s.floor < 0 && s.top > 0 && <path d={'M0 ' + py(0) + 'H600'} stroke="currentColor" strokeOpacity=".4"/>}
          {s.x[0] < 0 && s.x[N] > 0 && <path d={'M' + (-600*s.x[0]/(s.x[N]-s.x[0])) + ' 0V210'} stroke="currentColor" strokeOpacity=".4"/>}
          {review && <>
            <polygon points={path(guess) + ' ' + path(s.y).split(' ').reverse().join(' ')} className="aula-pigment" fill="var(--wc-sun)" fillOpacity=".46" fillRule="evenodd"/>
            <polyline points={path(s.y)} stroke="var(--im)" strokeWidth="3" strokeLinejoin="round"/>
          </>}
          {dirty && <polyline points={path(guess)} stroke="var(--ig)" strokeWidth="2.8" strokeDasharray={review ? '6 4' : undefined} strokeLinejoin="round"/>}
          <path d={'M' + px(at) + ' 0V210'} stroke="currentColor" strokeOpacity=".45" strokeDasharray="3 4" className={dirty ? '' : 'intuition-focus'}/>
        </svg>
        {[0,N].map(i => <i key={i} style={{left:i/N*100+'%', top:py(s.y[i])/2.1+'%'}}/>)}
        <i className={dirty ? '' : 'intuition-focus'} style={{left:at/N*100+'%',top:py(guess[at])/2.1+'%'}} />
        {review && <i className="is-model" style={{left:at/N*100+'%',top:py(s.y[at])/2.1+'%'}}/>}
      </div>
      {draw ? <>
        <p>{t('guide')} <span id={help} className={keyboard ? undefined : 'intuition-keys'}>{t('keys')}</span></p>
        <div className="intuition-row">
          <button type="button" disabled={!past.length} onClick={() => { setInk(past[past.length-1]); setPast(past.slice(0,-1)) }}><Undo2 size={15}/>{t('undo')}</button>
          <button type="button" className="primary" disabled={!dirty} onClick={() => switchTo('review')}>{t('check')} <ArrowRight size={16}/></button>
        </div>
      </> : <>
        <div className="intuition-row">
          {!reducedMotion && <button type="button" aria-label={t(playing ? 'pause' : 'replay')} onClick={animate}>{playing ? <Pause size={18}/> : <Play size={18}/>}</button>}
          {cursor}
          {!close && <button type="button" onClick={() => jump(peak)}>{t('peak')}</button>}
        </div>
        <div role="status">{linear && t('linear') + ' '}{close ? t('near') : t('gap', { x: xText, at: X(peak), guess: Y(guess[peak]), actual: Y(s.y[peak]) })}</div>
        {world && <><p>{t(world + '.why')}</p>{rule}</>}
        <div className="intuition-row"><button type="button" onClick={() => switchTo('draw')}><RotateCcw size={15}/>{t('reset')}</button>
          {draft && <button type="button" onClick={question}>{t('ask')}</button>}
          {s.invertible && <button type="button" className="primary" onClick={() => switchTo('reverse')}>{t('next')}<ArrowRight size={15}/></button>}
        </div>
      </>}
    </> : <>
      <p>{t('choose', { x: xText, y: yText, target: Y(s.y[target]) })}</p>
      {world && <div className="intuition-pair"><div><WorldScene world={world} x={s.x[at]} y={s.y[solved ? at : target]} cel={cel}/></div></div>}
      <div className="intuition-readout"><span>{xName}</span><b>{X(at)}</b></div>
      <div className="intuition-row">{X(0)}{cursor}{X(N)}</div>
      {solved && <div role="status">{Math.abs(at-target) <= 2 && Math.abs(s.y[at] - s.y[target]) < span * .05 ? t('right') + '. ' : t('off',{x:xText,value:X(target)}) + ' '}
        {t('gives',{x:xText,y:yText,at:X(at),result:Y(s.y[at])})}</div>}
      <div className="intuition-row">
        <button type="button" onClick={() => switchTo('review')}>{t('again')}</button>
        <button type="button" className="primary" onClick={() => solved ? switchTo('draw') : setMode('answer')}>{t(solved ? 'reset' : 'reveal')}</button>
      </div>
    </>}
  </div>
}
