import { MarkSource, type FrameReceiver } from './marked'
import { useContext, useLayoutEffect, useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { FigureSvg } from '@shared/figures'
import { Icon, IconButton, Menu, Spinner, toast } from '@renderer/design'
import { api } from '@renderer/lib/api'
import { figurePng } from './png'

/** Acción común: la figura aporta una instantánea, no rutas ni datos ocultos del bloque. */
export function FigureExportAction({ captureSvg, capturePng, captureSheet, kind }: { captureSheet?: (signal: AbortSignal) => Promise<FigureSvg>; captureSvg?: (signal: AbortSignal, receive?: FrameReceiver) => Promise<FigureSvg>; capturePng?: (signal: AbortSignal, receive?: FrameReceiver) => Promise<Uint8Array>; kind: string }) {
  const { t } = useTranslation('visual')
  const source = useContext(MarkSource)
  useLayoutEffect(() => {
    if (!source || api.remote || (!captureSvg && !capturePng)) return
    const capture = capturePng ?? (async (signal: AbortSignal, receive?: FrameReceiver) =>
      figurePng(await captureSvg!(signal, receive), signal))
    source.current = capture
    return () => { if (source.current === capture) source.current = null }
  }, [source, capturePng, captureSvg])
  const [busy, setBusy] = useState(false)
  const pending = useRef<AbortController | null>(null)
  useEffect(() => () => pending.current?.abort(), [])
  const save = async (format: 'svg' | 'png', sheet = false): Promise<void> => {
    if (pending.current) return
    const controller = new AbortController()
    pending.current = controller
    setBusy(true)
    try {
      const svg = sheet ? captureSheet : captureSvg
      const suggestedName = sheet ? 'storyboard' : kind
      const signal = controller.signal
      const request = format === 'svg'
        ? { format, suggestedName, svg: await svg!(signal) }
        : { format, suggestedName, data: !sheet && capturePng ? await capturePng(signal) : await figurePng(await svg!(signal), signal) }
      if (controller.signal.aborted) return
      const result = await api.invoke('figures.save', request)
      if (result && !controller.signal.aborted) toast.success(t('figureExport.saved'))
    } catch {
      if (!controller.signal.aborted) toast.error(t('figureExport.failed'))
    } finally {
      pending.current = null
      if (!controller.signal.aborted) setBusy(false)
    }
  }
  // El guardado nativo pertenece al equipo que muestra la figura, nunca al servidor de una sesión remota.
  if (api.remote || (!captureSvg && !capturePng)) return null
  return (
    <span className="inline-flex print:hidden" data-figure-export={kind} aria-busy={busy}>
      <Menu
        trigger={(open, expanded) => <IconButton size="sm" label={t(busy ? 'figureExport.saving' : 'figureExport.label')}
          // No se deshabilita nativamente: perdería el foco al cancelar el diálogo. Tab sigue libre durante la captura.
          aria-disabled={busy} className="aria-disabled:opacity-35" aria-haspopup="menu" aria-expanded={expanded}
          onClick={() => { if (!pending.current) open() }}
          onKeyDown={(event) => {
            // Menu escucha estas teclas en su contenedor; tampoco debe abrirse mientras se guarda.
            if (pending.current && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
              event.preventDefault()
              event.stopPropagation()
            }
          }}>
          {busy ? <Spinner size={14} /> : <Icon name="download" size={15} />}
        </IconButton>}
        items={captureSheet
          ? [false, true].flatMap(sheet => (['svg', 'png'] as const).map(format => ({
            label: t(sheet ? 'figureExport.sheet' : 'figureExport.frame', { format: format.toUpperCase() }),
            disabled: busy, onSelect: () => void save(format, sheet)
          })))
          : (captureSvg ? ['svg', 'png'] as const : ['png'] as const).map((format) => ({ label: t(`figureExport.${format}`), disabled: busy, onSelect: () => void save(format) }))}
      />
      <span className="sr-only" role="status">{busy ? t('figureExport.saving') : ''}</span>
    </span>
  )
}
