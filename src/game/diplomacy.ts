// Diplomacia (DIPLOMACIA.md): caracter de cada pueblo (lealtad y temperamento), estima con motivos, Fides de Roma,
// siete tratados y una IA anual con aviso previo antes de las traiciones. Todo vive en el slice `diplomacy`;
// las partidas antiguas se leen con `normalizeDiplomacy` (sin subir la version del guardado).
import { isActive,factions, type Trait } from '../data/factions'
import { heroRules, yearsBetween, shiftYear } from '../data/heroes'
import { actors, dipRules } from '../data/politics'
import { dipText as tx } from '../data/text-politics'
import { sumMods, factionIds, type Chronicle, type Era, type FactionId, type RegionId, type Mods, type YearContext, type YearOutcome } from './contracts'
import type { Signal } from './types'
import { distance } from './world'

export type TreatyKind = 'peace' | 'nap' | 'alliance' | 'tributeIn' | 'tributeOut' | 'client' | 'marriage'
export const treatyKinds: readonly TreatyKind[] = ['peace', 'nap', 'alliance', 'tributeIn', 'tributeOut', 'client', 'marriage']
/** Pactos que se rompen con coste de Fides (los tributos y el vasallaje tienen reglas propias). */
export const pactKinds: readonly TreatyKind[] = ['peace', 'nap', 'alliance', 'marriage']
/** Nombres de tratados de partidas antiguas y su equivalente actual. */
const legacyKinds: Record<string, TreatyKind> = { allianceMilitary: 'alliance', allianceCommercial: 'alliance', hostages: 'peace', foederati: 'client' }
export type PeaceCondition = 'none' | 'weTribute' | 'theyTribute' | 'hostages'
export type Treaty = { kind: TreatyKind; since: number; until?: number; amount?: number; /** Cliente: lealtad 0–100. */ loyalty?: number; /** Paz con rehenes. */ hostages?: boolean }
export type DipEventKind = keyof typeof dipRules.events
export type DipEvent = { kind: DipEventKind; year: number }
export type Relation = { attitude: number; war: boolean; treaties: Treaty[]; lastEmbassy: number|null; events: DipEvent[]; tradeUntil?: number; accessUntil?: number }
export type Demand = { id: number; from: FactionId; amount: number; year: number; deadline: number }
export type HelpRequest = { id: number; from: FactionId; against?: FactionId; year: number; deadline: number }
export type DipNote = { text: string; tone: 'good' | 'bad' | 'neutral'; faction?: FactionId }
export type LiveTraits = { loyalty: Trait; temper: Trait }
/** Relación entre dos pueblos de la IA: alianza (forma bloques) o enemistad. Clave `a|b` en el orden de `factionIds`. */
export type Tie = { kind: 'ally' | 'enemy'; since: number }
/** Oferta de paz de la IA cuando pierde: puede traer tributo (a tu favor) y rehenes. */
export type PeaceOffer = { id: number; from: FactionId; year: number; deadline: number; tribute: number; hostages: boolean }
/** Tributo que un pueblo te debe y no ha pagado: decides reclamar, ir a la guerra o perdonar. */
export type Arrear = { id: number; from: FactionId; amount: number; year: number; deadline: number }
export type Embassy = { faction: FactionId; arrives: number; envoy?: string; skill: number }
export type DiplomacyState = {
  embassies?: Embassy[]
  relations: Partial<Record<FactionId, Relation>>; demands: Demand[]; nextDemand: number
  /** Reputacion de Roma, 0–100. */
  fides: number
  /** Valor vivo de lealtad/temperamento (±1 respecto de la base). Vacio = base. */
  traits: Partial<Record<FactionId, LiveTraits>>
  /** Año del aviso previo de traicion («Rumores…») por pueblo. */
  warnings: Partial<Record<FactionId, number>>
  requests: HelpRequest[]
  /** Alianzas y enemistades entre pueblos de la IA (los bloques salen de aquí). */
  ties: Record<string, Tie>
  offers: PeaceOffer[]
  /** Año de la última oferta de paz de cada pueblo (para no repetirlas seguidas). */
  offered: Partial<Record<FactionId, number>>
  /** Años de las últimas victorias romanas contra cada pueblo. */
  wins: Partial<Record<FactionId, number[]>>
  arrears: Arrear[]
  /** Pagos seguidos que Roma no ha podido hacer, por pueblo. */
  missed: Partial<Record<FactionId, number>>
  /** Noticias que ocurren entre turnos (batallas) y salen en el siguiente año. */
  notes: DipNote[]
}
/** Fuerza relativa que pasa el motor: poder romano y poder de cada pueblo (si falta, el valor de referencia). */
export type World = {
  ourPower: number; power?: Partial<Record<FactionId, number>>
  /** Pueblos con un ejercito romano en su region. */
  border?: Partial<Record<FactionId, boolean>>
  /** Hay un ejercito romano lejos de Roma. */
  abroad?: boolean
  active?: FactionId[]; invaders?: FactionId[]; closed?: boolean; embargo?: boolean
  mapRegions?: Partial<Record<FactionId, number>>
  territories?: { faction: FactionId; give: readonly TerritoryOption[]; receive: readonly TerritoryOption[] }
}
export type DipAction = 'embassy' | 'nap' | 'alliance' | 'peace' | 'demandTribute' | 'payTribute' | 'client' | 'marriage' | 'declareWar' | 'annex' | 'exchange'
export type DipCtx = { year: number; era: Era; coins: number; world: World; roll: () => number; mods?: Mods }
export type DipResult = { ok: boolean; accepted: boolean; slice: DiplomacyState; message: string; cost?: { coins: number }; /** Denarios que cobra Roma. */ gain?: { coins: number }; chance?: number; annexed?: FactionId; maps?: FactionId; territory?: TerritoryExchange }

const clamp = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n))
const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
export const actorsOf = (era: Era) => factionIds.filter(f => actors[f]?.eras.includes(era))
export const theirPower = (w: World, f: FactionId) => w.power?.[f] ?? actors[f]?.strength ?? 50
/** Poder romano / poder del pueblo, acotado. */
export const powerRatio = (w: World, f: FactionId) => clamp(w.ourPower / Math.max(1, theirPower(w, f)), dipRules.ratioRange[0], dipRules.ratioRange[1])

/* ───────────── Estado y migracion ───────────── */

export const newRelation = (f: FactionId): Relation => ({ attitude: actors[f]?.attitude ?? 0, war: false, treaties: [], lastEmbassy: null, events: [] })
const emptyState = (): DiplomacyState => ({ relations: {}, demands: [], nextDemand: 1, fides: dipRules.fides.start, traits: {}, warnings: {}, requests: [], ties: {}, offers: [], offered: {}, wins: {}, arrears: [], missed: {}, notes: [] })

/**
 * Lectura indulgente de cualquier slice (partidas antiguas incluidas): tratados con los nombres actuales,
 * `events` vacios, Fides 60, sin rasgos vivos. Es idempotente.
 */
export function normalizeDiplomacy(raw: Partial<DiplomacyState> | undefined): DiplomacyState {
  const base = emptyState()
  if (!isObj(raw)) return base
  const relations: DiplomacyState['relations'] = {}
  for (const [f, r0] of Object.entries(isObj(raw.relations) ? raw.relations : {}) as [FactionId, Partial<Relation> | undefined][]) {
    if (!isObj(r0)) continue
    const treaties: Treaty[] = []
    for (const t of Array.isArray(r0.treaties) ? r0.treaties : []) {
      if (!isObj(t)) continue
      const old = String(t.kind)
      const kind = (legacyKinds[old] ?? old) as TreatyKind
      if (!treatyKinds.includes(kind)) continue
      if (old === 'hostages') {
        const peace = treaties.find(x => x.kind === 'peace')
        if (peace) peace.hostages = true
        else treaties.push({ ...t, kind: 'peace', hostages: true })
        continue
      }
      const dup = treaties.find(x => x.kind === kind)
      if (dup) { if (kind === 'peace' && t.hostages) dup.hostages = true; continue }
      const next: Treaty = { ...t, kind }
      if (old === 'foederati') { next.loyalty = dipRules.client.start; next.amount = 0 }
      if (kind === 'client' && typeof next.loyalty !== 'number') next.loyalty = dipRules.client.start
      treaties.push(next)
    }
    relations[f] = {
      attitude: typeof r0.attitude === 'number' ? clamp(r0.attitude, -100, 100) : actors[f]?.attitude ?? 0, war: !!r0.war, treaties,
      ...(!r0.war && Number.isInteger(r0.tradeUntil) && r0.tradeUntil !== 0 ? { tradeUntil: r0.tradeUntil } : {}),
      ...(!r0.war && Number.isInteger(r0.accessUntil) && r0.accessUntil !== 0 ? { accessUntil: r0.accessUntil } : {}),
      lastEmbassy: typeof r0.lastEmbassy === 'number' && Number.isFinite(r0.lastEmbassy) ? r0.lastEmbassy : null,
      events: (Array.isArray(r0.events) ? r0.events : []).filter(e => isObj(e) && e.kind in dipRules.events && typeof e.year === 'number'),
    }
  }
  return {
    relations, demands: Array.isArray(raw.demands) ? raw.demands : [], nextDemand: typeof raw.nextDemand === 'number' ? raw.nextDemand : 1,
    fides: typeof raw.fides === 'number' ? clamp(raw.fides, 0, 100) : base.fides,
    traits: isObj(raw.traits) ? raw.traits : {}, warnings: isObj(raw.warnings) ? raw.warnings : {},
    requests: Array.isArray(raw.requests) ? raw.requests : [], notes: Array.isArray(raw.notes) ? raw.notes : [],
    ties: isObj(raw.ties) ? raw.ties as DiplomacyState['ties'] : {}, offers: Array.isArray(raw.offers) ? raw.offers : [],
    offered: isObj(raw.offered) ? raw.offered : {}, wins: isObj(raw.wins) ? raw.wins : {},
    embassies: Array.isArray(raw.embassies) ? raw.embassies : [],
    arrears: Array.isArray(raw.arrears) ? raw.arrears : [], missed: isObj(raw.missed) ? raw.missed : {},
  }
}

