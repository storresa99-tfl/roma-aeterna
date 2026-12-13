// Una campaña entera (753 a. C. → 476 d. C.) con una política: devuelve las curvas año a año y un resumen.
import {startScenario} from '../systems/timeline'
import {deadline,scenarios} from '../game/timeline'
import { eras, rules } from '../data/rules'
import { regions, isRelevant } from '../data/regions'
import { armyPower, allUnits, legacyTroops } from '../game/army'
import { economy, fastStop, morale, type FastReason } from '../game/year'
import { forumLevel, storageCaps } from '../game/city'
import { heldRegions } from '../game/world'
import type { RegionId } from '../game/contracts'
import { campaignStrength, endFacts, eventsOf } from '../systems/world'
import { pendingDecisions } from '../systems/registry'
import type { State, Stop } from '../game/types'
import { Sim, type BattleLog, type Counters } from './harness'
import { playTurn, policies, type PolicyId } from './policies'

export type Cadence = 'turn' | 'fast'
export type YearRow = {
  year: number
  era: number
  wheat: number; wood: number; stone: number; iron: number; coins: number
  wheatCap: number; coinsCap: number
  people: number; housing: number
  happiness: number; tax: number
  soldiers: number
  ownPower: number
  hostilePower: number; hostileCount: number
  weakestTarget: number; medianTarget: number
  territories: number
  battlesWon: number; battlesLost: number
  eventsResolved: number
  actions: number
  idle: number
  wastedWheat: number; wastedCoins: number
  grain: number; taxes: number; upkeep: number
  foodDeficit: number
  revolt: number
  buildingLevels: number
  forum: number
  score: number
}
export type Press = { year: number; era: number; years: number; reason: string }
export type CampaignResult = {
  romeFell: boolean
  routeLimit: number
  policy: PolicyId
  seed: number
  cadence: Cadence
  rows: YearRow[]
  battles: BattleLog[]
  presses: Press[]
  counters: Counters
  /** Estado final de la partida (para comprobar guardado y coherencia). */
  state: State
  finalYear: number
  finished: boolean
  error?: string
}

const stopReason = (stops: readonly Stop[]) => stops[0] ? (stops[0].kind === 'zero' ? `zero:${stops[0].resource}` : stops[0].kind) : 'none'

function sample(sim: Sim, actions: number): YearRow {
  const s = sim.state
  const eco = economy(s)
  const caps = storageCaps(s)
  const report = s.journal.at(-1)
  const targets = sim.targets().map(t => t.strength)
  const world = sim.world
  const hostile = world.armies.filter(a => a.target !== null)
  const facts = endFacts(s)
  const legacy = armyPower(legacyTroops(s.warriors, s.cavalry, s.garrison))
  return {
    year: report?.year ?? s.year, era: eras.findLastIndex(e => (report?.year ?? s.year) >= e),
    wheat: s.stock.wheat, wood: s.stock.wood, stone: s.stock.stone, iron: s.stock.iron, coins: s.stock.coins,
    wheatCap: caps.wheat, coinsCap: caps.coins,
    people: s.people, housing: eco.housing,
    happiness: morale(s).score, tax: s.tax,
    soldiers: sim.soldiers(),
    ownPower: Math.round(legacy + armyPower(allUnits(sim.army))),
    hostilePower: Math.round(Math.max(0, ...hostile.map(a => a.strength))), hostileCount: hostile.length,
    weakestTarget: targets[0] ?? 0, medianTarget: targets[Math.floor(targets.length / 2)] ?? 0,
    territories: heldRegions(world).length,
    battlesWon: sim.counters.battlesWon, battlesLost: sim.counters.battlesLost,
    eventsResolved: sim.counters.eventsResolved,
    actions,
    idle: actions === 0 ? 1 : 0,
    wastedWheat: report?.wasted.wheat ?? 0, wastedCoins: report?.wasted.coins ?? 0,
    grain: eco.grain, taxes: eco.netTaxes, upkeep: eco.upkeep,
    foodDeficit: s.foodDeficit ? 1 : 0,
    revolt: report?.stops.some(x => x.kind === 'revolt') ? 1 : 0,
    buildingLevels: s.buildings.reduce((n, b) => n + b.level, 0),
    forum: forumLevel(s),
    score: facts.score,
  }
}

