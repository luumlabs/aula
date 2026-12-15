import { createContext, useContext, useLayoutEffect, type RefObject } from 'react'
import { MARKED_IMAGE, type FigureFrame } from '@shared/figures'
import { MARK_STYLE, strokePath, type Mark, type Pt } from '@renderer/blocks/ask/marks'
import { api } from '@renderer/lib/api'
import { abortIfNeeded, bounded } from './snapshot'

export type FrameReceiver = (frame: FigureFrame) => void
export type CaptureMarked = (signal: AbortSignal, receive: FrameReceiver) => Promise<Uint8Array | ImageBitmap>
export const MarkSource = createContext<RefObject<CaptureMarked | null> | null>(null)

/** Sólo la figura que se está mostrando puede aportar una imagen, y sólo en escritorio. */
export function useMarkSource(capture?: CaptureMarked): void {
  const source = useContext(MarkSource)
  useLayoutEffect(() => {
    if (!source || api.remote || !capture) return
    source.current = capture
    return () => { if (source.current === capture) source.current = null }
  }, [source, capture])
}

export function mapMark(p: Pt, frame: FigureFrame, width: number, height: number): Pt {
  return { x: (frame.x + p.x * frame.width) * width, y: (frame.y + p.y * frame.height) * height }
}

// Sólo la figura aislada, nunca la pantalla ni el resto de la lección.
export async function markedImage(capture: CaptureMarked, marks: Mark[], surfaceWidth: number, color: string, signal: AbortSignal): Promise<Uint8Array> {
  let frame: FigureFrame = { x: 0, y: 0, width: 1, height: 1 }
  abortIfNeeded(signal)
  const image = await capture(signal, f => { frame = f })
  const bitmap = ArrayBuffer.isView(image)
    ? await createImageBitmap(new Blob([new Uint8Array(image)], { type: 'image/png' }))
    : image
  const canvas = document.createElement('canvas')
  try {
    abortIfNeeded(signal)
    const scale = Math.min(1, MARKED_IMAGE.maxSide / Math.max(bitmap.width, bitmap.height))
    const w = canvas.width = Math.max(1, Math.round(bitmap.width * scale))
    const h = canvas.height = Math.max(1, Math.round(bitmap.height * scale))
    const pen = canvas.getContext('2d')
    if (!pen) throw new Error('Canvas unavailable')
    pen.drawImage(bitmap, 0, 0, w, h)
    const map = (p: Pt) => mapMark(p, frame, w, h)
    const ratio = Math.min(4, Math.max(0.65, frame.width * w / surfaceWidth))
    pen.lineJoin = pen.lineCap = 'round'
    pen.strokeStyle = color
    let note = 0
    for (const mark of marks) {
      if (mark.kind === 'note') {
        // El texto pasa por el filtro habitual de secretos, nunca se rasteriza.
        const { x, y } = map(mark)
        pen.globalAlpha = 1
        pen.beginPath()
        pen.arc(x, y, 10 * ratio, 0, 2 * Math.PI)
        pen.fillStyle = '#a23824'
        pen.fill()
        pen.fillStyle = '#ffffff'
        pen.textAlign = 'center'
        pen.textBaseline = 'middle'
        pen.font = 'bold ' + (12 * ratio) + 'px sans-serif'
        pen.fillText(String(++note), x, y)
      } else {
        pen.globalAlpha = mark.kind === 'marker' ? 0.32 : 1
        pen.lineWidth = MARK_STYLE[mark.kind].width * ratio
        pen.stroke(new Path2D(strokePath(mark.points.map(map))))
      }
    }
    const blob = await bounded(new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(b => b ? resolve(b) : reject(new Error('PNG encoding failed')), 'image/png')
    }), signal)
    if (blob.type !== 'image/png' || blob.size > MARKED_IMAGE.maxBytes) throw new Error('Marked image too large')
    return new Uint8Array(await bounded(blob.arrayBuffer(), signal))
  } finally {
    bitmap.close()
    canvas.width = canvas.height = 0
  }
}
