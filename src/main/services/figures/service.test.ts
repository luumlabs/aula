import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import JSZip from 'jszip'
import { setAILocale } from '@shared/ai/i18n'
import { practiceClue } from '@engine/drawing/activity.mjs'
import { FigureExports } from './service'
import { pngFixture } from './testing'

const svg = { width: 10, height: 20, viewBox: [0, 0, 10, 20], children: [{ tag: 'text', children: ['Molécula & carga'] }] }
const args = { format: 'svg', suggestedName: 'Molécula', svg }
let dir: string, service: FigureExports
const owner = {}, other = {}
beforeEach(() => { dir = mkdtempSync(join(tmpdir(), 'aula-figure-test-')); service = new FigureExports(); setAILocale('es') })
afterEach(() => { rmSync(dir, { recursive: true, force: true }); setAILocale('es') })

describe('guardado de figuras', () => {
  it('cancelar no escribe ni concede permiso; después permite guardar', async () => {
    const path = join(dir, 'elegida.svg')
    expect(await service.save(args, owner, async () => null)).toBeNull()
    expect(readdirSync(dir)).toEqual([])
    expect(() => service.revealPath(owner, { path })).toThrow()
    expect(await service.save(args, owner, async () => path)).toEqual({ path })
    expect(readFileSync(path, 'utf8')).toContain('Molécula &amp; carga')
    expect(service.revealPath(owner, { path })).toBe(path)
    expect(() => service.revealPath(other, { path })).toThrow()
    service.forget(owner)
    expect(() => service.revealPath(owner, { path })).toThrow()
  })

  it('escribe únicamente donde el diálogo elige, incluso con un nombre que parece una ruta', async () => {
    const path = join(dir, 'seleccionado.svg'), choose = vi.fn(async () => path)
    writeFileSync(path, 'anterior')
    await service.save({ ...args, suggestedName: '../../otra/carpeta\\CON.png' }, owner, choose)
    expect(choose.mock.calls[0]).toEqual(['..-..-otra-carpeta-CON.svg', 'svg'])
    expect(readdirSync(dir)).toEqual(['seleccionado.svg'])
    expect(readFileSync(path, 'utf8')).toMatch(/^<svg/)
  })

  it('rechaza destino desde el renderer y payload activo antes del diálogo', async () => {
    const choose = vi.fn(async () => join(dir, 'no.svg'))
    for (const input of [
      { ...args, path: join(dir, 'arbitraria.svg') }, { ...args, data: pngFixture() },
      { ...args, svg: { ...svg, children: [{ tag: 'script' }] } }, { ...args, suggestedName: '' },
      { format: 'png', suggestedName: 'X', data: Buffer.alloc(100) }
    ]) await expect(service.save(input, owner, choose)).rejects.toMatchObject({ code: 'invalid_args' })
    expect(choose).not.toHaveBeenCalled()
    expect(readdirSync(dir)).toEqual([])
  })

  it('exige que la extensión elegida coincida con el contenido', async () => {
    for (const path of [join(dir, 'ejecutable.exe'), join(dir, 'sin-extension'), 'relativa.svg']) {
      await expect(service.save(args, owner, async () => path)).rejects.toMatchObject({ code: 'invalid_args' })
    }
    expect(readdirSync(dir)).toEqual([])
    const path = join(dir, 'imagen.PNG')
    await service.save({ format: 'png', suggestedName: 'CON', data: pngFixture() }, owner, async name => { expect(name).toBe('Aula-CON.png'); return path })
    expect(readFileSync(path)).toEqual(pngFixture())
  })

  it('bloquea operaciones simultáneas antes de validar y libera el turno al cancelar', async () => {
    let finish!: (value: null) => void
    const pending = service.save(args, owner, () => new Promise(resolve => { finish = resolve }))
    const choose = vi.fn(async () => null)
    await expect(service.save(null, other, choose)).rejects.toMatchObject({ code: 'busy' })
    expect(choose).not.toHaveBeenCalled()
    finish(null); await pending
    expect(await service.save(args, other, choose)).toBeNull()
  })

  it('no concede permiso cuando falla la escritura y traduce errores ES/EN', async () => {
    const path = join(dir, 'error.svg')
    const broken = new FigureExports(() => { throw new Error('internal details') })
    await expect(broken.save(args, owner, async () => path)).rejects.toThrow('No se pudo guardar la figura.')
    expect(() => broken.revealPath(owner, { path })).toThrow()
    setAILocale('en')
    await expect(broken.save(args, owner, async () => path)).rejects.toThrow('The figure could not be saved.')
    await expect(service.save(null, owner, async () => path)).rejects.toThrow('This figure cannot be exported.')
    expect(readdirSync(dir)).toEqual([])
  })
})

