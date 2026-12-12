import { describe, expect, it } from 'vitest'
import { ContentValidator } from '@engine/content/validator'
import type { JSONObject } from '@engine/base/json'
import { compileScene } from '@engine/drawing/scene'
import { decodeLab } from '@shared/schema/lab'
import { composeScene, simulateTool } from './composeVisual'

const stages = {
  title: 'Time', input: 'Time (Yesterday, Today, Tomorrow)', output: 'Verb form',
  stages: ['Yesterday', 'Today', 'Tomorrow'], results: ['I played', 'I play', 'I will play']
}
const trip = { title: 'Viaje', input: 'Tiempo (h)', min: 0, max: 4, second: 'Velocidad (km/h)', kMin: 60, kMax: 100, output: 'Distancia (km)', formula: 'v*t' }

function table(args: JSONObject) {
  const lab = decodeLab(composeScene(args).lab)
  if (lab?.experiment !== 'scene') throw Error('missing scene')
  return compileScene(lab, lab.controls.length + 1)
}

describe('simulaciones con instrucciones breves', () => {
  it('usa una columna para las etapas y otra para los resultados', async () => {
    const shown: JSONObject[] = []
    const tool = simulateTool({ validator: () => ContentValidator.withMath() }, block => shown.push(block))
    await tool.run(stages, { signal: new AbortController().signal, callId: 'test' })
    expect(shown).toEqual([composeScene(stages)])
    expect(table(stages).responses[0].states).toEqual(stages.results)
    expect(table(stages).controls[0].initial).toBe(0)
  })
  it('asocia solo variables inequívocas con los controles de una escena', () => {
    for (const formula of ['x*k', 'v*t', 'distancia = velocidad*tiempo']) {
      const scene = table({ ...trip, formula })
      expect(scene.responses[0].table[100]).toBe(240)
      expect(scene.responses[0].table.at(-1)).toBe(400)
    }
    expect(() => table({ ...trip, second: 'Temperatura', formula: 't*k' })).toThrow()
    expect(() => table({ ...trip, formula: 'v*unknown' })).toThrow()
  })
  it('convierte una magnitud fija en una constante', () => {
    const scene = table({ ...trip, second: 'Velocidad', kMin: 60, kMax: 60, formula: 'y = x*k' })
    expect(scene.controls).toHaveLength(1)
    expect(scene.responses[0].table.at(-1)).toBe(240)
  })
  it('rechaza tablas incompletas, expresiones inválidas y controles vacíos', () => {
    for (const a of [{ ...stages, results: ['one'] }, { ...stages, results: ['a', 'a', 'a'] }, { ...trip, formula: 'x+1' },
      { ...trip, formula: 'k/x' }, { ...trip, formula: 'x=k' }, { ...trip, formula: 'x*k()' }]) {
      expect(() => table(a)).toThrow()
    }
  })
})
