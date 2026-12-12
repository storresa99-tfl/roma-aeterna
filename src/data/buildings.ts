import type { Mods } from '../game/contracts'
import type { Stock, Resource } from './rules'

export type BuildingKind =
  | 'forum' | 'house' | 'farm' | 'sawmill' | 'quarry' | 'granary' | 'wall'
  | 'barracks' | 'stables' | 'smithy' | 'market' | 'curia' | 'academy' | 'library' | 'temple'
  | 'statue' | 'port' | 'baths' | 'aqueduct'
/** Grupo del catálogo «Construir». */
export type BuildingGroup = 'basic' | 'economy' | 'military' | 'civic'
type BuildingData = {
  cost: Partial<Stock>
  /**
   * Un solo edificio por tipo. Los que antes admitían varias copias (casas, granjas, aserraderos, canteras y graneros)
   * sustituyen las copias por una curva por nivel: a nivel L rinden como `L × n(L)` edificios de nivel 1, con
   * n(L) = start + perLevel × (L − 1) (las «copias equivalentes»). Sin `scale`, n = 1.
   */
  scale?: readonly [start: number, perLevel: number]
  /** Niveles con efecto completo (`perLevel`) para este tipo; por omisión `effectCap`. */
  effectCap?: number
  size: number
  maintenance: number
  output?: { resource: Resource; amount: number; workers: number }
  housing?: number
  storage?: Partial<Stock>
  defense?: number
  group: BuildingGroup
  /** Época mínima (índice de `eras`) para empezar a construirlo. */
  era: number
  /** Edificios (y nivel) que deben existir ya para construir la primera copia. */
  needs?: readonly (readonly [BuildingKind, number])[]
  /** Nivel de Foro mínimo para construirlo. */
  minForum?: number
  /** Modificadores globales por nivel (se aplican hasta `effectCap` niveles). */
  perLevel?: Mods
}
/** Niveles que cuentan por entero para los efectos por nivel. Pasado el umbral, cada nivel cuenta una décima. */
export const effectCap = 10
/** Copias equivalentes n(L) de un edificio a nivel `level` (1 si el tipo no escala). */
export const copiesAt = (kind: BuildingKind, level: number) => {
  const scale = buildings[kind].scale
  return scale ? scale[0] + scale[1] * Math.max(0, level - 1) : 1
}
/** Multiplicador de rendimiento por nivel: producción, puestos de trabajo, vivienda y almacén = valor base × `levelUnits`. */
export const levelUnits = (kind: BuildingKind, level: number) => level * copiesAt(kind, level)
/** Tope del multiplicador de coste. Con n(L) completo, subir de nivel costaría más que el almacén (el coste crece 1,42^nivel, igual que el Foro). */
export const costCopiesCap = 3
export const costFactor = (kind: BuildingKind, level: number) => Math.min(copiesAt(kind, level), costCopiesCap)
/** Niveles que cuentan para los efectos de este tipo. */
export const effectLevels = (kind: BuildingKind, level: number) => {
  const threshold = buildings[kind].effectCap ?? effectCap
  return Math.min(level, threshold) + Math.max(0, level - threshold) / 10
}
export const buildings: Record<BuildingKind, BuildingData> = {
  forum: { cost: { wood: 48, stone: 34, coins: 40 }, size: 2, maintenance: 4, storage: { wood: 135, stone: 135, iron: 90, coins: 400 }, group: 'basic', era: 0 },
  house: { cost: { wood: 27, stone: 9, coins: 10 }, scale: [2, 0.5], size: 1, maintenance: 1, housing: 180, group: 'civic', era: 0 },
  farm: { cost: { wood: 24, stone: 8, coins: 12 }, scale: [1, 0.3334], size: 1, maintenance: 2, output: { resource: 'wheat', amount: 235, workers: 100 }, group: 'economy', era: 0 },
  sawmill: { cost: { wood: 26, stone: 12, coins: 14 }, scale: [1, 0.25], size: 1, maintenance: 2, output: { resource: 'wood', amount: 32, workers: 55 }, group: 'economy', era: 0 },
  quarry: { cost: { wood: 36, stone: 12, coins: 15 }, scale: [1, 0.25], size: 1, maintenance: 2, output: { resource: 'stone', amount: 27, workers: 55 }, group: 'economy', era: 0 },
  granary: { cost: { wood: 30, stone: 14, coins: 12 }, scale: [1, 0.21], size: 1, maintenance: 2, storage: { wheat: 405 }, group: 'economy', era: 0 },
  wall: { cost: { wood: 34, stone: 24, coins: 15 }, size: 1, maintenance: 2, defense: 5, group: 'military', era: 0 },

  // Economía
  market: { cost: { wood: 45, stone: 25, coins: 40 }, size: 2, maintenance: 3, group: 'economy', era: 0,
    perLevel: { tradeIncome: 0.03 } },
  port: { cost: { wood: 70, stone: 45, coins: 70 }, size: 2, maintenance: 5, group: 'economy', era: 1, needs: [['market', 1]], minForum: 3,
    perLevel: { tradeIncome: 0.02, tradeRisk: 0.01 } },

  // Militar
  barracks: { cost: { wood: 55, stone: 30, coins: 35 }, effectCap: 20, size: 2, maintenance: 3, group: 'military', era: 0,
    perLevel: { armySize: 0.02, recruitCost: -0.01 } },
  stables: { cost: { wood: 50, stone: 22, coins: 42 }, effectCap: 20, size: 2, maintenance: 3, group: 'military', era: 0, needs: [['barracks', 2]], minForum: 2,
    perLevel: { 'attack.cavalry': 0.02 } },
  smithy: { cost: { wood: 38, stone: 40, iron: 10, coins: 40 }, effectCap: 20, size: 1, maintenance: 3, group: 'military', era: 1, needs: [['barracks', 1]], minForum: 2,
    perLevel: { 'attack.infantry': 0.015, 'attack.ranged': 0.01, 'attack.cavalry': 0.01, defense: 0.01 } },

  // Cívico
  curia: { cost: { wood: 40, stone: 55, coins: 55 }, size: 2, maintenance: 3, group: 'civic', era: 0,
    perLevel: { influence: 0.4, diplomacy: 0.01 } },
  academy: { cost: { wood: 42, stone: 48, coins: 50 }, size: 1, maintenance: 3, group: 'civic', era: 0 },
  library: { cost: { wood: 38, stone: 55, coins: 60 }, size: 1, maintenance: 3, group: 'civic', era: 2, needs: [['academy', 2]],
    perLevel: { culture: 0.03 } },
  temple: { cost: { wood: 30, stone: 60, coins: 45 }, effectCap: 20, size: 2, maintenance: 3, group: 'civic', era: 0,
    perLevel: { happiness: 0.8, culture: 0.03 } },
  statue: { cost: { wood: 20, stone: 50, coins: 35 }, size: 1, maintenance: 2, group: 'civic', era: 0,
    perLevel: { morale: 0.5 } },
  aqueduct: { cost: { wood: 25, stone: 110, coins: 80 }, size: 2, maintenance: 5, group: 'civic', era: 2, minForum: 4,
    perLevel: { growth: 0.008, plague: -0.04 } },
  baths: { cost: { wood: 45, stone: 85, coins: 90 }, size: 2, maintenance: 6, group: 'civic', era: 4, needs: [['aqueduct', 1]], minForum: 5,
    perLevel: { happiness: 0.7, plague: -0.03, growth: 0.003 } },
}
export const forumPrerequisites = (level: number): readonly [BuildingKind, BuildingKind] =>
  level === 2 ? ['house', 'farm'] : level < 10 ? ['farm', 'wall'] : ['wall', 'quarry']

/** Edificios de la fundación; sus solares salen de `layout` (un solo edificio por tipo: el primer solar libre de su lista). */
export const startingBuildings: readonly BuildingKind[] = ['forum', 'house', 'farm', 'sawmill', 'wall']

/** Orden y grupos del catálogo. */
export const buildingGroups: readonly Exclude<BuildingGroup, 'basic'>[] = ['economy', 'military', 'civic']
