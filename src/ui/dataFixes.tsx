import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect } from 'react'
import { db, fixBallastLogs } from '../db/db'

/**
 * Correcciones de datos antiguos. Se repiten cuando cambian las sesiones (también las que llegan
 * de la nube desde otro dispositivo); como son idempotentes, no tocan lo ya corregido.
 */
export function DataFixes() {
  const workouts = useLiveQuery(() => db.workouts.count(), [])
  useEffect(() => {
    if (workouts) void fixBallastLogs().catch(() => {})
  }, [workouts])
  return null
}