export function ensureActors(state: DiplomacyState, era: Era): DiplomacyState {
  const s = normalizeDiplomacy(state)
  const add = actorsOf(era).filter(f => !s.relations[f])
  return add.length ? { ...s, relations: { ...s.relations, ...Object.fromEntries(add.map(f => [f, newRelation(f)])) } } : s
}
export function startDiplomacy(era: Era): DiplomacyState { return ensureActors(emptyState(), era) }
export const relationOf = (s: DiplomacyState, f: FactionId): Relation => s.relations[f] ?? newRelation(f)
export const hasTreaty = (s: DiplomacyState, f: FactionId, kind: TreatyKind) => relationOf(s, f).treaties.some(t => t.kind === kind)
export const treatyOf = (s: DiplomacyState, f: FactionId, kind: TreatyKind) => relationOf(s, f).treaties.find(t => t.kind === kind)
export const atWar = (s: DiplomacyState, f: FactionId) => relationOf(s, f).war
export const isAllied = (s: DiplomacyState, f: FactionId) => hasTreaty(s, f, 'alliance')
export const hasPact = (s: DiplomacyState, f: FactionId) => relationOf(s, f).treaties.some(t => pactKinds.includes(t.kind) || t.kind === 'client')

export const commercialRightsYears = 20
export const militaryAccessYears = 10
export function hasTradeRights(s: DiplomacyState, f: FactionId, year: number) {
  const relation = relationOf(s, f)
  return !relation.war && (relation.tradeUntil ?? -Infinity) > year
}

export function hasMilitaryAccess(s: DiplomacyState, f: FactionId, year: number) {
  const relation = relationOf(s, f)
  return !relation.war && (relation.accessUntil ?? -Infinity) > year
}

export const updateRelation = (s: DiplomacyState, f: FactionId, patch: Partial<Relation>): DiplomacyState => {
  const relation = { ...relationOf(s, f), ...patch }
  if (relation.war) {
    delete relation.tradeUntil
    delete relation.accessUntil
  }
  return { ...s, relations: { ...s.relations, [f]: relation } }
}
const set = updateRelation
const addTreaty = (s: DiplomacyState, f: FactionId, t: Treaty) => set(s, f, { treaties: [...relationOf(s, f).treaties.filter(x => x.kind !== t.kind), t] })
const dropTreaties = (s: DiplomacyState, f: FactionId, kinds: readonly TreatyKind[]) =>
  set(s, f, { treaties: relationOf(s, f).treaties.filter(t => !kinds.includes(t.kind)) })
const addEvent = (s: DiplomacyState, f: FactionId, kind: DipEventKind, year: number) =>
  set(s, f, { events: [...(relationOf(s, f).events ?? []), { kind, year }] })
const withFides = (s: DiplomacyState, delta: number): DiplomacyState => ({ ...s, fides: clamp(Math.round(s.fides + delta), 0, 100) })
const note = (s: DiplomacyState, n: DipNote): DiplomacyState => ({ ...s, notes: [...s.notes, n] })
const dropOffers = (s: DiplomacyState, f: FactionId): DiplomacyState => s.offers.some(o => o.from === f) ? { ...s, offers: s.offers.filter(o => o.from !== f) } : s
export const honorContract = (state: DiplomacyState, faction: FactionId, year: number) => addEvent(state, faction, 'contract', year)

const dropWarning = (s: DiplomacyState, f: FactionId): DiplomacyState => {
  if (s.warnings[f] === undefined) return s
  const rest = { ...s.warnings }
  delete rest[f]
  return { ...s, warnings: rest }
}

/* ───────────── Caracter ───────────── */

export const baseTraits = (f: FactionId): LiveTraits => ({ loyalty: factions[f].loyalty, temper: factions[f].temper })
/** Rasgos efectivos hacia ti: el valor vivo, y un punto menos de lealtad si la Fides de Roma es baja. */
export function traitsOf(s: DiplomacyState, f: FactionId): LiveTraits {
  const live = s.traits[f] ?? baseTraits(f)
  const malus = s.fides < dipRules.fides.low ? 1 : 0
  return { loyalty: clamp(live.loyalty - malus, 1, 5) as Trait, temper: live.temper }
}
/** Cambia un rasgo vivo en ±1 sin salirse de ±1 de la base. */
export function shiftTrait(s: DiplomacyState, f: FactionId, key: 'loyalty' | 'temper', d: 1 | -1): { slice: DiplomacyState; changed: boolean } {
  const base = baseTraits(f)
  const cur = s.traits[f] ?? base
  const next = clamp(cur[key] + d, Math.max(1, base[key] - 1), Math.min(5, base[key] + 1)) as Trait
  if (next === cur[key]) return { slice: s, changed: false }
  return { slice: { ...s, traits: { ...s.traits, [f]: { ...cur, [key]: next } } }, changed: true }
}
export type FidesLevel = 'high' | 'normal' | 'low'
export const fidesLevel = (n: number): FidesLevel => n >= dipRules.fides.high ? 'high' : n < dipRules.fides.low ? 'low' : 'normal'

/* ───────────── Estima ───────────── */

export type EsteemKey = 'character' | 'pact' | 'embassy' | 'power' | 'border' | 'recent' | 'fides' | 'commonEnemy'
export type EsteemReason = { key: EsteemKey; value: number }
export type Stage = 'hostile' | 'wary' | 'neutral' | 'friendly' | 'allied'
export function stageOf(n: number): Stage {
  const [a, b, c, d] = dipRules.esteem.stages
  return n <= a ? 'hostile' : n <= b ? 'wary' : n < c ? 'neutral' : n < d ? 'friendly' : 'allied'
}
const fade = (e: DipEvent, year: number) => Math.max(0, 1 - yearsBetween(e.year, year) / dipRules.events[e.kind].years)
/** Estima del pueblo hacia Roma: suma de motivos recalculada, con la lista para «¿Por qué?». */
export function esteemOf(s: DiplomacyState, f: FactionId, year: number, world: World): { total: number; reasons: EsteemReason[] } {
  const r = relationOf(s, f)
  const rules = dipRules.esteem
  const ratio = powerRatio(world, f)
  const pacts = Math.max(r.treaties.some(t => t.kind === 'nap') ? rules.nap : 0, r.treaties.some(t => t.kind === 'peace') ? rules.peace : 0)
    + (r.treaties.some(t => t.kind === 'alliance') ? rules.alliance : 0) + (r.treaties.some(t => t.kind === 'marriage') ? rules.marriage : 0)
    + (r.treaties.some(t => t.kind === 'peace' && t.hostages) ? rules.hostages : 0)
  const events = r.events ?? []
  const embassies = events.filter(e => e.kind === 'embassy').reduce((n, e) => n + dipRules.events.embassy.delta * fade(e, year), 0)
  const recent = events.filter(e => e.kind !== 'embassy').reduce((n, e) => n + dipRules.events[e.kind].delta * fade(e, year), 0)
  const all: EsteemReason[] = [
    { key: 'character', value: rules.temper[(s.traits[f]?.temper ?? factions[f].temper) - 1] },
    { key: 'pact', value: pacts },
    { key: 'embassy', value: Math.round(embassies) },
    { key: 'power', value: Math.round(clamp((ratio - 1) * rules.powerSlope, -rules.power, rules.power)) },
    { key: 'border', value: world.border?.[f] ? rules.border : 0 },
    { key: 'recent', value: Math.round(recent) },
    { key: 'fides', value: Math.round(clamp((s.fides - dipRules.fides.estimateSpan) / 5, -rules.fides, rules.fides)) },
    { key: 'commonEnemy', value: sharesEnemyWithRome(s, f) ? rules.commonEnemy : 0 },
  ]
  return { total: clamp(all.reduce((n, x) => n + x.value, 0), -100, 100), reasons: all.filter(x => x.value !== 0) }
}
/** Estima viva si se conoce el año; si no, la guardada de la ultima resolucion anual. */
const esteemNow = (s: DiplomacyState, f: FactionId, year: number | undefined, world: World | undefined) =>
  year !== undefined && world ? esteemOf(s, f, year, world).total : relationOf(s, f).attitude
/** Recalcula la estima guardada (la lee el motor del mundo). */
const refresh = (s: DiplomacyState, f: FactionId, year: number, world: World) => set(s, f, { attitude: esteemOf(s, f, year, world).total })

/* ───────────── Bloques entre pueblos ───────────── */

const order = (a: FactionId, b: FactionId): [FactionId, FactionId] => factionIds.indexOf(a) <= factionIds.indexOf(b) ? [a, b] : [b, a]
export const pairKey = (a: FactionId, b: FactionId) => order(a, b).join('|')
export const tieOf = (s: DiplomacyState, a: FactionId, b: FactionId): Tie | undefined => (s.ties ?? {})[pairKey(a, b)]
const tiesOf = (s: DiplomacyState, f: FactionId, kind: Tie['kind']): FactionId[] =>
  Object.entries(s.ties ?? {}).filter(([k, t]) => t.kind === kind && k.split('|').includes(f)).map(([k]) => k.split('|').find(x => x !== f) as FactionId)
export const setTie = (s: DiplomacyState, a: FactionId, b: FactionId, tie?: Tie): DiplomacyState => {
  const ties = { ...(s.ties ?? {}) }
  if (tie) ties[pairKey(a, b)] = tie; else delete ties[pairKey(a, b)]
  return { ...s, ties }
}
/** Aliados y enemigos de un pueblo entre los demás pueblos. */
export const kinOf = (s: DiplomacyState, f: FactionId) => ({ allies: tiesOf(s, f, 'ally'), rivals: tiesOf(s, f, 'enemy') })
export type Bloc = { head: FactionId; members: FactionId[] }
/** Bloques: grupos de pueblos unidos por alianzas (cabeza = el más belicoso; a igualdad, el primero de la lista). */
export function blocsOf(s: DiplomacyState): Bloc[] {
  const left = new Set<FactionId>(Object.entries(s.ties ?? {}).filter(([, t]) => t.kind === 'ally').flatMap(([k]) => k.split('|') as FactionId[]))
  const out: Bloc[] = []
  for (const f of factionIds.filter(x => left.has(x))) {
    if (!left.has(f)) continue
    const members: FactionId[] = [], todo = [f]
    while (todo.length) {
      const g = todo.pop()!
      if (!left.delete(g)) continue
      members.push(g)
      todo.push(...tiesOf(s, g, 'ally'))
    }
    members.sort((a, b) => factionIds.indexOf(a) - factionIds.indexOf(b))
    out.push({ head: members.reduce((h, m) => (traitsOf(s, m).temper > traitsOf(s, h).temper ? m : h), members[0]), members })
  }
  return out
}
const blocSize = (s: DiplomacyState, f: FactionId) => (blocsOf(s).find(b => b.members.includes(f))?.members.length ?? 1)
/** Enemigo común: un pueblo enemigo de otro con el que Roma está en guerra. */
export const sharesEnemyWithRome = (s: DiplomacyState, f: FactionId) => tiesOf(s, f, 'enemy').some(g => relationOf(s, g).war)

