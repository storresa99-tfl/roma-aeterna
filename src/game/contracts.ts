// Contratos compartidos entre sistemas (ola 1). Lo integra el motor en una fase posterior.
// Ningún sistema importa otro sistema directamente: se comunican con estos tipos.
import type { Stock } from '../data/rules'
import type { State } from './types'

/** Índice de época: 0 Monarquía … 6 Bajo Imperio (ver eras en data/rules.ts). */
export type Era = 0 | 1 | 2 | 3 | 4 | 5 | 6

/**
 * Modificadores globales. Valores aditivos en fracción (0.1 = +10 %),
 * salvo los marcados como «plano» (suma directa).
 */
export const modKeys = [
  'production.wheat', 'production.wood', 'production.stone', 'production.iron', 'production.coins',
  'taxes', 'corruptionCut', 'happiness' /* plano, puntos */, 'growth', 'research', 'builders' /* plano */, 'buildTime',
  'ironIncome' /* plano por año */, 'wallDiscount', 'aqueductDiscount', 'landTradeBonus', 'storage', 'culture', 'influence' /* plano por año */, 'loyalty' /* plano */, 'diplomacy',
  'attack.infantry', 'attack.cavalry', 'attack.ranged', 'attack.siege', 'attack.naval',
  'defense', 'morale' /* plano */, 'scouting', 'recruitCost', 'upkeep', 'armySize',
  'tradeIncome', 'tradeRisk', 'tradeCapacity' /* plano */, 'inflation', 'plague', 'cityDefense',
] as const
export type ModKey = typeof modKeys[number]
export type Mods = Partial<Record<ModKey, number>>
export const sumMods = (...all: Mods[]): Mods => {
  const out: Mods = {}
  for (const m of all) for (const [k, v] of Object.entries(m) as [ModKey, number][]) out[k] = (out[k] ?? 0) + v
  return out
}

/** Tipos de tropa: triángulo infantería > caballería > distancia > infantería; asedio y naval aparte. */
export type UnitCategory = 'infantry' | 'cavalry' | 'ranged' | 'siege' | 'naval'

/** Posturas enemigas y tácticas base (§8.2 del diseño). */
export type Stance = 'charge' | 'ambush' | 'phalanx'
export type Terrain = 'plain' | 'hills' | 'forest' | 'mountain' | 'river' | 'city' | 'coast' | 'desert'

/** Regiones del mapa (§14.1). Nombres y datos en data/regions.ts. */
export const regionIds = [
  'roma', 'latium', 'sabina', 'veii', 'etruria', 'umbria', 'picenum', 'samnium', 'campania', 'apulia',
  'lucania', 'bruttium', 'tarentum', 'cisalpina', 'liguria', 'sicilia', 'sardinia', 'illyria',
  'citerior', 'ulterior', 'lusitania', 'africa', 'numidia', 'mauretania', 'macedonia', 'achaea', 'epirus',
  'asia', 'pontus', 'cappadocia', 'cilicia', 'syria', 'judaea', 'aegyptus', 'cyrenaica', 'narbonensis',
  'gallia', 'germania', 'britannia', 'raetia', 'pannonia', 'dacia', 'thracia', 'armenia', 'mesopotamia', 'arabia',
] as const
export type RegionId = typeof regionIds[number]

/** Pueblos y potencias (§11). Nombres y datos en data/factions.ts. */
export const factionIds = [
  'etruscans', 'latins', 'sabines', 'volsci', 'samnites', 'gauls', 'italiots', 'epirus', 'carthage',
  'macedon', 'seleucids', 'ptolemies', 'numidians', 'iberians', 'lusitanians', 'illyrians', 'pontus',
  'parthia', 'germans', 'britons', 'dacians', 'sassanids', 'goths', 'alamanni', 'franks', 'vandals',
  'huns', 'palmyra', 'gallicEmpire', 'eastRome', 'pirates',
] as const
export type FactionId = typeof factionIds[number]

/** Bienes de comercio (§6.1). */
export const goodIds = ['wine', 'oil', 'garum', 'marble', 'silk', 'spices', 'tin', 'silver'] as const
export type GoodId = typeof goodIds[number]

/** Línea del diario producida por un sistema al resolver el año (texto ya en castellano). */
export type Chronicle = {
  text: string; tone?: 'good' | 'bad' | 'neutral'
  /** Pueblo al que se refiere la línea (diplomacia): la noticia abre su ficha. */
  faction?: FactionId
}

/** Señales que paran el avance rápido (ya definidas en types.ts → Signal). */
export type { Signal } from './types'

/**
 * Contexto que el motor pasa a cada sistema al resolver un año.
 * `roll()` devuelve un número determinista en [0, 1) (semilla de la partida).
 */
export type YearContext = {
  state: Readonly<State>
  era: Era
  year: number
  mods: Mods
  roll: () => number
}

/** Resultado anual de un sistema: su nuevo estado, recursos ganados/gastados y avisos. */
export type YearOutcome<S> = {
  slice: S
  stock?: Partial<Stock>
  happiness?: number
  chronicle: Chronicle[]
  signals: import('./types').Signal[]
}
