import {isCaptive} from '../game/imperium'
// Integración de los sistemas «trade» (comercio, annona, collegia, moneda) y «subjects» (ciudades sometidas y cultura).
// Construye los hechos (TradeFacts / SubjectsFacts) a partir del estado completo y conecta las páginas «trade» y «provinces».
// El mundo (slice `world`) manda sobre QUIÉN posee una región; este sistema guarda el detalle de cada ciudad (lealtad, tributo, gobernador).
import { strategyOf } from '../game/strategy'
import { initialTown, projects, growTown, localBudget, localCult, townOf } from '../game/towns'
import { marketIds, tradeRules, type MarketId } from '../data/goods'
import { heroById } from '../data/heroes'
import { adminCost } from '../game/expansion'
import { isRelevant, landLinks, ord, regions as regionData, strengthAt } from '../data/regions'
import { resources, type Stock } from '../data/rules'
import { tt } from '../data/text-trade'
import { isUnit } from '../data/units'
import { addRecruits, countUnits, type ArmyState } from '../game/army'
import { forumLevel, storageCaps } from '../game/city'
import { gateText } from '../data/text-buildings'
import { hqEntry } from '../game/headquarters'
import { buildingText, errors } from '../data/text'
import { reqMissing } from '../ui/headquarters'
import { buildNotice } from '../ui/building-gate'
import { factionIds, regionIds, sumMods, type RegionId } from '../game/contracts'
import { isFrozen } from '../game/currency'
import { assign as assignHero, type HeroesState } from '../game/heroes'
import {
  cultureLevel, initialSubjects, requiredGarrison, romanizationOf, resolveSubjectsYear, statusOrder, subjectMods, subjectRules, validateSubjects,
  type GovernorInfo, type Subject, type SubjectsFacts, type SubjectsState, type SubjectStatus,
} from '../game/subjects'
import { atWar, hasTradeRights, honorContract, relationOf, type DiplomacyState } from '../game/diplomacy'
import { regionName } from '../data/text-world'
import { addReport } from './reports'
import { collegiaMods, contractOffer, deliverContract, initialTrade, resolveTradeYear, setEscort, validateTrade, type RegionTrade, type TradeFacts, type TradeState } from '../game/trade'
import type { State } from '../game/types'
import { economy } from '../game/year'
import { recordProvinceLoss, heldRegions, setStatus, type WorldState } from '../game/world'
import { handleSubjectAction, subjectsPanel, type SubjectsView } from '../ui/subjects-panel'
import { handleTradeAction, initialDraft, tradePanel, type Lot, type RouteDraft, type TradeTab, type TradeView } from '../ui/trade-panel'
import { activePrices, eventsOf, nominalFaction } from './world'
import { eraIndex, globalMods, registerPage, registerSystem, withSlice, type PageResult, type UiContext } from './registry'

// ── Slices ─────────────────────────────────────────────────────────────────────
/** El slice de comercio guarda además el bienestar y la cultura de los lujos del último año (alimentan los mods). */
export type TradeSlice = TradeState & { luxuryHappiness: number; culture: number }
/** El slice de ciudades guarda los puntos de cultura acumulados (límite de ciudades). */
export type SubjectsSlice = SubjectsState & { culture: number }

/** Cultura anual de la propia ciudad: base + Foro. Se multiplica por (1 + mods.culture) y se suma la de los lujos. */
export const cultureRules = { base: 2, perForum: 1.5 } as const
/** Soldados necesarios en una ciudad, como fracción de su fuerza (mínimo 5). */
export const garrisonShare = 0.06

const round1 = (n: number) => Math.round(n * 10) / 10
const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n))
const object = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value)

export const initialTradeSlice = (): TradeSlice => ({ ...initialTrade(), luxuryHappiness: 0, culture: 0 })
const tradeOf = (state: State) => state.systems.trade as TradeSlice
const subjectsOf = (state: State) => state.systems.subjects as SubjectsSlice

