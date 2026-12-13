import { scenario } from '../game/timeline'
// Arnés del simulador: una partida real (motor, sistemas y páginas) manejada sin DOM.
// Todo lo que hace el «jugador» pasa por las mismas funciones y páginas que la interfaz (dispatch, páginas del registro).
import '../systems'
import { strategyOf } from '../game/strategy'
import { actorsOf, atWar, hasTradeRights, type DiplomacyState } from '../game/diplomacy'
import { isActive } from '../data/factions'
import { regionIds } from '../game/contracts'
import { tradeFacts, syncSubjects } from '../systems/trade'
import { territoryOptions } from '../systems/territory-deals'
import { describeStep, campaignSlice } from '../systems/campaign'
import { canScout, exploreRegion, visibility } from '../systems/world'
import { projectIds, projectPrice, townOf } from '../game/towns'
import { forumLevel } from '../game/city'
import { tradeRules } from '../data/goods'
import { capacityPool, usedCapacity, type TradeState } from '../game/trade'
import type { DipView } from '../ui/diplomacy-panel'
import { tactics,navalTactics, stances, tacticIds, type TacticId } from '../data/tactics'
import { units as unitData } from '../data/units'
import { dispatch, GameError, startGame } from '../game/city'
import type { Action, State } from '../game/types'
import { advanceYear, economy, eraOf } from '../game/year'
import { describeEvent, type EventView } from '../game/events'
import { resolveBattle, type BattleResult } from '../game/combat'
import { countUnits, armyPower, legacyTroops, allUnits, mergeForces, type ArmyState } from '../game/army'
import { heldRegions, type WorldState, type ForeignArmy } from '../game/world'
import type { RegionId } from '../game/contracts'
import { gameEnded, attackRequest, campaignStrength, defendRequest, eventsOf, worldOf } from '../systems/world'
import { pageById, pendingDecisions, seededRoll, type BattleRequest, type PageResult, type UiContext } from '../systems/registry'
import { isRelevant } from '../data/regions'
import type { BattleFlow } from '../ui/battle-panel'
import { queueTech, availableTechs, type ResearchState } from '../game/research'
import { withSlice } from '../systems/registry'
import { garrisonOf, landOptions, leaveGarrison, marchToBorder, sendGarrison } from '../systems/conquest'
import type { Era } from '../game/contracts'

export type BattleLog = {
  year: number
  kind: 'attack' | 'defend'
  region: RegionId
  own: number
  enemy: number
  ratio: number
  outcome: BattleResult['outcome']
  ownLossPct: number
  tactic: TacticId
  won: boolean
}
export type Counters = {
  spies: number; annona: number; collegia: number; garrisons: number; levies: number
  deals: number; transfers: number; countersAccepted: number; projects: number; routes: number; contracts: number
  actions: number
  builds: number
  upgrades: number
  recruited: number
  researchQueued: number
  battlesWon: number
  battlesLost: number
  battlesDeclined: number
  eventsResolved: number
  revolts: number
  festivals: number
  lostRegions: number
  armiesSpawned: number
}

export class Sim {
  disableCessions=false
  claims=0
  state: State
  ui: UiContext
  battles: BattleLog[] = []
  counters: Counters = {
    spies: 0, annona: 0, collegia: 0, garrisons: 0, levies: 0,
    deals: 0, transfers: 0, countersAccepted: 0, projects: 0, routes: 0, contracts: 0,
    actions: 0, builds: 0, upgrades: 0, recruited: 0, researchQueued: 0, battlesWon: 0, battlesLost: 0, battlesDeclined: 0,
    eventsResolved: 0, revolts: 0, festivals: 0, lostRegions: 0, armiesSpawned: 0,
  }
  /** Acciones hechas en el turno en curso (la política las suma; el bucle las lee y las pone a cero). */
  turnActions = 0

