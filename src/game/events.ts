// Esdeveniments del año (§14.2–14.3): los históricos se adaptan si la historia ya cambió; los aleatorios salen cada 3–4 años
// y nunca repiten tipo. Este módulo no toca el estado del motor: devuelve efectos en datos para que el motor los aplique
// (y `applyWorldEffects` de world.ts aplica los que conciernen al mapa).
import type { Chronicle, Era, RegionId, YearContext, YearOutcome } from './contracts'
import { eventById, eventRules, historicEvents, randomEvents, type Cond, type Effects, type EventDef } from '../data/events'
import { ord } from '../data/regions'
import { eras, type Stock } from '../data/rules'
import { eventText, wt } from '../data/text-world'
import type { Signal } from './types'

export type PendingEvent = { id: string; year: number; adapted: boolean; treasury?: number }
export type EventLogEntry = { id: string; year: number; option?: string }
export type EventsState = {
  /** Históricos ya resueltos u omitidos. */
  done: string[]
  /** Decisiones esperando respuesta del jugador. */
  pending: PendingEvent[]
  /** Marcas que dejan las decisiones (`unlock`); las condiciones las leen. */
  flags: string[]
  lastTag: string | null
  /** Años que faltan para el siguiente aleatorio. */
  cooldown: number
  log: EventLogEntry[]
  followups?: { id: string; due: number }[]
}
/** Lo que el motor aporta para evaluar las condiciones. */
export type EventFacts = {
  /** Regiones que tiene el jugador. */
  held: readonly RegionId[]
  people: number
  stock: Stock
  /** Marcas externas (leyes aprobadas, tecnologías…) que se suman a las del esdeveniment. */
  flags?: readonly string[]
}
export type EventsOutcome = YearOutcome<EventsState> & {
  /** Efectos de los esdeveniments automáticos de este año, ya fusionados y escalados por época. */
  effects: Effects
  /** Ids de los esdeveniments que se han aplicado solos. */
  applied: string[]
  pending: PendingEvent[]
}
export type EventOptionView = { id: string; label: string; detail: string; effects: Effects; affordable: boolean; followup?: { title: string; years: number } }
export type EventView = {
  id: string; kind: 'historic' | 'random'; year: number; legend: boolean; adapted: boolean
  title: string; text: string; options: EventOptionView[]
}

export const initEvents = (): EventsState => ({ done: [], pending: [], flags: [], lastTag: null, cooldown: eventRules.randomGap[0], log: [] })
export const eraAtYear = (year: number) => eras.findLastIndex(start => year >= start) as Era

// ── Efectos ─────────────────────────────────────────────────────────────────
/** Multiplica las cantidades de `stock` por el factor de la época. */
export const scaleEffects = (fx: Effects, era: Era): Effects => {
  if (!fx.stock) return fx
  const k = eventRules.eraScale[era]
  return { ...fx, stock: Object.fromEntries(Object.entries(fx.stock).map(([r, n]) => [r, Math.round(n * k)])) }
}
export function pricedEffects(fx: Effects, era: Era, treasury = 0): Effects {
  const scaled = scaleEffects(fx, era)
  const coins = scaled.stock?.coins ?? 0
  if (coins >= 0) return scaled
  const charge = Math.max(-coins, Math.min(-coins * eventRules.maximumCostFactor, Math.round(treasury * eventRules.reserveCostShare)))
  return { ...scaled, stock: { ...scaled.stock, coins: -charge } }
}
const sum = (a?: number, b?: number) => (a === undefined && b === undefined ? undefined : (a ?? 0) + (b ?? 0))
export function mergeEffects(...all: Effects[]): Effects {
  const out: Effects = {}
  for (const fx of all) {
    if (fx.stock) {
      const stock: Partial<Stock> = { ...out.stock }
      for (const [r, n] of Object.entries(fx.stock) as [keyof Stock, number][]) stock[r] = (stock[r] ?? 0) + n
      out.stock = stock
    }
    for (const k of ['happiness', 'influence', 'people', 'army'] as const) { const v = sum(out[k], fx[k]); if (v !== undefined) out[k] = v }
    for (const k of ['mods', 'spawn', 'conquer', 'release', 'dismiss', 'unlock'] as const)
      if (fx[k]?.length) (out as Record<string, unknown>)[k] = [...(out[k] ?? []), ...fx[k]!]
    if (fx.prices) out.prices = { ...out.prices, ...fx.prices }
  }
  return out
}
/** ¿Se puede pagar lo que cuestan los efectos con este almacén? */
export const affordable = (fx: Effects, stock: Partial<Stock>) =>
  (Object.entries(fx.stock ?? {}) as [keyof Stock, number][]).every(([r, n]) => n >= 0 || (stock[r] ?? 0) + n >= 0)

