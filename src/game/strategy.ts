import { factions, isActive } from '../data/factions'
import { shiftYear, yearsBetween } from '../data/heroes'
import { isRelevant, landLinks, regions, seaLinks } from '../data/regions'
import { regionName } from '../data/text-world'
import type { ArmyState } from './army'
import { factionIds, regionIds, type Chronicle, type FactionId, type RegionId, type YearContext } from './contracts'
import { actorsOf, atWar, hasPact, hasTradeRights, kinOf, relationOf, setTie, tieOf, type DiplomacyState } from './diplomacy'
import type { SenateState } from './senate'
import type { SiegeState } from './sieges'
import type { TradeState } from './trade'
import type { State } from './types'
import { heldRegions, knownRegions, type WorldState } from './world'

export const levels = ['Aprendiz', 'Cónsul', 'Imperator', 'Legendario'] as const
export type Difficulty = 0 | 1 | 2 | 3
export type Plan = { from: RegionId; to: RegionId; leader: FactionId; defender: FactionId; due: number }
export type Survey = { year: number; power: number }
export type Initiative = { from: FactionId; expires: number; price: number }
export type Strategy = {
  difficulty: Difficulty
  surveys: Partial<Record<RegionId, Survey>>
  plans: Plan[]
  offers: Initiative[]
  embargo: Partial<Record<FactionId, number>>
  signed: Partial<Record<FactionId, number>>
  milestones: string[]
  history: { year: number; text: string }[]
  pauses: ('work' | 'research' | 'full' | 'zero' | 'orders' | 'treaties')[]
  lastVote?: number
  reserve: number
  saveGrain: boolean
  delivered: RegionId[]
  popularity: number
  honors: Record<string, number>
  victories: Record<string, number>
}
export function initialStrategy(): Strategy {
  return { difficulty: 1, surveys: {}, plans: [], offers: [], embargo: {}, signed: {}, milestones: [],
    history: [], pauses: ['work'], reserve: 0, saveGrain: true, delivered: [], popularity: 55, honors: {}, victories: {} }
}
export const strategyOf = (state: Pick<State, 'systems'>) => state.systems.strategy as Strategy | undefined ?? initialStrategy()
export function validStrategy(value: unknown) {
  const s = value as Strategy
  const year = (v: number) => Number.isSafeInteger(v) && v !== 0
  const dict = (v: unknown) => !!v && typeof v === 'object' && !Array.isArray(v)
  return !!s && [0, 1, 2, 3].includes(s.difficulty) && Number.isFinite(s.popularity) && s.popularity >= 0 && s.popularity <= 100 &&
    typeof s.saveGrain === 'boolean' && Number.isSafeInteger(s.reserve) && s.reserve >= 0 &&
    Array.isArray(s.delivered) && s.delivered.every(id => regionIds.includes(id)) &&
    (s.lastVote === undefined || year(s.lastVote)) &&
    Array.isArray(s.pauses) && s.pauses.every(p => ['work','research','full','zero','orders','treaties'].includes(p)) &&
    Array.isArray(s.plans) && s.plans.every(p => p && regionIds.includes(p.from) && regionIds.includes(p.to) &&
      factionIds.includes(p.leader) && factionIds.includes(p.defender) && year(p.due)) &&
    Array.isArray(s.offers) && s.offers.every(o => o && factionIds.includes(o.from) && year(o.expires) && Number.isSafeInteger(o.price) && o.price >= 0) &&
    Array.isArray(s.milestones) && s.milestones.every(m => typeof m === 'string') &&
    Array.isArray(s.history) && s.history.every(h => h && year(h.year) && typeof h.text === 'string') &&
    dict(s.surveys) && Object.entries(s.surveys).every(([id, v]) => regionIds.includes(id as RegionId) && v && year(v.year) && Number.isSafeInteger(v.power) && v.power >= 0) &&
    [s.signed, s.embargo, s.honors, s.victories].every(d => dict(d) && Object.values(d).every(Number.isSafeInteger))
}
export function recordStrategy(s: Strategy, year: number, text: string) {
  s.history = [...s.history, { year, text }].slice(-30)
}
export function fieldContacts(state: State) {
  const world = state.systems.world as WorldState
  const army = state.systems.army as ArmyState
  const trade = state.systems.trade as TradeState
  const dip = state.systems.diplomacy as DiplomacyState
  const contacts = new Set<RegionId>()
  for (const id of [...heldRegions(world), ...army.armies.map(a => a.location), ...army.fleets.map(a => a.location)]) {
    contacts.add(id)
    for (const n of landLinks[id]) contacts.add(n)
  }
  for (const route of trade.routes) if (!underEmbargo(state, route.to)) contacts.add(route.to)
  for (const id of regionIds) {
    const owner = world.regions[id].owner
    if (owner !== 'rome' && owner !== 'free' && relationOf(dip, owner).events.some(e =>
      e.kind === 'embassy' && yearsBetween(e.year, state.year) <= 3)) contacts.add(id)
  }
  return contacts
}
export function underEmbargo(state: State, id: RegionId) {
  const world = state.systems.world as WorldState
  const owner = world.regions[id].owner
  if (owner === 'rome' || owner === 'free') return false
  return atWar(state.systems.diplomacy as DiplomacyState, owner) || (strategyOf(state).embargo[owner] ?? -Infinity) > state.year
}
export function blockedRegions(state: State) {
  const world = state.systems.world as WorldState
  const army = state.systems.army as ArmyState
  const sieges = state.systems.sieges as SiegeState | undefined
  const targets = [...world.armies, ...army.armies, ...army.fleets].flatMap(a => a.target ? [a.target] : [])
  return new Set([...targets, ...(world.settling ?? []).map(q => q.region), ...(sieges?.active ?? []).map(q => q.target),
    ...world.armies.map(a => a.at), ...army.armies.map(a => a.location), ...army.fleets.map(a => a.location)])
}