type Line = Chronicle & { rank: number; faction?: FactionId }
/** Orden de las noticias de diplomacia (§7): peligro > aviso > decisión > éxito > mundo > información. */
export const dipRank = { danger: 0, warn: 1, decision: 2, success: 3, world: 4, info: 5 } as const

/** Un año de vida entre pueblos: alianzas que se rompen, nuevos bloques, enemistades y pueblos que se suman a una guerra contra Roma. */
function resolveBlocs(s0: DiplomacyState, ctx: YearContext): { slice: DiplomacyState; lines: Line[]; signals: Signal[] } {
  const rules = dipRules.blocs
  const lines: Line[] = [], signals: Signal[] = []
  let s = s0
  const active = actorsOf(ctx.era).filter(f=>isActive(f,ctx.year))
  const name = (f: FactionId) => tx.actor[f]
  // fuera lo que ya no existe en la época
  for (const [k, t] of Object.entries(s.ties)) {
    const [a, b] = k.split('|') as FactionId[]
    if (!active.includes(a) || !active.includes(b) || (t.kind === 'enemy' && yearsBetween(t.since, ctx.year) >= rules.rivalYears)) s = setTie(s, a, b)
  }
  // alianzas que se rompen (los menos leales antes)
  for (const [k, t] of Object.entries(s.ties).filter(([, x]) => x.kind === 'ally')) {
    const [a, b] = k.split('|') as FactionId[]
    const loyalty = Math.min(traitsOf(s, a).loyalty, traitsOf(s, b).loyalty)
    if (t.since !== ctx.year && ctx.roll() < rules.breakBase[loyalty - 1]) {
      s = setTie(s, a, b)
      lines.push({ text: tx.blocBreak(name(a), name(b)), tone: 'neutral', rank: dipRank.world, faction: a })
    }
  }
  const busy = (f: FactionId) => tiesOf(s, f, 'enemy').length > 0
  const candidates = active.filter(f => !dipRules.paceOnly.includes(f))
  // un bloque nuevo al año como mucho: enemigo común y afinidad
  let formed = false
  for (let i = 0; i < candidates.length && !formed; i++) for (let j = i + 1; j < candidates.length && !formed; j++) {
    const a = candidates[i], b = candidates[j]
    if (tieOf(s, a, b) || busy(a) || busy(b)) continue
    const fa = factions[a], fb = factions[b]
    const romeEnemy = (x: FactionId) => relationOf(s, x).war
    const romeFriend = (x: FactionId) => isAllied(s, x) || hasTreaty(s, x, 'peace')
    if ((romeFriend(a) && romeEnemy(b)) || (romeFriend(b) && romeEnemy(a))) continue
    const shared = (romeEnemy(a) && romeEnemy(b)) || tiesOf(s, a, 'enemy').some(g => tiesOf(s, b, 'enemy').includes(g))
    const kin = fa.tendency === fb.tendency && Math.abs(traitsOf(s, a).temper - traitsOf(s, b).temper) <= 1
    const points = (shared ? rules.sharedEnemy : 0) + (kin ? rules.kinship : 0)
    if (!points) continue
    const blocs = blocsOf(s)
    const size = blocSize(s, a) + blocSize(s, b)
    const newBloc = !blocs.some(x => x.members.includes(a) || x.members.includes(b))
    if (size > rules.maxMembers || (newBloc && blocs.length >= rules.maxBlocs)) continue
    if (ctx.roll() < rules.formChance * points) {
      s = setTie(s, a, b, { kind: 'ally', since: ctx.year })
      lines.push({ text: tx.blocForm(name(a), name(b)), tone: 'neutral', rank: dipRank.world, faction: a })
      formed = true
    }
  }
  // una enemistad nueva al año como mucho: región compartida, o amigo de Roma frente a enemigo de Roma
  if (Object.values(s.ties).filter(t => t.kind === 'enemy').length < rules.maxRivalries) {
    let rival = false
    for (let i = 0; i < candidates.length && !rival; i++) for (let j = i + 1; j < candidates.length && !rival; j++) {
      const a = candidates[i], b = candidates[j]
      if (tieOf(s, a, b)) continue
      const home = factions[a].home.some(r => factions[b].home.includes(r))
      const sides = (isAllied(s, a) || hasTreaty(s, a, 'peace')) && relationOf(s, b).war || (isAllied(s, b) || hasTreaty(s, b, 'peace')) && relationOf(s, a).war
      if (!(home || sides)) continue
      if (ctx.roll() < rules.rivalChance) {
        s = setTie(s, a, b, { kind: 'enemy', since: ctx.year })
        lines.push({ text: tx.rivalForm(name(a), name(b)), tone: 'neutral', rank: dipRank.world, faction: a })
        rival = true
      }
    }
  }
  // un aliado en guerra con Roma arrastra a los que no tienen pacto con ella
  const warring = new Set(active.filter(f => relationOf(s, f).war))
  for (const f of active) {
    const r = relationOf(s, f)
    if (r.war || r.treaties.some(t => pactKinds.includes(t.kind) || t.kind === 'client') || dipRules.paceOnly.includes(f)) continue
    const leader = tiesOf(s, f, 'ally').find(g => warring.has(g))
    if (!leader) continue
    if (ctx.roll() < rules.joinWar[traitsOf(s, f).temper - 1]) {
      s = set(s, f, { war: true })
      lines.push({ text: tx.joinWar(name(f), name(leader)), tone: 'bad', rank: dipRank.danger, faction: f })
      signals.push('hostileArmy')
    }
  }
  return { slice: s, lines, signals }
}

/* ───────────── Costes y condiciones ───────────── */

export const embassyCost = (era: Era) => dipRules.embassyBase + dipRules.embassyPerEra * era
export const tributeAmount = (era: Era, ratio: number) => Math.round(dipRules.tribute.base * (1 + era * 0.5) * clamp(ratio, 0.5, 2))
export const helpCost = (era: Era) => Math.round(dipRules.help.costBase * (1 + era * 0.5))
export const actionCost = (a: DipAction, era: Era, condition: PeaceCondition = 'none'): number =>
  a === 'embassy' ? embassyCost(era) : a === 'alliance' ? dipRules.alliance.cost : a === 'marriage' ? dipRules.marriage.cost
    : a === 'peace' && condition === 'hostages' ? dipRules.hostages.cost : 0
const clientTribute = (era: Era, ratio: number) => Math.round(tributeAmount(era, ratio) * dipRules.client.tributeShare)
export const annexable = (s: DiplomacyState, f: FactionId) => (treatyOf(s, f, 'client')?.loyalty ?? 0) >= dipRules.client.annexAt

/** Por qué no se puede hacer la acción (vacío si se puede intentar). */
export function blocked(s: DiplomacyState, f: FactionId, a: DipAction, ctx: Pick<DipCtx, 'year' | 'era' | 'coins'> & { world?: World }, condition: PeaceCondition = 'none'): string {
  const r = relationOf(s, f)
  const cost = actionCost(a, ctx.era, condition)
  if (cost > ctx.coins) return tx.noCoins(cost)
  const esteem = esteemNow(s, f, ctx.year, ctx.world)
  const needs = (min: number) => esteem < min ? tx.needsEsteem(min) : ''
  const pirate = dipRules.paceOnly.includes(f) ? tx.peaceOnly : ''
  switch (a) {
    case 'exchange': return pirate || (r.war ? tx.atWar : '')
    case 'embassy': return r.war ? tx.atWar : s.embassies?.some(mission => mission.faction === f) ? 'Ya hay una embajada en camino.' : r.lastEmbassy !== null && yearsBetween(r.lastEmbassy, ctx.year) < dipRules.embassyCooldown ? tx.embassyRecent : ''
    case 'nap': return pirate || (r.war ? tx.atWar : hasTreaty(s, f, 'nap') ? tx.already : hasTreaty(s, f, 'alliance') ? tx.covered : needs(dipRules.nap.minEsteem))
    case 'alliance': return pirate || (r.war ? tx.atWar : hasTreaty(s, f, 'alliance') ? tx.already : needs(dipRules.alliance.minEsteem))
    case 'peace': return !r.war ? tx.notAtWar : r.events.some(e=>e.kind==='attack'&&e.year===ctx.year)&&condition==='none'?'Tras atacar, espera al próximo año u ofrece garantías.': condition === 'none' && esteem < dipRules.peace.minEsteem ? tx.peaceNeeds : ''
    case 'demandTribute': return r.war ? tx.atWar : hasTreaty(s, f, 'tributeIn') || hasTreaty(s, f, 'tributeOut') || hasTreaty(s, f, 'client') ? tx.already : isAllied(s, f) ? tx.allied : ''
    case 'payTribute': return r.war ? tx.atWar : hasTreaty(s, f, 'tributeOut') || hasTreaty(s, f, 'tributeIn') ? tx.already : ''
    case 'client': return pirate || (hasTreaty(s, f, 'client') ? tx.already : isAllied(s, f) ? tx.covered
      : ctx.world && powerRatio(ctx.world, f) < dipRules.client.minRatio ? tx.needsRatio : '')
    case 'marriage': return pirate || (ctx.era < dipRules.marriage.fromEra ? tx.marriageEra : r.war ? tx.atWar : hasTreaty(s, f, 'marriage') ? tx.already : needs(dipRules.marriage.minEsteem))
    case 'declareWar': return r.war ? tx.alreadyWar : ''
    case 'annex': return annexable(s, f) ? '' : tx.noAnnex
  }
}

