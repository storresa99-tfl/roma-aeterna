// Comercio (§6.2–6.5): mercado de oferta y demanda, rutas, portoria, lujos, annona y collegia.
// Lógica pura. Los datos de regiones, guarniciones, flota y acuerdos entran como parámetros (TradeFacts).
import {
  baseGoods, collegia, goods, isLuxury, luxuryIds, marketIds, tradeRules, type BaseGood, type CollegiumId, type MarketId,
} from '../data/goods'
import { type Stock } from '../data/rules'
import { tt, type TradeErrorCode } from '../data/text-trade'
import { regionIds, type Chronicle, type Era, type GoodId, type Mods, type RegionId, type YearContext, type YearOutcome } from './contracts'
import { initialCurrency, isFrozen, priceIndex, stepCurrency, validateCurrency, type CurrencyState } from './currency'
import type { Signal } from './types'

export class TradeFault extends Error {
  constructor(public readonly code: TradeErrorCode) { super(code) }
}

export type RouteKind = 'land' | 'sea'
export type Route = { id: number; escort?: string; to: RegionId; kind: RouteKind; export: MarketId; import: MarketId; capacity: number }
export type RouteInput = Omit<Route, 'id' | 'escort'>
export type Vehicle = keyof typeof tradeRules.vehicles
export type Pay = 'wheat' | 'coins'
export type PriceSample = { year: number; prices: Record<MarketId, number> }
export const priceHistoryYears = 20
export type Contract = { to: RegionId; good: MarketId; amount: number; deadline: number; coins: number }
export type TradeState = {
  contract?: Contract
  lastContract?: number
  priceHistory?: PriceSample[]
  /** Precio real (sin inflación) de cada bien en el mercado de Roma. */
  prices: Record<MarketId, number>
  /** Precio al empezar el año: la flecha de tendencia compara con él. */
  open: Record<MarketId, number>
  /** Unidades netas compradas (+) o vendidas (−) este año. */
  volume: Record<MarketId, number>
  luxuries: Record<GoodId, number>
  caravans: number
  ships: number
  routes: Route[]
  nextRoute: number
  /** `revolt`: se retiró el reparto de gra y la plebe se alza en la próxima resolución. */
  annona: { active: boolean; years: number; pay: Pay; revolt: boolean }
  /** Venta automática: lo que desborda el almacén al acabar el año se vende en el Mercado en vez de perderse. */
  autoSell?: boolean
  collegia: CollegiumId[]
  currency: CurrencyState
}
const record = <T>(make: (id: MarketId) => T) => Object.fromEntries(marketIds.map(id => [id, make(id)])) as Record<MarketId, T>
export const initialTrade = (): TradeState => ({
  prices: record(id => goods[id].price), open: record(id => goods[id].price), volume: record(() => 0),
  luxuries: Object.fromEntries(luxuryIds.map(id => [id, 0])) as Record<GoodId, number>,
  caravans: 0, ships: 0, routes: [], nextRoute: 1,
  annona: { active: false, years: 0, pay: 'wheat', revolt: false }, collegia: [], currency: initialCurrency(),
})

/** Datos de una región de destino (vienen de data/regions.ts del motor). */
export type RegionTrade = {
  produces?: readonly MarketId[]; demands?: readonly MarketId[]
  /** Peligrosidad 0–1 (bandidos / piratas). */
  scarcity?: Partial<Record<MarketId, number>>
  danger?: number
  port?: boolean
  /** Ciudad sometida o aliada: aranceles mínimos. */
  subject?: boolean
  embargo?: boolean
  needsRights?: boolean
}
export type TradeAgreements = { free?: readonly RegionId[]; protected?: readonly RegionId[]; commercial?: readonly RegionId[]; monopoly?: readonly MarketId[] }
export type TradeFacts = {
  regions: Partial<Record<RegionId, RegionTrade>>
  marketLevel: number
  portLevel: number
  /** Tropas de guarnición que vigilan los caminos. */
  garrison: number
  /** Naves de guerra de patrulla. */
  patrol: number
  escorts?: Record<string, number>
  /** 0–1: proporción de calzadas construidas. */
  roads?: number
  /** Reducción de riesgo por héroes (0,2 = −20 %), p. ej. Pompeyo contra los piratas. */
  hero?: number
  agreements?: TradeAgreements
  /** Variación puntual de precios (sequía: { wheat: 0.3 }). */
  shocks?: Partial<Record<MarketId, number>>
}
export type Wallet = Stock

