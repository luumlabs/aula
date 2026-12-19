/** Contrato cerrado entre la pizarra, el servidor y el modelo. Texto plano y pasos, sin HTML ni herramientas. */
export type InkTask = 'hint' | 'solve' | 'map' | 'read'
export interface InkModel { id: string; label: string; recipient?: string; vision: boolean }
export interface InkRequest {
  target: string
  png?: string
  unit?: number
  task?: InkTask
  question?: string
  language?: string
}
export interface InkStep {
  title: string
  detail: string
  formula?: string
}
export interface InkExplanation {
  reading: string
  steps: InkStep[]
}
export type InkReply = { status: 'ok'; formula: string } | { status: 'work'; work: InkExplanation } | { status: 'noVision' | 'unclear' }
