import type { BuildingKind } from '../data/buildings'
import type { District } from '../data/districts'
import type { Resource, Stock, rules } from '../data/rules'

export type Slot = typeof rules.slots[number]
export type Variant = 0 | 1 | 2
export type Plot = { district: District; x: number; z: number }
export type Building = Plot & { id: number; kind: BuildingKind; level: number; variant: Variant }
export type Work = { building: number; target: number; years: number }
export type Signal = 'research' | 'hostileArmy' | 'senate' | 'choice' | 'subjectRevolt' | 'heroAppeared' | 'heroDied'
export type Stop =
  | { kind: Signal | 'era' | 'limit' | 'revolt' | 'end' | 'manual' }
  | { kind: 'construction'; building: BuildingKind; level: number }
  | { kind: 'zero' | 'full'; resource: Resource }

export type YearReport = {
  year: number
  gross: Stock
  delta: Stock
  wasted: Stock
  unmet: Stock
  population: number
  happiness: number
  populationAfter: number
  happinessAfter: number
  taxes: number
  upkeep: number
  grain: number
  unlocked: District[]
  stops: Stop[]
  /** Líneas de crónica de los sistemas (desde la versión 3 del guardado). */
  chronicle?: { text: string; tone?: 'good' | 'bad' | 'neutral' }[]
}
export type State = {
  year: number
  seed: number
  stock: Stock
  people: number
  tax: number
  warriors: number
  cavalry: number
  garrison: number
  influence: number
  glory: number
  relief: { value: number; years: number }
  foodDeficit: boolean
  revolt: boolean
  fastLimit: number
  buildings: Building[]
  works: Work[]
  districts: District[]
  nextId: number
  journal: YearReport[]
  /** Slices de los sistemas registrados (src/systems). */
  systems: Record<string, unknown>
}
export type Action =
  | { kind: 'build'; building: Exclude<BuildingKind, 'forum'>; plot: Plot; variant: Variant }
  | { kind: 'upgrade' | 'demolish'; id: number }
  | { kind: 'move'; id: number; plot: Plot }
  | { kind: 'variant'; id: number; variant: Variant }
  | { kind: 'tax' | 'limit'; value: number }
  | { kind: 'resolve'; choice: 'negotiate' | 'repress' | 'concede' }