  constructor(public readonly seed: number, readonly routeLimit = 5) {
    this.state = startGame(seed)
    this.ui = { view: {}, year: this.state.year, era: this.era, roll: seededRoll(seed).roll }
  }
  get era(): Era { return eraOf(this.state.year) as Era }
  get world(): WorldState { return worldOf(this.state) }
  get army(): ArmyState { return this.state.systems.army as ArmyState }

  private sync() {
    this.ui.year = this.state.year
    this.ui.era = this.era
    this.ui.roll = seededRoll((this.seed ^ Math.imul(this.state.year, 2654435761)) >>> 0).roll
  }
  /** Pulsa un botón de una página real y aplica el estado que devuelva. */
  click(page: string, action: string, value = ''): PageResult | undefined {
    this.sync()
    const def = pageById(page)
    if (!def?.click) return undefined
    const result = def.click(action, value, this.state, this.ui, {} as HTMLElement)
    if (result?.state) {
      this.state = result.state
      if (page === 'festival' && action === 'festival-celebrate') {
        this.counters.festivals++
        this.did()
      }
    }
    return result
  }
  private ok(result: PageResult | undefined) {
    return !!result && result.toast?.kind !== 'error'
  }
  private did(n = 1) { this.turnActions += n; this.counters.actions += n }