// ── Lectura defensiva de otros sistemas ────────────────────────────────────────
const worldOf = (state: State): WorldState | undefined => {
  const w = state.systems.world as WorldState | undefined
  return object(w) && object(w.regions) ? w : undefined
}
const armyOf = (state: State): ArmyState | undefined => {
  const a = state.systems.army as ArmyState | undefined
  return object(a) && object(a.garrison) && Array.isArray(a.armies) && Array.isArray(a.fleets) ? a : undefined
}
const heroesOf = (state: State): HeroesState | undefined => {
  const h = state.systems.heroes as HeroesState | undefined
  return object(h) && Array.isArray(h.recruited) ? h : undefined
}
const citizenship = (state: State) => {
  const r = state.systems.research as { done?: Record<string, number> } | undefined
  return !!r?.done && ((r.done.italicCitizenship ?? 0) > 0 || (r.done.constitutioAntoniniana ?? 0) > 0)
}
const levelOf = (state: State, kind: string) => state.buildings.reduce((n, b) => (b.kind as string) === kind ? Math.max(n, b.level) : n, 0)

/** Nivel del Mercado terminado (0 = sin Mercado: no hay comercio por tierra ni compraventa). */
export const marketLevel = (state: State) => levelOf(state, 'market')
/** Nivel del Puerto terminado (0 = sin Puerto: no hay rutas por mar). */
export const portLevel = (state: State) => levelOf(state, 'port')

// ── Hechos del comercio ────────────────────────────────────────────────────────
const terrainDanger = { plain: 0.15, hills: 0.2, forest: 0.35, mountain: 0.3, river: 0.15, city: 0.1, coast: 0.2, desert: 0.3 } as const
const terrainDemand: Record<string, readonly MarketId[]> = {
  plain: ['wine', 'marble'], hills: ['oil', 'silk'], forest: ['wine', 'garum'], mountain: ['wine', 'oil'],
  river: ['silk', 'spices'], city: ['spices', 'silver'], coast: ['iron', 'wood'], desert: ['wine', 'wood'],
}

const availableEscorts = (state: State) => (armyOf(state)?.fleets ?? []).filter(fleet =>
  fleet.location === 'roma' && (fleet.orders === 'stay' || fleet.orders === 'patrol') && countUnits(fleet.units) > 0)

const contractFaction = (state: State, to: RegionId) => {
  const owner = worldOf(state)?.regions[to]?.owner
  const dip = state.systems.diplomacy as DiplomacyState | undefined
  return owner && owner !== 'rome' && owner !== 'free' && dip?.relations[owner] && !atWar(dip, owner) ? owner : undefined
}

