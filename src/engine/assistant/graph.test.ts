import { describe, expect, it } from 'vitest'
import { analyzeGraph, graphNumber, plotBlockFor } from './graph'
import { parseBlock } from './parser'

const graph = (expr: string) => analyzeGraph(expr, -5, 5, false, undefined, false)
const plot = (...exprs: string[]) => plotBlockFor(exprs.map(graph), -5, 5, false, false)

describe('gráficas del tutor', () => {
  it('distingue una raíz de una asíntota y compone la etiqueta matemática', () => {
    const root = graph('f ( x ) = sqrt(x)')
    expect(root.breaks).toEqual([])
    expect(root.zeros).toEqual([0])
    expect(root.label).toContain('\\sqrt')
    expect(graph('1/(x-1)').breaks.some((x) => Math.abs(x - 1) < 0.02)).toBe(true)
    expect(graph('1/(x-1)').zeros).toEqual([])
  })
  it('no sobreimprime ceros, cortes y extremos coincidentes ni inventa ceros aislados', () => {
    expect(plot('x^2', '-x^2').points).toHaveLength(1)
    expect(graph('0').zeros).toEqual([])
    expect(graph('x^2+1').zeros).toEqual([])
    expect(graphNumber('1e999')).toBeUndefined()
  })
  it('conserva el rango vertical para cantidades pequeñas', () => {
    const b = plot('x/10000')
    expect(b.yMin).toBeLessThan(0)
    expect(b.yMax).toBeGreaterThan(0)
    expect(parseBlock(JSON.stringify(b))?.type).toBe('plot')
  })
})
