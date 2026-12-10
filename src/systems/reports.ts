// Sistema «reports»: bandeja de informes al estilo de Tribal Wars. Guarda los últimos 100 (batallas con bajas y botín,
// obras, tropas, investigación, diplomacia, comercio…) con su estado leído / no leído.
// Fuente: las noticias del diario (`YearReport.news`, src/game/news.ts), que `syncReports` copia tras cada año, y las batallas
// resueltas (`onBattle`), que aportan detalle. Página: 'reports' (lista con filtros y ficha de cada informe).
import { ord } from '../data/regions'
import type { Stock } from '../data/rules'
import { reportText as rt } from '../data/text-campaign'
import { regionName } from '../data/text-world'
import { chronicleNews, normalizeNews, type NewsItem, type NewsKind, type NewsTone } from '../game/news'
import type { State, YearReport } from '../game/types'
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
export const reportsOf = (state: State): ReportsState => ({ ...emptyReports(), ...(isObject(state.systems[REPORTS]) ? state.systems[REPORTS] as Partial<ReportsState> : {}) })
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
const trim = (items: Report[]) => items.sort((a, b) => b.id - a.id).slice(0, REPORTS_MAX)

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
      loot: o.loot ?? {}, tactic: d.tactic, playerForce: d.playerForce, enemyForce: d.enemyForce, ownLossPct: d.ownLossPct, enemyLossPct: d.enemyLossPct,
      playerLosses: d.playerLosses ?? {}, enemyLosses: d.enemyLosses ?? {},
    }
    const report: Report = {
      id: slice.nextId, year: state.year, kind: 'battle', tone: o.won ? 'good' : 'bad', icon: 'sword', read: false,
      title: rt.battle.title(o.won, region, o.kind), detail: `${rt.battle.result_[o.result]} · ${battle.enemy}`,
      action: { page: 'region', value: o.region }, battle, region: o.region,
    }
    return put(state, { ...slice, items: trim([report, ...slice.items]), nextId: slice.nextId + 1 })
  },
})

registerPage({
  id: 'reports',
  title: () => rt.title,
  prefixes: ['reports-'],
  render: (state, value, ui) => {
    const items = reportsOf(state).items
    const filter = String(ui.view.reportsFilter ?? 'all')
    const open = value.startsWith('r:') ? items.find(r => r.id === Number(value.slice(2))) : undefined
    return reportsPanel({ items, shown: filterReports(items, filter), filter, open, counts: Object.fromEntries(reportFilters.map(f => [f.id, filterReports(items, f.id).length])) })
  },
  click: (action, value, state, ui) => {
    switch (action) {
      case 'reports-list': return { open: { page: 'reports', value: '' } }
      case 'reports-filter': ui.view.reportsFilter = value; return { open: { page: 'reports', value: '' } }
      case 'reports-view': {
        const id = Number(value)
        return { state: setRead(state, [id], true), open: { page: 'reports', value: `r:${id}` } }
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
