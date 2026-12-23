import type { ReactNode } from 'react'
import type { DayTargets } from '../../domain/food'
import { macroState, type MacroState } from '../../domain/today'
import type { Macros } from '../../domain/types'

const r0 = (n: number) => Math.round(n)

/** Color del anillo: el acento mientras falta, verde al llegar, ámbar si se pasa (siempre con su texto). */
const STROKE: Record<MacroState, string> = { low: 'var(--accent)', ok: 'var(--ok)', high: 'var(--warn)' }

function Ring({ pct, state, size, children, label }: { pct: number; state: MacroState; size: number; children: ReactNode; label: string }) {
  const r = 42
  const c = 2 * Math.PI * r
  const filled = Math.min(1, Math.max(0, pct))
  return (
    <div className="ring" style={{ width: size, height: size }} role="img" aria-label={label}>
      <svg viewBox="0 0 100 100" width={size} height={size} aria-hidden="true">
        <circle cx="50" cy="50" r={r} fill="none" stroke="var(--ring-track)" strokeWidth="9" />
        {filled > 0 && (
          <circle
            cx="50"
            cy="50"
            r={r}
            fill="none"
            stroke={STROKE[state]}
            strokeWidth="9"
            strokeLinecap="round"
            strokeDasharray={`${c * filled} ${c}`}
            transform="rotate(-90 50 50)"
            style={{ transition: 'stroke-dasharray 0.4s ease' }}
          />
        )}
      </svg>
      <div className="ring-center">{children}</div>
    </div>
  )
}

function stateText(value: number, target: number, state: MacroState, unit: string): string {
  if (state === 'high') return `${r0(value - target)} ${unit} de más`
  if (state === 'ok') return 'Listo'
  return `Faltan ${r0(target - value)} ${unit}`
}

/** Progreso del día: calorías en grande y los tres macros en pequeño, cada uno con su estado en texto. */
export function MacroRings({ eaten, targets }: { eaten: Macros; targets: DayTargets }) {
  const kcalState = macroState(eaten.kcal, targets.kcal, 'kcal')
  const macros = [
    { key: 'p', label: 'Proteína', value: eaten.p, target: targets.proteinG, state: macroState(eaten.p, targets.proteinG, 'protein') },
    { key: 'f', label: 'Grasa', value: eaten.f, target: targets.fatG, state: macroState(eaten.f, targets.fatG, 'fat') },
    { key: 'c', label: 'Carbohidratos', value: eaten.c, target: targets.carbsG, state: macroState(eaten.c, targets.carbsG, 'carbs') },
  ]
  return (
    <div className="rings">
      <div className="ring-main">
        <Ring
          pct={eaten.kcal / targets.kcal}
          state={kcalState}
          size={132}
          label={`Calorías: ${r0(eaten.kcal)} de ${targets.kcal}`}
        >
          <strong className="ring-value">{r0(eaten.kcal).toLocaleString('es')}</strong>
          <span className="ring-sub">de {targets.kcal.toLocaleString('es')} kcal</span>
        </Ring>
        <span className={`ring-state ${kcalState}`}>
          {kcalState === 'high'
            ? `${r0(eaten.kcal - targets.kcal).toLocaleString('es')} kcal de más`
            : kcalState === 'ok'
              ? 'En tu meta'
              : `Quedan ${r0(targets.kcal - eaten.kcal).toLocaleString('es')} kcal`}
        </span>
      </div>
      <div className="ring-macros">
        {macros.map((m) => (
          <div key={m.key} className="ring-macro">
            <Ring pct={m.value / m.target} state={m.state} size={68} label={`${m.label}: ${r0(m.value)} de ${r0(m.target)} g`}>
              <strong className="ring-value small">{r0(m.value)}</strong>
              <span className="ring-sub">/{r0(m.target)} g</span>
            </Ring>
            <span className="ring-label">{m.label}</span>
            <span className={`ring-state ${m.state}`}>{stateText(m.value, m.target, m.state, 'g')}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
