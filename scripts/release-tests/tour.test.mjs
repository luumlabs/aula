import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { ROOT } from '../release-common.mjs'

test('Both READMEs lead to the matching films, chapters and model guide', (t) => {
  const stage = mkdtempSync(join(tmpdir(), 'aula-pages-'))
  t.after(() => rmSync(stage, { recursive: true, force: true }))
  mkdirSync(join(stage, 'clips'))
  const ids = ['tour', ...['mac', 'ipad', 'iphone'].flatMap(device => [device + '-en', device + '-es'])]
  for (const id of ids) {
    for (const ext of ['jpg', 'mp4']) writeFileSync(join(stage, 'clips', id + '.' + ext), '')
  }
  execFileSync(process.execPath, ['scripts/dev/tour-pages.mjs', stage], { cwd: ROOT })
  const cover = readFileSync(join(ROOT, 'docs/media/social-preview.png'))
  assert.equal(cover.toString('hex', 0, 8), '89504e470d0a1a0a')
  assert.deepEqual([cover.readUInt32BE(16), cover.readUInt32BE(20)], [1280, 640])
  assert.ok(cover.length < 1_000_000, 'GitHub social preview upload limit')
  const poster = 'aula-' + createHash('sha256').update(cover).digest('hex').slice(0, 12) + '.png'
  for (const file of ['share.png', poster]) assert.ok(cover.equals(readFileSync(join(stage, file))))
  const timings = []
  for (const es of [false, true]) {
    const suffix = es ? '.es' : ''
    const lang = es ? 'es' : 'en'
    const slug = es ? 'es.html' : ''
    const md = readFileSync(join(ROOT, 'README' + suffix + '.md'), 'utf8')
    const guide = readFileSync(join(ROOT, 'docs/FEATURES' + suffix + '.md'), 'utf8')
    const html = readFileSync(join(stage, slug || 'index.html'), 'utf8')
    const page = 'https://luumlabs.github.io/aula/' + slug
    const tags = [...html.matchAll(/<meta (?:property|name)="([^"]+)" content="([^"]+)">/g)]
    const meta = Object.fromEntries(tags.map(([, key, value]) => [key, value]))
    assert.equal(Object.keys(meta).length, tags.length, 'Avoid competing preview metadata')
    assert.ok(html.includes('<link rel="canonical" href="' + page + '">'))
    assert.equal(meta['og:url'], page)
    assert.equal(meta['og:locale'], es ? 'es_ES' : 'en_US')
    assert.match(meta['og:title'], es ? /^Aula .*Tutor de IA/ : /^Aula .*AI tutor/)
    assert.equal(meta['og:description'], meta.description)
    assert.equal(meta['twitter:card'], 'summary_large_image')
    assert.equal(meta['og:image'], new URL(poster, page).href)
    assert.equal(meta['og:image:type'], 'image/png')
    assert.deepEqual([meta['og:image:width'], meta['og:image:height']], ['1280', '640'])
    assert.match(meta['og:image:alt'], /Aula/)
    for (const field of ['title', 'description', 'image', 'image:alt']) {
      assert.equal(meta['twitter:' + field], meta['og:' + field])
    }
    const schema = JSON.parse(html.match(/<script type="application\/ld\+json">(.+?)<\/script>/)[1])
    assert.equal(schema.primaryImageOfPage.url, meta['og:image'])
    assert.equal(schema.url, page)
    assert.ok(html.includes('poster="' + poster + '"'))
    assert.ok(html.includes('<img src="' + poster + '"'))
    const image = 'docs/media/landing/tour-' + lang + '.jpg'
    assert.ok(md.includes('](' + image + ')](' + page + ')'))
    assert.ok(readFileSync(join(ROOT, image)).length < 500_000)
    assert.ok(md.includes('docs/FEATURES' + suffix + '.md#qwen4-35b-a3b'))
    assert.match(guide, /^### Qwen4-35B-A3B$/m)
    assert.ok(html.includes('README' + suffix + '.md#qwen4-35b-a3b'))
    assert.match(md, /^## Qwen4-35B-A3B$/m)
    for (const id of ['mac', 'ipad', 'iphone']) {
      assert.ok(html.includes('clips/' + id + '-' + lang + '.mp4'))
      assert.ok(md.includes(page + '#' + id))
    }
    for (const id of ['course', 'review', 'chat', 'local']) {
      assert.ok(md.includes(page + '#' + id))
      assert.ok(html.includes('href="#' + id + '" data-time='))
    }
    const captions = readFileSync(join(stage, 'tour-' + lang + '.vtt'), 'utf8')
    const times = captions.match(/^\d\d:\d\d:\d\d\.\d{3} --> \d\d:\d\d:\d\d\.\d{3}/gm)
    assert.ok(times?.length)
    timings.push(times)
  }
  assert.deepEqual(timings[0], timings[1])
})
