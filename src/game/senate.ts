import { lawById, laws, type Law } from '../data/laws'
import {rules} from "../data/rules"
import { shiftYear,yearsBetween,succession, type HeirKind, type Named } from '../data/heroes'
import {
  eraFactions, missions, rivalRules, rivals as rivalDefs, responses, senateRules,
  type MissionGoal, type RivalAction, type RivalResponse, type SenateFactionId,
} from '../data/politics'
import { senateText as tx } from '../data/text-politics'
import { sumMods, type Chronicle, type Era, type FactionId, type Mods, type RegionId, type YearContext, type YearOutcome } from './contracts'
import type { Signal } from './types'

/** Hechos del mundo que el motor pasa para comprobar misiones y sucesión. */
export type Facts = {
  owned: readonly RegionId[]
  buildingLevels: Readonly<Record<string, number>>
  /** Tropas actualmente enviadas a cada región. */
  troopsSent: Readonly<Partial<Record<RegionId, number>>>
  treaties: readonly { faction: FactionId; kind: 'peace' | 'alliance' }[]
  /** Reducción del riesgo de golpe (0–1), p. ej. de la habilidad «stability» de un héroe. */
  stability?: number
  /** ¿Es realista encargar esta misión ahora (ejército, alcance, pactos)? Sin él, toda misión vale. */
  canDo?: (goal: MissionGoal) => boolean
  canContinue?: (goal: MissionGoal, deadline: number) => boolean
}
export type ActiveMission = { id: string; since: number; deadline: number; goal: MissionGoal }
export type RivalState = { id: string; power: number; status: 'active' | 'allied' | 'away' | 'gone'; until?: number; lastAction: number }
export type Threat = { id: number; rival: string; action: RivalAction; year: number; deadline: number }
/** Banderas temporales que el motor debe conocer: sabotageRoutes, civilWar, usurpation, interregnum, warSympathy. */
export type TimedEffect = { flag: string; years: number; mods?: Mods }
export type Ruler = { age: number; heir?: HeirKind; crisis: number }
export type SenateState = {
  era: Era
  influence: number
  sympathy: Partial<Record<SenateFactionId, number>>
  laws: { id: string; year: number }[]
  proposed: Record<string, number>
  mission?: ActiveMission
  done: string[]
  failed: string[]
  nextMission: number
  rivals: RivalState[]
  threats: Threat[]
  nextThreat: number
  vetoUntil: number
  effects: TimedEffect[]
  ruler: Ruler
}
export type SenateResult = { ok: boolean; slice: SenateState; message: string; happiness?: number; law?: Law; passed?: boolean; cost?: { coins?: number } }
export type SenateOutcome = YearOutcome<SenateState> & { glory: number; influence: number }
export type Ctx = { era: Era; year: number; roll: () => number }

const clamp = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n))
const fail = (slice: SenateState, message: string): SenateResult => ({ ok: false, slice, message })
const pick = <T,>(list: readonly T[], roll: () => number) => list[Math.min(list.length - 1, Math.floor(roll() * list.length))]
const between = ([a, b]: [number, number], roll: () => number) => a + Math.floor(roll() * (b - a + 1))
export const factionsOf = (era: Era) => eraFactions[era].map(f => f.id)

function shift(sym: SenateState['sympathy'], ids: readonly SenateFactionId[], delta: number) {
  const out = { ...sym }
  for (const id of ids) if (id in out) out[id] = clamp(Math.round(out[id]! + delta), -senateRules.maxSympathy, senateRules.maxSympathy)
  return out
}
const withSympathy = (s: SenateState, ids: readonly SenateFactionId[], delta: number): SenateState => ({ ...s, sympathy: shift(s.sympathy, ids, delta) })
const meanSympathy = (s: SenateState) => { const v = Object.values(s.sympathy); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : 0 }

