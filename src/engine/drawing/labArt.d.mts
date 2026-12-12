import type { Experiment } from '@shared/schema/lab'
export function dragTarget(id: Experiment, x: number, y: number, values: number[]): Experiment | 'panel'
export function valuesAtPoint(id: Experiment | 'panel', x: number, y: number, previous: number[]): number[]
