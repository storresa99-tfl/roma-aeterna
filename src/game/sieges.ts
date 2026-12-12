import { applyLosses, armyPower, countUnits, orderForce, type ArmyState, type Force } from './army'
import type { Chronicle, RegionId, YearContext } from './contracts'
import { campaignUnit, distance, worldRules, type WorldState } from './world'
import { units } from '../data/units'
import { regions, seaLinks } from '../data/regions'
import { regionName } from '../data/text-world'
import { regionIds } from './contracts'

export const siegeMethods = ['blockade', 'mine'] as const
export type SiegeMethod = typeof siegeMethods[number]
export const siegeLabels: Record<SiegeMethod, string> = { blockade: 'Bloquear víveres', mine: 'Socavar murallas' }
export type Siege = { target: RegionId; force: string; elapsed: number; supplies: number; breach: number; method: SiegeMethod }
export type SiegeState = { active: Siege[] }
export const siegeOf = (slice: SiegeState, target: RegionId) => slice.active.find(item => item.target === target)
export const siegeForce = (army: ArmyState, siege: Siege) => army.armies.find(f => f.id === siege.force && f.orders === 'siege' && f.target === siege.target)
const engines = (force: Force) => Object.entries(force.units).reduce((n, [id, count]) => n + (units[id].category === 'siege' ? count : 0), 0)

export function canBesiege(world: WorldState, force: Force, target: RegionId, current: SiegeState) {
  return target !== 'roma' && world.regions[target]?.owner !== 'rome' && !!world.regions[target] &&
    (regions[target].terrain === 'city' || regions[target].strength.length > 1) &&
    distance(force.location, target) === 1 && countUnits(force.units) >= 10 &&
    force.orders !== 'march' && !current.active.some(siege => siege.target === target || siege.force === force.id)
}

export function startSiege(current: SiegeState, army: ArmyState, world: WorldState, id: string, target: RegionId) {
  const force = army.armies.find(candidate => candidate.id === id)
  if (!force || !canBesiege(world, force, target, current)) return
  const order = orderForce(army, id, 'siege', target)
  if (!order.ok) return
  const siege: Siege = { target, force: id, elapsed: 0, supplies: 100, breach: 0, method: 'blockade' }
  return { slice: { active: [...current.active, siege] }, army: order.slice, siege }
}

/** Forraje anual del cerco: aparte del mantenimiento normal, cada soldado consume trigo de los depósitos que lo abastecen. */
export const siegeRules = {
  forage: 0.5, forageBase: 15,
  /** Víveres (%) que pierde la plaza al año, por método, con ritmo 1. */
  drain: { blockade: 34, mine: 12 },
  /** Brecha (%) que abre al año, por método, con ritmo 1 (más una parte por máquina). */
  breach: { blockade: 5, mine: 26 },
  pace: { min: 0.4, max: 2.5 },
} as const
export function siegeCost(force: Force, siege: Siege) {
  return { wheat: siegeRules.forageBase + Math.ceil(countUnits(force.units) * siegeRules.forage), wood: siege.method === 'mine' ? 8 + Math.ceil(engines(force) * 0.5) : 0 }
}
/** Ritmo del cerco: fuerza del sitiador frente a la de la plaza, las dos en puntos de campaña (la plaza ya con su muralla). */
export function siegePace(power: number, regionStrength: number, target: RegionId, year: number) {
  const rival = Math.max(1, regionStrength * campaignUnit(year) * worldRules.terrain[regions[target].terrain])
  return Math.min(siegeRules.pace.max, Math.max(siegeRules.pace.min, power / rival))
}

export function portClosed(army: ArmyState, target: RegionId) {
  return regions[target].coast && army.fleets.some(f => f.orders === 'patrol' && countUnits(f.units) > 0 &&
    (f.location === target || seaLinks[target].includes(f.location)))
}
export const surrenderPrice = (siege: Siege) => siege.elapsed > 0 && siege.supplies > 0 && siege.supplies <= 50
  ? 30 + siege.supplies * 3 : undefined