export function startSenate(year: number, era: Era): SenateState {
  return {
    era, influence: senateRules.startInfluence,
    sympathy: Object.fromEntries(eraFactions[era].map(f => [f.id, f.start])),
    laws: [], proposed: {}, done: [], failed: [], nextMission: shiftYear(year,senateRules.firstMissionYear),
    rivals: [], threats: [], nextThreat: 1, vetoUntil: rules.firstYear-1, effects: [],
    ruler: { age: succession.startAge, crisis: 0 },
  }
}

// ---- Influencia y leyes ----
export const addInfluence = (s: SenateState, n: number): SenateState =>
  ({ ...s, influence: clamp(s.influence + n, 0, senateRules.maxInfluence) })

export function voteForecast(s: SenateState, lawId: string, era: Era, spend = 0) {
  const law = lawById[lawId]
  const fs = eraFactions[era]
  const total = fs.reduce((a, f) => a + f.weight, 0)
  const rows = fs.map(f => ({
    id: f.id, weight: f.weight,
    support: clamp(0.5 + ((s.sympathy[f.id] ?? 0) * senateRules.sympathyWeight + (law.lean[f.id] ?? 0) * senateRules.leanWeight) / 200, 0, 1),
  }))
  const base = rows.reduce((a, r) => a + r.support * r.weight, 0) / total
  const bonus = clamp(spend * senateRules.influencePerPoint, 0, senateRules.influenceCap)
  const yes = clamp(base + bonus, 0, 1)
  const needed = law.threshold ?? (era >= succession.fromEra ? senateRules.decreeThreshold : senateRules.threshold)
  const noise = senateRules.noise
  return { rows, base, bonus, yes, needed, chance: clamp((yes - needed + noise) / (2 * noise), 0, 1) }
}
/** Influencia extra necesaria para que la ley prospere con seguridad (o 0). */
export function spendToPass(s: SenateState, lawId: string, era: Era) {
  const f = voteForecast(s, lawId, era)
  const gap = f.needed + senateRules.noise - f.base
  return gap <= 0 ? 0 : gap > senateRules.influenceCap ? Infinity : Math.ceil(gap / senateRules.influencePerPoint)
}
const expires:Record<string,number>={censo:-367,tribunado:-27,doceTablas:-27,liciniasSextias:-27,hortensia:-27,gabinia:-27,agraria:-27,italicos:212}
export type LawStatus = 'expired' | 'ok' | 'enacted' | 'early' | 'retry' | 'needs' | 'veto'
export function lawStatus(s: SenateState, lawId: string, year: number): LawStatus {
  const law = lawById[lawId]
  if (s.laws.some(l => l.id === lawId)) return 'enacted'
  if (year >= (expires[lawId]??Infinity)) return 'expired'
  if (year < law.from) return 'early'
  if (year < s.vetoUntil) return 'veto'
  if (law.needs?.some(n => !s.laws.some(l => l.id === n))) return 'needs'
  if (lawId in s.proposed && yearsBetween(s.proposed[lawId],year) < senateRules.retryYears) return 'retry'
  return 'ok'
}
export const availableLaws = (s: SenateState, year: number) => laws.filter(l => l.from <= year && year<(expires[l.id]??Infinity) && !s.laws.some(x => x.id === l.id))

export function proposeLaw(s: SenateState, lawId: string, spend: number, ctx: Ctx): SenateResult {
  const law = lawById[lawId]
  if (!law) return fail(s, tx.unknownLaw)
  const status = lawStatus(s, lawId, ctx.year)
  if (status !== 'ok') return fail(s, tx.lawBlocked[status])
  spend = Math.max(0, Math.floor(spend))
  if (s.influence < law.cost + spend) return fail(s, tx.noInfluence(law.cost + spend))
  const f = voteForecast(s, lawId, ctx.era, spend)
  const vote = f.yes + (ctx.roll() * 2 - 1) * senateRules.noise
  const passed = vote >= f.needed
  const paid = addInfluence({ ...s, proposed: { ...s.proposed, [lawId]: ctx.year } }, -(law.cost + spend))
  if (!passed) {
    const slice = withSympathy(paid, factionsOf(ctx.era), senateRules.failSympathy)
    return { ok: true, passed: false, slice, law, message: tx.lawFailed(law.name, Math.round(vote * 100), Math.round(f.needed * 100)) }
  }
  let slice: SenateState = { ...paid, laws: [...paid.laws, { id: lawId, year: ctx.year }] }
  for (const [id, d] of Object.entries(law.sympathy) as [SenateFactionId, number][]) slice = withSympathy(slice, [id], d)
  return { ok: true, passed: true, slice, law, message: tx.lawPassed(law.name, Math.round(vote * 100)) }
}

