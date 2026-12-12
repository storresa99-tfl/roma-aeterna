import { hasMilitaryAccess, type DiplomacyState } from './diplomacy'
import type { State } from './types'
import { appianRoadBuilt, viaAppia } from '../data/map-sites'
import { isEquipment, type EquipmentId } from '../data/armory'
import { regionName } from '../data/text-world'
import { regions } from '../data/regions'
import { nominalFaction, route, type WorldState } from './world'
// Ejército, flota y reclutamiento (§7). Lógica pura: nada de Three.js ni acceso al estado global.
import { armyUi, unitText } from '../data/text-army'
import { isUnit, retrainCost, trainingYears, units, type UnitData } from '../data/units'
import { rules, resources, type Stock } from '../data/rules'
import { regionIds, type Era, type ModKey, type Mods, type RegionId, type YearContext, type YearOutcome } from './contracts'

import { gainExperience, mergeExperience, retainExperience, validExperience, experienceMax, type Experience } from './experience'

export type Units = Record<string, number>
export type Orders = 'stay' | 'march' | 'siege' | 'patrol'
export type Force = {
  id: string
  name: string
  units: Units
  experience?: Experience
  /** Id del héroe que manda (el sistema de héroes vive aparte). */
  general?: string
  morale: number
  location: RegionId
  orders: Orders
  target?: RegionId
  forced?: boolean
  /** Años seguidos fuera de Roma. */
  campaignYears: number
}
export type RecruitmentSite = 'barracks' | 'stables' | 'smithy' | 'port'
export type Training = { unit: string; count: number; years: number; site?: RecruitmentSite; paid?: Partial<Stock>; experience?: number }
const recruitmentSites = ['barracks', 'stables', 'smithy', 'port'] as const
export const trainingSite = (unit: string, retrofit = false): RecruitmentSite =>
  retrofit || units[unit].category === 'siege' ? 'smithy' : units[unit].category === 'naval' ? 'port'
    : units[unit].category === 'cavalry' ? 'stables' : 'barracks'
export const trainingTime = (unit: string) => ['naval', 'siege'].includes(units[unit].category) ? 2 : trainingYears
export function trainingSchedule(queue: readonly Training[]) {
  const elapsed: Partial<Record<RecruitmentSite, number>> = {}
  return queue.map(order => {
    const site = order.site ?? trainingSite(order.unit)
    const wait = elapsed[site] ?? 0
    elapsed[site] = wait + order.years
    return { ...order, site, wait, eta: elapsed[site] }
  })
}
export type ArmyState = {
  version: 1
  /** Unidades disponibles en Roma (y en sus puertos para la flota). */
  garrison: Units
  garrisonExperience?: Experience
  armies: Force[]
  fleets: Force[]
  queue: Training[]
  equipment?: EquipmentId[]
  nextId: number
}
/** Lo que el motor sabe de otros sistemas: época, edificios (id → nivel), tecnologías y población libre. */
export type Caps = { era: Era; year?: number; buildings: Record<string, number>; techs: readonly string[]; freePeople?: number }
/** Datos del héroe que manda; los aporta el sistema de héroes. */
export type GeneralInfo = { id: string; name?: string; level: number; bonus?: number; charisma?: number; scouting?: number }
export type Generals = Record<string, GeneralInfo>
export type ArmyError =
  | 'unknown' | 'count' | 'building' | 'tech' | 'era' | 'stock' | 'people' | 'units' | 'naval' | 'land'
  | 'size' | 'notFound' | 'general' | 'location' | 'noUpgrade' | 'busy' | 'trainingFull'
export type Result<T> = ({ ok: true } & T) | { ok: false; error: ArmyError }
const fail = (error: ArmyError): { ok: false; error: ArmyError } => ({ ok: false, error })

export const armyRules = {
  /** Tamaño máximo: base + por nivel del general (ejércitos en soldados, flotas en naves). */
  maxSize: { army: { base: 400, perLevel: 120 }, fleet: { base: 24, perLevel: 4 } },
  startMorale: 60, targetMorale: 70, noGeneralTarget: 60,
  drift: { up: 4, down: 3 },
  unpaidLoss: 25, fatigueAfter: 2, fatigueLoss: 1, oversizeLoss: 5,
  mutinyBelow: 25, mutinyScale: 50, desertion: [0.2, 0.4], mutinyRecovery: 15,
} as const

