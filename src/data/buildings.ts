import type { Stock, Resource } from './rules'

export type BuildingKind = 'forum' | 'house' | 'farm' | 'sawmill' | 'quarry' | 'granary' | 'wall'
type BuildingData = {
  cost: Partial<Stock>
  copies: readonly [base: number, divisor: number]
  size: number
  maintenance: number
  output?: { resource: Resource; amount: number; workers: number }
  housing?: number
  storage?: Partial<Stock>
  defense?: number
}
export const buildings: Record<BuildingKind, BuildingData> = {
  forum: { cost: { wood: 48, stone: 34, coins: 40 }, copies: [1, 0], size: 2, maintenance: 4, storage: { wood: 135, stone: 135, iron: 90, coins: 2100 } },
  house: { cost: { wood: 27, stone: 9, coins: 10 }, copies: [3, 2], size: 1, maintenance: 1, housing: 180 },
  farm: { cost: { wood: 24, stone: 8, coins: 12 }, copies: [1, 3], size: 1, maintenance: 2, output: { resource: 'wheat', amount: 235, workers: 100 } },
  sawmill: { cost: { wood: 26, stone: 12, coins: 14 }, copies: [1, 4], size: 1, maintenance: 2, output: { resource: 'wood', amount: 32, workers: 55 } },
  quarry: { cost: { wood: 36, stone: 12, coins: 15 }, copies: [1, 4], size: 1, maintenance: 2, output: { resource: 'stone', amount: 27, workers: 55 } },
  granary: { cost: { wood: 30, stone: 14, coins: 12 }, copies: [1, 5], size: 1, maintenance: 2, storage: { wheat: 405 } },
  wall: { cost: { wood: 34, stone: 24, coins: 15 }, copies: [1, 0], size: 1, maintenance: 2, defense: 5 },
}
export const forumPrerequisites = (level: number): readonly [BuildingKind, BuildingKind] =>
  level === 2 ? ['house', 'farm'] : level < 10 ? ['farm', 'wall'] : ['wall', 'quarry']

/** Edificios de la fundación; sus solares salen de `layout` (copia n de cada tipo = layout[kind][n]). */
export const startingBuildings: readonly BuildingKind[] = ['forum', 'house', 'house', 'farm', 'sawmill', 'wall']
