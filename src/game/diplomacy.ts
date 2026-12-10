import { actors, dipRules, type DipStance } from '../data/politics'
import { dipText as tx } from '../data/text-politics'
import { sumMods, factionIds, type Chronicle, type Era, type FactionId, type Mods, type YearContext, type YearOutcome } from './contracts'
import type { Signal } from './types'

export type TreatyKind = 'allianceMilitary' | 'allianceCommercial' | 'peace' | 'tributeIn' | 'tributeOut' | 'hostages' | 'marriage' | 'foederati'
export const treatyKinds: readonly TreatyKind[] = ['allianceMilitary', 'allianceCommercial', 'peace', 'tributeIn', 'tributeOut', 'hostages', 'marriage', 'foederati']
export type PeaceCondition = 'none' | 'weTribute' | 'theyTribute' | 'hostages'
export type Treaty = { kind: TreatyKind; since: number; until?: number; amount?: number }
export type Relation = { attitude: number; war: boolean; treaties: Treaty[]; lastEmbassy: number }
export type Demand = { id: number; from: FactionId; amount: number; year: number; deadline: number }
export type DiplomacyState = { relations: Partial<Record<FactionId, Relation>>; demands: Demand[]; nextDemand: number }
/** Fuerza relativa que pasa el motor: poder romano y poder de cada pueblo (si falta, el valor de referencia). */
export type World = { ourPower: number; power?: Partial<Record<FactionId, number>> }
export type DipAction = 'embassy' | 'allyMilitary' | 'allyCommercial' | 'peace' | 'demandTribute' | 'payTribute' | 'hostages' | 'marriage' | 'declareWar' | 'federate'
export type DipCtx = { year: number; era: Era; coins: number; world: World; roll: () => number; mods?: Mods }
export type DipResult = { ok: boolean; accepted: boolean; slice: DiplomacyState; message: string; cost?: { coins: number }; chance?: number }

const clamp = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n))
const stanceOf = (f: FactionId): DipStance => actors[f]?.stance ?? 'defensive'
export const actorsOf = (era: Era) => factionIds.filter(f => actors[f]?.eras.includes(era))
export const theirPower = (w: World, f: FactionId) => w.power?.[f] ?? actors[f]?.strength ?? 50
/** Poder romano / poder del pueblo, acotado. */
export const powerRatio = (w: World, f: FactionId) => clamp(w.ourPower / Math.max(1, theirPower(w, f)), dipRules.ratioRange[0], dipRules.ratioRange[1])

export const newRelation = (f: FactionId): Relation => ({ attitude: actors[f]?.attitude ?? 0, war: false, treaties: [], lastEmbassy: -Infinity })
export function startDiplomacy(era: Era): DiplomacyState {
  return ensureActors({ relations: {}, demands: [], nextDemand: 1 }, era)
}
export function ensureActors(s: DiplomacyState, era: Era): DiplomacyState {
  const add = actorsOf(era).filter(f => !s.relations[f])
  return add.length ? { ...s, relations: { ...s.relations, ...Object.fromEntries(add.map(f => [f, newRelation(f)])) } } : s
}
export const relationOf = (s: DiplomacyState, f: FactionId): Relation => s.relations[f] ?? newRelation(f)
export const hasTreaty = (s: DiplomacyState, f: FactionId, kind: TreatyKind) => relationOf(s, f).treaties.some(t => t.kind === kind)
export const atWar = (s: DiplomacyState, f: FactionId) => relationOf(s, f).war
export const isAllied = (s: DiplomacyState, f: FactionId) => hasTreaty(s, f, 'allianceMilitary') || hasTreaty(s, f, 'allianceCommercial')

const set = (s: DiplomacyState, f: FactionId, patch: Partial<Relation>): DiplomacyState =>
  ({ ...s, relations: { ...s.relations, [f]: { ...relationOf(s, f), ...patch } } })
const bump = (s: DiplomacyState, f: FactionId, d: number) => set(s, f, { attitude: clamp(Math.round(relationOf(s, f).attitude + d), -100, 100) })
const addTreaty = (s: DiplomacyState, f: FactionId, t: Treaty) => set(s, f, { treaties: [...relationOf(s, f).treaties.filter(x => x.kind !== t.kind), t] })
const dropTreaties = (s: DiplomacyState, f: FactionId, kinds: readonly TreatyKind[]) =>
  set(s, f, { treaties: relationOf(s, f).treaties.filter(t => !kinds.includes(t.kind)) })

