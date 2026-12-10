// Efectos globales de los edificios cívicos, militares y comerciales (`perLevel` en data/buildings.ts).
// No guarda nada: el slice es un marcador vacío y los modificadores salen de los edificios terminados.
import { buildings, effectCap } from '../data/buildings'
import { sumMods, type Mods } from '../game/contracts'
import type { State } from '../game/types'
import { registerSystem } from './registry'

export const KEY = 'cityBuildings'

/** Modificadores de los edificios terminados: nivel (hasta `effectCap`) × efecto por nivel, sumando las copias. */
export function buildingMods(state: State): Mods {
  const all: Mods[] = []
  for (const b of state.buildings) {
    const per = buildings[b.kind].perLevel
    if (!per || b.level < 1) continue
    const n = Math.min(b.level, effectCap)
    all.push(Object.fromEntries(Object.entries(per).map(([k, v]) => [k, v * n])) as Mods)
  }
  return sumMods(...all)
}

registerSystem({
  key: KEY,
  order: 5,
  init: () => ({}),
  validate: value => !!value && typeof value === 'object' && !Array.isArray(value),
  mods: buildingMods,
})
