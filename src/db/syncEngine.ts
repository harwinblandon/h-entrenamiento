import { initializeApp, type FirebaseApp, type FirebaseOptions } from 'firebase/app'
import {
  createUserWithEmailAndPassword,
  deleteUser,
  getAuth,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  type Auth,
  type User,
} from 'firebase/auth'
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  getFirestore,
  limit,
  query,
  onSnapshot,
  serverTimestamp,
  setDoc,
  Timestamp,
  writeBatch,
  type Firestore,
  type QueryDocumentSnapshot,
} from 'firebase/firestore'
import { liveQuery, type Subscription } from 'dexie'
import type { PushFacts } from '../domain/pushFacts'
import type { FoodLabel, FoodReport, SharedFood, SharedFoodVersion } from '../domain/types'
import { clearLocalData, db, migrateProfile } from './db'
import { decideRemote, markRemoteDelete, REMOTE, stripSyncFields, SYNCED_TABLES, type SyncedTable } from './syncMiddleware'

export type SyncState = 'signed-out' | 'syncing' | 'synced' | 'offline' | 'error'

export interface SyncStatus {
  state: SyncState
  email?: string
  /** El correo de la cuenta está verificado (necesario para el panel de administración). */
  emailVerified?: boolean
  /** Las reglas de Firestore permiten a esta cuenta leer la lista de cuentas. */
  isAdmin?: boolean
  /** Cambios locales pendientes de subir. */
  pending: number
  lastSyncedAt?: number
  error?: string
}

/** Documento en Firestore: users/{uid}/records/{tabla}__{id}. */
interface RemoteRecord {
  table: SyncedTable
  id: string
  /** Registro serializado (JSON) para evitar las limitaciones de Firestore con arrays anidados y `undefined`. */
  json: string
  v: number
  deleted: boolean
}

const LINKED_UID_KEY = 'sync.uid'
const BATCH_SIZE = 400

let app: FirebaseApp
let auth: Auth
let fs: Firestore
let user: User | null = null
let unsubSnapshot: (() => void) | undefined
let unsubShared: (() => void) | undefined
let dirtyWatch: Subscription | undefined
let pushTimer: ReturnType<typeof setTimeout> | undefined
let pushing = false
let status: SyncStatus = { state: 'signed-out', pending: 0 }
const listeners = new Set<(s: SyncStatus) => void>()

/** El estado se deriva siempre de los datos: sesión, error, conexión y pendientes. */
function setStatus(patch: Partial<Omit<SyncStatus, 'state'>>) {
  status = { ...status, ...patch }
  status.state = !user
    ? 'signed-out'
    : status.error
      ? 'error'
      : !navigator.onLine
        ? 'offline'
        : status.pending > 0 || pushing
          ? 'syncing'
          : 'synced'
  for (const l of listeners) l(status)
}

export function subscribeStatus(listener: (s: SyncStatus) => void): () => void {
  listeners.add(listener)
  listener(status)
  return () => listeners.delete(listener)
}

/** Resumen de uso de una cuenta, visible solo para el administrador (colección members/{uid}). */
export interface Member {
  uid: string
  email: string
  createdAt?: string
  lastSeenAt?: number
  profiles: number
  workouts: number
  lastWorkoutAt?: string
  bodyLogs: number
  foodLogs: number
}

const MEMBER_THROTTLE_MS = 2 * 60_000
let lastMemberWrite = 0
let memberTimer: ReturnType<typeof setTimeout> | undefined

/** Actualiza el resumen de uso de la cuenta (como mucho cada 2 minutos). */
function scheduleMemberUpdate(force = false) {
  if (!user) return
  const wait = force ? 0 : Math.max(0, lastMemberWrite + MEMBER_THROTTLE_MS - Date.now())
  if (memberTimer) clearTimeout(memberTimer)
  memberTimer = setTimeout(() => void writeMember(), wait)
}

