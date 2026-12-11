// Qué hacer con una plaza vencida (conquista o rendición tras un asedio): siete salidas con coste y efecto distintos.
// Lógica pura: el sistema `conquest` aplica el plan al estado completo.
import type { Stock } from '../data/rules'
import type { FactionId, RegionId } from './contracts'
import type { Status } from './world'

export const settlementChoices = ['province', 'client', 'ally', 'sack', 'raze', 'free', 'hostages'] as const
export type SettlementChoice = typeof settlementChoices[number]
/** Plaza vencida que espera que el jugador decida su destino. */
export type Settling = { region: RegionId; year: number; via: 'battle' | 'siege'; force?: string }

export const settlementRules = {
  /** Lealtad con que entra una plaza que Roma se queda, según la salida elegida. */
  loyalty: { province: 55, ally: 70, sack: 30 },
  /** Fuerza que conserva la región si Roma no se la queda (se multiplica). */
  strength: { client: 0.6, raze: 0.15, free: 0.8, hostages: 0.7 },
  /** Denarios de indemnización por punto de fuerza de la región (cliente) y botín (saqueo, arrasar). */
  indemnity: 8,
  loot: { sack: { coins: 6, wheat: 5, iron: 1 }, raze: { coins: 3, wheat: 2, iron: 0 } },
  /** Años de tregua con la potencia vencida. */
  truce: { client: 20, hostages: 12 },
  glory: { province: 0, client: 2, ally: 0, sack: 0, raze: 1, free: 3, hostages: 1 },
  influence: { province: 0, client: 1, ally: 1, sack: -2, raze: -5, free: 4, hostages: 3 },
} as const

export type SettlementPlan = {
  /** Roma se queda con la plaza. */
  held: boolean
  status?: Exclude<Status, 'independent' | 'capital'>
  startLoyalty?: number
  /** Multiplicador de la fuerza de la región si no se queda. */
  strengthFactor: number
  /** Si no se queda: pasa a `free` (libre/arrasada) o conserva a su potencia. */
  becomesFree: boolean
  stock: Partial<Stock>
  glory: number
  influence: number
  truceYears: number
}

/** Efecto de cada salida sobre una región de la fuerza dada (en las unidades de los datos de regiones). */
export function settlementPlan(choice: SettlementChoice, strength: number): SettlementPlan {
  const r = settlementRules
  const base = { stock: {} as Partial<Stock>, glory: r.glory[choice], influence: r.influence[choice], truceYears: 0, strengthFactor: 1, becomesFree: false }
  switch (choice) {
    case 'province': return { ...base, held: true, status: 'province', startLoyalty: r.loyalty.province }
    case 'ally': return { ...base, held: true, status: 'ally', startLoyalty: r.loyalty.ally }
    case 'sack': return { ...base, held: true, status: 'province', startLoyalty: r.loyalty.sack,
      stock: { coins: Math.round(strength * r.loot.sack.coins), wheat: Math.round(strength * r.loot.sack.wheat), iron: Math.round(strength * r.loot.sack.iron) } }
    case 'client': return { ...base, held: false, strengthFactor: r.strength.client, truceYears: r.truce.client, stock: { coins: Math.round(strength * r.indemnity) } }
    case 'hostages': return { ...base, held: false, strengthFactor: r.strength.hostages, truceYears: r.truce.hostages }
    case 'raze': return { ...base, held: false, strengthFactor: r.strength.raze, becomesFree: true,
      stock: { coins: Math.round(strength * r.loot.raze.coins), wheat: Math.round(strength * r.loot.raze.wheat) } }
    case 'free': return { ...base, held: false, strengthFactor: r.strength.free, becomesFree: true }
  }
}
export const isSettlementChoice = (v: string): v is SettlementChoice => (settlementChoices as readonly string[]).includes(v)
export type Truces = Partial<Record<FactionId, number>>
