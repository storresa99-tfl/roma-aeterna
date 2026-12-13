import { num } from './format'
import { laws, type Law } from '../data/laws'
import { rulerTitles, succession, type HeirKind } from '../data/heroes'
import { missions, responses, rivals as rivalDefs, senateRules, type RivalResponse } from '../data/politics'
import { dipText, goalText, uiText, yearLabel } from '../data/text-politics'
import type { Era } from '../game/contracts'
import {
  donative, designateHeir, factionsOf, lawStatus, missionProgress, proposeLaw, respondRival, spendToPass, voteForecast,
  type Facts, type SenateResult, type SenateState,
} from '../game/senate'
import { portrait as artPortrait } from './art'
import { act, esc, meter } from './heroes-panel'

const T = uiText.senate
export type SenateEnv = { era: Era; year: number; facts: Facts; coins: number; roll: () => number
  /** Pestaña abierta: 'state' | 'laws' | 'rivals' | 'ruler'. Sin ella se muestran todas las secciones. */
  tab?: string }

function lawCard(s: SenateState, law: Law, env: SenateEnv) {
  const status = lawStatus(s, law.id, env.year)
  const f = voteForecast(s, law.id, env.era)
  const extra = spendToPass(s, law.id, env.era)
  const stat = status === 'ok' ? '' : `<p class="blocked">${T.status[status] ?? ''}</p>`
  const poor = s.influence < law.cost
  const buttons = status !== 'ok' ? '' : `<div class="button-row">${act(`${T.propose} · ${T.cost(law.cost)}`, 'senate-propose', `${law.id}/0`, 'primary', poor)}
    ${extra > 0 && Number.isFinite(extra) ? act(`${T.proposeSpend(extra)}`, 'senate-propose', `${law.id}/${extra}`, 'quiet', s.influence < law.cost + extra) : ''}</div>`
  return `<article class="card law ${status}"><h3>${law.name}</h3><p>${law.text}</p>
    <p class="muted">${yearLabel(law.from)}${law.uncertain ? ` · ${T.uncertain}` : ''}</p>
    ${status === 'ok' ? `<p>${T.forecast(Math.round(f.yes * 100))} · ${T.needed(Math.round(f.needed * 100))} · ${T.chance(Math.round(f.chance * 100))}</p>${meter(f.yes * 100, false, T.forecast(Math.round(f.yes * 100)))}` : ''}
    ${stat}${buttons}</article>`
}

function rivalCard(s: SenateState, id: string, env: SenateEnv) {
  const r = s.rivals.find(x => x.id === id)!
  const d = rivalDefs.find(x => x.id === id)!
  const threat = s.threats.find(t => t.rival === id)
  const status = r.status === 'away' ? `<p class="muted">${T.away}</p>` : r.status === 'allied' ? `<p class="muted">${T.allied}</p>` : ''
  const options = (Object.keys(responses) as RivalResponse[]).filter(k => responses[k].eras.includes(env.era)).map(k =>
    act(`${uiText.responseName[k]} · ${num(responses[k].cost)}`, 'senate-respond', `${id}/${k}`, 'quiet', s.influence < responses[k].cost)).join('')
  return `<article class="card rival ${threat ? 'alert' : ''}"><header class="who"><span class="ptw">${artPortrait('rival', { variant: id.length })}</span><h3>${d.name}${d.uncertain ? ' *' : ''}</h3></header><p>${d.text}</p>
    <p class="muted">${T.power}: ${num(Math.round(r.power))}</p>${meter(r.power, false, T.power)}${status}
    ${threat ? `<p class="blocked"><strong>${T.threat}:</strong> ${d.name} ${uiText.threatText[threat.action]} ${T.answerBy(threat.deadline)}</p>` : ''}
    ${r.status === 'active' ? `<div class="button-row responses">${options}</div>` : ''}</article>`
}

function succession_(s: SenateState, env: SenateEnv) {
  const heirs = (Object.keys(succession.heirs) as HeirKind[]).map(k =>
    act(`${uiText.heirKind[k]} · ${succession.heirs[k].cost}`, 'senate-heir', k, 'quiet', s.influence < succession.heirs[k].cost, esc(succession.heirs[k].text))).join('')
  const guard = 'pretorianos' in s.sympathy || 'ejercito' in s.sympathy
  const gifts = [100, 300].map(n => act(T.donativeBtn(n), 'senate-donative', String(n), 'quiet', env.coins < n)).join('')
  return `<section><h2>${T.ruler}</h2><article class="card"><p>${T.age(s.ruler.age)}${s.ruler.crisis ? ` · ${T.crisis(s.ruler.crisis)}` : ''}</p>
    <p>${T.heir}: ${s.ruler.heir ? uiText.heirKind[s.ruler.heir] : T.noHeir}</p>
    ${s.ruler.heir ? '' : `<div class="button-row">${heirs}</div>`}
    ${guard ? `<h3>${T.donative}</h3><div class="button-row">${gifts}</div>` : ''}</article></section>`
}