async function writeMember() {
  if (!user) return
  lastMemberWrite = Date.now()
  const finished = (await db.workouts.toArray()).filter((w) => w.finishedAt)
  const lastWorkoutAt = finished.map((w) => w.finishedAt!).sort().pop() ?? null
  try {
    await setDoc(
      doc(fs, 'members', user.uid),
      {
        email: user.email ?? '',
        createdAt: user.metadata.creationTime ? new Date(user.metadata.creationTime).toISOString() : null,
        lastSeenAt: serverTimestamp(),
        profiles: await db.profiles.count(),
        workouts: finished.length,
        lastWorkoutAt,
        bodyLogs: await db.bodyLogs.count(),
        foodLogs: await db.foodLogs.count(),
      },
      { merge: true },
    )
  } catch (e) {
    // Sin permiso (reglas sin actualizar) o sin conexión: no afecta a la sincronización de datos.
    console.warn('No se pudo actualizar el resumen de la cuenta', e)
  }
}

/**
 * Comprueba si la cuenta es administradora intentando leer la lista de cuentas: solo las reglas de
 * Firestore saben quién lo es, así que el correo del administrador no aparece en el código de la app.
 */
async function checkAdmin() {
  if (!user?.emailVerified) {
    setStatus({ isAdmin: false })
    return
  }
  try {
    await getDocs(query(collection(fs, 'members'), limit(1)))
    setStatus({ isAdmin: true })
  } catch {
    setStatus({ isAdmin: false })
  }
}

/** Lista de cuentas registradas (solo funciona para el administrador, según las reglas). */
export async function listMembers(): Promise<Member[]> {
  try {
    const snap = await getDocs(collection(fs, 'members'))
    return snap.docs.map((d) => {
      const m = d.data()
      return {
        uid: d.id,
        email: String(m.email ?? ''),
        createdAt: m.createdAt ?? undefined,
        lastSeenAt: m.lastSeenAt instanceof Timestamp ? m.lastSeenAt.toMillis() : undefined,
        profiles: Number(m.profiles ?? 0),
        workouts: Number(m.workouts ?? 0),
        lastWorkoutAt: m.lastWorkoutAt ?? undefined,
        bodyLogs: Number(m.bodyLogs ?? 0),
        foodLogs: Number(m.foodLogs ?? 0),
      }
    })
  } catch (e) {
    const code = (e as { code?: string })?.code
    throw new Error(
      code === 'permission-denied'
        ? 'Sin permiso para ver las cuentas: revisa que las reglas de Firestore incluyan el acceso de administrador.'
        : 'No se pudo cargar la lista de cuentas.',
    )
  }
}

const records = () => collection(fs, 'users', user!.uid, 'records')
const recordRef = (table: string, id: string) => doc(fs, 'users', user!.uid, 'records', `${table}__${id}`)

async function countPending(): Promise<number> {
  let n = await db.tombstones.count()
  for (const t of SYNCED_TABLES) n += await db.table(t).where('_dirty').equals(1).count()
  return n
}

/** Sube los registros pendientes y las marcas de borrado. */
async function push() {
  if (!user || pushing) return
  pushing = true
  setStatus({})
  try {
    type Item = { ref: ReturnType<typeof recordRef>; data: RemoteRecord; done: () => Promise<void> }
    const items: Item[] = []
    for (const t of SYNCED_TABLES) {
      const dirty = (await db.table(t).where('_dirty').equals(1).toArray()) as Record<string, unknown>[]
      for (const v of dirty) {
        const id = String(v.id)
        const version = Number(v._v ?? 1)
        items.push({
          ref: recordRef(t, id),
          data: { table: t, id, json: JSON.stringify(stripSyncFields(v)), v: version, deleted: false },
          // Marcar como subido solo si nadie lo cambió mientras tanto.
          done: async () => {
            const current = (await db.table(t).get(id)) as Record<string, unknown> | undefined
            if (current && current._v === version) await db.table(t).put({ ...current, _dirty: 0, [REMOTE]: true })
          },
        })
      }
    }
    for (const tomb of await db.tombstones.toArray()) {
      items.push({
        ref: recordRef(tomb.table, tomb.id),
        data: { table: tomb.table, id: tomb.id, json: '', v: tomb._v, deleted: true },
        done: async () => {
          const current = await db.tombstones.get(tomb.key)
          if (current && current._v === tomb._v) await db.tombstones.delete(tomb.key)
        },
      })
    }
    for (let i = 0; i < items.length; i += BATCH_SIZE) {
      const chunk = items.slice(i, i + BATCH_SIZE)
      const batch = writeBatch(fs)
      for (const it of chunk) batch.set(it.ref, { ...it.data, updatedAt: serverTimestamp() })
      await batch.commit()
      for (const it of chunk) await it.done()
    }
    setStatus({ lastSyncedAt: Date.now(), error: undefined })
    if (items.length) scheduleMemberUpdate()
  } catch (e) {
    setStatus({ error: e instanceof Error ? e.message : String(e) })
  } finally {
    pushing = false
    setStatus({ pending: await countPending() })
  }
}