it('exporta HTML autónomo con texto inerte, objetos locales y el programa fijo de Aula', async () => {
  const path = join(dir, 'leccion.html')
  const attack = '</script><img src="https://example.org" onerror="alert(1)">'
  const page = { language: 'es', title: attack, scenes: [
    { title: 'Sol', caption: attack, asset: 'sun' }, { title: 'Panel', caption: 'Conversión', asset: 'panel' }
  ] }
  const request = { format: 'html', suggestedName: 'leccion', page }
  await service.save(request, owner, async name => { expect(name).toBe('leccion.html'); return path })
  const html = readFileSync(path, 'utf8')
  expect(html).toContain("default-src 'none'")
  expect(html).toContain("script-src 'sha256-")
  expect(html).toContain('data:image/svg+xml')
  expect(html).not.toContain(attack)
  const choose = vi.fn()
  await expect(service.save({ ...request, html: attack }, owner, choose)).rejects.toThrow()
  await expect(service.save({ ...request, page: { ...page, scenes: page.scenes.map(s => ({ ...s, asset: 'unknown-asset' })) } }, owner, choose)).rejects.toThrow()
  expect(choose).not.toHaveBeenCalled()
})

it('empaqueta la misma página en tres archivos fijos y separa el contenido del programa', async () => {
  const title = '</script><img src="https://example.org"> & 学习测试'
  const page = { language: 'zh-CN', title, scenes: [
    { title: '太阳', caption: title, asset: 'sun' }, { title: '面板', caption: '能量', asset: 'panel' }
  ] }
  const request = { format: 'zip', suggestedName: 'CON.html', page }
  const path = join(dir, 'página.zip')
  const choose = vi.fn(async () => path)
  await service.save(request, owner, choose)
  expect(choose.mock.calls[0]).toEqual(['Aula-CON.zip', 'zip'])
  expect(readdirSync(dir)).toEqual(['página.zip'])
  expect(service.revealPath(owner, { path })).toBe(path)
  expect(() => service.revealPath(other, { path })).toThrow()
  const zip = await JSZip.loadAsync(readFileSync(path), { checkCRC32: true })
  expect(Object.keys(zip.files).sort()).toEqual(['activity.js', 'index.html', 'style.css'])
  const index = await zip.file('index.html')!.async('string')
  const js = await zip.file('activity.js')!.async('string')
  const css = await zip.file('style.css')!.async('string')
  const nonce = index.match(/script-src 'nonce-([a-zA-Z0-9+/]+)'/)?.[1]
  expect(nonce).toBeTruthy()
  expect(index).toContain("default-src 'none'")
  expect(index).toContain(`style-src 'nonce-${nonce}'`)
  expect(index).toContain(`<script nonce="${nonce}" src="activity.js"></script>`)
  expect(index).toContain(`<link rel="stylesheet" nonce="${nonce}" href="style.css">`)
  expect(index).not.toMatch(/<style>|<img |unsafe-inline|unsafe-eval/)
  expect(js).not.toMatch(/^(?:import|export) /m)
  expect(js).toContain('mountActivity(')
  expect(css).toContain('main,footer')
  expect(js + css).not.toContain('学习测试')
  const data = index.match(/<script id="data" type="application\/json">(.+?)<\/script>/)![1]
  expect(JSON.parse(data)).toMatchObject({ title, language: 'zh-CN', scenes: [{ caption: title }, { caption: '能量' }] })
})

