/** Pequeño número de poses con un final exacto. Sirve para Motion, máscaras WAAPI y sectores SVG. */
export function frameCount(ms: number): number {
  return Math.max(2, Math.min(16, Math.round(ms / 115)))
}

export function stopMotion(ms: number): (t: number) => number {
  const n = frameCount(ms)
  return (t) => Math.min(1, Math.max(0, Math.floor(t * n + 0.5) / n))
}