/** Probabilidad de aceptacion (determinista; la tirada la hace `dipAction`). */
export function acceptChance(a: DipAction, esteem: number, ratio: number, traits: LiveTraits,
  opts: { fides?: number; condition?: PeaceCondition; trader?: boolean; war?: boolean } = {}): number {
  const pacifist = traits.temper <= dipRules.pacifist.max ? dipRules.pacifist.bonus : 0
  const fides = clamp(((opts.fides ?? dipRules.fides.start) - dipRules.fides.estimateSpan) / 250, -0.2, 0.2)
  switch (a) {
    case 'embassy': case 'declareWar': case 'annex': return 1
    case 'exchange': return clamp(0.55 + esteem / 220 + (opts.trader ? 0.12 : 0) + fides, 0.05, 0.95)
    case 'nap': return clamp(0.45 + esteem / 200 + (ratio - 1) * 0.1 + pacifist + fides, 0.05, 0.95)
    case 'alliance': return clamp(0.3 + (esteem - dipRules.alliance.minEsteem) / 150 + (ratio - 1) * 0.1 + pacifist + (opts.trader ? 0.1 : 0) + fides, 0.05, 0.95)
    case 'peace': return clamp(0.4 + esteem / 300 + (ratio - 1) * 0.3 + fides + { none: 0, weTribute: 0.2, theyTribute: -0.25, hostages: 0.1 }[opts.condition ?? 'none'], 0.05, 0.95)
    case 'demandTribute': return clamp(0.15 + (ratio - 1) * 0.45 + esteem / 400 + (traits.temper >= 4 ? -0.1 : 0), 0.02, 0.9)
    case 'payTribute': return 0.95
    case 'client': return clamp(0.25 + (ratio - dipRules.client.minRatio) * 0.6 + esteem / 300 + (opts.war ? 0.15 : 0) + fides, 0.05, 0.9)
    case 'marriage': return clamp(0.3 + (esteem - dipRules.marriage.minEsteem) / 150 + fides, 0.05, 0.9)
  }
}
export const chanceFor = (s: DiplomacyState, f: FactionId, a: DipAction, world: World, condition: PeaceCondition = 'none', year?: number) =>
  acceptChance(a, esteemNow(s, f, year, world), powerRatio(world, f), traitsOf(s, f),
    { fides: s.fides, condition, trader: factions[f].tendency === 'merchant', war: relationOf(s, f).war })

const yearAfter = shiftYear

export function sendEmbassy(state: DiplomacyState, faction: FactionId, ctx: DipCtx, envoy?: { id: string; level: number }): DipResult {
  const s = ensureActors(state, ctx.era)
  const fail = (message: string): DipResult => ({ ok: false, accepted: false, message, slice: s })
  if (!s.relations[faction]) return fail('El pueblo ya no recibe embajadas.')
  const reason = blocked(s, faction, 'embassy', ctx)
  if (reason) return fail(reason)
  if (envoy && s.embassies?.some(mission => mission.envoy === envoy.id)) return fail('Este embajador ya está de viaje.')
  const lengths = factions[faction].home.map(region => distance('roma', region, true))
  const travel = clamp(Math.ceil(Math.min(...lengths) / 2), 1, 5)
  const arrives = yearAfter(ctx.year, travel)
  const embassy: Embassy = { faction, arrives, envoy: envoy?.id, skill: envoy?.level ?? 1 }
  return { ok: true, accepted: true, cost: { coins: embassyCost(ctx.era) },
    message: `La embajada parte hacia ${tx.actor[faction]}. Viaje: ${travel} ${travel === 1 ? 'año' : 'años'}.`,
    slice: { ...s, embassies: [...(s.embassies ?? []), embassy] } }
}

export function embassyChance(s: DiplomacyState, mission: Embassy, ctx: DipCtx) {
  return clamp(0.78 + (mission.skill - 1) * 0.045 + esteemOf(s, mission.faction, ctx.year, ctx.world).total / 420, 0.40, 0.96)
}

export function resolveEmbassies(s: DiplomacyState, ctx: DipCtx) {
  const due = (s.embassies ?? []).filter(mission => mission.arrives <= ctx.year)
  if (!due.length) return { slice: s, news: [] as DipNote[] }
  let slice: DiplomacyState = { ...s, embassies: (s.embassies ?? []).filter(mission => mission.arrives > ctx.year) }
  const news: DipNote[] = []
  for (const mission of due) {
    const faction = mission.faction
    if (!actorsOf(ctx.era).includes(faction) || relationOf(slice, faction).war || ctx.roll() >= embassyChance(slice, mission, ctx)) {
      slice = set(slice, faction, { lastEmbassy: ctx.year })
      news.push({ text: `La embajada de ${tx.actor[faction]} regresa sin acuerdo.`, tone: 'bad', faction })
      continue
    }
    const result = dipAction(slice, faction, 'embassy', { ...ctx, coins: embassyCost(ctx.era) })
    slice = result.slice
    news.push({ text: result.ok ? result.message : `${tx.actor[faction]} deniega la audiencia.`, tone: result.ok ? 'good' : 'bad', faction })
  }
  return { slice, news }
}

export const negotiateActions = ['nap', 'alliance', 'peace', 'demandTribute', 'payTribute', 'client', 'exchange'] as const
export type Negotiable = typeof negotiateActions[number]
export const isNegotiable = (value: string): value is Negotiable => (negotiateActions as readonly string[]).includes(value)
export const peaceConditions = ['none', 'weTribute', 'theyTribute', 'hostages'] as const

export type TerritoryOption = { id: RegionId; value: number }
export type TerritoryExchange = { give?: RegionId; receive?: RegionId; giveMore?: RegionId; receiveMore?: RegionId }
export type ForeignClause = 'join' | 'break' | 'mediate' | 'withdraw'
export const clauseNames = { join: 'Declarar la guerra', break: 'Romper la alianza', mediate: 'Mediar para firmar la paz', withdraw: 'Retirar sus tropas de territorio romano' }
export function foreignOptions(s: DiplomacyState, f: FactionId, world: World) {
  const options: { action: ForeignClause; target: FactionId }[] = []
  if (world.invaders?.includes(f)) options.push({ action: 'withdraw', target: f })
  for (const other of world.active ?? []) {
    if (other === f) continue
    const tie = tieOf(s, f, other)
    if (tie?.kind === 'ally') options.push({ action: 'break', target: other })
    else if (tie?.kind === 'enemy') options.push({ action: 'mediate', target: other })
    else if (atWar(s, other)) options.push({ action: 'join', target: other })
  }
  return options
}
export type Negotiation = TerritoryExchange & { clause?: ForeignClause; target?: FactionId; pressure?: boolean; tributeStep?: number; round: number; trade?: boolean; access?: boolean; maps?: boolean; payment?: number }
export const paymentStep = (era: Era) => 12 * (1 + era)
export function negotiationTerms(s: DiplomacyState, faction: FactionId, action: Negotiable, condition: PeaceCondition, ctx: DipCtx, round: number, draft?: Negotiation) {
  const ratio = powerRatio(ctx.world, faction)
  const temper = traitsOf(s, faction).temper
  const tribute = action === 'demandTribute' || action === 'peace' && condition === 'theyTribute' ? 'in'
    : action === 'payTribute' || action === 'peace' && condition === 'weTribute' ? 'out' : undefined
  const base = tribute ? tributeAmount(ctx.era, tribute === 'in' ? ratio : 1 / ratio) : 0
  const delta = Math.round(base * (0.12 + temper * 0.025) * round)
  const adjustment = Math.round(base * clamp(draft?.tributeStep ?? 0, -2, 2) * 0.15)
  const amount = tribute ? Math.max(1, base + adjustment + (tribute === 'in' ? -delta : delta)) : undefined
  const gift = tribute ? 0 : round * Math.round(8 + ctx.era * 6 + temper * 2)
  const step = paymentStep(ctx.era)
  const payment = clamp(Number.isFinite(draft?.payment) ? Math.round(draft!.payment!) : 0, -step * 4, step * 4)
  const rights = !!draft?.trade && action !== 'client' && !hasTradeRights(s, faction, ctx.year) && (action === 'peace' || !atWar(s, faction))
  const access = !!draft?.access && !hasMilitaryAccess(s, faction, ctx.year) && (action === 'peace' || !atWar(s, faction))
  const maps = !!draft?.maps && (ctx.world.mapRegions?.[faction] ?? 0) > 0 && (action === 'peace' || !atWar(s, faction))
  const available = ctx.world.territories?.faction === faction ? ctx.world.territories : undefined
  const offered = draft?.give && available?.give.find(entry => entry.id === draft.give)
  const requested = draft?.receive && available?.receive.find(entry => entry.id === draft.receive)
  const extraGive = draft?.giveMore && available?.give.find(entry => entry.id === draft.giveMore)
  const extraReceive = draft?.receiveMore && available?.receive.find(entry => entry.id === draft.receiveMore)
  const territory: TerritoryExchange = { give: offered?.id, receive: requested?.id, giveMore: extraGive?.id, receiveMore: extraReceive?.id }
  const clause = draft?.clause && foreignOptions(s, faction, ctx.world).find(c => c.action === draft.clause && c.target === draft.target)
  const intervention = clause ? { join: -0.26, break: -0.22, mediate: -0.12, withdraw: -0.16 }[clause.action] : 0
  const leverage = draft?.pressure ? clamp((ratio - 1) * 0.22, -0.18, 0.19) : 0
  const chanceBase = action === 'payTribute' && !round ? 0.78 : chanceFor(s, faction, action, ctx.world, condition, ctx.year) + round * 0.13
  const territorialValue = (offered?.value ?? 0) + (extraGive?.value ?? 0) - (requested?.value ?? 0) - (extraReceive?.value ?? 0)
  const chance = clamp(chanceBase + territorialValue + intervention + leverage
    + (tribute ? (draft?.tributeStep ?? 0) * (tribute === 'in' ? -0.08 : 0.08) : 0) + payment / step * 0.055 - (rights && action !== 'exchange' ? 0.05 : 0)
    - (maps ? 0.04 : 0) - (access ? 0.14 : 0), 0.02, 0.98)
  let reason = ''
  if ((draft?.give && !offered) || (draft?.receive && !requested)) reason = 'Una de las regiones ya no puede cederse. Revisa la propuesta.'
  else if ((draft?.giveMore && (!offered || !extraGive || extraGive.id === offered.id)) ||
    (draft?.receiveMore && (!requested || !extraReceive || extraReceive.id === requested.id))) reason = 'Elige dos regiones distintas y disponibles.'
  else if (draft?.clause && !clause) reason = 'La situación diplomática ha cambiado.'
  else if (draft?.pressure && s.fides < 6) reason = 'Necesitas 6 de Fides para plantear un ultimátum.'
  else if (rights && ctx.world.embargo) reason = 'El embargo impide acordar derechos comerciales.'
  else if (ctx.world.closed) reason = 'Ya firmaste un acuerdo con este pueblo este año.'
  else if (action === 'exchange' && !clause && !rights && !maps && !access && !offered && !requested) reason = 'Añade una cláusula de comercio, paso, mapas o territorio.'
  return { clause, tribute, amount, gift, chance, rights, access, maps, territory, payment, reason, gain: Math.max(0, -payment),
    cost: actionCost(action, ctx.era, condition) + gift + Math.max(0, payment) }
}