// ---------- Utilidades sobre registros de unidades ----------
export const countUnits = (u: Units) => Object.values(u).reduce((s, n) => s + n, 0)
const clean = (u: Units): Units => Object.fromEntries(Object.entries(u).filter(([, n]) => n > 0))
export const addUnits = (a: Units, b: Units): Units => {
  const out = { ...a }
  for (const [id, n] of Object.entries(b)) out[id] = (out[id] ?? 0) + n
  return clean(out)
}
export function addRecruits(slice: ArmyState, additions: Units, experience?: Experience): ArmyState {
  const garrison = addUnits(slice.garrison, additions)
  return { ...slice, garrison, garrisonExperience: mergeExperience(slice.garrison, additions, garrison, slice.garrisonExperience, experience) }
}
export function recordBattleExperience(slice: ArmyState, id: string, won: boolean): ArmyState {
  if (id === 'garrison') {
    return { ...slice, garrisonExperience: gainExperience(slice.garrison, won, slice.garrisonExperience) }
  }
  const found = find(slice, id)
  return found ? replace(slice, found.kind, id, { experience: gainExperience(found.force.units, won, found.force.experience) }) : slice
}
/** a − b, o undefined si a no tiene bastantes. */
export const subUnits = (a: Units, b: Units): Units | undefined => {
  const out = { ...a }
  for (const [id, n] of Object.entries(b)) {
    if ((out[id] ?? 0) < n) return undefined
    out[id] -= n
  }
  return clean(out)
}
const validSelection = (sel: Units) => {
  const entries = Object.entries(sel).filter(([, n]) => n !== 0)
  return entries.length > 0 && entries.every(([id, n]) => isUnit(id) && Number.isInteger(n) && n > 0)
}
export const selectionCost = (sel: Units, mods: Mods = {}): Partial<Stock> => {
  const out: Partial<Stock> = {}
  for (const [id, n] of Object.entries(sel)) for (const [r, v] of Object.entries(units[id].cost) as [keyof Stock, number][])
    out[r] = (out[r] ?? 0) + v * n * Math.max(0, 1 + (mods.recruitCost ?? 0))
  return Object.fromEntries(Object.entries(out).map(([r, v]) => [r, Math.ceil(v)]))
}
export const canAfford = (stock: Partial<Stock>, cost: Partial<Stock>) => resources.every(r => (stock[r] ?? 0) >= (cost[r] ?? 0))
export const isNaval = (u: Units) => Object.keys(u).every(id => units[id]?.category === 'naval')
export const hasNaval = (u: Units) => Object.keys(u).some(id => units[id]?.category === 'naval')
/** Población que ocupan las unidades. */
export const populationOf = (u: Units) => Object.entries(u).reduce((s, [id, n]) => s + (units[id]?.workers ?? 0) * n, 0)
export const population = (slice: ArmyState) => populationOf(slice.garrison) +
  [...slice.armies, ...slice.fleets].reduce((s, f) => s + populationOf(f.units), 0) + slice.queue.reduce((s, q) => s + populationOf({ [q.unit]: q.count }), 0)
export const allUnits = (slice: ArmyState): Units => [slice.garrison, ...slice.armies.map(a => a.units), ...slice.fleets.map(f => f.units)].reduce(addUnits, {})

// ---------- Disponibilidad ----------
export type UnitLock = 'era' | 'building' | 'tech'
export const unitLock = (u: UnitData, caps: Caps): UnitLock | undefined =>
  u.era > caps.era || (u.from !== undefined && caps.year !== undefined && caps.year < u.from) ? 'era' : (caps.buildings[u.building.id] ?? 0) < u.building.level ? 'building' : u.tech && !caps.techs.includes(u.tech) ? 'tech' : undefined
/** Unidades reclutables: cumplen requisitos y no han sido sustituidas por su mejora (que también está disponible). */
export const availableUnits = (caps: Caps): UnitData[] => Object.values(units).filter(u => {
  if (u.enemyOnly || unitLock(u, caps)) return false
  let next = u.upgradesTo
  while (next) {
    if (!unitLock(units[next], caps)) return false
    next = units[next].upgradesTo
  }
  return true
})

// ---------- Tamaño y mando ----------
export const maxSize = (kind: 'army' | 'fleet', generalLevel: number | undefined, mods: Mods = {}) => {
  const r = armyRules.maxSize[kind]
  return Math.round((r.base + r.perLevel * (generalLevel ?? 0)) * (1 + (mods.armySize ?? 0)))
}
const sizeLimit = (kind: 'army' | 'fleet', general: string | undefined, generals: Generals, mods: Mods) =>
  maxSize(kind, general ? generals[general]?.level ?? 0 : undefined, mods)
