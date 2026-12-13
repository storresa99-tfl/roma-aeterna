import {budgets,levyCost,payLevies,standDown} from '../game/hostes'
import {legacyTarget} from '../game/timeline'
import {achievement} from "../ui/destiny"
import {destiny} from "../game/destiny"
import { resistanceLeague, empire, counterPlan } from '../game/imperium'
import { unlocks } from '../ui/unlocks'
import { strategyOf, fieldContacts } from '../game/strategy'
import type { SenateState } from '../game/senate'
import { yearsBetween } from '../data/heroes'
import { appianRoadBuilt } from '../data/map-sites'
import { campaignSieges } from './sieges'
import { recordOffensive, resistance, restYear, wearinessHappiness, wearinessOf, expansionRules } from '../game/expansion'
import { autoSettle, garrisonOf } from './conquest'
// Sistema «world»: mapa, potencias extranjeras (IA), esdeveniments y final de la partida.
// Dos slices: `world` (dueños, ejércitos extranjeros) y `events` (decisiones, marcas, modificadores con duración).
// Páginas: 'map' (mapa vivo), 'region' (ficha), 'threat' (defensa de una plaza), 'event' (tarjeta) y 'ending' (epílogo).
import '../ui/map.css'
import { eventById, type Effects } from '../data/events'
import { factions, likelyStance } from '../data/factions'
import { enemyUnitsFor } from '../game/combat'
import { isRelevant, landLinks, regions, seaLinks } from '../data/regions'
import { resources, rules } from '../data/rules'
import { resourceText, t } from '../data/text'
import { units as unitCatalog } from '../data/units'
import { outcomeText } from '../data/text-army'
import { eventText, modLine, regionName, wt, worldUi as ui_ } from '../data/text-world'
import { allUnits, armyPower, countUnits, legacyTroops, hasSupply, marchEta, marchItinerary, marchPath, marchSupply, militaryPassage, orderForce, validateArmy, type ArmyState, type Force } from '../game/army'
import { heroById } from '../data/heroes'
import { mapUi } from '../data/text-map'
import { forumLevel, hasBuilding, storageCaps } from '../game/city'
import { factionIds, regionIds, sumMods, type Chronicle, type FactionId, type Mods, type RegionId } from '../game/contracts'
import { kinOf, hasTradeRights, normalizeDiplomacy, pactKinds, relationOf, supportBonus, traitsOf, type DiplomacyState } from '../game/diplomacy'
import { uiText as dipUi } from '../data/text-politics'
import {previousOrders} from '../game/actions-review'
import {balance} from '../game/ledger'
import {loyaltyText} from '../data/text-trade'
import {townOf} from '../game/towns'
import { loyaltyChange,maxCities,romanizationOf, revolt as revoltRisk, type SubjectsState } from '../game/subjects'
import { subjectFacts } from './trade'
import type { TradeState } from '../game/trade'
import { endButtons } from '../ui/ending-buttons'
import {result,scenario,run,closingReason} from '../game/timeline'
import { earlyDefeat, endRules, safetyNet, endState, epilogue, eraScore, rankIndex, type EndFacts, type EraStats } from '../game/ending'
import { chronicleNews, type NewsItem } from '../game/news'
import { chooseOption, describeEvent, initEvents, resolveEventsYear, type EventsState } from '../game/events'
import type { State } from '../game/types'
import {
  applyWorldEffects, queueSettlement, distance, heldRegions, initWorld, knownRegions, resolveBattle, resolveWorldYear, strengthEstimate, validateWorld,
  nominalFaction, worldRules, type ForeignArmy, type WorldFacts, type WorldState,
} from '../game/world'
import { decisionArt, eraBanner, eventArt, painted, resolveEventArt } from '../ui/art'
import { effectLines, eventCard, parseChoice } from '../ui/event-panel'
import { btn, num } from '../ui/format'
import { mountMap, type MapData, type MapViewport } from '../ui/map-lazy'
import {
  eraIndex, globalMods, pageById, pendingDecisions, registerPage, registerSystem, sliceOf, withSlice,
  type BattleRequest, type PageResult, type UiContext,
} from './registry'

export const WORLD = 'world'
export const EVENTS = 'events'

/** Modificador activo con duración. `left` baja un año por turno; con 0 deja de contar. */
export type TimedMod = { mods: Mods; left: number; source?: string }
/** Choque de precios en curso. Lo leerá el comercio con `activePrices`. */
export type TimedPrice = { good: string; pct: number; left: number; source?: string }
export type EventsSlice = EventsState & { timed: TimedMod[]; prices: TimedPrice[]; ended: boolean }

/** Años que dura el bonus/malus de felicidad de una decisión (la felicidad del motor se calcula cada año, no se acumula). */
const happinessYears = 3

const isObject = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v)
const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n))

// ── Acceso a los slices ─────────────────────────────────────────────────────
export const worldOf = (state: State) => sliceOf<WorldState>(state, WORLD)
const initEventsSlice = (): EventsSlice => ({ ...initEvents(), timed: [], prices: [], ended: false })
export const eventsOf = (state: State): EventsSlice => ({ ...initEventsSlice(), ...sliceOf<Partial<EventsSlice> | undefined>(state, EVENTS) })

/** Modificadores con duración que siguen activos (los lee `globalMods` a través del hook `mods`). */
export const activeTimedMods = (state: State): Mods => sumMods(...eventsOf(state).timed.filter(m => m.left > 0).map(m => m.mods))
/** Choques de precios activos: para que el comercio los aplique a los bienes y recursos. */
export const activePrices = (state: State) => eventsOf(state).prices.filter(p => p.left > 0).map(({ good, pct }) => ({ good, pct }))
/** Marcas desbloqueadas por esdeveniments (p. ej. 'sabine-alliance'). */
export const pendingCampaign = (state: State) => (worldOf(state)?.campaignNews ?? []).map(line => chronicleNews(WORLD, line))
export function timedPolicyNews(state: State): NewsItem[] {
  const events = eventsOf(state)
  const timed = events.timed.map(effect => ({
    kind: 'event' as const, icon: 'time', tone: 'neutral' as const,
    title: effect.source ?? 'Política temporal',
    detail: `${Object.entries(effect.mods).map(([key, value]) => modLine(key as keyof typeof wt.mod, value)).join(' · ')} · Quedan ${t.turns(effect.left)}.`,
  }))
  const prices = events.prices.map(effect => ({
    kind: 'event' as const, icon: 'coins', tone: 'neutral' as const,
    title: effect.source ?? 'Variación de mercado',
    detail: effectLines({ prices: { [effect.good]: { pct: effect.pct, years: effect.left } } }).map(line => line.text).join(' · '),
  }))
  return [...timed, ...prices]
}

export const eventFlags = (state: State): readonly string[] => eventsOf(state).flags

