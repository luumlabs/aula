import { expect, it } from 'vitest'
import { mapMark } from './marked'

it('las marcas caen en el área del dibujo incluso con márgenes y escalas diferentes', () => {
  const frame = { x: 0.1, y: 0.25, width: 0.6, height: 0.5 }
  expect(mapMark({ x: 0.5, y: 0.75 }, frame, 1200, 800)).toEqual({ x: 480, y: 500 })
})
