import { useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { deleteProfile, importData } from '../../db/db'
import { downloadBackup, isInstalled, isStoragePersistent, lastBackupDate } from '../../db/storage'
import { EXPERIENCE_LABELS, GOAL_LABELS } from '../../domain/labels'
import { evaluateSafety } from '../../domain/safety'
import { useActiveProfile } from '../activeProfile'
import { applyFont, applyTheme, FONT_OPTIONS, storedFont, storedTheme, THEME_OPTIONS } from '../appearance'
import { loadTimerPrefs, playRestEnd, saveTimerPrefs, unlockAudio, type TimerPrefs } from '../sound'
import { AccountCard } from '../components/AccountCard'
import { Info } from '../components/Info'
import { BADGE_REFRESH, badgePermission } from '../today'
import { useSync } from '../sync'
import { VAPID_KEY } from '../../pushConfig'

function TimerSettings() {
  const [prefs, setPrefs] = useState(loadTimerPrefs)
  const update = (patch: Partial<TimerPrefs>) => {
    const next = { ...prefs, ...patch }
    setPrefs(next)
    saveTimerPrefs(next)
  }
  return (
    <div className="card stack-sm">
      <h2>Cronómetro de descanso</h2>
      <label className="check">
        <input type="checkbox" checked={prefs.sound} onChange={(e) => update({ sound: e.target.checked })} />
        Sonar una campanilla suave al terminar el descanso
      </label>
      <label className="check">
        <input type="checkbox" checked={prefs.warn} disabled={!prefs.sound} onChange={(e) => update({ warn: e.target.checked })} />
        Aviso discreto 10 segundos antes
      </label>
      <label className="check">
        <input type="checkbox" checked={prefs.keepAwake} onChange={(e) => update({ keepAwake: e.target.checked })} />
        Mantener la pantalla encendida durante la sesión (recomendado: con la pantalla apagada el celular no deja sonar)
      </label>
      <div className="row" style={{ alignItems: 'center' }}>
        <label className="field" style={{ flex: 1, minWidth: 180 }}>
          Volumen
          <input
            type="range"
            min={0.1}
            max={1}
            step={0.05}
            value={prefs.volume}
            disabled={!prefs.sound}
            onChange={(e) => update({ volume: Number(e.target.value) })}
            style={{ minHeight: 0, padding: 0 }}
          />
        </label>
        <button
          type="button"
          className="btn small"
          disabled={!prefs.sound}
          onClick={() => {
            unlockAudio()
            playRestEnd(prefs.volume)
          }}
        >
          Probar sonido
        </button>
      </div>
      <small>Sube el volumen multimedia del celular. Si el teléfono está en silencio, algunos modelos no reproducen sonidos web.</small>
    </div>
  )
}

export function People() {
  const { profiles, active, setActiveId, isLocked } = useActiveProfile()
  const navigate = useNavigate()
  const fileRef = useRef<HTMLInputElement>(null)
  const [message, setMessage] = useState<string>()
  const [font, setFont] = useState(storedFont)
  const [theme, setTheme] = useState(storedTheme)

  const [lastBackup, setLastBackup] = useState(lastBackupDate)
  const persistent = useLiveQuery(() => isStoragePersistent(), [])

  async function onExport() {
    await downloadBackup()
    setLastBackup(lastBackupDate())
  }

  async function onImport(file: File) {
    try {
      const n = await importData(JSON.parse(await file.text()))
      setMessage(`Respaldo importado: ${n} persona(s).`)
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'No se pudo importar el archivo.')
    }
  }

  async function onDelete(id: string, name: string) {
    if (!confirm(`¿Eliminar a ${name} y todo su historial? Esta acción no se puede deshacer.`)) return
    await deleteProfile(id)
    if (active?.id === id) setActiveId(undefined)
  }

  return (
    <div className="stack">
      <div className="spread">
        <h1>Personas</h1>
        <Link to="/personas/nueva" className="btn primary">
          + Nueva persona
        </Link>
      </div>

      {profiles?.length === 0 && <div className="card empty">Aún no hay personas. Crea la primera para generar su plan.</div>}

      <div className="grid">
        {profiles?.map((p) => {
          const safety = evaluateSafety(p.safety)
          const isActive = active?.id === p.id
          if (isLocked(p)) {
            return (
              <div className="card stack-sm" key={p.id} style={isActive ? { borderColor: 'var(--accent)' } : undefined}>
                <div className="spread">
                  <h2 style={{ margin: 0 }}>{p.name}</h2>
                  <span className="badge">Con clave</span>
                </div>
                <p className="muted" style={{ margin: 0, fontSize: '0.88rem' }}>
                  Datos protegidos. Desbloquea para verlos o editarlos.
                </p>
                <div className="row" style={{ marginTop: '0.3rem' }}>
                  <button
                    className="btn small"
                    onClick={() => {
                      setActiveId(p.id)
                      navigate('/')
                    }}
                  >
                    Desbloquear
                  </button>
                </div>
              </div>
            )
          }
          return (
            <div className="card stack-sm" key={p.id} style={isActive ? { borderColor: 'var(--accent)' } : undefined}>
              <div className="spread">
                <h2 style={{ margin: 0 }}>{p.name}</h2>
                {isActive && <span className="badge accent">Activa</span>}
              </div>
              <div className="muted" style={{ fontSize: '0.88rem' }}>
                {p.age} años · {EXPERIENCE_LABELS[p.experience]} · {p.daysPerWeek} días/sem
                <br />
                {GOAL_LABELS[p.goal]}
              </div>
              <div className="row">
                {p.status === 'calibration' && <span className="badge">Calibración</span>}
                {p.pin && <span className="badge">Con clave</span>}
                {safety.level === 'clearance_required' && <span className="badge danger">Requiere autorización</span>}
                {safety.level === 'caution' && <span className="badge warn">Precauciones</span>}
              </div>
              <div className="row" style={{ marginTop: '0.3rem' }}>
                {!isActive && (
                  <button className="btn small" onClick={() => setActiveId(p.id)}>
                    Seleccionar
                  </button>
                )}
                <Link className="btn small" to={`/personas/${p.id}`}>
                  Editar ficha
                </Link>
                <button className="btn small danger" onClick={() => onDelete(p.id, p.name)}>
                  Eliminar
                </button>
              </div>
            </div>
          )
        })}
      </div>

      <AccountCard />

      <TimerSettings />

      <RemindersCard />

      <div className="card stack-sm">
        <h2>Apariencia</h2>
        <div className="chips" role="group" aria-label="Tema">
          {THEME_OPTIONS.map((t) => (
            <button
              key={t.id}
              type="button"
              className={`chip${theme === t.id ? ' on' : ''}`}
              aria-pressed={theme === t.id}
              onClick={() => {
                applyTheme(t.id)
                setTheme(t.id)
              }}
            >
              {t.label}
            </button>
          ))}
        </div>
        <span className="muted" style={{ fontSize: '0.85rem' }}>
          Tipografía
        </span>
        <div className="font-options">
          {FONT_OPTIONS.map((f) => (
            <button
              key={f.id}
              type="button"
              className={`font-option ${font === f.id ? 'on' : ''}`}
              aria-pressed={font === f.id}
              style={{ fontFamily: f.family }}
              onClick={() => {
                applyFont(f.id)
                setFont(f.id)
              }}
            >
              <span className="font-sample">Press de banca 4 × 8</span>
              <span className="font-name">
                {f.label} · {f.description}
              </span>
            </button>
          ))}
        </div>
      </div>

      <div className="card stack-sm">
        <h2>Respaldo de datos</h2>
        <p className="muted" style={{ margin: 0 }}>
          Los datos se guardan solo en este dispositivo y en este navegador: no se envían a ningún servidor. Exporta un
          respaldo con regularidad (por ejemplo cada semana) y guárdalo en tu nube o correo; con él puedes recuperar todo o
          pasar los datos a otro celular o computador.
        </p>
        <ul style={{ margin: 0, paddingLeft: '1.1rem', fontSize: '0.88rem' }}>
          <li>
            Último respaldo:{' '}
            <strong>{lastBackup ? new Date(lastBackup).toLocaleDateString('es', { day: 'numeric', month: 'long', year: 'numeric' }) : 'nunca'}</strong>
          </li>
          <li>
            Almacenamiento protegido contra borrado automático:{' '}
            <strong>{persistent === undefined ? 'no disponible en este navegador' : persistent ? 'sí' : 'no'}</strong>
          </li>
          <li>
            App instalada en la pantalla de inicio: <strong>{isInstalled() ? 'sí' : 'no'}</strong>
            {!isInstalled() && ' — instálala desde el menú del navegador («Agregar a pantalla de inicio») para protegerla mejor.'}
          </li>
        </ul>
        <div className="alert warn" style={{ fontSize: '0.88rem' }}>
          Los datos se pierden si borras los datos o el historial del navegador, si usas el modo incógnito o si desinstalas el
          navegador. Cada dirección (por ejemplo la del computador y la publicada) guarda sus propios datos.
        </div>
        <div className="row">
          <button className="btn" onClick={onExport}>
            Exportar respaldo (JSON)
          </button>
          <button className="btn" onClick={() => fileRef.current?.click()}>
            Importar respaldo
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            hidden
            onChange={(e) => {
              const f = e.target.files?.[0]
              if (f) onImport(f)
              e.target.value = ''
            }}
          />
        </div>
        {message && <div className="alert info">{message}</div>}
      </div>
    </div>
  )
}

