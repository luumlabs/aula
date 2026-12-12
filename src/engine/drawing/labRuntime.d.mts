import type { Experiment } from '@shared/schema/lab'
export function measureLab(lab: { id: Exclude<Experiment, 'choices'>; series?: number[]; rows?: number[][] }, values: number[]): number
