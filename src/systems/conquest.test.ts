import { describe, expect, it } from 'vitest'
import './index'
import { addRecruits, countUnits, emptyArmy, formArmy, type ArmyState } from '../game/army'
import { startGame } from '../game/city'
import { landLinks } from '../data/regions'
import type { RegionId } from '../game/contracts'
import { claimRegion, queueSettlement } from '../game/world'
import { advanceYear } from '../game/year'
import { pageById, withSlice, type BattleRequest, type UiContext } from './registry'
import { garrisonOf, landOptions, leaveGarrison, marchToBorder, sendGarrison } from './conquest'
import { attackRequest, worldOf } from './world'
import { subjectFacts, syncSubjects } from './trade'
import type { State } from '../game/types'

const ui = (): UiContext => ({ view: {}, year: -753, era: 0, roll: () => 0.5 })
const army = (s: State) => s.systems.army as ArmyState
const own = (s: State, ...ids: RegionId[]) => {
  let world = worldOf(s)
  for (const id of ids) world = claimRegion(world, id, 'province')
  return withSlice(s, 'world', world)
}
/** Estado con `n` soldados en la guarnición de Roma y ninguno más. */
const withGarrison = (s: State, n: number) => withSlice({ ...s, warriors: 0, cavalry: 0, garrison: 0 }, 'army', { ...emptyArmy(), garrison: { curiaWarrior: n } })
const request = (s: State, id: RegionId) => attackRequest(s, id) as BattleRequest

describe('conquista: distancia y marcha', () => {
  it('solo ataca quien está en una región vecina; el resto marcha primero y el viaje cuenta años', () => {
    const start = withGarrison(startGame(1), 120)
    const far = (['sabina', 'veii', 'etruria', 'samnium', 'umbria'] as RegionId[]).find(id => !landLinks.roma.includes(id) && attackRequest(start, id))!
    expect(far).toBeDefined()
    const bridge = landLinks[far].find(id => landLinks.roma.includes(id) || landLinks.latium.includes(id))!
    // Con un ejército en Roma y la frontera lejos: marcha, no teletransporte.
    const state = own(start, ...(landLinks.roma.includes(bridge) ? [bridge] : ['latium', bridge]) as RegionId[])
    const o = landOptions(state, request(state, far))
    expect(o.garrison.here).toBe(false)
    expect(o.garrison.staging).toBeDefined()
    expect(o.garrison.years).toBeGreaterThanOrEqual(0)
    expect(o.garrison.rushed ?? 0).toBeLessThanOrEqual(o.garrison.years ?? 0)
    const sent = marchToBorder(state, 'garrison', far, false)
    if ('error' in sent) throw new Error(sent.error)
    const forces = army(sent.state).armies
    expect(forces).toHaveLength(1)
    expect(forces[0]).toMatchObject({ location: 'roma', orders: 'march', target: o.garrison.staging })
    expect(countUnits(army(sent.state).garrison)).toBe(0)
  })

  it('una plaza sin frontera propia no se puede atacar y lo dice', () => {
    const state = withGarrison(startGame(1), 80)
    const far = (['samnium', 'etruria', 'umbria', 'picenum'] as RegionId[]).find(id => attackRequest(state, id) && !landLinks[id].some(n => n === 'roma'))
    if (!far) return
    const o = landOptions(state, request(state, far))
    expect(o.hasBorder).toBe(false)
    const html = pageById('battle-force')!.render(state, '', { ...ui(), view: { battleRequest: request(state, far) } })
    expect(html).toContain('No tienes ninguna plaza fronteriza')
    expect(marchToBorder(state, 'garrison', far, false)).toHaveProperty('error')
  })

  it('el botón de atacar de la hoja solo acepta fuerzas en la frontera', () => {
    const state = withGarrison(startGame(1), 80)
    const view = ui()
    view.view.battleRequest = request(state, 'latium')
    const page = pageById('battle-force')!
    expect(page.render(state, '', view)).toContain('Destacamento de la guarnición')
    expect(page.click!('campaign-send', 'garrison', state, view, {} as HTMLElement)?.open?.page).toBe('attack-gate')
    expect(pageById('attack-gate')!.click!('gate-confirm','latium',state,view,{} as HTMLElement)?.open?.page).toBe('battle')
    expect(page.click!('campaign-send', 'a99', state, view, {} as HTMLElement)?.toast?.kind).toBe('error')
  })
})

describe('conquista: tope del ejército', () => {
  it('la guarnición de Roma ataca solo con un destacamento hasta el tope de un ejército', () => {
    const state = withGarrison(startGame(1), 1500)
    const view = ui()
    view.view.battleRequest = request(state, 'latium')
    expect(pageById('battle-force')!.render(state, '', view)).toContain('máx. 400')
    pageById('battle-force')!.click!('campaign-send', 'garrison', state, view, {} as HTMLElement)
    pageById('battle')!.render(state, '', view)
    const flow = (view.view.battle as { flow: { player: { units: Record<string, number> } } }).flow
    expect(countUnits(flow.player.units)).toBeLessThanOrEqual(400)
    expect(countUnits(flow.player.units)).toBeGreaterThan(300)
  })
})