// ── Condiciones ─────────────────────────────────────────────────────────────
type Check = { held: ReadonlySet<RegionId>; flags: ReadonlySet<string>; era: Era; year: number; people: number }
const holds = (c: Cond | undefined, x: Check) => !c || (
  (c.held ?? []).every(r => x.held.has(r)) && (c.free ?? []).every(r => !x.held.has(r))
  && (c.heldCount === undefined || x.held.size >= c.heldCount)
  && (c.flags ?? []).every(f => x.flags.has(f)) && !(c.noFlags ?? []).some(f => x.flags.has(f))
  && (c.minEra === undefined || x.era >= c.minEra) && (c.maxEra === undefined || x.era <= c.maxEra)
  && (c.minYear === undefined || ord(x.year) >= ord(c.minYear)) && (c.minPeople === undefined || x.people >= c.minPeople))

// ── Textos ──────────────────────────────────────────────────────────────────
const copy = (def: EventDef, adapted: boolean) => {
  const c = eventText[def.id]
  const text = adapted ? c.adapt ?? c.text : c.text
  return { title: c.title, text: def.legend && !adapted && !/tradici/i.test(text) ? `${wt.event.legend}: ${text}` : text }
}
const tone = (fx: Effects): Chronicle['tone'] => ((fx.happiness ?? 0) > 0 ? 'good' : (fx.happiness ?? 0) < 0 ? 'bad' : 'neutral')

// ── Año ─────────────────────────────────────────────────────────────────────
export function resolveEventsYear(ctx: YearContext, previous: EventsState, facts: EventFacts): EventsOutcome {
  const s = structuredClone(previous)
  const chronicle: Chronicle[] = []
  const signals: Signal[] = []
  const applied: string[] = []
  const autos: Effects[] = []
  const check = (): Check => ({ held: new Set(facts.held), flags: new Set([...s.flags, ...(facts.flags ?? [])]), era: ctx.era, year: ctx.year, people: facts.people })
  const auto = (def: EventDef, fx: Effects, adapted: boolean) => {
    const scaled = scaleEffects(fx, ctx.era)
    autos.push(scaled)
    s.flags.push(...(fx.unlock ?? []))
    applied.push(def.id)
    const c = copy(def, adapted)
    chronicle.push({ text: `${c.title}. ${c.text}`, tone: tone(fx) })
  }
  const ask = (def: EventDef) => {
    s.pending.push({ id: def.id, year: ctx.year, adapted: false, treasury: facts.stock.coins })
    if (!signals.includes('choice')) signals.push('choice')
    chronicle.push({ text: `${copy(def, false).title}: ${wt.event.pending.toLowerCase()}.`, tone: 'neutral' })
  }

  let historic = false
  let choices = 0
  for (const def of historicEvents) {
    if (s.done.includes(def.id) || s.pending.some(p => p.id === def.id) || ord(ctx.year) < ord(def.year)) continue
    if (ord(ctx.year) > ord(def.year) + (def.window ?? eventRules.defaultWindow)) { s.done.push(def.id); continue }
    const x = check()
    const adapted = !!def.adapt && holds(def.adapt.if, x)
    if (!adapted && !holds(def.when, x)) { s.done.push(def.id); continue }
    if (!adapted && def.options.length) {
      if (choices >= eventRules.maxChoicesPerYear) continue
      choices++
      ask(def)
    } else {
      s.done.push(def.id)
      auto(def, (adapted ? def.adapt!.auto : def.auto) ?? {}, adapted)
    }
    historic = true
  }

  const followup = s.followups?.find(item => item.due <= ord(ctx.year))
  if (followup && !s.pending.length) {
    const next = eventById(followup.id)
    if (next) ask(next)
    s.followups = s.followups?.filter(item => item !== followup)
  }
  s.cooldown = Math.max(0, s.cooldown - 1)
  if (s.cooldown === 0 && !historic && !s.pending.length) {
    const x = check()
    const candidates = randomEvents.filter(def => def.tag !== s.lastTag && holds(def.when, x))
    const recent = s.log.filter(item => ord(ctx.year) - ord(item.year) < eventRules.randomRepeatYears)
    const fresh = candidates.filter(def => !recent.some(item => eventById(item.id)?.tag === def.tag))
    const pool = fresh
    const total = pool.reduce((n, def) => n + (def.weight ?? 1), 0)
    if (pool.length) {
      let r = ctx.roll() * total
      const def = pool.find(d => (r -= d.weight ?? 1) < 0) ?? pool.at(-1)!
      s.lastTag = def.tag
      s.cooldown = eventRules.randomGap[0] + (ctx.roll() < 0.5 ? 0 : 1)
      if (def.options.length) ask(def)
      else { auto(def, def.auto ?? {}, false); s.log = [...s.log, { id: def.id, year: ctx.year }].slice(-eventRules.logSize) }
    }
  }
  const effects = mergeEffects(...autos)
  return { slice: s, stock: effects.stock, happiness: effects.happiness, chronicle, signals, effects, applied, pending: [...s.pending] }
}

