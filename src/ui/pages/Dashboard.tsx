import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { activePlan, db } from '../../db/db'
import { EXPERIENCE_LABELS, GOAL_LABELS } from '../../domain/labels'
import { computeNutrition } from '../../domain/nutrition'
import { evaluateSafety } from '../../domain/safety'
import { activitySummary, nextSession, todayISO, WEEKLY_ACTIVITY_GOAL, WEIGHINS_TO_CONFIRM, weightStatus, weightTrend } from '../../domain/schedule'
import type { BodyLog, Plan, Profile, WorkoutLog } from '../../domain/types'
import { APP_NAME, LOGO_URL } from '../../brand'
import { useActiveProfile } from '../activeProfile'
import { useSync } from '../sync'
import { BackupReminder } from '../components/BackupReminder'
import { Info } from '../components/Info'
import { CycleComplete } from '../components/CycleComplete'
import { PlanChangesAlert } from '../components/PlanChangesAlert'

interface Step {
  done: boolean
  title: string
  detail: string
  to: string
  action: string
}

function FirstSteps({ profile, plan, workouts, logs }: { profile: Profile; plan: Plan | null; workouts: WorkoutLog[]; logs: BodyLog[] }) {
  const ws = weightStatus(logs, profile.weightKg)
  const steps: Step[] = [
    {
      done: profile.updatedAt !== profile.createdAt,
      title: 'Revisa tu ficha',
      detail: 'Nombre, prioridades, días, duración de la sesión y series que venías haciendo.',
      to: `/personas/${profile.id}`,
      action: 'Editar ficha',
    },
    {
      done: plan !== null,
      title: 'Genera tu mesociclo',
      detail: 'El plan no depende del peso: puedes generarlo ya.',
      to: '/plan',
      action: 'Ir al plan',
    },
    {
      done: ws.confirmed,
      title: 'Confirma tu peso',
      detail: `Pésate en ayunas al menos ${WEIGHINS_TO_CONFIRM} días esta semana (${ws.recentCount}/${WEIGHINS_TO_CONFIRM}). Ajusta la nutrición.`,
      to: '#peso',
      action: 'Registrar abajo',
    },
    {
      done: profile.status === 'active',
      title: 'Completa la semana de calibración',
      detail: plan
        ? `Encuentra tus cargas a ~3 repeticiones en reserva (${workouts.filter((w) => w.planId === plan.id && w.finishedAt && w.week === 1).length}/${plan.sessions.length} sesiones).`
        : 'Encuentra tus cargas a ~3 repeticiones en reserva.',
      to: '/entrenar',
      action: 'Entrenar',
    },
  ]
  if (steps.every((s) => s.done)) return null
  const doneCount = steps.filter((s) => s.done).length

  return (
    <div className="card stack-sm">
      <div className="spread">
        <h2 style={{ margin: 0 }}>Primeros pasos</h2>
        <span className="badge accent">
          {doneCount}/{steps.length}
        </span>
      </div>
      <div className="steps">
        {steps.map((s, i) => (
          <div className={`step ${s.done ? 'done' : ''}`} key={s.title}>
            <span className="step-mark">{s.done ? '✓' : i + 1}</span>
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: 600 }}>{s.title}</div>
              <small>{s.detail}</small>
            </div>
            {!s.done &&
              (s.to.startsWith('#') ? (
                <a className="btn small" href={s.to} onClick={(e) => { e.preventDefault(); document.getElementById(s.to.slice(1))?.scrollIntoView({ behavior: 'smooth' }) }}>
                  {s.action}
                </a>
              ) : (
                <Link className="btn small" to={s.to}>
                  {s.action}
                </Link>
              ))}
          </div>
        ))}
      </div>
    </div>
  )
}

