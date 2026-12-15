// Mapas y figuras etiquetadas mezclan SVG, fotos y rótulos HTML. Se pintan en un lienzo aparte,
// en el orden de la figura y con el encuadre actual. Ningún HTML, enlace ni dato del tutor sale de aquí.
import { FIGURE_LIMITS, MARKED_IMAGE, type FigureFrame } from '@shared/figures'
import { resolveCss } from '@renderer/blocks/visual/shared/colors'
import type { FrameReceiver } from './marked'
import { abortIfNeeded } from './snapshot'

type Rect = Pick<DOMRect, 'left' | 'top' | 'width' | 'height'>

export function viewportFrame(view: Rect, surface: Rect): FigureFrame {
  if (![view.width, view.height, surface.width, surface.height].every(n => n > 0 && Number.isFinite(n))) throw new Error('Empty figure')
  return {
    x: (surface.left - view.left) / view.width, y: (surface.top - view.top) / view.height,
    width: surface.width / view.width, height: surface.height / view.height
  }
}

export function isCoursePhoto(src: string, packId: string | null): boolean {
  if (!packId || !URL.canParse(src)) return false
  const url = new URL(src)
  return url.protocol === 'aula-asset:' && url.host === 'pack' && url.pathname.startsWith(`/${encodeURIComponent(packId)}/`)
}

