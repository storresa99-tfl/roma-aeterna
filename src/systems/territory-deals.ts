import { factions, isActive } from '../data/factions'
import { isRelevant, regions } from '../data/regions'
import { regionName } from '../data/text-world'
import type { ArmyState } from '../game/army'
import { regionIds, type FactionId, type RegionId } from '../game/contracts'
import type { TerritoryExchange, TerritoryOption } from '../game/diplomacy'
import { assign, type HeroesState } from '../game/heroes'
import { subjectRules } from '../game/subjects'
import type { State } from '../game/types'
import { claimRegion } from '../game/world'
import { eraIndex, withSlice } from './registry'
import { campaignSieges } from './sieges'
import { syncSubjects } from './trade'
import { worldOf, WORLD } from './world'

/** En la mesa solo entran plazas desocupadas, en manos de una de las partes y conocidas por Roma. */
export function territoryOptions(state: State, faction: FactionId, known: ReadonlySet<RegionId>) {
  const give: TerritoryOption[] = []
  const receive: TerritoryOption[] = []
  const world = worldOf(state)
  if (!world || !isActive(faction, state.year)) return { faction, give, receive }
  const occupied = new Set<RegionId>()
  const army = state.systems.army as ArmyState | undefined
  for (const force of [...(army?.armies ?? []), ...(army?.fleets ?? [])]) {
    occupied.add(force.location)
    if (force.target) occupied.add(force.target)
  }
  for (const force of world.armies) {
    occupied.add(force.at)
    if (force.target) occupied.add(force.target)
  }
  for (const siege of campaignSieges(state).active) occupied.add(siege.target)
  for (const item of world.settling ?? []) occupied.add(item.region)

  const era = eraIndex(state.year)
  for (const id of regionIds) {
    const region = world.regions[id]
    if (id === 'roma' || region.status === 'ally' || occupied.has(id) || !known.has(id) || !isRelevant(id, era)) continue
    const base = 0.25 + Math.min(0.30, regions[id].yield / 400) + (regions[id].coast ? 0.05 : 0)
    if (region.owner === 'rome') {
      give.push({ id, value: base + (factions[faction].home.includes(id) ? 0.08 : 0) })
    } else if (region.owner === faction) {
      receive.push({ id, value: base + (factions[faction].home.includes(id) ? 0.14 : 0) })
    }
  }
  return { faction, give, receive }
}

/** La propuesta ya está validada. Cambia ambas fronteras antes de sincronizar el gobierno provincial. */
export function applyTerritoryExchange(state: State, faction: FactionId, exchange: TerritoryExchange) {
  if (exchange.giveMore || exchange.receiveMore) {
    const first = applyTerritoryExchange(state, faction, { give: exchange.give, receive: exchange.receive })
    return applyTerritoryExchange(first, faction, { give: exchange.giveMore, receive: exchange.receiveMore })
  }
  const given = exchange.give
  const received = exchange.receive
  let world = worldOf(state)
  if (given) {
    world = {
      ...world,
      regions: { ...world.regions, [given]: { owner: faction, status: 'independent', strength: world.regions[given].strength } },
      scouted: [...new Set([...(world.scouted ?? []), given])],
      lostProvinces: world.lostProvinces?.filter(id => id !== given),
    }
  }
  if (received) world = claimRegion(world, received, 'province', subjectRules.start.diplomacy)
  let next = withSlice(state, WORLD, world)
  const heroes = next.systems.heroes as HeroesState | undefined
  if (given && heroes) {
    const governor = heroes.recruited.find(hero => hero.role === 'governor' && hero.assignment === given)
    if (governor) next = withSlice(next, 'heroes', assign(heroes, governor.id, 'idle').slice)
  }
  return withSlice(next, 'subjects', syncSubjects(next))
}

export function territorialDealText(exchange: TerritoryExchange) {
  return [exchange.giveMore && `Roma cede ${regionName(exchange.giveMore)}.`, exchange.receiveMore && `Roma recibe ${regionName(exchange.receiveMore)}.`, exchange.give && `Roma cede ${regionName(exchange.give)}.`, exchange.receive && `Roma recibe ${regionName(exchange.receive)}.`]
    .filter(Boolean).join(' ')
}