/** Modificadores permanentes de las leyes y temporales de intrigas y crisis. */
export const senateMods = (s: SenateState): Mods =>
  sumMods(...s.laws.map(l => lawById[l.id].mods ?? {}), ...s.effects.map(e => e.mods ?? {}))
export const senateKeys = (s: SenateState): Named[] => s.laws.flatMap(l => lawById[l.id].keys ?? [])
export const senateFlags = (s: SenateState): string[] => [...new Set(s.effects.map(e => e.flag))]

// ---- Misiones ----
export function goalDone(goal: MissionGoal, f: Facts): boolean {
  switch (goal.kind) {
    case 'conquer': return f.owned.includes(goal.region)
    case 'build': return (f.buildingLevels[goal.building] ?? 0) >= goal.level
    case 'send': return (f.troopsSent[goal.region] ?? 0) >= goal.troops
    case 'treaty': return f.treaties.some(t => t.faction === goal.faction && (goal.treaty === 'peace' || t.kind === 'alliance'))
  }
}
export const missionProgress = (goal: MissionGoal, f: Facts) => {
  switch (goal.kind) {
    case 'conquer': return f.owned.includes(goal.region) ? 1 : 0
    case 'build': return Math.min(1, (f.buildingLevels[goal.building] ?? 0) / goal.level)
    case 'send': return Math.min(1, (f.troopsSent[goal.region] ?? 0) / goal.troops)
    case 'treaty': return goalDone(goal, f) ? 1 : 0
  }
}

// ---- Rivales ----
export function respondRival(s: SenateState, rivalId: string, response: RivalResponse, ctx: Ctx): SenateResult {
  const rule = responses[response]
  const r = s.rivals.find(x => x.id === rivalId)
  const def = rivalDefs.find(x => x.id === rivalId)
  if (!r || !def || r.status === 'gone') return fail(s, tx.noRival)
  if (!rule.eras.includes(ctx.era)) return fail(s, tx.responseNotNow)
  if (s.influence < rule.cost) return fail(s, tx.noInfluence(rule.cost))
  const chance = clamp(rule.success - r.power * rule.powerFactor + Math.max(0, meanSympathy(s)) / 400, 0.05, 0.95)
  const ok = ctx.roll() < chance
  const base = addInfluence({ ...s, threats: s.threats.filter(t => t.rival !== rivalId) }, -rule.cost)
  const senate = factionsOf(ctx.era).includes('senado') ? ['senado' as const] : factionsOf(ctx.era).slice(0, 1)
  if (!ok) {
    const slice = withSympathy({ ...base, rivals: base.rivals.map(x => x.id === rivalId ? { ...x, power: x.power + 5 } : x) }, senate, rule.senateOnFail)
    return { ok: true, passed: false, slice, message: tx.responseFailed(def.name, response) }
  }
  let slice = withSympathy(base, senate, rule.senateOnSuccess)
  const set = (patch: Partial<RivalState>) => ({ ...slice, rivals: slice.rivals.map(x => x.id === rivalId ? { ...x, ...patch } : x) })
  if (rule.effect === 'allied') slice = set({ status: 'allied', until: shiftYear(ctx.year,rivalRules.alliedYears) })
  else if (rule.effect === 'away') slice = set({ status: 'away', until: shiftYear(ctx.year,rivalRules.awayYears) })
  else if (rule.effect === 'removed') slice = set({ status: 'gone' })
  else slice = set({ power: Math.max(5, r.power - rivalRules.weakenBy) })
  let message = tx.responseDone(def.name, response)
  if (rule.conspiracy && ctx.roll() < rule.conspiracy) {
    slice = { ...slice, effects: [...slice.effects, { flag: 'conspiracy', years: rivalRules.conspiracyYears, mods: rivalRules.conspiracyMods }] }
    message += ' ' + tx.conspiracy
  }
  return { ok: true, passed: true, slice, happiness: rule.happiness, message }
}

