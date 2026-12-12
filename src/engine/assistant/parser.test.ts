import { describe, expect, it } from 'vitest'
import { parseBlock, parseDeck } from './parser'

describe('datos en el chat', () => {
  const read = (raw: unknown) => parseBlock(JSON.stringify(raw))
  it('recupera etiquetas compartidas, medidas y nombres de conjuntos sin perder los ceros', () => {
    expect(read({ type: 'line-chart', labels: ['Ene', 'Feb'], datasets: [{ label: 'mm', data: [0, '2.5'] }] }))
      .toMatchObject({ type: 'chart', kind: 'line', series: [{ name: 'mm', points: [{ label: 'Ene', y: 0 }, { label: 'Feb', y: 2.5 }] }] })
    expect(read({ type: 'chart', data: [{ label: 'A', value: 12 }, ['B', -4]] }))
      .toMatchObject({ series: [{ points: [{ label: 'A', y: 12 }, { label: 'B', y: -4 }] }] })
  })
  it('no inventa ceros ni desplaza datos si falta una medida', () => {
    expect(read({ type: 'chart', labels: ['A', 'B'], values: [4] })).toBeUndefined()
    expect(read({ type: 'chart', data: [{ name: 'A', value: 9 }, { name: 'B' }] })).toBeUndefined()
    expect(read({ type: 'chart', data: [10, null, 5] })).toBeUndefined()
  })
  it('entiende funciones explícitas', () => {
    expect(read({ type: 'plot', expression: 'y = sqrt(x)' })).toMatchObject({ curves: [{ expr: 'sqrt(x)' }] })
  })
})

describe('dibujos guardados en chats y diapositivas', () => {
  it.each(['axis', 'ground', 'grid'])('conserva %s con extremos al volver a leer el JSON original', (kind) => {
    const raw = { type: 'drawing', width: 400, height: 300, items: [
      { kind, x1: 20, y1: 250, x2: 380, y2: 250, label: 'referencia' }
    ] }
    const expected = { type: 'drawing', items: [{ kind: 'line', x1: 20, y1: 250, x2: 380, y2: 250, label: 'referencia' }] }
    expect(parseBlock(JSON.stringify(raw))).toMatchObject(expected)
    const deck = parseDeck(JSON.stringify({ slides: [{ blocks: [raw] }] }))
    expect(deck?.slides).toHaveLength(1)
    expect(deck?.slides[0].blocks).toHaveLength(1)
    expect(deck?.slides[0].blocks[0]).toMatchObject(expected)
  })
})

describe('diagramas guardados con nombres de forma antiguos', () => {
  const nodes = [{ id: 'a', label: 'A' }, { id: 'b', label: 'B' }]
  const edges = [{ from: 'a', to: 'b' }]

  it.each(['venn', 'Venn', 'sets', 'euler'])('conserva los nodos y flechas de kind=%s sin conjuntos', (kind) => {
    const raw = { type: 'diagram', kind, nodes, edges }
    const block = parseBlock(JSON.stringify(raw))
    expect(block).toMatchObject({ type: 'diagram', kind: 'flow', nodes, edges })
    expect(block).not.toHaveProperty('form')
    const deck = parseDeck(JSON.stringify({ slides: [{ blocks: [raw] }] }))
    expect(deck?.slides[0].blocks[0]).toMatchObject({ type: 'diagram', kind: 'flow', nodes, edges })
  })

  it('sigue rechazando un Venn explícito inválido y leyendo los conjuntos válidos', () => {
    for (const raw of [
      { type: 'diagram', form: 'venn', nodes, edges },
      { type: 'venn', nodes, edges },
      { type: 'diagram', kind: 'venn', sets: [{ label: 'Solo uno' }], nodes, edges }
    ]) expect(parseBlock(JSON.stringify(raw))).toBeUndefined()
    expect(parseBlock(JSON.stringify({ type: 'diagram', kind: 'venn', nodes: nodes.map((n) => ({ ...n, shape: 'circle' })) })))
      .toMatchObject({ type: 'diagram', kind: 'concept', form: 'venn' })
    expect(parseBlock(JSON.stringify({ type: 'diagram', kind: 'venn', sets: ['A', 'B'] })))
      .toMatchObject({ type: 'diagram', kind: 'concept', form: 'venn' })
  })
})

import { chatParts, invalidFences, messageParts } from './parser'

describe('un lector de respuestas para todos los modelos', () => {
  it('repara LaTeX y comas finales, conserva presentaciones antiguas y aísla el bloque dañado', () => {
    const md = ['Idea', '~~~ AULA-BLOCK', '{"type":"math","tex":"\\frac{1}{\\sqrt{2}}",}', '~~~',
      '```mimir-slides', '[{"title":"Cierre"}]', '```', '```aula-block', '{"type":"plot"}', '```', 'Fin'].join('\n')
    expect(chatParts(md)).toMatchObject([{ kind: 'markdown' }, { kind: 'block', block: { tex: '\\frac{1}{\\sqrt{2}}' } },
      { kind: 'slides', deck: { slides: [{ title: 'Cierre' }] } }, { kind: 'invalid' }, { kind: 'markdown', text: 'Fin' }])
    expect(invalidFences(md)).toEqual(['{"type":"plot"}'])
    expect(messageParts(md)).toHaveLength(4)
  })
  it('respeta ejemplos anidados y lenguajes de código ajenos', () => {
    for (const md of ['````md\n```aula-block\n{}\n```\n````', '```aula-block-example\n{}\n```', '```json\n{"type":"plot"}\n```']) {
      expect(chatParts(md)).toEqual([{ kind: 'markdown', text: md }])
    }
    expect(chatParts('```aula-block\n{"type":')[0].kind).toBe('invalid')
  })
})