const rules = tradeRules
const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n))
const mod = (mods: Mods, key: keyof Mods) => mods[key] ?? 0
export const unitPrice = (slice: TradeState, id: MarketId) => slice.prices[id] * priceIndex(slice)

// ── Mercado (§6.2) ─────────────────────────────────────────────────────────────
export const spreadOf = (mods: Mods, marketLevel: number) =>
  Math.max(rules.minSpread, rules.spread - Math.max(0, marketLevel - 1) * rules.spreadPerMarketLevel
    - mod(mods, 'tradeIncome') * rules.spreadPerTradeIncome)
export const buyCap = (id: MarketId) => isLuxury(id) ? rules.currency.edictBuyCap.luxury : rules.currency.edictBuyCap.base

/** Cotización de `units` (>0 compra, <0 venta): denarios, precio medio y precio posterior. Integra la curva exponencial. */
export function quote(slice: TradeState, id: MarketId, units: number, mods: Mods = {}, marketLevel = 1) {
  const price = slice.prices[id]
  const k = isFrozen(slice) ? 0 : goods[id].elasticity
  const spread = spreadOf(mods, marketLevel)
  const q = Math.abs(units)
  const base = goods[id].price
  // Integra la curva exponencial hasta el límite de precio y vende/compra el resto al precio límite.
  const limit = units > 0 ? base * rules.maxPrice : base * rules.minPrice
  const room = k ? Math.max(0, Math.log(limit / price) / (units > 0 ? k : -k)) : Infinity
  const run = Math.min(q, room)
  const curve = k ? price * (units > 0 ? Math.expm1(k * run) : -Math.expm1(-k * run)) / k : price * run
  // Mercado saturado: al llegar al suelo de precio nadie compra más; las unidades que sobran al vender no pagan nada (antes se vendían al suelo
  // y el trigo sobrante de cada año era una fuente infinita de denarios). Al comprar, el resto sí se paga al precio tope.
  const area = curve + (units > 0 ? (q - run) * limit : 0)
  const coins = units > 0 ? Math.ceil(area * priceIndex(slice) * (1 + spread / 2)) : Math.floor(area * priceIndex(slice) * (1 - spread / 2))
  const next = clamp(price * Math.exp(k * units), base * rules.minPrice, base * rules.maxPrice)
  return { coins, average: q ? coins / q : unitPrice(slice, id), next, spread }
}

