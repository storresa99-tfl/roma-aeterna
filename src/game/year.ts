import {program} from './aerarium'
import {familySuccession} from './destiny'
import {citiesOf,archiveYear} from './imperium'
import { record,provinces,type Ledger } from './ledger'
import { deadline,run,scenario } from './timeline'
import { num } from '../data/numbers'
import { buildings, levelUnits, type BuildingKind } from '../data/buildings'
import { districts } from '../data/districts'
import { eras, productivityBands, resources, rules, taxBands, zeroStock } from '../data/rules'
import { builderCount, activeWorkCount, buildingMaintenance, startWaitingWorks, forumLevel, GameError, storageCaps, workError } from './city'
import { eraText } from '../data/text'
import { sortNews, yearNews } from './news'
import type { Building, Signal, State, Stop, YearReport } from './types'
import { globalMods, resolveSystems, systemSoldiers } from '../systems/registry'
import { sellOverflow, sellRoom, type TradeState } from './trade'
import type { Chronicle } from './contracts'
import { baseGoods } from '../data/goods'

export const eraOf = (year: number) => eras.findLastIndex(start => year >= start)
const clampHappiness = (n: number) => Math.max(0, Math.min(100, n))
export const housing = (state: State) => state.buildings.reduce((sum, b) => sum + (buildings[b.kind].housing ?? 0) * levelUnits(b.kind, b.level), 0) + Math.max(0,citiesOf(state).length-1)*180 + (program(state).focus===0?450*program(state).level:0)
export const happinessFactor = (score: number) => rules.happinessGrowthMin + score / 100

export function morale(state: State, people = state.people, deficit = state.foodDeficit) {
  const cap = housing(state)
  const crowd = people > 0 && people >= cap * rules.overcrowdingAt ? -rules.overcrowdingPenalty : 0
  const hunger = deficit ? -rules.faminePenalty : 0
  const tax = taxBands[state.tax].happiness
  const unrest = Math.min(rules.sizeUnrest.max, Math.floor(people / rules.sizeUnrest.per))
  const extra = Math.round(globalMods(state).happiness ?? 0) - unrest
  const base = rules.baseHappiness + crowd + hunger + extra
  const plebs = clampHappiness(base + tax + state.relief.value)
  const patricians = clampHappiness(base + tax * rules.patricianTaxSensitivity)
  const score = Math.round(plebs * (1 - rules.patricianShare) + patricians * rules.patricianShare)
  const productivity = productivityBands.find(b => score >= b.from)!.multiplier
  return { score, plebs, patricians, crowd, hunger, tax, extra, productivity }
}
/** Denarios anuales por soldado: sube con la época (equipo, sueldos, intendencia). */
export const soldierUpkeep = (year: number) => rules.upkeepPerSoldier * (1 + rules.soldierUpkeepEra * eraOf(year))
export function economy(state: State) {
  const mods = globalMods(state)
  const soldiers = state.warriors + state.cavalry + state.garrison + systemSoldiers(state)
  const workers = Math.max(0, state.people - soldiers)
  let jobs = 0
  const era = eraOf(state.year)
  const administration = Math.round(state.people * rules.administrationPerPerson * (1 + Math.min(state.people,28000) / rules.administrationScale + Math.max(0,state.people-28000)/30000) *
    (rules.lateAdministration[era] ?? 1))
  let upkeep = soldiers * soldierUpkeep(state.year) + administration
  const base = zeroStock()
  for (const b of state.buildings) {
    const data = buildings[b.kind]
    jobs += (data.output?.workers ?? 0) * levelUnits(b.kind, b.level)
    upkeep += buildingMaintenance(b.kind, b.level)
    if (data.output) base[data.output.resource] += data.output.amount * levelUnits(b.kind, b.level)
  }
  base.wheat *= rules.lateFarmEfficiency[era] ?? 1
  base.iron += mods.ironIncome ?? 0
  const cover = jobs > 0 ? Math.min(1, workers / jobs) : 1
  const mood = morale(state)
  const gross = zeroStock()
  for (const r of resources) gross[r] = Math.round(base[r] * cover * mood.productivity * Math.max(0, 1 + (mods[`production.${r}`] ?? 0)))
  const grain = Math.ceil(state.people * rules.grainPerPerson + soldiers * rules.grainPerSoldier)
  const caps = storageCaps(state)
  const wheatPotential = gross.wheat
  const trade = state.systems.trade as TradeState | undefined
  const wheatForMarket = trade?.autoSell && state.buildings.some(b => b.kind === 'market' && b.level >= 1)
    ? Math.min(sellRoom(trade, 'wheat'), Math.max(0, state.stock.wheat + wheatPotential - grain - caps.wheat)) : 0
  if ((era >= 1 || state.people >= 500) && wheatPotential > grain) {
    // Se recoge lo que se consume, se puede almacenar o ya tiene salida en el mercado.
    const margin = Math.max(0, wheatPotential - Math.ceil(grain * 1.25))
    const buffer = Math.min(Math.floor(caps.wheat * 0.24), margin * 3)
    // Con excedente se usa como máximo un tercio de la ración anual del granero.
    const planned = grain + Math.max(-Math.floor(grain / 3), caps.wheat - buffer - state.stock.wheat)
    gross.wheat = Math.min(wheatPotential, planned + wheatForMarket)
  }
  const taxBase = rules.baseTaxPerPerson + (forumLevel(state) - 1) * rules.taxPerForumLevel
  const taxRate = taxBands[state.tax].rate
  const taxes = Math.round(state.people * taxBase * taxRate * Math.max(0, 1 + (mods.taxes ?? 0)))
  // La corrupción crece con el tamaño de la ciudad (más funcionarios, más fugas) y se agrava con los impuestos al máximo.
  const corruptionRate = (state.tax === taxBands.length - 1 ? rules.corruption : 0) + Math.min(rules.corruptionMax, state.people * rules.corruptionPerPerson)
  const corruption = Math.round(taxes * corruptionRate * Math.max(0,1-(mods.corruptionCut??0)))
  return { housing: housing(state), base, gross, grain, workers, soldiers, jobs, cover, mood, taxBase, taxRate,
    taxes, corruption, netTaxes: taxes - corruption, administration, upkeep: Math.round(upkeep * Math.max(0, 1 + (mods.upkeep ?? 0))), mods, caps, wheatPotential, wheatForMarket }
}

