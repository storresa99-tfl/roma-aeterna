// Un solo edificio por tipo (decisión del 11/12/2026). Las partidas guardadas antes de este cambio pueden tener varias casas,
// granjas, aserraderos, canteras, graneros, cuarteles, cuadras, herrerías o templos: al cargarlas se funden en uno.
//
// Fórmula (la misma capacidad que daban todas las copias juntas, nunca menos):
//  - Tipos que escalan (casa, granja, aserradero, cantera, granero): unidades U = suma de los niveles de las copias terminadas.
//    El edificio resultante tiene el nivel L más bajo tal que L × n(L) ≥ U (n(L) = `copiesAt`, copias equivalentes), con tope 25.
//  - Tipos con efecto por nivel (cuartel, cuadras, herrería, templo): E = suma de min(nivel, 10) de las copias. El nivel resultante es
//    el más bajo, no menor que el de la mejor copia, cuyo efecto histórico alcanza E. Los niveles resultantes no cambian con el ajuste suave de los efectos actuales.
//  - El edificio que queda es la copia terminada de solar más bajo del plano (conserva su posición, id y variante). Las demás se derriban.
//  - Las obras de esos tipos se cancelan y se devuelven enteras (lo pagado), con el almacén como tope; las de otros tipos no se tocan.
import { buildings, effectCap, levelUnits, type BuildingKind } from '../data/buildings'
import { layout } from '../data/layout'
import { resources, rules } from '../data/rules'
import { cost, startWaitingWorks, storageCaps } from './city'
import type { Building, State } from './types'

/** Nivel del edificio único que equivale a copias de estos niveles (terminadas). */
export function mergedLevel(kind: BuildingKind, levels: readonly number[]): number {
  const top = Math.max(0, ...levels)
  if (levels.length < 2) return top
  const limit = rules.buildingLevelLimit
  if (buildings[kind].scale) {
    const need = levels.reduce((n, l) => n + l, 0)
    for (let level = 1; level <= limit; level++) if (levelUnits(kind, level) >= need) return Math.max(level, 1)
    return limit
  }
  if (buildings[kind].perLevel) {
    const need = levels.reduce((n, l) => n + Math.min(l, effectCap), 0)
    for (let level = top; level <= limit; level++) if (Math.min(level, buildings[kind].effectCap ?? effectCap) >= need) return level
    return limit
  }
  return top
}

/** Funde en uno los edificios repetidos de cada tipo. Devuelve cuántos edificios se han retirado. */
export function mergeCopies(state: State): number {
  let removed = 0
  const refund = Object.fromEntries(resources.map(r => [r, 0])) as Record<(typeof resources)[number], number>
  const cancel = (building: Building) => {
    const work = state.works.find(w => w.building === building.id)
    if (!work) return
    const paid = work.paid ?? (building.kind === 'quarry' && work.target === 1
      ? { ...cost('quarry', 1), stone: buildings.quarry.cost.stone ?? 0 } : cost(building.kind, work.target))
    for (const r of resources) refund[r] += paid[r]
    state.works = state.works.filter(w => w !== work)
  }
  const kinds = [...new Set(state.buildings.map(b => b.kind))]
  for (const kind of kinds) {
    const list = state.buildings.filter(b => b.kind === kind)
    if (list.length < 2) continue
    const slotOf = (b: Building) => {
      const at = layout[kind].findIndex(s => s.district === b.district && s.x === b.x && s.z === b.z)
      return at < 0 ? Infinity : at
    }
    const done = list.filter(b => b.level > 0)
    const pool = done.length ? done : list
    const survivor = [...pool].sort((a, b) => slotOf(a) - slotOf(b) || a.id - b.id)[0]
    const level = done.length ? mergedLevel(kind, done.map(b => b.level)) : 0
    for (const b of list) if (b !== survivor) { cancel(b); removed++ }
    if (survivor.level !== level) { cancel(survivor); survivor.level = level }
    state.buildings = state.buildings.filter(b => b.kind !== kind || b === survivor)
  }
  const forum = state.buildings.find(b => b.kind === 'forum')!
  const requiredForum = Math.max(...state.buildings.map(b => state.works.find(w => w.building === b.id && b !== forum)?.target ?? b.level))
  const restored = requiredForum > forum.level
  if (restored) {
    cancel(forum)
    forum.level = requiredForum
  }
  if (removed || restored) {
    const caps = storageCaps(state)
    for (const r of resources) state.stock[r] = Math.min(caps[r], state.stock[r] + refund[r])
    startWaitingWorks(state)
  }
  return removed
}
