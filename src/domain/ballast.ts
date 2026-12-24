// Ejercicios con el peso del cuerpo y lastre opcional (dominadas, fondos): se registra solo el
// lastre y, aparte, el peso corporal del día, para que la fuerza estimada cuente ambos.
import { getExercise } from './exercises'
import type { BodyLog, Exercise, LoggedSet, WorkoutLog } from './types'

export function usesBallast(ex: Pick<Exercise, 'ballast'>): boolean {
  return !!ex.ballast
}

/** Carga total que mueve la serie: el peso registrado más el corporal si es un ejercicio con lastre. */
export function setLoad(s: Pick<LoggedSet, 'weight' | 'bodyweight'>): number {
  return s.weight + (s.bodyweight ?? 0)
}

const fmt = (n: number) => Number(n.toFixed(2)).toString()

/** «80 kg», o en ejercicios con lastre «5 kg de lastre» / «sin lastre». */
export function loadText(ex: Pick<Exercise, 'ballast'>, kg: number): string {
  if (!usesBallast(ex)) return `${fmt(kg)} kg`
  return kg > 0 ? `${fmt(kg)} kg de lastre` : 'sin lastre'
}

/**
 * Corrige una serie antigua en la que se anotó el peso corporal como carga (p. ej. 77 kg en
 * dominadas). Si lo anotado es al menos el 80 % del peso corporal se toma como cuerpo + lastre;
 * si no, ya era lastre. Las series corregidas guardan el peso corporal, así que no se tocan de nuevo.
 */
export function fixBallastSet(s: LoggedSet, bodyweightKg: number): LoggedSet {
  if (s.bodyweight !== undefined || !(bodyweightKg > 0)) return s
  const weight = s.weight >= bodyweightKg * 0.8 ? Math.max(0, Math.round((s.weight - bodyweightKg) / 2.5) * 2.5) : s.weight
  return { ...s, weight, bodyweight: bodyweightKg }
}

/**
 * Corrige las series con lastre de una sesión. Devuelve la sesión corregida, o undefined si no había
 * nada que corregir. bodyweightOn da el peso corporal de la persona en una fecha (AAAA-MM-DD).
 */
export function fixBallastWorkout(log: WorkoutLog, bodyweightOn: (date: string) => number): WorkoutLog | undefined {
  let changed = false
  const entries = log.entries.map((e) => {
    if (!getExercise(e.exerciseId).ballast || e.sets.every((s) => s.bodyweight !== undefined)) return e
    const bw = bodyweightOn(log.startedAt.slice(0, 10))
    const sets = e.sets.map((s) => fixBallastSet(s, bw))
    if (sets.some((s, i) => s !== e.sets[i])) changed = true
    return { ...e, sets }
  })
  return changed ? { ...log, entries } : undefined
}

/** Peso corporal en una fecha: el último pesaje de ese día o anterior; si no hay, el de la ficha. */
export function bodyweightOnDate(logs: BodyLog[], profileWeight: number, date: string): number {
  let best: BodyLog | undefined
  for (const l of logs) if (l.weightKg !== undefined && l.date <= date && (!best || l.date > best.date)) best = l
  return best?.weightKg ?? profileWeight
}
