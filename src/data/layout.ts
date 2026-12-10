// Posiciones fijas de los edificios (estilo Grepolis / Guerras Tribales): cada tipo de edificio
// tiene sus solares reservados; el jugador no elige ni mueve. La copia n de un tipo ocupa slots[kind][n].
// Contrato compartido: lo rellena la integración de «edificios fijos»; la escena 3D solo lo lee
// (por ejemplo, para dibujar los solares todavía vacíos o futuros).
import type { BuildingKind } from './buildings'
import type { District } from './districts'

export type Slot = { district: District; x: number; z: number }

/** Solares por tipo, en orden de construcción. Vacío hasta que se rellene. */
export const layout: Partial<Record<BuildingKind, Slot[]>> = {}

/** Solar de la copia `index` (0 = primera) de un tipo, si existe. */
export const slotFor = (kind: BuildingKind, index: number): Slot | undefined => layout[kind]?.[index]
