// Service worker mínimo: permite instalar la app y mostrar el número en su ícono.
// No guarda nada en caché, así que cada visita usa la versión publicada.
self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()))