// ---- Efectos de habilidades de héroes que pertenecen al Senado ----
export function applyHeroEffect(s: SenateState, effect: Named): SenateResult {
  const ids = factionsOf(s.era)
  const arg = effect.arg ?? 0
  switch (effect.key) {
    case 'sympathyAll': return { ok: true, slice: withSympathy(s, ids, arg), message: tx.heroSympathy(arg) }
    case 'warSympathy': return { ok: true, message: tx.heroWar,
      slice: { ...withSympathy(s, ids, Math.round(arg / 2)), effects: [...s.effects, { flag: 'warSympathy', years: 5 }] } }
    case 'agrarianLaw': {
      const poor = ids.filter(i => ['populares', 'plebeyos', 'plebe'].includes(i)), rich = ids.filter(i => ['optimates', 'patricios', 'senado'].includes(i))
      return { ok: true, slice: withSympathy(withSympathy(s, poor, arg), rich, -arg), message: tx.heroAgrarian }
    }
    case 'eliminateRival': {
      const target = [...s.rivals].filter(r => r.status === 'active').sort((a, b) => b.power - a.power)[0]
      if (!target) return fail(s, tx.noRival)
      return { ok: true, message: tx.heroEliminate(rivalDefs.find(d => d.id === target.id)!.name),
        slice: { ...s, rivals: s.rivals.map(r => r === target ? { ...r, status: 'gone' } : r), threats: s.threats.filter(t => t.rival !== target.id) } }
    }
    case 'cancelConspiracy': {
      const bad = s.threats.filter(t => t.action === 'raiseArmy' || t.action === 'usurp')
      return { ok: true, message: bad.length ? tx.heroConspiracy : tx.heroNoConspiracy,
        slice: { ...s, threats: s.threats.filter(t => !bad.includes(t)), effects: s.effects.filter(e => e.flag !== 'civilWar' && e.flag !== 'conspiracy') } }
    }
    default: return { ok: true, slice: s, message: '' }
  }
}

// ---- Sucesión y pretorianos (§10.6) ----
export function designateHeir(s: SenateState, kind: HeirKind, era: Era): SenateResult {
  const rule = succession.heirs[kind]
  if (era < succession.fromEra) return fail(s, tx.noHeirYet)
  if (s.ruler.heir) return fail(s, tx.hasHeir)
  if (s.influence < rule.cost) return fail(s, tx.noInfluence(rule.cost))
  let slice: SenateState = { ...addInfluence(s, -rule.cost), ruler: { ...s.ruler, heir: kind } }
  for (const [id, d] of Object.entries(rule.sympathy)) slice = withSympathy(slice, [id as SenateFactionId], d)
  return { ok: true, slice, message: tx.heirNamed(rule.name) }
}
/** Donativo a pretorianos y ejército: el motor descuenta los denarios (`cost.coins`). */
export function donative(s: SenateState, coins: number): SenateResult {
  const n = Math.floor(coins)
  if (n <= 0) return fail(s, tx.noCoins)
  if (!('pretorianos' in s.sympathy) && !('ejercito' in s.sympathy)) return fail(s, tx.noGuard)
  const slice = withSympathy(withSympathy(s, ['pretorianos'], Math.floor(n / 25)), ['ejercito'], Math.floor(n / 50))
  return { ok: true, slice, cost: { coins: n }, message: tx.donative(n) }
}

