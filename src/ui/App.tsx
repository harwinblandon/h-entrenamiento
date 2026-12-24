import { APP_NAME, LOGO_URL, TAGLINE } from '../brand'
import { HashRouter, Link, NavLink, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { ActiveProfileProvider, useActiveProfile } from './activeProfile'
import { SYNC_LABELS, SyncProvider, useSync } from './sync'
import { LockScreen } from './components/LockScreen'
import { AppBadge } from './today'
import { DataFixes } from './dataFixes'
import { IconBook, IconChart, IconDumbbell, IconFood, IconHome, IconLock, IconPlan, IconShield, IconUsers } from './components/icons'
import { AdminPage } from './pages/AdminPage'
import { Dashboard } from './pages/Dashboard'
import { EvidencePage } from './pages/EvidencePage'
import { MesocyclePage } from './pages/MesocyclePage'
import { NutritionPage } from './pages/NutritionPage'
import { People } from './pages/People'
import { PlanPage } from './pages/PlanPage'
import { ProgressPage } from './pages/ProgressPage'
import { ProfileForm } from './pages/ProfileForm'
import { WorkoutPage } from './pages/WorkoutPage'

const NAV = [
  { to: '/', label: 'Panel', icon: <IconHome />, mobile: true },
  { to: '/plan', label: 'Plan', icon: <IconPlan />, mobile: true },
  { to: '/entrenar', label: 'Entrenar', icon: <IconDumbbell />, mobile: true },
  { to: '/progreso', label: 'Progreso', icon: <IconChart />, mobile: true },
  { to: '/nutricion', label: 'Nutrición', icon: <IconFood />, mobile: true },
  { to: '/personas', label: 'Personas', icon: <IconUsers />, mobile: true },
  { to: '/evidencia', label: 'Evidencia', icon: <IconBook />, mobile: false },
]

function ProfileSwitcher() {
  const { profiles, active, setActiveId } = useActiveProfile()
  const navigate = useNavigate()
  if (!profiles || profiles.length === 0) return null
  return (
    <select
      aria-label="Persona activa"
      value={active?.id ?? ''}
      onChange={(e) => {
        if (e.target.value === '__new') navigate('/personas/nueva')
        else setActiveId(e.target.value)
      }}
      style={{ width: 'auto', maxWidth: 220 }}
    >
      {profiles.map((p) => (
        <option key={p.id} value={p.id}>
          {p.name}
        </option>
      ))}
      <option value="__new">+ Nueva persona</option>
    </select>
  )
}

/** Rutas abiertas aunque la persona activa esté bloqueada. */
const OPEN_PATHS = ['/personas', '/personas/nueva', '/evidencia', '/admin']

function GuardedRoutes() {
  const { pathname } = useLocation()
  const { profiles, active, isLocked } = useActiveProfile()
  const editing = pathname.match(/^\/personas\/([^/]+)$/)?.[1]
  const target = editing && editing !== 'nueva' ? profiles?.find((p) => p.id === editing) : active
  if (!OPEN_PATHS.includes(pathname) && target && isLocked(target)) {
    return <LockScreen key={target.id} profile={target} />
  }
  return (
    <Routes>
      <Route path="/" element={<Dashboard />} />
      <Route path="/personas" element={<People />} />
      <Route path="/personas/nueva" element={<ProfileForm />} />
      <Route path="/personas/:id" element={<ProfileForm />} />
      <Route path="/plan" element={<PlanPage />} />
      <Route path="/plan/cierre" element={<MesocyclePage />} />
      <Route path="/entrenar" element={<WorkoutPage />} />
      <Route path="/progreso" element={<ProgressPage />} />
      <Route path="/nutricion" element={<NutritionPage />} />
      <Route path="/evidencia" element={<EvidencePage />} />
      <Route path="/admin" element={<AdminPage />} />
    </Routes>
  )
}

function AdminNavLink() {
  const { status } = useSync()
  if (!status.isAdmin) return null
  return (
    <NavLink to="/admin" className="nav-link">
      <IconShield />
      Administración
    </NavLink>
  )
}

function SyncIndicator() {
  const { enabled, status } = useSync()
  if (!enabled) return null
  if (status.state === 'signed-out') {
    return (
      <Link className="btn small" to="/personas#cuenta">
        Entrar
      </Link>
    )
  }
  const tone = { synced: 'accent', syncing: '', offline: 'warn', error: 'danger' }[status.state]
  return (
    <Link to="/personas#cuenta" className={`badge sync-badge ${tone}`} title={status.email}>
      {SYNC_LABELS[status.state]}
    </Link>
  )
}

function LockButton() {
  const { active, isLocked, lock } = useActiveProfile()
  if (!active?.pin || isLocked(active)) return null
  return (
    <button className="btn small" onClick={() => lock(active.id)} title={`Bloquear a ${active.name}`}>
      <IconLock /> Bloquear
    </button>
  )
}

function Shell() {
  return (
    <div className="app">
      <nav className="sidebar" aria-label="Principal">
        <div className="brand">
          <img src={LOGO_URL} alt={APP_NAME} />
        </div>
        {NAV.map((n) => (
          <NavLink key={n.to} to={n.to} end={n.to === '/'} className="nav-link">
            {n.icon}
            {n.label}
          </NavLink>
        ))}
        <AdminNavLink />
      </nav>
      <div className="main">
        <header className="topbar">
          <div className="brand">
            <img src={LOGO_URL} alt={APP_NAME} />
          </div>
          <span className="tagline">{TAGLINE}</span>
          <div className="row" style={{ flexWrap: 'nowrap' }}>
            <SyncIndicator />
            <LockButton />
            <ProfileSwitcher />
          </div>
        </header>
        <main className="content">
          <GuardedRoutes />
        </main>
      </div>
      <nav className="bottom-nav" aria-label="Principal">
        {NAV.filter((n) => n.mobile).map((n) => (
          <NavLink key={n.to} to={n.to} end={n.to === '/'} className="nav-link">
            {n.icon}
            {n.label}
          </NavLink>
        ))}
      </nav>
    </div>
  )
}

export function App() {
  return (
    <HashRouter>
      <SyncProvider>
        <ActiveProfileProvider>
          <Shell />
          <AppBadge />
          <DataFixes />
        </ActiveProfileProvider>
      </SyncProvider>
    </HashRouter>
  )
}