// ── Decisiones ──────────────────────────────────────────────────────────────
import {tradeoffs} from './choices'
export function describeEvent(pending: PendingEvent, stock?: Partial<Stock>): EventView {
  const def = eventById(pending.id)
  if (!def) throw new Error(`evento desconocido: ${pending.id}`)
  const c = copy(def, pending.adapted)
  const era = eraAtYear(pending.year)
  const adjusted=tradeoffs(def.options.map(o=>pricedEffects(o.effects,era,pending.treasury)))
  const options: EventOptionView[] = def.options.map((o,i) => {
    const effects = adjusted[i]
    const followup = o.followup && { title: eventText[o.followup.id].title, years: o.followup.years }
    const [label, detail] = eventText[def.id].options?.[o.id] ?? [o.id, '']
    return { id: o.id, label, detail, effects, followup, affordable: stock ? affordable(effects, stock) : true }
  })
  if (stock && options.length && options.every(option => !option.affordable))
    options.push({ id: 'postpone-emergency', label: 'Aplazar por falta de recursos',
      detail: 'Roma pierde 2 puntos de felicidad durante tres años.', effects: { happiness: -2 }, affordable: true })
  return { id: def.id, kind: def.kind, year: pending.year, legend: !!def.legend, adapted: pending.adapted, title: c.title, text: c.text, options }
}
/** Resuelve una decisión pendiente. Devuelve el nuevo estado y los efectos (ya escalados) que el motor debe aplicar. */
export function chooseOption(previous: EventsState, eventId: string, optionId: string, stock?: Partial<Stock>, year?: number): { slice: EventsState; effects: Effects; chronicle: Chronicle[] } {
  const pending = previous.pending.find(p => p.id === eventId)
  const def = eventById(eventId)
  const option = def?.options.find(o => o.id === optionId)
  const view = pending && describeEvent(pending, stock).options.find(o => o.id === optionId)
  if (!pending || !def || !view || !view.affordable) throw new Error(`decisión no disponible: ${eventId}/${optionId}`)
  const effects = view.effects
  const playedYear = year ?? pending.year
  const followups = previous.followups ?? []
  const followup = option?.followup
  const slice: EventsState = {
    ...previous,
    pending: previous.pending.filter(p => p !== pending),
    done: def.kind === 'historic' ? [...previous.done, def.id] : previous.done,
    ...(followup ? { followups: [...followups, { id: followup.id, due: ord(playedYear) + followup.years }] } : {}),
    flags: [...previous.flags, ...(effects.unlock ?? [])],
    log: [...previous.log, { id: eventId, year: pending.year, option: optionId }].slice(-eventRules.logSize),
  }
  const label = view.label
  return { slice, effects, chronicle: [{ text: `${eventText[eventId].title}: ${label}.`, tone: tone(effects) }] }
}