function handover(s: SenateState, why: 'death' | 'coup', chronicle: Chronicle[], signals: Signal[]): SenateState {
  const support = ((s.sympathy.ejercito ?? 0) + (s.sympathy.pretorianos ?? 0)) / 2
  const crisis = why === 'coup' || !s.ruler.heir || support < 0
  chronicle.push({ text: tx.handover(why, s.ruler.heir ? succession.heirs[s.ruler.heir].name : undefined, crisis), tone: crisis ? 'bad' : 'neutral' })
  signals.push('choice')
  let slice: SenateState = { ...s, ruler: { age: s.ruler.heir ? succession.heirAge : succession.startAge, crisis: crisis ? succession.crisisYears : 0 } }
  if (crisis) slice = { ...slice, effects: [...slice.effects, { flag: s.ruler.heir ? 'usurpation' : 'interregnum', years: succession.crisisYears, mods: succession.crisisMods }] }
  if (!s.ruler.heir) slice = { ...slice, influence: Math.floor(slice.influence * (1 - succession.interregnumInfluenceLoss)) }
  return slice
}

function rivalActions(s: SenateState, ctx: YearContext, chronicle: Chronicle[], signals: Signal[]): SenateState {
  let slice = s
  const year = ctx.year
  // activar / retirar rivales históricos
  for (const d of rivalDefs) {
    const have = slice.rivals.find(r => r.id === d.id)
    if (!have && year >= d.from && year <= d.to) slice = { ...slice, rivals: [...slice.rivals, { id: d.id, power: d.power, status: 'active', lastAction: year }] }
    else if (have && have.status !== 'gone' && year > d.to) slice = { ...slice, rivals: slice.rivals.map(r => r === have ? { ...r, status: 'gone' } : r) }
  }
  slice = { ...slice, rivals: slice.rivals.map(r => (r.status === 'allied' || r.status === 'away') && r.until !== undefined && year >= r.until ? { ...r, status: 'active', until: undefined } : r) }
  slice={...slice,threats:slice.threats.filter(t=>!slice.rivals.some(r=>r.id===t.rival&&r.status==='gone'))}
  // amenazas sin respuesta surten efecto
  for (const t of slice.threats.filter(x => year >= x.deadline)) {
    const rival = rivalDefs.find(d => d.id === t.rival)!
    const name = rival.name
    const ids = factionsOf(ctx.era)
    slice = { ...slice, threats: slice.threats.filter(x => x !== t) }
    if (t.action === 'veto') {
      // Un veto no sobrevive al mandato de quien lo impone ni acorta otro veto.
      const expires = Math.min(shiftYear(year, rivalRules.vetoYears), shiftYear(rival.to, 1))
      slice = { ...slice, vetoUntil: Math.max(slice.vetoUntil, expires) }
    }
    else if (t.action === 'trial') slice = withSympathy(addInfluence(slice, -rivalRules.trialInfluence), ids.slice(0, 1), -rivalRules.trialLoss)
    else if (t.action === 'sabotage') slice = { ...slice, effects: [...slice.effects, { flag: 'sabotageRoutes', years: rivalRules.sabotageYears, mods: rivalRules.sabotageMods }] }
    else if (t.action === 'buyVotes') slice = withSympathy(slice, ids, -rivalRules.buyVotesLoss)
    else if (t.action === 'raiseArmy') slice = { ...slice, effects: [...slice.effects, { flag: 'civilWar', years: 3 }] }
    else slice = { ...slice, effects: [...slice.effects, { flag: 'usurpation', years: succession.crisisYears, mods: succession.crisisMods }] }
    chronicle.push({ text: tx.threatLanded(name, t.action), tone: 'bad' })
    signals.push('senate')
  }
  // nuevas acciones
  for (const r of slice.rivals.filter(x => x.status === 'active')) {
    const d = rivalDefs.find(x => x.id === r.id)!
    if (yearsBetween(r.lastAction,year) < rivalRules.minGapYears || slice.threats.some(t => t.rival === r.id)) continue
    const feel = 1 + clamp(-meanSympathy(slice), 0, 100) / 200
    if (ctx.roll() >= (rivalRules.baseChance + r.power * rivalRules.powerChance) * feel) continue
    const allowed = d.actions.filter(a => a !== 'usurp' || ctx.era >= succession.fromEra)
    if (!allowed.length) continue
    const action = pick(allowed, ctx.roll)
    if (shiftYear(year, rivalRules.answerYears) > d.to) continue
    slice = { ...slice, nextThreat: slice.nextThreat + 1,
      rivals: slice.rivals.map(x => x === r ? { ...x, lastAction: year } : x),
      threats: [...slice.threats, { id: slice.nextThreat, rival: r.id, action, year, deadline: shiftYear(year,rivalRules.answerYears) }] }
    chronicle.push({ text: tx.threat(d.name, action), tone: 'bad' })
    signals.push('senate')
    if (action === 'raiseArmy' || action === 'usurp') signals.push('choice')
  }
  return slice
}