const renewable = ['nap', 'alliance', 'peace'] as const
export function canRenew(s: DiplomacyState, faction: FactionId, kind: TreatyKind, year: number) {
  const treaty = treatyOf(s, faction, kind)
  return (renewable as readonly TreatyKind[]).includes(kind) && treaty?.until !== undefined &&
    yearsBetween(year, treaty.until) >= 0 && yearsBetween(year, treaty.until) <= 1
}
export function renewTreaty(s: DiplomacyState, faction: FactionId, kind: TreatyKind, ctx: DipCtx): DipResult {
  const treaty = treatyOf(s, faction, kind)
  const cost = Math.round(12 + ctx.era * 8)
  if (!treaty || !canRenew(s, faction, kind, ctx.year) || ctx.coins < cost)
    return { ok: false, accepted: false, slice: s, message: 'El tratado solo se renueva al vencer y requiere denarios.' }
  const years = kind === 'nap' ? dipRules.nap.years : kind === 'peace' ? dipRules.peace.years : dipRules.alliance.years
  const next = addEvent(addTreaty(s, faction, { ...treaty, until: yearAfter(treaty.until!, years) }), faction, 'signed', ctx.year)
  return { ok: true, accepted: true, cost: { coins: cost }, slice: refresh(next, faction, ctx.year, ctx.world),
    message: `${tx.actor[faction]} renueva el tratado.` }
}

export function warMandate(s: DiplomacyState, f: FactionId, ctx: Pick<DipCtx, 'era' | 'year' | 'world'>) {
  const reason = s.warnings[f] !== undefined || s.arrears.some(debt => debt.from === f)
  const senate = ctx.era >= 1 && ctx.era <= 3
  const influence = senate ? reason ? 4 : 9 : 0
  const votes = Math.min(92, Math.max(30, Math.round(43 + (reason ? 22 : 0) + powerRatio(ctx.world, f) * 13 + s.fides / 7)))
  return { reason, influence, votes, loss: reason ? 0 : 8 }
}

/* ───────────── Romper pactos y atacar ───────────── */

/** Coste en Fides de romper pactos (25 si alguno llevaba menos de 10 años; ×1,5 con pueblos leales). */
export function breakCost(s: DiplomacyState, f: FactionId, kinds: readonly TreatyKind[], year: number): number {
  const broken = relationOf(s, f).treaties.filter(t => kinds.includes(t.kind))
  if (!broken.length) return 0
  const early = broken.some(t => yearsBetween(t.since, year) < dipRules.fides.earlyYears)
  const loss = early ? dipRules.fides.breakEarly : dipRules.fides.breakPact
  return Math.round(traitsOf(s, f).loyalty >= 4 ? loss * dipRules.fides.loyalFactor : loss)
}
function breakPacts(s: DiplomacyState, f: FactionId, kinds: readonly TreatyKind[], year: number): { slice: DiplomacyState; loss: number } {
  const loss = breakCost(s, f, kinds, year)
  if (!loss) return { slice: s, loss: 0 }
  return { slice: withFides(addEvent(dropTreaties(s, f, kinds), f, 'broke', year), -loss), loss }
}
/** Ataque romano (declaracion de guerra o batalla ofensiva): rompe todo, activa la guerra y cuesta Fides si habia pactos. */
export function attackFaction(s: DiplomacyState, f: FactionId, year: number): { slice: DiplomacyState; loss: number } {
  const hadTribute = hasTreaty(s, f, 'tributeOut')
  const broken = breakPacts(s, f, pactKinds, year)
  let slice = broken.slice
  let loss = broken.loss
  if (hadTribute) { slice = withFides(slice, -dipRules.fides.breakTribute); loss += dipRules.fides.breakTribute }
  slice = dropTreaties(slice, f, ['tributeIn', 'tributeOut', 'client'])
  slice = set(addEvent(slice, f, 'attack', year), f, { war: true })
  return { slice: dropWarning(slice, f), loss }
}
/** Rompe un tratado concreto por decision del jugador. */
export function breakTreaty(state: DiplomacyState, f: FactionId, kind: TreatyKind, ctx: Pick<DipCtx, 'year' | 'world'>): DipResult {
  const s = normalizeDiplomacy(state)
  const name = tx.actor[f]
  if (!hasTreaty(s, f, kind)) return { ok: false, accepted: false, slice: s, message: tx.noTreaty }
  let slice: DiplomacyState
  let message: string
  if (pactKinds.includes(kind)) {
    const r = breakPacts(s, f, [kind], ctx.year)
    slice = r.slice; message = tx.broke(name, kind, r.loss)
  } else if (kind === 'tributeOut') {
    slice = set(addEvent(withFides(dropTreaties(s, f, [kind]), -dipRules.fides.breakTribute), f, 'broke', ctx.year), f, { war: true })
    message = tx.brokeTribute(name, dipRules.fides.breakTribute)
  } else { slice = dropTreaties(s, f, [kind]); message = tx.released(name, kind) }
  return { ok: true, accepted: true, slice: refresh(dropWarning(slice, f), f, ctx.year, ctx.world), message }
}

/* ───────────── Acciones del jugador ───────────── */

export function dipAction(state: DiplomacyState, f: FactionId, a: DipAction, ctx: DipCtx, condition: PeaceCondition = 'none', negotiation?: Negotiation): DipResult {
  const s = ensureActors(state, ctx.era)
  const name = tx.actor[f]
  if (!s.relations[f]) return { ok: false, accepted: false, slice: s, message: 'El pueblo ya no recibe negociadores.' }
  const stop = blocked(s, f, a, ctx, condition)
  if (stop) return { ok: false, accepted: false, slice: s, message: stop }
  const ratio = powerRatio(ctx.world, f)
  const terms = (negotiation || a === 'exchange') && isNegotiable(a)
    ? negotiationTerms(s, f, a, condition, ctx, clamp(negotiation?.round ?? 0, 0, 2), negotiation) : undefined
  if (terms?.reason) return { ok: false, accepted: false, message: terms.reason, slice: s }
  const chance = terms?.chance ?? chanceFor(s, f, a, ctx.world, condition, ctx.year)
  const cost = terms?.cost ?? actionCost(a, ctx.era, condition)
  if (cost > ctx.coins) return { ok: false, accepted: false, slice: s, message: tx.noCoins(cost) }
  const done = (slice: DiplomacyState, message: string, paid = true): DipResult => {
    if (terms?.clause) {
      const { action, target } = terms.clause
      if (action !== 'withdraw') slice = setTie(slice, f, target, action === 'join' ? { kind: 'enemy', since: ctx.year } : undefined)
    }
    const next = terms?.rights || terms?.access ? set(slice, f, {
      ...(terms.rights ? { tradeUntil: yearAfter(ctx.year, commercialRightsYears) } : {}),
      ...(terms.access ? { accessUntil: yearAfter(ctx.year, militaryAccessYears) } : {}),
    }) : slice
    const extras = [terms?.rights ? 'Derechos comerciales acordados.' : '', terms?.maps ? 'Información cartográfica recibida.' : '',
      terms?.access ? 'Se concede el paso militar.' : ''].filter(Boolean)
    return { ok: true, accepted: true, slice: refresh(negotiation?.pressure ? withFides(next, -6) : next, f, ctx.year, ctx.world), message: [message, ...extras].join(' '), chance,
      cost: paid && cost ? { coins: cost } : undefined, gain: terms?.gain ? { coins: terms.gain } : undefined,
      maps: terms?.maps ? f : undefined,
      territory: terms?.territory.give || terms?.territory.receive ? terms.territory : undefined }
  }
  const win = ctx.roll() < chance
  const until = (years: number) => shiftYear(ctx.year, years)
  const signed = (slice: DiplomacyState) => addEvent(slice, f, 'signed', ctx.year)
  const lost = (message: string, kind: DipEventKind = 'refused'): DipResult =>
    ({ ok: true, accepted: false, slice: refresh(addEvent(negotiation?.pressure ? withFides(s, -6) : s, f, kind, ctx.year), f, ctx.year, ctx.world), message, chance })
  switch (a) {
    case 'exchange':
      return win ? done(signed(s), 'Las dos partes aceptan el intercambio.') : lost(tx.refused(name, a))
    case 'embassy': {
      const [lo, hi] = dipRules.embassyGain
      const gain = Math.round((lo + Math.floor(ctx.roll() * (hi - lo + 1))) * (1 + Math.max(0, ctx.mods?.diplomacy ?? 0)))
      const calmed = s.warnings[f] !== undefined
      const slice = dropWarning(addEvent(set(s, f, { lastEmbassy: ctx.year }), f, 'embassy', ctx.year), f)
      return done(slice, calmed ? tx.embassyCalm(name, gain) : tx.embassy(name, gain))
    }
    case 'nap': case 'alliance': {
      if (!win) return lost(tx.refused(name, a))
      const years = a === 'nap' ? dipRules.nap.years : dipRules.alliance.years
      return done(signed(addTreaty(s, f, { kind: a, since: ctx.year, until: until(years) })), tx.signed(name, a))
    }
    case 'peace': {
      if (!win) return lost(tx.refused(name, a))
      let slice = dropOffers(set(s, f, { war: false }), f)
      slice = addTreaty(slice, f, { kind: 'peace', since: ctx.year, until: until(dipRules.peace.years), ...(condition === 'hostages' ? { hostages: true } : {}) })
      if (condition === 'weTribute') slice = addTreaty(slice, f, { kind: 'tributeOut', since: ctx.year, until: until(dipRules.tribute.years), amount: terms?.amount ?? tributeAmount(ctx.era, 1 / ratio) })
      if (condition === 'theyTribute') slice = addTreaty(slice, f, { kind: 'tributeIn', since: ctx.year, until: until(dipRules.tribute.years), amount: terms?.amount ?? tributeAmount(ctx.era, ratio) })
      return done(signed(slice), tx.peace(name, condition))
    }
    case 'demandTribute': {
      if (!win) return lost(tx.refused(name, a), 'demanded')
      const amount = terms?.amount ?? tributeAmount(ctx.era, ratio)
      return done(addEvent(addTreaty(s, f, { kind: 'tributeIn', since: ctx.year, until: until(dipRules.tribute.years), amount }), f, 'demanded', ctx.year), tx.tributeIn(name, amount))
    }
    case 'payTribute': {
      if (terms && !win) return lost(tx.refused(name, a))
      const amount = terms?.amount ?? tributeAmount(ctx.era, 1 / ratio)
      return done(addEvent(addTreaty(s, f, { kind: 'tributeOut', since: ctx.year, until: until(dipRules.tribute.years), amount }), f, 'paid', ctx.year), tx.tributeOut(name, amount))
    }
    case 'client': {
      if (!win) return lost(tx.refused(name, a))
      const amount = clientTribute(ctx.era, ratio)
      const slice = dropTreaties(set(s, f, { war: false }), f, ['tributeIn', 'tributeOut'])
      return done(signed(addTreaty(slice, f, { kind: 'client', since: ctx.year, amount, loyalty: dipRules.client.start })), tx.client(name, amount))
    }
    case 'marriage': {
      if (!win) return lost(tx.refused(name, a))
      return done(signed(addTreaty(s, f, { kind: 'marriage', since: ctx.year })), tx.signed(name, 'marriage'))
    }
    case 'annex': return { ...done(dropTreaties(s, f, ['client']), tx.annexed(name), false), annexed: f, chance: 1 }
    case 'declareWar': {
      const r = attackFaction(s, f, ctx.year)
      return { ...done(r.slice, tx.war(name, r.loss), false), chance: 1 }
    }
  }
}

