import { describe, expect, it } from 'vitest'
import { collegia, goods, marketIds, tradeRules } from '../data/goods'
import { initialStock, type Stock } from '../data/rules'
import { startGame } from './city'
import type { Era, Mods, YearContext } from './contracts'
import { debase, isFrozen, priceIndex, proclaimEdict, quoteDebasement, revokeEdict, stepCurrency } from './currency'
import {
  addSubject, cultureLevel, initialSubjects, levies, loyaltyChange, maxCities, resolveSubjectsYear, revolt, setGovernor, setTribute,
  startUpgrade, subjectMods, tributeOf, validateAnnex, validateSubjects, validateUpgrade, type SubjectsFacts, type SubjectsState,
} from './subjects'
import {
  annonaWheat, buyVehicle, capacityPool, collegiaMods, createRoute, dissolveCollegium, foundCollegium, initialTrade, quote, quoteRoute, removeRoute,
  resolveTradeYear, routeRisk, setAnnona, spreadOf, tradeGoods, trend, unitPrice, validateRoute, validateTrade,
  type TradeFacts, type TradeState,
} from './trade'

const stock = (extra: Partial<Stock> = {}): Stock => ({ ...initialStock, coins: 100000, ...extra })
const ctx = (era: Era = 3, mods: Mods = {}, roll = 0.5, year = -100, people = 300, st = stock(), influence = 50): YearContext =>
  ({ state: { ...startGame(7), stock: st, people, influence }, era, year, mods, roll: () => roll })
const facts = (extra: Partial<TradeFacts> = {}): TradeFacts => ({
  regions: {
    britannia: { produces: ['tin'], danger: 0.5 },
    campania: { produces: ['wine'], danger: 0.1 },
    aegyptus: { produces: ['wheat', 'spices', 'silk'], danger: 0.2, port: true },
    gallia: { danger: 0.3 },
  },
  marketLevel: 3, portLevel: 2, garrison: 0, patrol: 0, ...extra,
})
const withFleet = (n = 3, ships = 2): TradeState => ({ ...initialTrade(), caravans: n, ships })
const fault = (fn: () => unknown) => { try { fn() } catch (e) { return (e as { code?: string }).code } return undefined }

describe('mercado (§6.2)', () => {
  it('comprar sube el precio, vender lo baja y la diferencia compra/venta nunca regala dinero', () => {
    const s = initialTrade()
    const bought = tradeGoods(s, 'wine', 20, stock())
    expect(bought.slice.prices.wine).toBeGreaterThan(s.prices.wine)
    expect(bought.slice.luxuries.wine).toBe(20)
    expect(bought.stock.coins).toBe(-bought.coins)
    const sold = tradeGoods(bought.slice, 'wine', -20, stock())
    expect(sold.slice.prices.wine).toBeCloseTo(s.prices.wine, 6)
    expect(sold.coins).toBeLessThan(bought.coins)
    expect(sold.slice.luxuries.wine).toBe(0)
    expect(sold.slice.volume.wine).toBe(0)
    expect(trend(bought.slice, 'wine')).toBe(1)
    expect(trend(tradeGoods(s, 'wheat', -50, stock()).slice, 'wheat')).toBe(-1)
  })

  it('compra y venta de recursos básicos mueven las existencias de la ciudad, no las de lujo', () => {
    const r = tradeGoods(initialTrade(), 'wheat', -40, stock({ wheat: 100 }))
    expect(r.stock).toEqual({ wheat: -40, coins: r.coins })
    expect(r.coins).toBeGreaterThan(0)
    expect(fault(() => tradeGoods(initialTrade(), 'wheat', -40, stock({ wheat: 10 })))).toBe('goods')
    expect(fault(() => tradeGoods(initialTrade(), 'wine', -1, stock()))).toBe('goods')
    expect(fault(() => tradeGoods(initialTrade(), 'silk', 5, stock({ coins: 10 })))).toBe('coins')
    expect(fault(() => tradeGoods(initialTrade(), 'wine', 1.5, stock()))).toBe('amount')
    expect(fault(() => tradeGoods(initialTrade(), 'wine', 1, stock(), {}, 0))).toBe('noMarket')
  })

  it('la diferencia se reduce con el nivel del Mercado y con la tecnología, con un mínimo', () => {
    expect(spreadOf({}, 1)).toBeCloseTo(0.2)
    expect(spreadOf({}, 6)).toBeLessThan(spreadOf({}, 1))
    expect(spreadOf({ tradeIncome: 0.2 }, 1)).toBeCloseTo(0.1)
    expect(spreadOf({ tradeIncome: 5 }, 20)).toBe(tradeRules.minSpread)
    const s = initialTrade()
    expect(quote(s, 'wine', 10, {}, 6).coins).toBeLessThan(quote(s, 'wine', 10, {}, 1).coins)
  })

  it('cada año el precio vuelve hacia el base (tradeRules.reversion, con ruido nulo) (con ruido nulo) y los choques lo desplazan', () => {
    const pushed = tradeGoods(initialTrade(), 'wine', 40, stock()).slice
    const gap = pushed.prices.wine - goods.wine.price
    const next = resolveTradeYear(ctx(), pushed, facts()).slice
    expect(next.prices.wine - goods.wine.price).toBeCloseTo(gap * (1 - tradeRules.reversion), 6)
    expect(next.open.wine).toBe(next.prices.wine)
    expect(next.volume.wine).toBe(0)
    let s = pushed
    for (let i = 0; i < 40; i++) s = resolveTradeYear(ctx(), s, facts()).slice
    expect(s.prices.wine).toBeCloseTo(goods.wine.price, 0)
    const drought = resolveTradeYear(ctx(), initialTrade(), facts({ shocks: { wheat: 0.3 } })).slice
    expect(drought.prices.wheat).toBeGreaterThan(goods.wheat.price * 1.2)
    for (const id of marketIds) expect(drought.prices[id]).toBeGreaterThan(0)
  })

  it('el ruido usa solo roll() y respeta los límites de precio', () => {
    const lo = resolveTradeYear(ctx(3, {}, 0), initialTrade(), facts()).slice
    const hi = resolveTradeYear(ctx(3, {}, 0.999), initialTrade(), facts()).slice
    expect(lo.prices.silk).toBeLessThan(goods.silk.price)
    expect(hi.prices.silk).toBeGreaterThan(goods.silk.price)
    const crash = tradeGoods(initialTrade(), 'silk', 100000, stock({ coins: 1e12 })).slice
    expect(crash.prices.silk).toBeLessThanOrEqual(goods.silk.price * tradeRules.maxPrice + 1e-9)
  })
})

