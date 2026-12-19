// The public demo shares the real pen, fitting, parsing and solving code. No IPC or model access.
import { useMemo, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { renderToString } from 'katex'
import { Pad, Painting } from '@renderer/tools/ink/Paper'
import { example } from '@renderer/tools/ink/handwriting'
import { interpret, spaceFor } from '@renderer/tools/ink/intent'
import { agrees } from '@renderer/tools/ink/fit'
import { plot, pretty, toPaper, type Stroke } from '@renderer/tools/ink/math'
import { solve } from '@renderer/tools/ink/solve'
import { ink as labels } from '@renderer/i18n/locales/en/common.json'

const exampleInk = example('square').map(line => line.map(p => ({ x: 20 + p.x / 2, y: 100 + p.y / 2 })))
const parabola = Array.from({ length: 83 }, (_, i) => {
  const x = (i - 41) / 14
  return toPaper({ x, y: x * x / 2 - 1 + 0.03 * Math.cos(6 * x) }, 50)
})

function Formula({ tex }: { tex: string }) {
  // Only typeset expressions returned by the app's mathematical printer.
  return <span className="formula" dangerouslySetInnerHTML={{ __html: renderToString(tex, {
    output: 'mathml', displayMode: true, trust: false, throwOnError: false, maxExpand: 150, maxSize: 6
  }) }} />
}

type Sheet = { ink: Stroke[]; text?: string; sample?: boolean }
function Preview() {
  const [sheet, setSheet] = useState<Sheet>({ ink: exampleInk, sample: true })
  const [past, setPast] = useState<Sheet[]>([])
  const [drawing, setDrawing] = useState(false)
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState('')
  const [step, setStep] = useState(-1)
  const { mode, text, fit } = useMemo(() => interpret(sheet), [sheet])
  const curve = mode === 'sketch'
  const graph = useMemo(() => {
    const g = mode === 'free' ? null : plot(text)
    return g && (!curve || agrees(sheet.ink, g.paths, 50)) ? g : null
  }, [sheet, text, mode, curve])
  const steps = useMemo(() => graph && !curve ? solve(text) : null, [text, graph, curve])
  const line = steps?.[step]
  const valid = useMemo(() => !!draft.trim() && !!plot(draft), [draft])
  const empty = !sheet.ink.length && !sheet.text
  const location = spaceFor(sheet.ink)
  const replace = !!sheet.sample || sheet.text !== undefined
  const full = sheet.ink.length >= 32 || sheet.ink.reduce((n, s) => n + s.length, 0) >= 14000
  const show = !drawing && graph?.visible && !line
  const tex = graph && (graph.value === undefined || Number(text) === graph.value ? graph.latex :
    graph.latex + (Number(pretty(graph.value)) === graph.value ? '=' : '\\approx ') + pretty(graph.value))

  function change(next: Sheet) {
    setPast([...past.slice(-15), sheet])
    setStep(-1)
    setEditing(false)
    setSheet(next)
  }

  return <>
    <div className="row">
      <button onClick={() => change({ ink: exampleInk, sample: true })}>y = x² − 1</button>
      <button onClick={() => change({ ink: [parabola], sample: true })}>Try a curve</button>
      <button className="push" disabled={!past.length} onClick={() => {
        setStep(-1)
        setSheet(past[past.length - 1])
        setPast(past.slice(0, -1))
        setEditing(false)
      }}>Undo</button>
      <button disabled={empty && !editing} onClick={() => change({ ink: [] })}>Clear</button>
    </div>
    <div className="paper">
      <Pad label="Draw an equation or a curve" ink={drawing && replace ? [] : sheet.ink}
        unit={!drawing && curve ? 50 : undefined}
        onBegin={() => { setDrawing(true); setStep(-1); setEditing(false) }}
        onStroke={s => {
          setDrawing(false)
          if (s.length > 1 && !full) change({ ink: replace ? [s] : [...sheet.ink, s] })
        }}/>
      {empty && !drawing && <div className="hint">Draw a big U or write y = x</div>}
      {show && <div className={curve ? 'fit' : 'plot ' + location}>
        <Painting key={text} graph={graph} unit={50} label={'Graph of ' + text} ghost={false} overlay={curve} />
      </div>}
      {line && <div className="work" aria-live="polite">
        <strong>{labels[line.key]}</strong>
        <Formula tex={line.tex}/>
        <div className="row">
          <button disabled={!step} onClick={() => setStep(step - 1)}>Back</button>
          <small>{step + 1} / {steps!.length}</small>
          <button onClick={() => setStep(step + 1 < steps!.length ? step + 1 : -1)}>
            {step + 1 === steps!.length ? 'Done' : 'Next'}
          </button>
        </div>
      </div>}
    </div>
    <div className="row result">
      <output aria-live="polite">
        {drawing ? '…' : full ? 'Page full. Undo or clear to keep drawing.' : empty ? 'Your turn' :
         tex ? <>{fit && 'Estimated fit '}<Formula tex={tex}/></> : 'Try one larger curve, or type your equation.'}
      </output>
      {steps?.length && !drawing ? <button className="dark" onClick={() => setStep(line ? -1 : 0)}>{line ? 'Show ink' : 'Solve'}</button> : null}
      <button aria-expanded={editing} onClick={() => { setDraft(text); setEditing(!editing); setStep(-1) }}>
        {editing ? 'Cancel' : 'Type'}
      </button>
    </div>
    {editing && <form className="row" onSubmit={event => {
      event.preventDefault()
      if (valid) change({ ink: [], text: draft.trim() })
    }}>
      <input autoFocus autoComplete="off" spellCheck={false} maxLength={100} aria-label="Equation" placeholder="y = x^2 - 1"
        value={draft} onChange={event => setDraft(event.target.value)}/>
      <button className="dark" disabled={!valid}>Apply</button>
      {draft && !valid && <small role="status">Try y = x^2 - 1 or 1/2 + 1/4.</small>}
    </form>}
    {!drawing && graph && !graph.visible && graph.value === undefined && <small>The curve falls outside this view.</small>}
  </>
}
createRoot(document.getElementById('drawing')!).render(<Preview />)
