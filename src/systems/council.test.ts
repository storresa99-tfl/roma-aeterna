import { describe, expect, it } from 'vitest'
import './index'
import { startGame, storageCaps } from '../game/city'
import { factionIds, type YearContext } from '../game/contracts'
import { dipAction, hasTradeRights, negotiationTerms, setTie, tieOf, type DiplomacyState, type DipCtx } from '../game/diplomacy'
import { assign, recruit, type HeroesState } from '../game/heroes'
import { decode, encode } from '../game/save'
import { surrenderPrice } from '../game/sieges'
import { foreignYear, initialStrategy, strategyOf } from '../game/strategy'
import { jointWorks, growTown, localBudget, townOf, validTown } from '../game/towns'
import type { State } from '../game/types'
import { claimRegion } from '../game/world'
import { advanceYear } from '../game/year'
import type { DipView } from '../ui/diplomacy-panel'
import { loyalty } from './council'
import { pageById, registeredSystems, withSlice, type UiContext } from './registry'
import { syncSubjects, tradeFacts } from './trade'
import { intelligence, worldOf } from './world'

const ui = (): UiContext => ({ view: {}, era: 0, year: -753, roll: () => 0 })
const click = (s: State, page: string, action: string, value: string, view = ui()) =>
  pageById(page)!.click!(action, value, s, view, {} as HTMLElement)
