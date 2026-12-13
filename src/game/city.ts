import { buildings, copiesAt, costFactor, forumPrerequisites, levelUnits, startingBuildings, type BuildingKind } from '../data/buildings'
import { layout, slotAt, slotFor, type Slot as LayoutSlot } from '../data/layout'
import { initialStock, resources, rules, storage, taxBands, zeroStock, type Stock } from '../data/rules'
import type { Action, Building, Plot, State, Variant, Work } from './types'
import type { errors } from '../data/text'
import { eraIndex, globalMods, initSystems } from '../systems/registry'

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
    buildings: startingBuildings.map((kind, index) => {
      const n = startingBuildings.slice(0, index).filter(k => k === kind).length
      return { id: index + 1, kind, ...plotOf(slotFor(kind, n)!), level: 1, variant: index % 3 as Variant }
    }),
    works: [], nextId: startingBuildings.length + 1, journal: [], systems: {},
  })
}

/** Mantenimiento anual. Los tipos que escalan (casas, granjas…) pagan por las copias equivalentes `copiesAt`. */
export const buildingMaintenance = (kind: BuildingKind, level: number) =>
  Math.round(buildings[kind].maintenance * level ** rules.maintenanceExponent * copiesAt(kind, level))
export const builderCount = (state: State) => Math.min(rules.maxBuilders, rules.builders +
  Number(state.people >= rules.thirdBuilderPopulation) + Math.floor(forumLevel(state) / rules.forumBuildersEvery) +
  Math.max(0, Math.floor(globalMods(state).builders ?? 0)))
export const activeWorkCount = (state: State) => state.works.filter(work => !work.waiting).length
export function startWaitingWorks(state: State) {
  let available = builderCount(state) - activeWorkCount(state)
  for (const work of state.works) if (work.waiting && available > 0) {
    delete work.waiting
    available--
  }
}
/** Plazo estimado con los constructores actuales y el orden de la cola. */
export function workEta(state: State, order: Work) {
  if (!order.waiting) return order.years
  const availability = state.works.filter(work => !work.waiting).map(work => work.years)
  while (availability.length < builderCount(state)) availability.push(0)
  for (const work of state.works) {
    if (!work.waiting) continue
    availability.sort((a, b) => a - b)
    availability[0] += work.years
    if (work === order) return availability[0]
  }
  return order.years
}
export function workRefund(state: State, work: Work) {
  const b = state.buildings.find(item => item.id === work.building)!
  const paid = work.paid ?? cost(b.kind, work.target)
  return Object.fromEntries(resources.map(resource => [resource, Math.floor(paid[resource] * (work.ordered===state.year?1:rules.workRefund))])) as Stock
}
export const forumLevel = (state: State) => state.buildings.find(b => b.kind === 'forum')!.level
/** Nivel más alto ya terminado de un tipo de edificio (0 si no hay ninguno; una obra en curso no cuenta). */
export const buildingLevel = (state: State, kind: BuildingKind | string) =>
  state.buildings.reduce((n, b) => (b.kind as string) === kind ? Math.max(n, b.level) : n, 0)
/** ¿Hay un edificio de ese tipo terminado, al menos del nivel indicado? */
export const hasBuilding = (state: State, kind: BuildingKind | string, minLevel = 1) => buildingLevel(state, kind) >= minLevel
/** Héroes que pueden estar en servicio a la vez: depende del nivel de la Estatua del héroe (0 = no se puede reclutar). */
export const heroCap = (state: State) => {
  const level = buildingLevel(state, 'statue')
  return level < 1 ? 0 : 1 + Math.floor((level - 1) / 2)
}
/** Requisitos para empezar un edificio nuevo: época, edificios previos y nivel del Foro. */
export function gate(state: State, kind: BuildingKind) {
  const data = buildings[kind]
  return {
    era: { need: data.era, met: eraIndex(state.year) >= data.era },
    needs: (data.needs ?? []).map(([need, level]) => ({ kind: need, level, met: hasBuilding(state, need, level) })),
    forum: { need: data.minForum ?? 1, met: forumLevel(state) >= (data.minForum ?? 1) },
  }
}
export const cost = (kind: BuildingKind, level: number, state?: State) => {
  const mods = state && (kind === 'wall' || kind === 'aqueduct') ? globalMods(state) : undefined
  const factor = Math.max(0, 1 - (kind === 'wall' ? mods?.wallDiscount ?? 0 : mods?.aqueductDiscount ?? 0))
  const values = zeroStock()
  for (const resource of resources) {
    if (kind === 'quarry' && level === 1 && resource === 'stone') continue
    const earlyWorks = level >= 2 && level <= 4 && resource === 'wood' && (kind === 'sawmill' || kind === 'quarry') ? 0.85 : 1
    values[resource] = Math.round((buildings[kind].cost[resource] ?? 0) * rules.costGrowth ** (level - 1) * (['house','sawmill','quarry'].includes(kind)&&level>12?Math.pow(.83,level-12):1) * costFactor(kind, level) * factor * earlyWorks)
  }
  return values
}
export const duration = (kind: BuildingKind, level: number) =>
  Math.ceil(level / rules.levelsPerWorkYear) + (buildings[kind].size >= 3 ? rules.largeBuildingExtraYears : 0)