const find = (slice: ArmyState, id: string) => {
  const army = slice.armies.find(a => a.id === id)
  if (army) return { force: army, kind: 'army' as const }
  const fleet = slice.fleets.find(f => f.id === id)
  return fleet ? { force: fleet, kind: 'fleet' as const } : undefined
}
const replace = (slice: ArmyState, kind: 'army' | 'fleet', id: string, patch: Partial<Force>): ArmyState => {
  const key = kind === 'army' ? 'armies' : 'fleets'
  return { ...slice, [key]: slice[key].map(f => f.id === id ? { ...f, ...patch } : f) }
}
const generalBusy = (slice: ArmyState, general: string, except?: string) =>
  [...slice.armies, ...slice.fleets].some(f => f.general === general && f.id !== except)

// ---------- Creación y migración ----------
export const emptyArmy = (): ArmyState => ({ version: 1, garrison: {}, armies: [], fleets: [], queue: [], nextId: 1 })
/** Convierte los números antiguos del estado (guerreros, jinetes, guarnición) en unidades de la época 1. */
export const legacyTroops = (warriors: number, cavalry: number, garrison: number): Units =>
  clean({ curiaWarrior: Math.max(0, Math.floor(warriors + garrison)), celeres: Math.max(0, Math.floor(cavalry)) })
export const initArmy = (warriors: number = rules.initialArmy.warriors, cavalry: number = rules.initialArmy.cavalry, garrison = 0): ArmyState =>
  ({ ...emptyArmy(), garrison: legacyTroops(warriors, cavalry, garrison) })

/** Destacamento de como mucho `cap` soldados, con la misma mezcla de unidades que `pool`. */
export function detachment(pool: Units, cap: number): Units {
  const total = countUnits(pool)
  if (total <= cap) return clean(pool)
  const out: Units = {}
  let left = Math.max(0, Math.floor(cap))
  for (const [id, n] of Object.entries(pool).sort((a, b) => b[1] - a[1])) {
    const take = Math.min(n, left, Math.max(1, Math.floor(n * cap / total)))
    if (take > 0) { out[id] = take; left -= take }
  }
  for (const [id, n] of Object.entries(pool)) {
    if (left <= 0) break
    const extra = Math.min(left, n - (out[id] ?? 0))
    if (extra > 0) { out[id] = (out[id] ?? 0) + extra; left -= extra }
  }
  return clean(out)
}

// ---------- Reclutar, licenciar y reentrenar ----------
export function recruit(slice: ArmyState, unit: string, count: number, caps: Caps, stock: Partial<Stock>, mods: Mods = {}): Result<{ slice: ArmyState; cost: Partial<Stock> }> {
  if (!isUnit(unit) || units[unit].enemyOnly) return fail('unknown')
  if (!Number.isInteger(count) || count <= 0) return fail('count')
  const lock = unitLock(units[unit], caps)
  if (lock) return fail(lock)
  if (caps.freePeople !== undefined && populationOf({ [unit]: count }) > caps.freePeople) return fail('people')
  const site = trainingSite(unit)
  if (slice.queue.filter(q => (q.site ?? trainingSite(q.unit)) === site).length >= 5) return fail('trainingFull')
  const cost = selectionCost({ [unit]: count }, mods)
  if (!canAfford(stock, cost)) return fail('stock')
  return { ok: true, cost, slice: { ...slice, queue: [...slice.queue, { unit, count, years: trainingTime(unit), site, paid: cost }] } }
}
/** Licencia unidades de la guarnición; vuelven a la población. */
export function disband(slice: ArmyState, selection: Units): Result<{ slice: ArmyState; released: number }> {
  if (!validSelection(selection)) return fail('count')
  const garrison = subUnits(slice.garrison, selection)
  return garrison ? { ok: true, slice: { ...slice, garrison, garrisonExperience: retainExperience(garrison, slice.garrisonExperience) }, released: populationOf(selection) } : fail('units')
}
/** Reentrena unidades de la guarnición hacia su mejora; tarda un año y cuesta la mitad de la unidad nueva. */
export function retrain(slice: ArmyState, unit: string, count: number, caps: Caps, stock: Partial<Stock>, mods: Mods = {}): Result<{ slice: ArmyState; cost: Partial<Stock>; to: string }> {
  if (!isUnit(unit) || units[unit].enemyOnly) return fail('unknown')
  if (!Number.isInteger(count) || count <= 0) return fail('count')
  const to = units[unit].upgradesTo
  if (!to) return fail('noUpgrade')
  const lock = unitLock(units[to], caps)
  if (lock) return fail(lock)
  // Mejorar el equipo exige Herrería (cuando el entorno informa de ella).
  if (caps.buildings.smithy !== undefined && caps.buildings.smithy < 1) return fail('building')
  const garrison = subUnits(slice.garrison, { [unit]: count })
  if (!garrison) return fail('units')
  const site = trainingSite(to, true)
  if (slice.queue.filter(q => (q.site ?? trainingSite(q.unit)) === site).length >= 5) return fail('trainingFull')
  const base = retrainCost(unit, count)!
  const cost = Object.fromEntries(Object.entries(base).map(([r, v]) => [r, Math.ceil(v * Math.max(0, 1 + (mods.recruitCost ?? 0)))])) as Partial<Stock>
  if (!canAfford(stock, cost)) return fail('stock')
  const xp = slice.garrisonExperience?.[unit] ?? 0
  const order = { unit: to, count, years: trainingTime(to), site, paid: cost, ...(xp > 0 ? { experience: xp } : {}) }
  return { ok: true, cost, to, slice: { ...slice, garrison, garrisonExperience: retainExperience(garrison, slice.garrisonExperience), queue: [...slice.queue, order] } }
}

