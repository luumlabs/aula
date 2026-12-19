import { useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Check, ChevronDown, Eraser, Eye, Keyboard, Lightbulb, ListOrdered, Minus, PenLine, Plus, Redo2, Undo2, WandSparkles, Waypoints, X } from 'lucide-react'
import type { InkModel, InkTask } from '@shared/ai/ink'
import { AulaMark, Button, InkArrow, InkSpot } from '@renderer/design'
import { api } from '@renderer/lib/api'
import { isConsentDeclined } from '@renderer/lib/aiConsent'
import { navigate } from '@renderer/app/router'
import { MathTex } from '../../blocks/shared'
import type { ToolProps } from '../registry'
import { example } from './handwriting'
import { agrees } from './fit'
import { interpret, spaceFor } from './intent'
import { plot, pretty, toPaper, type Stroke } from './math'
import { Pad, Painting, pngOf } from './Paper'
import { openNotebook, saveNotebook, type Page, type Notebook, type Mode } from './session'
import { solve } from './solve'
import { Workings } from './Workings'
import './ink.css'

type Purpose = 'chat' | 'material' | 'numeric' | 'equation' | 'expression' | 'lesson' | 'short'
export interface BoardProps extends ToolProps {
  purpose?: Purpose
  scope?: string
  onUse?: (text: string) => void
}

const curveDemo = Array.from({ length: 85 }, (_, i) => {
  const x = i / 12 - 3.5
  return toPaper({ x, y: x * x / 3 - 1.65 + 0.04 * Math.sin(x * 8) }, 50)
})
const small = (ink: Stroke[]) => ink.map(s => s.map(p => ({ x: 16 + p.x * 0.5, y: 100 + p.y * 0.5 })))
const samples = { half: example('fraction').slice(3, 6), square: small(example('square')), side: small(example('side')), fraction: small(example('fraction')), parabola: [curveDemo] }
const labels = { half: '½', square: 'y = x² − 1', side: 'y² = x + y + 1', fraction: 'y = ½ x', parabola: '∪' }

type Vision = { status: 'start' | 'checking' | 'reading' | 'noVision' | 'unclear' | 'failed' | 'mismatch' }
  | { status: 'ready'; model: InkModel; task?: InkTask } | { status: 'suggestion'; text: string; tex: string }