export function senatePanel(s: SenateState, env: SenateEnv): string {
  const income = senateRules.incomeByEra[env.era]
  const mood = (n: number) => n >= 40 ? T.mood.ally : n >= 15 ? T.mood.good : n > -15 ? T.mood.neutral : n > -40 ? T.mood.wary : T.mood.hostile
  const bars = factionsOf(env.era).map(id => { const v = Math.round(s.sympathy[id] ?? 0)
    return `<li><div class="row"><span>${uiText.faction[id]}</span><strong>${v > 0 ? '+' : ''}${num(v)} · ${mood(v)}</strong></div>${meter(v, true, uiText.faction[id])}</li>` }).join('')
  const m = s.mission
  const def = m && missions.find(x => x.id === m.id)
  const mission = m && def ? `<article class="card mission"><h3>${goalText(m.goal)}</h3><p>${T.deadline(m.deadline)}</p>
      ${meter(100 * missionProgress(m.goal, env.facts), false, T.progress)}
      <p class="muted">${T.reward}: +${num(def.reward.influence)} influencia · +${num(def.reward.glory)} gloria · +${num(def.reward.coins)} denarios. ${T.penalty}: −${num(def.penalty.influence)} influencia.</p></article>`
    : `<p class="muted">${T.noMission}</p>`
  const open = laws.filter(l => l.from <= env.year && lawStatus(s, l.id, env.year) !== 'enacted' && lawStatus(s,l.id,env.year)!=='expired')
  const done = s.laws.map(l => laws.find(x => x.id === l.id)!.name)
  const live = s.rivals.filter(r => r.status !== 'gone').map(r => rivalCard(s, r.id, env)).join('')
  const head = `<header class="panel-head"><h2>${T.title} · ${rulerTitles[env.era].title}</h2>
      <p>${T.influence}: <strong>${num(Math.floor(s.influence))}</strong> <small class="muted">${T.income(income)}</small></p></header>`
  const parts: Record<string, string> = {
    state: `${env.era === 0 ? `<p class="notice">${T.monarchy}</p>` : ''}<section><h2>${T.factions}</h2><p class="muted">${T.factionsHint}</p><ul class="factions">${bars}</ul></section>
    <section><h2>${T.mission}</h2>${mission}</section>`,
    laws: `<section><h2>${T.laws}</h2>${open.map(l => lawCard(s, l, env)).join('') || ''}
      ${done.length ? `<p class="muted">${T.enacted}: ${done.join(' · ')}</p>` : !open.length ? `<p class="notice">${env.era === 0
        ? T.noLawsYet : 'No hay nuevas leyes disponibles en este año.'}</p>` : ''}</section>`,
    rivals: `<section><h2>${T.rivals}</h2>${live || `<p class="muted">${T.noRivals}</p>`}</section>`,
    ruler: env.era >= succession.fromEra ? succession_(s, env) : '',
  }
  const tabs = Object.keys(parts).filter(k => parts[k])
  const tab = env.tab && tabs.includes(env.tab) ? env.tab : env.tab ? 'state' : undefined
  const alerts = (k: string) => k === 'rivals' && s.threats.length ? ' •' : k === 'state' && s.mission ? ' •' : ''
  const bar = env.tab === undefined ? '' : `<nav class="tabs" aria-label="${T.title}">${tabs.map(k =>
    act(`${T.tabs[k]}${alerts(k)}`, 'senate-tab', k, k === tab ? 'primary tab' : 'quiet tab')).join('')}</nav>`
  const body = tab ? parts[tab] : tabs.map(k => parts[k]).join('')
  return `<div class="senate">${head}${bar}${body}</div>`
}

/** Gestiona los data-action `senate-*`. El motor descuenta `cost.coins` y aplica `happiness`. */
export function handleSenateAction(s: SenateState, command: string, value: string, env: SenateEnv): SenateResult {
  const [a, b] = value.split('/')
  const ctx = { era: env.era, year: env.year, roll: env.roll }
  switch (command) {
    case 'senate-tab': return { ok: true, slice: s, message: '' }
    case 'senate-propose': return proposeLaw(s, a, Number(b) || 0, ctx)
    case 'senate-respond': return respondRival(s, a, b as RivalResponse, ctx)
    case 'senate-heir': return designateHeir(s, a as HeirKind, env.era)
    case 'senate-donative': return env.coins >= Number(a) ? donative(s, Number(a)) : { ok: false, slice: s, message: dipText.noCoins(Number(a)) }
    default: return { ok: false, slice: s, message: '' }
  }
}
