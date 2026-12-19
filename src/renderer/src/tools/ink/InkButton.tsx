import { lazy, Suspense, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { PenLine } from 'lucide-react'
import { Dialog, Spinner } from '@renderer/design'
import type { BoardProps } from './index'

const Board = lazy(() => import('./index'))

export function InkButton(props: BoardProps) {
  const { t } = useTranslation('common', { keyPrefix: 'ink' })
  const [open, setOpen] = useState(false)
  const label = t(props.purpose === 'material' ? 'material' : props.purpose === 'lesson' ? 'open' : 'hand')
  return <>
    <button type="button" onKeyDown={e => e.stopPropagation()} onClick={() => setOpen(true)} className="relative touch-target inline-flex items-center gap-1.5 t-ui font-medium text-text2 hover:text-text focus-visible:underline">
        <PenLine size={16} className="text-[var(--pigment-brick)]"/>{label}
    </button>
    {open && <Dialog open title={t('title')} onClose={() => setOpen(false)} size="xl" className="self-start">
      <Suspense fallback={<Spinner size={22}/>}>
        <Board key={props.scope} {...props} onUse={text => { props.onUse?.(text); setOpen(false) }} />
      </Suspense>
    </Dialog>}
  </>
}
