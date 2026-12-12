import { MARKED_IMAGE } from '@shared/figures'
import { tr } from '@shared/ai/i18n'
import { invalidArgs } from '../errors'
import { canonicalizeFigurePng } from '../figures/png'

/** Solo píxeles de una figura local. El proceso principal verifica dimensiones, CRC
 * y stream completo, y elimina chunks de texto antes de crear el adjunto del hilo. */
export async function checkedMarkedImage(value: unknown): Promise<Buffer> {
  const invalid = () => invalidArgs(tr('Imagen marcada no válida', 'Invalid marked image', '标记图片无效'))
  if (!(value instanceof Uint8Array) || value.byteLength < 24 || value.byteLength > MARKED_IMAGE.maxBytes) throw invalid()
  const bytes = Buffer.from(value)
  if (bytes.readUInt32BE(16) > MARKED_IMAGE.maxSide || bytes.readUInt32BE(20) > MARKED_IMAGE.maxSide) throw invalid()
  try { return await canonicalizeFigurePng(bytes) }
  catch { throw invalid() }
}
