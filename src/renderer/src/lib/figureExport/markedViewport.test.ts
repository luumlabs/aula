import { describe, expect, it } from 'vitest'
import { mapMark } from './marked'
import { isCoursePhoto, viewportFrame } from './markedViewport'

describe('encuadre de una figura marcada', () => {
  const view = { left: 200, top: 50, width: 800, height: 400 }

  it('mantiene la posición del mapa y los márgenes de las etiquetas', () => {
    expect(viewportFrame(view, view)).toEqual({ x: 0, y: 0, width: 1, height: 1 })
    const frame = viewportFrame(view, { ...view, left: 400, width: 400 })
    expect(mapMark({ x: 0.25, y: 0.5 }, frame, 1280, 640)).toEqual({ x: 480, y: 320 })
  })

  it('proyecta la marca en la zona visible al ampliar y desplazar', () => {
    const frame = viewportFrame(view, { left: -200, top: -50, width: 1600, height: 800 })
    expect(mapMark({ x: 0.5, y: 0.25 }, frame, 1280, 640)).toEqual({ x: 640, y: 160 })
    expect(() => viewportFrame(view, { ...view, width: 0 })).toThrow()
  })

  it('sólo rasteriza fotos del curso actual', () => {
    const photo = 'aula-asset://pack/math/assets/figure.png'
    expect(isCoursePhoto(photo, 'math')).toBe(true)
    expect(isCoursePhoto(photo, null)).toBe(false)
    expect(isCoursePhoto(photo, 'ma')).toBe(false)
    for (const src of ['https://example.org/image', 'file:///tmp/pic', 'data:image/png;base64,AA==', 'aula-asset://pack/other/figure.png', 'aula-asset://pack/math/../other/figure.png']) {
      expect(isCoursePhoto(src, 'math')).toBe(false)
    }
  })
})