describe('rutas y portoria (§6.3)', () => {
  const route = { to: 'britannia', kind: 'land', export: 'wine', import: 'tin', capacity: 10 } as const

  it('valida mercado, puerto, costa, capacidad, duplicados, límite y bienes', () => {
    const s = withFleet(1, 1)
    const f = facts()
    expect(validateRoute(s, route, f)).toBeNull()
    expect(validateRoute(s, route, facts({ marketLevel: 0 }))).toBe('noMarket')
    expect(validateRoute(s, { ...route, kind: 'sea' }, f)).toBe('noCoast')
    expect(validateRoute(s, { ...route, kind: 'sea', to: 'aegyptus' }, facts({ portLevel: 0 }))).toBe('noPort')
    expect(validateRoute(s, { ...route, export: 'tin' }, f)).toBe('sameGood')
    expect(validateRoute(s, { ...route, to: 'roma' }, f)).toBe('unreachable')
    expect(validateRoute(s, { ...route, capacity: 0 }, f)).toBe('amount')
    expect(validateRoute(s, { ...route, capacity: 13 }, f)).toBe('capacity')
    expect(validateRoute(initialTrade(), route, f)).toBe('capacity')
    const made = createRoute(s, route, f)
    expect(validateRoute(made, route, f)).toBe('duplicate')
    expect(validateRoute(made, { ...route, capacity: 3, import: 'oil' }, f)).toBe('capacity')
    expect(made.routes).toEqual([{ ...route, id: 1 }])
    expect(fault(() => createRoute(made, route, f))).toBe('duplicate')
    expect(removeRoute(made, 1).routes).toEqual([])
    expect(fault(() => removeRoute(made, 9))).toBe('route')
    let busy = withFleet(20, 0)
    for (const [i, to] of (['britannia', 'campania', 'aegyptus'] as const).entries()) busy = createRoute(busy, { ...route, to, capacity: 1 + i }, facts({ marketLevel: 3 }))
    expect(validateRoute(busy, { ...route, to: 'gallia' }, facts({ marketLevel: 3 }))).toBe('routeLimit')
  })

  it('la capacidad depende de caravanas o barcos, del nivel y de mods.tradeCapacity', () => {
    const f = facts({ marketLevel: 1 })
    expect(capacityPool(withFleet(1, 0), 'land', f)).toBe(12)
    expect(capacityPool(withFleet(10, 0), 'land', f)).toBe(15)
    expect(capacityPool(withFleet(10, 0), 'land', f, { tradeCapacity: 20 })).toBe(35)
    expect(capacityPool(initialTrade(), 'sea', facts({ portLevel: 0 }))).toBe(0)
    const bought = buyVehicle(initialTrade(), 'ship', stock(), f)
    expect(bought.slice.ships).toBe(1)
    expect(bought.stock).toEqual({ coins: -240, wood: -120 })
    expect(fault(() => buyVehicle(initialTrade(), 'ship', stock({ coins: 5 }), f))).toBe('coins')
    expect(fault(() => buyVehicle(initialTrade(), 'ship', stock(), facts({ portLevel: 0 })))).toBe('noPort')
  })

  it('beneficio = diferencia de precio menos aranceles y riesgo; el acuerdo elimina aranceles', () => {
    const s = withFleet()
    const q = quoteRoute(s, route, facts())
    expect(q.units).toBe(10)
    expect(q.customs).toBe(tradeRules.customs)
    expect(q.gross).toBeGreaterThan(0)
    expect(q.profit).toBeLessThan(q.gross)
    expect(q.importUnits).toBeGreaterThan(0)
    const free = quoteRoute(s, route, facts({ agreements: { free: ['britannia'] } }))
    expect(free.customs).toBe(0)
    expect(free.gross).toBeGreaterThan(q.gross)
    expect(quoteRoute(s, route, facts({ regions: { britannia: { produces: ['tin'], subject: true } } })).customs).toBe(tradeRules.subjectCustoms)
    expect(quoteRoute(s, route, facts(), {}, 4).units).toBe(4)
    const monopoly = quoteRoute(s, route, facts({ agreements: { monopoly: ['wine'] } }))
    expect(monopoly.gross).toBeGreaterThan(q.gross)
  })

  it('exportar lo que el destino ya produce barato da pérdidas', () => {
    const q = quoteRoute(withFleet(), { to: 'campania', kind: 'land', export: 'wine', import: 'oil', capacity: 10 }, facts())
    expect(q.gross).toBeLessThan(0)
  })

  it('el riesgo baja con guarnición, patrulla, calzadas, héroes, tecnología y acuerdos de protección', () => {
    const land = { to: 'britannia', kind: 'land' } as const
    const sea = { to: 'aegyptus', kind: 'sea' } as const
    const base = routeRisk(land, facts())
    expect(routeRisk(land, facts({ garrison: 100 }))).toBeLessThan(base)
    expect(routeRisk(land, facts({ roads: 1 }))).toBeLessThan(base)
    expect(routeRisk(land, facts(), { tradeRisk: 0.3 })).toBeLessThan(base)
    expect(routeRisk(land, facts({ hero: 0.3 }))).toBeLessThan(base)
    expect(routeRisk(land, facts({ agreements: { protected: ['britannia'] } }))).toBeLessThan(base)
    expect(routeRisk(sea, facts({ patrol: 10 }))).toBeLessThan(routeRisk(sea, facts()))
    expect(routeRisk(sea, facts({ garrison: 100 }))).toBeCloseTo(routeRisk(sea, facts({ garrison: 100 })))
    expect(routeRisk(land, facts({ garrison: 1e6, roads: 1 }), { tradeRisk: 5 })).toBe(tradeRules.risk.min)
    expect(routeRisk(sea, facts())).toBeGreaterThan(routeRisk({ ...sea, kind: 'land' }, facts()))
  })

  it('con roll fijo: roll bajo pierde el cargamento (sin importar ni cobrar portoria); roll alto lo entrega', () => {
    const s = createRoute(withFleet(), route, facts())
    const st = stock()
    const withWine: TradeState = { ...s, luxuries: { ...s.luxuries, wine: 25 } }
    const lost = resolveTradeYear(ctx(3, {}, 0, -100, 300, st), withWine, facts())
    expect(lost.report.routes[0]).toMatchObject({ lost: true, units: 10 })
    expect(lost.slice.luxuries.wine).toBe(12) // 25 − 10 exportados − 3 consumidos
    expect(lost.slice.luxuries.tin).toBe(0)
    expect(lost.report.portoria).toBe(0)
    expect(lost.chronicle.some(c => c.tone === 'bad' && c.text.includes('Bandidos'))).toBe(true)
    const done = resolveTradeYear(ctx(3, {}, 0.999, -100, 300, st), withWine, facts())
    expect(done.report.routes[0].lost).toBe(false)
    expect(done.report.routes[0].importUnits).toBeGreaterThan(3)
    expect(done.slice.luxuries.tin).toBe(done.report.routes[0].importUnits - 3)
    expect(done.slice.luxuries.wine).toBe(12)
    expect(done.report.portoria).toBeGreaterThan(0)
    expect(done.stock?.coins).toBe(done.report.portoria - done.report.upkeep)
    expect(done.report.upkeep).toBe(3 * 2 + 2 * 6)
  })

  it('el barco puede hundirse con roll bajo, y la ruta de recursos básicos usa las existencias de la ciudad', () => {
    const f = facts()
    let s = createRoute(withFleet(0, 2), { to: 'aegyptus', kind: 'sea', export: 'wood', import: 'silk', capacity: 20 }, f)
    const lost = resolveTradeYear(ctx(3, {}, 0, -100, 300, stock({ wood: 500 })), s, f)
    expect(lost.slice.ships).toBe(1)
    expect(lost.stock?.wood).toBe(-20)
    s = { ...s, luxuries: { ...s.luxuries } }
    const done = resolveTradeYear(ctx(3, {}, 0.999, -100, 300, stock({ wood: 500 })), s, f)
    expect(done.slice.ships).toBe(2)
    expect(done.report.routes[0].importUnits).toBeGreaterThan(0)
    const none = resolveTradeYear(ctx(3, {}, 0.999, -100, 300, stock({ wood: 0 })), s, f)
    expect(none.report.routes[0].units).toBe(0)
  })
})