// ── Lo que otros sistemas aportan al mundo ──────────────────────────────────
const armySlice = (state: State): ArmyState | undefined => {
  const slice = state.systems.army
  return slice !== undefined && validateArmy(slice) ? slice : undefined
}
const diplomacySlice = (state: State) => {
  const s = state.systems.diplomacy as Partial<DiplomacyState> | undefined
  return isObject(s) && isObject(s.relations) ? s as DiplomacyState : undefined
}
/** Fuerza del ejército del jugador: la mayor entre la del sistema de ejército y la de la milicia heredada (evita contarla dos veces). */
export function playerPower(state: State, mods: Mods = {}) {
  const legacy = armyPower(legacyTroops(state.warriors, state.cavalry, state.garrison), mods)
  const slice = armySlice(state)
  return Math.max(legacy, slice ? armyPower(allUnits(slice), mods) : 0)
}
export function worldFacts(state: State, mods: Mods = {}): WorldFacts {
  const slice = armySlice(state)
  const attitude: WorldFacts['attitude'] = {}
  const pacts = new Set<FactionId>()
  const dip = diplomacySlice(state) ? normalizeDiplomacy(diplomacySlice(state)) : undefined
  for (const [id, rel] of Object.entries(dip?.relations ?? {}))
    if (rel && id in factions) {
      // Un pacto vigente (no agresión, paz, alianza, matrimonio, cliente) frena sus ataques: ninguno ataca mientras dure.
      const bound = !rel.war && rel.treaties.some(t => pactKinds.includes(t.kind) || t.kind === 'client')
      if (bound) pacts.add(id as FactionId)
      attitude[id as keyof typeof attitude] = rel.war ? Math.min(rel.attitude, -20) : bound ? Math.max(rel.attitude, worldRules.friendly) : rel.attitude
    }
  const garrisons: Partial<Record<RegionId, number>> = {}
  if (slice) {
    for (const force of slice.armies) {
      const power = armyPower(force.units, mods)
      if (power > 0) garrisons[force.location] = (garrisons[force.location] ?? 0) + power
    }
    const home = armyPower(slice.garrison, mods)
    if (home > 0) garrisons.roma = (garrisons.roma ?? 0) + home
  }
  for (const city of (state.systems.subjects as SubjectsState | undefined)?.cities ?? []) {
    if (city.town?.militia) garrisons[city.region] = (garrisons[city.region] ?? 0) + armyPower({ curiaWarrior: city.town.militia }, mods)
  }
  const militia = armyPower(legacyTroops(state.warriors, state.cavalry, state.garrison), mods)
  garrisons.roma = (garrisons.roma ?? 0) + militia
  // Aliados y clientes refuerzan las guarniciones (DIPLOMACIA.md §4).
  const support = dip ? supportBonus(dip) : 0
  if (support) for (const id of Object.keys(garrisons) as RegionId[]) garrisons[id] = garrisons[id]! * (1 + support)
  const coordination = new Set(factionIds.filter(f => dip && kinOf(dip, f).allies.some(a => dip.relations[a]?.war)))
  const civilWar = (state.systems.senate as SenateState | undefined)?.effects.some(e => e.flag === 'civilWar')
  const league=resistanceLeague(state)
  const memory=empire(state)
  for(const id of league.members) coordination.add(id)
  return { levy:budgets(state),levyCost,pressure:destiny(state).pressure, mobilized:memory.scar||memory.war?0:Math.max(0,memory.streak-5)/15, league:new Set(league.members), fronts:league.fronts.length, exposed:memory.last.filter(id=>!garrisons[id]), difficulty: strategyOf(state).difficulty, civilWar:civilWar||memory.war>0, coordination, armyPower: playerPower(state, mods), attitude, pacts, garrisons, fleets: slice?.fleets.map(f => f.location), scouting: mods.scouting }
}

// ── Efectos de esdeveniments sobre el estado completo ───────────────────────
const scaleUnits = (units: Record<string, number>, k: number, keep = 0) =>
  Object.fromEntries(Object.entries(units).map(([id, n]) => [id, Math.max(n > 0 ? keep : 0, Math.round(n * k))]))
/**
 * Aplica unos efectos ya escalados: almacén (con el tope de los almacenes), influencia, población, tropas, modificadores con
 * duración, precios y los efectos del mapa (`spawn`, `conquer`, `release`, `dismiss`). Las marcas `unlock` las guarda `game/events`.
 * La felicidad se convierte en un modificador plano de `happinessYears` años.
 * TODO(comercio): los choques de precios quedan en el slice `events` (`activePrices`); el comercio debe leerlos.
 */
export function applyEventEffects(state: State, fx: Effects, source?: string): State {
  let next: State = structuredClone(state)
  if (fx.stock) {
    const caps = storageCaps(next)
    for (const r of resources) if (fx.stock[r]) next.stock[r] = clamp(Math.round(next.stock[r] + fx.stock[r]!), 0, caps[r])
  }
  if (fx.influence) next.influence = Math.max(0, Math.round(next.influence + fx.influence))
  if (fx.people) next.people = Math.max(0, Math.round(next.people * (1 + fx.people)))
  if (fx.army) {
    const k = 1 + fx.army
    next.warriors = Math.max(0, Math.round(next.warriors * k))
    next.cavalry = Math.max(0, Math.round(next.cavalry * k))
    next.garrison = Math.max(0, Math.round(next.garrison * k))
    const slice = armySlice(next)
    if (slice) {
      next = withSlice<ArmyState>(next, 'army', {
        ...slice, garrison: scaleUnits(slice.garrison, k),
        armies: slice.armies.map(f => ({ ...f, units: scaleUnits(f.units, k, 1) })),
        fleets: slice.fleets.map(f => ({ ...f, units: scaleUnits(f.units, k, 1) })),
      })
    }
  }
  const events = eventsOf(next)
  const timed = [...events.timed]
  if (fx.happiness) timed.push({ mods: { happiness: fx.happiness }, left: happinessYears, source })
  for (const m of fx.mods ?? []) timed.push({ mods: m.mods, left: m.years, source })
  const prices = [...events.prices]
  for (const [good, shock] of Object.entries(fx.prices ?? {})) if (shock) prices.push({ good, pct: shock.pct, left: shock.years, source })
  next = withSlice(next, EVENTS, { ...events, timed, prices })
  if (fx.spawn?.length || fx.conquer?.length || fx.release?.length || fx.dismiss?.length)
    next = withSlice(next, WORLD, applyWorldEffects(worldOf(next), fx, next.year, strategyOf(next).difficulty))
  return next
}

/** Pérdidas del primer saqueo de Roma (red de seguridad de las primeras eras): población, tropas, grano y denarios. */
export function sackLosses(state: State): State {
  const lose = (n: number) => -Math.round(n * safetyNet.stock)
  return applyEventEffects(state, { people: safetyNet.people, army: safetyNet.army, stock: { wheat: lose(state.stock.wheat), coins: lose(state.stock.coins) } }, 'Saqueo de Roma')
}

/** Añade líneas de crónica a la entrada más reciente del diario (para lo que ocurre entre turnos). */
function addChronicle(state: State, lines: Chronicle[], source = WORLD): State {
  if (!lines.length || !state.journal.length) return state
  const journal = state.journal.slice()
  const last = journal.at(-1)!
  journal[journal.length - 1] = { ...last, chronicle: [...(last.chronicle ?? []), ...lines], news: [...(last.news ?? []), ...lines.map(l => chronicleNews(source, l))] }
  return { ...state, journal }
}

