// Modo ahorro de batería: preferencia guardada en el navegador. La escena 3D la lee (city-view: setLowPower) y aplica
// 30 fps como máximo, sin vida ambiental (pájaros, humo, agua animada, nubes) y resolución ≤ 1×.
export const POWER_KEY = 'roma-aeterna:ahorro'

type Store = Pick<Storage, 'getItem' | 'setItem'>
const browser = (): Store | undefined => {
  try { return typeof localStorage === 'undefined' ? undefined : localStorage } catch { return undefined }
}

/** Lee la preferencia. Sin dato guardado, arranca activo si el sistema pide menos movimiento. */
export function readPower(store: Store | undefined = browser(), reducedMotion = false): boolean {
  try {
    const raw = store?.getItem(POWER_KEY)
    if (raw === 'on') return true
    if (raw === 'off') return false
  } catch { /* sin almacenamiento: se usa el valor por defecto */ }
  return reducedMotion
}
export function writePower(on: boolean, store: Store | undefined = browser()) {
  try { store?.setItem(POWER_KEY, on ? 'on' : 'off') } catch { /* preferencia opcional */ }
}

let current: boolean | undefined
const listeners = new Set<(on: boolean) => void>()
export const powerSaver = {
  get(): boolean {
    current ??= readPower(undefined, typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
    return current
  },
  set(on: boolean) {
    current = on
    writePower(on)
    for (const listener of listeners) listener(on)
  },
  listen(listener: (on: boolean) => void) { listeners.add(listener); return () => { listeners.delete(listener) } },
}
