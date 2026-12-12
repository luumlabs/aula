// Película vectorial. Los cuatro dibujos de cada objeto se calculan una sola vez al entrar
// en escena. La tinta, la luz y el gesto dependen del mismo fotograma, también al retroceder.
import { memo, useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { SplitMix64 } from '@engine/learn/seededRandom'
import { objectShape, DEFAULT_SHAPE_CONTEXT } from '@engine/drawing'
import { distinctShotTitles, filmFrame, FILM_FPS, type Film } from '@engine/drawing/film'
import { Icon, IconButton, useTheme } from '@renderer/design'
import { seedOf } from '@renderer/design/paint/random'
import { RichText } from '@renderer/lib/RichText'
import { FigureExportAction } from '@renderer/lib/figureExport/FigureExportAction'
import { captureFigure, type FigureMeasure } from '@renderer/lib/figureExport/snapshot'
import { storyboard } from './lib/storyboard'
import { handPath } from './lib/hand'
import { vizColor } from './shared/colors'
import { useInView } from './shared/ui'
import './film.css'

type Frame = ReturnType<typeof filmFrame>

const Actor = memo(function Actor({ asset, pose }: { asset: string; pose?: Frame }) {
  const model = useMemo(() => {
    const shape = objectShape({ kind: 'object', object: asset, x: 0, y: 0, w: 100 }, DEFAULT_SHAPE_CONTEXT)
    const paths = shape.paths.map((p, i) => ({
      p,
      drawings: Array.from({ length: 4 }, (_, j) => p.pts && !p.crisp
        ? handPath(p.pts, !!p.closed, seedOf(asset + ':' + i + ':' + j), 1.25) || p.d : p.d)
    }))
    return { paths, labels: shape.labels }
  }, [asset])
  const { cel = 0, draw = 1, fill = 1, turn = 0 } = pose ?? {}
  return (
    <g transform={asset === 'turbine' ? undefined : 'rotate(' + turn + ')'} strokeLinecap="round" strokeLinejoin="round">
      {model.paths.map(({ p, drawings }, i) => {
        const d = drawings[cel]
        const color = p.fill && (p.fill.color === 'amber' ? 'var(--wc-sun)' : vizColor(p.fill.color))
        const angle = asset === 'turbine' && i >= 1 && i <= 3 ? 'rotate(' + turn + ' 0 -7)' : undefined
        return (
          <g key={i} transform={angle}>
            {color && <g opacity={fill}>
              <path d={d} fill="var(--film-paper)" />
              <path className="aula-pigment" d={drawings[(cel + 1) % 4]} fill={color} fillOpacity={Math.min(1, (p.fill?.opacity ?? 0.4) * 1.9)} transform="translate(.8 1.1)" />
            </g>}
            {!p.fillOnly && p.width > 0 && <path d={d} fill="none" stroke={vizColor(p.stroke, 'var(--text)')} strokeOpacity={p.alpha} strokeWidth={p.width * 1.24}
              pathLength={1} strokeDasharray={draw < 1 ? draw + ' 1' : p.dashed ? '.07 .05' : undefined} />}
          </g>
        )
      })}
      {model.labels.map((label, i) => <text key={i} fill="var(--text)" x={label.x} y={label.y} fontSize={label.size} textAnchor="middle" opacity={fill}>{label.text}</text>)}
    </g>
  )
})

function Scene({ film, pose }: { film: Film; pose: Frame }) {
  const { shot, index, draw, glow, flow, dy, scale, cel } = pose
  const previous = film.shots[index - 1]
  const center = previous ? 305 : 220
  return (
    <g>
      <g className="aula-pigment">
        <path d="M14 108Q6 71 42 66Q84 11 172 44T326 30Q409 19 427 81Q435 125 394 136L61 142Z" fill="var(--wc-slate)" opacity=".24" />
        <path d="M16 145Q36 126 108 132T244 124Q358 106 427 141L416 153L80 161L31 156Z" fill="var(--wc-brick-soft)" opacity=".24" />
        <path d="M43 153Q135 140 264 145T392 158Q327 170 243 164T43 153" fill="var(--wc-slate)" opacity=".3" />
        <ellipse cx={center} cy="90" rx={76 + glow * 16} ry={68 + glow * 9} fill="var(--wc-sun)" opacity={0.16 + glow * 0.53} />
      </g>
      {previous && <>
        <g data-ask-part={String(index - 1)} data-ask-label={previous.title} transform="translate(92 99) scale(.88)" opacity=".85"><Actor asset={previous.asset} /></g>
        <path d="M147 98Q177 73 208 91L197 80M208 91L194 94" fill="none" stroke="var(--pigment-brick)" strokeWidth="2.4" strokeLinecap="round" pathLength={1} strokeDasharray={draw + ' 1'} />
      </>}
      <g data-ask-part={String(index)} data-ask-label={shot.title} transform={'translate(' + center + ' ' + (90 + dy + 50 * (1 - scale)) + ') scale(' + (1.32 * scale) + ')'}>
        <Actor asset={shot.asset} pose={pose} />
      </g>
      {glow > 0 && <g stroke="var(--pigment-sun)" strokeWidth="3.6" strokeLinecap="round" opacity={glow}>
        {[-71, -46, 44, 70, 106, 253].map((a) => <path key={a} transform={'rotate(' + a + ' ' + center + ' 77)'} d={'M' + center + ' 22v-' + (7 + cel * 2)} />)}
      </g>}
      {flow !== undefined && [0, 1, 2].map((i) => {
        const k = (flow + i / 3) % 1
        return <circle key={i} cx={center - 112 + 62 * k} cy={64 - i * 13 + 34 * k} r={3 + k} fill="var(--wc-sun)" stroke="var(--pigment-brick)" opacity={draw} />
      })}
    </g>
  )
}

function sheet(film: Film, measure: FigureMeasure) {
  const { height, rows } = storyboard(film, measure)
  return <svg viewBox={'0 0 916 ' + height} width={916} height={height}>
    {rows.map(({ y, h, title, caption }, i) => (
      <g key={i} transform={'translate(0 ' + y + ')'}>
        {i > 0 && <path d="M22 0H894" stroke="var(--text)" opacity={0.18} />}
        <g transform={'translate(8 ' + ((h - 186) / 2) + ')'}>
          <Scene film={film} pose={filmFrame(film, film.shots[i].start, true)} />
        </g>
        <circle cx="472" cy="35" r="15" fill="var(--pigment-brick)" />
        <text x="472" y="41" textAnchor="middle" fontWeight={600} fontSize={16} fill="var(--paper)">{i + 1}</text>
        {title.map((line, j) => <text key={'t' + j} x={502} y={42 + j * 26} fontWeight={600} fontSize={20} fill="var(--text)">{line}</text>)}
        {caption.map((line, j) => <text key={'c' + j} x={502} y={50 + title.length * 26 + j * 22} fontSize={16} fill="var(--text2)">{line}</text>)}
      </g>
    ))}
  </svg>
}

// El orden se compara exclusivamente con la película. Dos escenas con el mismo
// título podrían confundirse y se dejan fuera de este modo.
function Recall({ film, back }: { film: Film; back: (i?: number | 'replay') => void }) {
  const { t } = useTranslation('visual')
  const [round, setRound] = useState(0)
  const [picked, setPicked] = useState<number[]>([])
  const [checked, setChecked] = useState(false)
  const order = useMemo(() => {
    const all = film.shots.map((_, i) => i)
    const shuffled = new SplitMix64(seedOf(film.shots.map(s => s.title).join('|')) + round).shuffled(all)
    if (shuffled.every((i, j) => i === j)) shuffled.push(shuffled.shift()!)
    return shuffled
  }, [film, round])
  const miss = picked.findIndex((i, j) => i !== j)
  const complete = picked.length === order.length
  const restart = () => { setPicked([]); setChecked(false); setRound(r => r + 1) }
  return <div className="film-recall">
    <h3>{t('recall.title')}</h3>
    <p>{t('recall.hint')}</p>
    <ol aria-live="polite" className="film-recall-track">
      {order.map((_, i) => {
        const shot = film.shots[picked[i]]
        return <li key={i} data-miss={checked && i === miss}>
          <b>{i + 1}</b>
          {shot && <span><RichText text={shot.title} inline/></span>}
        </li>
      })}
    </ol>
    {!checked && <div className="film-recall-pool">
      {order.map(i => {
        const s = film.shots[i]
        return <button type="button" key={i} disabled={picked.includes(i)} onClick={() => setPicked(a => [...a, i])}>
          <svg viewBox="-60 -60 120 120" width="66" height="66" aria-hidden><Actor asset={s.asset}/></svg>
          <span><RichText text={s.title} inline/></span>
        </button>
      })}
    </div>}
    {checked && <div role="status" className="film-recall-feedback">{miss < 0 ? t('recall.solved') : <>
      <strong>{t('recall.first', { n: miss + 1 })}</strong>
      <div><RichText text={film.shots[miss].caption} inline/></div>
    </>}</div>}
    <div className="film-recall-actions">
      {!checked ? <>
        <button type="button" disabled={!picked.length} onClick={() => setPicked(a => a.slice(0,-1))}>{t('recall.undo')}</button>
        <button type="button" disabled={!complete} onClick={() => setChecked(true)}>{t('recall.check')}</button>
      </> : <>
        <button type="button" onClick={restart}>{t('recall.retry')}</button>
        <button type="button" onClick={() => back(miss < 0 ? 'replay' : miss)}>{miss < 0 ? t('film.replay') : t('recall.review',{ n: miss + 1 })}</button>
      </>}
    </div>
    <button type="button" className="film-memory" onClick={() => back()}>{t('recall.close')}</button>
  </div>
}

const stamp = (f: number) => {
  const s = Math.floor(f / FILM_FPS)
  return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0')
}

export function FilmPlayer({ film, title, marking, onInteract }: { film: Film; marking: boolean; title: string; onInteract: () => void }) {
  const { t } = useTranslation('visual')
  const { reducedMotion } = useTheme()
  const root = useRef<HTMLDivElement>(null)
  const visible = useInView(root)
  const [recall, setRecall] = useState(false)
  const canRecall = distinctShotTitles(film.shots.map(s => s.title))
  const [at, setAt] = useState(0)
  const [playing, setPlaying] = useState(false)
  const end = film.frames - 1
  const pose = filmFrame(film, at, reducedMotion)
  const { index, shot } = pose
  const finished = at >= end
  const toggle = () => {
    if (finished) setAt(0)
    setPlaying(!playing)
    onInteract()
  }
  const seek = (frame: number) => {
    setPlaying(false)
    setAt(Math.max(0, Math.min(frame, end)))
    onInteract()
  }
  // Al saltar de capítulo se ve el fotograma con toda la tinta, aun en pausa.
  const jump = (i: number) => {
    const target = film.shots[i]
    if (target) seek(target.start + 14)
  }
  useEffect(() => {
    if (!playing) return
    if (marking || !visible || finished || document.hidden) { setPlaying(false); return }
    const pause = () => { if (document.hidden) setPlaying(false) }
    document.addEventListener('visibilitychange', pause)
    const timer = window.setInterval(() => setAt((f) => Math.min(end, f + 1)), 1000 / FILM_FPS)
    return () => {
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', pause)
    }
  }, [playing, visible, finished, end, marking])
  const elapsed = stamp(finished ? film.frames : at)
  const current = t('diagram.stepOf', { k: index + 1, n: film.shots.length })
  return (
    <div ref={root} role="group" aria-label={title} className="aula-film" data-scene={index} data-playing={playing}>
      {recall && canRecall ? <Recall film={film} key={film.shots.map(s => s.title).join('|')} back={i => {
        setRecall(false)
        if (i === 'replay') {
          setAt(0)
          setPlaying(true)
          onInteract()
        } else if (i !== undefined) jump(i)
      }}/> : <>
      <div className="relative mx-auto w-full max-w-[558px]" data-ask-canvas onPointerDownCapture={() => setPlaying(false)}>
        <svg viewBox="0 0 440 186" className="aula-film-stage" role="img" aria-label={shot.title}>
          <Scene film={film} pose={pose} />
        </svg>
      </div>
      <div className="aula-film-strip" inert={marking}>
        {film.shots.map((s, i) => (
          <button key={i} type="button" aria-label={i + 1 + '. ' + s.title} aria-current={index === i ? 'step' : undefined}
            title={s.title} onClick={() => jump(i)}>
            <svg viewBox="-60 -60 120 120" width="32" height="32" aria-hidden><Actor asset={s.asset} /></svg>
          </button>
        ))}
      </div>
      <div className="aula-film-controls" inert={marking}>
        <IconButton size="sm" label={t('diagram.prev')} disabled={!index} onClick={() => jump(index - 1)}><Icon name="chevron-left" size={16} /></IconButton>
        <IconButton label={t(playing ? 'pause' : finished ? 'film.replay' : 'play')} onClick={toggle}><Icon name={playing ? 'pause' : finished ? 'undo' : 'play'} size={16} /></IconButton>
        <IconButton size="sm" label={t('diagram.next')} disabled={index === film.shots.length - 1} onClick={() => jump(index + 1)}><Icon name="chevron-right" size={16} /></IconButton>
        <input type="range" min={0} max={end} value={at} aria-label={t('film.seek')} aria-valuetext={current + ', ' + elapsed} onChange={(e) => seek(e.target.valueAsNumber)} />
        <span className="t-footnote tabular text-text2" dir="ltr">{elapsed} / {stamp(film.frames)}</span>
      </div>
      <div className="aula-film-caption" aria-live="polite" aria-atomic>
        <div className="flex justify-between items-baseline gap-3">
          <strong className="font-serif text-[19px] font-medium"><RichText text={shot.title} inline /></strong>
          <div className="flex items-center gap-2">
            <span className="t-footnote tabular text-text2">{current}</span>
            <div onPointerDownCapture={() => setPlaying(false)} onKeyDownCapture={() => setPlaying(false)}>
              <FigureExportAction kind="film-frame"
                captureSvg={(signal, receive) => captureFigure(() => (
                  <svg viewBox="0 0 880 372" width={880} height={372}>
                    <g transform="scale(2)"><Scene film={film} pose={pose} /></g>
                  </svg>
                ), root.current!, signal, receive)}
                captureSheet={signal => captureFigure(measure => sheet(film, measure), root.current!, signal)}
              />
            </div>
          </div>
        </div>
        <div className="mt-1"><RichText text={shot.caption} inline /></div>
      </div>
      {canRecall && <button disabled={marking} type="button" className="film-memory" onClick={() => {
        setPlaying(false)
        setRecall(true)
        onInteract()
      }}>{t('recall.open')}</button>}
      </>}
    </div>
  )
}