/** Caminata, cardio y pasos del día, con la semana frente a las recomendaciones (OMS y estudios de pasos). */
function ActivityCard({ profile, logs }: { profile: Profile; logs: BodyLog[] }) {
  const today = todayISO()
  const todays = logs.find((l) => l.date === today)
  // Mientras no se escriba nada, los campos muestran lo ya registrado hoy (también si llega de otro dispositivo).
  const [typedMinutes, setMinutes] = useState<string>()
  const [typedSteps, setSteps] = useState<string>()
  const minutes = typedMinutes ?? todays?.activityMinutes?.toString() ?? ''
  const steps = typedSteps ?? todays?.steps?.toString() ?? ''
  const s = activitySummary(logs, profile.age)
  const pct = Math.min(100, Math.round((s.minutes / WEEKLY_ACTIVITY_GOAL) * 100))

  async function save() {
    await db.bodyLogs.put({
      ...todays,
      id: todays?.id ?? crypto.randomUUID(),
      profileId: profile.id,
      date: today,
      activityMinutes: minutes === '' ? undefined : Number(minutes),
      steps: steps === '' ? undefined : Number(steps),
    })
  }

  return (
    <div className="card stack-sm" id="actividad">
      <h2>Actividad de la semana</h2>
      <div className="stat">
        <span className="label">Caminata y cardio · últimos 7 días</span>
        <span className="value">
          {s.minutes} / {WEEKLY_ACTIVITY_GOAL} min
        </span>
      </div>
      <div className="bar" title={`${pct} % de la meta semanal`}>
        <span style={{ width: `${pct}%` }} />
      </div>
      <small>
        {s.minutes >= WEEKLY_ACTIVITY_GOAL ? 'Meta semanal cumplida.' : `Te faltan ${WEEKLY_ACTIVITY_GOAL - s.minutes} min.`}
        <Info title="Actividad semanal">
          <p>La OMS recomienda al menos {WEEKLY_ACTIVITY_GOAL} min a la semana de actividad moderada; hasta 300 min siguen sumando beneficios.</p>
          <p>Moderada es caminar a paso ligero: puedes hablar, pero no cantar. Por ejemplo, caminatas de 30 min.</p>
        </Info>
      </small>
      <div className="stat">
        <span className="label">Pasos · promedio de la semana</span>
        <span className="value">{s.stepsAvg !== undefined ? s.stepsAvg.toLocaleString('es') : '—'}</span>
        <span className="sub">Meta orientativa: {s.stepsGoal.toLocaleString('es')} pasos al día</span>
      </div>
      <div className="grid-tight">
        <label className="field">
          Minutos de hoy
          <input type="number" inputMode="numeric" min={0} value={minutes} onChange={(e) => setMinutes(e.target.value)} />
        </label>
        <label className="field">
          Pasos de hoy
          <input type="number" inputMode="numeric" min={0} step={100} value={steps} onChange={(e) => setSteps(e.target.value)} />
        </label>
      </div>
      <button className="btn" onClick={save} disabled={minutes === '' && steps === ''}>
        {todays?.activityMinutes !== undefined || todays?.steps !== undefined ? 'Actualizar actividad de hoy' : 'Guardar actividad de hoy'}
      </button>
    </div>
  )
}

