// Service worker mínimo: permite instalar la app, mostrar el número en su ícono y recibir los
// recordatorios por notificación. No guarda nada en caché, así que cada visita usa la versión publicada.
self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()))

// Recordatorio enviado por la tarea programada (Firebase Cloud Messaging, mensaje de datos).
self.addEventListener('push', (event) => {
  let payload = {}
  try {
    payload = event.data ? event.data.json() : {}
  } catch {
    payload = { data: { body: event.data ? event.data.text() : '' } }
  }
  const msg = payload.data || payload.notification || payload
  const title = msg.title || 'Recordatorio'
  // iPhone exige mostrar una notificación por cada mensaje recibido.
  event.waitUntil(
    self.registration.showNotification(title, {
      body: msg.body || '',
      icon: 'brand/icon-192.png',
      tag: 'today',
      renotify: true,
      data: { url: msg.url || './' },
    }),
  )
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const url = new URL(event.notification.data?.url || './', self.registration.scope).href
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windows) => {
      const open = windows.find((w) => w.url.startsWith(self.registration.scope))
      if (open) return open.focus()
      return self.clients.openWindow(url)
    }),
  )
})
