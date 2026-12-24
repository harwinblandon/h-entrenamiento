import { describe, expect, it } from 'vitest'
import { bodyweightOnDate, fixBallastSet, fixBallastWorkout, loadText, setLoad } from './ballast'
import { getExercise } from './exercises'
import { bestE1RM, recommendLoad, suggestNextSet, warmupSets } from './progression'
import type { LoggedSet, WorkoutLog } from './types'

const set = (weight: number, reps = 8, rir = 2, extra: Partial<LoggedSet> = {}): LoggedSet => ({ weight, reps, rir, pain: 0, technique: 'stable', ...extra })
const pullUp = getExercise('pull_up')

describe('dominadas y fondos con lastre', () => {
  it('son ejercicios con lastre; el press de banca no', () => {
    expect(pullUp.ballast).toBe(true)
    expect(getExercise('dips').ballast).toBe(true)
    expect(getExercise('bench_press').ballast).toBeFalsy()
  })

  it('corrige el peso corporal anotado como carga', () => {
    expect(fixBallastSet(set(77), 77)).toMatchObject({ weight: 0, bodyweight: 77 })
    expect(fixBallastSet(set(78), 77)).toMatchObject({ weight: 0, bodyweight: 77 })
    expect(fixBallastSet(set(87), 77)).toMatchObject({ weight: 10, bodyweight: 77 })
  })

  it('no toca el lastre real ni lo ya corregido', () => {
    expect(fixBallastSet(set(10), 77)).toMatchObject({ weight: 10, bodyweight: 77 })
    const done = set(5, 8, 2, { bodyweight: 70 })
    expect(fixBallastSet(done, 77)).toBe(done)
  })

  it('corrige solo las series de ejercicios con lastre en una sesión, una vez', () => {
    const log: WorkoutLog = {
      id: 'w', profileId: 'p', planId: 'x', week: 1, sessionIndex: 0, startedAt: '2026-12-01T10:00:00Z', finishedAt: '2026-12-01T11:00:00Z',
      entries: [
        { exerciseId: 'pull_up', muscle: 'back', plannedSets: 2, repRange: [6, 10], rirTarget: [2, 2], restSec: 120, sets: [set(77), set(77)] },
        { exerciseId: 'bench_press', muscle: 'chest', plannedSets: 1, repRange: [6, 10], rirTarget: [2, 2], restSec: 120, sets: [set(80)] },
      ],
    } as WorkoutLog
    const fixed = fixBallastWorkout(log, () => 77)!
    expect(fixed.entries[0].sets.map((s) => s.weight)).toEqual([0, 0])
    expect(fixed.entries[1].sets[0]).toEqual(set(80))
    expect(fixBallastWorkout(fixed, () => 77)).toBeUndefined()
  })

  it('usa el pesaje de esa fecha o anterior', () => {
    const logs = [
      { id: 'a', profileId: 'p', date: '2026-11-01', weightKg: 80 },
      { id: 'b', profileId: 'p', date: '2026-12-10', weightKg: 76 },
    ]
    expect(bodyweightOnDate(logs, 77, '2026-12-01')).toBe(80)
    expect(bodyweightOnDate(logs, 77, '2026-10-01')).toBe(77)
  })

  it('la fuerza estimada cuenta el peso corporal más el lastre', () => {
    expect(setLoad(set(10, 8, 2, { bodyweight: 77 }))).toBe(87)
    expect(bestE1RM([set(0, 8, 2, { bodyweight: 77 })])).toBeGreaterThan(77)
  })

  it('los mensajes hablan de lastre y no de kilos de carga', () => {
    expect(loadText(pullUp, 0)).toBe('sin lastre')
    expect(loadText(pullUp, 5)).toBe('5 kg de lastre')
    expect(suggestNextSet(set(0, 10, 2, { bodyweight: 77 }), [6, 10], [2, 2], pullUp).message).toContain('sin lastre')
    expect(suggestNextSet(set(0, 4, 2, { bodyweight: 77 }), [6, 10], [2, 2], pullUp).message).toContain('banda de asistencia')
    expect(recommendLoad(undefined, [6, 10], [3, 3], pullUp).reason).toContain('sin lastre')
    expect(warmupSets(0, pullUp, true)).toEqual([])
  })
})
