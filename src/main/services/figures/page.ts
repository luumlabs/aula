import { createHash, randomBytes } from 'node:crypto'
import JSZip from 'jszip'
import type { StudyDocument } from '@shared/figures'
import { studyDocument } from '@engine/drawing/studyPage'
import scene from '@engine/drawing/sceneRuntime.mjs?raw'
import art from '@engine/drawing/labArt.mjs?raw'
import lab from '@engine/drawing/labRuntime.mjs?raw'
import runtime from '@engine/drawing/activity.mjs?raw'
import style from '@engine/drawing/activity.css?raw'

// El documento contiene un programa fijo de Aula. Solo los datos JSON cambian.
// Concatenate only these trusted, local modules. No external modules or dynamic compilation in the file.
const bundle = [art, scene, lab, runtime].map(code => code.replace(/^import \{ [\w, ]+ \} from '\.\/(labArt|labRuntime|sceneRuntime)\.mjs'\r?$/gm, '')).join('\n')
const script = bundle.replace(/\r\n?/g, '\n') + '\nmountActivity(document.getElementById("page"), JSON.parse(document.getElementById("data").textContent))'
const digest = createHash('sha256').update(script).digest('base64')
const stylesheet = `
body{margin:0;padding:clamp(10px,5vw,64px) 12px;background:#f1ece3}
main,footer{max-width:880px;margin:auto}
footer{font:italic 22px Georgia,serif;color:#97492f;padding:16px 2px}
@media(prefers-color-scheme:dark){body{background:#1f1c1a}footer{color:#ffe1c9}}
${style}
`

type Compiled = ReturnType<typeof studyDocument>
type Chapter = Exclude<Compiled, { pages: unknown }>
type Navigation = { title: string; index: number; titles: string[] }

function pageDocument(page: Compiled | (Chapter & { navigation: Navigation }), nonce?: string): string {
  const data = JSON.stringify(page).replaceAll('<', '\\u003c').replaceAll('>', '\\u003e').replaceAll('&', '\\u0026')
  const title = page.title.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
  const policy = nonce
    ? `script-src 'nonce-${nonce}'; style-src 'nonce-${nonce}'`
    : `script-src 'sha256-${digest}'; style-src 'unsafe-inline'`
  return `<!doctype html>
<html lang="${page.language}"><head><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; ${policy}; img-src data:; base-uri 'none'; form-action 'none'">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title} · Aula</title>
${nonce ? `<link rel="stylesheet" nonce="${nonce}" href="style.css">` : `<style>${stylesheet}</style>`}</head><body>
<main id="page" class="aula-page"></main><footer>Aula</footer>
<script id="data" type="application/json">${data}</script>
${nonce ? `<script nonce="${nonce}" src="activity.js"></script>` : `<script type="module">${script}</script>`}</body></html>`
}

export function pageHTML(spec: StudyDocument): string {
  return pageDocument(studyDocument(spec))
}

// Chromium exige CORS para módulos externos e integridad SRI, incluso desde file://.
// Se autoriza sólo este par de etiquetas y se empaqueta el mismo programa como script clásico.
export function pageZIP(spec: StudyDocument): Promise<Buffer> {
  const zip = new JSZip()
  const data = studyDocument(spec)
  const nonce = () => randomBytes(18).toString('base64')
  if ('pages' in data) {
    const titles = data.pages.map(page => page.title)
    data.pages.forEach((page, index) => {
      const navigation = { title: data.title, index, titles }
      zip.file(index ? `page-${index + 1}.html` : 'index.html', pageDocument({ ...page, navigation }, nonce()))
    })
  } else zip.file('index.html', pageDocument(data, nonce()))
  zip.file('style.css', stylesheet)
  zip.file('activity.js', `(() => {
'use strict'
${script.replace(/^export (?=function )/gm, '')}
})()
`)
  return zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' })
}