// ---------- Formar, fusionar, dividir, mandar ----------
function form(slice: ArmyState, kind: 'army' | 'fleet', name: string, selection: Units, general: string | undefined, generals: Generals, mods: Mods): Result<{ slice: ArmyState; id: string }> {
  if (!validSelection(selection)) return fail('count')
  if (kind === 'fleet' ? !isNaval(selection) : hasNaval(selection)) return fail(kind === 'fleet' ? 'naval' : 'land')
  if (countUnits(selection) > sizeLimit(kind, general, generals, mods)) return fail('size')
  if (general && generalBusy(slice, general)) return fail('general')
  const garrison = subUnits(slice.garrison, selection)
  if (!garrison) return fail('units')
  const id = `${kind === 'army' ? 'a' : 'f'}${slice.nextId}`
  const experience = retainExperience(selection, slice.garrisonExperience)
  const force: Force = { id, name, units: clean(selection), ...(experience ? { experience } : {}), general, morale: armyRules.startMorale, location: 'roma', orders: 'stay', campaignYears: 0 }
  const key = kind === 'army' ? 'armies' : 'fleets'
  return { ok: true, id, slice: { ...slice, garrison, garrisonExperience: retainExperience(garrison, slice.garrisonExperience), [key]: [...slice[key], force], nextId: slice.nextId + 1 } }
}
export const formArmy = (slice: ArmyState, name: string, selection: Units, general?: string, generals: Generals = {}, mods: Mods = {}) => form(slice, 'army', name, selection, general, generals, mods)
export const formFleet = (slice: ArmyState, name: string, selection: Units, general?: string, generals: Generals = {}, mods: Mods = {}) => form(slice, 'fleet', name, selection, general, generals, mods)