describe('lujos, annona y collegia (§6.4–6.5)', () => {
  it('los lujos en existencias se consumen y dan felicidad y cultura, con tope', () => {
    let s = initialTrade()
    s = { ...s, luxuries: { ...s.luxuries, wine: 100, spices: 100, silk: 100, marble: 100, oil: 100 } }
    const out = resolveTradeYear(ctx(3, {}, 0.5, -100, 300), s, facts())
    expect(out.happiness).toBe(tradeRules.luxury.cap)
    expect(out.culture).toBe(1 + 1 + 2 + 4 + 1)
    expect(out.slice.luxuries.wine).toBe(97)
    const little = resolveTradeYear(ctx(3, {}, 0.5, -100, 3000), { ...initialTrade(), luxuries: { ...s.luxuries, wine: 15, spices: 0, silk: 0, marble: 0, oil: 0 } }, facts())
    expect(little.happiness).toBeCloseTo(1.5)
    expect(resolveTradeYear(ctx(), initialTrade(), facts()).happiness).toBe(0)
  })

  it('la annona exige época, cuesta trigo cada año y da felicidad', () => {
    expect(fault(() => setAnnona(initialTrade(), true, 2))).toBe('annonaEra')
    const on = setAnnona(initialTrade(), true, 3)
    const out = resolveTradeYear(ctx(3, {}, 0.5, -100, 1000), on, facts())
    expect(out.stock?.wheat).toBe(-annonaWheat(1000))
    expect(out.happiness).toBe(tradeRules.annona.happiness)
    expect(out.slice.annona.years).toBe(1)
    expect(out.revolt).toBe(false)
    const coins = resolveTradeYear(ctx(3, {}, 0.5, -100, 1000), setAnnona(on, true, 3, 'coins'), facts())
    expect(coins.stock?.wheat).toBeUndefined()
    expect(coins.stock?.coins).toBeLessThan(0)
  })

  it('retirar la annona tras pagarla provoca una revuelta segura; si no se había pagado no', () => {
    const on = setAnnona(initialTrade(), true, 3)
    expect(setAnnona(on, false, 3).annona.revolt).toBe(false)
    const paid = resolveTradeYear(ctx(), on, facts()).slice
    const off = setAnnona(paid, false, 3)
    expect(off.annona).toMatchObject({ active: false, revolt: true })
    const out = resolveTradeYear(ctx(3, {}, 0.99), off, facts())
    expect(out.revolt).toBe(true)
    expect(out.signals).toContain('choice')
    expect(out.slice.annona.revolt).toBe(false)
    expect(out.happiness).toBe(0)
    expect(resolveTradeYear(ctx(3, {}, 0.99), out.slice, facts()).revolt).toBe(false)
  })

  it('si no hay con qué pagar la annona se suspende y estalla la revuelta', () => {
    const on = setAnnona(initialTrade(), true, 3)
    const out = resolveTradeYear(ctx(3, {}, 0.5, -100, 1000, stock({ wheat: 5 })), on, facts())
    expect(out.revolt).toBe(true)
    expect(out.slice.annona.active).toBe(false)
    expect(out.stock?.wheat).toBeUndefined()
  })

  it('los collegia exigen época, denarios e influencia, suman mods y piden favores cada año', () => {
    const w = { coins: 1000, influence: 20 }
    expect(fault(() => foundCollegium(initialTrade(), 'merchants', 2, w))).toBe('collegiumEra')
    expect(fault(() => foundCollegium(initialTrade(), 'merchants', 3, { coins: 1, influence: 20 }))).toBe('coins')
    expect(fault(() => foundCollegium(initialTrade(), 'merchants', 3, { coins: 1000, influence: 1 }))).toBe('influence')
    const f = foundCollegium(initialTrade(), 'merchants', 3, w)
    expect(f.influence).toBe(-collegia.merchants.cost.influence)
    expect(fault(() => foundCollegium(f.slice, 'merchants', 3, w))).toBe('collegiumOwned')
    expect(collegiaMods(f.slice)).toEqual({ tradeIncome: 0.1 })
    const year = resolveTradeYear(ctx(3, {}, 0.5, -100, 300, stock(), 10), f.slice, facts())
    expect(year.influence).toBe(-1)
    const broke = resolveTradeYear(ctx(3, {}, 0.5, -100, 300, stock(), 0), f.slice, facts())
    expect(broke.slice.collegia).toEqual([])
    expect(dissolveCollegium(f.slice, 'merchants').collegia).toEqual([])
    expect(fault(() => dissolveCollegium(initialTrade(), 'smiths'))).toBe('collegiumMissing')
  })
})

