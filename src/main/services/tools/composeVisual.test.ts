import { sceneExample, sceneIds } from '@engine/drawing/sceneExamples'
import { readFileSync } from 'node:fs'
import { trialFor } from '@engine/learn/intuition'
import { describe, expect, it } from 'vitest'
import { chatParts, parseBlock } from '@engine/assistant/parser'
import { ContentValidator } from '@engine/content/validator'
import type { JSONObject } from '@engine/base/json'
import { decodeBlock, encodeBlock } from '@shared/schema/blocks'
import { filmFromDrawing, filmFrame } from '@engine/drawing/film'
import { Segment } from '../assistant/session'
import { composeVisualTool } from './composeVisual'

const examples = JSON.parse(readFileSync('.agents/skills/aula-experiments/references/requests.json', 'utf8')) as JSONObject[]
const validator = () => ContentValidator.withMath()
const sequence = { kind: 'sequence', title: 'Energía solar', labels: ['Sol', 'Panel', 'Bombilla'], assets: ['sun', 'panel', 'bulb'], highlight: 2 }

const movie = { ...sequence, kind: 'film', captions: ['Llega luz.', 'El panel convierte parte de la energía de la luz en electricidad.', 'La bombilla se enciende.'] }

async function run(input: JSONObject, seg?: Segment) {
  const tool = composeVisualTool({ validator }, seg ? (b) => seg.visual(b) : undefined)
  const result = await tool.run(input, { signal: new AbortController().signal, callId: 'test' })
  return JSON.parse(typeof result === 'string' ? result : result.text)
}