/** Unidades que el mercado de Roma aún absorbe antes de que el precio toque el suelo (Infinity con el edicto: precio congelado). */
export function sellRoom(slice: TradeState, id: MarketId) {
  const k = isFrozen(slice) ? 0 : goods[id].elasticity
  return k ? Math.max(0, Math.floor(Math.log(slice.prices[id] / (goods[id].price * rules.minPrice)) / k)) : Infinity
}
/** Compra o vende en el mercado. Devuelve el nuevo estado y la variación de recursos (denarios y recurso base). */
export function tradeGoods(slice: TradeState, id: MarketId, units: number, wallet: Wallet, mods: Mods = {}, marketLevel = 1) {
  if (!Number.isInteger(units) || units === 0) throw new TradeFault('amount')
  if (marketLevel < 1) throw new TradeFault('noMarket')
  const q = quote(slice, id, units, mods, marketLevel)
  const stock: Partial<Stock> = {}
  const luxuries = { ...slice.luxuries }
  if (units > 0) {
    if (isFrozen(slice) && Math.max(0, slice.volume[id]) + units > buyCap(id)) throw new TradeFault('shortage')
    if (wallet.coins < q.coins) throw new TradeFault('coins')
    stock.coins = -q.coins
    if (isLuxury(id)) luxuries[id] += units
    else stock[id] = units
  } else {
    if ((isLuxury(id) ? slice.luxuries[id] : wallet[id]) < -units) throw new TradeFault('goods')
    stock.coins = q.coins
    if (isLuxury(id)) luxuries[id] += units
    else stock[id] = units
  }
  return {
    slice: { ...slice, luxuries, prices: { ...slice.prices, [id]: q.next }, volume: { ...slice.volume, [id]: slice.volume[id] + units } },
    stock, coins: q.coins,
  }
}
/** Existencias que se conservan al «vender excedente»: trigo para dos años de consumo (mín. un cuarto del almacén) y el resto de recursos, el 40 % del almacén. */
export function surplusKeep(id: BaseGood, cap: number, grain = 0) {
  return Math.ceil(id === 'wheat' ? Math.max(grain * 2, cap * 0.25) : cap * 0.4)
}
/** Vende de golpe, bien a bien, lo que cada recurso base tiene por encima de `keep`. Devuelve el estado, la variación de recursos y los denarios. */
export function sellSurplus(slice: TradeState, stock: Stock, keep: Record<BaseGood, number>, mods: Mods = {}, marketLevel = 1) {
  if (marketLevel < 1) throw new TradeFault('noMarket')
  let next = slice
  const delta: Partial<Stock> = {}
  let coins = 0
  for (const id of baseGoods) {
    const units = Math.min(Math.floor(stock[id] - keep[id]), sellRoom(next, id))
    if (units < 1) continue
    const sale = tradeGoods(next, id, -units, stock, mods, marketLevel)
    next = sale.slice
    delta[id] = -units
    coins += sale.coins
  }
  if (!coins) throw new TradeFault('goods')
  delta.coins = coins
  return { slice: next, stock: delta, coins }
}
/** Venta del desbordamiento anual (opción «venta automática»): `over` = unidades que no caben en el almacén. */
export function sellOverflow(slice: TradeState, over: Partial<Record<BaseGood, number>>, mods: Mods = {}, marketLevel = 1) {
  let next = slice
  let coins = 0
  const sold: Partial<Record<BaseGood, number>> = {}
  if (marketLevel < 1) return { slice, coins, sold }
  for (const id of baseGoods) {
    const units = Math.min(Math.floor(over[id] ?? 0), sellRoom(next, id))
    if (units < 1) continue
    try {
      const sale = tradeGoods(next, id, -units, { wheat: units, wood: units, stone: units, iron: units, coins: 0 }, mods, marketLevel)
      next = sale.slice
      coins += sale.coins
      sold[id] = units
    } catch { /* sin comprador: el excedente se pierde como antes */ }
  }
  return { slice: next, coins, sold }
}
/** Dirección de la tendencia respecto al inicio del año: −1, 0, +1 (umbral 1 %). */
export const trend = (slice: TradeState, id: MarketId) => {
  const change = slice.prices[id] / slice.open[id] - 1
  return Math.abs(change) < 0.01 ? 0 : change > 0 ? 1 : -1
}

// ── Rutas (§6.3) ───────────────────────────────────────────────────────────────
export const levelFor = (kind: RouteKind, facts: TradeFacts) => kind === 'land' ? facts.marketLevel : facts.portLevel
export const vehiclesFor = (slice: TradeState, kind: RouteKind) => kind === 'land' ? slice.caravans : slice.ships
export function capacityPool(slice: TradeState, kind: RouteKind, facts: TradeFacts, mods: Mods = {}) {
  const level = levelFor(kind, facts)
  if (level < 1) return 0
  const vehicle = rules.vehicles[kind === 'land' ? 'caravan' : 'ship']
  return Math.min(vehiclesFor(slice, kind) * vehicle.capacity, level * rules.levelCapacity[kind]) + Math.max(0, mod(mods, 'tradeCapacity'))
}
export const usedCapacity = (slice: TradeState, kind: RouteKind, except?: number) =>
  slice.routes.filter(r => r.kind === kind && r.id !== except).reduce((sum, r) => sum + r.capacity, 0)

const isProduced = (id: MarketId, to: RegionId, region?: RegionTrade) =>
  region?.produces ? region.produces.includes(id) : goods[id].origins.includes(to)