describe('moneda e inflación (§6.6)', () => {
  it('rebajar la moneda da denarios de golpe e inflación que sube los precios y decae con los años', () => {
    const s = initialTrade()
    const d = debase(s.currency, 3, -100, 1000)
    expect(d.coins).toBe(2000)
    expect(d.currency.inflation).toBeCloseTo(0.08)
    expect(d.currency.purity).toBeCloseTo(0.9)
    const inflated: TradeState = { ...s, currency: d.currency }
    expect(priceIndex(inflated)).toBeCloseTo(1.08)
    expect(unitPrice(inflated, 'wine')).toBeCloseTo(goods.wine.price * 1.08)
    let cur = d.currency
    const first = cur.inflation
    for (let i = 0; i < 10; i++) cur = stepCurrency(cur, 3, {}, () => 0.5).currency
    expect(cur.inflation).toBeLessThan(first * 0.5)
    expect(cur.inflation).toBeGreaterThan(0)
    for (let i = 0; i < 100; i++) cur = stepCurrency(cur, 3, {}, () => 0.5).currency
    expect(cur.inflation).toBeLessThan(0.001)
  })

  it('la reincidencia agrava la inflación; la tecnología la modera; hay época mínima y suelo de plata', () => {
    let c = initialTrade().currency
    c = debase(c, 3, -100, 100).currency
    expect(quoteDebasement(c, -99, 100).inflation).toBeGreaterThan(0.08)
    expect(quoteDebasement(c, -80, 100).inflation).toBeCloseTo(0.08)
    expect(quoteDebasement(c, -99, 100, { inflation: -0.5 }).inflation).toBeLessThan(quoteDebasement(c, -99, 100).inflation)
    expect(fault(() => debase(initialTrade().currency, 2, -100, 100))).toBe('currencyEra')
    let weak = initialTrade().currency
    for (let i = 0; i < 9; i++) weak = debase(weak, 3, -100 + i * 20, 100).currency
    expect(fault(() => debase(weak, 3, 100, 100))).toBe('purity')
  })

  it('en la crisis del siglo III la inflación sube sola; fuera de ella no', () => {
    let crisis = initialTrade().currency
    for (let i = 0; i < 20; i++) crisis = stepCurrency(crisis, 5, {}, () => 0.5).currency
    expect(crisis.inflation).toBeGreaterThan(0.2)
    let calm = initialTrade().currency
    for (let i = 0; i < 20; i++) calm = stepCurrency(calm, 4, {}, () => 0.5).currency
    expect(calm.inflation).toBe(0)
    const handled = stepCurrency(initialTrade().currency, 5, { inflation: -1 }, () => 0.5).currency
    expect(handled.inflation).toBe(0)
  })

  it('el edicto de precios máximos congela precios y causa escasez; al terminar reaparece la inflación oculta', () => {
    expect(fault(() => proclaimEdict(initialTrade().currency, 5))).toBe('edictEra')
    let s: TradeState = { ...initialTrade(), currency: { ...initialTrade().currency, inflation: 0.3 } }
    s = { ...s, currency: proclaimEdict(s.currency, 6) }
    expect(isFrozen(s)).toBe(true)
    expect(fault(() => proclaimEdict(s.currency, 6))).toBe('edictActive')
    const bought = tradeGoods(s, 'wheat', 30, stock())
    expect(bought.slice.prices.wheat).toBe(s.prices.wheat)
    expect(fault(() => tradeGoods(bought.slice, 'wheat', 30, stock()))).toBe('shortage')
    const r = resolveTradeYear(ctx(6, {}, 0.99), s, facts({ shocks: { wheat: 1 } }))
    expect(r.slice.prices.wheat).toBe(s.prices.wheat)
    expect(r.happiness).toBe(tradeRules.currency.edictHappiness)
    expect(r.slice.currency.inflation).toBe(0.3)
    expect(quoteRoute(s, { to: 'britannia', kind: 'land', export: 'wine', import: 'tin', capacity: 10 }, facts()).importUnits)
      .toBeLessThan(quoteRoute({ ...s, currency: { ...s.currency, edict: null } }, { to: 'britannia', kind: 'land', export: 'wine', import: 'tin', capacity: 10 }, facts()).importUnits)
    let cur = s.currency
    for (let i = 0; i < tradeRules.currency.edictYears; i++) cur = stepCurrency(cur, 6, {}, () => 0.5).currency
    expect(cur.edict).toBeNull()
    expect(cur.cooldown).toBeGreaterThan(0)
    expect(fault(() => proclaimEdict(cur, 6))).toBe('edictCooldown')
    expect(revokeEdict({ ...s.currency }).edict).toBeNull()
    expect(fault(() => revokeEdict(cur))).toBe('noEdict')
  })

  it('priceIndex acepta el estado de comercio o la moneda, y sube los costes de la flota', () => {
    const s = initialTrade()
    expect(priceIndex(s)).toBe(1)
    expect(priceIndex(s.currency)).toBe(1)
    const inflated: TradeState = { ...withFleet(1, 0), currency: { ...s.currency, inflation: 0.5 } }
    expect(resolveTradeYear(ctx(), inflated, facts()).report.upkeep).toBe(3)
  })
})