describe('conquista: guarnición de lo conquistado', () => {
  it('cuenta la mitad de los ejércitos vecinos y una parte de la guarnición de Roma', () => {
    let state = own(withGarrison(startGame(1), 0), 'latium')
    const bare = garrisonOf(state, 'latium')
    expect(bare.present).toBe(0)
    expect(bare.missing).toBe(bare.required)
    state = withSlice(state, 'army', addRecruits(army(state), { curiaWarrior: 200 }))
    expect(garrisonOf(state, 'latium').present).toBe(Math.floor(garrisonOf(state, "latium").required * 0.5)) // la guarnición de Roma cubre como mucho la mitad
    const slice = syncSubjects(state)
    expect(subjectFacts(state, slice).garrisons.latium?.present).toBe(garrisonOf(state, "latium").present)
  })

  it('dejar guarnición separa soldados del ejército de la plaza; enviarla desde Roma los pone en marcha', () => {
    let state = own(withGarrison(startGame(1), 100), 'latium')
    const formed = formArmy(army(state), 'Legión', { curiaWarrior: 50 })
    if (!formed.ok) throw new Error(formed.error)
    state = withSlice(state, 'army', { ...formed.slice, armies: formed.slice.armies.map(f => ({ ...f, location: 'latium' as RegionId })) })
    const left = leaveGarrison(state, 'latium', 12)
    if ('error' in left) throw new Error(left.error)
    const forces = army(left.state).armies
    expect(forces.map(f => countUnits(f.units)).sort((a, b) => a - b)).toEqual([12, 38])
    expect(forces.find(f => f.name.startsWith('Guarnición'))!.location).toBe('latium')
    expect(leaveGarrison(state, 'latium', 50)).toHaveProperty('error')
    const sent = sendGarrison(state, 'latium', 20)
    if ('error' in sent) throw new Error(sent.error)
    expect(sent.sent).toBe(20)
    expect(army(sent.state).armies.find(f => f.orders === 'march')).toMatchObject({ target: 'latium', location: 'roma' })
    expect(sendGarrison(state, 'latium', 20_000)).toHaveProperty('error')
    expect(leaveGarrison(state, 'sabina', 5)).toHaveProperty('error')
  })

  it('el descuido provoca revuelta y la guarnición la evita (provincia con 0 soldados vs. con los pedidos)', () => {
    const run = (post: boolean) => {
      let state = own(withGarrison({ ...startGame(2), year: -300 }, 0), 'latium')
      let revolts = 0
      for (let i = 0; i < 40; i++) {
        if (worldOf(state).regions.latium.owner !== 'rome') state = own(state, 'latium') // una invasión ajena no cuenta aquí
        if (post) {
          const need = garrisonOf(state, 'latium').required
          state = withSlice(state, 'army', { ...army(state), armies: [{ id: 'g', name: 'Guarnición de Lacio', units: { curiaWarrior: need }, location: 'latium', orders: 'stay', morale: 80, campaignYears: 0 }], nextId: 2 })
        }
        // Aislar el efecto de la guarnición del nuevo final por hambre o insolvencia.
        state = advanceYear({...state,stock:{...state.stock,wheat:480,coins:900}})
        if (state.revolt) state = { ...state, revolt: false }
        revolts += (state.journal.at(-1)?.chronicle ?? []).filter(line => /se rebela/.test(line.text)).length
      }
      return revolts
    }
    expect(run(false)).toBeGreaterThan(0)
    expect(run(true)).toBe(0)
  })
})

describe('conquista: destino de la plaza', () => {
  it('si no se decide, al acabar el año pasa a provincia con aviso en la crónica', () => {
    const start = startGame(1)
    const world = queueSettlement(worldOf(start), { region: 'latium', year: start.year, via: 'battle' })
    const next = advanceYear(withSlice(start, 'world', world))
    expect(worldOf(next).regions.latium).toMatchObject({ owner: 'rome', status: 'province' })
    expect(next.journal.at(-1)?.chronicle?.some(line => line.text.includes('pasa a ser provincia'))).toBe(true)
  })

  it('la hoja ofrece las siete salidas con coste y efecto, y elegir una aplica botín y prestigio', () => {
    const start = startGame(1)
    const state = withSlice(start, 'world', queueSettlement(worldOf(start), { region: 'latium', year: start.year, via: 'battle' }))
    const page = pageById('settle')!
    const html = page.render(state, 'latium', ui())
    for (const title of ['Provincia', 'Reino cliente', 'Aliado', 'Saquear', 'Arrasar', 'Declarar libre', 'Tomar rehenes']) expect(html).toContain(title)
    expect(html).toContain('necesita')
    const sacked = page.click!('settle-choose', 'latium/sack', state, ui(), {} as HTMLElement)!
    expect(sacked.state!.stock.coins).toBeGreaterThan(state.stock.coins)
    expect(worldOf(sacked.state!).regions.latium.loyalty).toBe(30)
    expect(syncSubjects(sacked.state!).cities.find(c => c.region === 'latium')?.loyalty).toBe(30)
    const freed = page.click!('settle-choose', 'latium/free', state, ui(), {} as HTMLElement)!
    expect(freed.state!.glory).toBeGreaterThan(state.glory)
    expect(worldOf(freed.state!).regions.latium.owner).toBe('free')
    expect(page.click!('settle-choose', 'latium/nada', state, ui(), {} as HTMLElement)).toBeUndefined()
  })

  it('tras elegir una provincia sale el paso de guarnición con aviso si falta tropa', () => {
    const start = withGarrison(startGame(1), 0)
    const state = withSlice(start, 'world', queueSettlement(worldOf(start), { region: 'latium', year: start.year, via: 'battle' }))
    const view = ui()
    const res = pageById('settle')!.click!('settle-choose', 'latium/province', state, view, {} as HTMLElement)!
    expect(res.open).toEqual({ page: 'settle', value: 'latium' })
    const html = pageById('settle')!.render(res.state!, 'latium', view)
    expect(html).toContain('necesita')
    expect(pageById('region')!.render(res.state!, 'latium', view)).toContain('Guarnición corta')
  })
})