/** Respuesta a una exigencia de la IA. */
export function answerDemand(state: DiplomacyState, id: number, accept: boolean, ctx: Pick<DipCtx, 'year' | 'era' | 'roll'>): DipResult {
  const s0 = normalizeDiplomacy(state)
  const d = s0.demands.find(x => x.id === id)
  if (!d) return { ok: false, accepted: false, slice: s0, message: tx.noDemand }
  const name = tx.actor[d.from]
  let slice: DiplomacyState = { ...s0, demands: s0.demands.filter(x => x !== d) }
  if (accept) {
    slice = addEvent(addTreaty(slice, d.from, { kind: 'tributeOut', since: ctx.year, until: yearAfter(ctx.year,dipRules.tribute.years), amount: d.amount }), d.from, 'demanded', ctx.year)
    return { ok: true, accepted: true, slice: withFides(slice, dipRules.fides.payDemand), message: tx.tributeOut(name, d.amount) }
  }
  slice = addEvent(slice, d.from, 'demanded', ctx.year)
  const temper = traitsOf(slice, d.from).temper
  const warlike = temper >= 4 ? ctx.roll() < 0.5 : temper === 3 ? ctx.roll() < 0.25 : false
  if (warlike) slice = set(slice, d.from, { war: true })
  return { ok: true, accepted: false, slice, message: warlike ? tx.refusedWar(name) : tx.demandRefused(name) }
}

/** Respuesta a una peticion de ayuda de un aliado. */
export function answerRequest(state: DiplomacyState, id: number, accept: boolean, ctx: Pick<DipCtx, 'year' | 'era' | 'roll'> & { coins?: number }): DipResult {
  const s0 = normalizeDiplomacy(state)
  const q = s0.requests.find(x => x.id === id)
  if (!q) return { ok: false, accepted: false, slice: s0, message: tx.noRequest }
  const name = tx.actor[q.from]
  const cost = helpCost(ctx.era)
  if (accept && ctx.coins !== undefined && ctx.coins < cost) return { ok: false, accepted: false, slice: s0, message: tx.noCoins(cost) }
  let slice: DiplomacyState = { ...s0, requests: s0.requests.filter(x => x !== q) }
  if (accept) {
    slice = addEvent(withFides(slice, dipRules.fides.helpAlly), q.from, 'helped', ctx.year)
    return { ok: true, accepted: true, slice, message: tx.helpYes(name), cost: { coins: cost } }
  }
  slice = addEvent(withFides(slice, -dipRules.fides.ignoreAlly), q.from, 'ignored', ctx.year)
  const breaks = hasTreaty(slice, q.from, 'alliance') && ctx.roll() < 0.5
  if (breaks) slice = dropTreaties(slice, q.from, ['alliance'])
  return { ok: true, accepted: false, slice, message: breaks ? tx.helpBreak(name) : tx.helpNo(name) }
}

/** Respuesta a una oferta de paz de la IA: aceptar firma la paz (con su tributo y rehenes); rechazar sigue la guerra. */
export function answerOffer(state: DiplomacyState, id: number, accept: boolean, ctx: Pick<DipCtx, 'year' | 'era'>): DipResult {
  const s0 = normalizeDiplomacy(state)
  const o = s0.offers.find(x => x.id === id)
  if (!o) return { ok: false, accepted: false, slice: s0, message: tx.noOffer }
  const name = tx.actor[o.from]
  const slice0: DiplomacyState = { ...s0, offers: s0.offers.filter(x => x !== o) }
  if (!accept) return { ok: true, accepted: false, slice: slice0, message: tx.offerNo(name) }
  if (!relationOf(slice0, o.from).war) return { ok: false, accepted: false, slice: slice0, message: tx.notAtWar }
  const until = (years: number) => shiftYear(ctx.year, years)
  let slice = dropOffers(set(slice0, o.from, { war: false }), o.from)
  slice = addTreaty(slice, o.from, { kind: 'peace', since: ctx.year, until: until(dipRules.peace.years), ...(o.hostages ? { hostages: true } : {}) })
  if (o.tribute) slice = addTreaty(slice, o.from, { kind: 'tributeIn', since: ctx.year, until: until(dipRules.tribute.years), amount: o.tribute })
  slice = addEvent(slice, o.from, 'signed', ctx.year)
  return { ok: true, accepted: true, slice, message: tx.offerYes(name, o.tribute, o.hostages) }
}

export type ArrearChoice = 'demand' | 'war' | 'forgive'
/** Respuesta de Roma a un tributo impagado: reclamarlo, ir a la guerra (sin coste de Fides: el pueblo falló) o perdonarlo. */
export function answerArrear(state: DiplomacyState, id: number, choice: ArrearChoice, ctx: Pick<DipCtx, 'year' | 'era' | 'roll'> & { world?: World }): DipResult {
  const s0 = normalizeDiplomacy(state)
  const a = s0.arrears.find(x => x.id === id)
  if (!a) return { ok: false, accepted: false, slice: s0, message: tx.noArrear }
  const name = tx.actor[a.from]
  const slice0: DiplomacyState = { ...s0, arrears: s0.arrears.filter(x => x !== a) }
  if (choice === 'forgive') return { ok: true, accepted: true, slice: addEvent(slice0, a.from, 'forgave', ctx.year), message: tx.arrearForgiven(name) }
  if (choice === 'war') {
    const slice = set(addEvent(dropTreaties(slice0, a.from, ['peace', 'nap', 'alliance', 'marriage', 'tributeIn', 'tributeOut', 'client']), a.from, 'attack', ctx.year), a.from, { war: true })
    return { ok: true, accepted: true, slice: dropWarning(slice, a.from), message: tx.arrearWar(name) }
  }
  const ratio = ctx.world ? powerRatio(ctx.world, a.from) : 1
  const chance = clamp(dipRules.arrears.demandBase + (ratio - 1) * dipRules.arrears.demandSlope, 0.1, 0.9)
  if (ctx.roll() < chance) return { ok: true, accepted: true, slice: addEvent(slice0, a.from, 'demanded', ctx.year), message: tx.arrearPaid(name, a.amount), gain: { coins: a.amount } }
  return { ok: true, accepted: false, slice: addEvent(dropTreaties(slice0, a.from, ['tributeIn']), a.from, 'demanded', ctx.year), message: tx.arrearRefused(name) }
}

/* ───────────── Efectos de los tratados ───────────── */

/** Modificadores globales de los tratados (comercio y diplomacia). */
export function diplomacyMods(state: DiplomacyState): Mods {
  const s = normalizeDiplomacy(state)
  const mods: Mods[] = []
  for (const [f, r] of Object.entries(s.relations) as [FactionId, Relation][])
    for (const t of r.treaties) {
      if (t.kind === 'alliance') mods.push({ diplomacy: dipRules.diplomacyMod }, factions[f].tendency === 'merchant' ? { tradeIncome: dipRules.tradeMod } : {})
      else if (t.kind === 'marriage') mods.push({ diplomacy: dipRules.diplomacyMod })
    }
  return sumMods(...mods)
}
/** Tropas de pueblos clientes a tu disposicion. */
export const clientTroops = (s: DiplomacyState) =>
  Object.values(s.relations).reduce((a, r) => a + (r?.treaties ?? []).filter(t => t.kind === 'client').length * dipRules.client.troops, 0)
/** Refuerzo de las guarniciones por aliados y clientes (fraccion, con tope). */
export function supportBonus(state: DiplomacyState): number {
  const s = normalizeDiplomacy(state)
  const kinds = Object.values(s.relations).flatMap(r => (r?.treaties ?? []).map(t => t.kind))
  return Math.min(dipRules.support.cap, kinds.filter(k => k === 'alliance').length * dipRules.support.alliance + kinds.filter(k => k === 'client').length * dipRules.support.client)
}
/** Denarios netos por año de los tributos (positivo = ingreso). */
export const tributeBalance = (s: DiplomacyState) =>
  Object.values(s.relations).reduce((a, r) => a + (r?.treaties ?? []).reduce((b, t) => b + (t.kind === 'tributeIn' || t.kind === 'client' ? t.amount ?? 0 : t.kind === 'tributeOut' ? -(t.amount ?? 0) : 0), 0), 0)

/* ───────────── Batallas ───────────── */

/** Reaccion a una batalla contra un pueblo: un ataque romano rompe pactos; ganar escarmienta, perder envalentona. */
export function registerBattle(state: DiplomacyState, f: FactionId, kind: 'attack' | 'defend', romeWon: boolean, year: number): DiplomacyState {
  let s = normalizeDiplomacy(state)
  const name = tx.actor[f]
  if (kind === 'attack' && (!relationOf(s, f).war || hasPact(s, f))) {
    const r = attackFaction(s, f, year)
    s = r.slice
    if (r.loss) s = note(s, { text: tx.fidesLost(name, r.loss), tone: 'bad', faction: f })
  }
  // victorias romanas recientes: con ellas el pueblo acaba pidiendo la paz; una derrota las borra
  const wins = romeWon ? [...(s.wins[f] ?? []), year].slice(-dipRules.offer.winWindow) : []
  s = { ...s, wins: { ...s.wins, [f]: wins } }
  const shifted = shiftTrait(s, f, 'temper', romeWon ? -1 : 1)
  return shifted.changed ? note(shifted.slice, { text: tx.temperShift(name, romeWon ? -1 : 1), tone: romeWon ? 'good' : 'bad', faction: f }) : s
}