export type CampaignOptions = {
  /** Límite del bot, independiente de la capacidad comercial del juego. */
  routeLimit?: number
  scenario?:number
  classic?: boolean
  cadence?: Cadence
  /** Último año a jugar (por omisión 476). */
  keepHistory?: boolean
  until?: number
  /** Años por avance rápido (por omisión el del juego). */
  fastLimit?: number
  /** Motivos extra de parada del avance rápido (por omisión ninguno = comportamiento anterior). */
  fastReasons?: readonly FastReason[]
}

export function playCampaign(policyId: PolicyId, seed: number, options: CampaignOptions = {}): CampaignResult {
  const policy = policies[policyId]
  const cadence = options.cadence ?? 'turn'
  const short=scenarios.find(x=>x.year===options.scenario)
  const until = options.until ?? (short?deadline(short):rules.lastYear)
  const sim = new Sim(seed, options.routeLimit)
  if(short)sim.state=startScenario(seed,short.year)
  const rows: YearRow[] = []
  const presses: Press[] = []
  let error: string | undefined
  let pressStart = sim.state.year
  let pressYears = 0
  let needAct = true
  try {
    while (!sim.ended && (sim.state.journal.at(-1)?.year ?? -Infinity) < until) {
      // El jugador actúa: cada turno, o solo cuando el avance rápido se ha parado.
      let acted = 0
      if (cadence === 'turn' || needAct) {
        sim.turnActions = 0
        playTurn(sim, policy, options.classic)
        acted = sim.turnActions
        needAct = false
        pressStart = sim.state.year
        pressYears = 0
      }
      const before = sim.state
      sim.step(options.keepHistory)
      pressYears++
      rows.push(sample(sim, acted))
      const era = eras.findLastIndex(e => pressStart >= e)
      if (cadence === 'turn') { presses.push({ year: pressStart, era, years: 1, reason: 'turn' }); continue }
      const report = sim.state.journal.at(-1)!
      const decisions = pendingDecisions(sim.state).filter(d => d.page !== 'heroes')
      const stops = fastStop(report, pressYears, options.fastLimit ?? sim.state.fastLimit, { reasons: options.fastReasons, before, after: sim.state })
      if (stops.length || decisions.length) {
        presses.push({ year: pressStart, era, years: pressYears, reason: stops.length ? stopReason(stops) : 'choice' })
        needAct = true
      }
    }
    if (cadence === 'fast' && !needAct && pressYears) presses.push({ year: pressStart, era: eras.findLastIndex(e => pressStart >= e), years: pressYears, reason: 'end' })
  } catch (e) {
    error = e instanceof Error ? `${e.message}\n${e.stack?.split('\n').slice(1, 4).join('\n')}` : String(e)
  }
  const finalYear = sim.state.journal.at(-1)?.year ?? sim.state.year
  return {
    policy: policyId, seed, cadence, rows, battles: sim.battles, presses, counters: sim.counters, state: sim.state, finalYear, romeFell: sim.romeFell, routeLimit: sim.routeLimit,
    finished: !error && finalYear >= until, error,
  }
}

/** Mediana de la fuerza de campaña de las regiones relevantes (referencia del enemigo típico). */
export const referenceEnemy = (sim: Sim) => {
  const list = (Object.keys(regions) as RegionId[]).filter(id => sim.world.regions[id].owner !== 'rome' && isRelevant(id, sim.era))
    .map(id => campaignStrength(sim.state, id)).sort((a, b) => a - b)
  return list[Math.floor(list.length / 2)] ?? 0
}
export { eventsOf }
