import { num } from '../data/numbers'
// Novedades del año: lista estructurada de lo que ha pasado (estilo avisos de fin de turno).
// Se guarda en `YearReport.news` (opcional: las partidas antiguas no la traen) y la pinta src/ui/news.ts.
import { buildingText, districtText, resourceText } from '../data/text'
import { rules, type Resource } from '../data/rules'
import type { BuildingKind } from '../data/buildings'
import type { District } from '../data/districts'
import type { Chronicle } from './contracts'
import type { Stop } from './types'

export type NewsKind =
  | 'construction' | 'soon' | 'unit' | 'army' | 'research' | 'district' | 'population' | 'hunger' | 'storage'
  | 'happiness' | 'revolt' | 'event' | 'enemy' | 'battle' | 'hero' | 'senate' | 'diplomacy' | 'trade' | 'province' | 'era'
export type NewsTone = 'good' | 'bad' | 'neutral'
export type NewsItem = {
  kind: NewsKind
  /** Id de icono de src/ui/icons.ts (se valida al pintar). */
  icon: string
  tone: NewsTone
  title: string
  detail?: string
  /** Página que se abre al tocar la tarjeta. */
  action?: { page: string; value?: string }
  /** Orden interno de las noticias de diplomacia (DIPLOMACIA.md §7): 0 peligro · 1 aviso · 2 decisión · 3 éxito · 4 mundo · 5 información. */
  rank?: number
}

const kindOk = new Set<string>(['construction', 'soon', 'unit', 'army', 'research', 'district', 'population', 'hunger', 'storage',
  'happiness', 'revolt', 'event', 'enemy', 'battle', 'hero', 'senate', 'diplomacy', 'trade', 'province', 'era'])

/** Lectura indulgente (guardados antiguos o recortados): descarta lo que no tenga forma de noticia. */
export function normalizeNews(value: unknown): NewsItem[] {
  if (!Array.isArray(value)) return []
  const out: NewsItem[] = []
  for (const v of value as Record<string, unknown>[]) {
    if (!v || typeof v !== 'object' || typeof v.title !== 'string' || typeof v.kind !== 'string') continue
    const action = v.action as { page?: unknown; value?: unknown } | undefined
    out.push({
      kind: kindOk.has(v.kind) ? v.kind as NewsKind : 'event',
      icon: typeof v.icon === 'string' ? v.icon : 'journal',
      tone: v.tone === 'good' || v.tone === 'bad' ? v.tone : 'neutral',
      title: v.title,
      ...(typeof v.rank === 'number' && v.rank >= 0 && v.rank <= 5 ? { rank: v.rank } : {}),
      ...(typeof v.detail === 'string' ? { detail: v.detail } : {}),
      ...(action && typeof action.page === 'string' ? { action: { page: action.page, ...(typeof action.value === 'string' ? { value: action.value } : {}) } } : {}),
    })
  }
  return out
}

/** Prioridad de aparición: 0 = lo más importante. */
/** Rango global de las noticias de diplomacia según su orden interno (el orden relativo se conserva). */
const diplomacyRank = [0, 1, 1, 2, 2, 5]
export function newsRank(item: NewsItem) {
  if (item.kind === 'diplomacy' && item.rank !== undefined) return diplomacyRank[item.rank] ?? 2
  if (item.kind === 'revolt' || item.kind === 'enemy' || item.kind === 'battle') return 0
  if (item.tone === 'bad') return 1
  if (item.kind === 'senate' || item.kind === 'diplomacy' || item.kind === 'hero' || item.kind === 'era' || item.kind === 'district' || item.kind === 'research') return 2
  if (item.kind === 'construction' || item.kind === 'unit') return 3
  if (item.kind === 'soon') return 6
  return item.tone === 'good' ? 4 : 5
}
export const sortNews = (items: readonly NewsItem[]) =>
  items.map((item, i) => ({ item, i })).sort((a, b) => newsRank(a.item) - newsRank(b.item) || a.i - b.i).map(x => x.item)

/* ───────────── Líneas de crónica de los sistemas ───────────── */

const bySource: Record<string, { kind: NewsKind; icon: string; page?: string; goodKind?: NewsKind }> = {
  world: { kind: 'enemy', icon: 'sword', page: 'map', goodKind: 'battle' },
  events: { kind: 'event', icon: 'scroll' },
  diplomacy: { kind: 'diplomacy', icon: 'diplomacy', page: 'diplomacy' },
  senate: { kind: 'senate', icon: 'senate', page: 'senate' },
  heroes: { kind: 'hero', icon: 'hero', page: 'heroes' },
  army: { kind: 'army', icon: 'army', page: 'army', goodKind: 'unit' },
  research: { kind: 'research', icon: 'research', page: 'academy' },
  trade: { kind: 'trade', icon: 'trade', page: 'trade' },
  subjects: { kind: 'province', icon: 'provinces', page: 'provinces' },
  strategy: { kind: 'diplomacy', icon: 'campaign', page: 'council' },
  campaign: { kind: 'era', icon: 'campaign', page: 'campaign' },
}

/** Convierte una línea de crónica en noticia según el sistema que la produjo. */
export function chronicleNews(source: string, line: Chronicle): NewsItem {
  const def = bySource[source] ?? { kind: 'event' as const, icon: 'scroll' }
  const tone = line.tone ?? 'neutral'
  let title = line.text
  let detail: string | undefined
  if (source === 'events') {
    // Los eventos llegan como «Título. Texto largo».
    const cut = line.text.indexOf('. ')
    if (cut > 0 && cut <= 64) { title = line.text.slice(0, cut); detail = line.text.slice(cut + 2) }
  }
  return {
    kind: tone === 'good' && def.goodKind ? def.goodKind : def.kind,
    icon: def.icon, tone, title, ...(detail ? { detail } : {}),
    ...(source === 'diplomacy' && typeof (line as { rank?: unknown }).rank === 'number' ? { rank: (line as unknown as { rank: number }).rank } : {}),
    ...(def.page ? { action: { page: def.page, ...(source === 'diplomacy' && line.faction ? { value: line.faction } : {}) } } : {}),
  }
}