/** Absorbe `fromId` dentro de `intoId` (mismo tipo, misma región). Moral media ponderada por tamaño. */
export function mergeForces(slice: ArmyState, intoId: string, fromId: string, generals: Generals = {}, mods: Mods = {}): Result<{ slice: ArmyState }> {
  const a = find(slice, intoId)
  const b = find(slice, fromId)
  if (!a || !b || intoId === fromId) return fail('notFound')
  if (a.kind !== b.kind) return fail(a.kind === 'fleet' ? 'naval' : 'land')
  if (a.force.location !== b.force.location) return fail('location')
  const general = a.force.general ?? b.force.general
  const merged = addUnits(a.force.units, b.force.units)
  if (countUnits(merged) > sizeLimit(a.kind, general, generals, mods)) return fail('size')
  const experience = mergeExperience(a.force.units, b.force.units, merged, a.force.experience, b.force.experience)
  const na = countUnits(a.force.units)
  const nb = countUnits(b.force.units)
  const morale = Math.round((a.force.morale * na + b.force.morale * nb) / Math.max(1, na + nb))
  const key = a.kind === 'army' ? 'armies' : 'fleets'
  return { ok: true, slice: { ...slice, [key]: slice[key].filter(f => f.id !== fromId).map(f => f.id === intoId ? { ...f, units: merged, experience, general, morale } : f) } }
}
/** Separa unidades en una fuerza nueva (sin general) en la misma región. */
export function splitForce(slice: ArmyState, id: string, selection: Units, name: string): Result<{ slice: ArmyState; id: string }> {
  const src = find(slice, id)
  if (!src) return fail('notFound')
  if (!validSelection(selection)) return fail('count')
  const rest = subUnits(src.force.units, selection)
  if (!rest || countUnits(rest) === 0) return fail('units')
  const key = src.kind === 'army' ? 'armies' : 'fleets'
  const newId = `${src.kind === 'army' ? 'a' : 'f'}${slice.nextId}`
  const created: Force = { ...src.force, id: newId, name, forced: undefined, units: clean(selection), experience: retainExperience(selection, src.force.experience), general: undefined, target: undefined, orders: 'stay' }
  return { ok: true, id: newId, slice: { ...slice, nextId: slice.nextId + 1, [key]: [...slice[key].map(f => f.id === id ? { ...f, units: rest, experience: retainExperience(rest, f.experience) } : f), created] } }
}
/** Devuelve la fuerza a la guarnición (solo si está en Roma) y libera a su general. */
export function dissolveForce(slice: ArmyState, id: string): Result<{ slice: ArmyState }> {
  const src = find(slice, id)
  if (!src) return fail('notFound')
  if (src.force.location !== 'roma') return fail('location')
  const key = src.kind === 'army' ? 'armies' : 'fleets'
  return { ok: true, slice: { ...addRecruits(slice, src.force.units, src.force.experience), [key]: slice[key].filter(f => f.id !== id) } }
}
export function assignGeneral(slice: ArmyState, id: string, general: string | undefined, generals: Generals = {}, mods: Mods = {}): Result<{ slice: ArmyState }> {
  const src = find(slice, id)
  if (!src) return fail('notFound')
  if (general && generalBusy(slice, general, id)) return fail('general')
  if (countUnits(src.force.units) > sizeLimit(src.kind, general, generals, mods)) return fail('size')
  return { ok: true, slice: replace(slice, src.kind, id, { general }) }
}
export function orderForce(slice: ArmyState, id: string, orders: Orders, target?: RegionId, forced = false): Result<{ slice: ArmyState }> {
  const src = find(slice, id)
  if (!src) return fail('notFound')
  if (target !== undefined && !regionIds.includes(target)) return fail('location')
  return { ok: true, slice: replace(slice, src.kind, id, { orders, target: orders === 'stay' ? undefined : target, forced: orders === 'march' && forced ? true : undefined }) }
}
/** Lo llama el mapa cuando la fuerza llega a una región. */
export function marchingSpeed(force: Force): number {
  return Math.min(...Object.keys(force.units).map(id => units[id]?.speed ?? 1), 2)
}

type Access = (id: RegionId) => boolean
export const militaryPassage = (state: Pick<State, 'systems' | 'year'>): Access => {
  const world = state.systems.world as WorldState | undefined
  const diplomacy = state.systems.diplomacy as DiplomacyState | undefined
  return id => {
    const owner = world?.regions[id]?.owner
    const faction = owner === 'free' ? nominalFaction(id, state.year) : owner
    return !!(faction && faction !== 'rome' && diplomacy?.relations && hasMilitaryAccess(diplomacy, faction, state.year))
  }
}

export function marchPath(force: Force, to: RegionId, world: WorldState, fleet: boolean, passage?: Access): RegionId[] | null {
  const friendly = (id: RegionId) => world.regions[id].owner === 'rome' || (!fleet && !!passage?.(id))
  if (!friendly(to) || (fleet && !regions[to].coast)) return null
  return route(force.location, to, fleet, id => fleet || friendly(id))
}

function marchStep(path: readonly RegionId[], speed: number, from: RegionId, paved: boolean) {
  let index = 0
  let left = speed
  for (const id of path) {
    const road = paved && viaAppia.edges.some((node, at) =>
      (node === from && viaAppia.edges[at + 1] === id) || (node === id && viaAppia.edges[at + 1] === from))
    const cost = road ? 0.5 : regions[id].terrain === 'mountain' || regions[id].terrain === 'river' ? 2 : 1
    if (index && cost > left) break
    left -= cost
    index++
    from = id
  }
  return index
}

export function marchEta(force: Force, path: RegionId[], forced = false, paved = false) {
  let years = 0
  const speed = marchingSpeed(force) + (forced ? 2 : 0)
  for (let i = 0; i < path.length; years++) i += marchStep(path.slice(i), speed, i ? path[i - 1] : force.location, paved)
  return years
}

export function marchItinerary(force: Force, world: WorldState, year: number, fleet = false, paved = false, passage?: Access) {
  const path = force.orders === 'march' && force.target ? marchPath(force, force.target, world, fleet, passage) ?? [] : []
  const years = marchEta(force, path, force.forced, paved)
  return { path, arrival: years ? year + years + Number(year < 0 && year + years >= 0) : undefined }
}

