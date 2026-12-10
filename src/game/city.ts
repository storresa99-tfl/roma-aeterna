import { buildings, forumPrerequisites, startingBuildings, type BuildingKind } from '../data/buildings'
import { districts } from '../data/districts'
import { initialStock, resources, rules, storage, taxBands, zeroStock } from '../data/rules'
import type { Action, Building, Plot, State, Variant } from './types'
import type { errors } from '../data/text'
import { globalMods, initSystems } from '../systems/registry'

export type ErrorCode = keyof typeof errors
export class GameError extends Error {
  constructor(public readonly code: ErrorCode) { super(code) }
}

export function startGame(seed: number): State {
  return initSystems({
    year: rules.firstYear, seed: seed >>> 0, stock: { ...initialStock }, people: rules.startingPeople,
    warriors: rules.initialArmy.warriors, cavalry: rules.initialArmy.cavalry, garrison: 0,
    influence: rules.startingInfluence, glory: 0, relief: { value: 0, years: 0 }, foodDeficit: false,
    revolt: false, tax: rules.startingTax, fastLimit: rules.fastYears, districts: [rules.firstDistrict],
    buildings: startingBuildings.map(([kind, x, z], index) => ({
      id: index + 1, kind, x, z, district: rules.firstDistrict, level: 1, variant: index % 3 as Variant,
    })),
    works: [], nextId: startingBuildings.length + 1, journal: [], systems: {},
  })
}

export const builderCount = (state: State) => rules.builders + Math.max(0, Math.floor(globalMods(state).builders ?? 0))
export const forumLevel = (state: State) => state.buildings.find(b => b.kind === 'forum')!.level
export const cost = (kind: BuildingKind, level: number) => {
  const values = zeroStock()
  for (const resource of resources) {
    values[resource] = Math.round((buildings[kind].cost[resource] ?? 0) * rules.costGrowth ** (level - 1))
  }
  return values
}
export const duration = (kind: BuildingKind, level: number) =>
  Math.ceil(level / rules.levelsPerWorkYear) + (buildings[kind].size >= 3 ? rules.largeBuildingExtraYears : 0)
export function copyLimit(state: State, kind: BuildingKind) {
  const [base, divisor] = buildings[kind].copies
  return base + (divisor ? Math.floor(forumLevel(state) / divisor) : 0)
}

export function fits(state: State, kind: BuildingKind, plot: Plot, ignore?: number) {
  const district = districts.find(d => d.id === plot.district)
  if (!district || !state.districts.includes(district.id)) return false
  const size = buildings[kind].size
  const { x, z } = plot
  return Number.isInteger(x) && Number.isInteger(z) && x >= 0 && z >= 0 &&
    x + size <= district.columns && z + size <= district.rows &&
    state.buildings.every(b => {
      if (b.id === ignore || b.district !== plot.district) return true
      const other = buildings[b.kind].size
      return x + size <= b.x || b.x + other <= x || z + size <= b.z || b.z + other <= z
    })
}
export function anyPlot(state: State, kind: BuildingKind) {
  return districts.some(d => state.districts.includes(d.id) &&
    Array.from({ length: d.columns * d.rows }, (_, i) =>
      fits(state, kind, { district: d.id, x: i % d.columns, z: Math.floor(i / d.columns) })).some(Boolean))
}
export function storageCaps(state: State) {
  const caps = { ...storage }
  for (const b of state.buildings) {
    const bonus = buildings[b.kind].storage
    const scale = b.kind === 'forum' ? Math.round(rules.costGrowth ** Math.max(0, b.level - 1)) : b.level
    if (bonus) for (const r of resources) caps[r] += (bonus[r] ?? 0) * scale
  }
  return caps
}
export function requirements(state: State, level: number) {
  return {
    people: rules.forumSecondLevelPopulation + (level - 2) * rules.populationPerForumLevel,
    buildings: forumPrerequisites(level).map(kind => ({
      kind, level: level - 1,
      met: state.buildings.some(b => b.kind === kind && b.level >= level - 1),
    })),
  }
}
export function workError(state: State, kind: BuildingKind, level: number, building?: Building): ErrorCode | undefined {
  if (state.revolt) return 'decision'
  if (building && state.works.some(w => w.building === building.id)) return 'work'
  if (level > rules.buildingLevelLimit) return 'level'
  if (kind !== 'forum' && level > forumLevel(state)) return 'forum'
  if (!building && state.buildings.filter(b => b.kind === kind).length >= copyLimit(state, kind)) return 'copies'
  if (kind === 'forum') {
    const need = requirements(state, level)
    if (state.people < need.people || need.buildings.some(b => !b.met)) return 'prerequisites'
  }
  if (state.works.length >= builderCount(state)) return 'builders'
  if (resources.some(r => state.stock[r] < cost(kind, level)[r])) return 'resources'
}

