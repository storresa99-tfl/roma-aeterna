// Campaña: lógica pura de hitos por época, cadenas de transición y puntuación (reutiliza game/ending.ts).
// El sistema src/systems/campaign.ts conecta esto con el motor; aquí no hay interfaz ni registro.
import { chainById, chains, goalById, goals, stepOf, type CampaignFacts, type Chain, type ChainStep, type GoalDef, type Reward } from '../data/campaign'
import { ord } from '../data/regions'
import { eras, resources, type Stock } from '../data/rules'
import { campaignUi as ui, goalText } from '../data/text-campaign'
import { resourceText } from '../data/text'
import type { Chronicle, Era } from './contracts'
import { storageCaps } from './city'
import { eraScore, rankIndex, totalScore, type EraStats, type Score } from './ending'
import { heldRegions, type WorldState } from './world'
import type { State } from './types'

export type ChainProgress = { state: 'running' | 'done' | 'skipped'; step?: string; /** Año (en `ord`) a partir del cual toca el paso. */ due: number }
export type Decision = { chain: string; step: string; option: string; year: number }
export type PendingStep = { chain: string; step: string; year: number }
export type CampaignState = {
  /** Hitos cumplidos y año en que se cobraron. */
  claimed: Record<string, number>
  /** Estadísticas de las épocas ya cerradas. */
  eras: EraStats[]
  /** Última época vista (para detectar el cambio). */
  era: number
  flags: string[]
  chains: Record<string, ChainProgress>
  pending: PendingStep[]
  log: Decision[]
  wins: number
  losses: number
  /** Líneas de crónica que esperan al siguiente año (hitos cobrados tras una batalla). */
  lines: Chronicle[]
  /** Se ha visto la pantalla final. */
  scoreSeen: boolean
}

export const LOG_SIZE = 40
export const initCampaign = (year = -753): CampaignState => ({
  claimed: {}, eras: [], era: eras.findLastIndex(start => year >= start), flags: [], chains: {}, pending: [], log: [], wins: 0, losses: 0, lines: [], scoreSeen: false,
})
const isObject = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v)
const isList = (v: unknown) => Array.isArray(v)
export function validateCampaign(value: unknown): boolean {
  return isObject(value) && isObject(value.claimed) && isList(value.eras) && typeof value.era === 'number' && isList(value.flags) && isObject(value.chains)
    && isList(value.pending) && isList(value.log) && typeof value.wins === 'number' && typeof value.losses === 'number' && isList(value.lines)
}
/** Lectura indulgente: rellena lo que falte con valores por defecto. */
export const normalizeCampaign = (value: unknown, year = -753): CampaignState => ({ ...initCampaign(year), ...(isObject(value) ? value as Partial<CampaignState> : {}) })
export const campaignOf = (state: State): CampaignState => normalizeCampaign(state.systems.campaign, state.year)

/* ───────────── Hechos y avance ───────────── */

export function allFlags(state: State, slice = campaignOf(state)): ReadonlySet<string> {
  const events = state.systems.events as { flags?: unknown } | undefined
  return new Set([...(Array.isArray(events?.flags) ? events.flags as string[] : []), ...slice.flags])
}
const cultureOf = (state: State) => {
  const research = state.systems.research as { done?: Record<string, number> } | undefined
  return isObject(research?.done) ? Object.keys(research.done).length : 0
}
export const eraAt = (year: number) => eras.findLastIndex(start => year >= start) as Era
export function factsOf(state: State, slice = campaignOf(state)): CampaignFacts {
  const world = state.systems.world as WorldState | undefined
  const held = new Set(world && isObject(world.regions) ? heldRegions(world) : ['roma' as const])
  const last = state.journal.at(-1)
  const level = (kind: string) => state.buildings.reduce((n, b) => (b.kind === kind ? Math.max(n, b.level) : n), 0)
  return {
    year: state.year, era: eraAt(state.year), held, people: state.people, glory: state.glory, influence: state.influence,
    coins: state.stock.coins, happiness: last?.happinessAfter ?? 50, buildings: state.buildings.length, level, flags: allFlags(state, slice),
    culture: cultureOf(state), wins: slice.wins,
  }
}

export type GoalView = { def: GoalDef; title: string; hint: string; value: number; target: number; ratio: number; ready: boolean; claimed?: number }
export function goalViews(state: State, slice = campaignOf(state)): GoalView[] {
  const facts = factsOf(state, slice)
  return goals.map(def => {
    const value = Math.min(def.target, Math.max(0, def.value(facts)))
    const [title, hint] = goalText[def.id] ?? [def.id, '']
    return { def, title, hint, value, target: def.target, ratio: def.target ? value / def.target : 0, ready: value >= def.target, claimed: slice.claimed[def.id] }
  })
}
/** Hitos de las épocas ya empezadas que aún no se han cobrado: primero los más avanzados. */
export function openGoals(state: State, slice = campaignOf(state)): GoalView[] {
  const era = eraAt(state.year)
  return goalViews(state, slice).filter(g => g.claimed === undefined && g.def.era <= era)
    .sort((a, b) => (a.def.era === era ? 0 : 1) - (b.def.era === era ? 0 : 1) || b.ratio - a.ratio)
}