export const embassyCost = (era: Era) => dipRules.embassyBase + dipRules.embassyPerEra * era
export const tributeAmount = (era: Era, ratio: number) => Math.round(dipRules.tribute.base * (1 + era * 0.5) * clamp(ratio, 0.5, 2))
export const actionCost = (a: DipAction, era: Era): number =>
  a === 'embassy' ? embassyCost(era) : a === 'allyMilitary' ? dipRules.allyMilitary.cost : a === 'allyCommercial' ? dipRules.allyCommercial.cost
    : a === 'hostages' ? dipRules.hostages.cost : a === 'marriage' ? dipRules.marriage.cost : 0

/** Por qué no se puede hacer la acción (vacío si se puede intentar). */
export function blocked(s: DiplomacyState, f: FactionId, a: DipAction, ctx: Pick<DipCtx, 'year' | 'era' | 'coins'>): string {
  const r = relationOf(s, f)
  const cost = actionCost(a, ctx.era)
  if (cost > ctx.coins) return tx.noCoins(cost)
  switch (a) {
    case 'embassy': return r.war ? tx.atWar : ctx.year - r.lastEmbassy < dipRules.embassyCooldown ? tx.embassyRecent : ''
    case 'allyMilitary': return r.war ? tx.atWar : hasTreaty(s, f, 'allianceMilitary') ? tx.already : r.attitude < dipRules.allyMilitary.minAttitude ? tx.needsAttitude(dipRules.allyMilitary.minAttitude) : ''
    case 'allyCommercial': return r.war ? tx.atWar : hasTreaty(s, f, 'allianceCommercial') ? tx.already : r.attitude < dipRules.allyCommercial.minAttitude ? tx.needsAttitude(dipRules.allyCommercial.minAttitude) : ''
    case 'peace': return !r.war ? tx.notAtWar : ''
    case 'demandTribute': return r.war ? tx.atWar : hasTreaty(s, f, 'tributeIn') || hasTreaty(s, f, 'tributeOut') ? tx.already : isAllied(s, f) ? tx.allied : ''
    case 'payTribute': return r.war ? tx.atWar : hasTreaty(s, f, 'tributeOut') ? tx.already : ''
    case 'hostages': return r.war ? tx.atWar : hasTreaty(s, f, 'hostages') ? tx.already : r.attitude < dipRules.hostages.minAttitude ? tx.needsAttitude(dipRules.hostages.minAttitude) : ''
    case 'marriage': return ctx.era < dipRules.marriage.fromEra ? tx.marriageEra : r.war ? tx.atWar : hasTreaty(s, f, 'marriage') ? tx.already : r.attitude < dipRules.marriage.minAttitude ? tx.needsAttitude(dipRules.marriage.minAttitude) : ''
    case 'declareWar': return r.war ? tx.alreadyWar : ''
    case 'federate': return ctx.era !== dipRules.foederati.era ? tx.federateEra : r.war ? tx.atWar : hasTreaty(s, f, 'foederati') ? tx.already : r.attitude < dipRules.foederati.minAttitude ? tx.needsAttitude(dipRules.foederati.minAttitude) : ''
  }
}

/** Probabilidad de aceptación (determinista; la tirada la hace `dipAction`). */
export function acceptChance(a: DipAction, attitude: number, ratio: number, stance: DipStance, condition: PeaceCondition = 'none'): number {
  const lean = stance === 'defensive' ? 0.1 : stance === 'aggressive' ? -0.15 : 0
  switch (a) {
    case 'embassy': case 'declareWar': return 1
    case 'allyMilitary': return clamp(0.3 + (attitude - dipRules.allyMilitary.minAttitude) / 150 + lean + (ratio - 1) * 0.1, 0.05, 0.95)
    case 'allyCommercial': return clamp(0.4 + (attitude - dipRules.allyCommercial.minAttitude) / 150 + (stance === 'trader' ? 0.2 : 0), 0.05, 0.95)
    case 'peace': return clamp(0.4 + attitude / 300 + (ratio - 1) * 0.3 + { none: 0, weTribute: 0.2, theyTribute: -0.25, hostages: -0.1 }[condition], 0.05, 0.95)
    case 'demandTribute': return clamp(0.15 + (ratio - 1) * 0.45 + attitude / 400 + (stance === 'aggressive' ? -0.1 : 0), 0.02, 0.9)
    case 'payTribute': return 0.95
    case 'hostages': return clamp(0.5 + attitude / 200, 0.05, 0.95)
    case 'marriage': return clamp(0.3 + (attitude - dipRules.marriage.minAttitude) / 150, 0.05, 0.9)
    case 'federate': return clamp(0.4 + attitude / 200 + (ratio < 1 ? 0.1 : 0), 0.05, 0.9)
  }
}
export const chanceFor = (s: DiplomacyState, f: FactionId, a: DipAction, world: World, condition: PeaceCondition = 'none') =>
  acceptChance(a, relationOf(s, f).attitude, powerRatio(world, f), stanceOf(f), condition)

