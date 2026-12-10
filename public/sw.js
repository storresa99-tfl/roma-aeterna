/* Roma Aeterna · service worker escrito a mano (sin dependencias).
 *  · Instalación: precarga el arranque (index, trozos JS/CSS con hash, manifiesto, iconos). La lista y la versión
 *    las rellena `vite.config.ts` al compilar (los marcadores de las dos constantes de abajo); en desarrollo no se registra.
 *  · Trozos con hash (assets/*): primero caché (nunca cambian de contenido).
 *  · Navegación (index): primero red con 4 s de espera, si falla se sirve la caché → se puede jugar sin conexión.
 *  · Ilustraciones pintadas, iconos y tipografías: sirve la caché y la refresca en segundo plano.
 *  · Una versión nueva espera a que se cierren las pestañas antiguas (evita pedir trozos que ya no existen);
 *    la página puede forzarla con postMessage('SKIP_WAITING') desde Ajustes → «Actualizar». */
const VERSION = '__VERSION__'
const PRECACHE = /*__PRECACHE__*/[]
const APP = 'roma-aeterna-app-' + VERSION
const MEDIA = 'roma-aeterna-media'
const scope = self.registration.scope
const abs = path => new URL(path, scope).href
const assetsPath = new URL('assets/', scope).pathname

const store = async (name, request, response) => {
  if (!response || !(response.ok || response.type === 'opaque')) return
  try { await (await caches.open(name)).put(request, response.clone()) } catch { /* cuota llena: se sigue sin guardar */ }
}

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(APP)
    // El arranque es obligatorio; si falta algo opcional no se aborta la instalación.
    const [first, ...rest] = PRECACHE.map(abs)
    await cache.add(first)
    await Promise.allSettled(rest.map(url => cache.add(url)))
  })())
})

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) if (key.startsWith('roma-aeterna-app-') && key !== APP) await caches.delete(key)
    await self.clients.claim()
  })())
})

self.addEventListener('message', event => { if (event.data === 'SKIP_WAITING') self.skipWaiting() })

const timeout = (ms) => new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), ms))

async function networkFirst(request, fallbackUrl) {
  try {
    const response = await Promise.race([fetch(request), timeout(4000)])
    store(APP, fallbackUrl ?? request, response)
    return response
  } catch {
    return (await caches.match(fallbackUrl ?? request, { ignoreSearch: true })) ?? Response.error()
  }
}

async function cacheFirst(request) {
  const hit = await caches.match(request)
  if (hit) return hit
  const response = await fetch(request)
  await store(APP, request, response)
  return response
}

async function staleWhileRevalidate(request) {
  const hit = await caches.match(request)
  const refresh = fetch(request).then(response => { store(MEDIA, request, response); return response }).catch(() => undefined)
  if (hit) { refresh.catch(() => undefined); return hit }
  return (await refresh) ?? Response.error()
}

self.addEventListener('fetch', event => {
  const { request } = event
  if (request.method !== 'GET') return
  const url = new URL(request.url)
  if (request.mode === 'navigate') { event.respondWith(networkFirst(request, abs(''))); return }
  if (url.origin === self.location.origin) {
    if (url.pathname.startsWith(assetsPath)) event.respondWith(cacheFirst(request))
    else if (/\/(art|icons)\//.test(url.pathname) || url.pathname.endsWith('icon.svg')) event.respondWith(staleWhileRevalidate(request))
    else event.respondWith(networkFirst(request))
    return
  }
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') event.respondWith(staleWhileRevalidate(request))
})
