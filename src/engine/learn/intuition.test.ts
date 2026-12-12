import { describe, expect, it } from 'vitest'
import { makePlotSpec, makePlotCurve } from '@shared/schema/plot'
import { worldIds, WORLDS, N, blank, stroke, compare, interpolate, trialFor, sampleCurve } from './intuition'

describe('Intuición', () => {
  it.each(worldIds)('admite el mundo %s y sitúa el desacuerdo con una recta', (id) => {
    const w = WORLDS[id]
    const trial = sampleCurve(w.expr, w.lo, w.hi, false, id)!
    expect(trial).toMatchObject({ world: id, invertible: true })
    expect(trial.y).toHaveLength(N + 1)
    expect(compare(trial, trial.y).close).toBe(true)
    const result = compare(trial, interpolate(blank(trial)))
    expect(result.linear).toBe(true)
    expect(result.target).toBeGreaterThan(0)
    expect(result.target).toBeLessThan(N)
    expect(result.close).toBe(false)
  })
  it('comprueba puntos conocidos de cada modelo y conserva la unidad angular', () => {
    const values = worldIds.map(id => {
      const w = WORLDS[id]
      return sampleCurve(w.expr, w.lo, w.hi, false, id)!.y
    })
    expect(values[0][40]).toBeCloseTo(100 / Math.sqrt(2))
    expect(values[1][10]).toBeCloseTo(50)
    expect(values[2][40]).toBeCloseTo(25)
    expect(values[3][20]).toBeCloseTo(25)
    expect(sampleCurve('sin(x)', 0, 90, true)?.y[N]).toBeCloseTo(1)
  })
  it.each(['1/x','sqrt(x)','x+z', '4','x-x', 'tan(x)', 'sin(500*x)', 'foo(x)', 'log(-1)'])('no inventa una curva para %s', (expr) => {
    expect(sampleCurve(expr, -2, 2)).toBeUndefined()
  })
  it('no invierte curvas con dos soluciones ni confunde un máximo con un error de trazo', () => {
    const t = sampleCurve('x^2', -2, 2)!
    expect(t.invertible).toBe(false)
    const guess = interpolate(blank(t))
    expect(compare(t, guess).peak).toBe(40)
    expect(compare(t, guess).linear).toBe(true)
  })
  it('admite arrastre de derecha a izquierda, recortes y deshacer sin mutar el trazo anterior', () => {
    const t = sampleCurve('x', 0, 80)!
    const a = blank(t)
    const b = stroke(t, stroke(t, a, 60, 120), 20, -2, 60)
    expect(b[40]).toBe(40)
    expect(a[40]).toBeNull()
    expect(stroke(t, a, NaN, 5)).toBe(a)
    expect(interpolate(b)[5]).toBe(0)
    expect(interpolate(b)[70]).toBe(80)
  })
  it('no confunde una parábola sin unidades con un jardín ni acepta mundos incompatibles', () => {
    const parabola = makePlotSpec({ curves: [makePlotCurve({ expr:'x^2' })], xMin:0, xMax:10, prediction:true })
    expect(trialFor(parabola)?.world).toBeUndefined()
    expect(trialFor({ ...parabola, predictionWorld:'garden' })?.output).toBe(' m²')
    expect(trialFor({ ...parabola, predictionWorld:'solar' })).toBeUndefined()
  })
  it('limita la práctica al tramo común y respeta dominios abiertos y gráficas múltiples', () => {
    const c = makePlotCurve({ expr: 'sqrt(x)', domainMin: 0 })
    const plot = makePlotSpec({ curves: [c], xMin: -2, xMax: 10 })
    expect(trialFor(plot)?.x[0]).toBe(0)
    expect(trialFor({ ...plot, curves: [c, c] })).toBeUndefined()
    expect(trialFor({ ...plot, curves: [{ ...c, domainMinOpen: true }] })).toBeUndefined()
  })
})
