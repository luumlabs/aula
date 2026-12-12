// A local workbench. Changing an experiment never reads or mutates a conversation.
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { sceneIds, sceneExample, type Example } from '@engine/drawing/sceneExamples'
import { sceneSpec } from '@shared/schema/scene'
import type { StudyPageSpec } from '@shared/figures'
import { LABS, type Experiment } from '@shared/schema/lab'
import { labCatalog } from '@engine/drawing/labCatalog'
import { labCurve } from '@engine/drawing/labCurve'
import { PageSurface } from '@renderer/blocks/visual/StudyPage'
import { Button, Dialog, Select, TextField } from '@renderer/design'

interface Curve { formula: string; xMin: number; xMax: number; kMin?: number; kMax?: number }

function example(experiment: Experiment | Example, language: string, curve: Curve): StudyPageSpec {
  const t = (es: string, en: string, zh: string) => language === 'es' ? es : language === 'zh-CN' ? zh : en
  if (experiment==='orchard' || experiment==='rhythm' || experiment==='tense' || experiment==='press') {
    const recipe = sceneExample(experiment,language)
    return { title:recipe.title, language, lab:sceneSpec(recipe,recipe.labels.length),
      scenes:recipe.labels.map((title,i)=>({title,asset:recipe.assets[i],caption:recipe.captions[i]})) }
  }
  if (experiment === 'choices') return {
    title: t('¿Quién cuenta el viaje?', 'Who tells the travel story?', '谁来讲述这次旅行？'), language, lab: { experiment },
    scenes: [
      { asset: 'person', title: t('Yo', 'I', '我'), caption: t('«Perdí el último tren». Conocemos el miedo del viajero, pero solo vemos lo que él sabe.', '“I missed the last train.” We feel the traveller’s fear but only see what they know.', '“我错过了末班车。”我们能感受到旅客的恐惧，但只知道旅客知道的事。') },
      { asset: 'globe', title: t('Tú', 'You', '你'), caption: t('«Pierdes el último tren». El lector ocupa el lugar del viajero y decide qué haría.', '“You miss the last train.” Readers step into the traveller’s shoes and wonder what they would do.', '“你错过了末班车。”读者代入旅客，思考自己会怎么做。') },
      { asset: 'book', title: t('Ella', 'She', '她'), caption: t('«Ella perdió el último tren». Un narrador externo podría mostrarnos también al maquinista.', '“She missed the last train.” An outside narrator could also show us the driver’s perspective.', '“她错过了末班车。”外部叙述者还可以让我们看到司机的视角。') }
    ]
  }
  if (experiment === 'curve') return {
    title: 'y = ' + curve.formula, language, lab: { experiment, ...curve, xUnit: '', yUnit: '' },
    scenes: [
      { title: 'x', asset: 'gear', caption: t('Es la coordenada que controlas.', 'The coordinate you control.', '你能控制的坐标。') },
      { title: 'y', asset: 'bulb', caption: t('Es el resultado para la posición elegida.', 'The result at your chosen position.', '选定位置对应的结果。') }
    ]
  }
  const preset = labCatalog(experiment, t)
  return { title: preset.title!, language, lab: { experiment }, scenes: preset.scenes! }
}

export default function LabDialog({ close }: { close: () => void }) {
  const { t, i18n } = useTranslation('chat')
  const [id, select] = useState<Experiment | Example>('solar')
  const [curve, apply] = useState<Curve>({ formula: 'x^2', xMin: -5, xMax: 5 })
  const [error, setError] = useState(false)
  const page = useMemo(() => example(id, i18n.language, curve), [id, i18n.language, curve])
  const options = [...LABS,...sceneIds].map(value => ({ value, label: value === 'curve' ? t('lab.curve') : value === 'choices' ? t('lab.choices') : example(value, i18n.language, curve).title }))
  return <Dialog open onClose={close} size="lg" title={t('lab.title')}>
    <div className="grid gap-4 min-w-0">
      <Select<Experiment | Example> value={id} options={options} onChange={value => { select(value); setError(false) }} aria-label={t('lab.experiment')} />
      {id === 'curve' && <form className="flex flex-wrap items-end gap-2" onSubmit={e => {
        e.preventDefault()
        const form = new FormData(e.currentTarget)
        const formula = String(form.get('formula')).trim()
        const xMin = Number(form.get('min')), xMax = Number(form.get('max'))
        const parameter = /k/.test(formula) ? { kMin: Number(form.get('kMin')), kMax: Number(form.get('kMax')) } : {}
        const next = { formula, xMin, xMax, ...parameter }
        const valid = !!labCurve({ experiment: 'curve', xUnit: '', yUnit: '', ...next })
        setError(!valid)
        if (valid) apply(next)
      }}>
        <TextField label="y = f(x)" name="formula" required defaultValue={curve.formula} maxLength={160} className="flex-1 basis-40" />
        <TextField label={t('lab.min')} name="min" type="number" step="any" required defaultValue={curve.xMin} className="w-20" />
        <TextField label={t('lab.max')} name="max" type="number" step="any" required defaultValue={curve.xMax} className="w-20" />
        <TextField label={'k · ' + t('lab.min')} name="kMin" type="number" step="any" defaultValue={curve.kMin ?? 0} className="w-20" />
        <TextField label={'k · ' + t('lab.max')} name="kMax" type="number" step="any" defaultValue={curve.kMax ?? 10} className="w-20" />
        <Button type="submit" variant="secondary">{t('lab.apply')}</Button>
        <span className="w-full t-ui text-text2">y = f(x) · y = f(x, k) · x^2, sin(x), k*x, k*x^2</span>
        {error && <span role="alert" className="w-full t-ui text-accent">{t('lab.invalid')}</span>}
      </form>}
      <PageSurface spec={page} />
    </div>
  </Dialog>
}
