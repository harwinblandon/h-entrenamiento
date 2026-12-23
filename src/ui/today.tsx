import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useState } from 'react'
import { activePlan, db } from '../db/db'
import { totals, ZERO, type DayTargets } from '../domain/food'
import { computeNutrition } from '../domain/nutrition'
import { todayISO, weightStatus } from '../domain/schedule'
import { todayReminders, type Reminder } from '../domain/today'
import type { Macros, Profile } from '../domain/types'
import { useActiveProfile } from './activeProfile'

/** Fuerza un nuevo cálculo cada pocos minutos: los recordatorios dependen de la hora del día. */
function useClock(ms = 5 * 60 * 1000) {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), ms)
    const onVisible = () => document.visibilityState === 'visible' && setNow(new Date())
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      clearInterval(id)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [ms])
  return now
}

export interface TodayState {
  loaded: boolean
  targets?: DayTargets
  eaten: Macros
  entries: number
  reminders: Reminder[]
}

/** Lo comido hoy, las metas y lo que falta por hacer, para la persona activa. */
export function useToday(profile?: Profile): TodayState {
  const now = useClock()
  const date = todayISO(now)
  const id = profile?.id
  const plan = useLiveQuery(async () => (id ? ((await activePlan(id)) ?? null) : null), [id])
  const workouts = useLiveQuery(() => (id ? db.workouts.where('profileId').equals(id).toArray() : []), [id])
  const bodyLogs = useLiveQuery(() => (id ? db.bodyLogs.where('profileId').equals(id).toArray() : []), [id])
  const foodLogs = useLiveQuery(() => (id ? db.foodLogs.where('[profileId+date]').equals([id, date]).toArray() : []), [id, date])

  if (!profile || plan === undefined || !workouts || !bodyLogs || !foodLogs) {
    return { loaded: false, eaten: ZERO, entries: 0, reminders: [] }
  }
  const n = computeNutrition(profile, weightStatus(bodyLogs, profile.weightKg).weightKg)
  const targets = n.hidden ? undefined : { kcal: n.targetKcal, proteinG: n.proteinG, fatG: n.fatG, carbsG: n.carbsG }
  const eaten = totals(foodLogs)
  const reminders = todayReminders({
    plan,
    workouts,
    daysPerWeek: profile.daysPerWeek,
    eaten,
    entries: foodLogs.length,
    targets,
    now,
  })
  return { loaded: true, targets, eaten, entries: foodLogs.length, reminders }
}

// --- Número en el ícono de la app ----------------------------------------------------------------------

/** Evento para volver a poner el número después de conceder el permiso. */
export const BADGE_REFRESH = 'app-badge-refresh'

type BadgeNavigator = Navigator & { setAppBadge?: (n?: number) => Promise<void>; clearAppBadge?: () => Promise<void> }

export function badgeSupported(): boolean {
  return typeof navigator !== 'undefined' && 'setAppBadge' in navigator
}

/** iPhone y Android solo muestran el número si la persona permitió las notificaciones de la app. */
export function badgePermission(): NotificationPermission | 'unsupported' {
  return typeof Notification === 'undefined' ? 'unsupported' : Notification.permission
}

function setBadge(count: number) {
  const nav = navigator as BadgeNavigator
  if (!nav.setAppBadge) return
  const p = count > 0 ? nav.setAppBadge(count) : nav.clearAppBadge?.()
  p?.catch(() => {
    // Sin permiso o sin soporte: no hay número, la app funciona igual.
  })
}

/**
 * Mantiene el número del ícono con los pendientes de hoy. Se actualiza al abrir la app, con cada
 * registro y al salir de ella; sin un servidor de notificaciones no cambia mientras está cerrada.
 */
export function AppBadge() {
  const { active, isLocked } = useActiveProfile()
  const today = useToday(active && !isLocked(active) ? active : undefined)
  const count = today.reminders.length
  const [refresh, setRefresh] = useState(0)
  useEffect(() => {
    const bump = () => setRefresh((n) => n + 1)
    window.addEventListener(BADGE_REFRESH, bump)
    return () => window.removeEventListener(BADGE_REFRESH, bump)
  }, [])
  useEffect(() => {
    if (!today.loaded || !badgeSupported()) return
    setBadge(count)
  }, [today.loaded, count, refresh])
  return null
}