const refuse = (s: DiplomacyState, f: FactionId, message: string, chance: number, penalty = 3): DipResult =>
  ({ ok: true, accepted: false, slice: bump(s, f, -penalty), message, chance })

export function dipAction(s: DiplomacyState, f: FactionId, a: DipAction, ctx: DipCtx, condition: PeaceCondition = 'none'): DipResult {
  const name = tx.actor[f]
  const stop = blocked(s, f, a, ctx)
  if (stop) return { ok: false, accepted: false, slice: s, message: stop }
  const ratio = powerRatio(ctx.world, f)
  const chance = chanceFor(s, f, a, ctx.world, condition)
  const cost = actionCost(a, ctx.era)
  const paid = (slice: DiplomacyState): DipResult => ({ ok: true, accepted: true, slice, message: '', chance, cost: cost ? { coins: cost } : undefined })
  const win = ctx.roll() < chance
  const until = (years: number) => ctx.year + years
  switch (a) {
    case 'embassy': {
      const [lo, hi] = dipRules.embassyGain
      const gain = Math.round((lo + Math.floor(ctx.roll() * (hi - lo + 1))) * (1 + Math.max(0, ctx.mods?.diplomacy ?? 0)))
      const slice = set(s, f, { lastEmbassy: ctx.year, attitude: clamp(relationOf(s, f).attitude + gain, -100, 100) })
      return { ...paid(slice), message: tx.embassy(name, gain) }
    }
    case 'allyMilitary': case 'allyCommercial': {
      if (!win) return refuse(s, f, tx.refused(name, a), chance)
      const rule = a === 'allyMilitary' ? dipRules.allyMilitary : dipRules.allyCommercial
      const kind: TreatyKind = a === 'allyMilitary' ? 'allianceMilitary' : 'allianceCommercial'
      return { ...paid(bump(addTreaty(s, f, { kind, since: ctx.year, until: until(rule.years) }), f, 8)), message: tx.signed(name, kind) }
    }
    case 'peace': {
      if (!win) return refuse(s, f, tx.refused(name, a), chance, 1)
      let slice = set(s, f, { war: false })
      slice = addTreaty(slice, f, { kind: 'peace', since: ctx.year, until: until(dipRules.peace.years) })
      if (condition === 'weTribute') slice = addTreaty(slice, f, { kind: 'tributeOut', since: ctx.year, until: until(dipRules.tribute.years), amount: tributeAmount(ctx.era, 1 / ratio) })
      if (condition === 'theyTribute') slice = addTreaty(slice, f, { kind: 'tributeIn', since: ctx.year, until: until(dipRules.tribute.years), amount: tributeAmount(ctx.era, ratio) })
      if (condition === 'hostages') slice = addTreaty(slice, f, { kind: 'hostages', since: ctx.year, until: until(dipRules.hostages.years) })
      return { ...paid(bump(slice, f, 15)), message: tx.peace(name, condition) }
    }
    case 'demandTribute': {
      if (!win) return refuse(s, f, tx.refused(name, a), chance, 10)
      const amount = tributeAmount(ctx.era, ratio)
      return { ...paid(bump(addTreaty(s, f, { kind: 'tributeIn', since: ctx.year, until: until(dipRules.tribute.years), amount }), f, -12)), message: tx.tributeIn(name, amount) }
    }
    case 'payTribute': {
      const amount = tributeAmount(ctx.era, 1 / ratio)
      return { ...paid(bump(addTreaty(s, f, { kind: 'tributeOut', since: ctx.year, until: until(dipRules.tribute.years), amount }), f, 10)), message: tx.tributeOut(name, amount) }
    }
    case 'hostages': {
      if (!win) return refuse(s, f, tx.refused(name, a), chance)
      return { ...paid(bump(addTreaty(s, f, { kind: 'hostages', since: ctx.year, until: until(dipRules.hostages.years) }), f, 10)), message: tx.signed(name, 'hostages') }
    }
    case 'marriage': {
      if (!win) return refuse(s, f, tx.refused(name, a), chance)
      return { ...paid(bump(addTreaty(s, f, { kind: 'marriage', since: ctx.year }), f, 25)), message: tx.signed(name, 'marriage') }
    }
    case 'declareWar': {
      const slice = set(dropTreaties(s, f, ['allianceMilitary', 'allianceCommercial', 'peace', 'hostages', 'marriage', 'tributeIn', 'tributeOut', 'foederati']), f, { war: true, attitude: Math.min(relationOf(s, f).attitude, dipRules.war.attitude) })
      return { ok: true, accepted: true, slice, message: tx.war(name), chance: 1 }
    }
    case 'federate': {
      if (!win) return refuse(s, f, tx.refused(name, a), chance)
      return { ...paid(bump(addTreaty(s, f, { kind: 'foederati', since: ctx.year, amount: dipRules.foederati.troops }), f, 5)), message: tx.signed(name, 'foederati') }
    }
  }
}