/* ───────────── Recompensas ───────────── */

export function rewardText(r: Reward) {
  const parts: string[] = []
  if (r.glory) parts.push(`+${r.glory} de gloria`)
  if (r.influence) parts.push(`+${r.influence} de influencia`)
  for (const res of resources) if (r.stock?.[res]) parts.push(`+${r.stock[res]} ${resourceText[res].toLowerCase()}`)
  return parts.join(' · ')
}
/** Suma una recompensa al estado (almacén con tope, gloria e influencia). */
export function giveReward(state: State, r: Reward): State {
  const caps = storageCaps(state)
  const stock: Stock = { ...state.stock }
  for (const res of resources) if (r.stock?.[res]) stock[res] = Math.max(0, Math.min(caps[res], Math.round(stock[res] + r.stock[res]!)))
  return { ...state, stock, glory: Math.max(0, state.glory + (r.glory ?? 0)), influence: Math.max(0, state.influence + (r.influence ?? 0)) }
}
/** Cobra todos los hitos cumplidos. Devuelve el estado, la campaña y las líneas de crónica. */
export function claimGoals(state: State, slice: CampaignState): { state: State; slice: CampaignState; lines: Chronicle[] } {
  let next = state
  const claimed = { ...slice.claimed }
  const lines: Chronicle[] = []
  for (const g of goalViews(state, slice)) {
    if (!g.ready || claimed[g.def.id] !== undefined) continue
    claimed[g.def.id] = state.year
    next = giveReward(next, g.def.reward)
    lines.push({ text: ui.claimedLine(g.title, rewardText(g.def.reward)), tone: 'good' })
  }
  return { state: next, slice: { ...slice, claimed }, lines }
}
export const claimedIn = (slice: CampaignState, era: number) => goals.filter(g => g.era === era && slice.claimed[g.id] !== undefined).length

/* ───────────── Cadenas de transición ───────────── */

const flagsOk = (step: ChainStep, flags: ReadonlySet<string>) =>
  (step.flags ?? []).every(f => flags.has(f)) && !(step.noFlags ?? []).some(f => flags.has(f))
/** Primer paso de entrada cuyas condiciones se cumplen. */
export const entryStep = (chain: Chain, flags: ReadonlySet<string>) =>
  chain.entry.map(id => stepOf(chain, id)!).find(step => step && flagsOk(step, flags))
export const stepAllowed = (step: ChainStep, flags: ReadonlySet<string>) => flagsOk(step, flags)

/** Descarta avisos que ya no representan la decisión activa de su cadena. */
export function activePendingSteps(slice: CampaignState, flags: ReadonlySet<string>): PendingStep[] {
  return slice.pending.filter(item => {
    const progress = slice.chains[item.chain]
    if (progress?.state !== 'running' || progress.step !== item.step) return false
    const chain = chainById(item.chain)
    const step = chain && stepOf(chain, item.step)
    return !!step && stepAllowed(step, flags)
  })
}

/** Cadenas que pueden empezar este año. */
export function chainStarts(slice: CampaignState, year: number, flags: ReadonlySet<string>): { chain: Chain; step: ChainStep }[] {
  const out: { chain: Chain; step: ChainStep }[] = []
  for (const chain of chains) {
    if (slice.chains[chain.id] || ord(year) < ord(chain.year)) continue
    if (chain.anyFlags && !chain.anyFlags.some(f => flags.has(f))) continue
    const step = entryStep(chain, flags)
    if (step) out.push({ chain, step })
  }
  return out
}
/** Cadenas que han vencido su plazo sin poder empezar. */
export const expiredChains = (slice: CampaignState, year: number) =>
  chains.filter(c => !slice.chains[c.id] && ord(year) > ord(c.year) + c.window)

/* ───────────── Puntuación ───────────── */

export type ScoreLine = { era: Era; stats: EraStats; score: Score }
export type CampaignScore = { lines: ScoreLine[]; total: Score; rank: number; goalsDone: number; goalsTotal: number }
export function liveStats(state: State, slice: CampaignState): EraStats {
  const average = state.journal.length ? state.journal.reduce((n, e) => n + e.happinessAfter, 0) / state.journal.length : 50
  const world = state.systems.world as WorldState | undefined
  const era = eraAt(state.year)
  return {
    era, regions: world && isObject(world.regions) ? heldRegions(world).length : 1, people: state.people, culture: cultureOf(state),
    glory: state.glory, happiness: Math.round(average), objectives: claimedIn(slice, era),
  }
}
/** Puntuación de la campaña: épocas cerradas más la actual, con los hitos de cada época contados al día de hoy. */
export function campaignScore(state: State, slice = campaignOf(state)): CampaignScore {
  const closed = slice.eras.filter(s => s.era < eraAt(state.year)).map(s => ({ ...s, objectives: claimedIn(slice, s.era) }))
  const all = [...closed, liveStats(state, slice)]
  const lines = all.map(stats => ({ era: stats.era, stats, score: eraScore(stats) }))
  const total = totalScore(all)
  return { lines, total, rank: rankIndex(total.total), goalsDone: Object.keys(slice.claimed).filter(id => goalById(id)).length, goalsTotal: goals.length }
}