describe('compose_visual · el mismo contrato para agentes y API', () => {
  it('muestra la figura una sola vez, con prosa antes y después, sin crear un curso', async () => {
    const seg = new Segment()
    seg.append('Antes')
    for (let i = 0; i < 2; i++) expect(await run(sequence, seg)).toMatchObject({ ok: true, shown: true, problems: [] })
    seg.append('Después')
    expect(chatParts(seg.cut().text)).toMatchObject([{ kind: 'markdown' }, { kind: 'block', block: { type: 'drawing' } }, { kind: 'markdown' }])
    expect(seg.currentText).toBe('')
  })
  it('conserva el montaje al guardar la lección y al saltar hacia atrás', async () => {
    const r = await run({ ...movie, actions: ['rise', 'flow', 'glow'] })
    expect(r.ok, JSON.stringify(r.problems)).toBe(true)
    const b = parseBlock(JSON.stringify(r.block))
    if (!b || b.type !== 'drawing') throw Error('missing drawing')
    const saved = decodeBlock(encodeBlock(b))
    if (!saved || saved.type !== 'drawing') throw Error('missing saved drawing')
    const film = filmFromDrawing(saved)!
    expect(film.shots.map((s) => s.action)).toEqual(['rise', 'flow', 'glow'])
    expect(film.shots[1].frames).toBeGreaterThan(film.shots[0].frames)
    const k = film.shots[1].start
    expect(filmFrame(film, k - 1).index).toBe(0)
    const scene = filmFrame(film, k)
    expect(scene.index).toBe(1)
    expect(scene.draw).toBeLessThan(1)
    expect(filmFrame(film, film.frames).index).toBe(2)
    expect(filmFrame(film, k)).toEqual(scene)
    expect(filmFrame(film, k, true)).toMatchObject({ dy: 0, cel: 0, draw: 1, fill: 1 })
    expect(filmFromDrawing({ ...saved, items: [] })).toBeUndefined()
  })
  it('una página se conserva en la lección y el mismo guion se abre desde el chat', async () => {
    const page = { ...movie, kind: 'page' }
    const r = await run(page)
    expect(r.ok).toBe(true)
    expect(encodeBlock(decodeBlock(r.block)!)).toMatchObject({ playback: 'page' })
    const seg = new Segment()
    expect(await run(page, seg)).toMatchObject({ ok: true, shown: true })
    expect(chatParts(seg.cut().text)).toMatchObject([{ kind: 'block', block: { playback: 'page' } }])
  })
  it.each(['solar','balance','dilution','wave','area','growth'])('un modelo pequeño solo necesita el nombre del laboratorio %s', async experiment => {
    for(const language of ['es','en','zh-CN']) {
      const args = { kind: 'lab', experiment, language }
      const r = await run(args)
      expect(r, JSON.stringify(r)).toMatchObject({ ok: true })
      const saved = decodeBlock(encodeBlock(decodeBlock(r.block)!))
      expect(saved).toMatchObject({ playback: 'page', lab: { experiment } })
      const seg = new Segment()
      await run(args, seg)
      expect(chatParts(seg.cut().text)).toMatchObject([{ kind:'block', block:{ lab:{ experiment } } }])
    }
  })
  it('guarda las unidades y la fórmula y acepta decisiones para materias sin ecuaciones', async () => {
    const curve = {experiment:'curve',formula:'x^2',xMin:-5,xMax:5,xUnit:'m',yUnit:'m²'}
    const result = await run({ kind:'lab', ...curve })
    expect(result.ok).toBe(true)
    expect(encodeBlock(decodeBlock(result.block)!)).toMatchObject({ lab: curve })
    const choices = await run({ kind:'lab', experiment:'choices', title:'Voz', labels:['Yo','Ella'], captions:['Cercanía','Distancia'] })
    expect(choices).toMatchObject({ ok:true, block:{lab:{experiment:'choices'}} })
  })
  it.each(sceneIds)('compone %s con el contrato genérico en chat y curso', async id=>{
    for(const locale of ['es','en','zh-CN']){
      const input = JSON.parse(JSON.stringify(sceneExample(id,locale)))
      const r = await run(input)
      expect(r, JSON.stringify(r)).toMatchObject({ok:true})
      const copy=encodeBlock(decodeBlock(r.block)!)
      expect(copy.lab).toEqual(r.block.lab)
      const seg=new Segment()
      await run(input,seg)
      expect(chatParts(seg.cut().text)).toMatchObject([{kind:'block',block:{lab:{experiment:'scene'}}}])
    }
  })
  it('permite etiquetas sin catálogo y una relación nueva',async ()=>{
    const r=await run({kind:'scene',title:'Ritmo editorial',labels:['Tiempo','Libros'],formula:'x*2',xMin:0,xMax:10})
    expect(r,JSON.stringify(r)).toMatchObject({ok:true,block:{lab:{responses:[{rule:'x*2'}]}}})
    expect(r.block.items[0].object).toBe('clock')
  })
  it('la película más larga también queda en el chat sin herramientas adicionales', async () => {
    const seg = new Segment()
    const reply = await run({ ...movie, assets: ['rain', 'drop', 'seed', 'sprout', 'leaf', 'tree'], labels: ['Lluvia', 'Agua', 'Semilla', 'Brote', 'Hoja', 'Árbol'], captions: ['A', 'B', 'C', 'D', 'E', 'F'] }, seg)
    expect(reply, JSON.stringify(reply)).toMatchObject({ ok: true, shown: true })
    expect(chatParts(seg.cut().text)).toMatchObject([{ kind: 'block', block: { playback: 'film', height: 300 } }])
  })
  it.each(examples)('la receta $title funciona en chat y curso', async (args) => {
    const seg = new Segment()
    expect(await run(args, seg)).toMatchObject({ ok: true, shown: true })
    expect(chatParts(seg.cut().text)).toHaveLength(1)
    const reply = await run(args)
    expect(reply).toMatchObject({ ok: true })
    const saved = decodeBlock(encodeBlock(decodeBlock(reply.block)!))!
    if (args.kind === 'film') {
      expect(saved.type === 'drawing' && filmFromDrawing(saved)?.shots.length).toBe(Array.isArray(args.labels) && args.labels.length)
    } else {
      expect(saved.type).toBe('plot')
      if (saved.type !== 'plot') return
      const trial = trialFor(saved)
      expect(trial).toBeDefined()
      expect(trial?.world).toBe(args.world)
    }
  })
  it('conserva la predicción en el chat y en cursos que se vuelven a abrir', async () => {
    const args = { kind: 'prediction', title: 'Panel solar', world: 'solar' }
    const seg = new Segment()
    expect(await run(args, seg)).toMatchObject({ ok: true, shown: true })
    expect(chatParts(seg.cut().text)).toMatchObject([{ kind: 'block', block: { type: 'plot', prediction: true, xMin: 0, xMax: 90 } }])
    const r = await run(args)
    expect(encodeBlock(decodeBlock(r.block)!)).toMatchObject({ prediction: true, curves: [{ expr: '100*cos(x*pi/180)' }] })
  })
  it.each<JSONObject>([
    { kind: 'prediction', title: 'Raíz', formula: 'sqrt(x)', xMin: 0, xMax: 9 },
    sequence,
    movie,
    { kind: 'comparison', title: 'Balance', labels: ['Norte', 'Sur'], values: [-4, 0], unit: 'kg', highlight: 1 },
    { kind: 'trend', title: 'Altura', labels: ['0 s', '1 s', '2 s'], values: [1, 3, 1], unit: 'm' },
    { kind: 'custom', block: { type: 'plot', functions: ['sqrt(x)'] } }
  ])('devuelve bloques listos para lecciones · $kind', async (example) => {
    const r = await run(example)
    expect(r).toMatchObject({ ok: true, problems: [] })
    expect(parseBlock(JSON.stringify(r.block))).toBeDefined()
  })
  it.each<JSONObject>([
    { kind: 'custom', block: { type: 'plot', prediction: true, xMin: -2, xMax: 3, curves: [{ expr: '1/x' }] } },
    { kind: 'lab', experiment: 'choices' },
    { kind: 'lab', experiment: 'unknown' },
    { kind: 'lab', experiment: 'curve', formula: '1/x', xMin:-1, xMax:1 },
    { kind: 'lab', experiment: 'solar', formula: 'x' },
    { kind: 'prediction', title: 'Prueba', formula: '1/x', xMin: -1, xMax: 1 },
    { kind: 'prediction', title: 'Prueba', world: 'solar', formula: 'x' },
    { kind: 'prediction', title: 'Prueba', world: '__proto__' },
    { ...sequence, assets: ['sun', 'invalid', 'house'] },
    { ...sequence, highlight: 0 },
    { ...movie, actions: ['spin', 'script', 'fall'] },
    { ...movie, labels: ['Sol', 'Panel', ' sol '] },
    { ...movie, labels: ['Luz solar', 'Panel', 'Luz   solar'] },
    { ...movie, captions: ['un paso'] },
    { ...movie, captions: ['a', '   ', 'c'] },
    { kind: 'comparison', title: 'Errores', labels: ['A', 'B'], values: [1] },
    { kind: 'trend', title: 'Errores', labels: ['A', 'A'], values: [1, 2] },
    { kind: 'custom', block: { type: 'plot', curves: [{ expr: 'x+z' }] } },
    { kind: 'custom', block: { type: 'image', asset: 'secret' } }
  ])('devuelve errores corregibles sin insertar nada · $kind', async (example) => {
    const seg = new Segment()
    expect((await run(example, seg)).ok).toBe(false)
    expect(seg.currentText).toBe('')
  })
})

