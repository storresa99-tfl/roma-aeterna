// Lógica pura del tutorial y de los consejos de primera visita (sin DOM, para poder probarla).

export const TUTORIAL_KEY = 'roma-aeterna:tutorial'
export const TIPS_KEY = 'roma-aeterna:tips'

export type Store = Pick<Storage, 'getItem' | 'setItem'>
/** `done`: terminado o saltado. `step`: último paso mostrado (0 = el primero). */
export type Progress = { done: boolean; step: number }
export type Rect = { left: number; top: number; width: number; height: number }

/** Almacenamiento del navegador, o undefined si no está disponible (modo privado, SSR, pruebas). */
export const browserStore = (): Store | undefined => {
  try { return typeof localStorage === 'undefined' ? undefined : localStorage } catch { return undefined }
}

export const clampStep = (step: number, total: number) => Math.max(0, Math.min(total - 1, Number.isFinite(step) ? Math.floor(step) : 0))

export function readProgress(store: Store | undefined, total: number): Progress | undefined {
  try {
    const raw = store?.getItem(TUTORIAL_KEY)
    if (!raw) return undefined
    if (raw === 'done') return { done: true, step: 0 }
    const value = JSON.parse(raw) as Partial<Progress>
    if (typeof value !== 'object' || value === null) return undefined
    return { done: value.done === true, step: clampStep(Number(value.step ?? 0), total) }
  } catch { return undefined }
}
export function writeProgress(store: Store | undefined, progress: Progress) {
  try { store?.setItem(TUTORIAL_KEY, JSON.stringify(progress)) } catch { /* Preferencia opcional: nunca bloquea el juego. */ }
}

/** Arranca solo en una partida nueva (sin crónica) y mientras el tutorial no se haya terminado ni saltado. */
export const shouldAutoStart = (progress: Progress | undefined, journalLength: number) => journalLength === 0 && !progress?.done
/** Paso inicial: el guardado si lo hay y no está terminado; si no, el primero. */
export const startingStep = (progress: Progress | undefined) => (progress && !progress.done ? progress.step : 0)
/** Siguiente paso, o 'end' si era el último. */
export const stepAfter = (step: number, total: number): number | 'end' => (step + 1 >= total ? 'end' : step + 1)
export const stepBefore = (step: number) => Math.max(0, step - 1)

/** Rectángulo que abarca varios (los que no existen se descartan). */
export function unionRect(rects: Rect[]): Rect | undefined {
  const valid = rects.filter(r => r.width > 0 && r.height > 0)
  if (!valid.length) return undefined
  const left = Math.min(...valid.map(r => r.left)), top = Math.min(...valid.map(r => r.top))
  const right = Math.max(...valid.map(r => r.left + r.width)), bottom = Math.max(...valid.map(r => r.top + r.height))
  return { left, top, width: right - left, height: bottom - top }
}

export type Placement = { side: 'center' | 'above' | 'below'; left: number; top: number; width: number; tail: number }
/**
 * Coloca el globo de Rómulo: centrado y a lo ancho en vertical; debajo del foco si cabe, encima si no
 * y, si no cabe en ningún lado, donde haya más espacio (aunque tape parte del foco). `tail` es la x de la flecha dentro del globo.
 */
export function placeBubble(target: Rect | undefined, view: { width: number; height: number }, bubbleHeight: number, o: { margin?: number; gap?: number; maxWidth?: number } = {}): Placement {
  const margin = o.margin ?? 12, gap = o.gap ?? 14
  const width = Math.max(0, Math.min(view.width - margin * 2, o.maxWidth ?? 360))
  const left = Math.round((view.width - width) / 2)
  const fit = (top: number) => Math.round(Math.max(margin, Math.min(top, view.height - margin - bubbleHeight)))
  if (!target) return { side: 'center', left, top: fit((view.height - bubbleHeight) / 2), width, tail: width / 2 }
  const below = view.height - (target.top + target.height) - margin
  const above = target.top - margin
  const tail = Math.round(Math.max(22, Math.min(width - 22, target.left + target.width / 2 - left)))
  if (below >= bubbleHeight + gap || (below >= above && above < bubbleHeight + gap))
    return { side: 'below', left, top: fit(target.top + target.height + gap), width, tail }
  return { side: 'above', left, top: fit(target.top - gap - bubbleHeight), width, tail }
}

/* ───────────── Consejos de primera visita ───────────── */

/** Respaldo en memoria para cuando no hay almacenamiento: así el consejo no se repite en la misma sesión. */
const sessionTips = new Set<string>()
export function readTips(store: Store | undefined): string[] {
  let stored: string[] = []
  try {
    const value = JSON.parse(store?.getItem(TIPS_KEY) ?? '[]') as unknown
    if (Array.isArray(value)) stored = value.filter((v): v is string => typeof v === 'string')
  } catch { /* Valor corrupto: se ignora. */ }
  return [...new Set([...stored, ...sessionTips])]
}
export const hasSeenTip = (store: Store | undefined, id: string) => readTips(store).includes(id)
/** Marca un consejo como visto. Devuelve true si era la primera vez. */
export function markTipSeen(store: Store | undefined, id: string): boolean {
  const seen = readTips(store)
  if (seen.includes(id)) return false
  sessionTips.add(id)
  try { store?.setItem(TIPS_KEY, JSON.stringify([...seen, id])) } catch { /* Sin almacenamiento se vuelve a mostrar: no es grave. */ }
  return true
}