function schedulePush() {
  if (pushTimer) clearTimeout(pushTimer)
  pushTimer = setTimeout(() => void push(), 1500)
}

/** Aplica un registro que llega de la nube si es más reciente que el local. */
async function applyRemote(snap: QueryDocumentSnapshot) {
  const r = snap.data() as RemoteRecord
  if (!(SYNCED_TABLES as readonly string[]).includes(r.table)) return
  const table = db.table(r.table)
  const local = (await table.get(r.id)) as Record<string, unknown> | undefined
  const decision = decideRemote(local && { v: Number(local._v ?? 0), dirty: Number(local._dirty ?? 0) }, r)
  if (decision === 'apply') {
    const data = JSON.parse(r.json)
    if (r.table === 'profiles') migrateProfile(data)
    await table.put({ ...data, _v: r.v, _dirty: 0, [REMOTE]: true })
  } else if (decision === 'delete') {
    markRemoteDelete(r.table, r.id)
    await table.delete(r.id)
  } else if (decision === 'mark-clean' && local) {
    await table.put({ ...local, _dirty: 0, [REMOTE]: true })
  }
}

function startSync(u: User) {
  stopSync()
  user = u
  try {
    localStorage.setItem(LINKED_UID_KEY, u.uid)
  } catch {
    // Sin almacenamiento: no afecta a la sincronización.
  }
  setStatus({ email: u.email ?? undefined, emailVerified: u.emailVerified, error: undefined })

  let first = true
  unsubSnapshot = onSnapshot(
    records(),
    async (snapshot) => {
      for (const change of snapshot.docChanges()) {
        if (change.type !== 'removed') await applyRemote(change.doc)
      }
      setStatus({ lastSyncedAt: Date.now(), pending: await countPending(), error: undefined })
      // Tras la primera descarga, los datos locales ya están completos para el resumen de uso.
      if (first) {
        scheduleMemberUpdate(true)
        void checkAdmin()
      }
      first = false
    },
    (e) => setStatus({ error: e.message }),
  )

  // Lista común de productos: se guarda una copia local para buscar y escanear sin conexión.
  unsubShared = onSnapshot(
    collection(fs, 'sharedFoods'),
    async (snapshot) => {
      const changes = snapshot.docChanges()
      await db.sharedFoods.bulkDelete(changes.filter((c) => c.type === 'removed').map((c) => c.doc.id))
      await db.sharedFoods.bulkPut(changes.filter((c) => c.type !== 'removed').map((c) => ({ ...(c.doc.data() as SharedFood), id: c.doc.id })))
    },
    (e) => console.warn('No se pudo leer la lista común de productos (¿reglas sin publicar?)', e),
  )

  // Cada cambio local (registros pendientes o borrados) programa una subida.
  dirtyWatch = liveQuery(countPending).subscribe({
    next: (pending) => {
      setStatus({ pending })
      if (pending > 0) schedulePush()
    },
  })
}

function stopSync() {
  unsubSnapshot?.()
  unsubSnapshot = undefined
  unsubShared?.()
  unsubShared = undefined
  dirtyWatch?.unsubscribe()
  dirtyWatch = undefined
  if (pushTimer) clearTimeout(pushTimer)
  if (memberTimer) clearTimeout(memberTimer)
  user = null
}

