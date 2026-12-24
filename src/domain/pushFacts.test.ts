import { describe, expect, it } from 'vitest'
import { pushMessage, slotFor, type PushFacts } from './pushFacts'

const at = (h: number) => new Date(2026, 11, 24, h, 0)
const base: PushFacts = {
  name: 'Ana',
  date: '2026-12-24',
  eaten: { kcal: 0, p: 0, f: 0, c: 0 },
  entries: 0,
  targets: { kcal: 2000, proteinG: 120, fatG: 60, carbsG: 240 },
  hasPlan: true,
  lastWorkoutAt: '2026-12-20T18:00:00',
  daysPerWeek: 3,
}

describe('notificaciones de recordatorio', () => {
  it('reparte el día en mañana, tarde y noche', () => {
    expect(slotFor(10)).toBe('morning')
    expect(slotFor(17)).toBe('afternoon')
    expect(slotFor(20)).toBe('evening')
  })

  it('en la mañana recuerda entrenar y registrar', () => {
    const m = pushMessage(base, at(10))!
    expect(m.title).toBe('Hoy, Ana')
    expect(m.body).toContain('entrenar')
    expect(m.body).toContain('Registra')
  })

  it('en la tarde avisa de la proteína baja, no del entrenamiento', () => {
    const m = pushMessage({ ...base, entries: 3, eaten: { kcal: 900, p: 40, f: 30, c: 100 } }, at(17))!
    expect(m.body).toContain('proteína')
    expect(m.body).not.toContain('entrenar')
  })

  it('un resumen de ayer cuenta como día sin registros', () => {
    const m = pushMessage({ ...base, date: '2026-12-23', entries: 5, eaten: { kcal: 2000, p: 120, f: 60, c: 240 } }, at(10))!
    expect(m.body).toContain('Registra')
  })

  it('no envía nada si todo va bien', () => {
    const fine: PushFacts = { ...base, lastWorkoutAt: '2026-12-24T07:00:00', entries: 4, eaten: { kcal: 1900, p: 118, f: 55, c: 230 } }
    expect(pushMessage(fine, at(20))).toBeUndefined()
  })

  it('sin metas (cálculo oculto) no recuerda comidas', () => {
    expect(pushMessage({ ...base, targets: undefined, hasPlan: false }, at(10))).toBeUndefined()
  })
})