function missionStep(s: SenateState, ctx: YearContext, f: Facts, chronicle: Chronicle[], signals: Signal[]) {
  let slice = s, glory = 0, coins = 0, influence = 0
  const m = s.mission
  if (m && goalDone(m.goal, f)) {
    const def = missions.find(x => x.id === m.id)!
    slice = { ...addInfluence(slice, def.reward.influence), mission: undefined, done: [...slice.done, m.id],
      nextMission: shiftYear(ctx.year,between(senateRules.missionEvery, ctx.roll)) }
    glory = def.reward.glory; coins = def.reward.coins; influence = def.reward.influence
    chronicle.push({ text: tx.missionDone(m.goal, def.reward), tone: 'good' })
    signals.push('senate')
  } else if (m && f.canContinue?.(m.goal, m.deadline) === false) {
    slice = { ...slice, mission: undefined, nextMission: shiftYear(ctx.year,between(senateRules.missionEvery, ctx.roll)) }
    chronicle.push({ text: tx.missionWithdrawn(m.goal), tone: 'neutral' })
    signals.push('senate')
  } else if (m && ctx.year >= m.deadline) {
    const def = missions.find(x => x.id === m.id)!
    slice = withSympathy(addInfluence({ ...slice, mission: undefined, failed: [...slice.failed, m.id],
      nextMission: shiftYear(ctx.year,between(senateRules.missionEvery, ctx.roll)) }, -def.penalty.influence), factionsOf(ctx.era), -def.penalty.sympathy)
    influence = -def.penalty.influence
    chronicle.push({ text: tx.missionFailed(m.goal, def.penalty), tone: 'bad' })
    signals.push('senate')
  } else if (m && ctx.year === shiftYear(m.deadline, -1)) {
    // Aviso un año antes del plazo: la misión sin cumplir cuesta influencia y simpatía.
    const def = missions.find(x => x.id === m.id)!
    chronicle.push({ text: tx.missionWarn(m.goal, def.penalty), tone: 'bad' })
    signals.push('senate')
  } else if (!m && ctx.year >= s.nextMission) {
    const pool = missions.filter(x => x.era === ctx.era && !goalDone(x.goal, f) && (f.canDo?.(x.goal) ?? true))
    const fresh = pool.filter(x => !s.done.includes(x.id) && !s.failed.includes(x.id))
    const def = pick(fresh.length ? fresh : pool, ctx.roll)
    if (def) {
      slice = { ...slice, mission: { id: def.id, since: ctx.year, deadline: shiftYear(ctx.year,def.years), goal: def.goal } }
      chronicle.push({ text: tx.missionNew(def.goal, def.years, def.penalty), tone: 'neutral' })
      signals.push('senate')
    } else slice = { ...slice, nextMission: shiftYear(ctx.year,senateRules.missionEvery[1]) }
  }
  return { slice, glory, coins, influence }
}