// ── Final ───────────────────────────────────────────────────────────────────
const culturePoints = (state: State) => {
  const research = state.systems.research as { done?: Record<string, number> } | undefined
  return isObject(research?.done) ? Object.keys(research.done).length : 0
}
const eraStats = (state: State): EraStats => {
  const average = state.journal.length ? state.journal.reduce((n, e) => n + e.happinessAfter, 0) / state.journal.length : 50
  return {
    era: eraIndex(state.year), regions: heldRegions(worldOf(state)).length, people: state.people, culture: culturePoints(state),
    glory: state.glory, happiness: Math.round(average),
    objectives: Object.keys((state.systems.campaign as { claimed?: Record<string, number> } | undefined)?.claimed ?? {}).length,
  }
}
export function endFacts(state: State): EndFacts {
  const stats = eraStats(state)
  return {
    year: state.year, held: heldRegions(worldOf(state)), people: state.people, happinessAvg: stats.happiness, culture: stats.culture,
    glory: stats.glory, faith: clamp(20+state.buildings.filter(b=>b.kind==='temple').reduce((n,b)=>n+b.level*5,0),0,100), senate: clamp(state.influence, 0, 100), flags: eventsOf(state).flags, score: eraScore(stats).total,
  }
}
/** ¿Ha terminado la partida? Victoria: ya se ha jugado el último año. Derrota: sin regiones ni población. */
export function gameEnded(state: State) {
  const last = state.journal.at(-1)
  if (!last) return false
  const facts = endFacts(state)
  return !!result(state) || earlyDefeat(facts) || (last.year >= rules.lastYear && endState({ ...facts, year: rules.lastYear }) !== 'playing')
}

// ── Registro de los sistemas ────────────────────────────────────────────────
registerSystem({
  key: WORLD,
  order: 10,
  init: state => initWorld(state.year),
  validate: value => {
    try { return isObject(value) && Array.isArray(value.armies) && validateWorld(value as unknown as WorldState).length === 0 } catch { return false }
  },
  mods: state => {
    const world = state.systems[WORLD] as WorldState | undefined
    const happiness = world ? wearinessHappiness(wearinessOf(world)) : 0
    return happiness ? { happiness } : {}
  },
  year: (start, ctx) => {
    // Lo que el jugador no ha decidido tras vencer pasa a provincia.
    const auto = worldOf(start).settling?.length ? autoSettle(start) : { state: start, lines: [] }
    const state = auto.state
    const out = resolveWorldYear(ctx, worldOf(state), worldFacts(state, ctx.mods))
    const scouted = [...visibility(state)]
    const tired = wearinessOf(out.slice) >= expansionRules.weariness.senateAt
    const rested = withSlice(payLevies(state,out.spawned.map(a=>a.faction)), WORLD, { ...restYear(standDown(worldOf(state),out.slice,start.year)), scouted, campaignNews: [] })
    const after = tired ? { ...rested, influence: Math.max(0, rested.influence - 1) } : rested
    return { state: out.slice.sacked !== undefined && worldOf(state).sacked === undefined ? sackLosses(after) : after, chronicle: [...(worldOf(state).campaignNews ?? []), ...auto.lines, ...out.chronicle], signals: out.signals }
  },
  pending: state => {
    const world = worldOf(state)
    if (gameEnded(state)) return []
    return [
      ...(world.settling ?? []).map(item => ({ page: 'settle', value: item.region, label: regionName(item.region) })),
      ...world.armies
        .filter(a => a.siege > 0 && a.target === a.at && world.regions[a.at].owner === 'rome')
        .map(a => ({ page: 'threat', value: String(a.id), label: `${factions[a.faction].name} · ${regionName(a.at)}` })),
    ]
  },
  onBattle: (state, outcome) => {
    let world = worldOf(state)
    const lines: Chronicle[] = []
    const army = outcome.foreignArmy !== undefined ? world.armies.find(a => a.id === outcome.foreignArmy) : undefined
    if (outcome.kind === 'defend') {
      if (outcome.foreignArmy !== undefined) world = resolveBattle(world, outcome.foreignArmy, outcome.won ? 'won' : 'lost', state.year)
      const sacked = world.sacked !== undefined && worldOf(state).sacked === undefined
      if (army) lines.push(outcome.won
        ? { text: wt.ai.repelled(factions[army.faction].name, regionName(outcome.region)), tone: 'good' }
        : sacked ? { text: wt.ai.sacked(factions[army.faction].name), tone: 'bad' }
        : { text: wt.ai.lost(factions[army.faction].name, regionName(outcome.region)), tone: 'bad' })
    } else {
      world = recordOffensive(world, state.year, outcome.won)
      const w = wearinessOf(world)
      if (w >= expansionRules.weariness.warnAt && wearinessOf(worldOf(state)) < expansionRules.weariness.warnAt) lines.push({ text: wt.ai.weary(wearinessHappiness(w)), tone: 'bad' })
    }
    if (outcome.kind === 'attack' && outcome.won && !outcome.landingFailed) {
      if (outcome.foreignArmy !== undefined) world = resolveBattle(world, outcome.foreignArmy, 'won',state.year)
      // La plaza no pasa a Roma hasta que el jugador elige su destino (página 'settle'); si no decide, será provincia.
      world = queueSettlement(world, { region: outcome.region, year: state.year, via: outcome.settlement ? 'siege' : 'battle',
        ...(typeof outcome.force === 'string' ? { force: outcome.force } : {}) })
    }
    const next = withSlice(state, WORLD, { ...world, campaignNews: [...(world.campaignNews ?? []), ...lines] })
    return world.sacked !== undefined && worldOf(state).sacked === undefined ? sackLosses(next) : next
  },
})

registerSystem({
  key: EVENTS,
  order: 20,
  init: () => initEventsSlice(),
  validate: value => isObject(value) && Array.isArray(value.done) && Array.isArray(value.pending) && Array.isArray(value.flags)
    && Array.isArray(value.log) && typeof value.cooldown === 'number'
    && (value.pending as { id: string }[]).every(p => !!eventById(p.id))
    && (value.followups === undefined || (Array.isArray(value.followups) && value.followups.every(p =>
      isObject(p) && typeof p.id === 'string' && !!eventById(p.id) && Number.isInteger(p.due)))),
  mods: state => activeTimedMods(state),
  year: (state, ctx) => {
    const before = eventsOf(state)
    // Los modificadores ya han contado en la economía de este año: se gasta un año de cada uno.
    const expired: Chronicle[] = before.timed.filter(m => m.left === 1).map(m => ({
      text: `${m.source ?? 'Política temporal'}: termina ${Object.keys(m.mods).map(key => wt.mod[key as keyof typeof wt.mod]).join(', ')}.`, tone: 'neutral',
    }))
    for (const price of before.prices.filter(item => item.left === 1)) {
      const good = wt.good[price.good as keyof typeof wt.good] ?? resourceText[price.good as keyof typeof resourceText]
      expired.push({ text: `${price.source ?? 'Mercado'}: termina la alteración de precio de ${good ?? 'las mercancías'}.`, tone: 'neutral' })
    }
    const timed = before.timed.map(m => ({ ...m, left: m.left - 1 })).filter(m => m.left > 0)
    const prices = before.prices.map(p => ({ ...p, left: p.left - 1 })).filter(p => p.left > 0)
    const out = resolveEventsYear(ctx, before, { held: heldRegions(worldOf(state)), people: state.people, stock: state.stock })
    const slice: EventsSlice = { ...before, ...out.slice, timed, prices }
    return { state: applyEventEffects(withSlice(state, EVENTS, slice), out.effects, out.applied.map(id => eventText[id].title).join(' · ') || undefined), chronicle: [...out.chronicle, ...expired], signals: out.signals }
  },
  pending: state => {
    const events = eventsOf(state)
    const out: { page: string; value?: string; label: string }[] = []
    const over = gameEnded(state)
    if (!events.ended && over) out.push({ page: 'ending', label: wt.end.title })
    if (!over) for (const p of events.pending) out.push({ page: 'event', value: p.id, label: eventText[p.id]?.title ?? p.id })
    return out
  },
})

