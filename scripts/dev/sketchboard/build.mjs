// Run from the repository root with a checkout of gh-pages as the output directory.
// node scripts/dev/sketchboard/build.mjs /path/to/gh-pages
import { build } from 'vite'
import { resolve, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'

const source = fileURLToPath(new URL('.', import.meta.url))
const site = process.argv[2]
if (!site || !existsSync(join(site, 'clips/sketchboard.mp4')) || !existsSync(join(site, 'clips/second-try.mp4'))) {
  throw Error('Supply a GitHub Pages checkout with both films in clips/')
}
const outDir = resolve(site, 'board')
mkdirSync(outDir, { recursive: true })
await build({
  configFile: false, publicDir: false, esbuild: { jsx: 'automatic' },
  resolve: { alias: { '@renderer': resolve('src/renderer/src'), '@engine': resolve('src/engine'), '@shared': resolve('src/shared') } },
  build: {
    outDir, emptyOutDir: false, target: 'es2022',
    rollupOptions: { input: join(source, 'preview.tsx'), output: { entryFileNames: 'preview.js', manualChunks: { math: ['katex'] }, chunkFileNames: '[name].js' } }
  }
})
const notices = ['react', 'react-dom', 'scheduler', 'katex'].map(name =>
  name + '\n' + readFileSync(resolve('node_modules', name, 'LICENSE'), 'utf8'))
writeFileSync(join(outDir, 'licenses.txt'), notices.join('\n\n'))
copyFileSync(join(source, 'board.css'), join(outDir, 'board.css'))
copyFileSync(join(source, 'sketchboard.html'), join(site, 'sketchboard.html'))
