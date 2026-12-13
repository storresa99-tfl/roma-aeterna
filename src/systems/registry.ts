import { measures,compare,type Ledger } from '../game/ledger'
import type { Rout } from '../game/combat'
// Registro de sistemas: el motor, el guardado y la interfaz recorren esta lista.
// Cada sistema se conecta desde su propio fichero en src/systems/ y llama a `registerSystem` / `registerPage`.
import { eras, type Stock } from '../data/rules'
import { sumMods, type Chronicle, type Era, type FactionId, type Mods, type RegionId, type YearContext } from '../game/contracts'
import { chronicleNews, type NewsItem } from '../game/news'
import type { Signal, State } from '../game/types'

/* ───────────── Motor ───────────── */

/** Resultado anual de un sistema ya aplicado al estado completo. */
export type SystemYear = { state: State; chronicle?: Chronicle[]; signals?: Signal[] }

export type SystemHooks = {
  key: string
  /** Orden de resolución anual (menor primero). Recomendado: world 10, events 20, diplomacy 30, senate 40,
   * heroes 50, army 60, research 70, trade 80, subjects 90. */
  order: number
  /** Crea el slice para una partida nueva o migrada. Puede leer el estado (año, era…). */
  init: (state: State) => unknown
  /** Valida el slice al cargar una partida. */
  validate: (value: unknown, state: State) => boolean
  /** Modificadores globales que aporta el sistema (se suman con los de los demás). */
  mods?: (state: State) => Mods
  /** Soldados que no trabajan (para la cobertura de trabajadores). */
  soldiers?: (state: State) => number
  /** Resolución anual. Recibe y devuelve el estado completo; el slice propio está en state.systems[key]. */
  year?: (state: State, ctx: YearContext) => SystemYear
  /** Decisiones pendientes que la interfaz debe mostrar (se abren tras el turno). */
  pending?: (state: State) => { page: string; value?: string; label: string }[]
  /** Reacción a una batalla resuelta (cualquier sistema puede reaccionar: mapa, héroes, provincias…). */
  onBattle?: (state: State, outcome: BattleOutcome) => State
}

/** Petición de batalla: la crea quien la origina (mapa, eventos, invasión) y la resuelve la página 'battle'. */
export type BattleRequest = {
  kind: 'attack' | 'defend'
  region: RegionId
  enemy: { faction?: FactionId; strength: number; name?: string }
  /** Ejército propio (id del sistema army). Sin él, defiende la guarnición. */
  force?: string | number
  naval?: boolean
  /** Id del ejército que la flota lleva a bordo (transporte por mar): desembarca si se gana y se hunde con ella si se pierde. */
  embark?: string
  walls?: number
  /** Id del ejército extranjero en el mapa, si lo hay. */
  foreignArmy?: number
}
export type BattleOutcome = BattleRequest & {
  result: 'crushing' | 'victory' | 'defeat' | 'disaster'
  won: boolean
  landingFailed?: boolean
  settlement?: 'ally'
  general?: string
  generalFate?: 'safe' | 'wounded' | 'captured' | 'dead'
  xp?: number
  loot?: Partial<Stock>
  /** Datos para el informe de batalla (bajas por unidad, fuerzas, táctica). */
  details?: {
    tactic?: string; playerForce?: number; enemyForce?: number; ownLossPct?: number; enemyLossPct?: number
    playerLosses?: Record<string, number>; enemyLosses?: Record<string, number>; rout?: Rout; prisoners?: number; rounds?: string[]
  }
}

const systems: SystemHooks[] = []
export function registerSystem(hooks: SystemHooks) {
  const at = systems.findIndex(s => s.key === hooks.key)
  if (at >= 0) systems[at] = hooks
  else systems.push(hooks)
  systems.sort((a, b) => a.order - b.order)
}
export const registeredSystems = (): readonly SystemHooks[] => systems

export const sliceOf = <T>(state: State, key: string) => state.systems[key] as T
export const withSlice = <T>(state: State, key: string, value: T): State =>
  ({ ...state, systems: { ...state.systems, [key]: value } })

export const eraIndex = (year: number) => Math.max(0, eras.findLastIndex(start => year >= start)) as Era

