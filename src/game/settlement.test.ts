import { describe, expect, it } from 'vitest'
import { detachment, countUnits } from './army'
import { initWorld, queueSettlement, resolveWorldYear, settleRegion, validateWorld, type WorldFacts } from './world'
import { settlementChoices, settlementPlan } from './settlement'
import { siegePace, siegeRules } from './sieges'
import { requiredGarrison } from './subjects'

const facts: WorldFacts = { armyPower: 1, attitude: { gauls: -80, etruscans: -80, latins: -80, sabines: -80, samnites: -80 } }
const ctx = (year: number, roll = () => 0) => ({ state: {} as never, year, era: 0 as const, mods: {}, roll })

describe('salidas tras vencer (settlement)', () => {
  it('hay siete salidas y cada una tiene un efecto distinto', () => {
    expect(settlementChoices).toHaveLength(7)
    const plans = settlementChoices.map(choice => settlementPlan(choice, 100))
    expect(plans.filter(p => p.held).map(p => p.status)).toEqual(['province', 'ally', 'province'])
    expect(settlementPlan('sack', 100).stock.coins).toBeGreaterThan(settlementPlan('raze', 100).stock.coins!)
    expect(settlementPlan('sack', 100).startLoyalty).toBeLessThan(settlementPlan('province', 100).startLoyalty!)
    expect(settlementPlan('client', 100).stock.coins).toBeGreaterThan(0)
    expect(settlementPlan('free', 100).influence).toBeGreaterThan(0)
    expect(settlementPlan('raze', 100).influence).toBeLessThan(0)
    expect(settlementPlan('raze', 100).strengthFactor).toBeLessThan(settlementPlan('free', 100).strengthFactor)
  })

  it('una plaza vencida espera la decisión: no es de Roma hasta elegir', () => {
    const world = queueSettlement(initWorld(-753), { region: 'latium', year: -753, via: 'battle' })
    expect(world.regions.latium.owner).not.toBe('rome')
    expect(world.settling).toHaveLength(1)
    const province = settleRegion(world, 'latium', 'province', -753)!
    expect(province.world.regions.latium).toMatchObject({ owner: 'rome', status: 'province', loyalty: 55 })
    expect(province.world.settling).toEqual([])
    expect(settleRegion(province.world, 'latium', 'province', -753)).toBeUndefined()
    expect(validateWorld(province.world)).toEqual([])
    const ally = settleRegion(world, 'latium', 'ally', -753)!
    expect(ally.world.regions.latium).toMatchObject({ owner: 'rome', status: 'ally', loyalty: 70 })
  })

  it('las partidas v5 sin campos nuevos siguen cargando y los datos rotos se rechazan', () => {
    const old = initWorld(-753)
    expect(old.settling).toBeUndefined()
    expect(validateWorld(old)).toEqual([])
    expect(validateWorld({ ...old, settling: [{ region: 'latium', year: -700, via: 'battle' }], truce: { gauls: 12 } })).toEqual([])
    expect(validateWorld({ ...old, settling: [{ region: 'narnia' as never, year: -700, via: 'battle' }] })).not.toEqual([])
    expect(validateWorld({ ...old, truce: { gauls: Number.NaN } })).not.toEqual([])
  })

  it('reino cliente y rehenes no ocupan la plaza, la debilitan y dan tregua; arrasar y liberar la dejan libre', () => {
    const base = queueSettlement(initWorld(-753), { region: 'latium', year: -753, via: 'battle' })
    const before = base.regions.latium
    const client = settleRegion(base, 'latium', 'client', -753)!.world
    expect(client.regions.latium.owner).toBe(before.owner)
    expect(client.regions.latium.strength).toBeLessThan(before.strength)
    expect(client.truce?.[before.owner as 'latins']).toBeGreaterThan(-753)
    const razed = settleRegion(base, 'latium', 'raze', -753)!.world
    expect(razed.regions.latium.owner).toBe('free')
    expect(razed.regions.latium.strength).toBeLessThan(before.strength * 0.3)
    expect(settleRegion(base, 'latium', 'free', -753)!.world.regions.latium.owner).toBe('free')
    expect(settleRegion(base, 'latium', 'hostages', -753)!.world.regions.latium.owner).toBe(before.owner)
  })

  it('la tregua de un cliente impide que su potencia ataque mientras dura', () => {
    let world = initWorld(-500)
    world = { ...world, regions: { ...world.regions, latium: { ...world.regions.latium, owner: 'rome', status: 'province' } } }
    const faction = Object.values(world.regions).find(r => r.owner !== 'rome' && r.owner !== 'free')!.owner as 'latins'
    const fight = resolveWorldYear(ctx(-500), { ...world }, { ...facts, armyPower: 1 })
    const truced = resolveWorldYear(ctx(-500), { ...world, truce: { [faction]: -400 } }, { ...facts, armyPower: 1 })
    expect(truced.spawned.filter(a => a.faction === faction)).toHaveLength(0)
    expect(fight.spawned.length).toBeGreaterThanOrEqual(truced.spawned.length)
  })
})

describe('guarnición y destacamentos', () => {
  it('un destacamento nunca supera el tope y conserva la mezcla de unidades', () => {
    const pool = { curiaWarrior: 900, celeres: 300, slinger: 100 }
    const d = detachment(pool, 400)
    expect(countUnits(d)).toBe(400)
    expect(d.curiaWarrior).toBeGreaterThan(d.celeres!)
    expect(d.celeres).toBeGreaterThan(d.slinger!)
    expect(detachment({ curiaWarrior: 30 }, 400)).toEqual({ curiaWarrior: 30 })
  })
  it('la guarnición pedida crece con la fuerza de la región y baja con la romanización', () => {
    expect(requiredGarrison(100, 'province')).toBeGreaterThan(requiredGarrison(40, 'province'))
    expect(requiredGarrison(400, 'province', 60)).toBeLessThan(requiredGarrison(400, 'province', 0))
    expect(requiredGarrison(1, 'ally')).toBe(5)
  })
})

describe('ritmo del cerco', () => {
  it('depende de la fuerza relativa: un ejército fuerte rinde la plaza antes que uno débil (ya no son siempre 3 años)', () => {
    const years = (power: number) => Math.ceil(100 / Math.round(siegeRules.drain.blockade * siegePace(power, 100, 'latium', -300)))
    const strong = years(50_000)
    const weak = years(500)
    expect(strong).toBeLessThan(3)
    expect(weak).toBeGreaterThan(3)
    expect(siegePace(1, 100, 'latium', -300)).toBe(siegeRules.pace.min)
    expect(siegePace(1e9, 100, 'latium', -300)).toBe(siegeRules.pace.max)
  })
})
