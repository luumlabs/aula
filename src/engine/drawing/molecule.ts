// An embedded molecule is a view of the same ChemKit depiction used by the structure block.
import { parseStructure, SMILES_MAX_LENGTH } from '../chem/smiles'
import { depictStructure, type Depiction } from '../chem/structure-depict'
import { layoutStructure } from '../chem/structure-layout'
import type { DrawItem } from '@shared/schema/common'
import { circlePath, fmt } from './geometry'
import type { DrawShape } from './shapes'

type Result = { depiction: Depiction; error?: undefined } | { depiction?: undefined; error: string }
const recent = new Map<string, Result>()

export function drawingMolecule(input?: string): Result {
  const source = input?.trim()
  if (!source || source.length > SMILES_MAX_LENGTH) return { error: `Use one SMILES string or library name (1–${SMILES_MAX_LENGTH} characters).` }
  const hit = recent.get(source)
  if (hit) return hit
  let result: Result
  try {
    const { molecule, species } = parseStructure(source)
    if (species || molecule.source.includes('.')) result = { error: 'Use a single connected molecule. Use a structure block for a reaction or mixture.' }
    else if (molecule.atoms.some(a => a.chirality)) result = { error: 'Tetrahedral stereochemistry cannot be displayed in a molecule drawing.' }
    else result = { depiction: depictStructure(molecule, layoutStructure(molecule), { style: 'skeletal' }) }
  } catch (error) {
    result = { error: error instanceof Error ? error.message : 'Invalid molecule.' }
  }
  if (recent.size >= 64) recent.delete(recent.keys().next().value!)
  recent.set(source, result)
  return result
}

export function moleculeShape(item: DrawItem): DrawShape {
  const shape: DrawShape = { paths: [], heads: [], labels: [], outline: [], closed: false }
  const { x, y, w, h } = item
  if (x === undefined || y === undefined || w === undefined || h === undefined ||
    ![x, y, w, h].every(n => Number.isFinite(n) && Math.abs(n) <= 1e5) || w <= 0 || h <= 0) return shape
  const { depiction } = drawingMolecule(item.smiles)
  if (!depiction) return shape
  const b = depiction.bounds
  const scale = Math.min(w / b.w, h / b.h)
  const cx = x + w / 2, cy = y + h / 2
  const tx = (n: number) => cx + (n - b.x - b.w / 2) * scale
  const ty = (n: number) => cy + (n - b.y - b.h / 2) * scale
  const pen = { stroke: item.stroke, width: 1.6 * scale, dashed: false, crisp: true }
  for (const bond of depiction.bonds) for (const [x1, y1, x2, y2] of bond.segments) {
    shape.paths.push({ ...pen, d: `M${fmt(tx(x1))} ${fmt(ty(y1))}L${fmt(tx(x2))} ${fmt(ty(y2))}` })
  }
  for (const circle of depiction.circles) shape.paths.push({ ...pen, d: circlePath(tx(circle.cx), ty(circle.cy), circle.r * scale) })
  for (const label of depiction.labels) for (const part of label.parts) {
    // Drawing labels are vertically centred; ChemKit positions glyphs on the alphabetic baseline.
    shape.labels.push({ x: tx(part.x), y: ty(part.y - 0.34 * part.size), text: part.text, size: part.size * scale, canvasSize: true, anchor: 'left', color: item.stroke })
  }
  shape.center = [cx, cy]
  shape.around = { x: tx(b.x), y: ty(b.y), w: b.w * scale, h: b.h * scale }
  if (item.label) shape.auto = { text: item.label.slice(0, 500), size: Math.min(64, Math.max(6, item.size ?? 13)) }
  return shape
}