/** Inicia Firebase y retoma la sesión guardada en este dispositivo, si la hay. */
export function initSync(config: FirebaseOptions) {
  if (app) return
  app = initializeApp(config)
  auth = getAuth(app)
  fs = getFirestore(app)
  window.addEventListener('online', () => {
    setStatus({})
    schedulePush()
  })
  window.addEventListener('offline', () => setStatus({}))
  onAuthStateChanged(auth, async (u) => {
    if (u) {
      // Datos de otra cuenta en este dispositivo: no mezclarlos.
      let linked: string | null = null
      try {
        linked = localStorage.getItem(LINKED_UID_KEY)
      } catch {
        linked = null
      }
      if (linked && linked !== u.uid) await clearLocalData()
      else if (!linked && (await onlyUntouchedDemo())) await clearLocalData()
      startSync(u)
    } else {
      stopSync()
      setStatus({ email: undefined, emailVerified: undefined, isAdmin: false, pending: 0, error: undefined })
    }
  })
}

/** El dispositivo solo tiene el perfil de ejemplo sin modificar: no debe subirse a la cuenta. */
async function onlyUntouchedDemo(): Promise<boolean> {
  const profiles = await db.profiles.toArray()
  if (profiles.length !== 1 || profiles[0].createdAt !== profiles[0].updatedAt) return false
  return (await db.plans.count()) + (await db.workouts.count()) + (await db.bodyLogs.count()) + (await db.foodLogs.count()) === 0
}

const AUTH_ERRORS: Record<string, string> = {
  'auth/invalid-email': 'El correo no es válido.',
  'auth/missing-password': 'Escribe la contraseña.',
  'auth/weak-password': 'La contraseña debe tener al menos 6 caracteres.',
  'auth/email-already-in-use': 'Ya existe una cuenta con ese correo. Usa «Entrar».',
  'auth/invalid-credential': 'Correo o contraseña incorrectos.',
  'auth/user-not-found': 'No existe una cuenta con ese correo.',
  'auth/wrong-password': 'Correo o contraseña incorrectos.',
  'auth/too-many-requests': 'Demasiados intentos. Espera unos minutos.',
  'auth/network-request-failed': 'Sin conexión. Inténtalo con internet.',
  'auth/requires-recent-login': 'Por seguridad, cierra sesión, vuelve a entrar y repite la operación.',
}

function friendly(e: unknown): Error {
  const code = (e as { code?: string })?.code ?? ''
  return new Error(AUTH_ERRORS[code] ?? 'No se pudo completar la operación. Inténtalo de nuevo.')
}

export async function signIn(email: string, password: string) {
  try {
    await signInWithEmailAndPassword(auth, email.trim(), password)
  } catch (e) {
    throw friendly(e)
  }
}

export async function signUp(email: string, password: string) {
  try {
    await createUserWithEmailAndPassword(auth, email.trim(), password)
  } catch (e) {
    throw friendly(e)
  }
}

export async function resetPassword(email: string) {
  try {
    await sendPasswordResetEmail(auth, email.trim())
  } catch (e) {
    throw friendly(e)
  }
}

/** Cierra sesión y borra los datos de este dispositivo (siguen en la nube). */
export async function signOutAndClear() {
  // Este celular deja de recibir los recordatorios de la cuenta.
  await disablePush().catch(() => undefined)
  stopSync()
  await signOut(auth)
  await clearLocalData()
  try {
    localStorage.removeItem(LINKED_UID_KEY)
  } catch {
    // Sin almacenamiento: no afecta.
  }
}

