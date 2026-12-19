import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ArrowLeft, ArrowRight, RotateCcw } from 'lucide-react'
import type { InkExplanation } from '@shared/ai/ink'
import { BrushUnderline, InkArrow, InkSpot } from '@renderer/design'
import { MathTex } from '../../blocks/shared'
import { penLines } from './handwriting'
import { plot } from './math'
import type { Line } from './solve'

function PenFormula({ tex, ink }: { tex: string; ink?: string }) {
  const pen = ink && penLines(ink)
  if (!pen) return <div className="ib-typeset"><MathTex tex={tex} display={false}/></div>
  return <svg viewBox={`0 -1 ${pen.width} 19`} className="ib-hand" style={{ width: pen.width * 3.1 }} aria-label={ink} role="img">
    {pen.strokes.map((s, i) => <path key={i} d={'M' + s.map(p => p.x + ' ' + p.y).join('L') + (s.length === 1 ? 'l0.1 0' : '')}
      fill="none" stroke="currentColor" strokeWidth=".77" strokeLinecap="round" strokeLinejoin="round"
      className="ib-reveal" pathLength="1" style={{ animationDelay: Math.min(1250, i * 87) + 'ms' }} />)}
  </svg>
}

export function Workings({ lines, work, diagram }: { lines?: Line[]; work?: InkExplanation; diagram?: boolean }) {
  const { t } = useTranslation('common', { keyPrefix: 'ink' })
  const [index, setIndex] = useState(0)
  const count = lines?.length ?? work?.steps.length ?? 0
  const line = lines?.[index], step = work?.steps[index]
  const parsed = step?.formula ? plot(step.formula) : null
  const title = line ? t(line.key) : step?.title
  return <div className="ib-work" aria-live="polite">
    {work && <p className="t-callout text-text2">{work.reading}</p>}
    {diagram && work && <div className="ib-chain">
      {work.steps.map((s, i) => <span className="ib-node" key={i}>
        {i > 0 && <InkArrow seed={i} w={28} h={24} from={{ x: 2, y: 14 }} to={{ x: 25, y: 10 }} loop={false} />}
        <button type="button" aria-pressed={i === index} onClick={() => setIndex(i)}>{s.title}</button>
      </span>)}
    </div>}
    {count > 0 && <>
      <div className="ib-step" key={index}>
        <InkSpot name={index === count - 1 ? 'lamp' : 'pencil'} className="h-[45px] w-[54px] shrink-0"/>
        <h3 className="t-headline"><BrushUnderline seed={index}>{title}</BrushUnderline></h3>
        {line && <PenFormula tex={line.tex} ink={line.ink} />}
        {step && <p className="t-body">{step.detail}</p>}
        {step?.formula && (parsed ? <PenFormula tex={parsed.latex} ink={step.formula} /> : <div className="t-reading">{step.formula}</div>)}
      </div>
      {count > 1 && <div className="ib-pager">
        <button type="button" disabled={!index} aria-label={t('prev')} onClick={() => setIndex(index - 1)}><ArrowLeft size={17} /></button>
        <span className="t-ui text-text2">{index + 1} / {count}</span>
        <button type="button" onClick={() => setIndex((index + 1) % count)}>
          {index + 1 === count ? <><RotateCcw size={15}/>{t('again')}</> : <>{t('next')}<ArrowRight size={16}/></>}
        </button>
      </div>}
    </>}
  </div>
}
