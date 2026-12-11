// Sistema «reports»: bandeja de informes al estilo de Tribal Wars. Guarda los últimos 100 (batallas con bajas y botín,
// obras, tropas, investigación, diplomacia, comercio…) con su estado leído / no leído.
// Fuente: las noticias del diario (`YearReport.news`, src/game/news.ts), que `syncReports` copia tras cada año, y las batallas
// resueltas (`onBattle`), que aportan detalle. Página: 'reports' (lista con filtros y ficha de cada informe).
import { storageCaps } from '../game/city'
import { num } from '../data/numbers'
import { applyEventEffects } from './world'
import { ord, regions } from '../data/regions'
import type { Stock } from '../data/rules'
import { reportText as rt } from '../data/text-campaign'
import { regionName } from '../data/text-world'
import { chronicleNews, normalizeNews, type NewsItem, type NewsKind, type NewsTone } from '../game/news'
import type { Rout } from '../game/combat'
import type { Terrain } from '../game/contracts'
import type { State, YearReport } from '../game/types'
import { CLASH_MS, clashScreen, playClash } from '../ui/battle-panel'
import { reportsPanel } from '../ui/reports-panel'
import { registerPage, registerSystem, withSlice } from './registry'

export const REPORTS = 'reports'
export const REPORTS_MAX = 100

export type ReportKind = 'battle' | 'build' | 'unit' | 'research' | 'diplomacy' | 'trade' | 'city' | 'event' | 'campaign'
export type BattleDetails = {
  kind: 'attack' | 'defend'
  region: string
  enemy: string
  result: 'crushing' | 'victory' | 'defeat' | 'disaster'
  won: boolean
  general?: string
  fate?: string
  loot: Partial<Stock>
  tactic?: string
  playerForce?: number
  enemyForce?: number
  ownLossPct?: number
  enemyLossPct?: number
  terrain?: Terrain
  naval?: boolean
  rout?: Rout
  prisoners?: number
  prisonerDecision?: 'ransom' | 'work'
  triumph?: 'pending' | 'held'
  rounds?: string[]
  playerLosses: Record<string, number>
  enemyLosses: Record<string, number>
}
export type Report = {
  id: number
  year: number
  kind: ReportKind
  tone: NewsTone
  icon: string
  title: string
  detail?: string
  action?: { page: string; value?: string }
  read: boolean
  battle?: BattleDetails
  /** Id de región de un informe de batalla (para no repetir la noticia del diario). */
  region?: string
  /** Veces que se ha repetido (informes agrupados: «Almacén lleno», «Umbría resiste»…). Sin dato = 1. */
  count?: number
  /** Año del primero de los informes agrupados. */
  firstYear?: number
}
export type ReportsState = { items: Report[]; nextId: number; lastYear: number | null }

/** Tipo de informe de cada noticia. `undefined`: no genera informe (avisos del año que viene). */
export function reportKindOf(kind: NewsKind): ReportKind | undefined {
  switch (kind) {
    case 'construction': case 'district': return 'build'
    case 'unit': case 'army': case 'hero': return 'unit'
    case 'research': return 'research'
    case 'diplomacy': return 'diplomacy'
    case 'trade': return 'trade'
    case 'battle': case 'enemy': return 'battle'
    case 'population': case 'hunger': case 'storage': case 'happiness': case 'revolt': return 'city'
    case 'era': return 'campaign'
    case 'soon': return undefined
    default: return 'event'
  }
}
/** Filtros de la bandeja y los tipos que reúne cada uno. */
export const reportFilters: readonly { id: string; kinds?: readonly ReportKind[] }[] = [
  { id: 'all' }, { id: 'unread' }, { id: 'battle', kinds: ['battle'] }, { id: 'build', kinds: ['build'] }, { id: 'unit', kinds: ['unit'] },
  { id: 'research', kinds: ['research'] }, { id: 'diplomacy', kinds: ['diplomacy'] }, { id: 'trade', kinds: ['trade'] },
  { id: 'city', kinds: ['city'] }, { id: 'event', kinds: ['event', 'campaign'] },
]
export function filterReports(items: readonly Report[], filter: string) {
  if (filter === 'unread') return items.filter(r => !r.read)
  const kinds = reportFilters.find(f => f.id === filter)?.kinds
  return kinds ? items.filter(r => kinds.includes(r.kind)) : [...items]
}