/** Multiplicador del precio base en el mercado de destino. */
export function destFactor(id: MarketId, to: RegionId, region: RegionTrade | undefined, monopoly = false) {
  const f = isProduced(id, to, region) ? rules.produced : region?.demands?.includes(id) ? rules.demanded : rules.plain
  return f * (region?.scarcity?.[id] ?? 1) * (monopoly ? rules.monopoly : 1)
}
export function routeCustoms(route: Pick<Route, 'to'>, facts: TradeFacts) {
  if (facts.agreements?.free?.includes(route.to)) return 0
  const standard = facts.regions[route.to]?.subject ? rules.subjectCustoms : rules.customs
  return facts.agreements?.commercial?.includes(route.to) ? standard * 0.5 : standard
}
/** Probabilidad anual de perder el cargamento. `tradeRisk` positivo = menos riesgo (tecnologías). */
export function routeRisk(route: Pick<Route, 'to' | 'kind' | 'escort'>, facts: TradeFacts, mods: Mods = {}) {
  const r = rules.risk
  const danger = (facts.regions[route.to]?.danger ?? 0.3) * r.danger
  const guard = Math.min(r.garrisonMax, facts.garrison * r.garrison)
  const fleet = route.kind === 'sea' ? Math.min(r.patrolMax, facts.patrol * r.patrol) : (facts.roads ?? 0) * r.roads
  const escort = route.kind === 'sea' && route.escort ? Math.min(0.20, (facts.escorts?.[route.escort] ?? 0) * 0.035) : 0
  let risk = r.base[route.kind] + danger - guard - fleet - escort
  if (facts.agreements?.protected?.includes(route.to) || facts.agreements?.commercial?.includes(route.to)) risk *= r.protectedFactor
  const roads = route.kind === 'land' ? mod(mods, 'landTradeBonus') : 0
  risk *= clamp(1 - mod(mods, 'tradeRisk') - (facts.hero ?? 0) - roads, 0.1, 2)
  return clamp(risk, r.min, r.max)
}
export type RouteQuote = {
  units: number; importUnits: number; exportValue: number; importValue: number
  customs: number; risk: number; portoria: number
  /** Beneficio si el cargamento llega. */
  gross: number
  /** Beneficio esperado tras el riesgo (la carga perdida pierde también lo exportado). */
  profit: number
}
/** Trueque anual de una ruta: exporta `units` de un bien, el destino paga (menos aranceles) y se compra el otro bien con ese importe. */
export function quoteRoute(slice: TradeState, route: RouteInput & Pick<Route, 'escort'>, facts: TradeFacts, mods: Mods = {}, available = Infinity): RouteQuote {
  const idx = priceIndex(slice)
  const region = facts.regions[route.to]
  const monopoly = facts.agreements?.monopoly
  const units = region?.embargo ? 0 : Math.max(0, Math.min(route.capacity, Math.floor(available)))
  const customs = routeCustoms(route, facts)
  const dOut = goods[route.export].price * destFactor(route.export, route.to, region, monopoly?.includes(route.export)) * idx
  const dIn = goods[route.import].price * destFactor(route.import, route.to, region) * idx
  const roadBonus = route.kind === 'land' ? mod(mods, 'landTradeBonus') : 0
  const revenue = units * dOut * (1 - customs) * Math.max(0, 1 + roadBonus)
  const black = isFrozen(slice) ? 1 - rules.currency.edictBlackMarket : 1
  const ceiling=units*unitPrice(slice,route.export)*(1.55+Math.min(.2,roadBonus))
  const importUnits = Math.floor(Math.min(revenue / dIn * black,ceiling / unitPrice(slice,route.import)))
  const exportValue = units * unitPrice(slice, route.export)
  const importValue = importUnits * unitPrice(slice, route.import)
  const risk = routeRisk(route, facts, mods)
  const portoria = Math.round((Math.min(ceiling,revenue) + importValue) * rules.portoria * 1.5 * (1 + mod(mods, 'tradeIncome')))
  return { units, importUnits, exportValue, importValue, customs, risk, portoria,
    gross: importValue - exportValue, profit: (1 - risk) * importValue - exportValue }
}

