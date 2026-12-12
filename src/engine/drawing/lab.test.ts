import { describe, expect, it } from 'vitest'
import { studyPage } from './studyPage'
import { measureLab } from './labRuntime.mjs'
import { dragTarget, valuesAtPoint } from './labArt.mjs'

const page = {
  title: 'Energy',
  language: 'en',
  scenes: ['sun', 'panel', 'bulb'].map((asset) => ({ asset, title: asset, caption: asset }))
}
describe('Laboratorio sin red', () => {
  it('reconoce la página solar de versiones anteriores y deja intactas otras páginas', () => {
    expect(studyPage(page).lab?.id).toBe('solar')
    expect(studyPage({ ...page, scenes: page.scenes.slice(0, 2) }).lab).toBeUndefined()
    expect(studyPage({ ...page, lab: { experiment: 'choices' } }).lab?.id).toBe('choices')
  })
  it('la normal y el sol se arrastran de forma independiente', () => {
    const initial = [-40, 0, 20]
    expect(dragTarget('solar', 246, 137, initial)).toBe('panel')
    expect(dragTarget('solar', 246, 44, initial)).toBe('solar')
    expect(valuesAtPoint('panel', 325, 137, initial)).toEqual([-40, 45])
    expect(valuesAtPoint('solar', 74, 216, initial)).toEqual([-90])
    expect(valuesAtPoint('solar', 418, 216, initial)).toEqual([90])
  })
  it('se atenúa con la inclinación, la sombra y la cara posterior', () => {
    const light = (...values: number[]) => measureLab({ id: 'solar' }, values)
    expect(light(-35, -35, 0)).toBe(100)
    expect(light(-60, 0, 0)).toBeCloseTo(50)
    expect(light(-60, 0, 50)).toBeCloseTo(25)
    expect(light(0, 0, 100)).toBe(0)
    expect(light(90, -60, 0)).toBe(0)
    for (let a = -90; a <= 90; a += 5)
      for (let b = -60; b <= 60; b += 5) {
        expect(light(a, b, 0)).toBeGreaterThanOrEqual(0)
        expect(light(a, b, 0)).toBeLessThanOrEqual(100)
      }
  })
  it('mantiene las unidades, los ceros y los extremos', () => {
    expect(measureLab({ id: 'balance' }, [1.5, 4])).toBe(0)
    expect(measureLab({ id: 'wave' }, [340, 75])).toBe(1)
    expect(measureLab({ id: 'dilution' }, [800, 8])).toBe(10)
    expect(measureLab({ id: 'area' }, [4, 6])).toBe(24)
    expect(measureLab({ id: 'growth' }, [2, 10])).toBeCloseTo(121)
  })
  it('el segundo control cambia de curva y conserva la escala de la familia', () => {
    const lab = studyPage({
      ...page,
      lab: { experiment: 'curve', formula: 'x*k', xMin: 0, xMax: 10, kMin: 0, kMax: 4, xUnit: 's', kUnit: 'm/s', yUnit: 'm' }
    }).lab!
    if (lab.id !== 'curve' || !lab.rows) throw Error('Expected a family of curves')
    expect(lab.rows).toHaveLength(21)
    expect(lab.hi).toBe(40)
    expect(measureLab(lab, [80, 10])).toBe(20)
    expect(measureLab(lab, [0, 20])).toBe(0)
  })
  it('exporta una tabla finita calculada por Aula y nunca interpreta instrucciones', () => {
    const spec = { experiment: 'curve' as const, formula: 'sqrt(x)', xMin: 0, xMax: 9, xUnit: 's', yUnit: 'm' }
    const lab = studyPage({ ...page, lab: spec }).lab!
    if (lab.id !== 'curve') throw Error('Expected a curve')
    expect(lab.series).toHaveLength(81)
    expect(measureLab({ id: 'curve', series: lab.series }, [80])).toBe(3)
    expect(JSON.stringify(lab)).not.toContain('sqrt')
    for (const formula of ['globalThis.alert(1)', '1/(x-3)', '3', 'foo(x)']) {
      expect(() => studyPage({ ...page, lab: { ...spec, formula } })).toThrow()
    }
  })
})