/** Respuesta a una exigencia de la IA. */
export function answerDemand(s: DiplomacyState, id: number, accept: boolean, ctx: Pick<DipCtx, 'year' | 'era' | 'roll'>): DipResult {
  const d = s.demands.find(x => x.id === id)
  if (!d) return { ok: false, accepted: false, slice: s, message: tx.noDemand }
  const name = tx.actor[d.from]
  let slice: DiplomacyState = { ...s, demands: s.demands.filter(x => x !== d) }
  if (accept) {
    slice = bump(addTreaty(slice, d.from, { kind: 'tributeOut', since: ctx.year, until: ctx.year + dipRules.tribute.years, amount: d.amount }), d.from, 5)
    return { ok: true, accepted: true, slice, message: tx.tributeOut(name, d.amount) }
  }
  slice = bump(slice, d.from, dipRules.refuseAttitude)
  const warlike = relationOf(slice, d.from).attitude < dipRules.aiWarBelow && ctx.roll() < 0.5
  if (warlike) slice = set(slice, d.from, { war: true })
  return { ok: true, accepted: false, slice, message: warlike ? tx.refusedWar(name) : tx.demandRefused(name) }
}

/** Modificadores globales de los tratados (comercio y diplomacia). */
export function diplomacyMods(s: DiplomacyState): Mods {
  const all = Object.values(s.relations).flatMap(r => r!.treaties.map(t => t.kind))
  return sumMods(...all.map((k): Mods => k === 'allianceCommercial' ? { tradeIncome: dipRules.tradeMod }
    : k === 'allianceMilitary' || k === 'marriage' ? { diplomacy: dipRules.diplomacyMod } : {}))
}
/** Tropas federadas disponibles (era 7). */
export const foederatiTroops = (s: DiplomacyState) =>
  Object.values(s.relations).reduce((a, r) => a + r!.treaties.filter(t => t.kind === 'foederati').reduce((b, t) => b + (t.amount ?? 0), 0), 0)
/** Denarios netos por año de los tributos (positivo = ingreso). */
export const tributeBalance = (s: DiplomacyState) =>
  Object.values(s.relations).reduce((a, r) => a + r!.treaties.reduce((b, t) => b + (t.kind === 'tributeIn' ? t.amount ?? 0 : t.kind === 'tributeOut' ? -(t.amount ?? 0) : 0), 0), 0)