/** Elimina la cuenta, todos sus datos en la nube y los datos de este dispositivo. */
export async function deleteAccountAndData() {
  const current = auth.currentUser
  if (!current || !user) throw new Error('No hay una sesión iniciada.')
  try {
    const snapshot = await getDocs(records())
    for (let i = 0; i < snapshot.docs.length; i += BATCH_SIZE) {
      const batch = writeBatch(fs)
      for (const d of snapshot.docs.slice(i, i + BATCH_SIZE)) batch.delete(d.ref)
      await batch.commit()
    }
    await deleteDoc(doc(fs, 'members', current.uid)).catch(() => undefined)
    const tokens = await getDocs(collection(fs, 'users', current.uid, 'pushTokens'))
    for (const d of tokens.docs) await deleteDoc(d.ref)
    await deleteDoc(doc(fs, 'users', current.uid, 'push', 'state')).catch(() => undefined)
    stopSync()
    await deleteUser(current)
  } catch (e) {
    throw friendly(e)
  }
  await clearLocalData()
  try {
    localStorage.removeItem(LINKED_UID_KEY)
  } catch {
    // Sin almacenamiento: no afecta.
  }
}

/** Envía el correo de verificación a la cuenta actual. */
export async function sendVerification() {
  if (!auth.currentUser) throw new Error('No hay una sesión iniciada.')
  try {
    await sendEmailVerification(auth.currentUser)
  } catch (e) {
    throw friendly(e)
  }
}

/** Vuelve a comprobar si el correo ya se verificó (tras pulsar el enlace del correo). */
export async function refreshVerification(): Promise<boolean> {
  const current = auth.currentUser
  if (!current) return false
  await current.reload()
  await current.getIdToken(true)
  setStatus({ emailVerified: current.emailVerified })
  await checkAdmin()
  return current.emailVerified
}

export function syncNow() {
  void push()
}

export const pendingChanges = countPending

/** Hay sesión en la nube: los productos nuevos van a la lista común. */
export const canShare = () => !!user

const MAX_VERSIONS = 10
const clean = <T,>(v: T): T => JSON.parse(JSON.stringify(v)) as T

/**
 * Crea un producto de la lista común o lo corrige (corregir, solo el administrador). Al corregir, la
 * versión anterior queda guardada para poder restaurarla. Con código de barras, el código es el id.
 */
export async function saveSharedFood(label: FoodLabel, opts: { id?: string; source: SharedFood['source']; byName: string }): Promise<SharedFood> {
  if (!user) throw new Error('Inicia sesión para guardar en la lista común.')
  const id = opts.id ?? label.barcode ?? crypto.randomUUID()
  const existing = await db.sharedFoods.get(id)
  const now = Date.now()
  const versions: SharedFoodVersion[] = existing
    ? [
        clean({ name: existing.name, brand: existing.brand, barcode: existing.barcode, per100: existing.per100, portion: existing.portion, byName: existing.updatedByName, at: existing.updatedAt }),
        ...existing.versions,
      ].slice(0, MAX_VERSIONS)
    : []
  const item: SharedFood = clean({
    ...label,
    id,
    source: existing?.source ?? opts.source,
    createdBy: existing?.createdBy ?? user.uid,
    createdByName: existing?.createdByName ?? opts.byName,
    createdAt: existing?.createdAt ?? now,
    updatedBy: user.uid,
    updatedByName: opts.byName,
    updatedAt: now,
    versions,
  })
  const { id: _id, ...data } = item
  const write = setDoc(doc(fs, 'sharedFoods', id), data)
  // Sin conexión, Firestore deja la escritura en cola: no esperar más de unos segundos.
  const result = await Promise.race([write.then(() => 'ok' as const), new Promise<'pending'>((r) => setTimeout(() => r('pending'), 4000))]).catch((e) => {
    const code = (e as { code?: string })?.code
    throw new Error(
      code === 'permission-denied'
        ? existing
          ? 'Solo el administrador puede corregir productos de la lista común. Usa «Reportar un error».'
          : 'Sin permiso para guardar en la lista común: falta publicar las reglas de Firestore de productos.'
        : 'No se pudo guardar el producto.',
    )
  })
  if (result === 'pending') void write.catch((e) => console.warn('No se subió el producto', e))
  await db.sharedFoods.put(item)
  return item
}