export function tradeFacts(state: State): TradeFacts {
  const world = worldOf(state)
  const held = new Set<RegionId>(world ? heldRegions(world) : ['roma'])
  const era = eraIndex(state.year)
  const army = armyOf(state)
  const out: Partial<Record<RegionId, RegionTrade>> = {}
  const free: RegionId[] = []
  const guarded: RegionId[] = []
  const commercial: RegionId[] = []
  const dip = state.systems.diplomacy as DiplomacyState | undefined
  for (const id of regionIds) {
    if (id === 'roma' || !isRelevant(id, era)) continue
    const data = regionData[id]
    const current = world?.regions[id]
    const status = current?.status
    const owner = current?.owner === 'free' ? nominalFaction(id, state.year) : current?.owner
    const faction = owner && owner !== 'rome' ? owner : undefined
    const mine = held.has(id)
    const produces: MarketId[] = [data.good]
    if (data.resource !== 'coins') produces.push(data.resource)
    const visitors = world?.armies.some(a => a.at === id) ? 0.15 : 0
    const rights = !!(dip && faction && hasTradeRights(dip, faction, state.year))
    const allied = !!(dip && faction && relationOf(dip, faction).treaties.some(treaty => treaty.kind === 'alliance' || treaty.kind === 'client'))
    const scarcity: Partial<Record<MarketId, number>> = {}
    const disputed = strategyOf(state).plans.some(p => p.to === id)
    for (const route of tradeOf(state)?.routes ?? []) {
      if (route.to !== id) continue
      scarcity[route.import] = 1 + Math.min(0.22, route.capacity / 400)
      scarcity[route.export] = 1 - Math.min(0.15, route.capacity / 500)
    }
    const cycle = Math.floor(ord(state.year) / 5) + regionIds.indexOf(id)
    const needed: MarketId = disputed ? 'iron' : cycle % 3 === 0 ? 'wheat' : cycle % 2 === 0 ? 'wood' : 'stone'
    scarcity[needed] = (scarcity[needed] ?? 1) * (disputed ? 1.55 : 1.18)
    out[id] = {
      produces, scarcity,
      demands: [...new Set([...(terrainDemand[data.terrain] ?? []), needed])].filter(g => !produces.includes(g)),
      danger: Math.min(1, terrainDanger[data.terrain] * (mine ? 0.4 : 1) + visitors + (disputed ? 0.3 : 0)),
      port: data.coast,
      subject: mine,
      embargo: !!(dip && faction && (atWar(dip, faction) || (strategyOf(state).embargo[faction] ?? -Infinity) > state.year)),
      needsRights: !!(dip && faction && dip.relations[faction] && !rights && !allied),
    }
    if (rights) commercial.push(id)
    if (mine && (status === 'colony' || status === 'municipium')) free.push(id)
    if (mine && status === 'ally') guarded.push(id)
  }
  const assigned = new Set(tradeOf(state)?.routes.flatMap(route => route.escort ? [route.escort] : []))
  const escorts = Object.fromEntries(availableEscorts(state).map(fleet => [fleet.id, countUnits(fleet.units)]))
  const patrol = army ? army.fleets.filter(f => f.orders === 'patrol' && !(assigned.has(f.id) && escorts[f.id])).reduce((n, f) => n + countUnits(f.units), 0) : 0
  // Choques de precios de los esdeveniments (sequía, cosecha…): se aplican al mercado cada año que duran.
  const shocks: Partial<Record<MarketId, number>> = {}
  for (const { good, pct } of activePrices(state)) if ((marketIds as readonly string[]).includes(good)) shocks[good as MarketId] = (shocks[good as MarketId] ?? 0) + pct
  if (dip && factionIds.some(f => atWar(dip, f))) shocks.iron = (shocks.iron ?? 0) + 0.06
  if (held.has('aegyptus')) shocks.wheat = (shocks.wheat ?? 0) - 0.09
  if (held.has('citerior') || held.has('ulterior')) shocks.silver = (shocks.silver ?? 0) - 0.06
  if (world?.armies.some(army => army.faction === 'pirates')) {
    for (const good of ['oil', 'silk', 'spices'] as const) shocks[good] = (shocks[good] ?? 0) + 0.05
  }
  return {
    regions: out,
    shocks,
    marketLevel: marketLevel(state),
    portLevel: portLevel(state),
    garrison: army ? countUnits(army.garrison) : state.garrison,
    patrol,
    escorts,
    agreements: { free, protected: guarded, commercial },
  }
}

// ── Hechos de las ciudades sometidas ───────────────────────────────────────────
function governorsOf(state: State): Record<string, GovernorInfo> {
  const out: Record<string, GovernorInfo> = {}
  for (const r of heroesOf(state)?.recruited ?? []) out[r.id] = { skill: clamp(0.4 + r.level * 0.1, 0.4, 1) }
  return out
}

