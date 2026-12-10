// Tropas y flota (§7.2, §7.4). Los nombres visibles están en data/text-army.ts.
import type { Era, UnitCategory } from '../game/contracts'
import type { Stock } from './rules'

export type BuildingReq = 'barracks' | 'stables' | 'range' | 'siegeWorkshop' | 'shipyard'
export type UnitData = {
  id: string
  category: UnitCategory
  era: Era
  attack: number
  defense: number
  hp: number
  cost: Partial<Stock>
  /** Mantenimiento anual por unidad (trigo y denarios; se redondea al total). */
  upkeep: { wheat: number; coins: number }
  /** Población que ocupa (tripulación en barcos). */
  workers: number
  building: { id: BuildingReq; level: number }
  tech?: string
  /** Siguiente unidad en la línea de reentrenamiento. */
  upgradesTo?: string
  /** Quinquerreme con corvus: bonus al abordaje. */
  corvus?: boolean
}

// id, categoría, época, ataque, defensa, vida, coste, mantenimiento [trigo, denarios], ocupa, edificio [id, nivel], tecnología, mejora
type Row = [string, UnitCategory, Era, number, number, number, Partial<Stock>, [number, number], number, [BuildingReq, number], string?, string?]
const rows: Row[] = [
  // Época 0: Monarquía
  ['curiaWarrior', 'infantry', 0, 10, 8, 30, { wood: 6, coins: 8 }, [0.4, 0.15], 1, ['barracks', 1], undefined, 'phalanxServian'],
  ['celeres', 'cavalry', 0, 14, 6, 28, { wood: 10, coins: 22 }, [0.6, 0.25], 1, ['stables', 1], undefined, 'equites'],
  ['slinger', 'ranged', 0, 9, 4, 22, { wood: 4, coins: 6 }, [0.35, 0.12], 1, ['range', 1], undefined, 'velites'],
  // Época 1: República primeriza
  ['phalanxServian', 'infantry', 1, 13, 12, 36, { wood: 8, iron: 3, coins: 14 }, [0.4, 0.17], 1, ['barracks', 2], undefined, 'manipularLegion'],
  ['manipularLegion', 'infantry', 1, 16, 13, 38, { wood: 8, iron: 6, coins: 20 }, [0.4, 0.2], 1, ['barracks', 3], 'military.maniple', 'veteranManiple'],
  ['equites', 'cavalry', 1, 18, 9, 32, { wood: 12, iron: 4, coins: 30 }, [0.6, 0.28], 1, ['stables', 2], undefined, 'gallicAuxCavalry'],
  ['velites', 'ranged', 1, 12, 5, 24, { wood: 6, iron: 2, coins: 12 }, [0.35, 0.15], 1, ['range', 2], undefined, 'sagittarii'],
  ['ram', 'siege', 1, 25, 6, 60, { wood: 60, iron: 10, coins: 40 }, [0.5, 0.3], 4, ['siegeWorkshop', 1], 'siege.ram', 'ballista'],
  // Época 2: Guerras Púnicas
  ['veteranManiple', 'infantry', 2, 19, 15, 40, { wood: 8, iron: 9, coins: 26 }, [0.4, 0.22], 1, ['barracks', 4], 'military.veteranManiple', 'cohortLegionary'],
  ['numidianCavalry', 'cavalry', 2, 20, 7, 30, { wood: 6, iron: 2, coins: 34 }, [0.55, 0.3], 1, ['stables', 3], 'diplomacy.numidianAlliance'],
  ['cretanArchers', 'ranged', 2, 15, 5, 24, { wood: 6, iron: 3, coins: 24 }, [0.35, 0.2], 1, ['range', 3], 'military.cretanArchers', 'sagittarii'],
  ['ballista', 'siege', 2, 30, 6, 50, { wood: 70, iron: 20, coins: 60 }, [0.5, 0.35], 4, ['siegeWorkshop', 2], 'siege.ballista', 'scorpion'],
  ['siegeTower', 'siege', 2, 22, 10, 90, { wood: 120, iron: 15, coins: 70 }, [0.5, 0.4], 5, ['siegeWorkshop', 3], 'siege.tower', 'onager'],
  // Época 3: República tardía
  ['cohortLegionary', 'infantry', 3, 23, 17, 44, { wood: 8, iron: 12, coins: 32 }, [0.4, 0.25], 1, ['barracks', 5], 'military.marianReform', 'imperialLegionary'],
  ['gallicAuxCavalry', 'cavalry', 3, 24, 8, 34, { wood: 8, iron: 4, coins: 36 }, [0.55, 0.3], 1, ['stables', 4], undefined, 'alaeAuxiliary'],
  ['sagittarii', 'ranged', 3, 19, 5, 26, { wood: 7, iron: 4, coins: 28 }, [0.35, 0.22], 1, ['range', 4], undefined, 'syrianArcher'],
  ['scorpion', 'siege', 3, 36, 6, 50, { wood: 70, iron: 26, coins: 80 }, [0.5, 0.4], 4, ['siegeWorkshop', 4], 'siege.scorpion', 'onager'],
  ['onager', 'siege', 3, 44, 8, 70, { wood: 90, iron: 30, coins: 100 }, [0.5, 0.45], 5, ['siegeWorkshop', 5], 'siege.onager'],
  // Época 4: Alto Imperio
  ['imperialLegionary', 'infantry', 4, 27, 20, 48, { wood: 8, iron: 14, coins: 38 }, [0.4, 0.28], 1, ['barracks', 6], undefined, 'vexillation'],
  ['praetorian', 'infantry', 4, 34, 22, 52, { wood: 10, iron: 18, coins: 60 }, [0.5, 0.45], 1, ['barracks', 8], 'military.praetorians'],
  ['alaeAuxiliary', 'cavalry', 4, 29, 10, 36, { wood: 8, iron: 6, coins: 42 }, [0.55, 0.32], 1, ['stables', 5], undefined, 'mobileCavalry'],
  ['syrianArcher', 'ranged', 4, 24, 6, 28, { wood: 8, iron: 4, coins: 34 }, [0.35, 0.25], 1, ['range', 5], 'military.syrianArchers', 'horseArcher'],
  // Época 5: Crisis del siglo III
  ['vexillation', 'infantry', 5, 26, 20, 48, { wood: 8, iron: 14, coins: 34 }, [0.4, 0.28], 1, ['barracks', 6], undefined, 'comitatensis'],
  ['mobileCavalry', 'cavalry', 5, 33, 12, 40, { wood: 10, iron: 8, coins: 48 }, [0.55, 0.35], 1, ['stables', 6], 'military.gallienusCavalry', 'cataphract'],
  ['horseArcher', 'ranged', 5, 28, 8, 34, { wood: 10, iron: 6, coins: 44 }, [0.5, 0.35], 1, ['range', 6], 'military.horseArchers', 'lateArcher'],
  // Época 6: Bajo Imperio
  ['comitatensis', 'infantry', 6, 31, 24, 54, { wood: 10, iron: 16, coins: 44 }, [0.45, 0.32], 1, ['barracks', 7]],
  ['limitaneus', 'infantry', 6, 20, 22, 46, { wood: 6, iron: 8, coins: 20 }, [0.4, 0.2], 1, ['barracks', 5]],
  ['cataphract', 'cavalry', 6, 40, 20, 62, { wood: 14, iron: 24, coins: 80 }, [0.7, 0.5], 1, ['stables', 7], 'military.cataphracts'],
  ['lateArcher', 'ranged', 6, 29, 8, 32, { wood: 8, iron: 6, coins: 36 }, [0.4, 0.28], 1, ['range', 6]],
  ['foederati', 'infantry', 6, 32, 12, 44, { wood: 6, iron: 6, coins: 50 }, [0.5, 0.4], 1, ['barracks', 4], 'diplomacy.foederati'],
  // Flota (§7.4): cada unidad es un barco; «workers» es la tripulación abstracta.
  ['trireme', 'naval', 2, 12, 8, 40, { wood: 60, iron: 8, coins: 80 }, [1, 0.6], 20, ['shipyard', 1], 'naval.shipbuilding', 'quinquereme'],
  ['quinquereme', 'naval', 2, 20, 12, 70, { wood: 110, iron: 20, coins: 150 }, [1.6, 1], 30, ['shipyard', 2], 'naval.corvus'],
  ['liburna', 'naval', 3, 16, 8, 45, { wood: 70, iron: 12, coins: 100 }, [1, 0.7], 18, ['shipyard', 3], 'naval.liburna'],
]