/** A supply corridor ends at Rome or a held port. Enemy field armies block the corridor. */
export function hasSupply(world: WorldState, location: RegionId, fleet = false, passage?: Access): boolean {
  const blockaded = new Set(world.armies.filter(army => army.target !== null || army.siege > 0).map(army => army.at))
  const held = (id: RegionId) => world.regions[id].owner === 'rome' && !blockaded.has(id)
  const friendly = (id: RegionId) => held(id) || (!fleet && !!passage?.(id) && !blockaded.has(id))
  if (location === 'roma' || (held(location) && regions[location].coast)) return true
  const depots = ['roma' as const, ...regionIds.filter(id => id !== 'roma' && regions[id].coast && held(id))]
  return depots.some(depot => !!route(location, depot, fleet, friendly))
}

export const relocateForce = (slice: ArmyState, id: string, location: RegionId): ArmyState => {
  const src = find(slice, id)
  return src ? replace(slice, src.kind, id, { location, target: undefined, orders: 'stay', forced: undefined, campaignYears: location === 'roma' ? 0 : src.force.campaignYears }) : slice
}
/** Aplica bajas a una fuerza; la guarnición tiene id 'garrison'. Quita fuerzas vacías. */
export function applyLosses(slice: ArmyState, id: string, losses: Units, moraleDelta = 0, general?: 'dead' | 'captured' | 'safe'): ArmyState {
  if (id === 'garrison') {
    const garrison = subUnits(slice.garrison, losses) ?? {}
    return { ...slice, garrison, garrisonExperience: retainExperience(garrison, slice.garrisonExperience) }
  }
  const src = find(slice, id)
  if (!src) return slice
  const rest = clean(Object.fromEntries(Object.entries(src.force.units).map(([u, n]) => [u, Math.max(0, n - (losses[u] ?? 0))])))
  const patch = { units: rest, experience: retainExperience(rest, src.force.experience), morale: Math.max(0, Math.min(100, src.force.morale + moraleDelta)), ...(general && general !== 'safe' ? { general: undefined } : {}) }
  const key = src.kind === 'army' ? 'armies' : 'fleets'
  return { ...slice, [key]: slice[key].map(f => f.id === id ? { ...f, ...patch } : f).filter(f => countUnits(f.units) > 0) }
}

// ---------- Mantenimiento y fuerza ----------
const marchSurcharge = { wheat: 0.35, coins: 0.2 } as const
export function marchSupply(force: Force, mods: Mods = {}) {
  const wheat = Object.entries(force.units).reduce((sum, [id, n]) => sum + units[id].upkeep.wheat * n, 0)
  const coins = Object.entries(force.units).reduce((sum, [id, n]) => sum + units[id].upkeep.coins * n, 0)
  const factor = Math.max(0, 1 + (mods.upkeep ?? 0))
  return { wheat: Math.ceil(wheat * marchSurcharge.wheat * factor), coins: Math.ceil(coins * marchSurcharge.coins * factor) }
}

/** Mantenimiento anual (trigo y denarios) de todo: guarnición, ejércitos, flotas y reclutas en entrenamiento. */
export function upkeep(slice: ArmyState, mods: Mods = {}): Stock {
  const out = { wheat: 0, coins: 0, wood: 0, stone: 0, iron: 0 }
  const add = (u: Units) => { for (const [id, n] of Object.entries(u)) { out.wheat += units[id].upkeep.wheat * n; out.coins += units[id].upkeep.coins * n } }
  add(allUnits(slice))
  for (const q of slice.queue) add({ [q.unit]: q.count })
  for (const f of [...slice.armies, ...slice.fleets]) {
    if (f.orders !== 'march' || !f.target) continue
    for (const [id, n] of Object.entries(f.units)) {
      out.wheat += units[id].upkeep.wheat * n * marchSurcharge.wheat
      out.coins += units[id].upkeep.coins * n * marchSurcharge.coins
    }
  }
  const k = 1 + (mods.upkeep ?? 0)
  out.wheat = Math.ceil(out.wheat * k)
  out.coins = Math.ceil(out.coins * k)
  return out
}
const attackMod = (category: UnitData['category'], mods: Mods) => 1 + (mods[`attack.${category}` as ModKey] ?? 0)
/** Suma de ataque × cantidad con los modificadores de ataque por categoría. */
export const armyPower = (u: Units, mods: Mods = {}) =>
  Object.entries(u).reduce((s, [id, n]) => s + (units[id] ? units[id].attack * n * attackMod(units[id].category, mods) : 0), 0)