  planExternal(policy = 'balanced') {
    const year = this.state.year
    if (this.state.revolt) return
    for (const {chain,step} of campaignSlice(this.state).pending) {
      const option = describeStep(this.state,chain,step)?.options.find(o => o.affordable)
      if (option && this.click('campaign-step','chain-choose',[chain,step,option.id].join('/'))?.state) {
        this.counters.eventsResolved++; this.did()
      }
    }
    if (!this.turnActions && this.state.stock.coins >= 65) {
      const known = visibility(this.state)
      const id = regionIds.find(r => canScout(this.state,r,known))
      const next = id && exploreRegion(this.state,id)
      if (next) { this.state = next; this.did() }
    }
    const reserve = policy === 'builder' ? 75 : 150
    if (forumLevel(this.state) >= 2 && this.state.stock.coins >= reserve &&
      (!this.turnActions || year % (policy === 'warmonger' ? 5 : 12) === 0)) {
      const surveys = strategyOf(this.state).surveys
      const target = [...visibility(this.state)].find(id => this.world.regions[id].owner !== 'rome' &&
        (!surveys[id] || year - surveys[id].year >= 15))
      if (target && this.click('region','region-spy',target)?.state) { this.counters.spies++; this.did() }
    }
    if (this.state.stock.coins < 100) return
    for (const offer of strategyOf(this.state).offers) {
      if (this.click('council', 'council-accept', offer.from)?.state) { this.counters.deals++; this.did() }
    }
    const dip = this.state.systems.diplomacy as DiplomacyState
    if (year % 7 === 0) {
      const known = visibility(this.state)
      const candidates = actorsOf(this.era).filter(f => isActive(f, year) && !atWar(dip, f) && strategyOf(this.state).signed[f] !== year)
        .map(f => ({ f, ask: territoryOptions(this.state, f, known).receive[0]?.id }))
      const target = (!this.disableCessions && year % 35 === 0 && candidates.find(c => c.ask)) || candidates.find(c => !hasTradeRights(dip, c.f, year))
      if (target) {
        const { f, ask } = target
        this.click('diplomacy','diplo-negotiate', f + '/exchange')
        if (!this.disableCessions && ask && year % 35 === 0) {
          this.claims++
          pageById('diplomacy')!.change!('diplo-territory', { value: ask, dataset: { direction: 'receive' } } as unknown as HTMLSelectElement, this.state, this.ui)
          this.click('diplomacy','diplo-clause', f + '/pay')
        }
        this.click('diplomacy','diplo-negotiate-send', f)
        const counter = (this.ui.view.diplomacy as DipView)?.counter
        if (counter && this.state.stock.coins > counter.payment + 100) {
          this.click('diplomacy','diplo-counter', f)
          this.click('diplomacy','diplo-negotiate-send', f)
        }
        if (strategyOf(this.state).signed[f] === year) {
          this.counters.deals++
          if (counter) this.counters.countersAccepted++
          if (ask && this.world.regions[ask].owner === 'rome') this.counters.transfers++
          this.did()
        }
      }
    }
    if (this.state.stock.coins >= 600) {
      // En campañas cortas, inspeccionar primero la región que decide el resultado.
      const objective = scenario(this.state)?.target
      const cities = syncSubjects(this.state).cities
      const order = objective ? [...cities].sort((a,b) => Number(b.region === objective) - Number(a.region === objective)) : cities
      for (const city of order) {
        const town = townOf(city)
        if (town.militia < (policy === 'warmonger' ? 50 : 20) && town.population >= 160 &&
          this.click('town', 'civic-levy', city.region)?.state) { this.counters.levies++; this.did(); break }
        if (year % 6 === 0 && !this.army.armies.some(a => a.target === city.region)) {
          const g = garrisonOf(this.state, city.region)
          if (g.missing > 0 && countUnits(this.army.garrison) > g.missing * 2) {
            const sent = sendGarrison(this.state, city.region, g.missing)
            if ('state' in sent) { this.state = sent.state; this.counters.garrisons++; this.did(); break }
          }
        }
        if (town.work) continue
        const kind = projectIds.filter(k => town.buildings[k] < 3 && projectPrice(town,k) + 480 < this.state.stock.coins)
          .sort((a,b) => town.buildings[a] - town.buildings[b])[0]
        if (kind && this.click('town','civic-build',city.region + '/' + kind)?.state) {
          this.counters.projects++; this.did(); break
        }
      }
    }
    const trade = this.state.systems.trade as TradeState
    if (!trade.annona.active && this.era >= tradeRules.annona.minEra && this.counters.annona < 2) {
      const eco = economy(this.state)
      const ration = Math.ceil(this.state.people * tradeRules.annona.wheatPerPerson)
      if (eco.wheatPotential >= eco.grain + ration && this.state.stock.wheat >= ration * (2 + this.counters.annona) &&
          this.click('trade','trade-annona','on')?.state) {
        this.counters.annona++; this.did()
      }
    }
    const guild = policy === 'builder' ? 'builders' : policy === 'warmonger' ? 'smiths' : 'merchants'
    if (this.era >= tradeRules.collegiaMinEra && this.state.influence >= 20 && this.state.stock.coins >= 750 &&
        !trade.collegia.includes(guild) && this.click('trade','trade-found',guild)?.state) {
      this.counters.collegia++; this.did()
    }
    if (trade.contract) {
      if (this.click('trade','trade-contract-deliver','coins')?.state) { this.counters.contracts++; this.did() }
    } else if (year % 4 === 0 && this.click('trade','trade-contract-accept')?.state) this.did()
    if (year % 5 || trade.routes.length >= this.routeLimit || this.state.stock.coins < 500) return
    const facts = tradeFacts(this.state)
    const to = regionIds.find(id => id !== 'roma' && facts.regions[id] && !facts.regions[id]?.embargo && !facts.regions[id]?.needsRights && !trade.routes.some(r => r.to === id))
    if (!to || !facts.marketLevel) return
    if (capacityPool(trade, 'land', facts) - usedCapacity(trade, 'land') < 2 && this.click('trade','trade-vehicle','caravan')?.state) this.did()
    this.ui.view.trade = { draft: { kind: 'land', to, export: 'wheat', import: 'iron', capacity: 2 } }
    if (this.click('trade','trade-route-create')?.state) { this.counters.routes++; this.did() }
  }

  // ── Ciudad ────────────────────────────────────────────────────────────────
  act(action: Action): boolean {
    try {
      this.state = dispatch(this.state, action)
      this.did()
      if (action.kind === 'build') this.counters.builds++
      else if (action.kind === 'upgrade') this.counters.upgrades++
      return true
    } catch (error) {
      if (error instanceof GameError) return false
      throw error
    }
  }
  /** Activa la «venta automática» del Mercado una vez construido (un solo toque del jugador). */
  enableAutoSell() {
    const slice = this.state.systems.trade as { autoSell?: boolean } | undefined
    if (!slice || slice.autoSell || !this.state.buildings.some(b => b.kind === 'market' && b.level >= 1)) return
    this.state = { ...this.state, systems: { ...this.state.systems, trade: { ...slice, autoSell: true } } }
  }
  setTax(index: number) {
    if (index === this.state.tax) return
    this.state = dispatch(this.state, { kind: 'tax', value: index })
  }

