import { describe, expect, it } from 'vitest'
import type { HomeEvent, HomePlanItem } from '../ipc/home'
import { DEMO_MATH_COURSE_ID } from '../samples'
import { studyWindows } from './studyWindows'

const at = (h: number, m = 0) => Date.UTC(2026, 9, 12, h, m)
const iso = (h: number, m = 0) => new Date(at(h, m)).toISOString()
const item = (id: string, minutes = 20): HomePlanItem => ({
  courseId: id, id, minutes, courseTitle: id, kind: 'cards', icon: 'math', hue: 0.2, title: id, detail: ''
})
const busy = (start: string, end: string): HomeEvent => ({ id: start, title: 'Class', kind: 'class', start, end })
const home = { today: { minutesGoal: 45, minutesDone: 10, itemsTotal: 2, itemsDone: 0 }, exams: [], plan: [item('A'), item('B')] }
const quiet = { enabled: true, from: '22:30', to: '07:30' }

describe('study windows', () => {
  it('combines overlapping events, ignores short gaps and never splits a lesson', () => {
    const events = [busy(iso(9, 50), iso(10, 40)), busy(iso(9), iso(10)), busy(iso(11, 15), iso(12))]
    const slots = studyWindows(home, events, at(8, 44), 'UTC', quiet)
    expect(slots).toEqual([
      { start: iso(10, 40), end: iso(11), itemId: 'A', reason: 'review', before: 'Class' },
      { start: iso(12), end: iso(12, 20), itemId: 'A', reason: 'review' }
    ])
  })

  it('respects quiet hours across midnight, custom daytime breaks and the actual local day', () => {
    expect(studyWindows(home, [], at(4), 'UTC', quiet)[0].start).toBe(iso(7, 30))
    expect(studyWindows(home, [], at(22, 11), 'UTC', quiet)).toEqual([])
    expect(studyWindows(home, [], at(22, 11), 'America/New_York', quiet)[0].start).toBe(iso(22, 11))
    expect(studyWindows(home, [], at(12, 51), 'UTC', { ...quiet, from: '13:00', to: '14:30' })[0].start).toBe(iso(14, 30))
  })

  it('prioritizes an upcoming exam, but never suggests a duplicate reservation or a sample course', () => {
    const exam: HomeEvent = { ...busy(iso(14), iso(16)), kind: 'exam', courseId: 'B' }
    expect(studyWindows(home, [exam], at(8), 'UTC', quiet)[0]).toMatchObject({ itemId: 'B', reason: 'exam' })
    const booked: HomeEvent = { ...busy(iso(10), iso(11)), kind: 'study', courseId: 'B' }
    expect(studyWindows(home, [booked, exam], at(8), 'UTC', quiet).every(s => s.itemId === 'A')).toBe(true)
    expect(studyWindows({ ...home, plan: [item(DEMO_MATH_COURSE_ID), { ...item('A'), done: true }] }, [], at(8), 'UTC', quiet)).toEqual([])
    expect(studyWindows({ ...home, today: { ...home.today, minutesDone: 45 } }, [], at(8), 'UTC', quiet)).toEqual([])
  })

  it('distinguishes all-day events from due dates, skips completed blocks and rounds to the next minute', () => {
    const day = { ...busy(iso(0), iso(24)), allDay: true }
    expect(studyWindows(home, [day], at(10), 'UTC', quiet)).toEqual([])
    expect(studyWindows(home, [{ ...day, kind: 'assignment' }, { ...day, done: true }], at(10) + 1, 'UTC', quiet)[0].start).toBe(iso(10, 1))
  })
})