/** Las potencias anuncian una campaña antes de mover la frontera. Un pacto, una ocupación o una mediación la cancela. */
export function foreignYear(state: State, ctx: YearContext, s: Strategy) {
  let dip = state.systems.diplomacy as DiplomacyState
  const old = state.systems.world as WorldState
  const world = { ...old, regions: { ...old.regions } }
  const lines: Chronicle[] = []
  const locked = blockedRegions(state)
  const { year, era, roll } = ctx
  const known = knownRegions(old)
  const tell = (text: string) => {
    recordStrategy(s, year, text)
    lines.push({ text, tone: 'neutral' })
  }
  const actors = actorsOf(era).filter(f => isActive(f, year))
  const available = (id: RegionId) => !locked.has(id) && isRelevant(id, era)
  const intact = (p: Plan) => world.regions[p.from].owner === p.leader && world.regions[p.to].owner === p.defender &&
    actors.includes(p.leader) && actors.includes(p.defender) && tieOf(dip, p.leader, p.defender)?.kind === 'enemy' &&
    available(p.from) && available(p.to)
  s.plans = s.plans.filter(p => {
    if (!intact(p)) return false
    if (p.due > year) return true
    const a = world.regions[p.from], b = world.regions[p.to]
    const attack = a.strength * (0.8 + roll() * 0.65 + kinOf(dip, p.leader).allies.length * 0.06)
    const defense = b.strength * (factions[p.defender].tendency === 'defensive' ? 1.16 : 1)
    if (attack > defense) {
      world.regions[p.to] = { owner: p.leader, status: 'independent', strength: Math.max(1, Math.round(b.strength * 0.72)) }
      if (known.has(p.to)) tell(`El ejército de ${factions[p.leader].name} toma ${regionName(p.to)} a ${factions[p.defender].name}.`)
      if (!regionIds.some(id => world.regions[id].owner === p.defender)) tell(`La facción de ${factions[p.defender].name} pierde su última plaza.`)
    } else {
      world.regions[p.from] = { ...a, strength: Math.max(1, Math.round(a.strength * 0.8)) }
      if (known.has(p.to)) tell(`${regionName(p.to)} resiste la ofensiva de ${factions[p.leader].name}.`)
    }
    locked.add(p.to)
    return false
  })
  // Solo las rutas con entrega efectiva refuerzan la economía de una plaza extranjera.
  if (year % 5 === 0) for (const id of new Set(s.delivered)) {
    const st = world.regions[id]
    if (st.owner === 'rome' || st.owner === 'free' || locked.has(id) || underEmbargo(state, id)) continue
    world.regions[id] = { ...st, strength: st.strength + Math.ceil(st.strength * 0.04) }
  }
  const held = heldRegions(world)
  const civil = (state.systems.senate as SenateState).effects.some(e => e.flag === 'civilWar')
  if (year % 3 === 0 && s.plans.length < 3) {
    const candidates: (Plan & { score: number })[] = []
    for (const from of regionIds) {
      const leader = world.regions[from].owner
      if (leader === 'rome' || leader === 'free' || !actors.includes(leader) || !available(from) ||
          s.plans.some(p => p.leader === leader || p.to === from)) continue
      const f = factions[leader]
      for (const to of [...landLinks[from], ...(f.navy ? seaLinks[from] : [])]) {
        const defender = world.regions[to].owner
        if (defender === 'free' || defender === 'rome' || !actors.includes(defender) || leader === defender || !available(to) ||
            s.plans.some(p => p.to === to || p.from === to)) continue
        const tie = tieOf(dip, leader, defender)
        if (tie?.kind === 'ally' || (!tie && f.tendency !== 'aggressive')) continue
        const ratio = world.regions[from].strength / Math.max(1, world.regions[to].strength)
        const support=landLinks[to].filter(id=>world.regions[id].owner===leader).length
        const score = Math.min(2, ratio)+support*.29+(f.home.includes(to)?.52:0) + roll() + (tie ? 0.8 : 0) + (f.tendency === 'merchant' && regions[to].coast ? 0.6 : 0)
        if (ratio > 0.65) candidates.push({ from, to, leader, defender, due: shiftYear(year, 2), score })
      }
    }
    const plan = candidates.sort((a,b) => b.score - a.score)[0]
    if (plan && roll() < 0.65) {
      dip = setTie(dip, plan.leader, plan.defender, { kind: 'enemy', since: year })
      s.plans.push(plan)
      if (known.has(plan.to)) tell(`El ejército de ${factions[plan.leader].name} prepara una campaña contra ${regionName(plan.to)}. Roma puede mediar.`)
    }
    // Una potencia extensa puede perder una plaza aislada, nunca su núcleo histórico.
    if (year % 12 === 0) for (const f of actors) {
      const owned = regionIds.filter(id => world.regions[id].owner === f)
      if (owned.length < 5 || roll() >= 0.18) continue
      const frontier = owned.find(id => available(id) && !factions[f].home.includes(id) &&
        landLinks[id].filter(n => owned.includes(n)).length < 2 && !s.plans.some(p => p.from === id || p.to === id))
      if (frontier) {
        world.regions[frontier] = { ...world.regions[frontier], owner: 'free' }
        if (known.has(frontier)) tell(regionName(frontier) + ' se independiza de ' + factions[f].name + '.')
      }
    }
    if (held.length >= 8 || civil) {
      const hostile = actors.filter(f => !hasPact(dip, f) && (relationOf(dip, f).attitude < 0 || civil) &&
        regionIds.some(id => world.regions[id].owner === f))
      const [a,b] = hostile
      if (a && b && !tieOf(dip, a, b) && roll() < 0.28) {
        dip = setTie(dip, a, b, { kind: 'ally', since: year })
        tell(`${factions[a].name} y ${factions[b].name} forman una coalición ante el poder de Roma.`)
      }
    }
  }
  s.offers = s.offers.filter(o => o.expires > shiftYear(year, 1) && actors.includes(o.from) && !atWar(dip, o.from) && !hasTradeRights(dip, o.from, year))
  if (!s.offers.length && year % 9 === 0) {
    const partners = actors.filter(f => relationOf(dip, f).attitude >= -15 && !atWar(dip, f) && !hasTradeRights(dip, f, year) &&
      (s.embargo[f] ?? -Infinity) <= year && regionIds.some(id => known.has(id) && world.regions[id].owner === f))
    const from = partners[Math.floor(roll() * partners.length)]
    if (from) {
      s.offers.push({ from, expires: shiftYear(year, 5), price: (era + 1) * (factions[from].tendency === 'merchant' ? 4 : 9) })
      tell(`La delegación de ${factions[from].name} propone abrir sus mercados. Consulta Diplomacia.`)
    }
  }
  return { dip, world, lines }
}
