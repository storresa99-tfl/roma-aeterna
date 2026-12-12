import './reports.css'
// Bandeja de informes: lista con filtros y ficha de cada informe (estilo Tribal Wars). Solo pinta HTML.
import { unitText, tacticText, routText } from '../data/text-army'
import { t } from '../data/text'
import { reportText as rt } from '../data/text-campaign'
import type { Report, ReportKind } from '../systems/reports'
import { btn, num, stockString } from './format'
import { icon, type Icon } from './icons'

export type ReportsView = {
  items: readonly Report[]
  shown: readonly Report[]
  filter: string
  open?: Report
  counts: Record<string, number>
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
export const reportIcons = {
  battle: 'reportBattle', build: 'reportBuild', unit: 'reportArmy', research: 'reportResearch',
  diplomacy: 'reportTreaty', trade: 'reportEconomy', city: 'reportCity', event: 'reportEvent', campaign: 'reportCampaign',
} satisfies Record<ReportKind, Icon>
const kindLabel = (r: Report) => rt.kind[r.kind] ?? r.kind
/** «×12 desde 120 a. C.» para los informes agrupados. */
const repeats = (r: Report) => (r.count ?? 1) > 1 ? `×${num(r.count ?? 1)}${r.firstYear !== undefined && r.firstYear !== r.year ? ` desde ${t.monthless(r.firstYear)}` : ''}` : ''

function row(r: Report) {
  return `<li><button type="button" class="report-row ${r.tone}${r.read ? ' read' : ''}" data-action="reports-view" data-value="${r.id}">
    <span class="report-ico">${icon(reportIcons[r.kind])}</span>
    <span class="report-body"><b>${esc(r.title)}</b><small>${t.monthless(r.year)} · ${kindLabel(r)}</small></span>
    ${repeats(r) ? `<span class="report-count">${repeats(r)}</span>` : ''}${r.read ? '' : `<i class="report-dot" aria-label="Sin leer"></i>`}<span class="report-go">${icon('chevron')}</span></button></li>`
}

const unitList = (losses: Record<string, number>) => {
  const entries = Object.entries(losses).filter(([, n]) => n > 0)
  return entries.length ? `<ul class="report-units">${entries.map(([id, n]) => `<li><span>${esc(unitText[id]?.[0] ?? id)}</span><b>${num(n)}</b></li>`).join('')}</ul>` : `<p class="muted">${rt.battle.none}</p>`
}

function battleBlock(r: Report) {
  const b = r.battle!
  const rows: [string, string][] = [
    [rt.battle.region, `${b.region} · ${b.kind === 'attack' ? rt.battle.kindAttack : rt.battle.kindDefend}`],
    [rt.battle.enemy, b.enemy],
    [rt.battle.result, rt.battle.result_[b.result]],
  ]
  if (b.playerForce !== undefined && b.enemyForce !== undefined) rows.push([rt.battle.forces, rt.battle.vs(Math.round(b.playerForce), Math.round(b.enemyForce))])
  if (b.tactic) rows.push([rt.battle.tactic, tacticText[b.tactic as keyof typeof tacticText]?.[0] ?? b.tactic])
  if (b.general) rows.push([rt.battle.general, `${b.general}${b.fate ? ` · ${rt.battle.fate[b.fate] ?? b.fate}` : ''}`])
  const pct = (n?: number) => (n === undefined ? '' : ` · ${rt.battle.lossPct(Math.round(n))}`)
  return `<dl class="breakdown">${rows.map(([k, v]) => `<div class="line"><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
    ${b.rounds?.length ? `<ol class="report-rounds">${b.rounds.map(round => `<li>${esc(round)}</li>`).join('')}</ol>` : ''}
    ${b.rout ? `<p class="report-text">${esc(routText(b.rout))}</p>` : ''}
    <div class="report-cols">
      <section><h4>${rt.battle.own}${pct(b.ownLossPct)}</h4>${unitList(b.playerLosses)}</section>
      <section><h4>${rt.battle.foe}${pct(b.enemyLossPct)}</h4>${unitList(b.enemyLosses)}</section>
    </div>
    <h4>${rt.battle.loot}</h4><div class="costs">${stockString(b.loot)}</div>
    ${b.prisoners ? `<h4>Prisioneros · ${num(b.prisoners)}</h4>
      ${b.prisonerDecision ? `<p>${b.prisonerDecision === 'ransom' ? 'Rescate cobrado.' : 'Asignados a trabajos forzados.'}</p>`
        : `<div class="button-row">${btn(`Cobrar ${num(b.prisoners * 3)} denarios`, 'reports-reward', `${r.id}:ransom`, 'quiet', 'coins')}
          ${btn('Esclavizar', 'reports-reward', `${r.id}:work`, 'quiet', 'wall')}</div>`}` : ''}
    ${b.triumph === 'pending' ? `<div class="button-row">${btn(`Celebrar el triunfo · ${num(Math.max(50, Math.round((b.enemyForce ?? 0) / 8)))} denarios`,
      'reports-reward', `${r.id}:triumph`, 'quiet', 'eagle')}</div>` : b.triumph === 'held' ? '<p>Triunfo celebrado en Roma.</p>' : ''}`
}

function card(r: Report) {
  const go = r.action ? `<button type="button" class="primary" data-action="reports-go" data-value="${esc(`${r.action.page}|${r.action.value ?? ''}`)}">${icon('arrow')}<span>${rt.goto}</span></button>` : ''
  return `<article class="report-card ${r.tone}">
    <header class="report-head"><span class="report-ico big">${icon(reportIcons[r.kind])}</span>
      <div><p class="event-kicker">${kindLabel(r)} · ${t.monthless(r.year)}${repeats(r) ? ` · ${repeats(r)}` : ''}</p><h3>${esc(r.title)}</h3></div></header>
    ${r.battle ? battleBlock(r) : r.detail ? `<p class="report-text">${esc(r.detail)}</p>` : ''}
    <div class="button-row report-actions">${go}
      ${r.battle?.playerForce !== undefined ? `<button type="button" class="quiet" data-action="reports-replay" data-value="${r.id}">${icon('reportBattle')}<span>Repetir el choque</span></button>` : ''}
      <button type="button" data-action="reports-toggle" data-value="${r.id}">${r.read ? rt.markUnread : rt.markRead}</button>
      <button type="button" class="quiet" data-action="reports-list" data-value="">${rt.back}</button></div></article>`
}

export function reportsPanel(v: ReportsView) {
  if (v.open) return card(v.open)
  const unread = v.counts.unread ?? 0
  const filters = Object.keys(rt.filters).filter(id => id === 'all' || id === 'unread' || (v.counts[id] ?? 0) > 0 || id === v.filter).map(id =>
    `<button type="button" role="tab" class="${id === v.filter ? 'active' : ''}" aria-selected="${id === v.filter}" data-action="reports-filter" data-value="${id}">${rt.filters[id]}${(v.counts[id] ?? 0) ? `<small>${v.counts[id]}</small>` : ''}</button>`).join('')
  if (!v.items.length) return `<p class="news-calm">${icon('scroll')}<span>${rt.empty}</span></p>`
  return `<section class="reports">
    <div class="reports-bar"><span>${unread ? rt.unread(unread) : rt.allRead}</span>
      ${unread ? `<button type="button" class="quiet" data-action="reports-all">${rt.markAll}</button>` : ''}</div>
    <div class="tabs report-filters" role="tablist">${filters}</div>
    ${v.shown.length ? `<ul class="report-list">${v.shown.map(row).join('')}</ul>` : `<p class="news-quiet">${rt.emptyFilter}</p>`}</section>`
}
