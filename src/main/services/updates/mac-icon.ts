// El Dock conserva una copia del icono de las aplicaciones fijadas incluso después de cerrar.
// Se actualiza el registro de ESTA copia al arrancar la nueva versión, nunca el plist del Dock.
import { execFile } from 'node:child_process'
import { stat, utimes } from 'node:fs/promises'
import { join } from 'node:path'
import { promisify } from 'node:util'
import { readJSON, writeJSONAtomic } from '../fs'
import { appBundleOf } from './mac-install'

const register = '/System/Library/Frameworks/CoreServices.framework/Frameworks/LaunchServices.framework/Support/lsregister'
const exec = promisify(execFile)

type Refresh = {
  execPath: string
  dataRoot: string
  version: string
  registerApp?: (bundle: string) => Promise<unknown>
  setLegacyIcon?: (path: string) => void
}

/** También cubre actualizaciones desde versiones que aún no conocen este mecanismo y copias del DMG.
 * Una aplicación de solo lectura se puede registrar. Si falla Launch Services se reintenta en el próximo arranque. */
export async function refreshMacIcon(opts: Refresh): Promise<boolean> {
  const target = appBundleOf(opts.execPath)
  if (!target || target.includes('/AppTranslocation/') || target.startsWith('/Volumes/')) return false
  const marker = join(opts.dataRoot, 'Updates', 'mac-icon.json')
  const info = await stat(target)
  const key = JSON.stringify([opts.version, target, info.dev, info.ino])
  if (readJSON<{ key: string }>(marker)?.key === key) return false

  // En sistemas sin Icon Composer, actualizar también la imagen de la app en ejecución.
  // En macOS 26+ se deja que el sistema elija la variante clara, oscura o tintada.
  opts.setLegacyIcon?.(join(target, 'Contents', 'Resources', 'AulaWatercolor.icns'))
  // Notificar el reemplazo tocando solo el directorio exterior. Nunca el contenido firmado.
  await utimes(target, info.atime, new Date()).catch(() => undefined)
  const registerApp = opts.registerApp ?? ((path: string) => exec(register, ['-f', path], { timeout: 5000, maxBuffer: 64 * 1024 }))
  await registerApp(target)
  writeJSONAtomic(marker, { key })
  return true
}