// ── Batallas desde el mapa ──────────────────────────────────────────────────
export { nominalFaction } from '../game/world'
export const scoutingError = (state: State) => clamp(worldRules.estimateError * (1 - clamp(globalMods(state).scouting ?? 0, 0, 0.8)), 0.05, 1)

/** Petición de ataque a una región: la fuerza enemiga sale del mundo (región + ejércitos acampados allí). */
export function attackRequest(state: State, region: RegionId): BattleRequest | undefined {
  const world = worldOf(state)
  const st = world.regions[region]
  if (!st || st.owner === 'rome' || !isRelevant(region, eraIndex(state.year))) return undefined
  const host = world.armies.find(a => a.at === region && a.target === null)
  const owner = st.owner === 'free' ? nominalFaction(region, state.year) : st.owner
  const held = heldRegions(world)
  return {
    kind: 'attack', region,
    enemy: { faction: host?.name ? host.faction : owner, strength: campaignStrength(state, region), name: host?.name ?? (owner ? factions[owner].name : wt.owner.free) },
    foreignArmy: host?.id,
    naval: held.length > 0 && held.every(h => distance(h, region) === Infinity),
  }
}
export function campaignStrength(state: State, region: RegionId) {
  const world = worldOf(state)
  const { strengthScale, annualGrowth, growthCap } = worldRules.campaign
  const years = Math.max(0, state.year - rules.firstYear - Number(state.year>0))
  const growth = Math.min(growthCap, 1 + years * annualGrowth)
  const st = world.regions[region]
  const faction = st.owner === 'free' ? nominalFaction(region, state.year) : st.owner === 'rome' ? undefined : st.owner
  const resist = resistance(region, state.year, faction, heldRegions(world).length).total
  const support = adjacentSupport(state, region)
  const memory=counterPlan(state,faction)
  const prepared=memory&&(region===memory.region||landLinks[region].includes(memory.region))
  const mobilization=prepared?1+Math.min(.24,memory.wins*.06):1
  return Math.round((st.strength + support) * mobilization * strengthScale * growth * resist * (1+Math.min(.48,Math.max(0,heldRegions(world).length-5)*.022)) +
    world.armies.filter(army => army.at === region && army.target === null).reduce((sum, army) => sum + army.strength, 0))
}
export function adjacentSupport(state: State, id: RegionId) {
  const world = worldOf(state)
  const owner = world.regions[id].owner
  if (owner === 'rome' || owner === 'free' || campaignSieges(state).active.some(q => q.target === id)) return 0
  const factor = [0, 0.12, 0.20, 0.28][strategyOf(state).difficulty]
  const dip = diplomacySlice(state)
  const allies = dip ? kinOf(dip, owner).allies : []
  let strength = 0
  for (const n of landLinks[id]) {
    const neighbor = world.regions[n]
    if (neighbor.owner === owner) strength += neighbor.strength
    else if (neighbor.owner !== 'rome' && neighbor.owner !== 'free' && allies.includes(neighbor.owner)) strength += neighbor.strength / 2
  }
  return Math.min(world.regions[id].strength * 0.55, strength * factor)
}
export function intelligence(state: State, id: RegionId, contacts = fieldContacts(state)) {
  const survey = strategyOf(state).surveys[id]
  const current = contacts.has(id) || survey?.year === state.year
  const age = survey ? Math.max(0, yearsBetween(survey.year, state.year)) : undefined
  const power = current || !survey ? campaignStrength(state, id) : survey.power
  const error = survey?.year === state.year ? 0.05 : current ? scoutingError(state) : Math.min(0.85, 0.4 + (age ?? 10) * 0.04)
  const label = current ? 'Informe actual' : age === undefined ? 'Territorio explorado' : `Último informe · hace ${num(age)} ${age === 1 ? 'año' : 'años'}`
  return { power, error, label }
}
export const defendRequest = (army: ForeignArmy): BattleRequest => ({
  kind: 'defend', region: army.target ?? army.at,
  enemy: { faction: army.faction, strength: army.strength, name: army.name ?? factions[army.faction].name },
  foreignArmy: army.id,
})
const openBattle = (request: BattleRequest, ui: UiContext): PageResult => {
  if (!pageById('battle')) return { toast: { message: ui_.noBattle, kind: 'error' } }
  ui.view.battleRequest = request
  return { open: { page: 'battle' } }
}

// ── Páginas ─────────────────────────────────────────────────────────────────
export function visibility(state: State) {
  const army = armySlice(state)
  const world = worldOf(state)
  const trade = state.systems.trade as TradeState | undefined
  const diplomat = diplomacySlice(state)
  const audiences = factionIds.filter(faction => (diplomat?.relations?.[faction]?.events ?? []).some(event => event.kind === 'embassy'))
    .flatMap(faction => factions[faction].home)
  const contacts = [...audiences, ...(trade?.routes ?? []).map(line => line.to), ...(army?.armies ?? []).map(force => force.location),
    ...(army?.fleets ?? []).map(force => force.location)]
  return knownRegions(world, contacts)
}

/** Tierras de un interlocutor que todavía no figuran en el mapa de Roma. */
export function unknownFactionRegions(state: State, faction: FactionId, known = visibility(state)) {
  const world = worldOf(state)
  if (!world) return []
  return regionIds.filter(id => !known.has(id) && isRelevant(id, eraIndex(state.year)) &&
    (world.regions[id].owner === faction || (world.regions[id].owner === 'free' && nominalFaction(id, state.year) === faction)))
}

const scoutPrice = (state: State) => 18 + eraIndex(state.year) * 5

export function canScout(state: State, id: RegionId, known: ReadonlySet<RegionId>) {
  return isRelevant(id, eraIndex(state.year)) && !known.has(id) && (landLinks[id].some(next => known.has(next)) ||
    hasBuilding(state, 'port') && seaLinks[id].some(next => known.has(next)))
}

export function exploreRegion(state: State, region: RegionId) {
  if (!regionIds.includes(region) || !canScout(state,region,visibility(state)) || state.stock.coins < scoutPrice(state)) return
  const world = worldOf(state)
  return withSlice({ ...state, stock: { ...state.stock, coins: state.stock.coins - scoutPrice(state) } },
    WORLD, { ...world, scouted: [...(world.scouted ?? []), region] })
}