export function resolveSenateYear(ctx: YearContext, s: SenateState, facts: Facts): SenateOutcome {
  const chronicle: Chronicle[] = [], signals: Signal[] = []
  let slice = s
  // cambio de época: facciones nuevas (conservan simpatía las que siguen)
  if (s.era !== ctx.era) {
    const sympathy = Object.fromEntries(eraFactions[ctx.era].map(f => [f.id, s.sympathy[f.id] ?? f.start]))
    slice = { ...s, era: ctx.era, sympathy,
      ruler: ctx.era >= succession.fromEra && s.era < succession.fromEra ? { age: succession.startAge, crisis: 0 } : s.ruler }
    chronicle.push({ text: tx.newEra(factionsOf(ctx.era)), tone: 'neutral' })
  }
  // renta anual de influencia y deriva de simpatías
  const mean = meanSympathy(slice)
  const income = senateRules.incomeByEra[ctx.era] + Math.max(0, ctx.mods.influence ?? 0) + (mean > 30 ? 1 : 0)
  slice = addInfluence(slice, income)
  const imperial = ctx.era >= succession.fromEra
  slice = { ...slice, sympathy: Object.fromEntries(Object.entries(slice.sympathy).map(([id, v]) => {
    const d = imperial && id === 'pretorianos' && v > -20 ? -1 : v > 0 ? -senateRules.driftToZero : v < 0 ? senateRules.driftToZero : 0
    return [id, clamp(v + d, -senateRules.maxSympathy, senateRules.maxSympathy)]
  })) }
  slice = { ...slice, effects: slice.effects.map(e => ({ ...e, years: e.years - 1 })).filter(e => e.years > 0) }
  const mission = missionStep(slice, ctx, facts, chronicle, signals)
  slice = rivalActions(mission.slice, ctx, chronicle, signals)
  if (imperial) {
    slice = { ...slice, ruler: { ...slice.ruler, age: slice.ruler.age + 1, crisis: Math.max(0, slice.ruler.crisis - 1) } }
    const guard = Math.min(slice.sympathy.ejercito ?? 0, slice.sympathy.pretorianos ?? 0)
    const coup = guard < succession.coupBelow && ctx.roll() < succession.coupChance * (1 - clamp(facts.stability ?? 0, 0, 1))
    const dies = slice.ruler.age >= succession.mortalFrom && ctx.roll() < succession.deathChancePerYear * (slice.ruler.age - succession.mortalFrom + 1)
    if (coup || dies) slice = handover(slice, coup ? 'coup' : 'death', chronicle, signals)
    else if (!slice.ruler.heir && slice.ruler.age === succession.designateFrom) {
      chronicle.push({ text: tx.designateHeir, tone: 'neutral' })
      signals.push('senate')
    }
  }
  return {
    slice, chronicle, signals: [...new Set(signals)], glory: mission.glory, influence: mission.influence + income,
    stock: mission.coins ? { coins: mission.coins } : undefined,
  }
}

export function validateSenate(s: SenateState): string[] {
  const errors: string[] = []
  const ids = factionsOf(s.era)
  if (!Number.isFinite(s.influence) || s.influence < 0) errors.push('influencia inválida')
  for (const [id, v] of Object.entries(s.sympathy)) {
    if (!ids.includes(id as SenateFactionId)) errors.push(`facción fuera de época: ${id}`)
    if (typeof v !== 'number' || v < -100 || v > 100) errors.push(`simpatía fuera de rango: ${id}`)
  }
  for (const id of ids) if (!(id in s.sympathy)) errors.push(`falta la facción ${id}`)
  const lawIds = s.laws.map(l => l.id)
  if (new Set(lawIds).size !== lawIds.length) errors.push('ley repetida')
  for (const id of lawIds) if (!lawById[id]) errors.push(`ley desconocida: ${id}`)
  if (s.mission && !missions.some(m => m.id === s.mission!.id)) errors.push('misión desconocida')
  if (s.mission && s.mission.deadline < s.mission.since) errors.push('plazo de misión inválido')
  for (const r of s.rivals) if (!rivalDefs.some(d => d.id === r.id)) errors.push(`rival desconocido: ${r.id}`)
  for (const t of s.threats) if (!s.rivals.some(r => r.id === t.rival)) errors.push(`amenaza sin rival: ${t.id}`)
  if (s.ruler.age < 0 || s.ruler.crisis < 0) errors.push('gobernante inválido')
  if (s.effects.some(e => e.years <= 0)) errors.push('efecto caducado sin retirar')
  return errors
}