function BodyLogCard({ profile, logs }: { profile: Profile; logs: BodyLog[] }) {
  const today = todayISO()
  const todays = logs.find((l) => l.date === today)
  const [weight, setWeight] = useState(todays?.weightKg?.toString() ?? '')
  const [waist, setWaist] = useState(todays?.waistCm?.toString() ?? '')
  const trend = weightTrend(logs)
  const recent = [...logs].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 7)

  async function save() {
    await db.bodyLogs.put({
      ...todays,
      id: todays?.id ?? crypto.randomUUID(),
      profileId: profile.id,
      date: today,
      weightKg: weight === '' ? undefined : Number(weight),
      waistCm: waist === '' ? undefined : Number(waist),
    })
  }

  return (
    <div className="card stack-sm" id="peso">
      <h2>Peso y cintura</h2>
      <div className="stat">
        <span className="label">Promedio 7 días</span>
        <span className="value">{trend.current !== undefined ? `${trend.current.toFixed(1)} kg` : '—'}</span>
        <span className="sub">
          {trend.changePct !== undefined
            ? `${trend.changePct >= 0 ? '+' : ''}${trend.changePct.toFixed(2)} % vs semana anterior`
            : 'La comparación aparece tras 2 semanas de registros'}
        </span>
      </div>
      <div className="grid-tight">
        <label className="field">
          Peso hoy (kg, en ayunas)
          <input type="number" inputMode="decimal" step="0.1" value={weight} onChange={(e) => setWeight(e.target.value)} />
        </label>
        <label className="field">
          Cintura (cm, opcional)
          <input type="number" inputMode="decimal" step="0.1" value={waist} onChange={(e) => setWaist(e.target.value)} />
        </label>
      </div>
      <button className="btn" onClick={save} disabled={weight === '' && waist === ''}>
        {todays?.weightKg !== undefined || todays?.waistCm !== undefined ? 'Actualizar registro de hoy' : 'Guardar registro de hoy'}
      </button>
      {recent.length > 0 && (
        <table>
          <tbody>
            {recent.map((l) => (
              <tr key={l.id}>
                <td>{new Date(`${l.date}T12:00:00`).toLocaleDateString('es', { weekday: 'short', day: 'numeric', month: 'short' })}</td>
                <td className="r">{l.weightKg !== undefined ? `${l.weightKg} kg` : '—'}</td>
                <td className="r">{l.waistCm !== undefined ? `${l.waistCm} cm` : ''}</td>
                <td className="r" style={{ width: 1 }}>
                  <button
                    className="btn small"
                    aria-label="Eliminar registro"
                    title="Eliminar registro"
                    onClick={() => confirm('¿Eliminar este registro?') && db.bodyLogs.delete(l.id)}
                  >
                    ✕
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  )
}

export function Dashboard() {
  const { profiles, active } = useActiveProfile()
  const { enabled: syncEnabled } = useSync()
  const plan = useLiveQuery(async () => (active ? ((await activePlan(active.id)) ?? null) : null), [active?.id])
  const workouts = useLiveQuery(() => (active ? db.workouts.where('profileId').equals(active.id).toArray() : []), [active?.id])
  const bodyLogs = useLiveQuery(() => (active ? db.bodyLogs.where('profileId').equals(active.id).toArray() : []), [active?.id])

  if (profiles && profiles.length === 0) {
    return (
      <div className="welcome">
        <img src={LOGO_URL} alt="" className="welcome-logo" />
        <h1>Bienvenido a la aplicación de {APP_NAME}</h1>
        <p className="muted">
          Crea tu ficha con tu nombre, tus días y tu objetivo, y la app armará tu plan de entrenamiento.
        </p>
        <div className="row" style={{ justifyContent: 'center' }}>
          <Link className="btn primary" to="/personas/nueva">
            Crear mi ficha
          </Link>
          {syncEnabled && (
            <Link className="btn" to="/personas#cuenta">
              Ya tengo cuenta: entrar
            </Link>
          )}
        </div>
      </div>
    )
  }
  if (!active || plan === undefined || !workouts || !bodyLogs) return <div className="empty">Cargando…</div>

  const safety = evaluateSafety(active.safety)
  const next = plan ? nextSession(plan, workouts) : null
  const finished = plan ? workouts.filter((w) => w.planId === plan.id && w.finishedAt).length : 0
  const ws = weightStatus(bodyLogs, active.weightKg)
  const nutrition = computeNutrition(active, ws.weightKg)

  return (
    <div className="stack">
      <div className="spread">
        <div>
          <h1>Hola, {active.name}</h1>
          <div className="row">
            <span className="badge">{EXPERIENCE_LABELS[active.experience]}</span>
            <span className="badge">{GOAL_LABELS[active.goal]}</span>
            {active.status === 'calibration' && <span className="badge accent">Fase de calibración</span>}
          </div>
        </div>
        <Link className="btn small" to={`/personas/${active.id}`}>
          Editar ficha
        </Link>
      </div>

      {safety.level !== 'ok' && (
        <div className={`alert ${safety.level === 'clearance_required' ? 'danger' : 'warn'}`}>
          <ul>
            {safety.flags.map((f) => (
              <li key={f.key}>{f.advice}</li>
            ))}
          </ul>
        </div>
      )}

      <BackupReminder hasData={workouts.some((w) => w.finishedAt) || bodyLogs.length > 0} />

      {plan && <PlanChangesAlert plan={plan} profile={active} />}

      <FirstSteps profile={active} plan={plan} workouts={workouts} logs={bodyLogs} />

      <div className="grid">
        <div className="card stack-sm">
          <h2>Entrenamiento de hoy</h2>
          {!plan && (
            <>
              <p className="muted">Aún no hay un mesociclo.</p>
              <Link className="btn primary" to="/plan">
                Generar plan
              </Link>
            </>
          )}
          {plan && !next && <CycleComplete plan={plan} />}
          {plan?.kind === 'deload' && next && <span className="badge accent">Semana de descarga</span>}
          {plan && next && (
            <>
              <div className="stat">
                <span className="value">{plan.sessions[next.sessionIndex].name}</span>
                <span className="sub">
                  Semana {next.week} de {plan.weeks} · {plan.sessions[next.sessionIndex].exercises.length} ejercicios · ~
                  {plan.sessions[next.sessionIndex].estimatedMinutes} min
                </span>
              </div>
              <div className="bar" title="Progreso del mesociclo">
                <span style={{ width: `${(finished / (plan.weeks * plan.sessions.length)) * 100}%` }} />
              </div>
              <small>
                {finished} de {plan.weeks * plan.sessions.length} sesiones del mesociclo
              </small>
              {!next.inProgress && <small>Sugerida: {next.reason}</small>}
              <Link className="btn primary" to="/entrenar">
                {next.inProgress ? 'Continuar sesión' : 'Empezar o elegir otra sesión'}
              </Link>
            </>
          )}
        </div>

        <BodyLogCard key={active.id} profile={active} logs={bodyLogs} />

        <ActivityCard key={`act-${active.id}`} profile={active} logs={bodyLogs} />

        {!nutrition.hidden && (
          <div className="card stack-sm">
            <div className="spread">
              <h2 style={{ margin: 0 }}>Nutrición diaria sugerida</h2>
              {!ws.confirmed && <span className="badge warn">Peso sin confirmar</span>}
            </div>
            <div className="stat">
              <span className="value">{nutrition.targetKcal.toLocaleString('es')} kcal</span>
              <span className="sub">
                Estimación inicial con {ws.weightKg} kg · {GOAL_LABELS[active.goal]}
              </span>
            </div>
            <table>
              <tbody>
                <tr>
                  <td>Proteína</td>
                  <td className="r">{nutrition.proteinG} g</td>
                </tr>
                <tr>
                  <td>Grasas</td>
                  <td className="r">{nutrition.fatG} g</td>
                </tr>
                <tr>
                  <td>Carbohidratos</td>
                  <td className="r">{nutrition.carbsG} g</td>
                </tr>
              </tbody>
            </table>
            <Link to="/nutricion">Ver detalle y explicación</Link>
          </div>
        )}
      </div>
    </div>
  )
}