export function subjectFacts(state: State, slice: SubjectsSlice): SubjectsFacts {
  const world = worldOf(state)
  const army = armyOf(state)
  const facts: SubjectsFacts = {
    mandate:(state.systems.timeline as {votes?:number}|undefined)?.votes===2?3:0, culture: slice.culture, regions: {}, garrisons: {}, governors: governorsOf(state), unrest: {}, local: {}, integration: {}, citizenship: citizenship(state),
  }
  const homePool = army ? Math.floor(countUnits(army.garrison) * subjectRules.homeShare) : 0
  for (const city of slice.cities) {
    const id = city.region
    const data = regionData[id]
    const town = townOf(city)
    const budget = localBudget(city)
    const cult = localCult(city, romanizationOf(city))
    const production: Partial<Stock> = { [data.resource]: data.yield + budget.extra }
    if (budget.wheat) production.wheat = (production.wheat ?? 0) + budget.wheat
    facts.local![id] = town.buildings.temple
    facts.regions[id] = {
      mods: data.passive,
      yield: production, tribute: subjectRules.baseTribute + budget.levy,
      levies: Math.round(data.yield / 6),
      admin: adminCost(id, slice.cities.length) + budget.upkeep,
    }
    const strength = world?.regions[id].strength ?? strengthAt(id, state.year)
    const trade = tradeOf(state).routes.some(route => route.to === id)
    facts.integration![id] = cult.integration + (city.status === 'ally' ? 0.14 : city.status === 'municipium' ? 0.75 : 0.4) +
      (trade ? 0.16 : 0) + (city.governor ? 0.2 : 0) + (facts.citizenship ? 0.24 : 0) + (city.colonists ? 0.3 : 0)
    const required = requiredGarrison(strength, city.status, romanizationOf(city), garrisonShare)
    // Cuentan los soldados en la plaza, la mitad de los de regiones vecinas y una parte de la guarnición de Roma repartida entre las ciudades.
    const near = army ? army.armies.filter(f => f.location !== id && landLinks[id].includes(f.location)).reduce((n, f) => n + countUnits(f.units), 0) : 0
    const local = army ? army.armies.filter(f => f.location === id).reduce((n, f) => n + countUnits(f.units), 0) : required
    const home = Math.min(homePool / Math.max(1, slice.cities.length), required * subjectRules.homeCap)
    const present = army ? Math.floor(local + near * subjectRules.nearShare + home) : required
    facts.garrisons[id] = { required, present: present + town.militia }
    const threat = world?.armies.some(a => a.at === id) ? 4 : world?.armies.some(a => a.target === id) ? 2 : 0
    if (threat || cult.unrest) facts.unrest![id] = threat + cult.unrest
  }
  return facts
}

/** Alinea las ciudades sometidas con el mundo: lo que Roma posee y no tiene ficha se crea; lo que ya no posee se retira. */
export function syncSubjects(state: State, slice: SubjectsSlice = subjectsOf(state)): SubjectsSlice {
  const world = worldOf(state)
  if (!world) return slice
  const mine: RegionId[] = heldRegions(world).filter(id => id !== 'roma')
  const recruited = heroesOf(state)?.recruited
  const cities: Subject[] = slice.cities.filter(c => mine.includes(c.region))
    .map(c => c.governor && recruited && !recruited.some(r => r.id === c.governor) ? { ...c, governor: undefined } : c)
  const have = new Set(cities.map(c => c.region))
  for (const id of mine) {
    if (have.has(id)) continue
    const status: SubjectStatus = (statusOrder as readonly string[]).includes(world.regions[id].status) ? world.regions[id].status as SubjectStatus : 'province'
    cities.push({
      region: id, status, loyalty: world.regions[id].loyalty ?? (status === 'ally' ? subjectRules.start.diplomacy : subjectRules.start.conquest),
      years: 0, tribute: 1, colonists: 0,
    })
  }
  const rebels = slice.rebels.filter(r => !mine.includes(r.region))
  const same = cities.length === slice.cities.length && cities.every((c, i) => c === slice.cities[i]) && rebels.length === slice.rebels.length
  return same ? slice : { ...slice, cities, rebels }
}

// ── Utilidades de estado ───────────────────────────────────────────────────────
/** Suma una variación de recursos al estado respetando 0 y el almacén (nunca baja lo que ya excede el tope). */
function applyStock(state: State, delta: Partial<Stock> | undefined): Stock {
  const caps = storageCaps(state)
  const next = { ...state.stock }
  for (const r of resources) {
    const change = delta?.[r] ?? 0
    if (!change) continue
    const old = state.stock[r]
    next[r] = Math.max(0, Math.min(Math.max(caps[r], old), old + change))
  }
  return next
}
/** ¿Cabe la variación en los almacenes? (solo para acciones del jugador: no se tira lo comprado). */
function fits(state: State, delta: Partial<Stock> | undefined) {
  const caps = storageCaps(state)
  return resources.every(r => (delta?.[r] ?? 0) <= 0 || state.stock[r] + delta![r]! <= Math.max(caps[r], state.stock[r]))
}
const freeRegion = (world: WorldState, id: RegionId, troops: number): WorldState => ({
  ...world, lostProvinces: recordProvinceLoss(world, id),
  regions: { ...world.regions, [id]: { ...world.regions[id], owner: 'free', status: 'independent', strength: Math.max(world.regions[id].strength, troops) } },
})