export const units: Record<string, UnitData> = Object.fromEntries(rows.map(([id, category, era, attack, defense, hp, cost, [wheat, coins], workers, [b, level], tech, upgradesTo]) =>
  [id, { id, category, era, attack, defense, hp, cost, upkeep: { wheat, coins }, workers, building: { id: b, level }, tech, upgradesTo,
    ...(id === 'quinquereme' ? { corvus: true } : {}) } satisfies UnitData]))
export const unitIds = Object.keys(units)
export const isUnit = (id: string) => Object.hasOwn(units, id)
export const unitsOf = (category: UnitCategory) => Object.values(units).filter(u => u.category === category)
/** Unidad por defecto de cada categoría y época (para generar fuerzas enemigas abstractas). */
export const defaultUnit = (category: UnitCategory, era: Era) =>
  Object.values(units).filter(u => u.category === category && u.era <= era && !u.tech?.startsWith('diplomacy.')).sort((a, b) => b.era - a.era || b.attack - a.attack)[0]
/** Reentrenar cuesta la mitad del coste de la unidad destino, por unidad. */
export const retrainShare = 0.5
export const retrainCost = (from: string, count = 1): Partial<Stock> | undefined => {
  const to = units[from]?.upgradesTo
  if (!to) return undefined
  return Object.fromEntries(Object.entries(units[to].cost).map(([k, v]) => [k, Math.ceil(v * retrainShare * count)]))
}
/** Años que tarda el entrenamiento y el reentrenamiento. */
export const trainingYears = 1
/** Edificios y tecnologías que otros sistemas deben definir (el motor los concilia). */
export const requiredIds = {
  buildings: [...new Set(Object.values(units).map(u => u.building.id))].sort() as BuildingReq[],
  techs: [...new Set(Object.values(units).flatMap(u => u.tech ? [u.tech] : []))].sort(),
}