describe('validación y serialización del comercio', () => {
  it('un estado nuevo, tras años y tras JSON es válido; los estados rotos se detectan', () => {
    let s = createRoute(withFleet(), { to: 'britannia', kind: 'land', export: 'wine', import: 'tin', capacity: 10 }, facts())
    for (let i = 0; i < 5; i++) s = resolveTradeYear(ctx(3, {}, 0.5 + i / 20), s, facts()).slice
    expect(validateTrade(initialTrade())).toEqual([])
    expect(validateTrade(s)).toEqual([])
    expect(validateTrade(JSON.parse(JSON.stringify(s)))).toEqual([])
    expect(validateTrade({ ...s, prices: { ...s.prices, wine: -1 } })).toContain('price.wine')
    expect(validateTrade({ ...s, caravans: 1.5 })).toContain('caravans')
    expect(validateTrade({ ...s, routes: [...s.routes, s.routes[0]] }).length).toBeGreaterThan(0)
    expect(validateTrade({ ...s, collegia: ['smiths', 'smiths'] })).toContain('collegia')
  })
})

// ── Ciudades sometidas ─────────────────────────────────────────────────────────
const sf = (extra: Partial<SubjectsFacts> = {}): SubjectsFacts => ({
  culture: 500,
  regions: {
    sicilia: { mods: { 'production.wheat': 0.1 }, tribute: 100, yield: { wheat: 20 }, levies: 10 },
    citerior: { mods: { 'production.iron': 0.2 }, tribute: 60 },
    gallia: { tribute: 50 },
    africa: {},
  },
  garrisons: { sicilia: { required: 40, present: 40 }, citerior: { required: 40, present: 40 }, gallia: { required: 40, present: 40 } },
  ...extra,
})
const sctx = (roll = 0.99, mods: Mods = {}) => ctx(3, mods, roll)
const city = (s: SubjectsState, region: string) => s.cities.find(c => c.region === region)!

