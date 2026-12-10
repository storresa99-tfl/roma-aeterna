// Orden de la lista de pueblos (amistad, amenaza, cercanía). Funciones puras: sin DOM.
import { factions } from '../data/factions'
import { regions } from '../data/regions'
import type { FactionId } from '../game/contracts'
import { esteemOf, powerRatio, relationOf, traitsOf, type DiplomacyState, type World } from '../game/diplomacy'

export type DipSort = 'priority' | 'friend' | 'threat' | 'near'
export const dipSorts: readonly DipSort[] = ['priority', 'friend', 'threat', 'near']

/** Amenaza 1–5: pueblos más fuertes que Roma, belicosos, en guerra o con rumores de traición pesan más. */
export function threatOf(s: DiplomacyState, f: FactionId, world: World): number {
  const ratio = powerRatio(world, f)
  const temper = traitsOf(s, f).temper
  const score = (1 / ratio) * (0.6 + temper * 0.15) + (relationOf(s, f).war ? 1 : 0) + (s.warnings[f] !== undefined ? 0.5 : 0)
  return score < 0.7 ? 1 : score < 1 ? 2 : score < 1.4 ? 3 : score < 2 ? 4 : 5
}
/** Distancia (0–1 del lienzo del mapa) desde Roma a la región de origen más cercana del pueblo. */
export function distanceOf(f: FactionId): number {
  const roma = regions.roma
  const homes = factions[f].home
  if (!homes.length) return 1
  return Math.min(...homes.map(id => Math.hypot(regions[id].x - roma.x, regions[id].y - roma.y)))
}
/** Cercanía 1–5 (5 = a las puertas de Roma). */
export const nearnessOf = (f: FactionId): number => {
  const d = distanceOf(f)
  return d < 0.07 ? 5 : d < 0.15 ? 4 : d < 0.25 ? 3 : d < 0.4 ? 2 : 1
}

/** Ordena una copia de `list`. `priority` respeta el orden recibido; el resto desempata por el orden recibido. */
export function sortFactions(list: readonly FactionId[], sort: DipSort, s: DiplomacyState, year: number, world: World): FactionId[] {
  const key: Record<DipSort, (f: FactionId) => number> = {
    priority: () => 0,
    friend: f => -esteemOf(s, f, year, world).total,
    threat: f => -(threatOf(s, f, world) * 100 + (relationOf(s, f).war ? 50 : 0) + (1 - distanceOf(f))),
    near: f => distanceOf(f),
  }
  return list.map((f, i) => ({ f, i, k: key[sort](f) })).sort((a, b) => a.k - b.k || a.i - b.i).map(x => x.f)
}