const isObject = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v)
export const emptyReports = (): ReportsState => ({ items: [], nextId: 1, lastYear: null })
export function validateReports(value: unknown): boolean {
  return isObject(value) && Array.isArray(value.items) && typeof value.nextId === 'number'
    && (value.lastYear === null || typeof value.lastYear === 'number') && value.items.length <= REPORTS_MAX + 20
}
/**
 * Agrupa los informes repetidos (mismo tipo y mismo título; las cifras van en el detalle, no en el título) en uno solo con su contador, para que la
 * insignia de no leídos siga siendo útil. Va de lo más nuevo a lo más viejo: el grupo conserva el texto y el año más recientes y
 * queda leído si alguna vez se leyó (una repetición no vuelve a avisar). No agrupa batallas con una decisión por tomar.
 */
export const reportKey = (r: Report) => `${r.kind}|${r.title.toLowerCase()}`
const pending = (r: Report) => !!r.battle && (r.battle.triumph === 'pending' || (!!r.battle.prisoners && !r.battle.prisonerDecision))
export function groupReports(items: readonly Report[]): Report[] {
  const sorted = [...items].sort((a, b) => b.id - a.id)
  const heads = new Map<string, Report>()
  const out: Report[] = []
  for (const item of sorted) {
    const key = reportKey(item)
    const head = pending(item) ? undefined : heads.get(key)
    if (!head) {
      const copy = { ...item }
      out.push(copy)
      if (!pending(item)) heads.set(key, copy)
      continue
    }
    head.count = (head.count ?? 1) + (item.count ?? 1)
    head.firstYear = Math.min(item.firstYear ?? item.year, head.firstYear ?? head.year)
    head.read = head.read || item.read
  }
  return out
}
export const reportsOf = (state: State): ReportsState => {
  const raw: ReportsState = { ...emptyReports(), ...(isObject(state.systems[REPORTS]) ? state.systems[REPORTS] as Partial<ReportsState> : {}) }
  return { ...raw, items: groupReports(raw.items) }
}
export const unreadCount = (state: State) => reportsOf(state).items.filter(r => !r.read).length
const put = (state: State, slice: ReportsState) => withSlice(state, REPORTS, slice)

const newsOfEntry = (entry: YearReport): NewsItem[] =>
  entry.news ? normalizeNews(entry.news) : (entry.chronicle ?? []).map(line => chronicleNews('', line))

/** Crea informes a partir de las noticias de un año. */
function fromEntry(entry: YearReport, first: number, known: readonly Report[]): Report[] {
  const out: Report[] = []
  for (const item of newsOfEntry(entry)) {
    const kind = reportKindOf(item.kind)
    if (!kind) continue
    // La batalla ya tiene su informe detallado: no se repite la línea del diario.
    if (kind === 'battle' && known.some(r => r.battle && r.year === entry.year && item.title.includes(r.battle.region))) continue
    out.push({
      id: 0, year: entry.year, kind, tone: item.tone, icon: item.icon, title: item.title, read: false,
      ...(item.detail ? { detail: item.detail } : {}), ...(item.action ? { action: item.action } : {}),
    })
  }
  // La lista va de lo más nuevo a lo más viejo: la noticia más importante del año recibe el número más alto y sale arriba.
  return out.map((r, i) => ({ ...r, id: first + out.length - 1 - i }))
}
/** Añade un informe suelto (algo que ocurre entre dos años, como una decisión de la campaña). */
export function addReport(state: State, report: Omit<Report, 'id' | 'read' | 'year'> & { year?: number }): State {
  const slice = reportsOf(state)
  const item: Report = { ...report, id: slice.nextId, year: report.year ?? state.year, read: false }
  return put(state, { ...slice, items: trim([item, ...slice.items]), nextId: slice.nextId + 1 })
}
const trim = (items: Report[]) => groupReports(items).slice(0, REPORTS_MAX)