// ── Sistemas ───────────────────────────────────────────────────────────────────
registerSystem({
  key: 'trade',
  order: 80,
  init: () => initialTradeSlice(),
  validate: value => object(value) && Array.isArray(value.routes) && object(value.prices) && object(value.currency) &&
    typeof value.luxuryHappiness === 'number' && typeof value.culture === 'number' && validateTrade(value as unknown as TradeState).length === 0,
  mods: state => {
    const s = tradeOf(state)
    const happiness = s.luxuryHappiness + (s.annona.active ? tradeRules.annona.happiness : 0) + (isFrozen(s) ? tradeRules.currency.edictHappiness : 0)
    return sumMods(collegiaMods(s), happiness ? { happiness } : {})
  },
  year: (state, ctx) => {
    const previous = tradeOf(state)
    const facts = tradeFacts(state)
    const routes = previous.routes.map(route => route.escort && !facts.escorts?.[route.escort] ? { ...route, escort: undefined } : route)
    const out = resolveTradeYear(ctx, { ...previous, routes }, facts)
    const slice: TradeSlice = { ...out.slice, luxuryHappiness: out.report.luxuryHappiness, culture: out.culture }
    let next = {
        ...withSlice(state, 'trade', slice),
        stock: applyStock(state, out.stock),
        influence: Math.max(0, state.influence + out.influence),
        revolt: state.revolt || out.revolt,
    }
    const active = out.report.routes.filter(route => route.units > 0)
    if (state.systems.strategy) {
      const delivered = active.flatMap(item => {
        const route = routes.find(r => r.id === item.id)
        return route && !item.lost && item.importUnits > 0 ? [route.to] : []
      })
      next = withSlice(next, 'strategy', { ...strategyOf(state), delivered })
    }
    if (active.length) {
      const best = active.reduce((a, b) => a.profit >= b.profit ? a : b)
      const route = slice.routes.find(item => item.id === best.id)
      const lost = active.filter(item => item.lost)
      const fmt = (n: number) => Math.round(n).toLocaleString('es-ES')
      const detail = [
        ...active.map(item => {
          const destination = slice.routes.find(candidate => candidate.id === item.id)
          return `${destination ? regionName(destination.to) : 'Ruta comercial'} · ${fmt(item.profit)} denarios${item.lost ? ' (cargamento perdido)' : ''}`
        }),
        `Portoria · ${fmt(out.report.portoria)} denarios`,
        `Pérdidas · ${fmt(-lost.reduce((sum, item) => sum + item.profit, 0))} denarios`,
        ...(route && best.profit > 0 ? [`Mejor ruta · ${regionName(route.to)}`] : []),
      ].join('\n')
      next = addReport(next, { year: ctx.year, title: 'Balance comercial del año', detail,
        kind: 'trade', tone: lost.length ? 'bad' : 'neutral', icon: 'reportEconomy', action: { page: 'trade', value: 'routes' } })
    }
    const grainConvoys = active.filter(item => item.lost && routes.some(route => route.id === item.id && route.kind === 'sea' &&
      route.import === 'wheat' && (route.to === 'sicilia' || route.to === 'aegyptus')))
    const events = eventsOf(next)
    if (grainConvoys.length && previous.annona.active && ctx.era >= 4 &&
        !events.done.includes('annona-ships') && !events.pending.some(event => event.id === 'annona-ships') &&
        !events.followups?.some(event => event.id === 'annona-ships')) {
      next = withSlice(next, 'events', { ...events, followups: [...(events.followups ?? []), { id: 'annona-ships', due: ord(ctx.year) + 1 }] })
      next = addReport(next, { year: ctx.year, title: 'El convoy de la annona no llega', kind: 'trade', tone: 'bad',
        icon: 'reportEconomy', detail: 'Roma revisará las raciones al comenzar el próximo año.' })
    }
    return {
      state: next,
      chronicle: out.chronicle,
      signals: out.signals,
    }
  },
})

