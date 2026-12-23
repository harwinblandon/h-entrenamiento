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
import { BADGE_REFRESH, badgePermission, badgeSupported } from '../today'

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

      <BadgeCard />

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

/** Activa el número de pendientes en el ícono de la app, como el de las apps de mensajes. */
function BadgeCard() {
  const [permission, setPermission] = useState(badgePermission)
  const supported = badgeSupported()
  const installed = isInstalled()
  const on = supported && permission === 'granted'

  let status: string
  if (on) status = installed ? 'Activado' : 'Activado (instala la app para verlo)'
  else if (!supported) status = 'Este navegador no lo permite'
  else if (permission === 'denied') status = 'Bloqueado en los ajustes del celular'
  else status = 'Desactivado'

  return (
    <div className="card stack-sm">
      <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
        <h2 style={{ margin: 0 }}>Número en el ícono</h2>
        <Info title="Número en el ícono">
          <p>
            El ícono de la app muestra cuántas cosas tienes pendientes hoy: entrenar, registrar comidas, proteína baja o
            grasa alta.
          </p>
          <p>
            En iPhone primero instálala: en Safari toca Compartir → «Agregar a pantalla de inicio», ábrela desde ese ícono y
            activa el permiso aquí. En computador funciona en Chrome y Edge con la app instalada. Android aún no lo permite
            para apps web.
          </p>
          <p>El número se actualiza cada vez que abres la app o registras algo.</p>
        </Info>
      </div>
      <span className="muted">{status}</span>
      {supported && permission === 'default' && typeof Notification !== 'undefined' && (
        <button
          type="button"
          className="btn"
          onClick={async () => {
            try {
              setPermission(await Notification.requestPermission())
              window.dispatchEvent(new Event(BADGE_REFRESH))
            } catch {
              setPermission(badgePermission())
            }
          }}
        >
          Activar
        </button>
      )}
    </div>
  )
}