// ---------- Año ----------
const clamp = (n: number, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, n))
export function resolveArmyYear(ctx: YearContext, slice: ArmyState, generals: Generals = {}): YearOutcome<ArmyState> {
  const chronicle: YearOutcome<ArmyState>['chronicle'] = []
  const need = upkeep(slice, ctx.mods)
  const have = ctx.state.stock
  const paid = Math.min(1, need.wheat > 0 ? have.wheat / need.wheat : 1, need.coins > 0 ? have.coins / need.coins : 1)
  const stock: Partial<Stock> = { wheat: -Math.round(need.wheat * paid), coins: -Math.round(need.coins * paid) }
  if (paid < 1) chronicle.push({ text: armyUi.chronicle.unpaid(Math.round(paid * 100)), tone: 'bad' })

  // Entrenamiento: tras `years` años las unidades pasan a la guarnición.
  let trained = slice
  const queue: Training[] = []
  const opened = new Set<RecruitmentSite>()
  for (const q of slice.queue) {
    const site = q.site ?? trainingSite(q.unit)
    if (opened.has(site)) { queue.push(q); continue }
    opened.add(site)
    if (q.years - 1 > 0) queue.push({ ...q, years: q.years - 1 })
    else {
      trained = addRecruits(trained, { [q.unit]: q.count }, q.experience !== undefined ? { [q.unit]: q.experience } : undefined)
      chronicle.push({ text: armyUi.chronicle.trained(q.count, unitName(q.unit)), tone: 'good' })
    }
  }

  const world = ctx.state.systems.world as WorldState | undefined
  const passage = militaryPassage(ctx.state)
  const step = (kind: 'army' | 'fleet') => (f: Force): Force | undefined => {
    const general = f.general ? generals[f.general] : undefined
    let pushed = false
    if (f.orders === 'march' && f.target && world) {
      const path = marchPath(f, f.target, world, kind === 'fleet', passage)
      const blocked = path?.findIndex(id => world.armies.some(enemy => enemy.at === id && enemy.target !== null)) ?? -1
      const reachable = blocked >= 0 ? path!.slice(0, blocked) : path
      if (!reachable?.length) {
        chronicle.push({ text: `${f.name} detiene la marcha cerca de ${regionName(f.location)}.`, tone: 'bad' })
        f = { ...f, orders: 'stay', target: undefined, forced: undefined }
      } else {
        pushed = kind === 'army' && !!f.forced
        const at = reachable[marchStep(reachable, marchingSpeed(f) + (pushed ? 2 : 0), f.location, kind === 'army' && appianRoadBuilt(ctx.state)) - 1]
        const arrives = at === f.target
        f = { ...f, location: at, morale: Math.max(0, f.morale - 3),
          ...(arrives ? { orders: 'stay', target: undefined, forced: undefined } as const : {}) }
        if (arrives) chronicle.push({ text: `${f.name} llega a ${regionName(at)}.`, tone: 'good' })
      }
    }
    const away = f.location !== 'roma'
    const resting = !pushed && f.orders === 'stay' && world?.regions[f.location].owner === 'rome' && paid === 1 &&
      hasSupply(world, f.location, kind === 'fleet', passage)
    const campaignYears = !away && !pushed ? 0 : resting ? Math.max(0, f.campaignYears - 2) : f.campaignYears + (pushed ? 2 : 1)
    const target = clamp((general ? armyRules.targetMorale : armyRules.noGeneralTarget) + (ctx.mods.morale ?? 0) + (general?.charisma ?? 0))
    let morale = f.morale
    morale = paid >= 1 ? morale + clamp(target - morale, -armyRules.drift.down, armyRules.drift.up) : morale - Math.round((1 - paid) * armyRules.unpaidLoss)
    if (campaignYears > armyRules.fatigueAfter) morale -= armyRules.fatigueLoss
    const oversize = countUnits(f.units) > sizeLimit(kind, f.general, generals, ctx.mods)
    if (oversize) {
      morale -= armyRules.oversizeLoss
      chronicle.push({ text: armyUi.chronicle.oversize(f.name), tone: 'bad' })
    }
    morale = clamp(Math.round(morale))
    let current = f.units
    const cutOff = !!world && away && !hasSupply(world, f.location, kind === 'fleet', passage)
    if (pushed || cutOff) {
      const rate = (pushed ? 0.045 : 0) + (cutOff ? 0.07 : 0)
      const lost = Object.fromEntries(Object.entries(current).map(([id, n]) => [id, Math.min(n, Math.floor(n * rate))]))
      current = subUnits(current, lost) ?? current
      morale = clamp(morale - (pushed ? 8 : 0) - (cutOff ? 10 : 0))
      chronicle.push({ text: `${f.name} · ${[pushed ? 'marcha forzada' : '', cutOff ? 'sin suministros' : ''].filter(Boolean).join(' y ')} · ${countUnits(lost)} bajas.`, tone: 'bad' })
    }
    if (morale < armyRules.mutinyBelow && ctx.roll() < (armyRules.mutinyBelow - morale) / armyRules.mutinyScale) {
      const [lo, hi] = armyRules.desertion
      const share = lo + (hi - lo) * ctx.roll()
      const lost = Object.fromEntries(Object.entries(current).map(([id, n]) => [id, Math.floor(n * share)]))
      current = subUnits(current, lost) ?? current
      morale = clamp(morale + armyRules.mutinyRecovery)
      chronicle.push({ text: armyUi.chronicle.mutiny(f.name, countUnits(lost)), tone: 'bad' })
    }
    if (countUnits(current) === 0) {
      chronicle.push({ text: armyUi.chronicle.empty(f.name), tone: 'bad' })
      return undefined
    }
    return { ...f, units: current, experience: retainExperience(current, f.experience), morale, campaignYears }
  }
  const armies = slice.armies.map(step('army')).filter((f): f is Force => !!f)
  const fleets = slice.fleets.map(step('fleet')).filter((f): f is Force => !!f)
  return { slice: { ...trained, queue, armies, fleets }, stock, chronicle, signals: [] }
}
const unitName = (id: string) => unitText[id]?.[0] ?? id