registerSystem({
  key: 'subjects',
  order: 90,
  onBattle: (state, outcome) => outcome.kind === 'attack' && outcome.won
    ? withSlice(state, 'subjects', syncSubjects(state)) : state,
  init: state => syncSubjects(state, { ...initialSubjects(), culture: 0 }),
  validate: value => object(value) && Array.isArray(value.cities) && Array.isArray(value.rebels) && typeof value.culture === 'number' &&
    value.culture >= 0 && validateSubjects(value as unknown as SubjectsState).length === 0,
  mods: state => {
    const slice = subjectsOf(state)
    return slice.cities.length ? subjectMods(slice, subjectFacts(state, slice)) : {}
  },
  year: (state, ctx) => {
    const slice = syncSubjects(state)
    const out = resolveSubjectsYear(ctx, slice, subjectFacts(state, slice))
    const chronicle = [...out.chronicle]
    const gain = (cultureRules.base + cultureRules.perForum * forumLevel(state) + (tradeOf(state)?.culture ?? 0)) * Math.max(0, 1 + (ctx.mods.culture ?? 0))
    const culture = round1(slice.culture + gain)
    const level = cultureLevel(culture).level
    if (level > cultureLevel(slice.culture).level) chronicle.push({ text: tt.cultureUp(level), tone: 'good' })
    const cities = out.slice.cities.map(city => {
      const town = growTown(city, state.foodDeficit)
      if (city.town?.work && !town.work) chronicle.push({ text: regionName(city.region) + ' · ' + projects[city.town.work.kind][0] + ' · Obra terminada.', tone: 'good' })
      return { ...city, town }
    })
    const next: SubjectsSlice = { ...out.slice, cities, culture }

    let world = worldOf(state)
    if (world) {
      for (const id of out.revolts) world = freeRegion(world, id, out.slice.rebels.findLast(r => r.region === id)?.troops ?? 0)
      for (const c of next.cities) if (world.regions[c.region].status !== c.status) world = setStatus(world, c.region, c.status)
    }
    let result: State = { ...withSlice(state, 'subjects', next), stock: applyStock(state, out.stock) }
    if (ctx.era > 0 && result.systems.strategy) {
      const s = strategyOf(result)
      const cap = storageCaps(result).wheat
      const space = cities.reduce((n,c) => n + Math.floor(townOf(c).population / 2), 0)
      const stored = Math.min(space, s.reserve)
      const displaced = Math.min(cap - result.stock.wheat, s.reserve - stored)
      const wheat = result.stock.wheat + displaced
      const sent = wheat < cap * 0.25 ? -Math.min(stored, Math.floor(cap / 2) - wheat)
        : s.saveGrain ? Math.min(space - stored, Math.max(0, wheat - Math.ceil(cap * 0.88))) : 0
      let remaining = stored + sent
      if (s.saveGrain && sent >= 0) for (const city of cities) {
        const town = city.town
        const cost = Math.ceil(town.population / 25)
        const limit = initialTown(city.region).population * (2 + town.buildings.granary)
        if (remaining < cost || town.population >= limit) continue
        remaining -= cost
        town.population = Math.min(limit, town.population + Math.ceil(cost / 12))
      }
      if (sent || remaining !== s.reserve) {
        result = withSlice({ ...result, stock: { ...result.stock, wheat: wheat - sent } }, 'strategy', { ...s, reserve: remaining })
        if (sent < 0) chronicle.push({ text: 'Las provincias envían a Roma ' + (-sent).toLocaleString('es-ES') + ' de trigo.', tone: 'good' })
      }
    }
    if (world) result = withSlice(result, 'world', world)
    const army = armyOf(result)
    if (army && out.levies > 0 && isUnit('curiaWarrior'))
      result = withSlice(result, 'army', addRecruits(army, { curiaWarrior: out.levies }))
    return { state: result, chronicle, signals: out.signals }
  },
})

