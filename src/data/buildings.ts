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
  copies: readonly [base: number, divisor: number]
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
/** Niveles que cuentan para los efectos por nivel (más allá solo suben los desbloqueos). */
export const effectCap = 10
export const buildings: Record<BuildingKind, BuildingData> = {
  forum: { cost: { wood: 48, stone: 34, coins: 40 }, copies: [1, 0], size: 2, maintenance: 4, storage: { wood: 135, stone: 135, iron: 90, coins: 2100 }, group: 'basic', era: 0 },
  house: { cost: { wood: 27, stone: 9, coins: 10 }, copies: [3, 2], size: 1, maintenance: 1, housing: 180, group: 'civic', era: 0 },
  farm: { cost: { wood: 24, stone: 8, coins: 12 }, copies: [1, 3], size: 1, maintenance: 2, output: { resource: 'wheat', amount: 235, workers: 100 }, group: 'economy', era: 0 },
  sawmill: { cost: { wood: 26, stone: 12, coins: 14 }, copies: [1, 4], size: 1, maintenance: 2, output: { resource: 'wood', amount: 32, workers: 55 }, group: 'economy', era: 0 },
  quarry: { cost: { wood: 36, stone: 12, coins: 15 }, copies: [1, 4], size: 1, maintenance: 2, output: { resource: 'stone', amount: 27, workers: 55 }, group: 'economy', era: 0 },
  granary: { cost: { wood: 30, stone: 14, coins: 12 }, copies: [1, 5], size: 1, maintenance: 2, storage: { wheat: 405 }, group: 'economy', era: 0 },
  wall: { cost: { wood: 34, stone: 24, coins: 15 }, copies: [1, 0], size: 1, maintenance: 2, defense: 5, group: 'military', era: 0 },

  // Economía
  market: { cost: { wood: 45, stone: 25, coins: 40 }, copies: [1, 0], size: 2, maintenance: 3, group: 'economy', era: 0,
    perLevel: { tradeIncome: 0.03 } },
  port: { cost: { wood: 70, stone: 45, coins: 70 }, copies: [1, 0], size: 2, maintenance: 4, group: 'economy', era: 0, needs: [['market', 1]], minForum: 3,
    perLevel: { tradeIncome: 0.02, tradeRisk: -0.01 } },

  // Militar
  barracks: { cost: { wood: 55, stone: 30, coins: 35 }, copies: [1, 13], size: 2, maintenance: 3, group: 'military', era: 0,
    perLevel: { armySize: 0.02, recruitCost: -0.01 } },
  stables: { cost: { wood: 50, stone: 22, coins: 42 }, copies: [1, 13], size: 2, maintenance: 3, group: 'military', era: 0, needs: [['barracks', 2]], minForum: 2,
    perLevel: { 'attack.cavalry': 0.02 } },
  smithy: { cost: { wood: 38, stone: 40, iron: 10, coins: 40 }, copies: [1, 13], size: 1, maintenance: 3, group: 'military', era: 1, needs: [['barracks', 1]], minForum: 2,
    perLevel: { 'attack.infantry': 0.015, 'attack.ranged': 0.01, 'attack.cavalry': 0.01, defense: 0.01 } },

  // Cívico
  curia: { cost: { wood: 40, stone: 55, coins: 55 }, copies: [1, 0], size: 2, maintenance: 3, group: 'civic', era: 0,
    perLevel: { influence: 0.4, diplomacy: 0.01 } },
  academy: { cost: { wood: 42, stone: 48, coins: 50 }, copies: [1, 0], size: 1, maintenance: 3, group: 'civic', era: 0 },
  library: { cost: { wood: 38, stone: 55, coins: 60 }, copies: [1, 0], size: 1, maintenance: 3, group: 'civic', era: 2, needs: [['academy', 2]],
    perLevel: { culture: 0.03 } },
  temple: { cost: { wood: 30, stone: 60, coins: 45 }, copies: [1, 13], size: 2, maintenance: 3, group: 'civic', era: 0,
    perLevel: { happiness: 0.8, culture: 0.03 } },
  statue: { cost: { wood: 20, stone: 50, coins: 35 }, copies: [1, 0], size: 1, maintenance: 2, group: 'civic', era: 0,
    perLevel: { morale: 0.5 } },
  aqueduct: { cost: { wood: 25, stone: 110, coins: 80 }, copies: [1, 0], size: 2, maintenance: 4, group: 'civic', era: 2, minForum: 4,
    perLevel: { growth: 0.008, plague: -0.04 } },
  baths: { cost: { wood: 45, stone: 85, coins: 90 }, copies: [1, 0], size: 2, maintenance: 5, group: 'civic', era: 3, needs: [['aqueduct', 1]], minForum: 5,
    perLevel: { happiness: 0.7, plague: -0.03, growth: 0.003 } },
}
export const forumPrerequisites = (level: number): readonly [BuildingKind, BuildingKind] =>
  level === 2 ? ['house', 'farm'] : level < 10 ? ['farm', 'wall'] : ['wall', 'quarry']

/** Edificios de la fundación; sus solares salen de `layout` (copia n de cada tipo = layout[kind][n]). */
export const startingBuildings: readonly BuildingKind[] = ['forum', 'house', 'house', 'farm', 'sawmill', 'wall']

/** Orden y grupos del catálogo. */
export const buildingGroups: readonly Exclude<BuildingGroup, 'basic'>[] = ['economy', 'military', 'civic']
