import { expect, it } from 'vitest'
import { MARKED_IMAGE } from '@shared/figures'
import { pngFixture, pngChunk } from '../figures/testing'
import { checkedMarkedImage } from './markedImage'

it('conserva los píxeles sin texto oculto y rechaza archivos dañados o demasiado grandes', async () => {
  const file = pngFixture({ before: [pngChunk('tEXt', Buffer.from('note\0private'))] })
  expect(await checkedMarkedImage(new Uint8Array(file))).toEqual(pngFixture())
  for (const invalid of [null, 'file.png', file.subarray(0, -1), Buffer.alloc(MARKED_IMAGE.maxBytes + 1), pngFixture({ width: MARKED_IMAGE.maxSide + 1 })]) {
    await expect(checkedMarkedImage(invalid)).rejects.toThrow()
  }
})
