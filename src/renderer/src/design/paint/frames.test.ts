import { describe, expect, it } from 'vitest'
import { frameCount, stopMotion } from './frames'

describe('la tinta se mueve por poses', () => {
  it.each([200, 450, 700, 1100, 1400])('da todos los pasos en %d ms y se detiene en el valor exacto', (ms) => {
    const ease = stopMotion(ms)
    const poses = Array.from({ length: 121 }, (_, i) => ease(i / 120))
    expect(new Set(poses).size).toBe(frameCount(ms) + 1)
    expect(poses).toEqual([...poses].sort((a, b) => a - b))
    expect(poses[0]).toBe(0)
    expect(poses.at(-1)).toBe(1)
  })
})