const dip = (s: State) => s.systems.diplomacy as DiplomacyState
const ctx = (state: State): YearContext => ({ state, era: 0, year: state.year, mods: {}, roll: () => 0.9 })
const next = (s: State, key: string) => registeredSystems().find(r => r.key === key)!.year!(s, ctx(s)).state
function province() {
  const s = startGame(21)
  s.systems.world = claimRegion(worldOf(s), 'latium')
  s.systems.subjects = syncSubjects(s)
  s.stock.coins = storageCaps(s).coins
  return s
}
describe('Consejo y continuidad', () => {
  it('migra una partida v5 sin estrategia ni ayuntamientos y rechaza un nivel inexistente', () => {
    const s = province()
    delete s.systems.strategy
    const saved = encode(s)
    expect(JSON.parse(saved).version).toBe(5)
    const loaded = decode(saved)
    expect(strategyOf(loaded)).toEqual(initialStrategy())
    expect(townOf(syncSubjects(loaded).cities[0]).population).toBeGreaterThan(0)
    expect(() => decode(encode(withSlice(loaded, 'strategy', { ...initialStrategy(), difficulty: 4 })))).toThrow()
  })
  it('completa una versión parcial v5 sin sobreescribir sus ajustes', () => {
    const s = province()
    const partial: Partial<ReturnType<typeof initialStrategy>> = { ...initialStrategy(), difficulty: 2 }
    delete partial.reserve
    delete partial.delivered
    delete partial.saveGrain
    const saved = decode(encode(withSlice(s,'strategy',partial)))
    expect(strategyOf(saved)).toMatchObject({ difficulty: 2, reserve: 0, delivered: [], saveGrain: true })
  })
  it('guarda la dificultad sin alterar el original', () => {
    const base = startGame(10)
    const level = click(base,'council','council-level','3')!.state!
    const s = decode(encode(level))
    expect(strategyOf(s).difficulty).toBe(3)
    expect(strategyOf(base).difficulty).toBe(1)
  })
  it('no repite la gloria de un legado y el registro sobrevive al guardado', () => {
    const s = province()
    strategyOf(s).delivered = ['latium','sabina','veii','etruria']
    const awarded = next(s,'strategy')
    expect(awarded.glory).toBe(s.glory + 100)
    expect(next(decode(encode(awarded)), 'strategy').glory).toBe(awarded.glory)
  })
  it('aplica la audiencia una sola vez y cobra el coste de influencia', () => {
    const s = { ...startGame(21), influence: 9 }
    const voted = click(s,'council','council-vote','familias')!.state!
    expect(voted.influence).toBe(5)
    expect(click(voted,'council','council-vote','ancianos')).toBeUndefined()
  })
  it('los honores frenan el descontento del mando sin duplicar el pago', () => {
    const s = province()
    const roster = recruit(s.systems.heroes as HeroesState,'romulo',1000).slice
    s.systems.heroes = assign(roster,'romulo','general').slice
    strategyOf(s).victories.romulo = 15
    const honored = click(s,'council','council-honor','romulo')!.state!
    expect(loyalty(honored,'romulo').value).toBeGreaterThan(loyalty(s,'romulo').value)
    expect(click(honored,'council','council-honor','romulo')).toBeUndefined()
  })
})
describe('Negociación, inteligencia y campañas', () => {
  it('firma una iniciativa una sola vez y un embargo posterior impide usar la ruta', () => {
    const s = startGame(1)
    strategyOf(s).offers.push({ from: 'etruscans', price: 4, expires: -748 })
    const deal = click(s,'council','council-accept','etruscans')!.state!
    expect(deal.stock.coins).toBe(96)
    expect(hasTradeRights(dip(deal),'etruscans',s.year)).toBe(true)
    expect(click(deal,'council','council-accept','etruscans')).toBeUndefined()
    const stop = click(deal,'council','council-embargo','etruscans')!.state!
    expect(tradeFacts(stop).regions.veii?.embargo).toBe(true)
    expect(tradeFacts({ ...stop, year: -748 }).regions.veii?.embargo).toBe(false)
  })
  it('distingue una segunda cesión válida de un duplicado y aplica el coste de un ultimátum', () => {
    const s = startGame(1)
    const c: DipCtx = { ...ui(), coins: 400, world: { ourPower: 120, territories: { faction:'etruscans', give: [],
      receive:[{id:'veii',value:0.1},{id:'etruria',value:0.1}] } } }
    const proposal = { round:0, receive:'veii', receiveMore:'etruria', pressure:true } as const
    expect(negotiationTerms(dip(s),'etruscans','exchange','none',c,0,{...proposal,receiveMore:'veii'}).reason).toContain('distintas')
    const r = dipAction(dip(s),'etruscans','exchange',c,'none',proposal)
    expect(r.territory?.receiveMore).toBe('etruria')
    expect(r.slice.fides).toBe(dip(s).fides - 6)
  })
  it('una contraoferta viable puede revisarse y firmarse sin repetir la tirada', () => {
    const s = startGame(21)
    const salt = factionIds.indexOf('etruscans') * 34133 + 'exchange'.charCodeAt(0) * 71
    for (let k = 1; k < 2500; k += 40) {
      const view = ui()
      s.seed = (salt ^ s.year ^ k) >>> 0
      click(s,'diplomacy','diplo-negotiate','etruscans/exchange',view)
      const rejected = click(s,'diplomacy','diplo-negotiate-send','etruscans',view)
      if (!(view.view.diplomacy as DipView).counter) continue
      const changed = rejected!.state!
      click(changed,'diplomacy','diplo-counter','etruscans',view)
      const deal = click(changed,'diplomacy','diplo-negotiate-send','etruscans',view)!.state!
      expect(strategyOf(deal).signed.etruscans).toBe(s.year)
      expect(deal.stock.coins).toBeLessThan(s.stock.coins)
      return
    }
    throw new Error('No se generó una contraoferta')
  })
  it('la mediación anula el ataque de terceros antes de que cambie el mapa', () => {
    const s = startGame(12)
    const plan = { from:'sabina',to:'latium',leader:'sabines',defender:'latins',due:s.year } as const
    worldOf(s).regions.sabina.strength = 500
    s.systems.diplomacy = setTie(dip(s),'sabines','latins',{kind:'enemy',since:-753})
    expect(foreignYear(s,ctx(s),{...initialStrategy(),plans:[plan]}).world.regions.latium.owner).toBe('sabines')
    const c: DipCtx = { ...ui(), coins:400, world:{ourPower:300,active:['sabines','latins']} }
    const r = dipAction(dip(s),'sabines','exchange',c,'none',{round:0,clause:'mediate',target:'latins'})
    expect(tieOf(r.slice,'sabines','latins')).toBeUndefined()
    s.systems.diplomacy = r.slice
    expect(foreignYear(s,ctx(s),{...initialStrategy(),plans:[plan]}).world.regions.latium.owner).toBe('latins')
  })
  it('el informe de espionaje se paga una vez y envejece sin contacto', () => {
    const s = startGame(3)
    const spied = click(s,'region','region-spy','veii')!.state!
    expect(intelligence(spied,'veii').error).toBe(0.05)
    expect(click(spied,'region','region-spy','veii')?.state).toBeUndefined()
    const later = { ...spied,year:-742 }
    expect(intelligence(later,'veii',new Set()).error).toBeGreaterThan(0.5)
  })
  it('solo permite comprar la rendición con víveres reducidos y tras un turno', () => {
    const siege = {target:'veii',force:'A1',supplies:50,breach:0,method:'blockade',elapsed:1} as const
    expect(surrenderPrice(siege)).toBe(180)
    expect(surrenderPrice({...siege,elapsed:0})).toBeUndefined()
    expect(surrenderPrice({...siege,supplies:51})).toBeUndefined()
  })
})
describe('Gobierno local', () => {
  it('espera a que termine el cuartel y descuenta diez habitantes por leva', () => {
    const base = province()
    const s = click(base,'town','civic-build','latium/barracks')!.state!
    expect(click(s,'town','civic-levy','latium')).toBeUndefined()
    const ready = advanceYear(advanceYear(decode(encode(s))))
    const city = syncSubjects(ready).cities[0]
    expect(townOf(city).buildings.barracks).toBe(1)
    const raised = click(ready,'town','civic-levy','latium')!.state!
    const town = townOf(syncSubjects(decode(encode(raised))).cities[0])
    expect(town.population).toBe(townOf(city).population - 10)
    expect(town.militia).toBe(10)
    expect(validTown({...town,militia:60})).toBe(false)
    expect(click(raised,'town','civic-levy','latium')).toBeUndefined()
  })
  it('aplica producción y mantenimiento local al finalizar el proyecto', () => {
    const city = syncSubjects(province()).cities[0]
    const before = localBudget(city)
    const town = growTown({...city,town:{...townOf(city),work:{kind:'market',turns:1}}},false)
    const after = localBudget({...city,town})
    expect(after.extra).toBeGreaterThan(before.extra)
    expect(after.upkeep).toBeGreaterThan(before.upkeep)
    expect(townOf(city).buildings.market).toBe(0)
  })
  it('inicia un lote de obras por el precio anunciado y no se puede repetir', () => {
    const s = province()
    s.systems.world = claimRegion(worldOf(s),'sabina')
    s.systems.subjects = syncSubjects(s)
    const { planned, price } = jointWorks(syncSubjects(s).cities, 'market', s.stock.coins)
    const choice = ['market', price, ...planned.map(p => p.region)].join('/')
    const built = click(s,'town','civic-group',choice)!.state!
    expect(price).toBe(240)
    expect(built.stock.coins).toBe(s.stock.coins - price)
    expect(syncSubjects(built).cities.every(c => c.town?.work?.kind === 'market')).toBe(true)
    expect(click(built,'town','civic-group',choice)).toBeUndefined()
  })
  it('la distribución automática responde al umbral y puede suspenderse', () => {
    const s = province()
    s.year = -450
    s.stock.wheat = storageCaps(s).wheat
    const subjects = registeredSystems().find(r => r.key === 'subjects')!
    const resolve = (state: State) => subjects.year!(state, { ...ctx(state), era: 1 }).state
    const end = resolve(s)
    expect(strategyOf(end).reserve).toBeGreaterThan(0)
    expect(end.stock.wheat).toBe(Math.ceil(storageCaps(s).wheat * 0.88))
    const paused = click(s,'council','council-grain','')!.state!
    expect(strategyOf(resolve(paused)).reserve).toBe(0)
  })
  it('recupera trigo de la reserva sin exceder la capacidad ni crear grano', () => {
    const s = province()
    strategyOf(s).reserve = 80
    const after = click(s,'council','council-return','')!.state!
    expect(after.stock.wheat + strategyOf(after).reserve).toBe(s.stock.wheat + 80)
    expect(after.stock.wheat).toBeLessThanOrEqual(storageCaps(after).wheat)
  })
})

