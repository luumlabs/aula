import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { matchesRenderer, refreshDemo } from '../mobile-demo.mjs'

function archive(source) {
  const header = Buffer.from(JSON.stringify({ files: { '/': [0, 1], '/assets/a.js': [1, source.length] } }))
  const length = Buffer.alloc(4)
  length.writeUInt32BE(header.length)
  return Buffer.concat([Buffer.from('AULADEMO1\n'), length, header, Buffer.from('/' + source)])
}

test('la demo se renueva por contenido y de forma atómica', t => {
  const root = mkdtempSync(join(tmpdir(), 'aula-demo-test-'))
  t.after(() => rmSync(root, { recursive: true, force: true }))
  const assets = join(root, 'assets'), demo = join(root, 'Demo.aulademo')
  mkdirSync(assets)
  writeFileSync(join(assets, 'a.js'), 'new')
  writeFileSync(join(assets, 'a.js.map'), 'map')
  assert.equal(matchesRenderer(demo, assets), false)
  writeFileSync(demo, archive('old'))
  assert.equal(matchesRenderer(demo, assets), false)
  for (const broken of [Buffer.from('bad'), archive('new').subarray(0, -1), archive('old')]) {
    assert.throws(() => refreshDemo(demo, assets, p => writeFileSync(p, broken)), /grabación/)
    assert.deepEqual(readFileSync(demo), archive('old'))
    assert.equal(readdirSync(root).length, 2)
  }
  assert.throws(() => refreshDemo(demo, assets, () => { throw new Error('interrumpida') }), /interrumpida/)
  assert.deepEqual(readFileSync(demo), archive('old'))
  refreshDemo(demo, assets, p => writeFileSync(p, archive('new')))
  assert.equal(matchesRenderer(demo, assets), true)
  refreshDemo(demo, assets, () => assert.fail('se debe reutilizar'))
  writeFileSync(join(assets, 'nuevo.css'), 'style')
  assert.equal(matchesRenderer(demo, assets), false)
})