export function validateRoute(slice: TradeState, input: RouteInput, facts: TradeFacts, mods: Mods = {}, ignore?: number): TradeErrorCode | null {
  if (!Number.isInteger(input.capacity) || input.capacity < 1) return 'amount'
  if (input.export === input.import) return 'sameGood'
  const region = facts.regions[input.to]
  if (input.to === 'roma' || !region) return 'unreachable'
  if (region.embargo) return 'embargo'
  if (region.needsRights && ignore === undefined) return 'tradeRights'
  const level = levelFor(input.kind, facts)
  if (level < 1) return input.kind === 'land' ? 'noMarket' : 'noPort'
  if (input.kind === 'sea' && !region.port) return 'noCoast'
  const others = slice.routes.filter(r => r.id !== ignore)
  if (others.some(r => r.to === input.to && r.kind === input.kind && r.export === input.export && r.import === input.import)) return 'duplicate'
  if (others.filter(r => r.kind === input.kind).length >= level * rules.routesPerLevel) return 'routeLimit'
  if (usedCapacity(slice, input.kind, ignore) + input.capacity > capacityPool(slice, input.kind, facts, mods)) return 'capacity'
  return null
}
export function createRoute(slice: TradeState, input: RouteInput, facts: TradeFacts, mods: Mods = {}): TradeState {
  const error = validateRoute(slice, input, facts, mods)
  if (error) throw new TradeFault(error)
  return { ...slice, routes: [...slice.routes, { ...input, id: slice.nextRoute }], nextRoute: slice.nextRoute + 1 }
}
export function removeRoute(slice: TradeState, id: number): TradeState {
  if (!slice.routes.some(r => r.id === id)) throw new TradeFault('route')
  return { ...slice, routes: slice.routes.filter(r => r.id !== id) }
}
/** Compra una caravana (Mercado) o un barco mercante (Puerto). */
export function buyVehicle(slice: TradeState, vehicle: Vehicle, wallet: Wallet, facts: TradeFacts) {
  const data = rules.vehicles[vehicle]
  if (levelFor(data.kind, facts) < 1) throw new TradeFault(data.kind === 'land' ? 'noMarket' : 'noPort')
  const idx = priceIndex(slice)
  const cost = { coins: Math.round(data.cost.coins * idx), wood: data.cost.wood }
  if (wallet.coins < cost.coins) throw new TradeFault('coins')
  if (wallet.wood < cost.wood) throw new TradeFault('goods')
  return {
    slice: { ...slice, caravans: slice.caravans + (vehicle === 'caravan' ? 1 : 0), ships: slice.ships + (vehicle === 'ship' ? 1 : 0) },
    stock: { coins: -cost.coins, wood: -cost.wood } as Partial<Stock>,
  }
}
export const vehicleCost = (slice: TradeState, vehicle: Vehicle) => {
  const data = rules.vehicles[vehicle]
  return { coins: Math.round(data.cost.coins * priceIndex(slice)), wood: data.cost.wood }
}
export const vehicleUpkeep = (slice: TradeState) =>
  Math.round((slice.caravans * rules.vehicles.caravan.upkeep + slice.ships * rules.vehicles.ship.upkeep) * priceIndex(slice))

// ── Annona (§6.4) y collegia (§6.5) ────────────────────────────────────────────
export const annonaWheat = (people: number) => Math.ceil(people * rules.annona.wheatPerPerson)
export const annonaCost = (slice: TradeState, people: number): Partial<Stock> => {
  const wheat = annonaWheat(people)
  return slice.annona.pay === 'wheat' ? { wheat } : { coins: Math.ceil(wheat * unitPrice(slice, 'wheat')) }
}
/** Activa o retira el reparto de gra. Retirarlo tras haberlo pagado algún año activa la bandera de revuelta. */
export function setAnnona(slice: TradeState, on: boolean, era: Era, pay: Pay = slice.annona.pay): TradeState {
  if (on && era < rules.annona.minEra) throw new TradeFault('annonaEra')
  if (on === slice.annona.active) return { ...slice, annona: { ...slice.annona, pay } }
  return {
    ...slice,
    annona: on ? { active: true, years: 0, pay, revolt: false } : { active: false, years: 0, pay, revolt: slice.annona.years > 0 },
  }
}
export const collegiaMods = (slice: TradeState): Mods => {
  const out: Mods = {}
  for (const id of slice.collegia) for (const [k, v] of Object.entries(collegia[id].mods) as [keyof Mods, number][]) out[k] = (out[k] ?? 0) + v
  return out
}
export function foundCollegium(slice: TradeState, id: CollegiumId, era: Era, wallet: { coins: number; influence: number }) {
  const data = collegia[id]
  if (era < Math.max(data.minEra, rules.collegiaMinEra)) throw new TradeFault('collegiumEra')
  if (slice.collegia.includes(id)) throw new TradeFault('collegiumOwned')
  const coins = Math.round(data.cost.coins * priceIndex(slice))
  if (wallet.coins < coins) throw new TradeFault('coins')
  if (wallet.influence < data.cost.influence) throw new TradeFault('influence')
  return { slice: { ...slice, collegia: [...slice.collegia, id] }, stock: { coins: -coins } as Partial<Stock>, influence: -data.cost.influence }
}
export function dissolveCollegium(slice: TradeState, id: CollegiumId): TradeState {
  if (!slice.collegia.includes(id)) throw new TradeFault('collegiumMissing')
  return { ...slice, collegia: slice.collegia.filter(c => c !== id) }
}