// ── Páginas ────────────────────────────────────────────────────────────────────
type TradeMemory = { seen?: string; tab?: TradeTab; lot?: Lot; draft?: RouteDraft }
const memory = (ui: UiContext): TradeMemory => (ui.view.trade ??= {}) as TradeMemory

function tradeView(state: State, ui: UiContext): TradeView {
  const mem = memory(ui)
  const contract = tradeOf(state).contract
  return {
    fleets: availableEscorts(state).map(fleet => ({ id: fleet.id, name: fleet.name })),
    contractEsteem: !!contract && !!contractFaction(state, contract.to),
    slice: tradeOf(state), stock: state.stock, influence: state.influence, caps: storageCaps(state), grain: economy(state).grain, era: eraIndex(state.year), year: state.year, people: state.people,
    taxes: economy(state).taxes, mods: globalMods(state), facts: tradeFacts(state), tab: mem.tab, lot: mem.lot, draft: mem.draft,
  }
}

function tradeAct(action: string, value: string, state: State, ui: UiContext): PageResult {
  const view = tradeView(state, ui)
  const fail = (message: string): PageResult => ({ toast: { message, kind: 'error' } })
  if (action === 'trade-negotiate') {
    const owner = worldOf(state)?.regions[value as RegionId]?.owner
    const faction = owner === 'free' ? nominalFaction(value as RegionId, state.year) : owner
    if (faction && faction !== 'rome') return { open: { page: 'diplomacy', value: faction } }
    return {}
  }
  if (action === 'trade-escort') {
    const [id, fleet] = value.split(':')
    const result = setEscort(view.slice, Number(id), fleet || undefined, view.facts)
    return result ? { state: withSlice(state, 'trade', result) } : fail('La flota no está disponible en Roma.')
  }
  if (action === 'trade-contract-accept') {
    const contract = contractOffer(view.slice, view.facts, state.year, view.era)
    return contract ? { state: withSlice(state, 'trade', { ...view.slice, contract, lastContract: state.year }) } : fail('No hay ningún contrato disponible.')
  }
  if (action === 'trade-contract-deliver') {
    if (value !== 'coins' && value !== 'esteem') return {}
    const contract = view.slice.contract
    const faction = contract && contractFaction(state, contract.to)
    if (!contract || (value === 'esteem' && !faction)) return fail('El contrato ya no admite esa recompensa.')
    if (view.facts.regions[contract.to]?.embargo) return fail('La guerra suspende la entrega de este contrato.')
    const delivery = deliverContract(view.slice, state.stock, state.year, value === 'coins')
    if (!delivery) return fail('Falta mercancía o el contrato ha vencido.')
    if (!fits(state, delivery.stock)) return fail(tt.storageFull)
    let next = { ...withSlice(state, 'trade', delivery.slice), stock: applyStock(state, delivery.stock) }
    if (value === 'esteem' && faction) next = withSlice(next, 'diplomacy', honorContract(next.systems.diplomacy as DiplomacyState, faction, state.year))
    return { state: addReport(next, { title: 'Contrato entregado', detail: regionName(contract.to), kind: 'trade', tone: 'good', icon: 'reportEconomy' }) }
  }
  const r = handleTradeAction(view, action, value)
  const mem = memory(ui)
  if (r.tab) mem.tab = r.tab
  if (r.lot) mem.lot = r.lot
  if (r.draft) mem.draft = r.draft
  if (r.error) return { toast: { message: r.error, kind: 'error' } }
  if (r.slice === view.slice && !r.stock && !r.influence) return {}
  if (!fits(state, r.stock)) return { toast: { message: tt.storageFull, kind: 'error' } }
  return {
    state: {
      ...withSlice(state, 'trade', r.slice as TradeSlice),
      stock: applyStock(state, r.stock),
      influence: Math.max(0, state.influence + (r.influence ?? 0)),
    },
  }
}