export default function Board({ scope = 'free', purpose, onUse }: BoardProps) {
  const { t, i18n } = useTranslation('common', { keyPrefix: 'ink' })
  const [book, setBook] = useState(() => openNotebook(scope))
  const [vision, setVision] = useState<Vision>({ status: 'start' })
  const [showSteps, setShowSteps] = useState(false)
  const [editing, setEditing] = useState(false)
  const [limit, setLimit] = useState(false)
  const [drawing, setDrawing] = useState(false)
  const [inspect, setInspect] = useState(false)
  const serial = useRef(0)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const input = useRef<HTMLInputElement>(null)
  const output = useRef<HTMLDivElement>(null)
  const hitGraph = useRef(false)
  const { page, past, future } = book
  const { ink } = page
  const numeric = purpose === 'numeric', short = purpose === 'short'
  const canFree = !purpose || ['lesson', 'short', 'chat', 'material'].includes(purpose)
  const force = short ? 'free' : numeric ? 'write' : undefined
  const empty = !ink.length && !page.text?.trim()
  const demo = empty && !editing && !page.mode && !force && (!purpose || purpose === 'lesson')
  const shown = demo ? samples.side : ink
  const reading = useMemo(() => interpret(demo ? { ink: samples.side } : page, force), [demo, page, force])
  const { mode, text, fit } = reading
  const sketch = mode === 'sketch', free = mode === 'free'
  const unit = sketch ? 50 : book.unit
  const graph = useMemo(() => free ? null : plot(text, unit), [text, unit, free])
  const lines = useMemo(() => !sketch && graph && !empty ? solve(text) : null, [sketch, graph, empty, text])
  const working = showSteps && !!lines
  const busy = vision.status === 'reading' || vision.status === 'checking'
  const accepted = useMemo(() => !!graph && !empty && (!sketch || !ink.length || agrees(ink, graph.paths, unit)), [empty, graph, ink, sketch, unit])
  const answer = free ? (canFree ? text.trim() || page.work?.reading || '' : '') : !accepted || !graph ? '' : numeric ? (graph.value !== undefined ? text : '') :
    purpose === 'expression' ? graph.expression ?? '' : purpose === 'equation' && !text.includes('=') ? (graph.value === undefined ? 'y=' + text : '') : text
  const ready = !!answer && !drawing
  const location = useMemo(() => spaceFor(shown), [shown])
  const choices = numeric ? ['half'] as const : sketch ? ['parabola'] as const : page.mode === 'write' || purpose === 'expression' ? ['square','fraction'] as const : ['side', 'square', 'fraction', 'parabola'] as const
  const action = purpose === 'chat' ? 'insert' : purpose === 'material' ? 'add' : purpose ? 'answer' : 'ask'
  const note = limit ? t('full') : free && !canFree ? t('format') : free || drawing ? null : !empty && !graph ? t(sketch && page.text === undefined ? 'retry' : 'correct')
    : !empty && !accepted ? t('mismatch') : accepted && !answer ? t(numeric ? 'numberOnly' : 'format')
    : graph && graph.value === undefined && !graph.visible ? t('outside') : graph?.note ? t('ambiguous') : null
  const reveal = () => requestAnimationFrame(() => output.current?.scrollIntoView({ block: 'nearest' }))
  useEffect(() => () => { serial.current++; clearTimeout(timer.current) }, [])

  function save(next: Notebook, pen = false) {
    serial.current++
    clearTimeout(timer.current)
    setVision({ status: 'start' }); setLimit(false); setShowSteps(false); setInspect(false)
    setDrawing(pen)
    if (pen) timer.current = setTimeout(() => setDrawing(false), 480)
    saveNotebook(scope, next)
    setBook(next)
  }
  function edit(next: Page, remember = true, pen = false) {
    save({ ...book, page: next, past: remember ? [...past.slice(-31), page] : past, future: [] }, pen)
  }
  function onBegin(x: number, y: number) {
    const box = output.current?.getBoundingClientRect()
    hitGraph.current = !!box && !demo && !!showGraph && x >= box.left && x <= box.right && y >= box.top && y <= box.bottom
    serial.current++
    clearTimeout(timer.current)
    setVision({ status: 'start' })
    setDrawing(true)
    setEditing(false)
  }
  function stroke(s: Stroke) {
    if (!s.length) { setDrawing(false); return }
    if (s.length === 1 && hitGraph.current) { setInspect(true); setDrawing(false); return }
    if (ink.length >= 96 || ink.reduce((n, line) => n + line.length, s.length) > 20000) {
      setLimit(true); setDrawing(false); return
    }
    edit({ ink: [...ink, s], mode: page.mode, ...(page.via === 'keyboard' && page.text ? { text: page.text, via: 'keyboard' } : {}) }, true, true)
  }
  function use() {
    if (!ready) return
    const value = sketch && (!purpose || purpose === 'material' || purpose === 'chat') ? t('estimate', { formula: answer }) : answer
    if (onUse) onUse(value)
    else navigate({ name: 'chat', prompt: t('prompt', { formula: value }) })
  }
  async function read(model?: InkModel, task?: InkTask) {
    const id = ++serial.current
    setVision({ status: model ? 'reading' : 'checking' })
    try {
      if (!model) {
        const target = await api.invoke('ai.inkModel', { textOnly: !ink.length })
        if (id === serial.current) setVision(target && (target.vision || !ink.length) ? { status: 'ready', model: target, task } : { status: 'noVision' })
        return
      }
      const grid = sketch ? unit : undefined
      const result = await api.invoke('ai.readInk', {
        png: ink.length ? pngOf(ink, grid) : undefined, target: model.id, unit: grid,
        ...(task ? { task, question: page.via === 'keyboard' || !ink.length ? page.text : undefined, language: i18n.language } : {})
      })
      if (id !== serial.current) return
      if (result.status === 'work') {
        edit({ ...page, ...(free && !text.trim() ? { text: result.work.reading, mode: 'free' } : {}), work: result.work, task })
        reveal()
        return
      }
      if (result.status !== 'ok') { setVision({ status: result.status }); return }
      const plotAI = plot(result.formula, unit)
      if (!plotAI) { setVision({ status: 'unclear' }); return }
      if (sketch && !agrees(ink, plotAI.paths, unit)) { setVision({ status: 'mismatch' }); return }
      setVision({ status: 'suggestion', text: result.formula, tex: plotAI.latex })
    } catch (e) {
      if (id === serial.current) setVision({ status: isConsentDeclined(e) ? 'start' : 'failed' })
    }
  }
  function undo() {
    if (past.length) save({ ...book, page: past[past.length - 1], future: [page, ...future], past: past.slice(0, -1) })
    else if (ink.length) save({ ...book, page: { ink: ink.slice(0, -1) }, future: [page, ...future] })
  }
  function redo() {
    if (future.length) save({ ...book, page: future[0], past: [...past, page], future: future.slice(1) })
  }
  function keyboard() {
    setEditing(!editing)
    if (!editing) requestAnimationFrame(() => input.current?.focus())
  }
  const value = graph?.value
  const evaluation = graph && value !== undefined && !working && !page.work && !editing && Number(text) !== value
    ? graph.latex + (value === Number(pretty(value)) ? '=' : '\\approx ') + pretty(value) : null
  const inlineResult = evaluation && location !== 'after' && location !== 'center'
  const showGraph = graph && graph.value === undefined && graph.visible && !page.work && !working
  const tasks: InkTask[] = free && !canFree ? [] : short ? ['read'] : free ? ['read', 'hint', 'solve', 'map'] : !lines ? ['hint', 'solve'] : ['hint']
  return <section className="ink-board" aria-label={t('title')} onKeyDown={e => {
    if (e.key !== 'Escape') e.stopPropagation()
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && e.target !== input.current) {
      e.preventDefault()
      if (e.shiftKey) redo()
      else undo()
    }
  }}>
    <div className="ib-sheet">
      <div className="ib-row">
        <AulaMark size={29} alive={busy || drawing}/>
        {!force && <label className="ib-choice">
          <WandSparkles size={15}/><span>{t(page.mode || 'auto')}</span><ChevronDown size={12}/>
          <select aria-label={t('mode')} value={page.mode ?? ''} onChange={e => {
            const mode = e.target.value as Mode | ''
            edit({ ink, mode: mode || undefined, ...(page.via === 'keyboard' ? { text: page.text, via: 'keyboard' } : {}) })
          }}>
            <option value="">{t('auto')}</option>
            <option value="write">{t('write')}</option>
            <option value="sketch">{t('sketch')}</option>
            {canFree && <option value="free">{t('free')}</option>}
          </select>
        </label>}
        <div className="flex ml-auto">
          <button type="button" aria-label={t('undo')} title={t('undo')} onClick={undo} disabled={!past.length && !ink.length}><Undo2 size={17}/></button>
          <button type="button" aria-label={t('redo')} title={t('redo')} onClick={redo} disabled={!future.length}><Redo2 size={17}/></button>
          <button type="button" aria-label={t('clear')} title={t('clear')} disabled={empty} onClick={() => { setEditing(false); edit({ ink: [] }) }}><Eraser size={17}/></button>
          <button type="button" aria-label={t('keyboard')} title={t('keyboard')} aria-pressed={editing} onClick={keyboard}><Keyboard size={18}/></button>
        </div>
      </div>
      <div className="ib-stage">
        <Pad label={t('invite')} ink={ink} ghost={demo ? shown : undefined} unit={sketch ? 50 : undefined} onBegin={onBegin} onStroke={stroke} />
        {empty && !drawing && !editing && <div className={demo ? 'ib-invite ib-demo' : 'ib-invite'}>
          <InkSpot name="pencil" className="w-16 h-14"/>
          <div><h3>{t(short ? 'writeAnswer' : numeric ? 'checkNumber' : 'invite')}</h3><p>{t(force ? 'devicesShort' : 'inviteHint')}</p></div>
        </div>}
        {!drawing && !editing && demo && <span className="ib-arrow"><InkArrow seed="board" w={94} h={49} from={{ x: 5, y: 36 }} to={{ x: 88, y: 21 }} loop={false}/></span>}
        {!drawing && showGraph && sketch && <div ref={output} className={inspect ? 'ib-overlay active' : 'ib-overlay'}>
          <Painting key={text} graph={graph} unit={unit} ghost={false} overlay label={t('graph', { formula: text })}/>
        </div>}
        {!drawing && (!sketch || page.work) && (showGraph || working || page.work || inlineResult) && <div ref={output}
          className={`ib-reply ib-${page.work || (working && !['right','left'].includes(location)) ? 'after' : location}${working ? ' ib-steps' : ''}${demo ? ' ib-ghost' : ''}${inspect ? ' active' : ''}`}>
          {page.work ? <Workings key={page.work.reading + page.task} work={page.work} diagram={page.task === 'map'} /> :
           working && lines ? <Workings key={text} lines={lines}/> :
           showGraph && graph ? <Painting key={text + unit} graph={graph} unit={unit} ghost={demo} label={t('graph', { formula: text })}/> :
           evaluation && <div className="ib-total"><MathTex tex={evaluation} display={false}/></div>}
        </div>}
      </div>
      <div className="ib-footer">
        {editing && <label className="ib-field"><PenLine size={16}/>
          <input ref={input} type="text" aria-label={t('edit')} placeholder={t('placeholder')} value={demo ? '' : page.text ?? text}
            onChange={e => edit({ ink, text: e.target.value, mode: page.mode ?? (sketch && ink.length ? 'sketch' : undefined), via: 'keyboard' }, page.via !== 'keyboard' || !!page.work)}
            onKeyDown={e => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) setEditing(false) }}
            autoCapitalize="none" autoComplete="off" spellCheck={false} maxLength={free ? 600 : 144} />
          <button type="button" aria-label={t('apply')} onClick={keyboard}><Check size={18}/></button>
        </label>}
        {empty && !editing && !free && !drawing && <div className="ib-examples">
          <span>{t('try')}</span>
          {choices.map(k => <button type="button" key={k} onClick={() => edit({ ink: samples[k] })}>{k === 'parabola' ? t('quadratic') : labels[k]}</button>)}
        </div>}
        {!empty && !drawing && <>
          {!editing && <div className="ib-summary" aria-live="polite">
            <button type="button" className="ib-formula" onClick={keyboard} aria-label={t('edit')}>
              {graph ? <>{sketch && <span className="t-ui">{t('approx')}</span>}<MathTex tex={inlineResult ? graph.latex : evaluation ?? graph.latex} display={false}/></> :
                <span>{free ? text || t('question') : text || t('edit')}</span>}<PenLine size={14}/>
            </button>
            <span className="ib-zooms flex items-center">
            {showGraph && <>
              <button type="button" onClick={() => { setInspect(!inspect); if (!inspect) reveal() }} aria-pressed={inspect}>{t(inspect ? 'draw' : 'inspect')}</button>
              {!sketch && <button type="button" aria-label={t('in')} disabled={unit >= 200} onClick={() => save({ ...book, unit: unit * 2 })}><Plus size={16}/></button>}
            </>}
            {!free && !sketch && graph && graph.value === undefined && !working && <button type="button" aria-label={t('out')} disabled={unit <= 12.5} onClick={() => save({ ...book, unit: unit / 2 })}><Minus size={16}/></button>}
            </span>
          </div>}
          {!working && !page.work && !editing && graph && (graph.cuts.length > 0 || fit) && <p className="ib-cuts">
            {sketch && fit && !page.via && <span>{t(fit.family)} · {t('error')} {pretty(fit.error)}</span>}
            {!!graph.cuts.length && <span>{t('cuts')} {graph.cuts.map(p => '(' + pretty(p.x) + ', ' + pretty(p.y) + ')').join('  ·  ')}</span>}
          </p>}
          {page.work && <p className="ib-note">{t('reviewAI')}</p>}
        </>}
        {note && <p role="status" className="ib-note">{note}</p>}
        {vision.status !== 'start' && <div className="ib-vision t-ui" role="status">
          {vision.status === 'ready' ? <>
            <div><b>{vision.model.label}</b><p>{t(vision.task ? 'sendFree' : 'sendTip', { name: vision.model.recipient || vision.model.label })}</p></div>
            <Button onClick={() => void read(vision.model, vision.task)}>{t('send')}</Button>
          </> : vision.status === 'suggestion' ? <>
            <div className="overflow-x-auto"><p>{t('byAI')}</p><MathTex tex={vision.tex} display={false}/></div>
            <Button onClick={() => edit({ ink, text: vision.text, mode: sketch ? 'sketch' : 'write', via: 'vision' })} icon={<Check size={15}/>}>{t('apply')}</Button>
          </> : <span>{t(vision.status)}</span>}
          <button type="button" aria-label={t('dismiss')} onClick={() => { serial.current++; setVision({ status: 'start' }) }}><X size={15}/></button>
        </div>}
      </div>
    </div>
    {!empty && !drawing && <div className="ib-tasks">
      {ready && purpose !== 'lesson' && <Button variant="primary" size="lg" onClick={use}>{t(action)}</Button>}
      {lines && !page.work && <button type="button" onClick={() => { setShowSteps(!showSteps); reveal() }}><ListOrdered size={16}/>{t(working ? 'back' : 'solve')}</button>}
      {page.work && <button type="button" onClick={() => edit({ ...page, work: undefined })}>{t('back')}</button>}
      {(!free || !canFree) && !!ink.length && <button type="button" disabled={busy} onClick={() => void read()}><Eye size={16}/>{t('vision')}</button>}
      {tasks.map(task => <button key={task} type="button" disabled={busy} onClick={() => void read(undefined, task)}>
        {task === 'read' ? <Eye size={16}/> : task === 'hint' ? <Lightbulb size={16}/> : task === 'solve' ? <ListOrdered size={16}/> : <Waypoints size={16}/>}{t(task)}
      </button>)}
    </div>}
  </section>
}
