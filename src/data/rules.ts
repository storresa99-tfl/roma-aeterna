export const resources = ['wheat', 'wood', 'stone', 'iron', 'coins'] as const
export type Resource = typeof resources[number]
export type Stock = Record<Resource, number>
export const zeroStock = (): Stock => ({ wheat: 0, wood: 0, stone: 0, iron: 0, coins: 0 })
export const initialStock: Stock = { wheat: 200, wood: 200, stone: 100, iron: 0, coins: 100 }
export const storage: Stock = { wheat: 480, wood: 850, stone: 850, iron: 600, coins: 5000 }
export const rules = {
  workQueueLimit: 5, workRefund: 0.8, maxBuilders: 7, forumBuildersEvery: 6,
  firstYear: -753, lastYear: 476, builders: 2, startingPeople: 300,
  initialArmy: { warriors: 50, cavalry: 10 },
  startingTax: 2, startingInfluence: 10, forumSecondLevelPopulation: 350, populationPerForumLevel: 90,
  buildingLevelLimit: 25, costGrowth: 1.42, salvage: 0.5,
  levelsPerWorkYear: 5, largeBuildingExtraYears: 1,
  thirdBuilderPopulation: 325, administrationPerPerson: 0.075, administrationScale: 12000, maintenanceExponent: 1.7,
  festival: { baseCost: 45, perForum: 18, reserveShare: 0.08, happiness: 7, culture: 0.2, years: 4 },
  lateAdministration: [1, 1.1, 1.25, 1.5, 1.7, 1.9, 2.05] as readonly number[],
  lateFarmEfficiency: [1, 0.91, 0.78, 0.71, 0.65, 0.61, 0.59] as readonly number[],
  grainPerPerson: 0.55, grainPerSoldier: 0.4,
  upkeepPerSoldier: 0.3, soldierUpkeepEra: 0.5, baseTaxPerPerson: 0.36, taxPerForumLevel: 0.002,
  overcrowdingAt: 0.9, overcrowdingPenalty: 8, faminePenalty: 22,
  corruption: 0.12, corruptionPerPerson: 0.000005, corruptionMax: 0.25, baseHappiness: 50, patricianShare: 0.1,
  /** Descontento por tamaño: −1 de felicidad cada `per` habitantes (máx. `max`). */
  sizeUnrest: { per: 6000, max: 10 },
  patricianTaxSensitivity: 0.5, growth: 0.014, happinessGrowthMin: 0.5,
  /** Crecimiento extra de una ciudad pequeña: ×(1 + boost·(1 − habitantes/until)), para no esperar 10 años al Foro 2. */
  earlyGrowthBoost: 1.5, earlyGrowthUntil: 1500,
  revoltChance: 0.15, revoltThreshold: 20, negotiateCost: 45,
  repressionLoss: 8, repressionPenalty: 12, concessionCost: 12,
  reliefBonus: 10, reliefYears: 3, fastYears: 10,
  slots: [1, 2, 3], firstDistrict: 'palatine',
} as const

export const taxBands = [
  { rate: 0.4, happiness: 10 },
  { rate: 0.7, happiness: 5 },
  { rate: 1, happiness: 0 },
  { rate: 1.3, happiness: -12 },
  { rate: 1.6, happiness: -28 },
] as const

export const productivityBands = [
  { from: 80, multiplier: 1.2 }, { from: 60, multiplier: 1.1 },
  { from: 40, multiplier: 1 }, { from: 20, multiplier: 0.75 },
  { from: 0, multiplier: 0.5 },
] as const

export const eras = [-753, -509, -264, -133, -27, 235, 284] as const
