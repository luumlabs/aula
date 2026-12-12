import { afterEach, describe, expect, it, vi } from 'vitest'
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { refreshMacIcon } from './mac-icon'

const dirs: string[] = []
afterEach(() => { for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true }) })

// En Windows no existen los paquetes .app y appBundleOf reconoce rutas POSIX.
describe.skipIf(process.platform === 'win32')('actualizar el icono fijado de Aula', () => {
  function fixture() {
    const dataRoot = mkdtempSync(join(tmpdir(), 'aula-icon-'))
    dirs.push(dataRoot)
    const bundle = join(dataRoot, "L'école de Ana.app")
    const execPath = join(bundle, 'Contents', 'MacOS', 'Aula')
    mkdirSync(join(bundle, 'Contents', 'MacOS'), { recursive: true })
    writeFileSync(execPath, 'intacto')
    const registerApp = vi.fn(async (_path: string) => {})
    return { dataRoot, bundle, execPath, version: '0.3.0', registerApp }
  }

  it('registra únicamente la app instalada una vez por versión y respeta sus recursos firmados', async () => {
    const o = fixture()
    const setLegacyIcon = vi.fn()
    expect(await refreshMacIcon({ ...o, setLegacyIcon })).toBe(true)
    expect(await refreshMacIcon({ ...o, setLegacyIcon })).toBe(false)
    expect(setLegacyIcon).toHaveBeenCalledExactlyOnceWith(join(o.bundle, 'Contents', 'Resources', 'AulaWatercolor.icns'))
    expect(o.registerApp).toHaveBeenCalledExactlyOnceWith(o.bundle)
    expect(await refreshMacIcon({ ...o, version: '0.3.1' })).toBe(true)
    expect(o.registerApp).toHaveBeenCalledTimes(2)
    expect(readFileSync(o.execPath, 'utf8')).toBe('intacto')
  })

  it('reintenta tras un fallo y nunca registra una imagen de disco o una copia aislada', async () => {
    const o = fixture()
    for (const execPath of ['/Volumes/Aula/Aula.app/Contents/MacOS/Aula', '/a/AppTranslocation/Aula.app/Contents/MacOS/Aula', '/bin/aula']) {
      expect(await refreshMacIcon({ ...o, execPath })).toBe(false)
    }
    expect(o.registerApp).not.toHaveBeenCalled()
    o.registerApp.mockRejectedValueOnce(new Error('offline'))
    await expect(refreshMacIcon(o)).rejects.toThrow('offline')
    expect(await refreshMacIcon(o)).toBe(true)
  })
})