it('rechaza código, rutas, escenas incompletas y extensiones incorrectas al guardar el ZIP', async () => {
  const page = { language: 'en', title: 'Aula', scenes: ['sun', 'panel'].map(asset => ({ asset, title: asset, caption: asset })) }
  const request = { format: 'zip', suggestedName: 'Aula', page }
  const choose = vi.fn(async () => join(dir, 'wrong.html'))
  for (const invalid of [
    { ...request, js: 'alert(1)' }, { ...request, files: ['../a.js'] }, { ...request, path: 'other.zip' },
    { ...request, page: { ...page, scenes: [] } }, { ...request, page: { ...page, lab: { experiment: 'unknown' } } }
  ]) await expect(service.save(invalid, owner, choose)).rejects.toMatchObject({ code: 'invalid_args' })
  expect(choose).not.toHaveBeenCalled()
  await expect(service.save(request, owner, choose)).rejects.toMatchObject({ code: 'invalid_args' })
  expect(await service.save(request, owner, async () => null)).toBeNull()
  expect(readdirSync(dir)).toEqual([])
})

describe('sitios HTML y ZIP', () => {
  const title = '</script><img src="https://example.org"> & 学习测试'
  const scenes = ['sun', 'panel'].map(asset => ({ asset, title: asset, caption: title }))
  const page = { language: 'es', title, pages: [
    { title: '../A', scenes, lab: { experiment: 'solar' } },
    { title: 'B', scenes, check: { question: title, options: ['Uno', 'Dos'], answer: 1, explanation: title } }
  ] }
  const request = { format: 'zip', suggestedName: 'Prueba', page }
  it('separa la página activa e índice del programa fijo, tanto en HTML como en ZIP', async () => {
    const zipPath = join(dir, 'site.zip'), htmlPath = join(dir, 'site.html')
    await service.save(request, owner, async () => zipPath)
    await service.save({ ...request, format: 'html' }, owner, async () => htmlPath)
    const zip = await JSZip.loadAsync(readFileSync(zipPath), { checkCRC32: true })
    expect(Object.keys(zip.files).sort()).toEqual(['activity.js', 'index.html', 'page-2.html', 'style.css'])
    const html = readFileSync(htmlPath, 'utf8')
    const first = await zip.file('index.html')!.async('string')
    const second = await zip.file('page-2.html')!.async('string')
    const read = (s: string) => JSON.parse(s.match(/<script id="data" type="application\/json">(.+?)<\/script>/)![1])
    expect(html).toContain('.aula-page .ap-index')
    expect(await zip.file('style.css')!.async('string')).toContain('.aula-page .ap-index')
    expect(read(html)).toMatchObject({ title, pages: [{ title: '../A' }, { title: 'B' }] })
    expect(read(first)).toMatchObject({ navigation: { index: 0, titles: ['../A', 'B'] }, lab: { id: 'solar' } })
    expect(read(first).check).toBeUndefined()
    expect(read(second)).toMatchObject({ navigation: { index: 1 }, check: { question: title } })
    expect(read(second).lab).toBeUndefined()
    expect(first + second + html).not.toContain(title)
    expect(await zip.file('activity.js')!.async('string')).not.toMatch(/学习测试|innerHTML|\beval\(|\bfetch\(/)
    expect(first.match(/script-src 'nonce-([^']+)/)?.[1]).not.toBe(second.match(/script-src 'nonce-([^']+)/)?.[1])
  })
  it('valida todos los capítulos antes de abrir el diálogo y no admite proyectos anidados', async () => {
    const choose = vi.fn()
    for (const invalid of [
      { scenes: [] }, { pages: [] }, { check: { answer: 5 } }, { lab: { experiment: 'not-found' } },
      { scenes: [{ ...scenes[0], asset: 'https://example.org' }, scenes[1]] }
    ]) {
      const pages = [page.pages[0], { ...page.pages[1], ...invalid }]
      await expect(service.save({ ...request, page: { ...page, pages } }, owner, choose)).rejects.toMatchObject({ code: 'invalid_args' })
    }
    expect(choose).not.toHaveBeenCalled()
  })
})

it('en la práctica la respuesta queda oculta sin romper palabras, fórmulas ni términos chinos', () => {
  expect(practiceClue('Sol', 'El sol aporta energía solar.')).toBe('El ____ aporta energía solar.')
  expect(practiceClue('Asteroid', 'Asteroids orbit the Sun.')).toBe('____ orbit the Sun.')
  expect(practiceClue('凝结', '水蒸气凝结成水滴。')).toBe('水蒸气____成水滴。')
  expect(practiceClue('C++', 'C++ supports templates.')).toBe('____ supports templates.')
  expect(practiceClue('x', 'x + 1')).toBe('x + 1')
})