/** Reporta un error en un producto de la lista común (lo revisa el administrador). */
export async function reportSharedFood(item: SharedFood, message: string, byName: string) {
  if (!user) throw new Error('Inicia sesión para reportar.')
  const report: Omit<FoodReport, 'id'> = { foodId: item.id, foodName: item.name, message, by: user.uid, byName, at: Date.now() }
  await setDoc(doc(collection(fs, 'foodReports')), report)
}

/** Reportes pendientes (solo el administrador, según las reglas). */
export async function listFoodReports(): Promise<FoodReport[]> {
  const snap = await getDocs(collection(fs, 'foodReports'))
  return snap.docs.map((d) => ({ ...(d.data() as Omit<FoodReport, 'id'>), id: d.id })).sort((a, b) => b.at - a.at)
}

export async function resolveFoodReport(id: string) {
  await deleteDoc(doc(fs, 'foodReports', id))
}

/** Elimina un producto de la lista común (solo el administrador, según las reglas). */
export async function deleteSharedFood(id: string) {
  await deleteDoc(doc(fs, 'sharedFoods', id))
  await db.sharedFoods.delete(id)
}

// --- Recordatorios por notificación ---------------------------------------------------------------------
// users/{uid}/pushTokens/{id}: un documento por celular, con su token y la persona activa en él.
// users/{uid}/push/state: resumen del día de cada persona (ver domain/pushFacts.ts).

const PUSH_TOKEN_KEY = 'push.token'

const storedPushToken = () => {
  try {
    return localStorage.getItem(PUSH_TOKEN_KEY) ?? undefined
  } catch {
    return undefined
  }
}

async function tokenId(token: string): Promise<string> {
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token))
  return [...new Uint8Array(hash)].slice(0, 16).map((b) => b.toString(16).padStart(2, '0')).join('')
}

/** Este celular tiene los recordatorios activados (con la cuenta abierta). */
export const pushEnabled = () => !!user && !!storedPushToken()

/** Pide el token de notificaciones de este celular y lo guarda en la cuenta, ligado a la persona activa. */
export async function enablePush(vapidKey: string, registration: ServiceWorkerRegistration, profileId: string) {
  if (!user) throw new Error('Inicia sesión en tu cuenta para recibir recordatorios.')
  const { getMessaging, getToken } = await import('firebase/messaging')
  const token = await getToken(getMessaging(app), { vapidKey, serviceWorkerRegistration: registration })
  if (!token) throw new Error('El celular no entregó un permiso de notificaciones.')
  await setDoc(doc(fs, 'users', user.uid, 'pushTokens', await tokenId(token)), {
    token,
    profileId,
    createdAt: serverTimestamp(),
  })
  try {
    localStorage.setItem(PUSH_TOKEN_KEY, token)
  } catch {
    // Sin almacenamiento: se volverá a pedir el token la próxima vez.
  }
}

/** Cambia la persona de la que recibe recordatorios este celular. */
export async function updatePushProfile(profileId: string) {
  const token = storedPushToken()
  if (!user || !token) return
  await setDoc(doc(fs, 'users', user.uid, 'pushTokens', await tokenId(token)), { profileId }, { merge: true })
}

export async function disablePush() {
  const token = storedPushToken()
  if (!token) return
  try {
    localStorage.removeItem(PUSH_TOKEN_KEY)
  } catch {
    // Sin almacenamiento: no afecta.
  }
  if (user) await deleteDoc(doc(fs, 'users', user.uid, 'pushTokens', await tokenId(token))).catch(() => undefined)
  const { getMessaging, deleteToken } = await import('firebase/messaging')
  await deleteToken(getMessaging(app)).catch(() => undefined)
}

/** Publica el resumen del día de una persona (sin campos vacíos, que Firestore no acepta). */
export async function publishPushFacts(profileId: string, facts: PushFacts) {
  if (!user) return
  const clean = JSON.parse(JSON.stringify(facts)) as PushFacts
  await setDoc(doc(fs, 'users', user.uid, 'push', 'state'), { profiles: { [profileId]: clean }, updatedAt: serverTimestamp() }, { merge: true })
}