// ---------- Validación ----------
const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
const validUnits = (v: unknown): v is Units => isRecord(v) && Object.entries(v).every(([id, n]) => isUnit(id) && Number.isInteger(n) && (n as number) > 0)
const validForce = (v: unknown): v is Force => isRecord(v) && typeof v.id === 'string' && typeof v.name === 'string' && validUnits(v.units) && validExperience(v.experience) &&
  (v.general === undefined || typeof v.general === 'string') && typeof v.morale === 'number' && v.morale >= 0 && v.morale <= 100 &&
  typeof v.location === 'string' && (regionIds as readonly string[]).includes(v.location) &&
  ['stay', 'march', 'siege', 'patrol'].includes(v.orders as string) && (v.target === undefined || (regionIds as readonly string[]).includes(v.target as string)) &&
  (v.forced === undefined || (typeof v.forced === 'boolean' && v.orders === 'march')) &&
  Number.isInteger(v.campaignYears) && (v.campaignYears as number) >= 0
export function validateArmy(value: unknown): value is ArmyState {
  if (!isRecord(value) || value.version !== 1 || !validUnits(value.garrison) || !validExperience(value.garrisonExperience) || !Number.isInteger(value.nextId) || (value.nextId as number) < 1) return false
  if (!Array.isArray(value.armies) || !value.armies.every(validForce) || !Array.isArray(value.fleets) || !value.fleets.every(validForce)) return false
  if (!Array.isArray(value.queue) || !value.queue.every(q => isRecord(q) && isUnit(q.unit as string) && Number.isInteger(q.count) && (q.count as number) > 0 && Number.isInteger(q.years) && (q.years as number) >= 1 &&
    (q.experience === undefined || (typeof q.experience === 'number' && q.experience >= 0 && q.experience <= experienceMax)) &&
    (q.site === undefined || recruitmentSites.includes(q.site as RecruitmentSite)) &&
    (q.paid === undefined || (isRecord(q.paid) && Object.entries(q.paid).every(([key, n]) =>
      resources.includes(key as keyof Stock) && Number.isSafeInteger(n) && (n as number) >= 0))))) return false
  if (value.equipment !== undefined && (!Array.isArray(value.equipment) || new Set(value.equipment).size !== value.equipment.length ||
    !value.equipment.every(id => typeof id === 'string' && isEquipment(id)))) return false
  const ids = [...value.armies, ...value.fleets].map(f => (f as Force).id)
  return new Set(ids).size === ids.length
}

// ---------- Transporte por mar ----------
/** Soldados que puede llevar una flota. */
export const fleetCarries = (fleet: Force) => Object.entries(fleet.units).reduce((sum, [id, n]) => sum + (units[id]?.carries ?? 0) * n, 0)
/** Ejércitos que esa flota puede embarcar: están en su mismo puerto y caben en sus bodegas. */
export const embarkable = (slice: ArmyState, fleet: Force) => {
  const room = fleetCarries(fleet)
  return slice.armies.filter(a => a.location === fleet.location && countUnits(a.units) > 0 && countUnits(a.units) <= room)
}
