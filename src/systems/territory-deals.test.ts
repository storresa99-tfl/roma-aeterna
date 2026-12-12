import { describe, expect, it } from 'vitest'
import { emptyArmy, type ArmyState } from '../game/army'
import { startGame } from '../game/city'
import { factionIds, type RegionId } from '../game/contracts'
import { dipAction, type DiplomacyState } from '../game/diplomacy'
import { assign, recordOf, recruit, type HeroesState } from '../game/heroes'
import { decode, encode } from '../game/save'
import type { State } from '../game/types'
import { claimRegion, queueSettlement } from '../game/world'
import { advanceYear } from '../game/year'
import '../systems'
import { pageById, withSlice, type UiContext } from './registry'
import { reportsOf } from './reports'
import { territoryOptions } from './territory-deals'
import { syncSubjects } from './trade'
import { worldOf } from './world'

const faction = 'etruscans'
const page = () => pageById('diplomacy')!
const townDeal = (state: State, view: UiContext) => {
  page().render(state, faction, view)
  page().click!('diplo-negotiate', `${faction}/exchange`, state, view, {} as HTMLElement)
  for (const [direction, value] of [['give', 'latium'], ['receive', 'veii']]) {
    const field = { value, dataset: { direction } } as unknown as HTMLSelectElement
    page().change!('diplo-territory', field, state, view)
  }
}
function setup() {
  let state = startGame(1)
  // Una tirada reproducible inferior a las condiciones de aceptación del intercambio.
  const salt = factionIds.indexOf(faction) * 34133 + 'exchange'.charCodeAt(0) * 71
  state = { ...withSlice(state, 'world', claimRegion(worldOf(state), 'latium')), seed: (salt ^ state.year ^ 1) >>> 0 }
  state = withSlice(state, 'subjects', syncSubjects(state))
  const ui: UiContext = { view: {}, era: 0, year: state.year, roll: () => 0 }
  return { state, ui }
}
const send = (state: State, view: UiContext) => page().click!('diplo-negotiate-send', faction, state, view, {} as HTMLElement)

describe('cesiones territoriales negociadas', () => {
  it('firma las dos cesiones y el pago juntos. El mapa y las provincias sobreviven al guardado v5', () => {
    const { state: initial, ui } = setup()
    const heroes = recruit(initial.systems.heroes as HeroesState, 'romulo', 1_000).slice
    const state = withSlice(initial, 'heroes', assign(heroes, 'romulo', 'governor', 'latium').slice)
    townDeal(state, ui)
    const html = page().render(state, faction, ui)
    expect(html).toContain('value="latium" selected')
    expect(html).toContain('value="veii" selected')
    page().click!('diplo-clause', `${faction}/pay`, state, ui, {} as HTMLElement)

    const result = send(state, ui)
    expect(result?.state).toBeDefined()
    const saved = decode(encode(result!.state!))
    expect(JSON.parse(encode(saved)).version).toBe(5)
    expect(worldOf(saved).regions.latium).toMatchObject({ owner: faction, status: 'independent' })
    expect(worldOf(saved).regions.veii).toMatchObject({ owner: 'rome', status: 'province' })
    expect(worldOf(saved).scouted).toContain('latium')
    expect(syncSubjects(saved).cities.map(city => city.region)).toEqual(['veii'])
    expect(recordOf(saved.systems.heroes as HeroesState, 'romulo')?.role).toBe('idle')
    expect(saved.stock.coins).toBe(state.stock.coins - 12)
    expect(reportsOf(saved).items[0]).toMatchObject({
      title: 'Acuerdo territorial', detail: 'Roma cede Lacio. Roma recibe Veyes.', action: { page: 'map', value: 'veii' },
    })
    const followingYear = advanceYear(saved)
    expect(worldOf(followingYear).regions.latium.owner).toBe(faction)
    expect(syncSubjects(followingYear).cities.map(city => city.region)).toEqual(['veii'])
  })

  it('descarta el trato completo si una plaza pactada queda en disputa antes de firmar', () => {
    const { state, ui } = setup()
    townDeal(state, ui)
    const world = queueSettlement(worldOf(state), { region: 'veii', year: state.year, via: 'battle' })
    const changed = withSlice(state, 'world', world)
    const result = send(changed, ui)
    expect(result?.toast?.message).toContain('ya no puede cederse')
    expect(result?.state).toBeUndefined()
    expect(worldOf(changed).regions.latium.owner).toBe('rome')
    expect(worldOf(changed).regions.veii.owner).toBe(faction)
  })

  it('excluye Roma, los aliados locales, las plazas desconocidas y las guarniciones desplegadas', () => {
    const { state } = setup()
    const worldKnown = new Set<RegionId>(['roma', 'veii', 'latium'])
    const army: ArmyState = {
      ...emptyArmy(), armies: [{ id: 'a1', name: 'Guardia', units: { curiaWarrior: 10 }, morale: 70,
        location: 'latium', orders: 'stay', campaignYears: 0 }],
    }
    const options = territoryOptions(withSlice(state, 'army', army), faction, worldKnown)
    expect(options.give).toEqual([])
    expect(options.receive.map(option => option.id)).toEqual(['veii'])
    const allied = withSlice(state, 'world', claimRegion(worldOf(state), 'latium', 'ally'))
    expect(territoryOptions(allied, faction, worldKnown).give).toEqual([])
  })

  it('un rechazo no materializa ni el pago ni las cesiones', () => {
    const { state } = setup()
    const diplomacy = state.systems.diplomacy as DiplomacyState
    const territories = territoryOptions(state, faction, new Set(['latium', 'veii']))
    const result = dipAction(diplomacy, faction, 'exchange', {
      year: state.year, era: 0, coins: state.stock.coins, roll: () => 0.999,
      world: { ourPower: 1, territories },
    }, 'none', { round: 0, give: 'latium', receive: 'veii', payment: 12 })
    expect(result.accepted).toBe(false)
    expect(result.cost).toBeUndefined()
    expect(result.territory).toBeUndefined()
  })

  it('admite una cesión sin exigir otras cláusulas y valora el sentido de la entrega', () => {
    const { state } = setup()
    const diplomacy = state.systems.diplomacy as DiplomacyState
    const territories = territoryOptions(state, faction, new Set(['latium', 'veii']))
    const ctx = { year: state.year, era: 0 as const, coins: state.stock.coins, roll: () => 0, world: { ourPower: 1, territories } }
    const offered = dipAction(diplomacy, faction, 'exchange', ctx, 'none', { round: 0, give: 'latium' })
    const requested = dipAction(diplomacy, faction, 'exchange', ctx, 'none', { round: 0, receive: 'veii' })
    expect(offered).toMatchObject({ accepted: true, territory: { give: 'latium' } })
    expect(requested).toMatchObject({ accepted: true, territory: { receive: 'veii' } })
    expect(offered.chance).toBeGreaterThan(requested.chance!)
  })
})