// Final de cada etapa, aplicando los mismos costes que la orden, incluida la vía Apia.
export function marchStops(f:Force,path:RegionId[],forced=false,paved=false) {
  const stops:number[]=[]
  for(let i=0;i<path.length;i++)stops[marchEta(f,path.slice(0,i+1),forced,paved)-1]=i
  return stops
}
const mapForce = (f: Force, world: WorldState, fleet: boolean, year: number, paved: boolean, passage: ReturnType<typeof militaryPassage>) => {
  const itinerary=marchItinerary(f,world,year,fleet,paved,passage)
  return {
    id: f.id, at: f.location, count:countUnits(f.units), stops:marchStops(f,itinerary.path,f.forced,paved), strength: Math.round(armyPower(f.units)), label: f.name, morale: f.morale, orders: f.orders,
    supplied: hasSupply(world, f.location, fleet, passage), target: f.target, ...itinerary,
    general: f.general ? heroById[f.general]?.name : undefined,
  }
}
/** Dónde está cada ficha del mapa (claves «f:», «a:», «s:» de map-view): sirve para animar lo que se ha movido desde la última vez. */
export const mapUnitSnapshot = (state: State): Record<string, RegionId> => {
  const slice = armySlice(state)
  return {
    ...Object.fromEntries(worldOf(state).armies.map(a => [`f:${a.id}`, a.at])),
    ...Object.fromEntries((slice?.armies ?? []).map(a => [`a:${a.id}`, a.location])),
    ...Object.fromEntries((slice?.fleets ?? []).map(f => [`s:${f.id}`, f.location])),
  }
}
/** Emite una orden de marcha. Cada año el ejército recorre las etapas alcanzables. */
export function sendForce(state: State, forceId: string, region: RegionId, forced = false): { state: State; name: string; years: number } | { error: string } {
  const slice = armySlice(state)
  const force = slice ? [...slice.armies, ...slice.fleets].find(f => f.id === forceId) : undefined
  if (!slice || !force) return { error: mapUi.err.noForce }
  if (force.location === region) return { error: mapUi.err.same }
  const world = worldOf(state)
  const fleet = slice.fleets.some(f => f.id === forceId)
  const passage = militaryPassage(state)
  if (world.regions[region].owner !== 'rome' && (fleet || !passage(region))) return { error: mapUi.err.unsafe }
  if (fleet && !regions[region].coast) return { error: mapUi.err.notCoast }
  const path = marchPath(force, region, world, fleet, passage)
  if (!path?.length) return { error: mapUi.err.noRoute }
  const pushed = forced && !fleet
  const plan = orderForce(slice, forceId, 'march', region, pushed)
  if (!plan.ok) return { error: mapUi.err.noRoute }
  return { state: withSlice(state, 'army', plan.slice), name: force.name, years: marchEta(force, path, pushed, !fleet && appianRoadBuilt(state)) }
}
export function mapData(state: State, selected?: RegionId | null): MapData {
  const slice = armySlice(state)
  const passage = militaryPassage(state)
  const era = eraIndex(state.year)
  const world = worldOf(state)
  const diplomacy = normalizeDiplomacy(diplomacySlice(state))
  const subjects = state.systems.subjects as (SubjectsState & { culture: number }) | undefined
  const facts = subjects && subjectFacts(state, subjects)
  const trade = state.systems.trade as TradeState | undefined
  const mods = globalMods(state)
  const known = visibility(state)
  const contacts = fieldContacts(state)
  const reports=[...(world.campaignNews??[]),...state.journal.slice(-2).flatMap(entry=>entry.chronicle??[])]
  const recent=regionIds.filter(id=>known.has(id)&&Object.values(outcomeText).some(([title])=>
    reports.some(line=>line.text.startsWith(`${title} en ${regionName(id)}.`))))
  return {
    guard:state.warriors+state.cavalry+state.garrison+Object.entries(slice?.garrison??{})
      .reduce((n,[id,amount])=>n+(unitCatalog[id]?.category==='naval'?0:amount),0),
    recent, known, scout: id => canScout(state, id, known) ? scoutPrice(state) : undefined,
    sieges: campaignSieges(state).active, appianRoad: appianRoadBuilt(state),
    year: state.year, era, world, selected,
    relations: Object.fromEntries(factionIds.map(faction => {
      const relation = relationOf(diplomacy, faction)
      return [faction, relation.war ? 'war' : relation.treaties.some(t => t.kind === 'client') ? 'client'
        : relation.treaties.some(t => t.kind === 'alliance') ? 'ally' : relation.attitude < -20 ? 'hostile' : 'neutral']
    })),
    pacts: Object.entries(diplomacy.ties).filter(([, tie]) => tie.kind === 'ally').map(([key]) => key.split('|') as [typeof factionIds[number], typeof factionIds[number]]),
    rumors: Object.keys(diplomacy.warnings) as (typeof factionIds[number])[],
    passage: regionIds.filter(passage),
    peopleOf: region => nominalFaction(region, state.year),
    tradePartners: factionIds.filter(faction => hasTradeRights(diplomacy, faction, state.year)),
    undo:previousOrders(state).map(o=>o.id),
    provinces: Object.fromEntries(subjects?.cities.map(city => [city.region, {years:city.years,
      people:townOf(city).population,
      detail:balance(state,city.region)+(facts?'Próximo cierre · '+Object.entries(loyaltyChange(city,facts,subjects.cities.length>maxCities(facts.culture)).parts)
      .filter(([,n])=>n).map(([k,n])=>loyaltyText[k as keyof typeof loyaltyText]+' '+(n>0?'+':'')+n.toFixed(1)).join(' · '):''),
      loyalty: city.loyalty, ...facts?.garrisons[city.region] }]) ?? []),
    romanization: Object.fromEntries(subjects?.cities.map(city => [city.region, romanizationOf(city)]) ?? []),
    unrest: Object.fromEntries(subjects && facts ? subjects.cities.map(city => [city.region, revoltRisk(city, facts)]) : []),
    trade: trade?.routes,
    march: (force, destination) => {
      const army = [...(slice?.armies ?? []), ...(slice?.fleets ?? [])].find(item => item.id === force)
      if (!army) return undefined
      const fleet = !!slice?.fleets.some(item => item.id === force)
      const path = marchPath(army, destination, world, fleet, passage)
      const paved = !fleet && appianRoadBuilt(state)
      return path ? { path, stops:marchStops(army,path,false,paved), years: marchEta(army, path, false, paved), rushed: fleet ? undefined : marchEta(army, path, true, paved),
        cost: marchSupply(army, mods), blocked: path.find(id => world.armies.some(enemy => enemy.at === id && enemy.target !== null)),
        unsupplied: path.find(id => !hasSupply(world, id, fleet, passage)) } : undefined
    },
    armies: slice?.armies.map(f => mapForce(f, world, false, state.year, appianRoadBuilt(state), passage)),
    fleetForces: slice?.fleets.map(f => mapForce(f, world, true, state.year, false, passage)),
    fleets: slice?.fleets.map(f => f.location),
    scouting: scoutingError(state), enemyStrength: id => intelligence(state, id, contacts).power,
    intel: id => intelligence(state, id, contacts),
    contested: strategyOf(state).plans.map(p => p.to),
    seats: factionIds.flatMap(f => {
      const seat = [...factions[f].home, ...regionIds].find(id => world.regions[id].owner === f)
      return seat && known.has(seat) ? [seat] : []
    }),
    attitude: Object.fromEntries(Object.entries(diplomacySlice(state)?.relations ?? {}).map(([id, r]) => [id, r?.attitude ?? 0])),
    traits: faction => {
      const dip = diplomacySlice(state)
      const t = traitsOf(normalizeDiplomacy(dip), faction)
      const kind = (n: number, inverse = false) => (inverse ? 6 - n : n) >= 4 ? 'good' : (inverse ? 6 - n : n) <= 2 ? 'bad' : ''
      return [
        { label: dipUi.diplo.loyalty[t.loyalty - 1], kind: kind(t.loyalty), title: dipUi.diplo.loyaltyHint },
        { label: dipUi.diplo.temper[t.temper - 1], kind: kind(t.temper, true), title: dipUi.diplo.temperHint },
      ]
    },
    canAttack: id => worldOf(state).regions[id].owner !== 'rome' && isRelevant(id, era),
    canMove: id => !!slice && worldOf(state).regions[id].owner === 'rome',
  }
}