export function resolveDiplomacyYear(ctx: YearContext, state: DiplomacyState, world: World): YearOutcome<DiplomacyState> {
  const chronicle: Chronicle[] = [], signals: Signal[] = []
  let s = ensureActors(state, ctx.era)
  let coins = 0
  for (const f of Object.keys(s.relations) as FactionId[]) {
    const r = relationOf(s, f), name = tx.actor[f], stance = stanceOf(f)
    const ratio = powerRatio(world, f)
    // tratados: caducidad y tributos
    for (const t of r.treaties) {
      if (t.until !== undefined && ctx.year >= t.until) {
        s = dropTreaties(s, f, [t.kind])
        chronicle.push({ text: tx.expired(name, t.kind), tone: 'neutral' })
        if (t.kind === 'tributeIn') s = bump(s, f, -5)
      } else coins += t.kind === 'tributeIn' ? t.amount ?? 0 : t.kind === 'tributeOut' ? -(t.amount ?? 0) : 0
    }
    // deriva de actitud
    const cur = relationOf(s, f)
    const home = actors[f]?.attitude ?? 0
    let drift = cur.attitude < home ? dipRules.drift : cur.attitude > home ? -dipRules.drift : 0
    if (cur.war) drift = dipRules.warDrift
    else if (stance === 'aggressive' && ratio < 1) drift -= 1
    if (cur.treaties.some(t => t.kind === 'allianceCommercial') && stance === 'trader') drift += 1
    if (cur.treaties.some(t => t.kind === 'marriage' || t.kind === 'hostages')) drift = Math.max(drift, 0)
    let att = clamp(cur.attitude + drift, -100, 100)
    if (!cur.war && cur.treaties.some(t => t.kind === 'allianceMilitary')) att = Math.max(att, dipRules.allianceFloor)
    s = set(s, f, { attitude: att })
    // los federados se rebelan si el trato es malo
    if (hasTreaty(s, f, 'foederati') && att < dipRules.foederati.revoltBelow) {
      s = set(dropTreaties(s, f, ['foederati']), f, { war: true })
      chronicle.push({ text: tx.foederatiRevolt(name), tone: 'bad' })
      signals.push('hostileArmy')
      continue
    }
    // exigencias y guerra de la IA
    const now = relationOf(s, f)
    if (now.war || isAllied(s, f) || hasTreaty(s, f, 'peace')) continue
    if (att < dipRules.aiWarBelow && stance === 'aggressive' && ctx.roll() < dipRules.aiWarChance) {
      s = set(s, f, { war: true })
      chronicle.push({ text: tx.aiWar(name), tone: 'bad' })
      signals.push('hostileArmy')
    } else if (stance === 'aggressive' && att < dipRules.demandAttitude && ratio < 1 && !s.demands.some(d => d.from === f) && ctx.roll() < dipRules.demandChance) {
      const amount = tributeAmount(ctx.era, 1 / ratio)
      s = { ...s, nextDemand: s.nextDemand + 1, demands: [...s.demands, { id: s.nextDemand, from: f, amount, year: ctx.year, deadline: ctx.year + dipRules.demandYears }] }
      chronicle.push({ text: tx.demand(name, amount), tone: 'bad' })
      signals.push('choice')
    }
  }
  // exigencias sin respuesta = rechazo
  for (const d of s.demands.filter(x => ctx.year >= x.deadline)) {
    const res = answerDemand(s, d.id, false, ctx)
    s = res.slice
    chronicle.push({ text: res.message, tone: 'bad' })
    if (atWar(s, d.from)) signals.push('hostileArmy')
  }
  return { slice: s, stock: coins ? { coins } : undefined, chronicle, signals: [...new Set(signals)] }
}

export function validateDiplomacy(s: DiplomacyState): string[] {
  const errors: string[] = []
  for (const [f, r] of Object.entries(s.relations) as [FactionId, Relation][]) {
    if (!factionIds.includes(f)) errors.push(`pueblo desconocido: ${f}`)
    if (typeof r.attitude !== 'number' || r.attitude < -100 || r.attitude > 100) errors.push(`actitud fuera de rango: ${f}`)
    const kinds = r.treaties.map(t => t.kind)
    if (new Set(kinds).size !== kinds.length) errors.push(`tratado repetido: ${f}`)
    for (const t of r.treaties) {
      if (!treatyKinds.includes(t.kind)) errors.push(`tratado desconocido: ${f}`)
      if (t.until !== undefined && t.until < t.since) errors.push(`tratado con plazo inválido: ${f}`)
    }
    if (r.war && kinds.some(k => k === 'peace' || k === 'allianceMilitary' || k === 'allianceCommercial')) errors.push(`guerra con paz o alianza: ${f}`)
    if (kinds.includes('tributeIn') && kinds.includes('tributeOut')) errors.push(`tributo en ambos sentidos: ${f}`)
    if (kinds.includes('foederati') && r.war) errors.push(`foederati en guerra: ${f}`)
  }
  for (const d of s.demands) if (!s.relations[d.from]) errors.push(`exigencia de un pueblo sin relación: ${d.from}`)
  return errors
}