export function globalMods(state: State): Mods {
  return sumMods(...systems.map(s => {
    try { return s.mods && state.systems[s.key] !== undefined ? s.mods(state) : {} } catch { return {} }
  }))
}
export const systemSoldiers = (state: State) =>
  systems.reduce((n, s) => n + (s.soldiers && state.systems[s.key] !== undefined ? s.soldiers(state) : 0), 0)

/** Rellena los slices que falten (partida nueva o partida antigua). */
export function initSystems(state: State): State {
  let next: State = { ...state, systems: { ...state.systems } }
  for (const s of systems) if (next.systems[s.key] === undefined) next = withSlice(next, s.key, s.init(next))
  return next
}
export const validateSystems = (state: State) =>
  systems.every(s => state.systems[s.key] === undefined || s.validate(state.systems[s.key], state))

/** Generador determinista a partir de la semilla de la partida. */
export function seededRoll(seed: number) {
  let current = seed >>> 0
  const roll = () => {
    current = (Math.imul(current, 1664525) + 1013904223) >>> 0
    return current / 0x100000000
  }
  return { roll, seed: () => current }
}

/** Resuelve todos los sistemas del año. Lo llama advanceYear. */
export function resolveSystems(state: State, year: number,book:Ledger={}): SystemYear & { chronicle: Chronicle[]; signals: Signal[]; news: NewsItem[] } {
  const chronicle: Chronicle[] = []
  const news: NewsItem[] = []
  const signals: Signal[] = []
  const seed = state.seed ^ 0x9e3779b9
  let current = state
  for (const s of systems) {
    if (!s.year || current.systems[s.key] === undefined) continue
    // El orden y el consumo de tiradas de otros sistemas no desplazan esta secuencia.
    const rng=seededRoll(Array.from(s.key).reduce((h,ch)=>Math.imul(h^ch.charCodeAt(0),16777619),seed))
    const ctx: YearContext = { state: current, era: eraIndex(year), year, mods: globalMods(current), roll: rng.roll }
    const before=measures(current)
    const out = s.year(current, ctx)
    compare(book,before,out.state,s.key)
    current = out.state
    chronicle.push(...(out.chronicle ?? []))
    news.push(...(out.chronicle ?? []).map(line => chronicleNews(s.key, line)))
    signals.push(...(out.signals ?? []))
  }
  return { state: current, chronicle, signals, news }
}

export const pendingDecisions = (state: State) =>
  systems.flatMap(s => (s.pending && state.systems[s.key] !== undefined ? s.pending(state) : []))

export function applyBattle(state: State, outcome: BattleOutcome): State {
  return systems.reduce((st, s) => (s.onBattle && st.systems[s.key] !== undefined ? s.onBattle(st, outcome) : st), state)
}

/* ───────────── Interfaz ───────────── */

/** Estado de interfaz que no se guarda (pestañas abiertas, borradores, batalla en curso…). */
export type UiContext = {
  /** Memoria por página; persiste mientras la app está abierta. */
  view: Record<string, unknown>
  year: number
  era: Era
  roll: () => number
}
export type PageResult = {
  state?: State
  toast?: { message: string; kind?: 'info' | 'ok' | 'error' }
  open?: { page: string; value?: string }
  close?: boolean
}
export type PageDef = {
  /** Id de la hoja. Las secciones del menú usan: map, army, academy, senate, diplomacy, trade, provinces, heroes. */
  id: string
  title: (state: State, value: string) => string
  render: (state: State, value: string, ui: UiContext) => string
  /** Prefijos de data-action que maneja esta página (p. ej. ['research-']). */
  prefixes?: string[]
  click?: (action: string, value: string, state: State, ui: UiContext, node: HTMLElement) => PageResult | undefined
  change?: (action: string, node: HTMLInputElement | HTMLSelectElement, state: State, ui: UiContext) => PageResult | undefined
  /** Para páginas con DOM vivo (mapa): se llama tras pintar; devuelve la limpieza. */
  mount?: (root: HTMLElement, state: State, value: string, ui: UiContext, done: (r: PageResult) => void) => (() => void) | void
}
const pages = new Map<string, PageDef>()
export const registerPage = (page: PageDef) => { pages.set(page.id, page) }
export const pageById = (id: string) => pages.get(id)
export const registeredPages = (): readonly PageDef[] => [...pages.values()]
export const pageForAction = (action: string) =>
  [...pages.values()].find(p => p.prefixes?.some(prefix => action.startsWith(prefix)))
