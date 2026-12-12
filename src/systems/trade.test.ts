import { dipAction, type DiplomacyState } from '../game/diplomacy'
import { describe, expect, it } from 'vitest'
import '../systems'
import { startGame } from '../game/city'
import { withBuildings } from '../game/test-state'
import { decode, encode } from '../game/save'
import type { State } from '../game/types'
import { claimRegion, initWorld, type WorldState } from '../game/world'
import { advanceYear } from '../game/year'
import type { SubjectsSlice, TradeSlice } from './trade'
import { pageById, pageForAction, registeredSystems, sliceOf, validateSystems, withSlice, type UiContext } from './registry'

const node = {} as HTMLElement
const ui = (view: Record<string, unknown> = {}): UiContext => ({ view, year: -753, era: 0, roll: () => 0.5 })
const trade = (s: State) => sliceOf<TradeSlice>(s, 'trade')
const subjects = (s: State) => sliceOf<SubjectsSlice>(s, 'subjects')
const world = (s: State) => sliceOf<WorldState>(s, 'world')

/** Pulsa un botón de una página registrada y devuelve el estado resultante (o el mismo si no cambia). */
function click(state: State, action: string, value = '', view: Record<string, unknown> = {}) {
  const result = pageForAction(action)!.click!(action, value, state, ui(view), node)
  return { state: result?.state ?? state, toast: result?.toast }
}
const withWorld = (state: State, changed: WorldState) => withSlice(state, 'world', changed)
const baseWorld = (state: State) => withSlice(state, 'world', initWorld(state.year))