/**
 * Recordatorios por notificación (como los de Duolingo): entrenar, registrar comidas, proteína baja,
 * grasa alta. Los envía una tarea programada tres veces al día; además, el ícono muestra el número
 * de pendientes donde el celular lo permite.
 */
function RemindersCard() {
  const { active } = useActiveProfile()
  const { enabled, status, engine } = useSync()
  const [permission, setPermission] = useState(badgePermission)
  const [on, setOn] = useState(() => !!engine?.pushEnabled())
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string>()

  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent)
  const installed = isInstalled()
  const supported = typeof Notification !== 'undefined' && 'serviceWorker' in navigator && 'PushManager' in window
  const signedIn = status.state !== 'signed-out'
  const isOn = on || !!engine?.pushEnabled()

  let note: string | undefined
  if (!enabled || !VAPID_KEY) note = 'Pendientes de configurar en la app.'
  else if (import.meta.env.DEV) note = 'Solo funcionan en la versión publicada.'
  else if (ios && !installed) note = 'En iPhone, primero agrega la app a la pantalla de inicio y ábrela desde ese ícono.'
  else if (!supported) note = 'Este navegador no permite notificaciones.'
  else if (!signedIn) note = 'Inicia sesión en tu cuenta (arriba) para activarlos.'
  else if (permission === 'denied') note = 'Las notificaciones están bloqueadas en los ajustes del celular para esta app.'

  async function activate() {
    if (!engine || !active) return
    setBusy(true)
    setError(undefined)
    try {
      const p = await Notification.requestPermission()
      setPermission(p)
      if (p !== 'granted') return
      const reg = await Promise.race([
        navigator.serviceWorker.ready,
        new Promise<never>((_, reject) => setTimeout(() => reject(new Error('La app aún no termina de instalarse. Recárgala e intenta de nuevo.')), 8000)),
      ])
      await engine.enablePush(VAPID_KEY, reg, active.id)
      try {
        localStorage.removeItem(`push.facts.${active.id}`)
      } catch {
        // Sin almacenamiento: no afecta.
      }
      setOn(true)
      window.dispatchEvent(new Event(BADGE_REFRESH))
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setBusy(false)
    }
  }

  async function deactivate() {
    if (!engine) return
    setBusy(true)
    await engine.disablePush().catch(() => undefined)
    setOn(false)
    setBusy(false)
  }

  return (
    <div className="card stack-sm">
      <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
        <h2 style={{ margin: 0 }}>Recordatorios</h2>
        <Info title="Recordatorios">
          <p>
            Te llega un aviso si te toca entrenar, si no has registrado comidas, si vas bajo de proteína o alto en grasa. Se
            revisa hacia las 10 a. m., 3 p. m. y 8 p. m. (hora de Colombia), y solo llega si hay algo pendiente.
          </p>
          <p>
            Son de la persona activa en este celular y usan lo último que la app sincronizó: ábrela de vez en cuando para que
            estén al día.
          </p>
          <p>
            En iPhone funcionan con la app agregada a la pantalla de inicio (Safari → Compartir → «Agregar a pantalla de
            inicio»). En Android el ícono muestra además un punto mientras haya un aviso sin leer.
          </p>
        </Info>
      </div>
      <span className="muted">{note ?? (isOn ? `Activados para ${active?.name ?? 'la persona activa'}` : 'Desactivados')}</span>
      {!note &&
        (isOn ? (
          <button type="button" className="btn" disabled={busy} onClick={() => void deactivate()}>
            Desactivar
          </button>
        ) : (
          <button type="button" className="btn primary" disabled={busy || !active} onClick={() => void activate()}>
            {busy ? 'Activando…' : 'Activar recordatorios'}
          </button>
        ))}
      {error && <div className="alert warn">{error}</div>}
    </div>
  )
}