export function contractOffer(slice: TradeState, facts: TradeFacts, year: number, era: Era): Contract | undefined {
  if (facts.marketLevel < 1 || slice.contract || slice.lastContract === year) return
  const offers = regionIds.flatMap(to => {
    const region = facts.regions[to]
    return region?.embargo ? [] : (region?.demands ?? []).map(good => ({ to, good }))
  })
  if (!offers.length) return
  const choice = offers[Math.abs(year * 17) % offers.length]
  const amount = 12 + era * 6
  return { ...choice, amount, coins: Math.round(amount * goods[choice.good].price * priceIndex(slice) * 1.24),
    deadline: year + 3 + (year < 0 && year + 3 >= 0 ? 1 : 0) }
}

export function deliverContract(slice: TradeState, wallet: Stock, year: number, takeCoins: boolean) {
  const contract = slice.contract
  if (!contract || year > contract.deadline) return
  const { good, amount } = contract
  const stock: Partial<Stock> = takeCoins && contract.coins > 0 ? { coins: contract.coins } : {}
  const luxuries = { ...slice.luxuries }
  if (isLuxury(good)) {
    if (luxuries[good] < amount) return
    luxuries[good] -= amount
  } else {
    if (wallet[good] < amount) return
    stock[good] = -amount
  }
  return { slice: { ...slice, contract: undefined, lastContract: year, luxuries }, stock }
}

export function setEscort(slice: TradeState, id: number, fleet: string | undefined, facts: TradeFacts) {
  if (!slice.routes.some(route => route.id === id && route.kind === 'sea')) return
  if (fleet && !facts.escorts?.[fleet]) return
  return { ...slice, routes: slice.routes.map(route => route.id === id ? { ...route, escort: fleet }
    : fleet && route.escort === fleet ? { ...route, escort: undefined } : route) }
}

// ── Año ────────────────────────────────────────────────────────────────────────
export type RouteResult = { id: number; units: number; importUnits: number; lost: boolean; sunk: boolean; profit: number }
export type TradeReport = {
  routes: RouteResult[]; portoria: number; upkeep: number; annona: Partial<Stock>
  luxuryHappiness: number; culture: number; inflation: number
}
export type TradeOutcome = YearOutcome<TradeState> & {
  /** Cultura generada por los lujos este año (el motor la suma a los puntos de cultura). */
  culture: number
  /** Variación de influencia (favores de los collegia). */
  influence: number
  /** La retirada de la annona estalla: el motor debe abrir la revuelta de la plebe. */
  revolt: boolean
  report: TradeReport
}
const add = (stock: Partial<Stock>, key: keyof Stock, n: number) => { stock[key] = (stock[key] ?? 0) + n }

