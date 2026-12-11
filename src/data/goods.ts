// Bienes comerciables (§6.1–6.3), reglas del mercado, de las rutas, de la moneda y los collegia (§6.4–6.6).
// Todo el equilibrio del comercio vive aquí; los nombres visibles están en text-trade.ts.
import type { GoodId, Mods, RegionId } from '../game/contracts'
import type { Resource } from './rules'

/** Lo que se compra y se vende en el mercado: recursos base (sin denarios) y bienes de lujo. */
export type BaseGood = Exclude<Resource, 'coins'>
export type MarketId = BaseGood | GoodId
export const baseGoods: readonly BaseGood[] = ['wheat', 'wood', 'stone', 'iron']
export const luxuryIds: readonly GoodId[] = ['wine', 'oil', 'garum', 'marble', 'silk', 'spices', 'tin', 'silver']
export const marketIds: readonly MarketId[] = [...baseGoods, ...luxuryIds]
export const isLuxury = (id: MarketId): id is GoodId => (luxuryIds as readonly string[]).includes(id)

export type Good = {
  kind: 'base' | 'luxury'
  /** Precio base en denarios por unidad (sin inflación). */
  price: number
  /** Variación relativa del precio por unidad comprada (+) o vendida (−): mercado profundo = valor pequeño. */
  elasticity: number
  /** Puntos de felicidad con la demanda de lujo cubierta (solo lujos). */
  happiness: number
  /** Puntos de cultura al año con la demanda cubierta (solo lujos). */
  culture: number
  /** Regiones de origen (§6.3); allí el bien es barato. */
  origins: readonly RegionId[]
}
export const goods: Record<MarketId, Good> = {
  wheat: { kind: 'base', price: 4, elasticity: 0.005, happiness: 0, culture: 0, origins: ['sicilia', 'africa', 'aegyptus'] },
  wood: { kind: 'base', price: 6, elasticity: 0.0045, happiness: 0, culture: 0, origins: ['raetia', 'gallia', 'liguria'] },
  stone: { kind: 'base', price: 8, elasticity: 0.0045, happiness: 0, culture: 0, origins: ['latium', 'etruria'] },
  iron: { kind: 'base', price: 14, elasticity: 0.005, happiness: 0, culture: 0, origins: ['etruria', 'pannonia', 'citerior'] },
  wine: { kind: 'luxury', price: 22, elasticity: 0.012, happiness: 3, culture: 1, origins: ['campania', 'gallia', 'citerior'] },
  oil: { kind: 'luxury', price: 18, elasticity: 0.012, happiness: 2, culture: 1, origins: ['ulterior', 'africa'] },
  garum: { kind: 'luxury', price: 26, elasticity: 0.015, happiness: 1, culture: 1, origins: ['ulterior', 'lusitania'] },
  marble: { kind: 'luxury', price: 34, elasticity: 0.02, happiness: 0, culture: 4, origins: ['achaea', 'etruria'] },
  silk: { kind: 'luxury', price: 60, elasticity: 0.03, happiness: 2, culture: 2, origins: ['syria', 'aegyptus'] },
  spices: { kind: 'luxury', price: 48, elasticity: 0.025, happiness: 3, culture: 1, origins: ['aegyptus', 'syria', 'arabia'] },
  tin: { kind: 'luxury', price: 30, elasticity: 0.02, happiness: 0, culture: 1, origins: ['britannia'] },
  silver: { kind: 'luxury', price: 40, elasticity: 0.02, happiness: 0, culture: 3, origins: ['citerior', 'ulterior'] },
}

/** Reglas del comercio. Épocas por índice 0–6 (la «época 4» del diseño es el índice 3). */
export const tradeRules = {
  reversion: 0.08, // §6.2: el precio vuelve un 8 % al año hacia el base (antes 10 %: vender de golpe casi no se notaba)
  noise: 0.06, // fluctuación anual aleatoria (con roll() determinista)
  minPrice: 0.4, maxPrice: 3, // límites respecto al precio base
  spread: 0.2, spreadPerMarketLevel: 0.01, spreadPerTradeIncome: 0.5, minSpread: 0.05, // §6.2 diferencia compra/venta
  // Rutas
  vehicles: {
    caravan: { cost: { coins: 60, wood: 20 }, upkeep: 2, capacity: 12, kind: 'land' },
    ship: { cost: { coins: 240, wood: 120 }, upkeep: 6, capacity: 40, kind: 'sea' },
  },
  levelCapacity: { land: 15, sea: 35 }, // unidades de carga por nivel de Mercado / Puerto
  routesPerLevel: 1,
  customs: 0.12, subjectCustoms: 0.03, // aranceles del destino (0 con acuerdo comercial)
  portoria: 0.06, // peaje que cobra Roma sobre el valor de la carga
  produced: 0.65, demanded: 1.35, plain: 1.1, monopoly: 1.15, // precio en destino respecto al base
  risk: { base: { land: 0.06, sea: 0.1 }, danger: 0.3, garrison: 0.0005, garrisonMax: 0.08, patrol: 0.01, patrolMax: 0.12,
    roads: 0.05, protectedFactor: 0.5, min: 0.02, max: 0.6, sunk: 0.2 },
  // Annona (§6.4)
  annona: { minEra: 3, wheatPerPerson: 0.12, happiness: 12 },
  // Lujos: demanda por habitante y tope de felicidad
  luxury: { perPeople: 100, cap: 8 },
  // Collegia (§6.5)
  collegiaMinEra: 3,
  // Moneda (§6.6)
  currency: {
    mintEra: 3, // Casa de la moneda
    edictEra: 6, // «Edicto de precios máximos»
    driftEra: 5, // la inflación sube sola en la crisis del siglo III
    debaseStep: 0.1, minPurity: 0.1,
    debaseGain: 2, // × recaudación anual
    debaseInflation: 0.08, debaseRepeat: 0.5, debaseWindow: 10, // la reincidencia agrava la inflación
    decay: 0.1, drift: 0.03, driftNoise: 0.02,
    edictYears: 10, edictCooldown: 10, edictHidden: 0.6, edictCap: 0.5, edictHappiness: -2, edictBlackMarket: 0.4, edictBuyCap: { base: 40, luxury: 8 },
  },
} as const

export type CollegiumId = 'merchants' | 'builders' | 'shipowners' | 'smiths' | 'bakers'
export type Collegium = { mods: Mods; cost: { coins: number; influence: number }; favors: number; minEra: number }
/** Los collegia dan producción a cambio de favores políticos (influencia) cada año. */
export const collegia: Record<CollegiumId, Collegium> = {
  merchants: { mods: { tradeIncome: 0.1 }, cost: { coins: 300, influence: 8 }, favors: 1, minEra: 3 },
  shipowners: { mods: { tradeCapacity: 20, tradeRisk: 0.1 }, cost: { coins: 400, influence: 10 }, favors: 2, minEra: 3 },
  builders: { mods: { 'production.stone': 0.1, buildTime: -0.05 }, cost: { coins: 350, influence: 8 }, favors: 1, minEra: 3 },
  smiths: { mods: { 'production.iron': 0.12 }, cost: { coins: 350, influence: 8 }, favors: 1, minEra: 3 },
  bakers: { mods: { 'production.wheat': 0.08 }, cost: { coins: 250, influence: 6 }, favors: 1, minEra: 3 },
}
export const collegiumIds = Object.keys(collegia) as CollegiumId[]
