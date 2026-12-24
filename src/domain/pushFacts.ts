// Recordatorios por notificación. La app publica en la nube un resumen pequeño del día de cada
// persona (no sus registros) y una tarea programada de GitHub lo lee para enviar el aviso.
// Este archivo lo usan los dos lados, así que solo depende de lógica pura.
import type { DayTargets } from './food'
import { todayISO } from './schedule'
import { todayReminders, type Reminder } from './today'
import type { Macros } from './types'

export interface PushFacts {
  name: string
  /** Día (AAAA-MM-DD) al que corresponde lo comido. */
  date: string
  eaten: Pick<Macros, 'kcal' | 'p' | 'f' | 'c'>
  entries: number
  /** Sin metas (p. ej. cálculo oculto en la ficha) no hay avisos de comida. */
  targets?: DayTargets
  hasPlan: boolean
  lastWorkoutAt?: string
  daysPerWeek: number
}

/** Momento del día en que corre la tarea: cada uno avisa solo de lo que tiene sentido a esa hora. */
export type Slot = 'morning' | 'afternoon' | 'evening'

export function slotFor(hour: number): Slot {
  if (hour < 13) return 'morning'
  if (hour < 19) return 'afternoon'
  return 'evening'
}

const SLOT_IDS: Record<Slot, Reminder['id'][]> = {
  morning: ['train', 'log'],
  afternoon: ['log', 'protein', 'fat', 'kcal_high'],
  evening: ['train', 'log', 'protein', 'fat', 'kcal_high', 'kcal_low'],
}

/** Pendientes de hoy a partir del resumen; si el resumen es de otro día, aún no se ha comido nada. */
export function remindersFromFacts(f: PushFacts, now: Date): Reminder[] {
  const today = f.date === todayISO(now)
  return todayReminders({
    plan: f.hasPlan ? ({} as never) : null,
    workouts: f.lastWorkoutAt ? [{ planId: '', finishedAt: f.lastWorkoutAt }] : [],
    daysPerWeek: f.daysPerWeek,
    eaten: today ? { ...f.eaten, fib: 0 } : { kcal: 0, p: 0, f: 0, c: 0, fib: 0 },
    entries: today ? f.entries : 0,
    targets: f.targets,
    now,
  })
}

/** Texto de la notificación, o nada si a esta hora no hay que recordar. */
export function pushMessage(f: PushFacts, now: Date): { title: string; body: string } | undefined {
  const ids = SLOT_IDS[slotFor(now.getHours())]
  const due = remindersFromFacts(f, now).filter((r) => ids.includes(r.id))
  if (due.length === 0) return undefined
  return { title: `Hoy, ${f.name}`, body: due.slice(0, 3).map((r) => r.text).join(' · ') }
}