  // ── Investigación ─────────────────────────────────────────────────────────
  research(prefer: readonly string[]) {
    const slice = this.state.systems.research as ResearchState
    let current = slice
    let queued = 0
    for (let guard = 0; guard < 6; guard++) {
      const options = availableTechs(current, this.era, 0).filter(t => !t.naval)
      if (!options.length || current.queue.length >= 3) break
      const pick = options.sort((a, b) => prefer.indexOf(a.branch) - prefer.indexOf(b.branch) || a.cost - b.cost)[0]
      try { current = queueTech(current, pick.id, this.era, 0) } catch { break }
      queued++
    }
    if (queued) {
      this.state = withSlice(this.state, 'research', current)
      this.counters.researchQueued += queued
      this.did(queued)
    }
  }

  // ── Ejército ──────────────────────────────────────────────────────────────
  /** Fuerza total propia (milicia heredada + guarnición + ejércitos), sin modificadores. */
  power() {
    const legacy = armyPower(legacyTroops(this.state.warriors, this.state.cavalry, this.state.garrison))
    return legacy + armyPower(allUnits(this.army))
  }
  /** Soldados totales (milicia + sistema de ejército). */
  soldiers() {
    return this.state.warriors + this.state.cavalry + this.state.garrison + countUnits(allUnits(this.army))
  }
  recruit(unit: string, count: number): boolean {
    if (count < 1) return false
    this.ui.view.army = { tab: 'garrison', steps: { [`r:${unit}`]: count } }
    const result = this.click('army', 'army-recruit', unit)
    if (this.ok(result) && result?.state) {
      this.counters.recruited += count
      this.did()
      return true
    }
    return false
  }
  /** Mejor unidad de una categoría que el juego deja reclutar ahora (la más fuerte primero). */
  bestRecruitable(category: 'infantry' | 'cavalry' | 'ranged'): string | undefined {
    const list = Object.values(unitData).filter(u => u.category === category && !u.tech?.startsWith('diplomacy.')).sort((a, b) => b.attack - a.attack)
    for (const u of list) {
      this.ui.view.army = { tab: 'garrison', steps: { [`r:${u.id}`]: 1 } }
      this.sync()
      const result = pageById('army')!.click!('army-recruit', u.id, this.state, this.ui, {} as HTMLElement)
      if (result?.state && result.toast?.kind !== 'error') return u.id
    }
    return undefined
  }