/** Copia al buzón las noticias de los años nuevos del diario. Idempotente. */
export function syncReports(state: State): State {
  const slice = reportsOf(state)
  const last = state.journal.at(-1)
  if (!last) return state
  const fresh = state.journal.filter(e => slice.lastYear === null || ord(e.year) > ord(slice.lastYear))
  if (!fresh.length) return state
  let nextId = slice.nextId
  const added: Report[] = []
  for (const entry of fresh) {
    const reports = fromEntry(entry, nextId, [...slice.items, ...added])
    nextId += reports.length
    // Si entran de golpe más de tres años (un buzón vacío ante un diario largo), llegan ya leídos.
    added.push(...reports.map(r => (fresh.length > 3 && slice.lastYear === null ? { ...r, read: true } : r)))
  }
  return put(state, { items: trim([...added, ...slice.items]), nextId, lastYear: last.year })
}

export function setRead(state: State, ids: readonly number[] | 'all', read: boolean): State {
  const slice = reportsOf(state)
  const items = slice.items.map(r => (ids === 'all' || ids.includes(r.id) ? { ...r, read } : r))
  return put(state, { ...slice, items })
}

/* ───────────── Registro ───────────── */

registerSystem({
  key: REPORTS,
  order: 995,
  // Una partida con diario (guardado antiguo) empieza con sus años ya vistos: solo cuentan los siguientes.
  init: state => ({ ...emptyReports(), lastYear: state.journal.at(-1)?.year ?? null }),
  validate: validateReports,
  onBattle: (state, o) => {
    const slice = reportsOf(state)
    const d = o.details ?? {}
    const region = regionName(o.region)
    const battle: BattleDetails = {
      kind: o.kind, region, enemy: o.enemy.name ?? '—', result: o.result, won: o.won, general: o.general, fate: o.generalFate,
      terrain: o.naval ? 'coast' : regions[o.region].terrain, naval: o.naval,
      loot: o.loot ?? {}, tactic: d.tactic, playerForce: d.playerForce, enemyForce: d.enemyForce, ownLossPct: d.ownLossPct, enemyLossPct: d.enemyLossPct,
      playerLosses: d.playerLosses ?? {}, enemyLosses: d.enemyLosses ?? {}, rout: d.rout, rounds: d.rounds,
      prisoners: d.prisoners || undefined, triumph: o.result === 'crushing' && (d.enemyForce ?? 0) >= 450 && !o.naval ? 'pending' : undefined,
    }
    const report: Report = {
      id: slice.nextId, year: state.year, kind: 'battle', tone: o.won ? 'good' : 'bad', icon: 'sword', read: false,
      title: rt.battle.title(o.won, region, o.kind), detail: `${rt.battle.result_[o.result]} · ${battle.enemy}`,
      action: { page: 'region', value: o.region }, battle, region: o.region,
    }
    return put(state, { ...slice, items: trim([report, ...slice.items]), nextId: slice.nextId + 1 })
  },
})

