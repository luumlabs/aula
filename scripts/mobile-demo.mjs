// La demo compartida de iOS y Android lleva su propia copia de la interfaz.
// Comprobar los bytes evita aceptar una grabación antigua por su fecha de modificación.
import { execFileSync } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, readdirSync, renameSync, rmSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { pathToFileURL } from 'node:url'

export function matchesRenderer(demo, assets) {
  if (!existsSync(demo)) return false
  const bytes = readFileSync(demo)
  if (bytes.length < 14 || bytes.toString('ascii', 0, 10) !== 'AULADEMO1\n') return false
  const base = 14 + bytes.readUInt32BE(10)
  if (base > bytes.length) return false
  let files
  try { files = JSON.parse(bytes.toString('utf8', 14, base)).files } catch { return false }
  if (!files?.['/']) return false
  const names = readdirSync(assets).filter(name => !/\.(ttf|woff|map)$/.test(name))
  return names.length > 0 && names.every(name => {
    const pos = files['/assets/' + name]
    if (!Array.isArray(pos)) return false
    const [start, length] = pos
    if (!Number.isSafeInteger(start) || !Number.isSafeInteger(length) || start < 0 || length < 0 || start + length > bytes.length - base) return false
    return bytes.subarray(base + start, base + start + length).equals(readFileSync(join(assets, name)))
  })
}

export function refreshDemo(demo, assets, record) {
  if (matchesRenderer(demo, assets)) return
  const dir = mkdtempSync(join(dirname(demo), '.aula-demo-'))
  try {
    const next = join(dir, 'Demo.aulademo')
    record(next)
    if (!matchesRenderer(next, assets)) throw new Error('La grabación no incluye la interfaz actual. Se conserva la demostración anterior.')
    renameSync(next, demo)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  refreshDemo('native/ios/Aula/Demo.aulademo', 'out/renderer/assets', out => {
    execFileSync(process.execPath, ['scripts/dev/ios-demo.mjs', '--out', out], { stdio: 'inherit' })
  })
}
