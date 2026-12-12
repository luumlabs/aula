// Actualizaciones de la app (ver ../updates.ts).
import { macAppStore } from '@shared/distribution'
import { handle } from '../rpc'
import { checkForUpdates, installUpdate, openDownloadPage, startUpdates, updateState } from '../updates'

export function register(): void {
  handle('updates.state', () => updateState())
  if (macAppStore) return
  handle('updates.check', () => checkForUpdates(true))
  handle('updates.install', () => installUpdate())
  handle('updates.openDownloadPage', () => openDownloadPage())
  startUpdates()
}
