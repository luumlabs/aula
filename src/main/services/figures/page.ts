import { createHash, randomBytes } from 'node:crypto'
import JSZip from 'jszip'
import type { StudyPageSpec } from '@shared/figures'
import { studyPage } from '@engine/drawing/studyPage'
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

function pageDocument(spec: StudyPageSpec, nonce?: string): string {
  const page = studyPage(spec)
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

export function pageHTML(spec: StudyPageSpec): string {
  return pageDocument(spec)
}

// Chromium exige CORS para módulos externos e integridad SRI, incluso desde file://.
// Se autoriza sólo este par de etiquetas y se empaqueta el mismo programa como script clásico.
export function pageZIP(spec: StudyPageSpec): Promise<Buffer> {
  const zip = new JSZip()
  zip.file('index.html', pageDocument(spec, randomBytes(18).toString('base64')))
  zip.file('style.css', stylesheet)
  zip.file('activity.js', `(() => {
'use strict'
${script.replace(/^export (?=function )/gm, '')}
})()
`)
  return zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' })
}
