import { expect, it } from 'vitest'
import type { Film } from '@engine/drawing/film'
import { storyboard } from './storyboard'

const film = (caption: string): Film => ({
  frames: 192, shots: Array.from({ length: 6 }, (_, i) => ({ title: '**光** ' + i, caption, asset: 'sun', action: 'rise', start: i * 32, frames: 32 }))
})
const measure = (s: string, size: number) => Array.from(s).length * size
it('conserva el orden y los símbolos matemáticos en la lámina', () => {
  const { rows } = storyboard(film('$\\sqrt{9}$ y sqrt[3](8)'), measure)
  expect(rows.map(r => r.title[0])).toEqual(['光 0', '光 1', '光 2', '光 3', '光 4', '光 5'])
  expect(rows[0].caption.join(' ')).toBe('√(9) y ∛(8)')
})
it('ajusta chino sin espacios y acota descripciones enormes sin cortar caracteres a la mitad', () => {
  const { rows, height } = storyboard(film('光🌞'.repeat(3000)), measure)
  expect(height).toBeLessThan(4096)
  for (const row of rows) {
    expect(row.caption).toHaveLength(12)
    expect(row.caption.at(-1)).toMatch(/…$/)
    expect(row.caption.every(s => measure(s, 16) <= 368 && !/[\uD800-\uDFFF]/u.test(s))).toBe(true)
  }
})
