import './painted.css'
import { dimensions } from './dimensions'

// Única lista de recursos, generada a partir de los ficheros que sí se distribuyen.
// Las primeras 19 pinturas de edificios se conservan en la raíz de art/.
export const paintedManifest: Record<string, Set<string>> = Object.fromEntries(
  'buildings headers battle icons heroes units tactics outcomes events eras factions'.split(' ').map(dir => [dir, new Set<string>()]),
)
for (const key of Object.keys(dimensions)) {
  const [dir, id] = key.includes('/') ? key.split('/') : ['buildings', key]
  ;(paintedManifest[dir] ??= new Set()).add(id)
}
export const artPath = (key: string) => key.startsWith('buildings/') && Object.hasOwn(dimensions, key.slice(10)) ? key.slice(10) : key

// No pedir la misma imagen rota en cada repintado. Se reintenta al recuperar la conexión.
const unavailable = new Set<string>()
export const markFailed = (key: string) => unavailable.add(artPath(key))
export const clearFailures = () => unavailable.clear()
let drawingVector = false
export function asVector(render: () => string): string {
  const previous = drawingVector
  drawingVector = true
  try { return render() } finally { drawingVector = previous }
}

const split = (key: string): [string, string] => { const i = key.indexOf('/'); return [key.slice(0, i), key.slice(i + 1)] }

/** ¿Hay imagen pintada para `carpeta/id`? */
export const hasPainted = (key: string): boolean => { const [d, id] = split(key); return !drawingVector && !unavailable.has(artPath(key)) && Object.hasOwn(paintedManifest,d) && paintedManifest[d].has(id) }

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

/** Mantiene el espacio de la pintura durante la descarga y escapa los nombres de las fichas. */
export function painted(key: string, alt = '', css = 'art painted', eager = false): string | undefined {
  if (!hasPainted(key)) return
  const path = artPath(key)
  const size = dimensions[path]
  const attrs = size ? ` width="${size[0]}" height="${size[1]}"` : ''
  const loading = eager || key.startsWith('battle/') || key.startsWith('outcomes/') ? 'eager' : 'lazy'
  return `<img class="${css}" src="${import.meta.env.BASE_URL}art/${path}.webp" alt="${esc(alt)}"${attrs} loading="${loading}" decoding="async" draggable="false">`
}

/** Pintado si existe; si no, el SVG (construido solo en ese caso). */
export const paintedOr = (key: string, alt: string, svg: () => string): string => painted(key, alt) ?? svg()

/** Unidades: imagen exacta de la época o, si falta, la de la época anterior más cercana de la misma categoría. */
export const unitPaintedKey = (category: string, era: number, culture = 'rome'): string | undefined => {
  if (culture !== 'rome') return hasPainted(`units/${category}-${culture}`) ? `units/${category}-${culture}` : undefined
  for (let e = era; e >= 0; e--) if (hasPainted(`units/${category}-${e}`)) return `units/${category}-${e}`
  return undefined
}