function populationFor(state: State, report: ReturnType<typeof economy>, producedWheat: number, canGrow: boolean) {
  const available = state.stock.wheat + producedWheat
  const deficit = available < report.grain
  const factor = deficit ? (available - report.grain) / report.grain : canGrow ? 1 : 0
  const small = factor > 0 ? 1 + rules.earlyGrowthBoost * Math.max(0, 1 - state.people / rules.earlyGrowthUntil) : 1
  const raw = Math.round(state.people * rules.growth * small * (factor > 0 ? 1 + (report.mods.growth ?? 0) : 1) * factor * happinessFactor(report.mood.score))
  const growth = raw > 0 ? Math.min(raw, Math.max(0, report.housing - state.people)) : raw
  return { deficit, factor, people: Math.max(0, state.people + growth) }
}
export const populationForecast = (state: State, report = economy(state)) =>
  populationFor(state, report, report.gross.wheat, report.wheatPotential > report.grain)

export function nextRandom(seed: number) {
  const next = (Math.imul(seed, 1664525) + 1013904223) >>> 0
  return { seed: next, roll: next / 0x100000000 }
}

export function advanceYear(previous: State, signals: readonly Signal[] = []): State {
  if(!previous.buildings.some(b=>b.kind==='forum'&&b.level>0))throw new GameError('invalidSave')
  if(resources.some(k=>!Number.isFinite(previous.stock[k])))throw new GameError('invalidSave')
  if (previous.revolt) throw new GameError('decision')
  const short=scenario(previous)
  if (run(previous).failed || previous.journal.at(-1)?.year === (short?deadline(short):rules.lastYear)) throw new GameError('end')
  const state = structuredClone(previous)
  delete state.systems.marchUndo
  const book:Ledger={}
  const stops: Stop[] = []
  const finished: { id: number; kind: Building['kind']; level: number }[] = []
  startWaitingWorks(state)
  state.works = state.works.filter(w => {
    if (w.waiting) return true
    w.years--
    if (w.years > 0) return true
    const building = state.buildings.find(b => b.id === w.building)!
    building.level = w.target
    stops.push({ kind: 'construction', building: building.kind, level: building.level })
    finished.push({ id: building.id, kind: building.kind, level: building.level })
    return false
  })
  startWaitingWorks(state)
  const report = economy(state)
  const initialMood = morale(previous).score
  let population = populationForecast(state, report)
  state.relief.years = Math.max(0, state.relief.years - 1)
  if (!state.relief.years) state.relief.value = 0
  const random = nextRandom(state.seed)
  state.seed = random.seed
  if (morale(state, population.people, population.deficit).plebs < rules.revoltThreshold && random.roll < rules.revoltChance) {
    state.revolt = true
    stops.push({ kind: 'revolt' })
    report.gross = zeroStock()
    report.wheatPotential = 0
    population = populationFor(state, report, 0, false)
  }
  const entry: YearReport = {
    year: state.year, gross: report.gross, delta: zeroStock(), wasted: zeroStock(), unmet: zeroStock(),
    population: population.people - state.people, happiness: 0,
    populationAfter: population.people, happinessAfter: 0, taxes: report.netTaxes,
    upkeep: report.upkeep, grain: report.grain, unlocked: [], stops,
  }
  // Venta automática (opción del Mercado): lo que no cabe en el almacén se vende en vez de perderse.
  const market = state.buildings.reduce((n, b) => b.kind === 'market' ? Math.max(n, b.level) : n, 0)
  const trade = state.systems.trade as (TradeState & Record<string, unknown>) | undefined
  const chronicle: Chronicle[] = []
  let sales = 0
  const autoSold: Partial<Record<(typeof baseGoods)[number], number>> = {}
  if (trade?.autoSell && market >= 1) {
    const over: Partial<Record<(typeof baseGoods)[number], number>> = {}
    for (const r of baseGoods) {
      const surplus = r === 'wheat'
        ? state.stock.wheat + report.wheatPotential - report.grain - report.caps.wheat
        : state.stock[r] + report.gross[r] - report.caps[r]
      if (surplus >= 1) over[r] = surplus
    }
    const sale = sellOverflow(trade, over, report.mods, market)
    if (sale.coins > 0) {
      state.systems.trade = { ...trade, ...sale.slice }
      sales = sale.coins
      Object.assign(autoSold, sale.sold)
      chronicle.push({ text: `Venta automática del excedente: +${num(sale.coins)} denarios.`, tone: 'good' })
    }
  }
  for (const r of resources) {
    const old = state.stock[r]
    const sold = r === 'coins' ? 0 : autoSold[r] ?? 0
    const balance = old + report.gross[r] - sold + (r === 'coins' ? report.netTaxes - report.upkeep + sales : r === 'wheat' ? -report.grain : 0)
    const cap = report.caps[r]
    state.stock[r] = Math.max(0, Math.min(cap, balance))
    entry.delta[r] = state.stock[r] - old
    entry.wasted[r] = Math.max(0, balance - cap)
    entry.unmet[r] = Math.max(0, -balance)
    record(book,r,'production',report.gross[r])
    if(r==='coins'){record(book,r,'tax',report.netTaxes);record(book,r,'costs',-report.upkeep);record(book,r,'sales',sales)}
    if(r==='wheat')record(book,r,'food',-report.grain)
    record(book,r,'sales',-sold);record(book,r,'missing',entry.unmet[r]);record(book,r,'overflow',-entry.wasted[r])
    if (old > 0 && state.stock[r] === 0) stops.push({ kind: 'zero', resource: r })
    // Aviso de «almacén lleno» solo si se pierde algo apreciable y no se avisó en los últimos 4 años (antes salía todos los años).
    const warned = previous.journal.slice(-4).some(e => e.stops.some(s => s.kind === 'full' && s.resource === r))
    if (old < cap && state.stock[r] === cap && entry.wasted[r] >= Math.max(10, cap * 0.02) && !warned) stops.push({ kind: 'full', resource: r })
  }
  state.people = population.people
  state.foodDeficit = population.deficit
  for (const district of districts) {
    if (state.people >= district.population && !state.districts.includes(district.id)) {
      state.districts.push(district.id)
      entry.unlocked.push(district.id)
    }
  }
  const beforeSystems = { ...state.stock }
  record(book,'population','growth',state.people-previous.people)
  if(state.systems.timeline&&entry.unmet.coins){
    const r=run(state)
    r.arrears=Math.min(100000000,(r.arrears??0)+entry.unmet.coins)
    if(!previous.journal.at(-1)?.unmet.coins)chronicle.push({text:'Mantenimiento pendiente · '+r.arrears+' denarios. Se pagará con la próxima recaudación.',tone:'bad'})
  }
  const systemsYear = resolveSystems(state, entry.year,book)
  Object.assign(state, systemsYear.state)
  archiveYear(previous,state,finished)
  familySuccession(previous,state)
  for (const resource of resources) entry.delta[resource] += state.stock[resource] - beforeSystems[resource]
  entry.populationAfter = state.people
  entry.population = state.people - previous.people
  entry.happinessAfter = morale(state).score
  entry.happiness = entry.happinessAfter - initialMood
  record(book,'happiness','mood',entry.happiness)
  provinces(book,previous,state)
  state.systems.balance=book
  if (systemsYear.chronicle.length || chronicle.length) entry.chronicle = [...chronicle, ...systemsYear.chronicle]
  for (const kind of new Set([...signals, ...systemsYear.signals])) stops.push({ kind })
  if (run(state).failed || state.year === (short?deadline(short):rules.lastYear)) stops.push({ kind: 'end' })
  else {
    state.year = state.year === -1 ? 1 : state.year + 1
    if (eraOf(state.year) !== eraOf(entry.year)) stops.push({ kind: 'era' })
  }
  const soon = state.works.filter(w => !w.waiting && w.years === 1).flatMap(w => {
    const b = state.buildings.find(x => x.id === w.building)
    return b ? [{ id: b.id, kind: b.kind, level: w.target }] : []
  })
  entry.news = sortNews([...yearNews({
    finished, soon, stops, unlocked: entry.unlocked, population: entry.population, populationAfter: entry.populationAfter,
    granaryId: state.buildings.find(b => b.kind === 'granary')?.id,
    forumId: state.buildings.find(b => b.kind === 'forum')?.id,
    housing: report.housing, foodDeficit: population.deficit, unmetWheat: entry.unmet.wheat, wasted: entry.wasted,
    happinessAfter: entry.happinessAfter, plebs: morale(state).plebs, era: eraText[eraOf(state.year)],
  }), ...systemsYear.news])
  state.journal.push(entry)
  return state
}