describe('cultura y límite de ciudades (§9.1)', () => {
  it('cada nivel cuesta más que el anterior y el límite de ciudades es el nivel', () => {
    expect(cultureLevel(0).level).toBe(1)
    expect(cultureLevel(79).level).toBe(1)
    expect(cultureLevel(80).level).toBe(2)
    expect(cultureLevel(80 + 120).level).toBe(3)
    expect(cultureLevel(80 + 120 + 180).level).toBe(4)
    expect(cultureLevel(100)).toMatchObject({ level: 2, into: 20, needed: 120 })
    const costs = [1, 2, 3, 4, 5].map(l => cultureLevel(0).needed * 1.5 ** (l - 1))
    expect(costs[4]).toBeGreaterThan(costs[0] * 4)
    expect(maxCities(0)).toBe(1)
  })

  it('no se pueden someter más ciudades que el límite, ni repetidas, ni Roma, ni regiones sin datos', () => {
    const f = sf({ culture: 80 })
    let s = addSubject(initialSubjects(), 'sicilia', 'conquest', f)
    expect(maxCities(f.culture)).toBe(2)
    expect(validateAnnex(s, 'sicilia', f)).toBe('subjectOwned')
    expect(validateAnnex(s, 'roma', f)).toBe('subjectRegion')
    expect(validateAnnex(s, 'dacia', f)).toBe('subjectRegion')
    s = addSubject(s, 'gallia', 'diplomacy', f)
    expect(validateAnnex(s, 'africa', f)).toBe('subjectCap')
    expect(fault(() => addSubject(s, 'africa', 'conquest', f))).toBe('subjectCap')
    expect(city(s, 'sicilia')).toMatchObject({ status: 'province', loyalty: 45 })
    expect(city(s, 'gallia')).toMatchObject({ status: 'ally', loyalty: 70 })
  })
})