/* ───────────── Año diplomatico ───────────── */

/** Probabilidad anual de que un pueblo con pacto lo traicione (0 si Roma no es vulnerable). */
export function betrayChance(s: DiplomacyState, f: FactionId, year: number, world: World): number {
  const r = relationOf(s, f)
  const rules = dipRules.betray
  if (r.treaties.some(t => t.kind === 'peace' && t.hostages)) return 0
  const marriage = r.treaties.find(t => t.kind === 'marriage')
  if (marriage && yearsBetween(marriage.since, year) < dipRules.marriage.immuneYears) return 0
  const ratio = powerRatio(world, f)
  const otherWar = Object.entries(s.relations).some(([g, x]) => g !== f && x?.war)
  const weak = ratio < rules.weakRatio || !!world.abroad || otherWar
  const lowFides = s.fides < dipRules.fides.low
  if (!(weak || ratio < 1 || lowFides)) return 0
  let p = rules.base[traitsOf(s, f).loyalty - 1]
  if (weak) p *= rules.weak
  if (lowFides) p *= rules.lowFides
  if (marriage) p *= rules.marriage
  if ((r.events ?? []).some(e => e.kind === 'embassy' && yearsBetween(e.year, year) < rules.calmYears)) p *= rules.calmed
  return p
}

/** La historia de las relaciones sigue en el guardado. Un interlocutor retirado
 * no puede exigir una respuesta ni provocar una guerra por falta de ella. */
export function currentDiplomacy(s: DiplomacyState, year: number): DiplomacyState {
  const present = (id: FactionId) => Object.hasOwn(factions, id) && isActive(id, year)
  const valid = ({ from }: { from: FactionId }) => present(from)
  return {
    ...s,
    offers: s.offers.filter(valid), demands: s.demands.filter(valid),
    requests: s.requests.filter(q => valid(q) && (!q.against || present(q.against))),
    arrears: s.arrears.filter(valid),
    embassies: s.embassies?.filter(e => present(e.faction)),
    warnings: Object.fromEntries(Object.entries(s.warnings).filter(([id]) => present(id as FactionId))),
  }
}

export function resolveDiplomacyYear(ctx: YearContext, state: DiplomacyState, world: World): YearOutcome<DiplomacyState> {
  const lines: Line[] = [], signals: Signal[] = []
  /** rank: ver `dipRank` (peligro · aviso · decisión · éxito · mundo · información). */
  const push = (text: string, tone: 'good' | 'bad' | 'neutral', rank: number, faction?: FactionId) => lines.push({ text, tone, rank, ...(faction ? { faction } : {}) })
  const missionResult = resolveEmbassies(currentDiplomacy(ensureActors(state, ctx.era), ctx.year), { ...ctx, coins: ctx.state.stock.coins, world })
  let s = missionResult.slice
  for (const note of missionResult.news) push(note.text, note.tone, dipRank.decision, note.faction)
  let coins = 0
  /** La IA que va perdiendo (victorias romanas, o poder hundido) ofrece la paz, con tributo y/o rehenes. */
  const offerPeace = (f: FactionId) => {
    const rules = dipRules.offer
    if(relationOf(s,f).events.some(e=>e.kind==="attack"&&e.year===ctx.year))return
    if (s.offers.some(o => o.from === f) || yearsBetween(s.offered[f] ?? -Infinity, ctx.year) < rules.cooldown) return
    const traits = traitsOf(s, f)
    const wins = (s.wins[f] ?? []).filter(y => yearsBetween(y, ctx.year) <= rules.winWindow).length
    const ratio = powerRatio(world, f)
    const collapsed = ratio >= rules.collapseRatio
    const pacifist = traits.temper <= dipRules.pacifist.max
    if (!(wins >= rules.wins || collapsed || (pacifist && wins >= 1))) return
    const p = rules.chance * (pacifist ? rules.pacifistFactor : traits.temper >= 5 ? rules.ferociousFactor : 1)
    if (ctx.roll() >= p) return
    const tribute = collapsed ? tributeAmount(ctx.era, ratio) : 0, hostages = wins >= rules.hostagesWins
    s = { ...s, nextDemand: s.nextDemand + 1, offered: { ...s.offered, [f]: ctx.year },
      offers: [...s.offers, { id: s.nextDemand, from: f, year: ctx.year, deadline: yearAfter(ctx.year,rules.years), tribute, hostages }] }
    push(tx.offer(tx.actor[f], tribute, hostages), 'neutral', dipRank.decision, f)
    signals.push('choice')
  }
  // noticias de entre turnos (batallas)
  for (const n of s.notes) push(n.text, n.tone, n.tone === 'bad' ? dipRank.danger : dipRank.success, n.faction)
  s = { ...s, notes: [] }
  // cabecillas que cambian el caracter
  for (const l of dipRules.leaders.filter(x => x.year === ctx.year && s.relations[x.faction])) {
    for (const key of ['temper', 'loyalty'] as const) {
      const d = l[key]
      if (!d) continue
      const r = shiftTrait(s, l.faction, key, d)
      s = r.slice
      if (r.changed) push(tx.leader(tx.actor[l.faction], key, d), (d > 0) === (key === 'temper') ? 'bad' : 'good', dipRank.world, l.faction)
    }
  }
  // bloques entre pueblos: alianzas, enemistades y pueblos que se suman a una guerra contra Roma
  const blocs = resolveBlocs(s, ctx)
  s = blocs.slice
  lines.push(...blocs.lines); signals.push(...blocs.signals)
  // ofertas y deudas que ya no valen
  s = { ...s, offers: s.offers.filter(o => relationOf(s, o.from).war), arrears: s.arrears.filter(a => hasTreaty(s, a.from, 'tributeIn')) }
  const owed: { f: FactionId; amount: number }[] = []
  for (const f of Object.keys(s.relations) as FactionId[]) {
    if(!isActive(f,ctx.year))continue
    const name = tx.actor[f]
    // hechos antiguos fuera
    s = set(s, f, { events: (relationOf(s, f).events ?? []).filter(e => fade(e, ctx.year) > 0) })
    // tratados: caducidad, aviso de caducidad y tributos
    for (const t of relationOf(s, f).treaties) {
      if (t.until !== undefined && ctx.year >= t.until) {
        s = dropTreaties(s, f, [t.kind])
        push(tx.expired(name, t.kind), 'neutral', dipRank.info, f)
        continue
      }
      if (t.until !== undefined && yearsBetween(ctx.year, t.until) === 1) push(tx.expiring(name, t.kind), 'neutral', dipRank.info, f)
      if (t.kind === 'client') coins += t.amount ?? 0
      else if (t.kind === 'tributeOut') owed.push({ f, amount: t.amount ?? 0 })
      else if (t.kind === 'tributeIn') {
        // un pueblo débil de lealtad puede dejar de pagar: Roma decide qué hacer
        if (s.arrears.some(a => a.from === f)) continue
        const rules = dipRules.arrears
        const p = rules.base[traitsOf(s, f).loyalty - 1] * (powerRatio(world, f) > 1 ? rules.weak : 1)
        if (ctx.roll() < p) {
          s = { ...s, nextDemand: s.nextDemand + 1, arrears: [...s.arrears, { id: s.nextDemand, from: f, amount: t.amount ?? 0, year: ctx.year, deadline: yearAfter(ctx.year,rules.years) }] }
          push(tx.arrear(name, t.amount ?? 0), 'bad', dipRank.decision, f)
          signals.push('choice')
        } else coins += t.amount ?? 0
      }
    }
    // vasallaje: la lealtad sube o baja con tu fuerza y tu Fides
    const client = treatyOf(s, f, 'client')
    if (client) {
      const ratio = powerRatio(world, f)
      const before = client.loyalty ?? dipRules.client.start
      const delta = (ratio >= dipRules.client.minRatio ? 2 : ratio >= 1 ? 0 : -3) + (s.fides < dipRules.fides.low ? -2 : 0) + (esteemOf(s, f, ctx.year, world).total >= 20 ? 1 : 0)
      const now = clamp(before + delta, 0, 100)
      if (now < dipRules.client.revoltBelow) {
        s = set(dropTreaties(s, f, ['client']), f, { war: true })
        push(tx.clientRevolt(name), 'bad', dipRank.danger, f)
        signals.push('hostileArmy')
        continue
      }
      s = addTreaty(s, f, { ...client, loyalty: now })
      if (before >= 40 && now < 40) push(tx.clientWarn(name, now), 'bad', dipRank.warn, f)
      if (before < dipRules.client.annexAt && now >= dipRules.client.annexAt) push(tx.clientAnnex(name, now), 'good', dipRank.success, f)
    }
    const r = relationOf(s, f)
    const pacts = r.treaties.filter(t => t.kind === 'peace' || t.kind === 'nap' || t.kind === 'alliance')
    const bound = r.treaties.some(t => pactKinds.includes(t.kind) || t.kind === 'client')
    // traicion con aviso previo de un año
    if (!pacts.length) s = dropWarning(s, f)
    else if (!r.war) {
      const w = s.warnings[f]
      if (w !== undefined) {
        if (yearsBetween(w, ctx.year) >= 1) {
          s = dropTreaties(set(dropWarning(s, f), f, { war: true }), f, ['peace', 'nap', 'alliance', 'marriage'])
          push(tx.betrayal(name), 'bad', dipRank.danger, f)
          signals.push('hostileArmy')
          s = refresh(s, f, ctx.year, world)
          continue
        }
      } else {
        const p = betrayChance(s, f, ctx.year, world)
        if (p > 0 && ctx.roll() < p) {
          const others = actorsOf(ctx.era).filter(g => isActive(g, ctx.year) && g !== f)
          const other = others.length ? others[Math.floor(ctx.roll() * others.length)] : undefined
          s = { ...s, warnings: { ...s.warnings, [f]: ctx.year } }
          push(tx.rumor(name, other ? tx.actor[other] : undefined), 'bad', dipRank.warn, f)
        }
      }
    }
    s = refresh(s, f, ctx.year, world)
    const now = relationOf(s, f)
    const traits = traitsOf(s, f)
    // guerra, exigencias y peticiones de ayuda de la IA
    if (now.war) { offerPeace(f); continue }
    const weak = powerRatio(world, f) < dipRules.aiWar.weakRatio
    if (!bound) {
      let p = now.attitude < dipRules.aiWar.esteemBelow ? dipRules.aiWar.base[traits.temper - 1]
        : traits.temper === 5 && weak ? dipRules.aiWar.base[4] : 0
      if (weak) p *= dipRules.aiWar.weak
      if (p > 0 && ctx.roll() < p) {
        s = set(s, f, { war: true })
        push(tx.aiWar(name), 'bad', dipRank.danger, f)
        signals.push('hostileArmy')
      } else if (traits.temper >= dipRules.demand.fromTemper && now.attitude < dipRules.demand.esteemBelow && powerRatio(world, f) < 1
        && !s.demands.some(d => d.from === f) && !hasTreaty(s, f, 'tributeIn') && !hasTreaty(s, f, 'tributeOut') && ctx.roll() < dipRules.demand.chance) {
        const amount = tributeAmount(ctx.era, 1 / powerRatio(world, f))
        s = { ...s, nextDemand: s.nextDemand + 1, demands: [...s.demands, { id: s.nextDemand, from: f, amount, year: ctx.year, deadline: yearAfter(ctx.year,dipRules.demand.years) }] }
        push(tx.demand(name, amount), 'bad', dipRank.decision, f)
        signals.push('choice')
      }
    } else if (isAllied(s, f) && !s.requests.some(q => q.from === f)
      && ctx.roll() < dipRules.help.chancePerYear[traits.loyalty >= dipRules.help.loyalFrom ? 1 : 0]) {
      const others = actorsOf(ctx.era).filter(g => isActive(g, ctx.year) && g !== f && !hasTreaty(s, g, 'alliance'))
      const against = others.length ? others[Math.floor(ctx.roll() * others.length)] : undefined
      s = { ...s, nextDemand: s.nextDemand + 1, requests: [...s.requests, { id: s.nextDemand, from: f, ...(against ? { against } : {}), year: ctx.year, deadline: yearAfter(ctx.year,dipRules.help.years) }] }
      push(tx.helpAsk(name, against ? tx.actor[against] : undefined), 'neutral', dipRank.decision, f)
      signals.push('choice')
    }
  }
  // Roma paga sus tributos si puede; si no, pierde Fides y a la segunda vez es la guerra
  let purse = Math.max(0, (ctx.state.stock?.coins ?? 0) + coins)
  for (const { f, amount } of owed) {
    const name = tx.actor[f]
    if (purse >= amount) { purse -= amount; coins -= amount; if (s.missed[f]) { const rest = { ...s.missed }; delete rest[f]; s = { ...s, missed: rest } } continue }
    const times = (s.missed[f] ?? 0) + 1
    const loss = dipRules.fides.breakTribute
    s = addEvent(withFides(s, -loss), f, 'ignored', ctx.year)
    if (times >= dipRules.missedWar) {
      const rest = { ...s.missed }; delete rest[f]
      s = set(dropTreaties({ ...s, missed: rest }, f, ['tributeOut']), f, { war: true })
      push(tx.missedWar(name, loss), 'bad', dipRank.danger, f)
      signals.push('hostileArmy')
    } else {
      s = { ...s, missed: { ...s.missed, [f]: times } }
      push(tx.missed(name, loss), 'bad', dipRank.danger, f)
    }
  }
  // ofertas y deudas sin respuesta caducan
  for (const o of s.offers.filter(x => ctx.year >= x.deadline)) { s = { ...s, offers: s.offers.filter(x => x !== o) }; push(tx.offerExpired(tx.actor[o.from]), 'neutral', dipRank.info, o.from) }
  for (const a of s.arrears.filter(x => ctx.year >= x.deadline)) { s = { ...s, arrears: s.arrears.filter(x => x !== a) }; push(tx.arrearLapsed(tx.actor[a.from]), 'neutral', dipRank.info, a.from) }
  // exigencias y peticiones sin respuesta = rechazo
  for (const d of s.demands.filter(x => ctx.year >= x.deadline)) {
    const res = answerDemand(s, d.id, false, ctx)
    s = res.slice
    push(res.message, 'bad', dipRank.danger, d.from)
    if (atWar(s, d.from)) signals.push('hostileArmy')
  }
  for (const q of s.requests.filter(x => ctx.year >= x.deadline)) {
    const res = answerRequest(s, q.id, false, ctx)
    s = res.slice
    push(res.message, 'bad', dipRank.warn, q.from)
  }
  // Fides: sube por cumplir pactos y se recupera despacio
  const bound = Object.values(s.relations).some(r => (r?.treaties ?? []).some(t => pactKinds.includes(t.kind) || t.kind === 'client'))
  const level = fidesLevel(s.fides)
  s = withFides(s, bound ? dipRules.fides.keepPerYear : dipRules.fides.recoverPerYear)
  if (level !== fidesLevel(s.fides)) push(tx.fidesLevel(fidesLevel(s.fides)), fidesLevel(s.fides) === 'low' ? 'bad' : 'good', fidesLevel(s.fides) === 'low' ? dipRank.warn : dipRank.world)
  // como mucho `maxNews` lineas: lo grave primero y el resto agrupado
  lines.sort((a, b) => a.rank - b.rank)
  const shown: Chronicle[] = lines.slice(0, dipRules.maxNews).map(l => ({ text: l.text, tone: l.tone, rank: l.rank, ...(l.faction ? { faction: l.faction } : {}) }))
  if (lines.length > dipRules.maxNews) shown.push({ text: tx.more(lines.length - dipRules.maxNews), tone: 'neutral', rank: dipRank.info } as Chronicle)
  return { slice: s, stock: coins ? { coins } : undefined, chronicle: shown, signals: [...new Set(signals)] }
}

