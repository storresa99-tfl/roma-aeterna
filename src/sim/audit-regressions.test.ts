import { describe, expect, it } from 'vitest'
import { missions } from '../data/politics'
import { startGame } from '../game/city'
import type { Era, YearContext } from '../game/contracts'
import { ensureActors, resolveDiplomacyYear, startDiplomacy } from '../game/diplomacy'
import { resolveSenateYear, startSenate, type Facts } from '../game/senate'
import { eraOf } from '../game/year'
import { diplomacyPanel } from '../ui/diplomacy-panel'
import { playCampaign } from './campaign'
import { Sim } from './harness'

const context = (year: number): YearContext => ({
  year, era: eraOf(year) as Era, state: startGame(10), mods: {}, roll: () => 0.999,
})
const facts: Facts = { owned: [], buildingLevels: {}, troopsSent: {}, treaties: [] }

describe('Cronología diplomática y del Senado', () => {
  it('limita el veto de Ricimero a 472 y descarta amenazas antiguas', () => {
    const s = startSenate(470, 6)
    s.rivals = [{ id: 'ricimero', power: 75, status: 'active', lastAction: 470 }]
    s.threats = [{ id: 1, rival: 'ricimero', action: 'veto', year: 470, deadline: 472 }]
    const current = resolveSenateYear(context(472), s, facts).slice
    expect(current.vetoUntil).toBe(473)
    const retired = resolveSenateYear(context(474), s, facts)
    expect(retired.slice.threats).toEqual([])
    expect(retired.slice.vetoUntil).toBeLessThan(474)
    expect(retired.chronicle.some(line => line.text.includes('Ricimero'))).toBe(false)
  })

  it('descarta guerras y peticiones sabinas del panel de 475 sin borrar su historia', () => {
    const s = ensureActors(startDiplomacy(0), 6)
    s.relations.sabines!.war = true
    s.offers = [{ id: 1, from: 'sabines', year: 474, deadline: 476, tribute: 1, hostages: false }]
    s.demands = [{ id: 2, from: 'sabines', year: 474, deadline: 475, amount: 10 }]
    s.warnings.sabines = 474
    const world = { ourPower: 500 }
    const html = diplomacyPanel(s, { ...context(475), world, coins: 50, open: 'sabines' })
    expect(html).not.toMatch(/Sabinos|data-faction="sabines"/)
    const next = resolveDiplomacyYear(context(475), s, world).slice
    expect(next.offers.some(o => o.from === 'sabines')).toBe(false)
    expect(next.demands.some(o => o.from === 'sabines')).toBe(false)
    expect(next.relations.sabines).toBeDefined()
    expect(s.offers).toHaveLength(1)
  })

  it('avisa el año 1 a. C. cuando la misión vence el 1 d. C.', () => {
    const s = startSenate(-15, 4)
    const { id, goal } = missions.find(m => m.id === 'm4-britannia')!
    s.mission = { id, goal, since: -15, deadline: 1 }
    const warning = resolveSenateYear(context(-1), s, facts)
    expect(warning.chronicle.some(line => line.text.includes('Queda un año'))).toBe(true)
    expect(resolveSenateYear(context(1), warning.slice, facts).slice.failed).toContain(id)
  })
})

describe('Métricas de simulación', () => {
  it('cuenta solo las fiestas aceptadas', () => {
    const sim = new Sim(12)
    sim.state.stock.coins = 5000
    sim.click('festival', 'festival-celebrate')
    sim.click('festival', 'festival-celebrate')
    expect(sim.counters.festivals).toBe(1)
    expect(sim.turnActions).toBe(1)
  })
  it('no confunde una muestra breve con la pérdida de Roma', () => {
    const r = playCampaign('balanced', 1, { until: -750, routeLimit: 7 })
    expect(r.error).toBeUndefined()
    expect(r.romeFell).toBe(false)
    expect(r.routeLimit).toBe(7)
  })
  it('la partida termina aunque quede el Lacio si Roma ya no es nuestra', () => {
    const sim = new Sim(9)
    sim.world.regions.latium.owner = 'rome'
    sim.world.regions.roma.owner = 'etruscans'
    expect(sim.romeFell).toBe(true)
    expect(sim.ended).toBe(true)
  })
})
