// Tarea programada (GitHub Actions, gratis en repositorios públicos): lee el resumen del día que
// publica la app de cada cuenta y envía un recordatorio a cada celular que lo activó.
// No lee los registros de las personas: solo users/{uid}/push/state y users/{uid}/pushTokens.
//
// Necesita el secreto FIREBASE_SERVICE_ACCOUNT (JSON de una cuenta de servicio del proyecto).
// Se ejecuta con TZ=America/Bogota para que «hoy» y la hora sean los de Colombia.
import { cert, initializeApp } from 'firebase-admin/app'
import { getFirestore } from 'firebase-admin/firestore'
import { getMessaging } from 'firebase-admin/messaging'
import { pushMessage, type PushFacts } from '../../src/domain/pushFacts'

const raw = process.env.FIREBASE_SERVICE_ACCOUNT
if (!raw) {
  console.log('Falta el secreto FIREBASE_SERVICE_ACCOUNT: no se envía nada.')
  process.exit(0)
}

initializeApp({ credential: cert(JSON.parse(raw)) })
const db = getFirestore()
const messaging = getMessaging()
const dryRun = process.env.DRY_RUN === '1'
const now = new Date()

const tokens = await db.collectionGroup('pushTokens').get()
const states = new Map<string, Record<string, PushFacts>>()
let sent = 0
let skipped = 0
let removed = 0

for (const t of tokens.docs) {
  const uid = t.ref.parent.parent?.id
  const { token, profileId } = t.data() as { token?: string; profileId?: string }
  if (!uid || !token || !profileId) continue
  if (!states.has(uid)) {
    const s = await db.doc(`users/${uid}/push/state`).get()
    states.set(uid, (s.get('profiles') as Record<string, PushFacts> | undefined) ?? {})
  }
  const facts = states.get(uid)![profileId]
  const msg = facts && pushMessage(facts, now)
  if (!msg) {
    skipped++
    continue
  }
  if (dryRun) {
    console.log(`[prueba] ${msg.title}: ${msg.body}`)
    continue
  }
  try {
    await messaging.send({
      token,
      data: { title: msg.title, body: msg.body, url: './' },
      webpush: { headers: { TTL: '10800', Urgency: 'high' } },
    })
    sent++
  } catch (e) {
    const code = (e as { code?: string }).code ?? ''
    // El celular ya no acepta avisos (se desinstaló la app o se quitó el permiso): se olvida el token.
    if (code === 'messaging/registration-token-not-registered' || code === 'messaging/invalid-registration-token') {
      await t.ref.delete()
      removed++
    } else {
      console.error(`No se pudo enviar a un celular: ${code || String(e)}`)
    }
  }
}

console.log(`Celulares: ${tokens.size} · enviados: ${sent} · sin pendientes: ${skipped} · tokens vencidos: ${removed}`)
