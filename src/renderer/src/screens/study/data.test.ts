import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { emptyProgress, type StudyProgress } from '@shared/schema'
import { flushProgress, patchLocalProgress, updateProgress, useStudyStore, type CourseData } from './data'

const { invoke, warn } = vi.hoisted(() => ({ invoke: vi.fn(), warn: vi.fn() }))
vi.mock('@renderer/lib/api', () => ({ api: { invoke } }))
vi.mock('@renderer/design/Toast', () => ({ toast: { action: warn } }))
vi.mock('@renderer/i18n', () => ({ default: { t: (k: string) => k } }))

const id = 'repaso'
const current = () => useStudyStore.getState().courses[id].progress
const rate = () => updateProgress(id, p => ({ ...p, xp: p.xp + 5 }), { kind: 'review', cardId: 'c', rating: 3 })
const save = (xp: number) => updateProgress(id, p => ({ ...p, xp }), { kind: 'save' })

describe('guardado del estudio', () => {
  let disk: StudyProgress
  beforeEach(() => {
    vi.useFakeTimers()
    disk = emptyProgress()
    useStudyStore.setState({ courses: { [id]: { progress: disk, demo: false } as CourseData } })
    invoke.mockReset().mockImplementation(async (method, args) => {
      if (method === 'progress.get') return disk
      if (method === 'progress.save') disk = args.progress
      if (method === 'study.reviewCard') disk = { ...disk, xp: disk.xp + 5 }
    })
  })
  afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); vi.clearAllMocks() })

  it('deshacer y volver a calificar antes de guardar sólo suma una vez', async () => {
    rate()
    save(0)
    rate()
    await flushProgress(id)
    expect(disk.xp).toBe(5)
    expect(current().xp).toBe(5)
  })

  it('espera al lote anterior y un segundo vaciado sin cambios también espera', async () => {
    let release!: () => void
    const wait = new Promise<void>(resolve => { release = resolve })
    invoke.mockImplementationOnce(async (_method, args) => { await wait; disk = args.progress })
    save(12)
    const first = flushProgress(id)
    rate()
    const second = flushProgress(id)
    let done = false
    const third = flushProgress(id).then(() => { done = true })
    await Promise.resolve()
    const calls = invoke.mock.calls.length
    const early = done
    release()
    await Promise.all([first, second, third])
    expect(calls).toBe(1)
    expect(early).toBe(false)
    expect(disk.xp).toBe(17)
    expect(current().xp).toBe(17)
  })

  it('una lectura antigua no pisa el progreso que acaba de guardar un simulacro', async () => {
    let read!: (p: StudyProgress) => void
    const old = new Promise<StudyProgress>(resolve => { read = resolve })
    invoke.mockResolvedValueOnce(undefined).mockReturnValueOnce(old)
    save(5)
    await flushProgress(id)
    patchLocalProgress(id, p => ({ ...p, xp: 20 }))
    read(emptyProgress())
    await Promise.resolve()
    expect(current().xp).toBe(20)
  })

  it('un fallo persistente ofrece un reintento manual y conserva los cambios recientes', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    invoke.mockRejectedValueOnce(new Error('write')).mockRejectedValueOnce(new Error('write'))
    save(15)
    expect(await flushProgress(id)).toBe(false)
    await vi.advanceTimersByTimeAsync(10000)
    expect(invoke).toHaveBeenCalledTimes(2)
    expect(warn).toHaveBeenCalledTimes(1)
    rate()
    warn.mock.calls[0][1].run()
    expect(await flushProgress(id)).toBe(true)
    expect(disk.xp).toBe(20)
    expect(current().xp).toBe(20)
  })

  it('conserva la copia local y reintenta sin duplicar operaciones después de un fallo de escritura', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    invoke.mockRejectedValueOnce(new Error('write')).mockRejectedValueOnce(new Error('write'))
    rate()
    const ok = await flushProgress(id)
    const kept = current().xp
    await vi.advanceTimersByTimeAsync(3500)
    expect(ok).toBe(false)
    expect(kept).toBe(5)
    expect(disk.xp).toBe(5)
    expect(invoke.mock.calls.filter(([method]) => method === 'study.reviewCard')).toHaveLength(1)
  })
})