describe('comercio y ciudades sometidas: sistemas registrados', () => {
  it('una partida nueva trae los dos slices válidos y las dos páginas', () => {
    const state = startGame(3)
    expect(trade(state).routes).toEqual([])
    expect(trade(state).currency.inflation).toBe(0)
    expect(subjects(state)).toMatchObject({ cities: [], rebels: [], culture: 0 })
    expect(validateSystems(state)).toBe(true)
    expect(registeredSystems().map(s => s.key)).toEqual(expect.arrayContaining(['trade', 'subjects']))
    expect(pageById('trade')!.render(state, '', ui())).toContain('trade')
    expect(pageById('provinces')!.render(state, '', ui())).toContain('subjects')
  })

  it('una partida antigua sin los slices los recibe al cargarla', () => {
    const state = startGame(3)
    const old = structuredClone(state)
    delete old.systems.trade
    delete old.systems.subjects
    const loaded = decode(encode(old))
    expect(trade(loaded).prices.wine).toBeGreaterThan(0)
    expect(subjects(loaded).cities).toEqual([])
    expect(validateSystems(loaded)).toBe(true)
  })

  it('sin Mercado no se compra ni se vende', () => {
    const start = startGame(3)
    const out = click({ ...start, stock: { ...start.stock, coins: 1000 } }, 'trade-buy', 'wine/10')
    expect(out.toast?.kind).toBe('error')
    expect(trade(out.state).luxuries.wine).toBe(0)
  })

  it('comprar y vender desde la página cambia las existencias y los denarios', () => {
    const start = withBuildings(startGame(3), 'market')
    const state = { ...start, stock: { ...start.stock, coins: 1000 } }
    const bought = click(state, 'trade-buy', 'wine/10')
    expect(bought.toast).toBeUndefined()
    expect(trade(bought.state).luxuries.wine).toBe(10)
    expect(bought.state.stock.coins).toBeLessThan(state.stock.coins)
    const sold = click(bought.state, 'trade-sell', 'wine/10')
    expect(trade(sold.state).luxuries.wine).toBe(0)
    expect(sold.state.stock.coins).toBeGreaterThan(bought.state.stock.coins)
    const stone = click(state, 'trade-buy', 'stone/10')
    expect(stone.state.stock.stone).toBe(state.stock.stone + 10)
    expect(stone.state.stock.coins).toBeLessThan(state.stock.coins)
  })

  it('un error de comercio se avisa sin cambiar el estado ni gastar denarios', () => {
    const state = startGame(3)
    const broke = { ...state, stock: { ...state.stock, coins: 0 } }
    const result = click(broke, 'trade-buy', 'silk/5')
    expect(result.toast?.kind).toBe('error')
    expect(result.state).toBe(broke)
  })

  it('la pestaña, el lote y el borrador se guardan en la memoria de la interfaz', () => {
    const view: Record<string, unknown> = {}
    const state = startGame(3)
    click(state, 'trade-tab', 'routes', view)
    click(state, 'trade-lot', '50', view)
    expect(view.trade).toMatchObject({ tab: 'routes', lot: 50 })
    expect(pageById('trade')!.render(state, '', ui(view))).toContain('trade-draft')
    const input = { dataset: { field: 'to' }, value: 'latium' } as unknown as HTMLInputElement
    pageById('trade')!.change!('trade-draft', input, state, ui(view))
    expect((view.trade as { draft: { to: string } }).draft.to).toBe('latium')
  })

  it('una ruta comercial da ingresos con los años', () => {
    let a = withBuildings(startGame(3), 'market')
    a = click(a, 'trade-vehicle', 'caravan').state
    expect(trade(a).caravans).toBe(1)
    a = click(a, 'trade-draft', 'to:latium').state
    const view = { trade: { draft: { to: 'latium', kind: 'land', export: 'wheat', import: 'stone', capacity: 10 } } }
    const blocked = click(a, 'trade-route-create', '', view)
    expect(blocked.toast?.message).toContain('derechos comerciales')
    const diplomacy = a.systems.diplomacy as DiplomacyState
    const signed = dipAction(diplomacy, 'latins', 'exchange', {
      year: a.year, era: 0, coins: a.stock.coins, world: { ourPower: 120 }, roll: () => 0,
    }, 'none', { round: 0, trade: true })
    expect(signed.accepted).toBe(true)
    a = withSlice(a, 'diplomacy', signed.slice)
    a = click(a, 'trade-route-create', '', view).state
    expect(trade(a).routes).toHaveLength(1)
    let b = withSlice(a, 'trade', { ...trade(a), routes: [] })
    for (let i = 0; i < 6; i++) { a = advanceYear(a); b = advanceYear(b) }
    expect(a.stock.stone).toBeGreaterThan(b.stock.stone)
    expect(a.stock.wheat).toBeLessThan(b.stock.wheat)
    expect(a.stock.coins).toBeGreaterThan(0)
    expect(validateSystems(a)).toBe(true)
  })

  it('el estado resultante de un año de comercio no tiene existencias negativas', () => {
    let state = startGame(5)
    state = { ...state, stock: { ...state.stock, coins: 5, wheat: 3 } }
    state = advanceYear(state)
    expect(Object.values(state.stock).every(n => n >= 0)).toBe(true)
  })

  it('retirar la annona provoca la revuelta de la plebe en el turno siguiente', () => {
    let state = startGame(3)
    state = { ...state, year: -300 }
    state = withSlice(state, 'trade', { ...trade(state), annona: { active: true, years: 3, pay: 'wheat', revolt: true } })
    const next = advanceYear(state)
    expect(next.revolt).toBe(true)
    expect(trade(next).annona.revolt).toBe(false)
  })

  it('una región recién poseída en el mundo aparece como ciudad sometida', () => {
    let state = baseWorld(startGame(3))
    expect(subjects(state).cities).toEqual([])
    state = withWorld(state, claimRegion(world(state), 'latium', 'province'))
    expect(pageById('provinces')!.render(state, '', ui())).toContain('Lacio')
    const next = advanceYear(state)
    expect(subjects(next).cities.map(c => c.region)).toEqual(['latium'])
    expect(subjects(next).cities[0]).toMatchObject({ status: 'province', tribute: 1 })
    expect(next.stock.coins).toBeGreaterThanOrEqual(0)
    expect(subjects(next).culture).toBeGreaterThan(0)
  })

  it('una región aliada del mundo entra como aliada y la cambiada de dueño se retira', () => {
    let state = baseWorld(startGame(3))
    state = withWorld(state, claimRegion(world(state), 'sabina', 'ally'))
    const next = advanceYear(state)
    expect(subjects(next).cities[0]).toMatchObject({ region: 'sabina', status: 'ally' })
    const lost = withWorld(next, { ...world(next), regions: { ...world(next).regions, sabina: { ...world(next).regions.sabina, owner: 'sabines', status: 'independent' } } })
    expect(subjects(advanceYear(lost)).cities).toEqual([])
  })

  it('mejorar el estatus desde la página cobra denarios y deja la mejora en marcha', () => {
    let state = baseWorld(startGame(3))
    state = withWorld(state, claimRegion(world(state), 'latium', 'ally'))
    state = withSlice(state, 'subjects', { ...subjects(state), cities: [{ region: 'latium', status: 'ally', loyalty: 90, years: 10, tribute: 1, colonists: 0 }] })
    state = { ...state, stock: { ...state.stock, coins: 5000 } }
    const upgraded = click(state, 'subject-upgrade', 'latium')
    expect(upgraded.toast).toBeUndefined()
    expect(subjects(upgraded.state).cities[0].upgrade?.to).toBe('province')
    expect(upgraded.state.stock.coins).toBeLessThan(5000)
    const tributo = click(upgraded.state, 'subject-tribute', 'latium/2')
    expect(subjects(tributo.state).cities[0].tribute).toBe(2)
  })

  it('una ciudad desleal que se rebela vuelve a ser independiente en el mundo y avisa', () => {
    let state = baseWorld(startGame(3))
    state = withWorld(state, claimRegion(world(state), 'latium', 'province'))
    state = withSlice(state, 'subjects', { ...subjects(state), cities: [{ region: 'latium', status: 'province', loyalty: 2, years: 3, tribute: 2, colonists: 0 }] })
    const hooks = registeredSystems().find(s => s.key === 'subjects')!
    const out = hooks.year!(state, { state, era: 0, year: state.year, mods: {}, roll: () => 0 })
    expect(out.signals).toContain('subjectRevolt')
    expect(subjects(out.state).cities).toEqual([])
    expect(subjects(out.state).rebels[0].region).toBe('latium')
    expect(world(out.state).regions.latium).toMatchObject({ owner: 'free', status: 'independent' })
    expect(world(out.state).regions.latium.strength).toBeGreaterThanOrEqual(subjects(out.state).rebels[0].troops)
  })

  it('el límite de cultura se alcanza con el tiempo y avisa en la crónica', () => {
    const state = startGame(3)
    const hooks = registeredSystems().find(s => s.key === 'subjects')!
    let current = withSlice(state, 'subjects', { ...subjects(state), culture: 79 })
    const out = hooks.year!(current, { state: current, era: 0, year: state.year, mods: {}, roll: () => 0.5 })
    current = out.state
    expect(subjects(current).culture).toBeGreaterThan(80)
    expect(out.chronicle?.some(c => c.text.includes('nivel 2'))).toBe(true)
  })
})