  // ── Mapa y batalla ────────────────────────────────────────────────────────
  /** Regiones atacables ahora, con su fuerza de campaña. */
  targets() {
    return (this.world.regions ? (Object.keys(this.world.regions) as RegionId[]) : [])
      .filter(id => this.world.regions[id].owner !== 'rome' && isRelevant(id, this.era))
      .flatMap(id => {
        const request = attackRequest(this.state, id)
        return request ? [{ id, request, strength: campaignStrength(this.state, id) }] : []
      })
      .sort((a, b) => a.strength - b.strength)
  }
  /**
   * Abre una batalla por los botones reales, mira el informe de exploradores y elige la mejor táctica.
   * Si la mejor razón esperada es menor que `minRatio`, se retira (como el jugador). Devuelve el resultado o undefined.
   */
  fight(request: BattleRequest, minRatio: number): BattleLog | undefined {
    this.ui.view.battleRequest = request
    this.click('battle', 'battle-next')
    const session = this.ui.view.battle as { flow: BattleFlow } | undefined
    if (!session) { this.counters.battlesDeclined++; delete this.ui.view.battleRequest; return undefined }
    const flow = session.flow
    let best: { tactic: TacticId; ratio: number } | undefined
    const own = armyPower(flow.player.units)
    const live = () => (this.ui.view.battle as { flow: BattleFlow }).flow
    for (const tactic of tacticIds) {
      if (flow.setup.naval !== navalTactics.includes(tactic)) continue
      this.click('battle', 'battle-pick', tactic)
      const now = live()
      const picked = now.tactic === tactic && !now.error
      now.error = undefined
      if (!picked) continue
      // Razón esperada: media de las tres posturas ponderada por lo que dicen los exploradores.
      let ratio = 0
      let weight = 0
      for (const stance of stances) {
        const w = flow.report.stances[stance]
        const risk=tactics[tactic].risk
        const power=resolveBattle({
          player: now.player, enemy: now.setup.enemy, tactic, stance, terrain: now.setup.terrain,
          walls: now.setup.walls, playerDefends: now.setup.playerDefends, roll: () => 0.5,
        }).ratio
        ratio+=w*power*(risk?1-risk.chance*(1-risk.mult):1)
        weight += w
      }
      ratio /= Math.max(1, weight)
      if (!best || ratio > best.ratio) best = { tactic, ratio }
    }
    if (!best || best.ratio < minRatio) {
      this.click('battle', 'battle-close')
      delete this.ui.view.battle
      this.counters.battlesDeclined++
      return undefined
    }
    this.click('battle', 'battle-pick', best.tactic)
    this.click('battle', 'battle-confirm')
    const done = (this.ui.view.battle as { flow: BattleFlow } | undefined)?.flow
    const result = done?.result
    delete this.ui.view.battle
    if (!result) return undefined
    const won = result.outcome === 'crushing' || result.outcome === 'victory'
    const log: BattleLog = {
      year: this.state.year, kind: request.kind, region: request.region, own, enemy: request.enemy.strength, ratio: result.ratio,
      outcome: result.outcome, ownLossPct: result.ownLossPct, tactic: best.tactic, won,
    }
    this.battles.push(log)
    if (won && request.kind === 'attack') this.settle(request.region)
    if (won) this.counters.battlesWon++
    else this.counters.battlesLost++
    this.did()
    return log
  }
  /**
   * Prepara el ataque como un jugador: ataca ya con quien está en la frontera; si no, manda a la frontera
   * un ejército parado o un destacamento de la guarnición (y el ataque se hará cuando llegue).
   */
  hasBorder(request: BattleRequest) { return landOptions(this.state, request).hasBorder }
  /** Junta los ejércitos de campaña parados en la misma región (el jugador no deja migajas por el mapa). */
  consolidate() {
    let slice = this.army
    for (const a of [...slice.armies]) for (const b of [...slice.armies]) {
      if (a.id === b.id || a.location !== b.location || a.orders !== 'stay' || b.orders !== 'stay') continue
      if (a.name.startsWith('Guarnición de') || b.name.startsWith('Guarnición de')) continue
      if (!slice.armies.some(f => f.id === a.id) || !slice.armies.some(f => f.id === b.id)) continue
      const merged = mergeForces(slice, countUnits(a.units) >= countUnits(b.units) ? a.id : b.id, countUnits(a.units) >= countUnits(b.units) ? b.id : a.id)
      if (merged.ok) slice = merged.slice
    }
    if (slice !== this.army) this.state = withSlice(this.state, 'army', slice)
  }
  prepare(request: BattleRequest): { request: BattleRequest } | { marching: boolean } {
    this.consolidate()
    const o = landOptions(this.state, request)
    const field = o.forces.filter(f => !f.name.startsWith('Guarnición de'))
    const here = field.filter(f => f.here).sort((a, b) => b.units - a.units)[0]
    const home = o.garrison.here ? o.garrison.available : 0
    if (here && here.units >= home && (here.units >= o.garrison.detach * 0.5 || !o.garrison.staging)) return { request: { ...request, force: here.id } }
    if (home > 0) return { request }
    const idle = field.filter(f => f.staging && !f.busy).sort((a, b) => b.units - a.units)[0]
    const busy = field.some(f => f.busy)
    const useIdle = idle && (idle.units >= o.garrison.detach * 0.5 || !o.garrison.staging)
    if (useIdle || (!busy && o.garrison.staging && o.garrison.available > 0)) {
      const sent = marchToBorder(this.state, useIdle ? idle.id : 'garrison', request.region, false)
      if (!('error' in sent)) { this.state = sent.state; this.did(); return { marching: true } }
    }
    return { marching: false }
  }
  /** Tras vencer: elige la salida y deja la guarnición que pide la plaza (lo que haría un jugador prudente). */
  settle(region: RegionId, choice = 'province') {
    if (!this.world.settling?.some(s => s.region === region)) return
    this.click('settle', 'settle-choose', `${region}/${choice}`)
    if (this.world.regions[region].owner !== 'rome') return
    const g = garrisonOf(this.state, region)
    if (g.missing <= 0) return
    const left = leaveGarrison(this.state, region, g.missing)
    if (!('error' in left)) { this.state = left.state; this.counters.garrisons++; this.did(); return }
    const sent = sendGarrison(this.state, region, g.missing)
    if (!('error' in sent)) { this.state = sent.state; this.counters.garrisons++; this.did() }
  }
  defend(army: ForeignArmy, minRatio: number) {
    return this.fight(defendRequest(army), minRatio)
  }