export function validateDiplomacy(s: DiplomacyState): string[] {
  const errors: string[] = []
  const known = new Set<string>([...treatyKinds, ...Object.keys(legacyKinds)])
  for (const [f, r] of Object.entries(s.relations ?? {}) as [FactionId, Relation][]) {
    if (!factionIds.includes(f)) errors.push(`pueblo desconocido: ${f}`)
    if (typeof r.attitude !== 'number' || r.attitude < -100 || r.attitude > 100) errors.push(`actitud fuera de rango: ${f}`)
    if (r.tradeUntil !== undefined && (!Number.isInteger(r.tradeUntil) || !r.tradeUntil || r.war)) errors.push(`acuerdo comercial inválido: ${f}`)
    if (r.accessUntil !== undefined && (!Number.isInteger(r.accessUntil) || !r.accessUntil || r.war)) errors.push(`permiso militar inválido: ${f}`)
    const treaties = r.treaties ?? []
    const kinds: string[] = treaties.map(t => t.kind)
    if (new Set(kinds).size !== kinds.length) errors.push(`tratado repetido: ${f}`)
    for (const t of treaties) {
      if (!known.has(t.kind)) errors.push(`tratado desconocido: ${f}`)
      if (t.until !== undefined && t.until < t.since) errors.push(`tratado con plazo inválido: ${f}`)
      if (t.loyalty !== undefined && (t.loyalty < 0 || t.loyalty > 100)) errors.push(`lealtad de cliente fuera de rango: ${f}`)
    }
    if (r.war && kinds.some(k => ['peace', 'nap', 'alliance', 'marriage', 'allianceMilitary', 'allianceCommercial'].includes(k))) errors.push(`guerra con paz o alianza: ${f}`)
    if (kinds.includes('tributeIn') && kinds.includes('tributeOut')) errors.push(`tributo en ambos sentidos: ${f}`)
    if ((kinds.includes('client') || kinds.includes('foederati')) && r.war) errors.push(`cliente en guerra: ${f}`)
  }
  if (s.fides !== undefined && (typeof s.fides !== 'number' || s.fides < 0 || s.fides > 100)) errors.push('Fides fuera de rango')
  for (const [f, t] of Object.entries(s.traits ?? {}) as [FactionId, LiveTraits][])
    if (!factionIds.includes(f) || ![t.loyalty, t.temper].every(v => Number.isInteger(v) && v >= 1 && v <= 5)) errors.push(`rasgos inválidos: ${f}`)
  for (const d of s.demands ?? []) if (!s.relations[d.from]) errors.push(`exigencia de un pueblo sin relación: ${d.from}`)
  for (const q of s.requests ?? []) if (!s.relations[q.from]) errors.push(`petición de un pueblo sin relación: ${q.from}`)
  for (const [k, t] of Object.entries(s.ties ?? {})) {
    const [x, y] = k.split('|')
    if (!factionIds.includes(x as FactionId) || !factionIds.includes(y as FactionId) || x === y || k !== pairKey(x as FactionId, y as FactionId)) errors.push(`vínculo inválido: ${k}`)
    if (t.kind !== 'ally' && t.kind !== 'enemy') errors.push(`vínculo desconocido: ${k}`)
  }
  for (const o of s.offers ?? []) if (!s.relations[o.from]) errors.push(`oferta de un pueblo sin relación: ${o.from}`)
  for (const a of s.arrears ?? []) if (!s.relations[a.from]) errors.push(`impago de un pueblo sin relación: ${a.from}`)
  for (const [f, n] of Object.entries(s.missed ?? {})) if (!factionIds.includes(f as FactionId) || typeof n !== 'number' || n < 0) errors.push(`impagos inválidos: ${f}`)
  if (s.embassies !== undefined && (!Array.isArray(s.embassies) || s.embassies.some(mission =>
    !mission || !factionIds.includes(mission.faction) || !s.relations[mission.faction] || !Number.isInteger(mission.arrives) || mission.arrives === 0 ||
    !Number.isInteger(mission.skill) || mission.skill < 1 || mission.skill > heroRules.maxLevel ||
    (mission.envoy !== undefined && typeof mission.envoy !== 'string')) ||
    new Set(s.embassies.map(mission => mission.faction)).size !== s.embassies.length ||
    new Set(s.embassies.flatMap(mission => mission.envoy ? [mission.envoy] : [])).size !== s.embassies.filter(mission => mission.envoy).length)) errors.push('Embajadas inválidas')
  return errors
}