/** Motivos que el jugador puede pedir además de los de siempre (decisión, ejército enemigo, revuelta, trigo o denarios a cero, final). */
export const fastReasons = ['work', 'research', 'full', 'zero'] as const
export type FastReason = typeof fastReasons[number]
/** Por omisión el avance rápido pide «poder actuar»: es el motivo que corta menos y evita dejar a los constructores parados. */
export const defaultFastReasons: readonly FastReason[] = ['work']

/** ¿Hay un constructor libre y algo que se pueda pagar y empezar ahora (obra nueva o mejora)? */
export function workAvailable(state: State): boolean {
  if (state.revolt || activeWorkCount(state) >= builderCount(state)) return false
  const kinds = Object.keys(buildings) as BuildingKind[]
  return kinds.some(kind => kind !== 'forum' && !workError(state, kind, 1)) ||
    state.buildings.some(b => b.level >= 1 && !workError(state, b.kind, b.level + 1, b))
}

export type FastAsk = {
  /** Motivos extra elegidos por el jugador (por omisión ninguno: se conserva el comportamiento anterior). */
  reasons?: readonly FastReason[]
  /** Estado antes y después del año: «poder actuar» solo corta cuando antes no se podía y ahora sí. */
  before?: State
  after?: State
}
export function fastStop(report: YearReport, count: number, limit: number, ask: FastAsk = {}): Stop[] {
  const choices: Stop[] = report.stops.filter(s =>
    s.kind === 'choice' || s.kind === 'revolt' || s.kind === 'hostileArmy' ||
    s.kind === 'subjectRevolt' || s.kind === 'end' ||
    (s.kind === 'zero' && (s.resource === 'wheat' || s.resource === 'coins')))
  const reasons = ask.reasons ?? []
  if (reasons.includes('research')) choices.push(...report.stops.filter(s => s.kind === 'research'))
  if (reasons.includes('full')) choices.push(...report.stops.filter(s => s.kind === 'full'))
  if (reasons.includes('zero')) choices.push(...report.stops.filter(s => s.kind === 'zero' && !choices.includes(s)))
  if (reasons.includes('work') && ask.before && ask.after && !workAvailable(ask.before) && workAvailable(ask.after)) choices.push({ kind: 'work' })
  return choices.length ? choices : count >= limit ? [{ kind: 'limit' }] : []
}