describe('lealtad, tributo y revueltas (§9.4)', () => {
  const base = (): SubjectsState => {
    const s = addSubject(addSubject(initialSubjects(), 'sicilia', 'conquest', sf()), 'citerior', 'diplomacy', sf())
    return { ...s, cities: s.cities.map(c => c.region === 'sicilia' ? { ...c, loyalty: 60 } : c) }
  }

  it('sin guarnición suficiente la lealtad baja; con guarnición completa sube', () => {
    const ok = loyaltyChange(city(base(), 'sicilia'), sf())
    const bare = loyaltyChange(city(base(), 'sicilia'), sf({ garrisons: { sicilia: { required: 40, present: 0 } } }))
    expect(ok.parts.garrison).toBeGreaterThan(0)
    expect(bare.parts.garrison).toBeLessThan(0)
    expect(bare.total).toBeLessThan(ok.total)
    let s = base()
    s = { ...s, cities: s.cities.map(c => ({ ...c, years: 10 })) } // fuera del periodo de pacificación
    const f = sf({ garrisons: { sicilia: { required: 40, present: 0 }, citerior: { required: 40, present: 40 } } })
    for (let i = 0; i < 4; i++) s = resolveSubjectsYear(sctx(), s, f).slice
    expect(city(s, 'sicilia').loyalty).toBeLessThan(45)
    expect(city(s, 'citerior').loyalty).toBeGreaterThan(70)
  })

  it('pacificación: tras someter una plaza el castigo por guarnición corta es mucho más suave, y hasta el 60 % no hay castigo', () => {
    const fresh = { ...city(base(), 'sicilia'), years: 1 }
    const old = { ...fresh, years: 12 }
    const bare = sf({ garrisons: { sicilia: { required: 40, present: 0 } } })
    expect(loyaltyChange(fresh, bare).parts.garrison).toBeGreaterThan(loyaltyChange(old, bare).parts.garrison * 0.5)
    expect(loyaltyChange(fresh, bare).parts.garrison).toBeCloseTo(loyaltyChange(old, bare).parts.garrison * 0.35, 5)
    const enough = sf({ garrisons: { sicilia: { required: 40, present: 25 } } })
    expect(loyaltyChange(old, enough).parts.garrison).toBe(0)
    expect(loyaltyChange(old, sf({ garrisons: { sicilia: { required: 40, present: 10 } } })).parts.garrison).toBeLessThan(0)
  })

  it('por debajo de 25 hay revuelta con roll bajo (señal subjectRevolt y ciudad rebelde); con roll alto solo aviso', () => {
    const weak: SubjectsState = { ...base(), cities: base().cities.map(c => c.region === 'sicilia' ? { ...c, loyalty: 10 } : c) }
    const f = sf({ garrisons: { sicilia: { required: 40, present: 0 }, citerior: { required: 40, present: 40 } } })
    expect(revolt(city(weak, 'sicilia'), f)).toBeGreaterThan(0.2)
    expect(revolt(city(base(), 'sicilia'), f)).toBe(0)
    const out = resolveSubjectsYear(sctx(0), weak, f)
    expect(out.revolts).toEqual(['sicilia'])
    expect(out.signals).toContain('subjectRevolt')
    expect(out.slice.cities.map(c => c.region)).toEqual(['citerior'])
    expect(out.slice.rebels).toEqual([{ region: 'sicilia', year: -100, troops: 60 }])
    expect(out.chronicle.some(c => c.tone === 'bad' && c.text.includes('Sicilia'))).toBe(true)
    const calm = resolveSubjectsYear(sctx(0.999), weak, f)
    expect(calm.revolts).toEqual([])
    expect(calm.signals).toContain('subjectRevolt')
    expect(calm.slice.cities.length).toBe(2)
    expect(validateSubjects(out.slice, f)).toEqual([])
    expect(addSubject(out.slice, 'sicilia', 'conquest', f).rebels).toEqual([])
    const garrisoned = sf({ garrisons: { sicilia: { required: 40, present: 40 }, citerior: { required: 40, present: 40 } } })
    expect(revolt(city(weak, 'sicilia'), garrisoned)).toBeLessThan(revolt(city(weak, 'sicilia'), f))
    expect(revolt(city({ ...weak, cities: weak.cities.map(c => ({ ...c, status: 'municipium' as const, loyalty: 10 })) }, 'sicilia'), f))
      .toBeLessThan(revolt(city(weak, 'sicilia'), f))
  })

  it('el tributo depende de estatus, nivel de tributo y lealtad; el año ingresa denarios y pasivos', () => {
    const s = base()
    const t = (region: string) => tributeOf(city(s, region), sf()).net
    expect(t('sicilia')).toBe(100)
    expect(t('citerior')).toBe(Math.round(60 * 0.4))
    const high = setTribute(s, 'sicilia', 2)
    expect(tributeOf(city(high, 'sicilia'), sf()).net).toBe(160)
    expect(loyaltyChange(city(high, 'sicilia'), sf()).total).toBeLessThan(loyaltyChange(city(s, 'sicilia'), sf()).total)
    expect(tributeOf({ ...city(s, 'sicilia'), loyalty: 20 }, sf()).net).toBe(70)
    expect(tributeOf(city(s, 'sicilia'), sf(), { taxes: 0.1 }).net).toBe(110)
    const out = resolveSubjectsYear(sctx(), s, sf())
    expect(out.tribute).toBe(124)
    expect(out.stock).toEqual({ wheat: 20, coins: 124 })
    expect(out.levies).toBe(3)
    expect(out.mods).toEqual({ 'production.wheat': 0.1, 'production.iron': 0.2 * 0.5 })
    expect(subjectMods(s, sf())).toEqual(out.mods)
    expect(levies(s, sf())).toBe(3)
  })

  it('un gobernador suma lealtad y mods; uno corrupto se queda parte del tributo; un héroe solo gobierna una ciudad', () => {
    const f = sf({ governors: { camilo: { skill: 1, mods: { culture: 0.05 } }, ladron: { skill: 0.5, corrupt: true } } })
    let s = setGovernor(base(), 'sicilia', 'camilo', f)
    expect(fault(() => setGovernor(s, 'citerior', 'camilo', f))).toBe('governorBusy')
    expect(fault(() => setGovernor(s, 'citerior', 'nadie', f))).toBe('governorMissing')
    expect(fault(() => setGovernor(s, 'dacia', 'camilo', f))).toBe('subjectMissing')
    expect(loyaltyChange(city(s, 'sicilia'), f).parts.governor).toBe(3)
    expect(subjectMods(s, f).culture).toBe(0.05)
    s = setGovernor(setGovernor(s, 'sicilia', undefined, f), 'sicilia', 'ladron', f)
    expect(tributeOf(city(s, 'sicilia'), f).corrupt).toBe(15)
    expect(loyaltyChange(city(s, 'sicilia'), f).parts.governor).toBeCloseTo(-0.5)
    expect(resolveSubjectsYear(sctx(), s, f).chronicle.some(c => c.text.includes('se queda'))).toBe(true)
  })

  it('si la cultura cae por debajo del número de ciudades, todas pierden lealtad', () => {
    const s = base()
    const f = sf({ culture: 0 })
    expect(loyaltyChange(city(s, 'sicilia'), f, true).parts.overextended).toBeLessThan(0)
    const out = resolveSubjectsYear(sctx(), s, f)
    expect(out.chronicle.some(c => c.text.includes('cultura'))).toBe(true)
    expect(validateSubjects(s, f)).toContain('cap')
  })
})

