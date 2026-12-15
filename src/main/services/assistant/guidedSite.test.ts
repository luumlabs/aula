import { describe, expect, it, vi } from 'vitest'
import { ContentValidator } from '@engine/content/validator'
import { MockChatModel, step } from '../ai/testing/mocks'
import { newMessage } from './models'
import { guidedSimulation } from './guidedSimulation'
import { siteRequest } from './guidedSite'

const ask = (text: string) => siteRequest(newMessage('user', text))
const solar = { title: 'Energía', labels: ['Luz', 'Electricidad'], captions: ['Llega del Sol.', 'Alimenta la lámpara.'] }
const water = { title: 'Agua', labels: ['Hielo', 'Vapor'], captions: ['Es sólido.', 'Es gaseoso.'] }
const draft = { title: 'Física', pages: [solar, water] }
const response = (data: object) => step({ text: JSON.stringify(data) })
const run = (model: MockChatModel, text: string, retry = vi.fn()) =>
  guidedSimulation(ask(text)!, model, ContentValidator.withMath(), new AbortController().signal, 'site', retry)

describe('creación de páginas con modelos pequeños', () => {
  it.each([
    ['Haz una página interactiva sobre la luz', 1], ['Crea un sitio web de dos páginas sobre el Sol', 2],
    ['Create a four-page website about coffee', 4], ['Make an interactive HTML page about water', 1],
    ['Hazme una web de tres páginas sobre astronomía', 3], ['Crea una página web de cuatro páginas sobre la lluvia', 4],
    ['Build an interactive site about ice', 3], ['Haz una página web sobre la lluvia', 1], ['Hazme una web de una sola página', 1],
    ['请制作一个包含两页的互动网站', 2], ['Build a website on solar panels', 3]
  ] as const)('reconoce %s', (text, count) => expect(ask(text)).toMatchObject({ count }))

  it.each(['What is a website?', 'Necesito modificar mi sitio web', 'Haz una web de 9 páginas', 'Make a website based on my notes', 'Crea un sitio web con el tema anterior',
    'Create a website and publish it', 'Make a website from the PDF', 'Genera una página interactiva para mi curso',
    'Create a website with 8 pages', 'Create a website and save it', '请搜索一个网站', 'Crea un sitio web y recuerda mis datos'])
  ('mantiene la ruta habitual para %s', text => expect(ask(text)).toBeUndefined())

  it('une términos con sus pistas, elige dibujos locales y solicita una corrección si se repite una página', async () => {
    const one = { heading: '1. Al cielo', pairs: [{ concept: 'Evaporación', hint: 'De líquido a vapor.' }, { concept: 'Transpiración', hint: 'Las hojas liberan agua.' }] }
    const two = { heading: '2. De vuelta', pairs: [{ concept: 'Condensación', hint: 'Se forman gotitas.' }, { concept: 'Precipitación', hint: 'Cae lluvia.' }] }
    const model = new MockChatModel([
      response({ name: 'Agua', pages: [one, { ...one, heading: 'Cielo' }] }),
      response({ name: 'Agua', pages: [one, two] })
    ], { tools: false })
    const retry = vi.fn()
    const result = await run(model, 'Crea una web de dos páginas sobre el ciclo del agua', retry)
    expect(retry).toHaveBeenCalledOnce()
    expect(result?.pages).toMatchObject([
      { title: 'Al cielo', scenes: [{ asset: 'drop', caption: 'De líquido a vapor.' }, { asset: 'leaf' }] },
      { title: 'De vuelta', scenes: [{ asset: 'cloud' }, { asset: 'rain' }] }
    ])
    expect(JSON.stringify(model.requests[0].messages)).toContain('escorrentía')
  })

  it('dos páginas diferentes con el mismo título conservan sus contenidos y tienen entradas de índice únicas', async () => {
    const model = new MockChatModel([response({ ...draft, pages: [solar, { ...water, title: solar.title }] })])
    const result = await run(model, 'Crea una web de dos páginas sobre física')
    expect(result?.pages).toMatchObject([{ title: solar.title }, { title: 'Hielo · Vapor' }])
  })

  it('repara en privado el número de páginas y no envía el catálogo de herramientas', async () => {
    const model = new MockChatModel([response({ ...draft, pages: [solar] }), response(draft)], { tools: false })
    const retry = vi.fn()
    const result = await run(model, 'Crea un sitio web de 2 páginas sobre física', retry)
    expect(result).toMatchObject({ playback: 'page', pages: [{ title: solar.title }, { title: water.title }] })
    expect(retry).toHaveBeenCalledOnce()
    expect(model.requests[0].tools).toBeUndefined()
    expect(model.requests[0].messages).toHaveLength(2)
  })

  it('usa ilustraciones locales y filtra las claves que no pertenecen a una página', async () => {
    const model = new MockChatModel([response({ ...water, js: 'alert(0)', pages: [solar, water] })], { tools: false })
    const result = await run(model, 'Make an interactive page about water')
    expect(result).toMatchObject({ playback: 'page', title: water.title })
    expect(result?.pages).toBeUndefined()
    expect(JSON.stringify(result)).not.toContain('alert(0)')
  })
})
