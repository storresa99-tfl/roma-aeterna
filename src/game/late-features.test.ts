import { describe, expect, it } from 'vitest'
import { startGame } from './city'
import { resolveBattle } from './combat'
import { enemyCommander } from '../data/enemy-commanders'
import { cityWeather } from '../scene/signals'
import { addRecruits, emptyArmy, formArmy, hasSupply, marchEta, marchPath, orderForce, resolveArmyYear } from './army'
import { atWar, canRenew, dipAction, negotiationTerms, renewTreaty, resolveEmbassies, relationOf, sendEmbassy, startDiplomacy, treatyOf, validateDiplomacy, warMandate } from './diplomacy'
import { contractOffer, deliverContract, initialTrade, routeRisk, setEscort, validateTrade, type TradeFacts } from './trade'
import { claimRegion, initWorld, knownRegions } from './world'

describe('acciones de varios años', () => {
  it('cobra la embajada al salir, resuelve al llegar y respeta los plazos sin año cero', () => {
    const ctx = { year: -1, era: 2 as const, world: { ourPower: 120 }, coins: 500, roll: () => 0 }
    const before = startDiplomacy(ctx.era)
    const departure = sendEmbassy(JSON.parse(JSON.stringify(before)), 'carthage', ctx, { id: 'mario', level: 2 })
    expect(departure.ok).toBe(true)
    expect(departure.cost?.coins).toBeGreaterThan(0)
    const next = departure.slice
    const mission = next.embassies![0]
    expect(mission.arrives).toBeGreaterThan(0)
    expect(sendEmbassy(next, 'carthage', ctx).ok).toBe(false)
    expect(resolveEmbassies(next, ctx).slice).toBe(next)
    const after = resolveEmbassies(next, { ...ctx, year: mission.arrives, coins: 0 })
    expect(after.slice.embassies).toEqual([])
    expect(relationOf(after.slice, 'carthage').events.at(-1)?.kind).toBe('embassy')
    expect(atWar(after.slice, 'carthage')).toBe(false)
    expect(validateDiplomacy(after.slice)).toEqual([])
    const failed = resolveEmbassies(next, { ...ctx, year: mission.arrives, roll: () => 0.99 })
    expect(failed.news[0].tone).toBe('bad')
    expect(relationOf(failed.slice, 'carthage').lastEmbassy).toBe(mission.arrives)
  })

  it('una concesión cambia el tributo, y el pacto se renueva en su ventana', () => {
    const ctx = { year: -300, era: 1 as const, world: { ourPower: 120, power: { etruscans: 30 } }, coins: 500, roll: () => 0 }
    const before = startDiplomacy(ctx.era)
    const first = negotiationTerms(before, 'etruscans', 'payTribute', 'none', ctx, 0)
    const revised = negotiationTerms(before, 'etruscans', 'payTribute', 'none', ctx, 2)
    expect(revised.amount).toBeGreaterThan(first.amount!)
    expect(revised.chance).toBeGreaterThan(first.chance)
    const settled = dipAction(before, 'etruscans', 'payTribute', ctx, 'none', { round: 2 })
    expect(treatyOf(settled.slice, 'etruscans', 'tributeOut')?.amount).toBe(revised.amount)
    const old = before.relations.etruscans!
    const nearing = { ...before, relations: { ...before.relations, etruscans: { ...old,
      treaties: [{ kind: 'nap' as const, since: -305, until: -299 }] } } }
    expect(canRenew(nearing, 'etruscans', 'nap', -301)).toBe(false)
    expect(canRenew(nearing, 'etruscans', 'nap', -300)).toBe(true)
    const renewed = renewTreaty(nearing, 'etruscans', 'nap', ctx)
    expect(renewed.accepted).toBe(true)
    expect(treatyOf(renewed.slice, 'etruscans', 'nap')?.until).toBeGreaterThan(-299)
    expect(warMandate(before, 'etruscans', ctx)).toMatchObject({ influence: 9, loss: 8, reason: false })
  })

  it('el vencedor puede perseguir a la unidad que se desbanda', () => {
    const input = {
      player: { units: { curiaWarrior: 180 }, morale: 70 },
      enemy: { units: { curiaWarrior: 60 }, morale: 20 },
      tactic: 'triplexAcies' as const, stance: 'charge' as const, terrain: 'plain' as const,
      rounds: { force: 1, ownLoss: 1, enemyLoss: 1, pursuit: false }, roll: () => 0,
    }
    const held = resolveBattle(input)
    const followed = resolveBattle({ ...input, rounds: { ...input.rounds, pursuit: true } })
    expect(held.rout?.side).toBe('enemy')
    expect(held.rout?.chased).toBe(0)
    expect(followed.rout?.chased).toBeGreaterThan(0)
    expect(followed.enemyLosses.curiaWarrior).toBeGreaterThan(held.enemyLosses.curiaWarrior)
    expect(followed.enemyLosses.curiaWarrior).toBeLessThanOrEqual(60)
    expect(enemyCommander('gauls', undefined, 'gallia', -52)?.name).toBe('Vercingétorix')
    expect(enemyCommander('gauls', undefined, 'gallia', -48)).toBeUndefined()
    expect(enemyCommander('carthage', 'Ejército de Aníbal', 'cisalpina', -218)?.posture).toBe('ambush')
  })

  it('el mapa conserva las exploraciones y la ciudad lee el clima del último evento pertinente', () => {
    const world = initWorld(-753)
    expect(knownRegions(world).has('latium')).toBe(true)
    expect(knownRegions(world).has('aegyptus')).toBe(false)
    expect(knownRegions({ ...world, scouted: ['aegyptus'] }).has('aegyptus')).toBe(true)
    const state = startGame(5)
    expect(cityWeather(state)).toBe('clear')
    const rain = { ...state, year: 1, systems: { ...state.systems, events: { log: [{ id: 'flood', year: -1 }] } } }
    expect(cityWeather(rain)).toBe('rain')
    expect(cityWeather({ ...rain, year: 2 })).toBe('clear')
  })

  it('entrega el contrato una sola vez y permite trasladar una escolta a otra ruta', () => {
    const facts: TradeFacts = { regions: { sicilia: { danger: 0.8, port: true, demands: ['wood'] } },
      marketLevel: 1, portLevel: 1, patrol: 0, garrison: 0, escorts: { fleet: 3 } }
    const market = initialTrade()
    const offer = contractOffer(market, facts, -1, 0)!
    expect(offer.deadline).toBe(3)
    const state = startGame(5)
    const active = { ...market, contract: offer }
    expect(deliverContract(active, { ...state.stock, wood: 0 }, 3, true)).toBeUndefined()
    const finished = deliverContract(active, { ...state.stock, wood: 30 }, 3, true)!
    expect(finished.stock).toEqual({ wood: -12, coins: offer.coins })
    expect(deliverContract(finished.slice, state.stock, 3, true)).toBeUndefined()
    expect(contractOffer(finished.slice, facts, 3, 0)).toBeUndefined()
    const cargo = { to: 'sicilia', kind: 'sea', export: 'wood', import: 'wheat', capacity: 10 } as const
    const raw = { ...market, nextRoute: 3, routes: [{ ...cargo, id: 1 }, { ...cargo, id: 2, export: 'wine' as const }] }
    const escorted = setEscort(raw, 1, 'fleet', facts)!
    expect(routeRisk(escorted.routes[0], facts)).toBeLessThan(routeRisk(escorted.routes[1], facts))
    const switched = setEscort(escorted, 2, 'fleet', facts)!
    expect(switched.routes.map(route => route.escort)).toEqual([undefined, 'fleet'])
    expect(validateTrade(switched)).toEqual([])
  })

  it('acelera la marcha forzada con un coste en fatiga y efectivos', () => {
    const state = startGame(1)
    let world = initWorld(-753)
    for (const id of ['latium', 'sabina', 'samnium', 'picenum'] as const) world = claimRegion(world, id)
    expect(hasSupply(world, 'picenum')).toBe(true)
    expect(hasSupply(world, 'germania')).toBe(false)
    const troops = formArmy(addRecruits(emptyArmy(), { curiaWarrior: 40 }), 'Primera', { curiaWarrior: 40 })
    if (!troops.ok) throw new Error(troops.error)
    const path = marchPath(troops.slice.armies[0], 'picenum', world, false)!
    expect(marchEta(troops.slice.armies[0], path, true)).toBeLessThan(marchEta(troops.slice.armies[0], path))
    const order = orderForce(troops.slice, troops.id, 'march', 'picenum', true)
    if (!order.ok) throw new Error(order.error)
    const advanced = resolveArmyYear({ state: { ...state, systems: { ...state.systems, world } }, year: -753, era: 0, mods: {}, roll: () => 1 }, order.slice)
    expect(advanced.slice.armies[0]).toMatchObject({ units: { curiaWarrior: 39 }, campaignYears: 2 })
    expect(advanced.chronicle.some(line => line.text.includes('marcha forzada'))).toBe(true)
  })
})