export function resolveWarReward(state: State, id: number, decision: string) {
  const box = reportsOf(state)
  const report = box.items.find(item => item.id === id)
  const battle = report?.battle
  if (!report || !battle || !battle.won) return
  const cost = Math.max(50, Math.round((battle.enemyForce ?? 0) / 8))
  const prisonerCount = battle.prisoners ?? 0
  let next = state
  let details: BattleDetails
  let title: string
  let detail: string
  if (decision === 'triumph' && battle.triumph === 'pending') {
    if (state.stock.coins < cost) return { error: `El desfile requiere ${num(cost)} denarios.` }
    next = { ...applyEventEffects(state, { happiness: 4 }, 'Triunfo de Roma'), glory: state.glory + 12,
      stock: { ...state.stock, coins: state.stock.coins - cost } }
    details = { ...battle, triumph: 'held' }
    title = 'Triunfo en Roma'
    detail = `Los estandartes y trofeos de ${battle.region} desfilan por el Foro. Roma gana 12 de Gloria.`
  } else if ((decision === 'ransom' || decision === 'work') && prisonerCount > 0 && !battle.prisonerDecision) {
    details = { ...battle, prisonerDecision: decision }
    title = 'Decisión sobre los prisioneros'
    if (decision === 'ransom') {
      const room = Math.max(0, storageCaps(state).coins - state.stock.coins)
      const reward = prisonerCount * 3
      if (reward > room) return { error: 'Amplía el almacén para cobrar todo el rescate.' }
      next = { ...state, stock: { ...state.stock, coins: state.stock.coins + reward } }
      detail = `${num(prisonerCount)} prisioneros regresan a su pueblo. Roma cobra ${num(reward)} denarios.`
    } else {
      const boost = Math.min(0.18, prisonerCount / 220)
      next = applyEventEffects(state, { mods: [{ years: 5, mods: { 'production.stone': boost, 'production.wood': boost } }] }, 'Trabajos forzados')
      detail = `${num(prisonerCount)} prisioneros son esclavizados. Aumenta la producción de piedra y madera durante cinco años.`
    }
  } else {
    return
  }
  next = put(next, { ...box, items: box.items.map(item => item.id === report.id ? { ...item, battle: details } : item) })
  return { state: addReport(next, { kind: 'battle', tone: 'neutral', icon: 'reportBattle', title, detail, action: { page: 'reports', value: `r:${id}` } }) }
}

registerPage({
  id: 'reports',
  title: () => rt.title,
  prefixes: ['reports-'],
  render: (state, value, ui) => {
    const items = reportsOf(state).items
    const filter = String(ui.view.reportsFilter ?? 'all')
    const open = value.startsWith('r:') ? items.find(r => r.id === Number(value.slice(2))) : undefined
    const replay = value.startsWith('replay:') ? items.find(r => r.id === Number(value.slice(7))) : undefined
    if (replay?.battle && replay.battle.playerForce !== undefined) {
      const battle = replay.battle
      const losses = (units: Record<string, number>) => Object.values(units).reduce((sum, n) => sum + n, 0)
      return clashScreen(battle.terrain ?? 'plain', battle.won, losses(battle.playerLosses), losses(battle.enemyLosses), battle.naval, replay.id)
    }
    return reportsPanel({ items, shown: filterReports(items, filter), filter, open, counts: Object.fromEntries(reportFilters.map(f => [f.id, filterReports(items, f.id).length])) })
  },
  mount: (root, _state, value, _ui, done) => {
    if (!value.startsWith('replay:') || !root.querySelector('.war-clash')) return
    const stop = playClash(root)
    const timer = setTimeout(() => done({ open: { page: 'reports', value: `r:${value.slice(7)}` } }), CLASH_MS + 450)
    return () => { clearTimeout(timer); stop() }
  },
  click: (action, value, state, ui) => {
    switch (action) {
      case 'reports-list': return { open: { page: 'reports', value: '' } }
      case 'reports-filter': ui.view.reportsFilter = value; return { open: { page: 'reports', value: '' } }
      case 'reports-view': {
        const id = Number(value)
        return { state: setRead(state, [id], true), open: { page: 'reports', value: `r:${id}` } }
      }
      case 'reports-reward': {
        const [raw, decision] = value.split(':')
        const id = Number(raw)
        const result = resolveWarReward(state, id, decision)
        if (!result) return
        if ('error' in result && result.error) return { toast: { message: result.error, kind: 'error' } }
        return { state: result.state, open: { page: 'reports', value: `r:${id}` } }
      }
      case 'reports-replay': {
        const item = reportsOf(state).items.find(r => r.id === Number(value))
        if (item?.battle?.playerForce !== undefined) return { open: { page: 'reports', value: `replay:${item.id}` } }
        return
      }
      case 'reports-toggle': {
        const item = reportsOf(state).items.find(r => r.id === Number(value))
        return item ? { state: setRead(state, [item.id], !item.read) } : undefined
      }
      case 'reports-all': return { state: setRead(state, 'all', true) }
      case 'reports-go': {
        const [page, ...rest] = value.split('|')
        return { open: { page, value: rest.join('|') } }
      }
      default: return undefined
    }
  },
})