describe('proyectos con varias páginas', () => {
  const check = { question: '¿Qué alimenta la lámpara?', options: ['El sonido', 'La corriente'], answer: 2, explanation: 'El panel produce electricidad.' }
  const first = { experiment: 'solar', check }
  const second = { title: 'Calor', labels: ['Agua líquida', 'Vapor de agua'], captions: ['Adopta la forma del recipiente.', 'Ocupa todo el volumen.'] }
  const last = { experiment: 'curve', formula: 'x^2', xMin: 0, xMax: 4 }
  const input = { kind: 'site', title: 'La energía', pages: [first, second, last] }
  it('conserva ejercicios, simuladores y orden al pasar por el chat y guardar el curso', async () => {
    const result = await run(input)
    expect(result, JSON.stringify(result)).toMatchObject({ ok: true, block: { playback: 'page', pages: [
      { lab: { experiment: 'solar' }, check }, { title: 'Calor' }, { lab: last }
    ] } })
    const seg = new Segment()
    await run(input, seg)
    const parts = chatParts(seg.cut().text)
    expect(parts).toHaveLength(1)
    expect(parts[0]).toMatchObject({ kind: 'block', block: { pages: result.block.pages } })
    const saved = decodeBlock(encodeBlock(decodeBlock(result.block)!))!
    if (saved.type !== 'drawing') throw Error('missing drawing')
    expect(filmFromDrawing(saved)?.pages).toEqual(result.block.pages)
    expect(filmFromDrawing({ ...saved, pages: undefined })?.shots.length).toBeGreaterThanOrEqual(2)
  })
  const invalid: JSONObject[][] = [
    [first], [first, first], [first, { ...second, js: 'x' }], [first, { pages: [last] }],
    [first, { ...last, formula: '1/(x-2)' }], [first, { ...second, assets: ['../bad', 'sun'] }],
    [second, { ...first, check: { ...check, answer: 3 } }], [second, { ...first, check: { ...check, options: ['a', 'A'] } }],
    [first, second, last, first, first, first, first]
  ]
  it.each(invalid.map(pages => ({ pages })))('rechaza un proyecto incompleto o con campos inesperados', async ({ pages }) => {
    const seg = new Segment()
    expect((await run({ ...input, pages }, seg)).ok).toBe(false)
    expect(seg.currentText).toBe('')
  })
})