/** Posición de un solar tal como se guarda en el edificio (sin la orientación ni la huella, que salen del plano). */
export const plotOf = (slot: LayoutSlot): Plot => ({ district: slot.district, x: slot.x, z: slot.z })

/** Un edificio cabe si la posición es uno de los solares reservados de su tipo, el barrio está abierto y nadie la ocupa. */
export function fits(state: State, kind: BuildingKind, plot: Plot, ignore?: number) {
  if (!state.districts.includes(plot.district) || !slotAt(kind, plot)) return false
  return state.buildings.every(b => b.id === ignore || b.district !== plot.district || b.x !== plot.x || b.z !== plot.z)
}
/** Primer solar reservado de ese tipo que no está ocupado (con un solo edificio por tipo, es `layout[kind][0]` salvo que ya esté ocupado por una partida antigua). */
export function nextSlot(state: State, kind: BuildingKind): LayoutSlot | undefined {
  return layout[kind].find(slot => !state.buildings.some(b => b.kind === kind && b.district === slot.district && b.x === slot.x && b.z === slot.z))
}
/** Almacén que da un edificio de ese nivel por recurso. El Foro crece con el coste de las obras (1,42^(nivel−1)) y se redondea al final,
 *  no el factor: antes `Math.round(1,42)` = 1 y el nivel 2 no ampliaba nada. */
export function storageBonus(kind: BuildingKind, amount: number, level: number) {
  return Math.round(amount * (kind === 'forum' ? rules.costGrowth ** Math.max(0, level - 1) : levelUnits(kind, level)))
}
export function storageCaps(state: State) {
  const caps = { ...storage }
  for (const b of state.buildings) {
    const bonus = buildings[b.kind].storage
    if (bonus) for (const r of resources) caps[r] += storageBonus(b.kind, bonus[r] ?? 0, b.level)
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
  if (!building && state.buildings.some(b => b.kind === kind)) return 'built'
  if (!building) {
    const g = gate(state, kind)
    if (!g.era.met) return 'era'
    if (!g.forum.met) return 'forum'
    if (g.needs.some(n => !n.met)) return 'needs'
  }
  if (!building) {
    const slot = nextSlot(state, kind)
    if (!slot) return 'plot'
    if (!state.districts.includes(slot.district)) return 'districtLocked'
  }
  if (kind === 'forum') {
    const need = requirements(state, level)
    if (state.people < need.people || need.buildings.some(b => !b.met)) return 'prerequisites'
  }
  if (activeWorkCount(state) >= builderCount(state) && state.works.filter(work => work.waiting).length >= rules.workQueueLimit) return 'builders'
  if (resources.some(r => state.stock[r] < cost(kind, level, state)[r])) return 'resources'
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
  if (state.revolt && !['resolve', 'tax', 'limit', 'cancel-work', 'reorder-work'].includes(action.kind)) throw new GameError('decision')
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
    case 'cancel-work': {
      const work = state.works.find(order => order.building === action.id)
      if (!work) throw new GameError('building')
      const refund = workRefund(state, work)
      state.works = state.works.filter(order => order !== work)
      state.buildings = state.buildings.filter(b => b.id !== work.building || b.level > 0)
      const caps = storageCaps(state)
      for (const resource of resources) state.stock[resource] = Math.min(caps[resource], state.stock[resource] + refund[resource])
      startWaitingWorks(state)
      return state
    }
    case 'reorder-work': {
      const waiting = state.works.filter(order => order.waiting)
      const at = waiting.findIndex(order => order.building === action.id)
      const swap = waiting[at + action.direction]
      if (at >= 0 && swap) {
        const a = state.works.indexOf(waiting[at])
        const b = state.works.indexOf(swap)
        state.works[b] = state.works[a]
        state.works[a] = swap
      }
      return state
    }
    case 'build': {
      const problem = workError(state, action.building, 1)
      if (problem) throw new GameError(problem)
      const slot = nextSlot(state, action.building)
      if (!slot || !fits(state, action.building, slot)) throw new GameError('plot')
      const building: Building = { ...plotOf(slot), id: state.nextId++, kind: action.building, level: 0, variant: (state.nextId % 3) as Variant }
      state.buildings.push(building)
      queue(state, building)
      return state
    }
    default: {
      // Solo existen mejorar y derribar: cualquier otra acción (p. ej. mover) se rechaza.
      if (action.kind !== 'upgrade' && action.kind !== 'demolish') throw new GameError('building')
      const building = state.buildings.find(b => b.id === action.id)
      if (!building) throw new GameError('building')
      if (state.works.some(w => w.building === action.id)) throw new GameError('work')
      if (action.kind === 'demolish') {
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
  const price = cost(building.kind, target, state)
  for (const resource of resources) state.stock[resource] -= price[resource]
  state.works.push({ ordered:state.year, building: building.id, target, years: duration(building.kind, target), paid: price,
    ...(activeWorkCount(state) >= builderCount(state) ? { waiting: true } : {}) })
}
