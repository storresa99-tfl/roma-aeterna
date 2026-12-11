import './campaign.css'
// Hojas de la campaña: hitos por época, puntuación, decisión de una cadena de transición y gloria/influencia.
// Solo pintan HTML; el estado y las acciones los gestiona src/systems/campaign.ts.
import { chains, goalsOfEra } from '../data/campaign'
import { eras, resources, type Stock } from '../data/rules'
import { eraText, resourceText, t } from '../data/text'
import { campaignUi as ui, chainText, honourText as ho } from '../data/text-campaign'
import { wt } from '../data/text-world'
import { campaignOf, campaignScore, claimedIn, eraAt, goalViews, type GoalView } from '../game/campaign'
import type { Reward } from '../data/campaign'
import type { Effects } from '../data/events'
import type { Era } from '../game/contracts'
import type { State } from '../game/types'
import { eraBanner } from './art'
import { bar, btn, num } from './format'
import { icon } from './icons'

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const eraSpan = (era: number) => `${t.monthless(eras[era])} – ${t.monthless(era + 1 < eras.length ? eras[era + 1] - 1 : 476)}`

/** Recompensa en fichas con pictograma: gloria, influencia y recursos. */
export function rewardChips(r: Reward) {
  const chip = (cls: string, symbol: Parameters<typeof icon>[0], n: number, label: string) =>
    `<span class="reward res ${cls}" title="${label}">${icon(symbol)}<b>+${num(n)}</b></span>`
  const out: string[] = []
  if (r.glory) out.push(chip('res-glory', 'glory', r.glory, ui.chips.glory))
  if (r.influence) out.push(chip('res-influence', 'influence', r.influence, ui.chips.influence))
  for (const res of resources) if (r.stock?.[res as keyof Stock]) out.push(chip(`res-${res}`, res, r.stock[res]!, resourceText[res]))
  return `<span class="rewards">${out.join('')}</span>`
}

function goalRow(g: GoalView) {
  const done = g.claimed !== undefined
  const pct = Math.round(g.ratio * 100)
  const progress = g.target > 1 ? `<small class="goal-count">${num(g.value)} / ${num(g.target)}</small>` : ''
  return `<li class="goal${done ? ' done' : g.ready ? ' ready' : ''}">
    <span class="goal-mark" aria-hidden="true">${icon(done ? 'check' : 'milestone')}</span>
    <span class="goal-body"><b>${esc(g.title)}</b><small>${esc(g.hint)}</small>
      ${done ? `<small class="goal-done">${ui.claimed} · ${t.monthless(g.claimed!)}</small>` : `<span class="goal-progress">${bar(pct, g.ready ? 'good' : '')}${progress}</span>`}
      ${rewardChips(g.def.reward)}</span></li>`
}

function chainBlock(state: State, era: number) {
  const slice = campaignOf(state)
  return chains.filter(c => c.era === era).map(chain => {
    const progress = slice.chains[chain.id]
    const pending = slice.pending.find(p => p.chain === chain.id)
    const label = pending ? ui.chainState.pending : progress ? ui.chainState[progress.state === 'running' ? 'running' : progress.state] : ui.chainState.waiting
    const decisions = slice.log.filter(d => d.chain === chain.id).map(d => chainText[chain.id]?.steps[d.step]?.options[d.option]?.[0]).filter(Boolean)
    return `<article class="card chain-card${pending ? ' ready' : ''}"><p class="chain-kicker">${ui.chain}</p>
      <h4>${esc(chainText[chain.id]?.name ?? chain.id)}</h4><p class="muted">${chainText[chain.id]?.era ?? ''} · <b>${label}</b></p>
      ${decisions.length ? `<ul class="chain-log">${decisions.map(d => `<li>${esc(d!)}</li>`).join('')}</ul>` : ''}
      ${pending ? btn(ui.decide, 'chain-open', `${pending.chain}/${pending.step}`, 'primary', 'scroll') : ''}</article>`
  }).join('')
}

export function scorePanel(state: State, final: boolean) {
  const score = campaignScore(state)
  const rows = score.lines.map(l => `<tr><th scope="row">${esc(wt.end.era[l.era])}</th><td>${l.stats.regions}</td><td>${num(l.stats.glory)}</td>
    <td>${l.stats.objectives}</td><td><b>${num(l.score.total)}</b></td></tr>`).join('')
  const parts = (Object.keys(score.total) as (keyof typeof score.total)[]).filter(k => k !== 'total')
    .map(k => `<div class="line"><dt>${wt.end.breakdown[k as keyof typeof wt.end.breakdown]}</dt><dd>${num(score.total[k])}</dd></div>`).join('')
  return `<article class="campaign-score ${final ? 'final' : ''}">
    <div class="campaign-banner" aria-hidden="true">${eraBanner(eraAt(state.year))}</div>
    <p class="event-kicker">${final ? ui.scoreTitle : ui.scoreLive} · ${t.monthless(state.year)}</p>
    <h3>${esc(wt.end.ranks[score.rank])}</h3>
    <p class="score-total"><b>${num(score.total.total)}</b> <span>${ui.total.toLowerCase()}</span> · ${ui.summary(score.goalsDone, score.goalsTotal)}</p>
    <h4>${ui.byEra}</h4>
    <div class="score-table-wrap"><table class="score-table"><thead><tr><th>${ui.era}</th><th title="${wt.end.breakdown.territory}">Reg.</th><th>${ui.chips.glory}</th><th>${ui.goalsDone}</th><th>Pts.</th></tr></thead><tbody>${rows}</tbody></table></div>
    <dl class="breakdown">${parts}</dl>
    <div class="map-actions">${final ? btn(ui.close, 'camp-score-close', '', 'primary') : btn(ui.open, 'camp-open', '', 'primary', 'campaign')}</div></article>`
}