  // ── Decisiones pendientes ─────────────────────────────────────────────────
  pending() { return pendingDecisions(this.state) }
  /** Elige una opción de cada esdeveniment pendiente con la función de valoración dada. */
  resolveEvents(score: (view: EventView['options'][number]) => number) {
    for (let guard = 0; guard < 6; guard++) {
      const events = eventsOf(this.state)
      const pending = events.pending[0]
      if (!pending) return
      const view = describeEvent(pending, this.state.stock)
      const options = view.options.filter(o => o.affordable)
      if (!options.length) {
        this.click('event', 'event-ack', pending.id)
        return
      }
      const choice = options.sort((a, b) => score(b) - score(a))[0]
      const result = this.click('event', 'event-choose', `${pending.id}/${choice.id}`)
      if (!this.ok(result) || !result?.state) {
        // Sin opciones válidas: se descarta para no bloquear el avance.
        this.click('event', 'event-ack', pending.id)
        return
      }
      this.counters.eventsResolved++
      this.did()
    }
  }
  resolveRevolt() {
    if (!this.state.revolt) return
    this.counters.revolts++
    for (const choice of ['negotiate', 'concede', 'repress'] as const) {
      try {
        this.state = dispatch(this.state, { kind: 'resolve', choice })
        this.did()
        return
      } catch (error) {
        if (!(error instanceof GameError)) throw error
      }
    }
    // Último recurso: nadie puede pagar ninguna salida.
    this.state = { ...this.state, revolt: false }
  }
  threats() {
    return this.world.armies.filter(a => a.siege > 0 && a.target === a.at && this.world.regions[a.at].owner === 'rome')
  }

  // ── Año ───────────────────────────────────────────────────────────────────
  /** Avanza un año con el motor real. */
  step(keepHistory = false) {
    const before = this.world
    const lostBefore = heldRegions(before).length
    const idsBefore = new Set(before.armies.map(a => a.id))
    this.state = advanceYear(this.state)
    // El diario antiguo solo sirve a la interfaz: se vacía de crónica y noticias para que copiar el estado no cueste cada vez más.
    const journal = this.state.journal
    if (!keepHistory) for (let i = Math.max(0, journal.length - 40); i < journal.length - 3; i++) { delete journal[i].news; delete journal[i].chronicle }
    const after = this.world
    this.counters.armiesSpawned += after.armies.filter(a => !idsBefore.has(a.id)).length
    this.counters.lostRegions += Math.max(0, lostBefore - heldRegions(after).length)
  }
  get romeFell() { return this.world.regions.roma.owner !== 'rome' }
  get ended() {
    return this.romeFell || this.state.people <= 0 || gameEnded(this.state)
  }
}