registerPage({
  id: 'map',
  title: () => wt.map.title,
  prefixes: ['map-'],
  render: () => '',
  // Las acciones de los botones del mapa las atiende `mount`; aquí solo se vuelve a él desde otras hojas.
  click: (action, value, state, ui) => {
    if (action === 'map-open') return { open: { page: 'map', value } }
    if (action !== 'map-campaign') return
    const request = attackRequest(state, value as RegionId)
    if (!request) return { toast: { message: ui_.badTarget, kind: 'error' } }
    ui.view.battleRequest = request
    return { open: { page: 'battle-force' } }
  },
  mount: (root, state, value, ui, done) => {
    const saved = { height: root.style.height, padding: root.style.padding }
    root.style.height = 'min(68dvh, 36rem)'
    root.style.padding = '0'
    const known = value in regions ? value as RegionId : undefined
    const viewport = ui.view.mapViewport as MapViewport | undefined
    const data = mapData(state, known)
    const previous = ui.view.mapUnits as Record<string, RegionId> | undefined
    ui.view.mapUnits = mapUnitSnapshot(state)
    const controller = mountMap(root, previous ? { ...data, from: previous } : data, (action, target, extra) => {
      const region = target as RegionId
      if (action === 'map-scout') {
        const next = exploreRegion(state,region)
        if (!next) return done({ toast: { message: 'No se puede costear o alcanzar esta expedición.', kind: 'error' } })
        return done({ state: next, toast: { message: `Los exploradores regresan de ${regionName(region)}.`, kind: 'ok' }, open: { page: 'map', value: region } })
      }
      if (action === 'siege-open') return done({ open: { page: 'siege', value: region } })
      if (action === 'map-send' || action === 'map-rush') {
        if (worldOf(state).regions[region]?.owner === 'rome' || (data.passage?.includes(region) && !data.fleetForces?.some(fleet => fleet.id === extra))) {
          const sent = sendForce(state, extra ?? '', region, action === 'map-rush')
          return done('error' in sent ? { toast: { message: sent.error, kind: 'error' } } : { state: sent.state, toast: { message: mapUi.march(sent.name, regions[region].name, sent.years), kind: 'ok' }, open: { page: 'map', value: region } })
        }
        ui.view.preferredCampaignForce = extra
      }
      if (action === 'map-force') {
        if (!pageById('army')) return done({ toast: { message: ui_.noArmyPage, kind: 'error' } })
        const fleet = !!armySlice(state)?.fleets.some(f => f.id === target)
        ui.view.army = { tab: fleet ? 'fleets' : 'armies', selected: target, steps: (ui.view.army as { steps?: Record<string, number> } | undefined)?.steps ?? {} }
        return done({ open: { page: 'army' } })
      }
      if (action === 'map-trade') return done({ open: { page: 'trade', value: `routes/${region}` } })
      if (action === 'map-diplomacy') {
        ui.view.diplomacy = { open: target }
        return done({ open: { page: 'diplomacy', value: target } })
      }
      if (action === 'map-threat') return done({ open: { page: 'threat', value: target } })
      if (action === 'map-attack' || action === 'map-send') {
        const request = attackRequest(state, region)
        if (request) ui.view.battleRequest = request
        done(request ? { open: { page: 'battle-force' } } : { toast: { message: ui_.badTarget, kind: 'error' } })
      } else if (action === 'map-move') {
        if (!pageById('army')) return done({ toast: { message: ui_.noArmyPage, kind: 'error' } })
        ui.view.moveTarget = region
        done({ open: { page: 'army', value: region } })
      } else done({ open: { page: 'region', value: region } })
    }, viewport)
    if (known && !viewport) controller.focus(known, 4)
    if (known && viewport) controller.select(known)
    return () => { ui.view.mapViewport = controller.viewport?.(); controller.destroy(); root.style.height = saved.height; root.style.padding = saved.padding }
  },
})