export function salvage(building: Building) {
  const returned = zeroStock()
  for (let level = 1; level <= building.level; level++) {
    const paid = cost(building.kind, level)
    for (const r of resources) returned[r] += paid[r]
  }
  for (const r of resources) returned[r] = Math.floor(returned[r] * rules.salvage)
  return returned
}

export const negotiationCost = (state: State) =>
  state.warriors < rules.repressionLoss && state.influence < rules.concessionCost
    ? Math.min(state.stock.coins, rules.negotiateCost)
    : rules.negotiateCost

export function dispatch(previous: State, action: Action): State {
  const state = structuredClone(previous)
  if (state.revolt && !['resolve', 'tax', 'limit'].includes(action.kind)) throw new GameError('decision')
  switch (action.kind) {
    case 'tax':
      if (Number.isInteger(action.value) && taxBands[action.value]) state.tax = action.value
      return state
    case 'limit':
      if (Number.isInteger(action.value) && action.value >= 1 && action.value <= rules.fastYears) state.fastLimit = action.value
      return state
    case 'resolve':
      if (!state.revolt) return state
      if (action.choice === 'negotiate') {
        const price = negotiationCost(state)
        if (state.stock.coins < price) throw new GameError('resources')
        state.stock.coins -= price
      } else if (action.choice === 'repress') {
        if (state.warriors < rules.repressionLoss) throw new GameError('noMilitia')
        state.warriors -= rules.repressionLoss
      } else {
        if (state.influence < rules.concessionCost) throw new GameError('noInfluence')
        state.influence -= rules.concessionCost
      }
      state.relief = { value: action.choice === 'repress' ? -rules.repressionPenalty : rules.reliefBonus, years: rules.reliefYears }
      state.revolt = false
      return state
    case 'build': {
      const problem = workError(state, action.building, 1)
      if (problem) throw new GameError(problem)
      if (!fits(state, action.building, action.plot)) throw new GameError('plot')
      const building: Building = { ...action.plot, id: state.nextId++, kind: action.building, level: 0, variant: action.variant }
      state.buildings.push(building)
      queue(state, building)
      return state
    }
    default: {
      const building = state.buildings.find(b => b.id === action.id)
      if (!building) throw new GameError('building')
      if (action.kind === 'variant') {
        building.variant = action.variant
        return state
      }
      if (state.works.some(w => w.building === action.id)) throw new GameError('work')
      if (action.kind === 'move') {
        if (!fits(state, building.kind, action.plot, building.id)) throw new GameError('plot')
        Object.assign(building, action.plot)
      } else if (action.kind === 'demolish') {
        if (building.kind === 'forum') throw new GameError('protected')
        state.buildings = state.buildings.filter(b => b.id !== building.id)
        const caps = storageCaps(state)
        const returned = salvage(building)
        for (const r of resources) state.stock[r] = Math.min(caps[r], state.stock[r] + returned[r])
      } else {
        const problem = workError(state, building.kind, building.level + 1, building)
        if (problem) throw new GameError(problem)
        queue(state, building)
      }
      return state
    }
  }
}

function queue(state: State, building: Building) {
  const target = building.level + 1
  const price = cost(building.kind, target)
  for (const resource of resources) state.stock[resource] -= price[resource]
  state.works.push({ building: building.id, target, years: duration(building.kind, target) })
}