export function campaignPanel(state: State, value: string, final = false) {
  if (value === 'score') return scorePanel(state, final)
  const slice = campaignOf(state)
  const current = eraAt(state.year)
  const era = value.startsWith('era:') ? Math.max(0, Math.min(eras.length - 1, Number(value.slice(4)) || 0)) : current
  const views = goalViews(state, slice)
  const done = views.filter(g => g.claimed !== undefined).length
  const tabs = eras.map((_, i) => {
    const total = goalsOfEra(i).length
    return `<button type="button" role="tab" class="${i === era ? 'active' : ''}" aria-selected="${i === era}" data-action="camp-open" data-value="era:${i}"
      ${i > current ? 'disabled' : ''}><span>${['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'][i]}</span><small>${claimedIn(slice, i)}/${total}</small></button>`
  }).join('')
  const list = views.filter(g => g.def.era === era)
  return `<section class="campaign">
    <div class="campaign-banner" aria-hidden="true">${eraBanner(era as Era)}</div>
    <div class="campaign-sum"><b>${ui.summary(done, views.length)}</b>${bar((done / views.length) * 100, 'red')}</div>
    <div class="tabs campaign-tabs" role="tablist" aria-label="${ui.era}">${tabs}</div>
    <header class="campaign-head"><h3>${esc(eraText[era])}</h3><p class="muted">${eraSpan(era)}</p></header>
    ${chainBlock(state, era)}
    <h4 class="campaign-sub">${ui.goals}</h4>
    <ul class="goals">${list.map(goalRow).join('')}</ul>
    <div class="map-actions">${btn(`${ui.score} · ${num(campaignScore(state, slice).total.total)}`, 'camp-open', 'score', 'quiet', 'star')}</div>
  </section>`
}

/* ───────────── Decisión de una cadena ───────────── */

export type StepView = {
  chain: string; step: string; year: number; era: Era; name: string; kicker: string; title: string; text: string
  options: { id: string; label: string; detail: string; effects: Effects; lines: { text: string; tone: string }[]; affordable: boolean }[]
  index: number; total: number
}
export function stepCard(view: StepView, art: string) {
  const options = view.options.map(o => `<button type="button" class="event-option" data-action="chain-choose" data-value="${view.chain}/${view.step}/${o.id}"${o.affordable ? '' : ' disabled'}>
    <span class="event-label">${esc(o.label)}</span><span class="event-detail">${esc(o.detail)}</span>
    <span class="event-effects">${o.lines.length ? o.lines.map(l => `<span class="${l.tone}">${esc(l.text)}</span>`).join('') : `<span class="neutral">${wt.effect.none}</span>`}</span>
    ${o.affordable ? '' : `<span class="event-warn">${ui.cantAfford}</span>`}</button>`).join('')
  return `<div class="event-art" aria-hidden="true">${art}</div>
    <article class="event event-historic campaign-step" data-era="${view.era}">
      <header class="event-head"><p class="event-kicker">${esc(view.name)} · ${ui.step(view.index, view.total)}</p><h3>${esc(view.title)}</h3><p class="event-kicker">${esc(view.kicker)}</p></header>
      <p class="event-text">${esc(view.text)}</p>
      <p class="event-prompt">${wt.event.choose}</p><div class="event-options">${options}</div></article>`
}

/* ───────────── Gloria e influencia ───────────── */

export type HonourView = { kind: 'glory' | 'influence'; glory: number; influence: number; income: number; heroCost: number; concession: number; year: string }
export function honourPanel(v: HonourView) {
  const tab = (id: 'glory' | 'influence', label: string) =>
    `<button type="button" role="tab" class="${v.kind === id ? 'active' : ''}" aria-selected="${v.kind === id}" data-action="honour-open" data-value="${id}">${icon(id)}<span>${label}</span></button>`
  const text = v.kind === 'glory' ? ho.glory : ho.influence
  const earn = v.kind === 'glory' ? ho.glory.earn : ho.influence.earn(v.income)
  const spend = v.kind === 'glory' ? ho.glory.spend(v.heroCost) : ho.influence.spend(v.concession)
  const value = v.kind === 'glory' ? v.glory : v.influence
  const go = v.kind === 'glory'
    ? `${btn(ho.openHeroes, 'honour-go', 'heroes', 'quiet', 'hero')}${btn(ho.openCampaign, 'honour-go', 'campaign', 'quiet', 'campaign')}`
    : `${btn(ho.openSenate, 'honour-go', 'senate', 'quiet', 'senate')}${btn(ho.openCampaign, 'honour-go', 'campaign', 'quiet', 'campaign')}`
  return `<section class="honour">
    <div class="tabs" role="tablist">${tab('glory', ho.glory.name)}${tab('influence', ho.influence.name)}</div>
    <div class="honour-now res-${v.kind}"><span class="honour-icon">${icon(v.kind)}</span><div><small>${ho.now} · ${v.year}</small><strong>${num(value)}</strong></div></div>
    <p>${text.what}</p>
    <h4>${ho.earn}</h4><ul class="honour-list">${earn.map(l => `<li>${l}</li>`).join('')}</ul>
    <h4>${ho.spend}</h4><ul class="honour-list">${spend.map(l => `<li>${l}</li>`).join('')}</ul>
    <div class="map-actions">${go}</div></section>`
}
