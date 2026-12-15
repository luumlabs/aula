// Lectura acotada de adjuntos y materiales del almacén local.
import { closeSync, constants, fstatSync, lstatSync, openSync, readSync, realpathSync, statSync } from 'node:fs'
import { isAbsolute, join, relative, resolve, sep } from 'node:path'
import { tr } from '@shared/ai/i18n'
import { AulaError } from '../errors'
import { SafePath } from './safePath'

export const unavailableAttachment = (): AulaError => new AulaError('attachment_unavailable', tr('No se puede recuperar uno de los adjuntos guardados. Vuelve a adjuntarlo para enviar la pregunta.', 'One of the saved attachments is unavailable. Attach it again to send your question.'))

/** Sin enlaces bajo el almacén propio, también cuando se sustituyó una carpeta completa (assets, sources o el hilo). */
export function checkedPath(path: string, root: string): void {
  try { checkComponents(path, root) } catch { throw unavailableAttachment() }
}

function checkComponents(path: string, root: string): void {
  const rel = relative(resolve(root), resolve(path))
  if (!rel || isAbsolute(rel) || rel.split(sep).some(p => p === '..')) throw unavailableAttachment()
  let current = resolve(root)
  for (const part of rel.split(sep)) {
    current = join(current, part)
    if (lstatSync(current).isSymbolicLink()) throw unavailableAttachment()
  }
  if (!SafePath.isInside(realpathSync(path), realpathSync(root))) throw unavailableAttachment()
}

/** Lee el descriptor comprobado, no vuelve a abrir una ruta tras esperar al proveedor. No acepta rutas del renderer. */
export function readStoredAttachmentFile(path: string, root: string, maxBytes = 200 * 1024 * 1024): Buffer {
  let fd: number | undefined
  try {
    checkedPath(path, root)
    fd = openSync(path, constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0))
    const opened = fstatSync(fd)
    if (!opened.isFile() || opened.size > maxBytes) throw unavailableAttachment()
    // Detecta un cambio de destino entre comprobar y abrir; el descriptor mantiene el archivo comprobado al leer.
    checkedPath(path, root)
    const named = statSync(path)
    if (opened.dev !== named.dev || opened.ino !== named.ino) throw unavailableAttachment()
    const bytes = Buffer.alloc(opened.size)
    let offset = 0
    while (offset < bytes.length) {
      const n = readSync(fd, bytes, offset, bytes.length - offset, offset)
      if (!n) throw unavailableAttachment()
      offset += n
    }
    if (fstatSync(fd).size !== opened.size) throw unavailableAttachment()
    return bytes
  } catch { throw unavailableAttachment() }
  finally { if (fd !== undefined) closeSync(fd) }
}
