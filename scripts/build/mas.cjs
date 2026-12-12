// La tienda usa el runtime mas de Electron, un contenedor privado y la firma Apple Distribution.
// Los certificados permanecen en el llavero. Nunca se escribe el perfil en el repositorio.
const { readFileSync, realpathSync } = require('node:fs')
const { load } = require('js-yaml')
const config = load(readFileSync('electron-builder.yml', 'utf8'))
const { AULA_MAS_PROFILE, AULA_MAS_OUT, AULA_MAS_BUILD } = process.env
if (!AULA_MAS_PROFILE || !/^[1-9]\d*$/.test(AULA_MAS_BUILD ?? '')) throw new Error('Set AULA_MAS_PROFILE and AULA_MAS_BUILD')
if (process.env.AULA_AUDIT_BUILD === '1') throw new Error('An audit build cannot be distributed')

config.directories.output = AULA_MAS_OUT || 'release/mas-store'
config.buildVersion = AULA_MAS_BUILD
config.publish = null
delete config.releaseInfo
config.files.push('!out/main/aula-mcp.js')
config.electronFuses.runAsNode = false
Object.assign(config.mac, {
  target: [{ target: 'mas', arch: ['universal'] }],
  hardenedRuntime: false,
  notarize: false,
  // Los paquetes de idioma son datos sellados dentro del framework, no binarios independientes.
  signIgnore: ['\\.pak$'],
  preAutoEntitlements: false,
  entitlements: 'build/entitlements.mas.plist',
  entitlementsInherit: 'build/entitlements.mas.inherit.plist',
  artifactName: 'Aula.pkg'
})
Object.assign(config.mac.extendInfo, {
  CFBundleVersion: AULA_MAS_BUILD,
  ElectronTeamID: '87BM9KFJZW',
  NSLocalNetworkUsageDescription: 'Aula connects to your own devices and local AI servers when you enable them.'
})
config.mas = { provisioningProfile: realpathSync(AULA_MAS_PROFILE), type: 'distribution' }
module.exports = config