function garrisonRows(state: State, id: RegionId) {
  const g = garrisonOf(state, id)
  return `${g.required ? `<div class="map-row"><dt>Guarnición</dt><dd>${num(g.present)} de ${num(g.required)}</dd></div>` : ''}${g.missing > 0 ? `<p class="notice">Guarnición corta: faltan ${num(g.missing)} soldados.</p>` : ''}`
}
const row = (label: string, value: string) => `<div class="map-row"><dt>${label}</dt><dd>${value}</dd></div>`
registerPage({
  id: 'region',
  prefixes: ['region-'],
  click: (action, value, state) => {
    if (action === 'region-spy') {
      const id = regionIds.find(r => r === value)
      const cost = scoutPrice(state)
      if (!id || !visibility(state).has(id) || worldOf(state).regions[id].owner === 'rome' || state.stock.coins < cost ||
        strategyOf(state).surveys[id]?.year === state.year) return { toast: { message: 'Informe no disponible o faltan denarios.', kind: 'error' } }
      const s = structuredClone(strategyOf(state))
      s.surveys[id] = { year: state.year, power: campaignStrength(state, id) }
      return { state: withSlice({ ...state, stock: { ...state.stock, coins: state.stock.coins - cost } }, 'strategy', s) }
    }
    if (action === 'region-trade') return { open: { page: 'trade', value: `routes/${value}` } }
    if (action === 'region-diplomacy') return { open: { page: 'diplomacy', value } }
  },
  title: () => ui_.region.title,
  render: (state, value) => {
    const id = (value in regions ? value : 'roma') as RegionId
    const r = regions[id]
    const st = worldOf(state).regions[id]
    const own = st.owner === 'rome'
    const intel = intelligence(state, id)
    const [lo, hi] = strengthEstimate(intel.power, intel.error)
    const plan = strategyOf(state).plans.find(p => p.to === id)
    const nominal = st.owner === 'free' ? nominalFaction(id, state.year) : undefined
    const owner = st.owner === 'rome' ? wt.owner.rome : st.owner === 'free' ? (nominal ? factions[nominal].name : wt.owner.free) : factions[st.owner].name
    const faction = st.owner === 'rome' ? undefined : st.owner === 'free' ? (nominal ? factions[nominal] : undefined) : factions[st.owner]
    const diplomacy = normalizeDiplomacy(diplomacySlice(state))
    const relation = faction && diplomacy.relations[faction.id]
    const routes = (state.systems.trade as TradeState | undefined)?.routes.filter(entry => entry.to === id) ?? []
    const embargo = faction && strategyOf(state).embargo[faction.id]
    const prohibited = !!embargo && embargo > state.year
    const commercial = !!(faction && hasTradeRights(diplomacy, faction.id, state.year))
    const known = visibility(state)
    const border = [...landLinks[id], ...seaLinks[id]].filter(neighbor => known.has(neighbor))
    const passive = Object.entries(r.passive).map(([k, v]) => modLine(k as keyof typeof wt.mod, v!))
    return `<article class="map-detail"><p class="map-kicker">${wt.terrain[r.terrain]}</p><h3>${r.name}</h3>
      <dl class="map-rows">
        ${row(wt.map.owner, owner)}
        ${!own ? row('Inteligencia', intel.label) : ''}
        ${plan ? row('En disputa', factions[plan.leader].name + ' · ' + t.monthless(plan.due)) : ''}
        ${faction && kinOf(diplomacy, faction.id).allies.length ? row('Aliados', kinOf(diplomacy, faction.id).allies.map(f => factions[f].name).join(', ')) : ''}
        ${!own && intel.error <= 0.3 && adjacentSupport(state, id) ? row('Refuerzos', 'Incluidos en la estimación. El cerco corta su llegada.') : ''}
        ${relation ? row('Relación con Roma', relation.war ? 'Guerra' : relation.treaties.some(p => p.kind === 'client') ? 'Cliente'
          : relation.treaties.some(p => p.kind === 'alliance') ? 'Alianza' : relation.treaties.some(p => pactKinds.includes(p.kind)) ? 'Pacto vigente' : 'Sin pacto') : ''}
        ${own ? row(wt.map.status, wt.status[st.status]) : row(wt.map.strength, `${wt.map.estimate(lo, hi)} puntos de fuerza`)}
        ${faction ? row(wt.map.tendency, `${wt.tendency[faction.tendency]} · ${wt.map.stance}: ${wt.stance[likelyStance(faction.id)]}`) : ''}
        ${row(wt.map.terrain, `${wt.terrain[r.terrain]}. ${wt.terrainNote[r.terrain]}`)}
        ${row(wt.map.good, wt.good[r.good])}
        ${row(wt.map.resource, r.yield ? `${wt.resource[r.resource]} · ${num(r.yield)} ${wt.map.perYear}` : '—')}
        ${prohibited || commercial || relation?.war || routes.length ? row('Comercio', [
          relation?.war ? 'Suspendido por la guerra' : prohibited ? 'Embargo hasta ' + t.monthless(embargo!) : commercial ? 'Derechos comerciales vigentes' : 'Sin acuerdo comercial',
          routes.length ? `${num(routes.length)} ${routes.length === 1 ? 'ruta' : 'rutas'}` : '',
        ].filter(Boolean).join(' · ')) : ''}
        ${border.length ? row('Regiones vecinas conocidas', border.map(regionName).join(' · ')) : ''}
        ${row(wt.map.passive, passive.length ? passive.join(' · ') : wt.noPassive)}
      </dl>
      ${own && id !== 'roma' ? garrisonRows(state, id) : ''}
      ${!own && r.terrain === 'city' ? '<p class="notice">Plaza amurallada. Puedes asaltarla, pero las máquinas de asedio mejoran tus opciones.</p>' : ''}
      <div class="map-actions">
        ${unlocks(state)['Espionaje en el mapa'] && !own && known.has(id) && strategyOf(state).surveys[id]?.year !== state.year ? btn(`Enviar espía · ${num(scoutPrice(state))} denarios`, 'region-spy', id, 'quiet', 'spy') : ''}
        ${own && (state.systems.subjects as {cities?:{region:string}[]} | undefined)?.cities?.some(c=>c.region===id) ? btn('Gobierno local', 'civic-open', id, 'quiet', 'town') : ''}
        ${!own ? btn(wt.map.attack, 'map-campaign', id, 'primary') : ''}${own && id !== 'roma' ? btn('Guarnición', 'settle-garrison', id, 'quiet', 'shield') : ''}
        ${relation && faction ? btn('Negociar', 'region-diplomacy', faction.id, 'quiet', 'diplomacy') : ''}
        ${id !== 'roma' ? btn('Ver rutas', 'region-trade', id, 'quiet', 'trade') : ''}${btn(ui_.region.back, 'map-open', id, 'quiet')}</div></article>`
  },
})

function threatArmy(state: State, value: string) {
  const armies = worldOf(state).armies
  return value ? armies.find(a => String(a.id) === value) : armies.find(a => a.siege > 0 && a.target === a.at)
}
registerPage({
  id: 'threat',
  title: (state, value) => {
    const army = threatArmy(state, value)
    return army ? 'Defensa de ' + regionName(army.target ?? army.at) : ui_.threat.title
  },
  prefixes: ['threat-'],
  render: (state, value, ui) => {
    const army = threatArmy(state, value)
    if (!army) return `<p>${ui_.badRequest}</p>`
    const target = regionName(army.target ?? army.at)
    const siege = army.siege > 0 && army.at === army.target
    const [lo, hi] = strengthEstimate(army.strength, scoutingError(state))
    return `<article class="threat" data-army="${army.id}">
      <p class="event-kicker">${siege ? ui_.threat.kicker : 'Objetivo'} · ${target}</p>
      <h3>${factions[army.faction].name}</h3>
      <p>${ui_.threat.text(army.name ?? factions[army.faction].name, target, lo, hi, countUnits(enemyUnitsFor(army.strength, army.faction, ui.era, false)), siege)}</p>
      <p class="threat-note">${ui_.threat.auto}</p>
      <div class="map-actions">${btn(ui_.threat.defend, 'threat-defend', String(army.id), 'primary')}${btn(ui_.threat.ignore, 'threat-ignore', String(army.id), 'quiet')}</div>
    </article>`
  },
  click: (action, value, state, ui) => {
    if (action === 'threat-ignore') return { close: true }
    if (action !== 'threat-defend') return undefined
    const army = worldOf(state).armies.find(a => String(a.id) === value)
    if (!army) return { toast: { message: ui_.badRequest, kind: 'error' }, close: true }
    return openBattle(defendRequest(army), ui)
  },
})

const artOf: Record<string, string> = {
  'hannibal-alps': 'alps', 'gaul-sack': 'gallicSack', zama: 'zama', cannae: 'zama', rubicon: 'rubicon', actium: 'actium', alaric: 'sack410',
  'romulus-augustulus': 'fall476', 'plebs-secession': 'secession', 'antonine-plague': 'plague', 'fire-rome': 'fire', 'harvest-good': 'harvest',
  prodigy: 'omen', strike: 'secession',
}
const eventArtFor = (id: string, tag: string, year: number) => {
  const illustration = decisionArt(id, eventText[id].title) ?? painted(`events/${id}`, eventText[id].title)
  if (illustration) return illustration
  const kind = artOf[id] ?? [id, tag].find(k => resolveEventArt(k))
  return kind ? eventArt(kind) : eraBanner(eraIndex(year))
}

