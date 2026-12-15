// A local workbench. Changing an experiment never reads or mutates a conversation.
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { sceneIds, sceneExample, type Example } from '@engine/drawing/sceneExamples'
import { sceneSpec } from '@shared/schema/scene'
import { MAX_STUDY_PAGES, type StudyChapter } from '@shared/schema/study'
import type { StudyPageSpec } from '@shared/figures'
import { LABS, type Experiment } from '@shared/schema/lab'
import { labCatalog } from '@engine/drawing/labCatalog'
import { gardenProject } from '@engine/drawing/gardenProject'
import { labCurve } from '@engine/drawing/labCurve'
import { PageSurface } from '@renderer/blocks/visual/StudyPage'
import { Button, Dialog, Icon, IconButton, Select, TextField } from '@renderer/design'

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
  const { t: visual } = useTranslation('visual')
  const [pages, setPages] = useState<StudyChapter[]>([])
  const [title, setTitle] = useState('')
  const [preview, setPreview] = useState(false)
  const [id, select] = useState<Experiment | Example>('solar')
  const [curve, apply] = useState<Curve>({ formula: 'x^2', xMin: -5, xMax: 5 })
  const [error, setError] = useState(false)
  const page = useMemo(() => example(id, i18n.language, curve), [id, i18n.language, curve])
  const project = useMemo(() => ({ title: title.trim() || visual('activity.defaultTitle'), pages, language: i18n.language }), [title, pages, i18n.language, visual])
  const duplicate = pages.some(p => p.title === page.title)
  function move(index: number, by: number) {
    const next = [...pages]
    next.splice(index + by, 0, ...next.splice(index, 1))
    setPages(next)
  }
  const options = [...LABS,...sceneIds].map(value => ({ value, label: value === 'curve' ? t('lab.curve') : value === 'choices' ? t('lab.choices') : example(value, i18n.language, curve).title }))
  return <Dialog open onClose={close} size="lg" title={t('lab.title')}>
    <div className="grid gap-4 min-w-0">
      {preview ? <Button variant="ghost" className="justify-self-start" icon={<Icon name="arrow-left" />} onClick={() => setPreview(false)}>{visual('activity.edit')}</Button>
        : <div className="grid gap-3 min-w-0">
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
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="plain" size="sm" icon={<Icon name="plus" />} disabled={duplicate || pages.length >= MAX_STUDY_PAGES || error}
              onClick={() => setPages([...pages, { title: page.title, scenes: page.scenes, lab: page.lab }])}>
              {visual(duplicate ? 'activity.added' : 'activity.add')}
            </Button>
            {!pages.length && <Button variant="ghost" size="sm" icon={<Icon name="layers" />} onClick={() => {
              const start = gardenProject(i18n.language)
              setPages(start.pages)
              if (!title.trim()) setTitle(start.title)
              setPreview(true)
            }}>{visual('activity.tryGarden')}</Button>}
            {pages.length > 0 && <span role="status" className="t-ui text-text2">{visual('activity.countPages', { total: pages.length, max: MAX_STUDY_PAGES })}</span>}
          </div>
          {pages.length > 0 && <div className="rounded-[16px] border border-line p-3 grid gap-2 min-w-0">
            <TextField label={visual('activity.projectTitle')} value={title} placeholder={visual('activity.defaultTitle')} maxLength={100}
              onChange={e => setTitle(e.target.value)} />
            <ol className="grid gap-1 min-w-0">
              {pages.map((item, i) => <li key={item.title} className="flex gap-2 items-center min-w-0">
                <span className="font-serif text-accent-text">{i + 1}</span>
                <span className="t-ui grow truncate" title={item.title}>{item.title}</span>
                <IconButton size="sm" label={visual('activity.up', { title: item.title })} disabled={i === 0} onClick={() => move(i, -1)}><Icon name="arrow-up" /></IconButton>
                <IconButton size="sm" label={visual('activity.down', { title: item.title })} disabled={i === pages.length - 1} onClick={() => move(i, 1)}><Icon name="arrow-down" /></IconButton>
                <IconButton size="sm" label={visual('activity.remove', { title: item.title })} onClick={() => setPages(pages.filter((_, j) => j !== i))}><Icon name="trash" /></IconButton>
              </li>)}
            </ol>
            <div className="flex flex-wrap gap-2 items-center justify-end">
              <span className="grow t-ui text-text2">{visual(pages.length < 2 ? 'activity.next' : 'activity.draft')}</span>
              <Button disabled={pages.length < 2} variant="primary" icon={<Icon name="layers" />} onClick={() => setPreview(true)}>{visual('activity.preview')}</Button>
            </div>
          </div>}
      </div>}
      <PageSurface spec={preview ? project : page} />
    </div>
  </Dialog>
}