export function resolveTradeYear(ctx: YearContext, slice: TradeState, facts: TradeFacts): TradeOutcome {
  const chronicle: Chronicle[] = []
  const signals: Signal[] = []
  const stock: Partial<Stock> = {}
  const { mods, roll, state } = ctx
  const people = state.people
  const money = stepCurrency(slice.currency, ctx.era, mods, roll)
  chronicle.push(...money.chronicle)
  let next: TradeState = { ...slice, currency: money.currency, luxuries: { ...slice.luxuries } }

  if (next.contract && ctx.year >= next.contract.deadline) {
    chronicle.push({ text: 'Vence un contrato comercial sin entregar la mercancía.', tone: 'bad' })
    next = { ...next, contract: undefined, lastContract: ctx.year }
  }

  // Rutas
  const used: Partial<Record<MarketId, number>> = {}
  const routes: RouteResult[] = []
  let portoria = 0
  for (const route of next.routes) {
    const held = isLuxury(route.export) ? slice.luxuries[route.export] : state.stock[route.export as keyof Stock]
    const q = quoteRoute(next, route, facts, mods, held - (used[route.export] ?? 0))
    if (q.units < 1) { routes.push({ id: route.id, units: 0, importUnits: 0, lost: false, sunk: false, profit: 0 }); continue }
    used[route.export] = (used[route.export] ?? 0) + q.units
    const lost = roll() < q.risk
    const sunk = lost && route.kind === 'sea' && roll() < rules.risk.sunk
    if (isLuxury(route.export)) next.luxuries[route.export] -= q.units
    else add(stock, route.export as keyof Stock, -q.units)
    if (lost) {
      if (sunk && next.ships > 0) next = { ...next, ships: next.ships - 1 }
      chronicle.push({ text: tt.routeLost(route.kind, route.to, route.export, sunk), tone: 'bad' })
    } else {
      if (isLuxury(route.import)) next.luxuries[route.import] += q.importUnits
      else add(stock, route.import as keyof Stock, q.importUnits)
      portoria += q.portoria
    }
    routes.push({ id: route.id, units: q.units, importUnits: lost ? 0 : q.importUnits, lost, sunk, profit: lost ? -q.exportValue : q.gross })
  }
  const upkeep = vehicleUpkeep(next)
  add(stock, 'coins', portoria - upkeep)
  if (portoria > 0) chronicle.push({ text: tt.portoriaLine(portoria), tone: 'good' })

  // Lujos: consumo anual y bienestar
  const demand = 1 + Math.max(0, ctx.era - 3) * 0.18
  const need = Math.max(1, Math.round(people / rules.luxury.perPeople * demand))
  let luxuryHappiness = 0
  let culture = 0
  for (const id of luxuryIds) {
    const eaten = Math.min(next.luxuries[id], need)
    if (eaten <= 0) continue
    next.luxuries[id] -= eaten
    luxuryHappiness += goods[id].happiness * eaten / need * demand
    culture += goods[id].culture * eaten / need * demand
  }
  luxuryHappiness = Math.min(rules.luxury.cap, Math.round(luxuryHappiness * 10) / 10)
  culture = Math.round(culture * 10) / 10
  let happiness = luxuryHappiness

  // Annona
  let revolt = next.annona.revolt
  let annona: Partial<Stock> = {}
  if (revolt) {
    next = { ...next, annona: { ...next.annona, revolt: false } }
    chronicle.push({ text: tt.annonaRemoved, tone: 'bad' })
  } else if (next.annona.active) {
    annona = annonaCost(next, people)
    const wheatOk = (annona.wheat ?? 0) <= (state.stock.wheat + (stock.wheat ?? 0))
    const coinsOk = (annona.coins ?? 0) <= (state.stock.coins + (stock.coins ?? 0))
    if (wheatOk && coinsOk) {
      for (const [k, v] of Object.entries(annona) as [keyof Stock, number][]) add(stock, k, -v)
      happiness += rules.annona.happiness
      next = { ...next, annona: { ...next.annona, years: next.annona.years + 1 } }
    } else {
      revolt = true
      annona = {}
      next = { ...next, annona: { ...next.annona, active: false, years: 0 } }
      chronicle.push({ text: tt.annonaFailed, tone: 'bad' })
    }
  }

  // Collegia: favores políticos anuales
  let influence = 0
  for (const id of slice.collegia) {
    const favors = collegia[id].favors
    if (state.influence + influence >= favors) influence -= favors
    else {
      next = { ...next, collegia: next.collegia.filter(c => c !== id) }
      chronicle.push({ text: tt.collegiumLapsed(id), tone: 'bad' })
    }
  }

  // Edicto de precios: escasez y descontento
  if (isFrozen(next)) happiness += rules.currency.edictHappiness

  // Precios: choques, ruido y retorno al precio base (§6.2)
  const frozen = isFrozen(slice)
  const prices = { ...next.prices }
  const volume = record(() => 0)
  for (const id of marketIds) {
    if (frozen) continue
    const base = goods[id].price
    const shock = facts.shocks?.[id] ?? 0
    let p = prices[id] * (1 + shock) * (1 + (roll() - 0.5) * rules.noise)
    p += (base - p) * rules.reversion
    prices[id] = clamp(p, base * rules.minPrice, base * rules.maxPrice)
  }
  const sample = { year: ctx.year, prices: record(id => prices[id] * priceIndex(next.currency)) }
  const priceHistory = [...(slice.priceHistory ?? []).filter(entry => entry.year !== ctx.year), sample].slice(-priceHistoryYears)
  next = { ...next, prices, open: { ...prices }, volume, priceHistory }
  if (revolt) signals.push('choice')

  const clean = Object.fromEntries(Object.entries(stock).filter(([, v]) => v)) as Partial<Stock>
  return {
    slice: next, stock: clean, happiness, chronicle, signals, culture, influence, revolt,
    report: { routes, portoria, upkeep, annona, luxuryHappiness, culture, inflation: next.currency.inflation },
  }
}