function tradeGate(state: State, kind: 'market' | 'port') {
  const entry = hqEntry(state, kind)
  const name = buildingText[kind][0]
  const message = kind === 'market' ? gateText.noMarket : gateText.noPort
  if (entry.status === 'ready') return buildNotice(kind, message, 'Construir el ' + name)
  if (entry.work) return `<p class="notice">${name} en construcción.</p>`
  const missing = entry.reqs.filter(r => !r.met)
  const reason = missing.length ? 'Falta ' + missing.map(reqMissing).join(' · ') + '.' : entry.error ? errors[entry.error] : ''
  const choices = kind === 'market' ? ['house', 'farm', 'forum', 'quarry', 'sawmill'] as const : ['forum', 'house', 'farm', 'quarry', 'sawmill'] as const
  const available = choices.map(k => hqEntry(state, k)).find(e => e.status === 'ready')
  return available ? buildNotice(available.kind, message + ' ' + reason, 'Obra disponible · ' + buildingText[available.kind][0])
    : buildNotice(kind, message + ' ' + reason, 'Ver requisitos del ' + name)
}

registerPage({
  id: 'trade',
  title: () => tt.trade,
  prefixes: ['trade-'],
  render: (state, value, ui) => {
    const mem = memory(ui)
    if (value !== (mem.seen ?? '')) {
      mem.seen = value
      const [tab, target] = value.split('/')
      if (tab === 'routes') {
        mem.tab = 'routes'
        const to = regionIds.find(id => id === target && id !== 'roma')
        if (to) mem.draft = { ...(mem.draft ?? initialDraft()), kind: 'land', to }
      }
    }
    return `${marketLevel(state) < 1 ? tradeGate(state, 'market')
    : portLevel(state) < 1 ? tradeGate(state, 'port') : ''}${tradePanel(tradeView(state, ui))}`
  },
  click: (action, value, state, ui) => tradeAct(action, value, state, ui),
  change: (action, node, state, ui) =>
    action === 'trade-draft' ? tradeAct(action, `${node.dataset.field ?? ''}:${node.value}`, state, ui) : undefined,
})

function subjectsView(state: State): SubjectsView {
  const slice = syncSubjects(state)
  return {
    slice,
    facts: subjectFacts(state, slice),
    mods: globalMods(state),
    wallet: { coins: state.stock.coins, people: state.people },
    heroes: heroesOf(state)?.recruited.filter(r => r.role !== 'general' && !isCaptive(state,r.id) && heroById[r.id]).map(r => ({ id: r.id, name: heroById[r.id].name })),
  }
}

/** El gobernador nombrado en la ciudad también figura como tal en el sistema de héroes (si existe). */
function linkGovernor(state: State, region: RegionId, previous: string | undefined, hero: string | undefined): State {
  let heroes = heroesOf(state)
  if (!heroes || previous === hero) return state
  if (previous) heroes = assignHero(heroes, previous, 'idle').slice
  if (hero) heroes = assignHero(heroes, hero, 'governor', region).slice
  return withSlice(state, 'heroes', heroes)
}

function subjectAct(action: string, value: string, state: State): PageResult {
  if(action==='subject-governor'&&isCaptive(state,value.split('/')[1]))return {toast:{message:'Rescata al cautivo en el Consejo.',kind:'error'}}
  const view = subjectsView(state)
  const r = handleSubjectAction(view, action, value)
  if (r.error) return { toast: { message: r.error, kind: 'error' } }
  if (!fits(state, r.stock)) return { toast: { message: tt.storageFull, kind: 'error' } }
  let next: State = withSlice(state, 'subjects', r.slice as SubjectsSlice)
  if (r.stock) next = { ...next, stock: applyStock(next, r.stock) }
  if (r.people) next = { ...next, people: Math.max(0, next.people + r.people) }
  if (action === 'subject-governor') {
    const region = value.split('/')[0] as RegionId
    const before = view.slice.cities.find(c => c.region === region)?.governor
    next = linkGovernor(next, region, before, r.slice.cities.find(c => c.region === region)?.governor)
  }
  return { state: next }
}

registerPage({
  id: 'provinces',
  title: () => tt.subjects,
  prefixes: ['subject-'],
  render: state => subjectsPanel(subjectsView(state)),
  click: (action, value, state) => subjectAct(action, value, state),
  change: (action, node, state) =>
    action === 'subject-governor' ? subjectAct(action, `${node.dataset.region ?? ''}/${node.value}`, state) : undefined,
})