/* ───────────── Lo que el motor sabe sin los sistemas ───────────── */

export type YearFacts = {
  /** Obras que han terminado este año. */
  finished: { id: number; kind: BuildingKind; level: number }[]
  /** Obras que terminan el año que viene. */
  soon: { id: number; kind: BuildingKind; level: number }[]
  stops: readonly Stop[]
  unlocked: readonly District[]
  population: number
  populationAfter: number
  housing: number
  granaryId?: number
  forumId?: number
  foodDeficit: boolean
  unmetWheat: number
  wasted: Record<Resource, number>
  happinessAfter: number
  plebs: number
  era?: string
}

const buildingName = (kind: BuildingKind) => (buildingText as Record<string, readonly string[]>)[kind]?.[0] ?? kind


export function yearNews(f: YearFacts): NewsItem[] {
  const out: NewsItem[] = []
  for (const w of f.finished)
    out.push({ kind: 'construction', icon: 'build', tone: 'good', title: `Obra terminada: ${buildingName(w.kind)}`,
      detail: `Ahora es de nivel ${w.level}.`, action: { page: 'building', value: String(w.id) } })
  for (const d of f.unlocked)
    out.push({ kind: 'district', icon: 'city', tone: 'good', title: `Nuevo barrio: ${districtText[d]}`,
      detail: 'Ya puedes edificar en él.', action: { page: 'overview' } })
  if (f.stops.some(s => s.kind === 'revolt'))
    out.push({ kind: 'revolt', icon: 'alert', tone: 'bad', title: 'Revuelta en la ciudad', detail: 'El pueblo exige una respuesta.', action: { page: 'revolt' } })
  if (f.foodDeficit)
    out.push({ kind: 'hunger', icon: 'wheat', tone: 'bad', title: 'Hambre en la ciudad',
      detail: f.unmetWheat > 0 ? `Faltan ${num(f.unmetWheat)} de trigo.` : 'No hay trigo para todos.', action: { page: 'metric', value: 'wheat' } })
  for (const s of f.stops) {
    if (s.kind === 'zero' && !(s.resource === 'wheat' && f.foodDeficit))
      out.push({ kind: 'storage', icon: s.resource, tone: 'bad', title: `Sin ${resourceText[s.resource].toLowerCase()}`,
        detail: 'Las reservas se han agotado.', action: { page: 'metric', value: s.resource } })
    if (s.kind === 'full')
      out.push({ kind: 'storage', icon: s.resource, tone: 'bad', title: `Almacén lleno: ${resourceText[s.resource].toLowerCase()}`,
        detail: `${f.wasted[s.resource] > 0 ? `Se pierden ${num(f.wasted[s.resource])}. ` : ''}${
          s.resource === 'wheat' ? f.granaryId ? 'Mejorar el Granero' : 'Construir un Granero' : 'Ampliar el almacén en el Foro'}. También puedes vender el excedente.`,
        action: (s.resource === 'wheat' ? f.granaryId : f.forumId) !== undefined
          ? { page: 'building', value: String(s.resource === 'wheat' ? f.granaryId : f.forumId) }
          : { page: 'catalog', value: s.resource === 'wheat' ? 'granary' : undefined } })
  }
  const change = f.population
  const before = f.populationAfter - change
  if (!f.foodDeficit) {
    if (change >= Math.max(5, Math.round(before * 0.04)))
      out.push({ kind: 'population', icon: 'people', tone: 'good', title: 'Crece la población', detail: `+${num(change)} habitantes (${num(f.populationAfter)} en total).`, action: { page: 'metric', value: 'population' } })
    else if (f.populationAfter >= f.housing && f.housing > 0)
      out.push({ kind: 'population', icon: 'house', tone: 'neutral', title: 'Faltan casas', detail: 'Mejora las casas. Para superar el nivel inicial necesitas el Foro de nivel 2.', action: { page: 'catalog' } })
  }
  if (change <= -Math.max(3, Math.round(before * 0.02)))
    out.push({ kind: 'population', icon: 'people', tone: 'bad', title: 'Baja la población', detail: `${num(change)} habitantes (${num(f.populationAfter)} en total).`, action: { page: 'metric', value: 'population' } })
  if (!f.stops.some(s => s.kind === 'revolt')) {
    if (f.plebs < rules.revoltThreshold + 15)
      out.push({ kind: 'happiness', icon: 'alert', tone: 'bad', title: 'Riesgo de revuelta', detail: 'La plebe está muy descontenta. Baja los impuestos o da trigo.', action: { page: 'taxes' } })
    else if (f.happinessAfter < 40)
      out.push({ kind: 'happiness', icon: 'happy', tone: 'bad', title: 'Felicidad baja', detail: `Los ciudadanos están al ${f.happinessAfter} %.`, action: { page: 'metric', value: 'happiness' } })
  }
  if (f.stops.some(s => s.kind === 'era') && f.era)
    out.push({ kind: 'era', icon: 'crown', tone: 'neutral', title: `Nueva época: ${f.era}`, action: { page: 'journal' } })
  for (const w of f.soon.slice(0, 3))
    out.push({ kind: 'soon', icon: 'hourglass', tone: 'neutral', title: `El año que viene: ${buildingName(w.kind)} nivel ${w.level}`,
      action: { page: 'building', value: String(w.id) } })
  return out
}