describe('estatus (§9.2) y colonos', () => {
  const start = (): SubjectsState => ({ ...addSubject(initialSubjects(), 'sicilia', 'diplomacy', sf()) })
  const aged = (years: number, loyalty = 80, status: 'ally' | 'province' | 'colony' = 'ally'): SubjectsState =>
    ({ ...start(), cities: [{ ...start().cities[0], years, loyalty, status }] })
  const wallet = { coins: 5000, people: 500 }

  it('exige tiempo, lealtad, denarios y, para municipio, ciudadanía; cobra y descuenta colonos al pasar a colonia', () => {
    expect(validateUpgrade(start(), 'sicilia', sf(), wallet)).toBe('subjectYears')
    expect(validateUpgrade(aged(5, 30), 'sicilia', sf(), wallet)).toBe('subjectLoyalty')
    expect(validateUpgrade(aged(5), 'sicilia', sf(), { coins: 10, people: 500 })).toBe('coins')
    expect(validateUpgrade(aged(5), 'dacia' as never, sf(), wallet)).toBe('subjectMissing')
    const p = startUpgrade(aged(5), 'sicilia', sf(), wallet)
    expect(p.stock).toEqual({ coins: -330 })
    expect(p.people).toBeCloseTo(0)
    expect(city(p.slice, 'sicilia').upgrade).toEqual({ to: 'province', years: 2 })
    expect(validateUpgrade(p.slice, 'sicilia', sf(), wallet)).toBe('subjectUpgrading')
    const c = startUpgrade(aged(6, 80, 'province'), 'sicilia', sf(), wallet)
    expect(c.people).toBe(-80)
    expect(c.stock).toEqual({ coins: -660 })
    expect(city(c.slice, 'sicilia').colonists).toBe(80)
    expect(validateUpgrade(aged(6, 80, 'province'), 'sicilia', sf(), { coins: 5000, people: 10 })).toBe('subjectPeople')
    expect(validateUpgrade(aged(9, 90, 'colony'), 'sicilia', sf(), wallet)).toBe('subjectCitizenship')
    expect(validateUpgrade(aged(9, 90, 'colony'), 'sicilia', sf({ citizenship: true }), wallet)).toBeNull()
    expect(validateUpgrade({ ...aged(9, 90), cities: [{ ...aged(9, 90).cities[0], status: 'municipium' }] }, 'sicilia', sf({ citizenship: true }), wallet)).toBe('subjectMax')
  })

  it('el cambio de estatus termina tras sus años, cambia el estatus y ajusta la lealtad; el coste crece con las ciudades', () => {
    let s = startUpgrade(aged(5), 'sicilia', sf(), wallet).slice
    const before = city(s, 'sicilia').loyalty
    s = resolveSubjectsYear(sctx(), s, sf()).slice
    expect(city(s, 'sicilia').status).toBe('ally')
    const done = resolveSubjectsYear(sctx(), s, sf())
    expect(city(done.slice, 'sicilia')).toMatchObject({ status: 'province', years: 0, upgrade: undefined })
    expect(city(done.slice, 'sicilia').loyalty).toBeLessThan(before)
    expect(done.chronicle.some(c => c.tone === 'good' && c.text.includes('provincia'))).toBe(true)
    expect(validateSubjects(done.slice, sf())).toEqual([])
    const two = addSubject(aged(5), 'gallia', 'diplomacy', sf())
    expect(startUpgrade(two, 'sicilia', sf(), wallet).stock.coins).toBe(-360)
  })

  it('un estado inválido se detecta y el estado sobrevive a JSON', () => {
    const s = resolveSubjectsYear(sctx(), start(), sf()).slice
    expect(validateSubjects(JSON.parse(JSON.stringify(s)))).toEqual([])
    expect(validateSubjects({ ...s, cities: [{ ...s.cities[0], loyalty: 130 }] })).toContain('loyalty.sicilia')
    expect(validateSubjects({ ...s, cities: [s.cities[0], s.cities[0]] })).toContain('dup.sicilia')
    expect(validateSubjects({ ...s, rebels: [{ region: 'sicilia', year: 1, troops: 1 }] })).toContain('rebels')
  })
})

it('conserva hasta veinte cierres reales sin exigir historial a guardados anteriores', () => {
  let slice = initialTrade()
  expect(validateTrade(slice)).toEqual([])
  for (let year = 1; year <= 25; year++) {
    slice = resolveTradeYear(ctx(3, {}, 0.5, year), slice, facts({ shocks: { wheat: 0.08 } })).slice
  }
  expect(slice.priceHistory?.map(entry => entry.year)).toEqual(Array.from({ length: 20 }, (_, i) => i + 6))
  expect(slice.priceHistory?.at(-1)?.prices.wheat).toBeCloseTo(unitPrice(slice, 'wheat'))
  expect(slice.priceHistory?.[0].prices.wheat).toBeLessThan(slice.priceHistory!.at(-1)!.prices.wheat)
  expect(validateTrade(slice)).toEqual([])
})
