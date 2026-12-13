import './news.css'
// «Novedades del año»: hoja de avisos al terminar el turno (estilo Total War). Página registrada `news`.
// El motor deja las noticias en `YearReport.news`; main.ts guarda en ui.view.news qué años mostrar.
import { t } from '../data/text'
import { quickLimit, quickPause, watches } from '../systems/quick-years'
import { normalizeNews, newsRank, sortNews, chronicleNews, type NewsItem } from '../game/news'
import type { State, Stop, YearReport } from '../game/types'
import { pageById, pendingDecisions, registerPage } from '../systems/registry'
import { delta, num, res, stopLabel } from './format'
import { icon, icons, type Icon } from './icons'

/** Paradas del avance y «ver todo»; el número de años va en el `value` de la hoja. */
export type NewsView = { count: number; stops: Stop[]; reason?: string; all?: boolean }

const VISIBLE = 8
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const safeIcon = (id: string) => icon((icons as string[]).includes(id) ? id as Icon : 'journal')
const builtin = new Set(['building', 'overview', 'metric', 'revolt', 'catalog', 'taxes', 'journal', 'more'])

/** Noticias de un año; si la entrada es antigua (sin `news`) se reconstruyen desde la crónica. */
export function newsOf(entry: YearReport): NewsItem[] {
  const own = normalizeNews(entry.news)
  if (own.length || entry.news) return own
  return sortNews((entry.chronicle ?? []).map(c => chronicleNews('', c)))
}

export function newsCard(item: NewsItem) {
  const tone = item.tone === 'good' || item.tone === 'bad' ? item.tone : 'neutral'
  const inner = `<span class="news-ico">${safeIcon(item.icon)}</span>
    <span class="news-body"><b>${esc(item.title)}</b>${item.detail ? `<small>${esc(item.detail)}</small>` : ''}</span>`
  if (!item.action) return `<li><div class="news-card ${tone}">${inner}</div></li>`
  const value = `${item.action.page}|${item.action.value ?? ''}`
  return `<li><button type="button" class="news-card ${tone}" data-action="news-go" data-value="${esc(value)}">${inner}<span class="news-go">${icon('chevron')}</span></button></li>`
}
export const newsList = (items: readonly NewsItem[]) => items.length ? `<ul class="news-list">${items.map(newsCard).join('')}</ul>` : ''
/** Lista de noticias para el diario (misma tarjeta que la hoja del turno). */
export const journalNews = (items: unknown) => newsList(normalizeNews(items))

const decisionIcon: Record<string, Icon> = {
  threat: 'sword', event: 'scroll', senate: 'senate', diplomacy: 'diplomacy', heroes: 'hero', ending: 'laurel', revolt: 'alert', battle: 'sword',
}
const decisionHint: Record<string, string> = {
  heroes: 'Un héroe se ofrece a Roma', senate: 'El Senado espera tu respuesta', diplomacy: 'Asunto diplomático', threat: 'Un enemigo está ante Roma',
  event: 'Decide cómo responder', revolt: 'Elige cómo calmar al pueblo', ending: 'Tu historia llega a su fin',
}
function decisions(state: State) {
  const list = pendingDecisions(state).map(d => ({ page: d.page, value: d.value ?? '', label: d.label }))
  if (state.revolt) list.unshift({ page: 'revolt', value: '', label: 'Revuelta en la ciudad' })
  return list
}
import {losses} from '../game/ledger'
import type {UiContext} from '../systems/registry'
function decisionHtml(state: State,ui?:UiContext) {
  const list = decisions(state)
  if (!list.length) return ''
  if(ui&&list.length===1&&['event','campaign-step'].includes(list[0].page)){
   const d=list[0],page=pageById(d.page)
   if(page)return '<h3>'+esc(page.title(state,d.value))+'</h3>'+page.render(state,d.value,ui)
  }
  return `<section class="news-block"><h3>${list.length === 1 ? 'Requiere tu decisión' : `Requieren tu decisión · ${num(list.length)}`}</h3>
    <ul class="news-list">${list.map(d => `<li><button type="button" class="news-card decision" data-action="news-go" data-value="${esc(`${d.page}|${d.value}`)}">
      <span class="news-ico">${icon(decisionIcon[d.page] ?? 'bell')}</span>
      <span class="news-body"><b>${esc(d.label)}</b><small>${decisionHint[d.page] ?? 'Toca para decidir'}</small></span><span class="news-go">${icon('chevron')}</span></button></li>`).join('')}</ul></section>`
}

const viewOf = (view: Record<string, unknown>, value = '1'): NewsView => ({ stops: [], ...(view.news as Partial<NewsView> | undefined), count: Math.max(1, Number(value) || 1) })
const entriesOf = (state: State, view: NewsView) => state.journal.slice(-Math.max(1, view.count))
const yearLabel = (y: number) => t.monthless(y)

function summary(entries: YearReport[]) {
  const sum = (pick: (e: YearReport) => number) => entries.reduce((n, e) => n + pick(e), 0)
  const chips = [res('coins', sum(e => e.delta.coins), { sign: true }), res('wheat', sum(e => e.delta.wheat), { sign: true }),
    `<span class="cost res res-people" title="${t.population}">${icon('people')}<b>${delta(sum(e => e.population))}</b></span>`]
  return `<div class="news-summary" aria-label="Balance">${chips.join('')}</div>`
}