function geometry(pen: CanvasRenderingContext2D, el: SVGPathElement | SVGCircleElement, css: CSSStyleDeclaration): void {
  const m = el.getScreenCTM()
  if (!m) return
  pen.transform(m.a, m.b, m.c, m.d, m.e, m.f)
  const path = new Path2D(el.getAttribute('d') ?? '')
  if (el instanceof SVGCircleElement) path.arc(el.cx.baseVal.value, el.cy.baseVal.value, el.r.baseVal.value, 0, Math.PI * 2)
  const opacity = pen.globalAlpha
  if (css.fill !== 'none') {
    pen.globalAlpha = opacity * Number(css.fillOpacity)
    if (css.fill.startsWith('url(')) {
      // Único relleno no sólido de DrawingCanvas: rayado local, sin resolver URLs.
      const fillId = /^url\(#([a-zA-Z0-9_-]+)\)$/.exec(el.getAttribute('fill') ?? '')?.[1]
      const hatch = fillId && el.ownerSVGElement?.querySelector(`defs pattern[id="${fillId}"] path`)
      if (!hatch) throw new Error('Unsupported fill')
      pen.save()
      pen.clip(path)
      pen.strokeStyle = getComputedStyle(hatch).stroke
      pen.lineWidth = 1.1
      const { x, y, width, height } = el.getBBox()
      if (width + height > FIGURE_LIMITS.maxDimension * 2) throw new Error('Hatch too large')
      pen.beginPath()
      for (let dx = 0; dx <= width + height; dx += 6 * Math.SQRT2) {
        pen.moveTo(x + dx, y)
        pen.lineTo(x + dx - height, y + height)
      }
      pen.stroke()
      pen.restore()
    } else {
      pen.fillStyle = css.fill
      pen.fill(path)
    }
  }
  if (css.stroke === 'none' || !parseFloat(css.strokeWidth)) return
  pen.globalAlpha = opacity * Number(css.strokeOpacity)
  pen.strokeStyle = css.stroke
  pen.lineJoin = css.strokeLinejoin as CanvasLineJoin
  pen.lineCap = css.strokeLinecap as CanvasLineCap
  const k = css.vectorEffect === 'non-scaling-stroke' ? Math.hypot(m.a, m.b) : 1
  pen.lineWidth = parseFloat(css.strokeWidth) / k
  // pathLength lo usa Motion para la entrada, no es un trazo discontinuo.
  if (!el.hasAttribute('pathLength') && css.strokeDasharray !== 'none') pen.setLineDash(css.strokeDasharray.split(',').map(n => parseFloat(n) / k))
  pen.stroke(path)
}

function label(pen: CanvasRenderingContext2D, el: HTMLElement, css: CSSStyleDeclaration, r: DOMRect): void {
  pen.fillStyle = css.backgroundColor
  pen.beginPath()
  pen.roundRect(r.left, r.top, r.width, r.height, parseFloat(css.borderTopLeftRadius) || 0)
  pen.fill()
  // Sólo los fragmentos de texto pintados del rótulo. No se leen títulos, alt, aria ni el TeX de accesibilidad.
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
  const range = document.createRange()
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const parent = node.parentElement
    if (!parent || !node.nodeValue?.trim() || parent.closest('.katex-mathml, .sr-only, [hidden]')) continue
    range.selectNodeContents(node)
    const rect = range.getBoundingClientRect()
    const style = getComputedStyle(parent)
    if (!rect.width || !rect.height || style.visibility !== 'visible' || !Number(style.opacity)) continue
    pen.fillStyle = style.color
    pen.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`
    pen.textBaseline = 'middle'
    pen.fillText(node.nodeValue, rect.left, rect.top + rect.height / 2, rect.width)
  }
}

const PARTS = '[data-mark-svg] path, [data-mark-svg] circle, [data-mark-label], [data-mark-photo], [data-mark-background]'

export async function markedViewport(root: HTMLElement | null, signal: AbortSignal, receive: FrameReceiver, packId: string | null = null, layers?: ReadonlySet<string>): Promise<ImageBitmap> {
  abortIfNeeded(signal)
  if (!root?.isConnected) throw new Error('Figure removed')
  const surface = (root.querySelector('[data-ask-surface]') ?? root).getBoundingClientRect()
  const clip = (root.querySelector('[data-ask-canvas]') ?? root).getBoundingClientRect()
  // Con zoom una marca previa puede quedar fuera de la ventana. Conservamos la figura entera,
  // incluidas sus capas activas, sin recuperar rótulos ocultos ni otras partes de la lección.
  const zoomed = surface.width > clip.width + 1 || surface.height > clip.height + 1
  const view = zoomed ? surface : root.getBoundingClientRect()
  receive(viewportFrame(view, surface))
  const parts = root.querySelectorAll(PARTS)
  if (!parts.length || parts.length > FIGURE_LIMITS.maxNodes) throw new Error('Unsupported figure')
  const canvas = document.createElement('canvas')
  const scale = Math.min(2, MARKED_IMAGE.maxSide / Math.max(view.width, view.height))
  canvas.width = Math.max(1, Math.round(view.width * scale))
  canvas.height = Math.max(1, Math.round(view.height * scale))
  try {
    const pen = canvas.getContext('2d')
    if (!pen) throw new Error('Canvas unavailable')
    pen.scale(canvas.width / view.width, canvas.height / view.height)
    pen.translate(-view.left, -view.top)
    pen.fillStyle = resolveCss('var(--paper)', root)
    pen.fillRect(view.left, view.top, view.width, view.height)
    pen.fillStyle = getComputedStyle(root).backgroundColor
    pen.fillRect(view.left, view.top, view.width, view.height)
    for (const el of parts) {
      if (el.closest('defs, [data-ask-layer]')) continue
      // AnimatePresence conserva durante la salida capas que el estudiante ya apagó.
      const layer = el.closest<HTMLElement>('[data-mark-layer]')
      if (layer && !layers?.has(layer.dataset.markLayer!)) continue
      const css = getComputedStyle(el)
      if (css.visibility !== 'visible' || !el.getClientRects().length) continue
      let alpha = 1
      for (let p: Element | null = el; p && p !== root; p = p.parentElement) alpha *= Number(getComputedStyle(p).opacity)
      if (alpha <= 0) continue
      pen.save()
      pen.globalAlpha = alpha
      if (!zoomed && el.closest('[data-ask-canvas]')) {
        pen.beginPath()
        pen.rect(clip.left, clip.top, clip.width, clip.height)
        pen.clip()
      }
      if (el instanceof SVGPathElement || el instanceof SVGCircleElement) geometry(pen, el, css)
      else if (el instanceof HTMLElement) {
        const r = el.getBoundingClientRect()
        if (el.hasAttribute('data-mark-label')) label(pen, el, css, r)
        else {
          pen.fillStyle = css.backgroundColor
          pen.fillRect(r.left, r.top, r.width, r.height)
          if (el instanceof HTMLImageElement) {
            if (!isCoursePhoto(el.currentSrc, packId) || !el.complete || !el.naturalWidth) throw new Error('Photo unavailable')
            pen.drawImage(el, r.left, r.top, r.width, r.height)
          }
        }
      }
      pen.restore()
    }
    return await createImageBitmap(canvas)
  } finally { canvas.width = canvas.height = 0 }
}
