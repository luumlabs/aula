import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { decodeBlock, type BlockOf } from '@shared/schema/blocks'
import { decodeCardFigure } from '@shared/schema/cards'
import { makeBlockContext } from '../../types'
import DrawingBlock from '../DrawingBlock'
import LabeledBlock from '../LabeledBlock'
import { CardFigureView } from './CardFigureView'

const hidden = 'LEFT-HANDED-ANSWER'
const invalid = 'F[C@](F)(Cl)Br'
const drawing = { width: 220, height: 120, title: hidden, caption: hidden, items: [{ kind: 'molecule', x: 10, y: 10, w: 200, h: 100, smiles: invalid, name: hidden, label: hidden }] }
const figure = { alt: hidden, title: hidden, caption: hidden, drawing, target: 'p', parts: [{ id: 'p', x: 0.6, y: 0.5, name: hidden }] }
const ctx = makeBlockContext(null, 'en', { mode: 'print', inPrompt: true })

describe('unverified stereochemistry in embedded exam prompts', () => {
  it('omits the original notation, identities, metadata and marked tutor names', () => {
    const regular = decodeBlock({ id: 'd', type: 'drawing', ...drawing }) as BlockOf<'drawing'>
    const labeled = decodeBlock({ id: 'l', type: 'labeled', ...figure }) as BlockOf<'labeled'>
    const views = [
      <DrawingBlock block={regular} ctx={ctx} />,
      <LabeledBlock block={labeled} ctx={ctx} />,
      <CardFigureView figure={decodeCardFigure(figure)!} assetUrl={() => ''} print />
    ]
    for (const view of views) {
      const html = renderToStaticMarkup(view)
      expect(html).not.toContain(hidden)
      expect(html).not.toContain(invalid)
      expect(html).not.toContain('data-ask-label')
    }
  })
})