/** Comprueba la coherencia del estado (cargas, importaciones). Devuelve los problemas encontrados. */
export function validateTrade(slice: TradeState): string[] {
  const bad: string[] = []
  if (slice.priceHistory !== undefined && (!Array.isArray(slice.priceHistory) || slice.priceHistory.length > priceHistoryYears ||
    slice.priceHistory.some((entry, i, entries) => !entry || !Number.isInteger(entry.year) || !entry.year ||
      (i > 0 && entry.year <= entries[i - 1].year) ||
      !entry.prices || marketIds.some(id => !Number.isFinite(entry.prices[id]) || entry.prices[id] <= 0)))) bad.push('priceHistory')
  for (const id of marketIds) {
    if (!(slice.prices[id] > 0) || !Number.isFinite(slice.prices[id])) bad.push(`price.${id}`)
    if (!(slice.open[id] > 0)) bad.push(`open.${id}`)
  }
  for (const id of luxuryIds) if (!Number.isInteger(slice.luxuries[id]) || slice.luxuries[id] < 0) bad.push(`luxury.${id}`)
  if (!Number.isInteger(slice.caravans) || slice.caravans < 0) bad.push('caravans')
  if (!Number.isInteger(slice.ships) || slice.ships < 0) bad.push('ships')
  if (slice.lastContract !== undefined && (!Number.isInteger(slice.lastContract) || !slice.lastContract)) bad.push('lastContract')
  if (slice.contract && (!regionIds.includes(slice.contract.to) || !marketIds.includes(slice.contract.good) ||
    ![slice.contract.amount, slice.contract.coins].every(n => Number.isSafeInteger(n) && n > 0) ||
    !Number.isInteger(slice.contract.deadline) || !slice.contract.deadline)) bad.push('contract')
  const ids = new Set<number>()
  const escorts = new Set<string>()
  for (const r of slice.routes) {
    if (ids.has(r.id) || r.id >= slice.nextRoute) bad.push(`route.${r.id}.id`)
    ids.add(r.id)
    if (r.escort !== undefined) {
      if (r.kind !== 'sea' || typeof r.escort !== 'string' || escorts.has(r.escort)) bad.push(`route.${r.id}.escort`)
      escorts.add(r.escort)
    }
    if (!marketIds.includes(r.export) || !marketIds.includes(r.import) || r.export === r.import) bad.push(`route.${r.id}.goods`)
    if (r.kind !== 'land' && r.kind !== 'sea') bad.push(`route.${r.id}.kind`)
    if (!Number.isInteger(r.capacity) || r.capacity < 1) bad.push(`route.${r.id}.capacity`)
  }
  if (new Set(slice.collegia).size !== slice.collegia.length || slice.collegia.some(c => !(c in collegia))) bad.push('collegia')
  if (slice.annona.years < 0) bad.push('annona')
  if (slice.autoSell !== undefined && typeof slice.autoSell !== 'boolean') bad.push('autoSell')
  return [...bad, ...validateCurrency(slice.currency).map(c => `currency.${c}`)]
}