export function advanceSieges(ctx: YearContext, slice: SiegeState, army: ArmyState, world: WorldState) {
  const stock = { ...ctx.state.stock }
  const lines: Chronicle[] = []
  const active: Siege[] = []
  const finished: Siege[] = []
  for (const siege of slice.active) {
    const force = siegeForce(army, siege)
    if (!force || world.regions[siege.target].owner === 'rome' || distance(force.location, siege.target) !== 1) {
      finished.push(siege)
      continue
    }
    const cost = siegeCost(force, siege)
    if (stock.wheat < cost.wheat || stock.wood < cost.wood) {
      lines.push({ text: `Se levanta el asedio de ${regionName(siege.target)} por falta de suministros.`, tone: 'bad' })
      finished.push(siege)
      continue
    }
    stock.wheat -= cost.wheat
    stock.wood -= cost.wood
    const support = engines(force)
    const power = armyPower(force.units, ctx.mods)
    const pace = siegePace(power, world.regions[siege.target].strength, siege.target, ctx.year)
    const closed = portClosed(army, siege.target)
    const relief = !closed && siege.supplies > 0 && siege.elapsed % 3 === 2 &&
      regions[siege.target].land.some(id => world.regions[id].owner !== 'free' && world.regions[id].owner === world.regions[siege.target].owner)
    const drain = Math.round(siegeRules.drain[siege.method] * pace * (closed ? 1.4 : 1))
    const supplies = Math.max(0, Math.min(100, siege.supplies - drain + (relief ? 12 : 0)))
    if (relief) lines.push({ text: `Llegan refuerzos a ${regionName(siege.target)} con víveres.`, tone: 'bad' })
    const breach = Math.min(100, siege.breach + Math.round((siegeRules.breach[siege.method] + (siege.method === 'mine' ? Math.min(16, 2 * support) : 0)) * pace))
    if (supplies > 0 && ctx.roll() < 0.22) {
      const losses = Object.fromEntries(Object.entries(force.units).map(([id, n]) => [id, Math.min(n, Math.ceil(n * 0.035))]))
      army = applyLosses(army, force.id, losses, -4)
      lines.push({ text: `Una salida de ${regionName(siege.target)} causa ${countUnits(losses)} bajas romanas.`, tone: 'bad' })
    }
    active.push({ ...siege, elapsed: siege.elapsed + 1, breach, supplies })
    lines.push({ text: supplies === 0 ? `${regionName(siege.target)} se queda sin víveres y ofrece rendirse.`
      : `Cerco de ${regionName(siege.target)} · víveres ${supplies} % · brecha ${breach} %.`, tone: supplies === 0 ? 'good' : 'neutral' })
  }
  for (const siege of finished) army = releaseSiegeArmy(army, siege)
  return { slice: { active }, stock, army, lines }
}

export function releaseSiegeArmy(army: ArmyState, siege: Siege) {
  if (!siegeForce(army, siege)) return army
  const order = orderForce(army, siege.force, 'stay')
  return order.ok ? order.slice : army
}

export function canAcceptSurrender(world: WorldState, army: ArmyState, siege: Siege) {
  return siege.supplies === 0 && !!siegeForce(army, siege) && world.regions[siege.target].owner !== 'rome'
}

export function validateSieges(raw: unknown) {
  if (typeof raw !== 'object' || raw === null || !('active' in raw) || !Array.isArray(raw.active)) return false
  const list = raw.active as Siege[]
  const percent = (n: unknown) => typeof n === 'number' && Number.isInteger(n) && n >= 0 && n <= 100
  return list.every(s => s && regionIds.includes(s.target) && typeof s.force === 'string' &&
    Number.isSafeInteger(s.elapsed) && s.elapsed >= 0 && percent(s.supplies) && percent(s.breach) && siegeMethods.includes(s.method)) &&
    new Set(list.map(s => s.target)).size === list.length && new Set(list.map(s => s.force)).size === list.length
}
