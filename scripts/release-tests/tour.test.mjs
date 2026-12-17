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
  const ids = ['missing-piece', 'trailer', ...['mac', 'ipad', 'iphone'].flatMap(device => [device + '-en', device + '-es'])]
  for (const id of ids) {
    for (const ext of ['jpg', 'mp4']) writeFileSync(join(stage, 'clips', id + '.' + ext), '')
  }
  writeFileSync(join(stage, 'clips/missing-piece-720.mp4'), '')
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
    const demo = 'clips/demo-' + lang + '.mp4'
    const gallery = readFileSync(join(ROOT, 'docs/GALLERY' + suffix + '.md'), 'utf8')
    for (const [name, count] of [['garden', 3], ['studio', 6]]) {
      const file = name + '-' + lang + '.html'
      const target = new URL(file, page).href
      assert.ok(md.includes('href="' + target + '"><picture>'))
      assert.ok(gallery.includes('](' + target + ')'))
      const activity = readFileSync(join(stage, file), 'utf8')
      assert.ok(activity.includes('<html lang="' + lang + '">'))
      const data = JSON.parse(activity.match(/<script id="data" type="application\/json">(.+?)<\/script>/)[1])
      assert.equal(data.pages.length, count)
      assert.ok(data.pages.every(p => p.lab && p.language === lang))
      assert.ok(activity.includes("default-src 'none'"))
    }
    assert.ok(md.includes('href="' + new URL(demo, page).href + '"'))
    assert.ok(readFileSync(join(stage, demo)).equals(readFileSync(join(ROOT, 'docs/media/demo/aula-' + lang + '.mp4'))))
    const tags = [...html.matchAll(/<meta (?:property|name)="([^"]+)" content="([^"]+)">/g)]
    const meta = Object.fromEntries(tags.map(([, key, value]) => [key, value]))
    assert.equal(Object.keys(meta).length, tags.length, 'Avoid competing preview metadata')
    assert.ok(html.includes('<link rel="canonical" href="' + page + '">'))
    assert.equal(meta['og:url'], page)
    assert.equal(meta['og:locale'], es ? 'es_ES' : 'en_US')
    assert.match(meta['og:title'], es ? /^Aula .*Tutor de IA/ : /^Aula .*AI tutor/)
    assert.equal(meta['og:description'], meta.description)
    assert.match(meta.description, es ? /grabaciones de clase.*fotos de la pizarra/ : /lecture recordings.*whiteboard photos/)
    assert.ok(html.includes('href="#recordings"'))
    const recording = html.match(/<section [^>]*id="recordings">([\s\S]*?)<\/section>/)?.[1] ?? ''
    assert.match(recording, /recording\.svg/)
    assert.match(recording, /\.vtt.*\.srt/)
    assert.match(recording, /Groq, OpenAI .* Mistral/)
    assert.ok(guide.includes(page + '#recordings'))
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
    // The social card identifies the app. The player poster shows the first scene of the film.
    assert.match(html, /<video controls playsinline preload="none" src="clips\/missing-piece-720\.mp4" poster="clips\/missing-piece\.jpg"/)
    assert.match(html, /id="direct" href="clips\/missing-piece\.mp4"/)
    assert.ok(html.includes('id="play-tour"'))
    assert.ok(html.includes('href="https://github.com/luumlabs/Faro' + (es ? '/blob/main/README.es.md' : '') + '"'))
    assert.match(html, /type="range" id="angle" min="0" max="90"/)
    assert.equal(html.match(/data-file="/g)?.length, 6)
    assert.ok(!html.includes('Aula-0.2.5-'))
    for (const [, local] of html.matchAll(/(?:src|href)="((?!https:|#)[^"?]+)(?:\?[^"]*)?"/g)) {
      assert.doesNotThrow(() => readFileSync(join(stage, local)), 'missing local file ' + local)
    }
    for (const [, hash] of html.matchAll(/href="#([a-z]+)"/g)) {
      assert.ok(html.includes('id="' + hash + '"') || html.includes('href="#' + hash + '" data-time='), hash)
    }
    const image = 'docs/media/landing/missing-piece.jpg'
    assert.ok(html.includes('href="clips/trailer.mp4" data-tab="trailer"'))
    assert.ok(html.includes('src="clips/trailer.mp4" poster="clips/trailer.jpg"'))
    assert.ok(html.includes('src="missing-piece-' + lang + '.vtt" default'))
    assert.ok(html.includes('src="trailer-' + lang + '.vtt" default'))
    assert.ok(html.includes('Aula-The-Missing-Piece-CC.mp4'))
    assert.ok(html.includes('Aula-30s-CC.mp4'))
    assert.ok(md.includes('href="' + page + '#trailer"'))
    assert.ok(md.includes('2:36') && !md.includes('2:09'))
    for (const id of ['missing-piece', 'trailer']) {
      assert.ok(readFileSync(join(stage, 'clips', id + '.jpg')).equals(readFileSync(join(ROOT, 'docs/media/landing', id + '.jpg'))))
    }
    assert.ok(md.includes('](' + image + ')](' + page + '#tour)'))
    assert.ok(readFileSync(join(ROOT, image)).length < 500_000)
    assert.ok(md.includes('docs/FEATURES' + suffix + '.md#qwen4-35b-a3b'))
    assert.match(guide, /^### Qwen4-35B-A3B$/m)
    assert.ok(html.includes('README' + suffix + '.md#qwen4-35b-a3b'))
    assert.ok(md.includes('<a name="qwen4-35b-a3b"></a>'), 'The website links to this section')
    assert.ok(md.includes('href="docs/GUIDE' + suffix + '.md"'))
    assert.match(md, /href="https:\/\/github.com\/luumlabs\/aula\/releases\/latest"><img src="docs\/media\/landing\/gallery\/cover-/)
    for (const [, asset] of md.matchAll(/(?:src|srcset)="(docs\/media\/[^"]+)"/g)) {
      assert.ok(readFileSync(join(ROOT, asset)).length > 0, asset)
    }
    for (const [url, kind] of [['recordings', 'recording'], ['lab', 'lab'], ['course', 'course'], ['chat', 'quiz'], ['review', 'cards'], ['notes', 'exam']]) {
      const target = 'href="' + page + '#' + url + '"><picture>'
      const linked = md.split(target).slice(1).map(s => s.split('</picture>')[0])
      assert.ok(linked.some(s => s.includes('/' + kind + '-' + lang + '.gif')), kind)
    }
    for (const id of ['mac', 'ipad', 'iphone']) {
      assert.ok(html.includes('clips/' + id + '-' + lang + '.mp4'))
      assert.ok(md.includes('href="' + page + '#' + id + '"'))
    }
    for (const id of ['course', 'review', 'chat', 'local']) {
      assert.ok(md.includes('href="' + page + '#' + id + '"'))
      assert.ok(html.includes('href="#' + id + '" data-time='))
    }
    for (const [film, count, duration] of [['missing-piece', 69, 156], ['trailer', 13, 30]]) {
      const captions = readFileSync(join(stage, film + '-' + lang + '.vtt'), 'utf8')
      const times = captions.match(/^\d\d:\d\d:\d\d\.\d{3} --> \d\d:\d\d:\d\d\.\d{3}/gm)
      assert.equal(times?.length, count)
      assert.equal(captions.trim().split('\n\n').length, count + 1)
      let last = 0
      for (const interval of times) {
        const [from, to] = interval.split(' --> ').map(stamp => stamp.split(':').reduce((n, part) => 60 * n + Number(part), 0))
        assert.ok(from >= last && from < to && to <= duration, interval)
        last = to
      }
      timings.push(times)
    }
  }
  assert.deepEqual(timings.slice(0, 2), timings.slice(2))
})
