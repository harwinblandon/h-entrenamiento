import { describe, expect, it } from 'vitest'
import { macroState, todayReminders } from './today'
import type { Plan } from './types'

const targets = { kcal: 2000, proteinG: 120, fatG: 60, carbsG: 230 }
const plan = { id: 'p' } as Plan
const at = (iso: string) => new Date(iso)
const none = { kcal: 0, p: 0, f: 0, c: 0, fib: 0 }

describe('estado de los macros', () => {
  it('distingue bajo, en la meta y alto; pasarse de proteína está bien', () => {
    expect(macroState(50, 120, 'protein')).toBe('low')
    expect(macroState(115, 120, 'protein')).toBe('ok')
    expect(macroState(160, 120, 'protein')).toBe('ok')
    expect(macroState(80, 60, 'fat')).toBe('high')
  })
})

describe('recordatorios del día', () => {
  it('pide entrenar según los días por semana', () => {
    const base = { plan, eaten: none, entries: 0, daysPerWeek: 3 }
    const yesterday = [{ planId: 'p', finishedAt: '2026-12-22T18:00:00' }]
    expect(todayReminders({ ...base, workouts: yesterday, now: at('2026-12-23T09:00:00') }).map((r) => r.id)).not.toContain('train')
    const twoDays = [{ planId: 'p', finishedAt: '2026-12-21T18:00:00' }]
    expect(todayReminders({ ...base, workouts: twoDays, now: at('2026-12-23T09:00:00') }).map((r) => r.id)).toContain('train')
    expect(todayReminders({ ...base, workouts: [], now: at('2026-12-23T09:00:00') }).map((r) => r.id)).toContain('train')
  })

  it('no reclama la proteína por la mañana, pero sí en la tarde', () => {
    const base = { workouts: [], daysPerWeek: 3, eaten: { kcal: 600, p: 30, f: 20, c: 70, fib: 5 }, entries: 3, targets }
    expect(todayReminders({ ...base, now: at('2026-12-23T11:00:00') })).toEqual([])
    expect(todayReminders({ ...base, now: at('2026-12-23T18:00:00') }).map((r) => r.id)).toEqual(['protein'])
  })

  it('a las 3 p. m. exige la mitad de la proteína y en la noche el 70 %', () => {
    const base = { workouts: [], daysPerWeek: 3, entries: 3, targets }
    const ids = (p: number, time: string) => todayReminders({ ...base, eaten: { kcal: 1000, p, f: 30, c: 100, fib: 5 }, now: at(time) }).map((r) => r.id)
    expect(ids(65, '2026-12-23T15:00:00')).toEqual([])
    expect(ids(55, '2026-12-23T15:00:00')).toEqual(['protein'])
    expect(ids(75, '2026-12-23T20:00:00')).toContain('protein')
  })

  it('avisa si no hay nada registrado o si se pasó en grasa o calorías', () => {
    expect(todayReminders({ workouts: [], daysPerWeek: 3, eaten: none, entries: 0, targets, now: at('2026-12-23T12:00:00') }).map((r) => r.id)).toEqual(['log'])
    const over = { kcal: 2300, p: 130, f: 80, c: 230, fib: 20 }
    expect(todayReminders({ workouts: [], daysPerWeek: 3, eaten: over, entries: 6, targets, now: at('2026-12-23T21:00:00') }).map((r) => r.id)).toEqual([
      'kcal_high',
      'fat',
    ])
  })
})
