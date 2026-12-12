import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { film, waterlight } from '../dev/icon/waterlight.mjs'

test('cada tira de la marca termina en la acuarela aprobada y conserva las poses de actividad', () => {
  assert.equal(film.length, 24)
  for (const look of ['light', 'dark', 'tinted']) {
    for (const compact of [false, true]) {
      const frames = film.map((opts) => waterlight('full', { ...opts, look, compact, paper: false }))
      assert.equal(frames[7], waterlight('full', { look, compact, paper: false }))
      assert.equal(frames[7], frames[8])
      for (const [start, n] of [[0, 8], [8, 4], [12, 4], [16, 8]]) {
        assert.equal(new Set(frames.slice(start, start + n)).size, n)
      }
      for (const svg of frames) assert.doesNotMatch(svg, /NaN|undefined|Infinity/)
    }
  }
})

test('la nueva identidad del icono apunta a recursos que se empaquetan', () => {
  const yaml = readFileSync(new URL('../../electron-builder.yml', import.meta.url), 'utf8')
  assert.match(yaml, /CFBundleIconName: AulaWatercolor\s+CFBundleIconFile: AulaWatercolor\.icns/)
  assert.match(yaml, /from: build\/icon\.icns, to: AulaWatercolor\.icns/)
  for (const theme of ['light', 'dark']) for (const size of ['', 'small-']) {
    const bytes = readFileSync(new URL('../../src/renderer/src/design/paint/arch-' + size + theme + '.webp', import.meta.url))
    assert.equal(bytes.toString('ascii', 8, 12), 'WEBP')
  }
})