registerPage({
  id: 'event',
  title: (_state, value) => eventText[value]?.title ?? ui_.eventTitle,
  prefixes: ['event-'],
  render: (state, value) => {
    const events = eventsOf(state)
    const pending = events.pending.find(p => p.id === value) ?? events.pending[0]
    if (!pending) return `<p>${ui_.noEvent}</p>`
    const def = eventById(pending.id)!
    return `<div class="event-art" aria-hidden="true">${eventArtFor(def.id, def.tag, pending.year)}</div>${eventCard(describeEvent(pending, state.stock))}`
  },
  click: (action, value, state) => {
    const events = eventsOf(state)
    let next: State
    let message: string
    if (action === 'event-choose') {
      const { event, option } = parseChoice(value)
      const pending = events.pending.find(p => p.id === event)
      if (!pending) return { toast: { message: ui_.noEvent }, close: true }
      const chosen = describeEvent(pending, state.stock).options.find(o => o.id === option)
      if (!chosen) return undefined
      if (!chosen.affordable) return { toast: { message: ui_.cantAfford, kind: 'error' } }
      const out = chooseOption(events, event, option, state.stock, state.year)
      const trace = effectLines(out.effects).map(line => line.text).join(' · ')
      const chronicle = out.chronicle.map(line => ({ ...line, text: trace ? `${line.text} ${trace}` : line.text }))
      next = addChronicle(applyEventEffects(withSlice(state, EVENTS, { ...events, ...out.slice }), out.effects, eventText[event].title), chronicle, EVENTS)
      message = ui_.chosen(eventText[event].title, chosen.label)
    } else if (action === 'event-ack') {
      const pending = events.pending.find(p => p.id === value)
      if (!pending) return { close: true }
      const done = eventById(value)?.kind === 'historic' ? [...events.done, value] : events.done
      next = withSlice(state, EVENTS, { ...events, pending: events.pending.filter(p => p !== pending), done })
      message = eventText[value]?.title ?? ui_.eventTitle
    } else return undefined
    const more = pendingDecisions(next)[0]
    return { state: next, toast: { message, kind: 'ok' }, ...(more ? { open: { page: more.page, value: more.value } } : { close: true }) }
  },
})

registerPage({
  id: 'ending',
  title: () => wt.end.title,
  prefixes: ['ending-'],
  render: state => {
    const conclusion=result(state),d=scenario(state)
    if(conclusion&&(d||run(state).failed)){
      const failed=conclusion==='Derrota'
      return `<article class="ending"><h3>${conclusion} · ${d?.title??'Roma'}</h3>
        <p>${t.monthless(state.year)} · ${endFacts(state).score.toLocaleString('de-DE')} puntos</p>
        <p>${closingReason(state)}</p>
        <p>Hitos cumplidos · ${run(state).success} · Legado de las crisis · ${run(state).legacy}</p>
        ${achievement(state)}${btn('Legado de Roma','imp-history','','primary','laurel')}<div class="map-actions">${endButtons(failed)}${btn(ui_.ending.close,'ending-close','','quiet')}</div></article>`
    }
    const e = epilogue(endFacts(state))
    const stats = eraStats(state)
    const score = eraScore(stats)
    const rows = (Object.keys(endRules.points) as (keyof typeof endRules.points)[])
      .map(k => row(wt.end.breakdown[k], score[k].toLocaleString('es-ES'))).join('')
    return `<article class="ending ending-${e.state}">
      <div class="event-art" aria-hidden="true">${eraBanner(stats.era)}</div>
      <p class="event-kicker">${ui_.ending.kicker} · ${conclusion??(e.state === 'victory' ? wt.end.victory : wt.end.defeat)} · ${t.monthless(state.year)}</p>
      <h3>${e.title}</h3><p>${legacyTarget(state).label}</p>
      ${e.paragraphs.map(p => `<p>${p}</p>`).join('')}
      <p class="ending-rank"><strong>${ui_.ending.rank}:</strong> ${wt.end.ranks[rankIndex(e.score)]}</p>
      <dl class="map-rows">${rows}</dl>
      ${e.state === 'victory' ? `<p class="threat-note">${ui_.ending.noMore}</p>` : ''}
      <p>Legados de Roma · ${strategyOf(state).milestones.length} / 4</p>
      ${achievement(state)}${btn('Legado de Roma','imp-history','','primary','laurel')}<div class="map-actions">${endButtons(e.state === 'defeat')}${btn(ui_.ending.close, 'ending-close', '', 'quiet')}</div>
    </article>`
  },
  click: (action, _value, state) => {
    if (action !== 'ending-close') return undefined
    const next = withSlice(state, EVENTS, { ...eventsOf(state), ended: true })
    const more = pendingDecisions(next)[0]
    return { state: next, ...(more ? { open: { page: more.page, value: more.value } } : { close: true }) }
  },
})

const festivalTitle = 'Fiesta pública'
export const festivalPrice = (state: State) =>
  Math.max(rules.festival.baseCost + rules.festival.perForum * (forumLevel(state) - 1),
    Math.ceil(state.stock.coins * rules.festival.reserveShare))

registerPage({
  id: 'festival',
  title: () => festivalTitle,
  prefixes: ['festival-'],
  render: state => {
    const active = eventsOf(state).timed.find(effect => effect.source === festivalTitle)
    const price = festivalPrice(state)
    return `<section class="card"><p>Organiza una fiesta para sumar ${rules.festival.happiness} puntos de felicidad y un ${rules.festival.culture * 100} % de cultura durante ${t.turns(rules.festival.years)}.</p>
      ${active ? `<p>Hay una fiesta activa. Quedan ${t.turns(active.left)}.</p>`
        : `<button class="primary" data-action="festival-celebrate" ${state.stock.coins < price || state.revolt ? 'disabled' : ''}>
            Organizar fiesta · ${price} ${resourceText.coins.toLowerCase()}
          </button>`}</section>`
  },
  click: (action, _value, state) => {
    if (action === 'festival-open') return { open: { page: 'festival' } }
    if (action !== 'festival-celebrate') return
    const price = festivalPrice(state)
    if (state.revolt || state.stock.coins < price || eventsOf(state).timed.some(effect => effect.source === festivalTitle))
      return { toast: { message: 'Ahora no puedes organizar una fiesta.', kind: 'error' } }
    const next = applyEventEffects(state, {
      stock: { coins: -price },
      mods: [{ mods: { happiness: rules.festival.happiness, culture: rules.festival.culture }, years: rules.festival.years }],
    }, festivalTitle)
    return { state: addChronicle(next, [{ text: `${festivalTitle}: se gastan ${price} denarios.`, tone: 'good' }], EVENTS),
      toast: { message: 'Fiesta organizada', kind: 'ok' } }
  },
})
