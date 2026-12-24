import type { DayTargets } from './food'
import type { Macros, Plan, WorkoutLog } from './types'

/**
 * Estado de un macro frente a su meta: bajo (aún falta), en la meta o alto. Pasarse de proteína
 * no es un problema, así que para la proteína «alto» cuenta como en la meta.
 */
export type MacroState = 'low' | 'ok' | 'high'

export function macroState(value: number, target: number, kind: 'kcal' | 'protein' | 'fat' | 'carbs'): MacroState {
  if (target <= 0) return 'ok'
  const pct = value / target
  if (pct > 1.1) return kind === 'protein' ? 'ok' : 'high'
  if (pct >= 0.9) return 'ok'
  return 'low'
}

export interface Reminder {
  id: 'train' | 'log' | 'protein' | 'fat' | 'kcal_high' | 'kcal_low'
  text: string
  /** A dónde lleva el recordatorio. */
  to: '/entrenar' | '/nutricion'
}

const DAY = 24 * 60 * 60 * 1000
const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()

/**
 * Lo pendiente de hoy, en el orden en que conviene atenderlo. Sirve para el número del ícono de la app
 * y para la tarjeta «Hoy» del Panel. Los avisos de comida dependen de la hora: por la mañana no se
 * reclama la proteína que se comerá en la tarde.
 */
export function todayReminders(input: {
  plan?: Plan | null
  workouts: Pick<WorkoutLog, 'planId' | 'finishedAt'>[]
  daysPerWeek: number
  eaten: Macros
  entries: number
  targets?: DayTargets
  now?: Date
}): Reminder[] {
  const now = input.now ?? new Date()
  const hour = now.getHours()
  const out: Reminder[] = []

  if (input.plan) {
    const finished = input.workouts.filter((w) => w.finishedAt).map((w) => new Date(w.finishedAt!))
    const last = finished.sort((a, b) => b.getTime() - a.getTime())[0]
    const daysSince = last ? Math.round((startOfDay(now) - startOfDay(last)) / DAY) : Infinity
    // Con 3 días por semana se entrena cada 2 días; con 4 o más, cualquier día sin sesión.
    const gap = Math.max(1, Math.floor(7 / Math.max(1, input.daysPerWeek)))
    if (daysSince >= gap) out.push({ id: 'train', text: 'Te toca entrenar hoy', to: '/entrenar' })
  }

  const t = input.targets
  if (t) {
    if (input.entries === 0) {
      if (hour >= 10) out.push({ id: 'log', text: 'Registra lo que has comido hoy', to: '/nutricion' })
    } else {
      if (input.eaten.kcal > t.kcal * 1.1) out.push({ id: 'kcal_high', text: 'Ya pasaste tus calorías del día', to: '/nutricion' })
      if (input.eaten.f > t.fatG * 1.15) out.push({ id: 'fat', text: 'Vas alto en grasa hoy', to: '/nutricion' })
      // A media tarde se espera ~la mitad de la proteína del día; en la noche, la mayor parte.
      const proteinFloor = hour >= 19 ? 0.7 : hour >= 15 ? 0.5 : 0
      if (input.eaten.p < t.proteinG * proteinFloor) {
        out.push({ id: 'protein', text: `Te faltan ${Math.round(t.proteinG - input.eaten.p)} g de proteína`, to: '/nutricion' })
      }
      if (hour >= 20 && input.eaten.kcal < t.kcal * 0.75) out.push({ id: 'kcal_low', text: 'Vas bajo en calorías hoy', to: '/nutricion' })
    }
  }
  return out
}