export function newsTitle(state: State, view: NewsView) {
  const entries = entriesOf(state, view)
  if (!entries.length) return 'Novedades'
  return entries.length === 1 ? `Balance del ${yearLabel(entries[0].year)}` : `Novedades · ${t.turns(entries.length)}`
}

import {goal,chapter} from '../game/timeline'
import {summarySeason,queueNotice} from './season'
export function newsPanel(state: State, view: NewsView,ui?:UiContext) {
  const entries = entriesOf(state, view)
  const multi = entries.length > 1
  const works = multi ? entries.flatMap(entry => newsOf(entry).filter(item => item.kind === 'construction')) : []
  const worksHtml = works.length ? `<section class="news-block"><h3>Obras terminadas · ${num(works.length)}</h3>${newsList(works)}</section>` : ''
  const flat = entries.flatMap((entry, y) => newsOf(entry).filter(item => !multi || item.kind !== 'construction').map((item, i) => ({ item, y, i })))
  // Visibles: las VISIBLE más importantes (estables por año y orden); se pintan en orden cronológico.
  const order = flat.map((f, n) => ({ f, n })).sort((a, b) => newsRank(a.f.item) - newsRank(b.f.item) || a.n - b.n)
  const shown = new Set(view.all ? flat : order.slice(0, VISIBLE).map(o => o.f))
  const hidden = flat.length - shown.size
  const head = multi ? `<div class="notice news-stop"><strong>${yearLabel(entries[0].year)} → ${yearLabel(entries.at(-1)!.year)} · ${t.turns(entries.length)}</strong>
    ${view.stops.length ? `<ul class="events">${view.stops.map(s => `<li>${stopLabel(s)}</li>`).join('')}</ul>` : ''}</div>` : ''
  let body = ''
  if (!flat.length && !works.length) {
    body = `<p class="news-calm">${icon('olive')}<span>${multi ? 'Años tranquilos en Roma. Nada digno de mención.' : 'Un año tranquilo en Roma. Nada digno de mención.'}</span></p>`
  } else if (multi) {
    let quiet = 0
    for (const [y, entry] of entries.entries()) {
      const items = flat.filter(f => f.y === y && shown.has(f)).map(f => f.item)
      if (!items.length) { if (!flat.some(f => f.y === y)) quiet++; continue }
      body += `<section class="news-block"><h3>${yearLabel(entry.year)}</h3>${newsList(items)}</section>`
    }
    if (quiet) body += `<p class="news-quiet">${quiet === 1 ? '1 año sin novedades.' : `${num(quiet)} años sin novedades.`}</p>`
  } else body = newsList(flat.filter(f => shown.has(f)).map(f => f.item))
  const pause = view.reason && !(multi && view.stops.some(s => stopLabel(s) === view.reason)) ? `<p class="notice">Avance detenido · ${esc(view.reason)}</p>` : ''
  const quick = quickLimit(state) > 1 && !quickPause(state)
    ? `<button type="button" class="quiet" data-action="advance-quiet">Avanzar hasta ${quickLimit(state)} años</button>
       <p class="news-quiet">Se detiene ante decisiones, amenazas, crisis, hitos y obras o estudios terminados.</p>
       <details class="rome-watch"><summary>Avanzar hasta…</summary><p>Máximo ${state.fastLimit} años. Las decisiones, crisis, amenazas y riesgos críticos siempre detienen el avance. Las demás noticias quedan en el diario.</p>
       ${Object.entries(watches).map(([id,label])=>`<button type="button" class="quiet" data-action="advance-until" data-value="${id}">${label}</button>`).join('')}</details>`
    : ''
  return `${head}${pause}${losses(state)}${decisionHtml(state,ui)}${summarySeason(state)}${chapter(state.year)?'<p><b>Hito</b> · '+goal(state).label+' · '+t.monthless(goal(state).year)+'</p>':''}${queueNotice(state)}${body && decisions(state).length ? `<h3 class="news-sub">Novedades</h3>` : ''}${worksHtml}${body}
    ${hidden > 0 ? `<button type="button" class="quiet news-more" data-action="news-all">Ver todo (${flat.length})</button>` : ''}
    ${summary(entries)}
    <div class="button-row news-actions"><button type="button" class="primary" data-action="close">Seguir</button>
    <button type="button" data-action="journal">${icon('journal')}<span>${t.journal}</span></button></div>${quick}`
}
registerPage({
  id: 'news',
  prefixes: ['news-'],
  title: (state, value) => newsTitle(state, viewOf({}, value)),
  render: (state, value, ui) => newsPanel(state, viewOf(ui.view, value),ui),
  click: (action, value, state, ui) => {
    if (action === 'news-all') { ui.view.news = { ...(ui.view.news as object), all: true }; return {} }
    if (action !== 'news-go') return undefined
    const [page, ...rest] = value.split('|')
    const v = rest.join('|')
    if (page === 'building' && !state.buildings.some(b => String(b.id) === v)) return { open: { page: 'overview' } }
    if (builtin.has(page) || pageById(page)) return { open: { page, value: v } }
    return { open: { page: 'journal' } }
  },
})
