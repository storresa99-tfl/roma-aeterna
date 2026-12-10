// PWA: registro del service worker (public/sw.js), instalación en la pantalla de inicio y aviso de versión nueva.
// Solo se registra en la versión compilada: en desarrollo (vite dev) un service worker estorbaría.
type InstallPrompt = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }> }
export type InstallState = 'installed' | 'available' | 'ios' | 'manual'
export type PwaEnv = { standalone: boolean; hasPrompt: boolean; userAgent: string; touchPoints: number }

/** Estado de instalación según el entorno (puro, para probarlo). */
export function installStateOf(env: PwaEnv): InstallState {
  if (env.standalone) return 'installed'
  if (env.hasPrompt) return 'available'
  const apple = /iphone|ipad|ipod/i.test(env.userAgent) || (/macintosh/i.test(env.userAgent) && env.touchPoints > 1)
  return apple ? 'ios' : 'manual'
}
export const installText: Record<InstallState, string> = {
  installed: 'Roma Aeterna ya está instalada en este dispositivo.',
  available: 'Instálala para jugar a pantalla completa y sin conexión.',
  ios: 'En Safari pulsa Compartir y elige «Añadir a pantalla de inicio».',
  manual: 'Desde el menú del navegador elige «Instalar aplicación» o «Añadir a pantalla de inicio».',
}

let prompt: InstallPrompt | undefined
let waiting: ServiceWorker | undefined
let reloading = false
const listeners = new Set<() => void>()
const emit = () => { for (const listener of listeners) listener() }
export const onPwaChange = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener) } }

export const installState = (): InstallState => installStateOf({
  standalone: typeof matchMedia === 'function' && (matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true),
  hasPrompt: !!prompt,
  userAgent: navigator.userAgent,
  touchPoints: navigator.maxTouchPoints ?? 0,
})
export const offlineReady = () => 'serviceWorker' in navigator && !!navigator.serviceWorker.controller
export const updateReady = () => !!waiting

export async function promptInstall(): Promise<boolean> {
  if (!prompt) return false
  const event = prompt
  prompt = undefined
  await event.prompt()
  const { outcome } = await event.userChoice
  emit()
  return outcome === 'accepted'
}
/** Activa la versión nueva y recarga cuando el service worker nuevo toma el control. */
export function applyUpdate() { waiting?.postMessage('SKIP_WAITING') }

export function registerPwa() {
  window.addEventListener('beforeinstallprompt', event => { event.preventDefault(); prompt = event as InstallPrompt; emit() })
  window.addEventListener('appinstalled', () => { prompt = undefined; emit() })
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return
  const base = import.meta.env.BASE_URL
  window.addEventListener('load', () => {
    navigator.serviceWorker.register(`${base}sw.js`, { scope: base }).then(registration => {
      const watch = (worker: ServiceWorker | null) => worker?.addEventListener('statechange', () => {
        if (worker.state === 'installed' && navigator.serviceWorker.controller) { waiting = worker; emit() }
        if (worker.state === 'activated') emit()
      })
      if (registration.waiting && navigator.serviceWorker.controller) { waiting = registration.waiting; emit() }
      watch(registration.installing)
      registration.addEventListener('updatefound', () => watch(registration.installing))
    }).catch(() => { /* sin service worker el juego funciona igual, solo que sin modo sin conexión */ })
  })
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (waiting && !reloading) { reloading = true; location.reload() } else emit()
  })
}
