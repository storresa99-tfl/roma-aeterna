// Moneda e inflación (§6.6): devaluación, deriva de la crisis del siglo III y edicto de precios máximos.
import { tradeRules } from '../data/goods'
import { tt } from '../data/text-trade'
import type { Chronicle, Era, Mods } from './contracts'

const rules = tradeRules.currency
export type CurrencyError = 'currencyEra' | 'purity' | 'edictEra' | 'edictActive' | 'edictCooldown' | 'noEdict'
export class CurrencyFault extends Error {
  constructor(public readonly code: CurrencyError) { super(code) }
}

export type CurrencyState = {
  /** Subida acumulada de precios y sueldos (0,12 = +12 %). */
  inflation: number
  /** Ley de plata del denario (1 = pura). Cuanto menor, más lenta la recuperación. */
  purity: number
  /** Años de las devaluaciones recientes (la reincidencia agrava la inflación). */
  debased: number[]
  /** Edicto vigente: precios congelados; la inflación que no se ve se acumula en `hidden`. */
  edict: { years: number } | null
  hidden: number
  cooldown: number
}
export const initialCurrency = (): CurrencyState => ({ inflation: 0, purity: 1, debased: [], edict: null, hidden: 0, cooldown: 0 })

export const priceIndex = (source: CurrencyState | { currency: CurrencyState }) =>
  1 + ('currency' in source ? source.currency : source).inflation
export const isFrozen = (source: CurrencyState | { currency: CurrencyState }) =>
  ('currency' in source ? source.currency : source).edict !== null
const modFactor = (mods: Mods) => Math.max(0, 1 + (mods.inflation ?? 0))

/** Devaluación voluntaria: denarios inmediatos a cambio de inflación (el efecto crece con la reincidencia). */
export function quoteDebasement(c: CurrencyState, year: number, taxes: number, mods: Mods = {}) {
  const recent = c.debased.filter(y => year - y < rules.debaseWindow).length
  const inflation = rules.debaseInflation * (1 + recent * rules.debaseRepeat) * modFactor(mods)
  return { coins: Math.round(Math.max(0, taxes) * rules.debaseGain), inflation, recent }
}
export function debase(c: CurrencyState, era: Era, year: number, taxes: number, mods: Mods = {}) {
  if (era < rules.mintEra) throw new CurrencyFault('currencyEra')
  if (c.purity - rules.debaseStep < rules.minPurity - 1e-9) throw new CurrencyFault('purity')
  const quote = quoteDebasement(c, year, taxes, mods)
  const currency: CurrencyState = {
    ...c, purity: Math.round((c.purity - rules.debaseStep) * 100) / 100, inflation: c.inflation + quote.inflation,
    debased: [...c.debased.filter(y => year - y < rules.debaseWindow), year],
  }
  const chronicle: Chronicle[] = [{ text: tt.debased(quote.coins, Math.round(quote.inflation * 100)), tone: 'neutral' }]
  return { currency, coins: quote.coins, inflation: quote.inflation, chronicle }
}

/** Edicto de precios máximos (Diocleciano, 301): congela precios con escasez como efecto secundario. */
export function proclaimEdict(c: CurrencyState, era: Era): CurrencyState {
  if (era < rules.edictEra) throw new CurrencyFault('edictEra')
  if (c.edict) throw new CurrencyFault('edictActive')
  if (c.cooldown > 0) throw new CurrencyFault('edictCooldown')
  return { ...c, edict: { years: rules.edictYears }, hidden: 0 }
}
const endEdict = (c: CurrencyState): CurrencyState => ({
  ...c, edict: null, hidden: 0, inflation: c.inflation + c.hidden * rules.edictHidden, cooldown: rules.edictCooldown,
})
export function revokeEdict(c: CurrencyState): CurrencyState {
  if (!c.edict) throw new CurrencyFault('noEdict')
  return endEdict(c)
}

/** Un año de moneda: la inflación decae sola; en la crisis del siglo III sube por deriva; el edicto la oculta. */
export function stepCurrency(c: CurrencyState, era: Era, mods: Mods, roll: () => number) {
  const chronicle: Chronicle[] = []
  const decay = rules.decay * (0.5 + 0.5 * c.purity)
  const drift = era === rules.driftEra ? (rules.drift + roll() * rules.driftNoise) * modFactor(mods) : 0
  const next = c.inflation * (1 - decay) + drift
  let currency: CurrencyState = { ...c, cooldown: Math.max(0, c.cooldown - 1) }
  if (c.edict) {
    currency = { ...currency, hidden: Math.min(rules.edictCap, c.hidden + Math.max(0, next - c.inflation)) }
    const years = c.edict.years - 1
    if (years <= 0) {
      currency = endEdict(currency)
      chronicle.push({ text: tt.edictEnded(Math.round(currency.inflation * 100)), tone: 'bad' })
    } else currency = { ...currency, edict: { years } }
  } else {
    currency = { ...currency, inflation: Math.max(0, next) }
    if (drift > 0 && Math.round(c.inflation * 100) < Math.round(currency.inflation * 100) && Math.round(currency.inflation * 100) % 10 === 0)
      chronicle.push({ text: tt.drift(Math.round(currency.inflation * 100)), tone: 'bad' })
  }
  return { currency, chronicle }
}

export function validateCurrency(c: CurrencyState): string[] {
  const bad: string[] = []
  if (!Number.isFinite(c.inflation) || c.inflation < 0) bad.push('inflation')
  if (!Number.isFinite(c.purity) || c.purity <= 0 || c.purity > 1) bad.push('purity')
  if (c.hidden < 0 || c.cooldown < 0) bad.push('counters')
  if (c.edict && (!Number.isInteger(c.edict.years) || c.edict.years < 1)) bad.push('edict')
  return bad
}
