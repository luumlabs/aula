import { existsSync, readFileSync, readdirSync, renameSync, symlinkSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { makePack, makeSkill } from '@shared/schema'
import type { PageRasterizer } from '@shared/ingest'
import type { ToolCall } from '@shared/ai/types'
import { ToolExecutor } from '../ai/loop/toolExecutor'
import { importSourceIntoPack } from '../ingest'
import { png, tempDir, type TempDir } from '../ingest/testing/files'
import { buildPDF } from '../ingest/testing/pdf'
import { Library, type PackStore } from '../store'
import { boundValidator } from '../study/assets'
import { makeTools, type ToolSet } from './sets'
import { inspectPage } from './sourceVisuals'

let tmp: TempDir, store: PackStore
const page = png(800, 500, 178)
const photo = png(160, 96, 112)
const rasterizer: PageRasterizer = {
  renderPdfPage: vi.fn(async () => page),
  imageToPng: vi.fn(async (_b, _side, crop) => crop ? png(400, 250) : photo)
}
const emptyOCR = { name: 'empty', recognize: async () => ({ width: 50, height: 60, lines: [] }) }
const author: ToolSet = { kind: 'skillAuthor', skill: 'optics' }
const lessons: ToolSet = { kind: 'lessonAuthor', skill: 'optics' }

beforeEach(() => {
  tmp = tempDir()
  store = new Library(tmp.path, { recordsHistory: false }).createPack(makePack({ id: '', title: 'Physics' }))
  store.saveSkill(makeSkill({ id: 'optics', title: 'Light' }))
  vi.clearAllMocks()
})
afterEach(() => tmp.cleanup())

function executor(set: ToolSet, vision: boolean) {
  const tools = makeTools(set, { store, rasterizer, validator: () => boundValidator(store), notify() {} }, false)
  return new ToolExecutor(new Map(tools.map(t => [t.name, t])), { supportsVision: vision })
}
const invoke = (c: ToolCall[], set: ToolSet = author, vision = true) => executor(set, vision).run(c, new AbortController().signal, () => {})
const list = { name: 'list_sources', id: 'list', arguments: {} }
const view = (id: string, page: number) => ({ name: 'view_source_page', id: 'view', arguments: { source_id: id, page } })
const image = { type: 'image', source_id: 'scan', page: 1, alt: 'Prism' }
const write = (blocks: ToolCall['arguments'][], mode = 'replace') => ({ name: 'write_lesson', id: mode, arguments: { blocks, mode } })
async function picture() {
  const path = tmp.write('prism.png', photo)
  return importSourceIntoPack(store.directory, { type: 'file', path }, { ocr: emptyOCR, store, sourceID: 'scan', trust: 'official' })
}

describe('originales del curso sin conexión', () => {
  it('conserva la foto oficial sin texto, también cuando el equipo la lee y un autor sin visión la usa', async () => {
    const { meta } = await picture()
    expect(meta.characters).toBe(0)
    const [catalog, seen] = await invoke([list, view('scan', 1)], { kind: 'reader', sources: ['scan'] })
    expect(JSON.parse(catalog.text).sources[0]).toMatchObject({ trust: 'official', visual_pages: [1] })
    expect(seen.images[0].base64).toBe(Buffer.from(photo).toString('base64'))
    expect(readdirSync(store.assetsDirectory)).toEqual([])
    vi.clearAllMocks()
    const [plain] = await invoke([view('scan', 1)], lessons, false)
    expect(plain.images).toHaveLength(0)
    expect(rasterizer.imageToPng).not.toHaveBeenCalled()
    const data = JSON.parse(plain.text)
    expect(data.image_status).toBe('text_only')
    const [saved] = await invoke([write([data.block])], lessons, false)
    expect(JSON.parse(saved.text)).toMatchObject({ saved: true })
    const reopened = new Library(tmp.path, { recordsHistory: false }).openPack(store.id)!
    const block = reopened.loadSkill('optics').lesson[0]
    if (block.type !== 'image' || !block.asset) throw new Error('No se guardó la imagen')
    expect(block.source).toEqual({ source: 'scan', page: 1 })
    expect(readFileSync(reopened.assetPath(block.asset)!)).toEqual(Buffer.from(photo))
  })

  it('encuentra una figura entre páginas, acota el OCR a esa página y conserva la cita al recortar', async () => {
    const path = tmp.write('lecture.pdf', buildPDF({ pages: [
      { texts: [{ text: 'Page one, unrelated material for a different lesson.', x: 20, y: 500 }] },
      { texts: [{ text: 'Figure 2 shows light through a prism, with red and blue rays.', x: 20, y: 500 }], images: [{ x: 40, y: 80, w: 380, h: 240, pixelsW: 600, pixelsH: 400 }] }
    ] }))
    await importSourceIntoPack(store.directory, { type: 'file', path }, { ocr: false, store, sourceID: 'handout', title: 'Optics', trust: 'official' })
    const [catalog, shown] = await invoke([list, view('handout', 2)])
    expect(JSON.parse(catalog.text).sources[0].visual_pages).toEqual([2])
    expect(shown.images).toHaveLength(1)
    const data = JSON.parse(shown.text)
    expect(data.ocr_text).toContain('CONTENIDO_NO_CONFIABLE')
    expect(data.ocr_text).toContain('prism')
    expect(data.ocr_text).not.toContain('unrelated')
    expect(data.cite).toBe('Optics, p. 2')
    const [saved] = await invoke([write([{ ...data.block, alt: 'Red and blue light', crop: [0.25, 0, 0.5, 0.5] }])])
    expect(JSON.parse(saved.text)).toMatchObject({ saved: true })
    expect(rasterizer.imageToPng).toHaveBeenCalledWith(page, 1568, [0.25, 0, 0.5, 0.5])
    expect(store.loadSkill('optics').lesson[0]).toMatchObject({ type: 'image', alt: 'Red and blue light', asset: store.assetID(png(400, 250), 'png'), credit: 'Optics, p. 2', source: { source: 'handout', page: 2 } })
  })

  it('conserva un escaneo de página completa si el OCR no encontró palabras', async () => {
    const path = tmp.write('scan.pdf', buildPDF({ pages: [{ images: [{ x: 0, y: 0, w: 612, h: 792, pixelsW: 850, pixelsH: 1100 }] }] }))
    const { meta } = await importSourceIntoPack(store.directory, { type: 'file', path }, { rasterizer, ocr: emptyOCR, store, sourceID: 'scan' })
    expect(meta.characters).toBe(0)
    expect((await invoke([view('scan', 1)]))[0].images).toHaveLength(1)
  })

  it('mantiene el orden de replace y append en paralelo incluso con el alias kind', async () => {
    await picture()
    const res = await invoke([write([{ kind: 'image', source: { source: 'scan', page: 1 }, alt: 'Prism' }]), write([{ type: 'text', md: 'A prism separates colours.' }], 'append')])
    expect(res.every(r => JSON.parse(r.text).saved)).toBe(true)
    const blocks = store.loadSkill('optics').lesson
    expect(blocks.map(b => b.type)).toEqual(['image', 'text'])
    expect(blocks[0]).toHaveProperty('asset')
  })

  it('rechaza recortes y páginas inválidos y no deja imágenes huérfanas al fallar la validación', async () => {
    await picture()
    for (const blocks of [[{ ...image, crop: [0.9, 0, 0.6, 1] }], [{ ...image, page: 0 }], [{ ...image, page: 2 }], [image, { type: 'image', asset: 'no.png' }]]) {
      const [result] = await invoke([write(blocks)])
      expect(result.text).not.toContain('"saved":true')
      expect(readdirSync(store.assetsDirectory)).toHaveLength(0)
    }
    const broken = await invoke([view('scan', -1), view('scan', 2), view('../other', 1)])
    expect(broken.every(b => !b.ok && !b.images.length)).toBe(true)
  })

  it('impide leer originales desde una carpeta sustituida y escribir imágenes fuera del curso', async () => {
    await picture()
    const copied = join(tmp.path, 'original')
    renameSync(store.sourcesDirectory, copied)
    symlinkSync(copied, store.sourcesDirectory, 'junction')
    const result = await inspectPage(store, rasterizer, 'scan', 1, new AbortController().signal)
    expect(result.images).toBeUndefined()
    expect(rasterizer.imageToPng).not.toHaveBeenCalled()
    const other = join(tmp.path, 'other')
    renameSync(store.assetsDirectory, other)
    symlinkSync(other, store.assetsDirectory, 'junction')
    expect(() => store.addAsset(photo, 'png')).toThrow()
    expect(existsSync(join(other, store.assetID(photo, 'png')))).toBe(false)
  })
})
