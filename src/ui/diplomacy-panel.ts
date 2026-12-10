// Panel de diplomacia para movil vertical: lista de tarjetas y, al tocar una, ficha del pueblo (DIPLOMACIA.md §6).
import { dipRules } from '../data/politics'
import { dipText, uiText } from '../data/text-politics'
import { factionIds, type Era, type FactionId, type Mods } from '../game/contracts'
import {
  actionCost, actorsOf, annexable, answerArrear, answerDemand, answerOffer, answerRequest, blocked, blocsOf, kinOf, breakCost, breakTreaty, chanceFor, dipAction, esteemOf, fidesLevel, helpCost,
  pactKinds, powerRatio, relationOf, stageOf, traitsOf, treatyOf,
  type ArrearChoice, type DipAction, type DiplomacyState, type DipResult, type PeaceCondition, type TreatyKind, type World,
} from '../game/diplomacy'
import { portrait as artPortrait } from './art'
import { traitBadges } from './diplo-traits'
import { act, meter } from './heroes-panel'

const T = uiText.diplo
/** Estado de interfaz de la pagina (no se guarda). */
export type DipView = {
  /** Pueblo con la ficha abierta. */
  open?: FactionId
  why?: boolean; more?: boolean; fides?: boolean
  /** Pueblo al que se va a declarar la guerra, pendiente de confirmar (segundo paso). */
  confirmWar?: FactionId
  /** `pueblo/tratado` que se va a romper, pendiente de confirmar. */
  confirmBreak?: string
  /** Valor con el que se abrio la pagina por ultima vez (para abrir una ficha desde una noticia). */
  seen?: string
}
export type DipEnv = DipView & { era: Era; year: number; coins: number; world: World; roll: () => number; mods?: Mods }

const strengthLabel = (ratio: number) => ratio >= 1.25 ? T.weaker : ratio <= 0.8 ? T.stronger : T.similar
const signed = (n: number) => n > 0 ? `+${n}` : `${n}`

/** Pueblos visibles: los activos de la epoca y los que tengan guerra o tratados. Los avisos y las guerras, primero. */
export function shownFactions(s: DiplomacyState, era: Era): FactionId[] {
  const list = factionIds.filter(f => actorsOf(era).includes(f) || (s.relations[f] && (s.relations[f]!.war || s.relations[f]!.treaties.length)))
  const rank = (f: FactionId) => s.warnings[f] !== undefined ? 0 : relationOf(s, f).war ? 1 : s.demands.some(d => d.from === f) || s.requests.some(q => q.from === f) || s.offers.some(o => o.from === f) || s.arrears.some(a => a.from === f) ? 2 : 3
  return list.map((f, i) => ({ f, i })).sort((a, b) => rank(a.f) - rank(b.f) || a.i - b.i).map(x => x.f)
}

const treatyChip = (f: FactionId, s: DiplomacyState, kind: TreatyKind) => {
  const t = treatyOf(s, f, kind)!
  const extra = [
    t.hostages ? 'rehenes' : '',
    kind === 'tributeIn' || kind === 'tributeOut' || kind === 'client' ? T.tribute(t.amount ?? 0) : '',
    kind === 'client' ? T.clientLoyalty(Math.round(t.loyalty ?? 0)) : '',
    t.until !== undefined ? T.until(t.until) : '',
  ].filter(Boolean)
  return `<span class="chip">${uiText.treaty[kind]}${extra.length ? ` · ${extra.join(' · ')}` : ''}</span>`
}
const chips = (s: DiplomacyState, f: FactionId) => {
  const r = relationOf(s, f)
  const bloc = blocsOf(s).find(b => b.members.includes(f))
  const blocChip = bloc ? `<span class="chip bloc" title="${T.blocHint}">${T.bloc(bloc.members.filter(m => m !== f).map(m => dipText.actor[m]).join(', '))}</span>` : ''
  return `<span class="chips">${r.war ? `<span class="chip bad">${T.war}</span>` : ''}${blocChip}${s.warnings[f] !== undefined ? `<span class="chip bad">${T.rumor}</span>` : ''}${r.treaties.map(t => treatyChip(f, s, t.kind)).join('')}</span>`
}

/** Sello de la Fides de Roma: toca para ver que es. */
const fidesSeal = (s: DiplomacyState, open?: boolean) => {
  const level = fidesLevel(s.fides)
  return `<button type="button" class="seal fides-${level}" data-action="diplo-fides" data-value="" aria-expanded="${!!open}" title="${T.fidesTitle}"><span>${T.fides}: ${T.fidesLevel[level]}</span><b>${Math.round(s.fides)}</b></button>`
    + (open ? `<p class="muted fides-text">${T.fidesText}</p>` : '')
}

function listCard(s: DiplomacyState, f: FactionId, env: DipEnv) {
  const r = relationOf(s, f)
  const e = esteemOf(s, f, env.year, env.world).total
  const alert = s.warnings[f] !== undefined
  return `<article class="card actor ${r.war ? 'war' : ''} ${alert ? 'rumor' : ''}" data-faction="${f}"><button type="button" class="hit" data-action="diplo-open" data-value="${f}">
    <span class="head"><span class="ptw">${artPortrait(f)}</span><span class="who"><h3>${dipText.actor[f]}</h3>${traitBadges(f, traitsOf(s, f))}</span></span>
    ${meter(e, true, T.attitude)}
    <span class="row"><span>${T.attitude}: ${T.stage[stageOf(e)]}</span><strong>${signed(e)}</strong></span>
    ${chips(s, f)}</button></article>`
}

const chanceClass = (p: number) => p >= 60 ? 'ok' : p >= 30 ? 'mid' : 'low'
function actionButton(s: DiplomacyState, f: FactionId, a: DipAction, env: DipEnv, cond: PeaceCondition = 'none', label?: string) {
  const why = blocked(s, f, a, env, cond)
  const cost = actionCost(a, env.era, cond)
  const p = Math.round(100 * chanceFor(s, f, a, env.world, cond, env.year))
  const sure = a === 'embassy' || a === 'payTribute' || a === 'annex'
  const chance = sure ? '' : p < 15 ? ` · ${T.unlikely}` : ` · ${T.chance(p)}`
  const text = `${label ?? uiText.dipAction[a]}${cost ? ` · ${cost} denarios` : ''}${chance}`
  return act(text, 'diplo-act', `${f}/${a}${cond !== 'none' ? `/${cond}` : ''}`, `quiet ${sure ? '' : `chance-${chanceClass(p)}`}`, !!why, why)
}

function warBlock(s: DiplomacyState, f: FactionId, env: DipEnv) {
  if (env.confirmWar === f) {
    const loss = breakCost(s, f, pactKinds, env.year)
    return `<p class="blocked">${T.warWarning(dipText.actor[f])}${loss ? ` ${T.warFides(loss)}` : ''}</p><div class="button-row">${act(T.confirmWar, 'diplo-war', `${f}/yes`, 'primary danger')}${act(T.cancel, 'diplo-war', `${f}/no`, 'quiet')}</div>`
  }
  return relationOf(s, f).war ? '' : `<div class="button-row">${act(T.declareWar, 'diplo-war', `${f}/ask`, 'quiet danger')}</div>`
}
function breakBlock(s: DiplomacyState, f: FactionId, env: DipEnv) {
  const kinds = relationOf(s, f).treaties.map(t => t.kind)
  if (!kinds.length) return ''
  const confirm = env.confirmBreak?.split('/')
  const rows = kinds.map(k => {
    const loss = pactKinds.includes(k) ? breakCost(s, f, [k], env.year) : k === 'tributeOut' ? dipRules.fides.breakTribute : 0
    if (confirm?.[0] === f && confirm[1] === k)
      return `<p class="blocked">${loss ? `Fides −${loss}.` : ''}${k === 'tributeOut' ? ' Es la guerra.' : ''}</p><div class="button-row">${act(T.confirmBreak, 'diplo-break', `${f}/${k}/yes`, 'primary danger')}${act(T.cancel, 'diplo-break', `${f}/${k}/no`, 'quiet')}</div>`
    const label = k === 'client' ? T.release : T.breakTreaty(uiText.treaty[k])
    return act(`${label}${loss ? ` · Fides −${loss}` : ''}`, 'diplo-break', `${f}/${k}/ask`, 'quiet danger')
  })
  return `<h4>${T.pacts}</h4><div class="button-row">${rows.join('')}</div>`
}

function moreBlock(s: DiplomacyState, f: FactionId, env: DipEnv) {
  const r = relationOf(s, f)
  const rescue = dipRules.paceOnly.includes(f)
  const buttons = [
    ...(r.war ? [] : [actionButton(s, f, 'demandTribute', env), actionButton(s, f, 'payTribute', env, 'none', rescue ? T.ransom : undefined)]),
    actionButton(s, f, 'client', env),
    ...(env.era >= dipRules.marriage.fromEra ? [actionButton(s, f, 'marriage', env)] : []),
    ...(annexable(s, f) ? [actionButton(s, f, 'annex', env, 'none', T.annex)] : []),
  ]
  return `<div class="more"><div class="button-row">${buttons.join('')}</div>${breakBlock(s, f, env)}${warBlock(s, f, env)}</div>`
}

function sheet(s: DiplomacyState, f: FactionId, env: DipEnv) {
  const r = relationOf(s, f)
  const ratio = powerRatio(env.world, f)
  const { total, reasons } = esteemOf(s, f, env.year, env.world)
  const why = env.why ? `<ul class="why">${reasons.map(x => `<li><span>${T.reason[x.key]}</span><b class="${x.value < 0 ? 'neg' : 'pos'}">${signed(x.value)}</b></li>`).join('')}<li class="total"><span>${T.attitude}</span><b>${signed(total)}</b></li></ul>` : ''
  const peace = r.war
    ? `<h4>${T.peaceWith}</h4><div class="button-row">${(['none', 'weTribute', 'theyTribute', 'hostages'] as PeaceCondition[]).map(c => actionButton(s, f, 'peace', env, c, uiText.peaceCondition[c])).join('')}</div>`
    : ''
  const moreBtn = act(`${T.more} ${env.more ? '▴' : '▸'}`, 'diplo-more', '', 'quiet')
  const main = r.war ? `<div class="button-row">${moreBtn}</div>`
    : `<div class="button-row">${actionButton(s, f, 'embassy', env)}${actionButton(s, f, 'nap', env)}${actionButton(s, f, 'alliance', env)}${moreBtn}</div>`
  const rivals = kinOf(s, f).rivals
  const rivalNote = rivals.length ? `<p class="muted">${T.rivals(rivals.map(g => dipText.actor[g]).join(', '))}</p>` : ''
  const rumor = s.warnings[f] !== undefined ? `<p class="blocked rumor-note">${T.rumorNote}</p>` : ''
  return `<article class="card actor sheet-card ${r.war ? 'war' : ''} ${s.warnings[f] !== undefined ? 'rumor' : ''}" data-faction="${f}">
    <header class="sheet-head"><span class="ptw big">${artPortrait(f)}</span><span class="who"><h3>${dipText.actor[f]}</h3>${traitBadges(f, traitsOf(s, f))}</span></header>
    ${meter(total, true, T.attitude)}
    <div class="row"><span>${T.attitude}: ${T.stage[stageOf(total)]}</span><span class="end"><strong>${signed(total)}</strong>${act(env.why ? T.hideWhy : T.why, 'diplo-why', '', 'quiet why-btn')}</span></div>
    ${why}
    <p class="muted">${T.strength}: ${strengthLabel(ratio)}</p>
    ${chips(s, f)}${rivalNote}${rumor}
    ${peace}${main}${env.more ? moreBlock(s, f, env) : ''}</article>`
}

export function diplomacyPanel(s: DiplomacyState, env: DipEnv): string {
  const open = env.open && s.relations[env.open] ? env.open : undefined
  const head = `<header class="panel-head"><h2>${T.title}</h2><p class="muted">${T.coins}: <strong>${Math.floor(env.coins)}</strong></p>${fidesSeal(s, env.fides)}</header>`
  if (open) return `<div class="diplo">${head}<div class="button-row">${act(`← ${T.back}`, 'diplo-open', '', 'quiet')}</div>${sheet(s, open, env)}</div>`
  const demands = s.demands.map(d => `<article class="card demand alert"><p>${T.demandText(dipText.actor[d.from], d.amount)}</p>
    <div class="button-row">${act(T.accept, 'diplo-answer', `${d.id}/yes`, 'primary')}${act(T.refuse, 'diplo-answer', `${d.id}/no`, 'quiet danger')}</div></article>`).join('')
  const requests = s.requests.map(q => `<article class="card demand alert"><p>${T.helpText(dipText.actor[q.from], q.against ? dipText.actor[q.against] : undefined)}</p>
    <div class="button-row">${act(T.helpBtn(helpCost(env.era)), 'diplo-help', `${q.id}/yes`, 'primary', env.coins < helpCost(env.era))}${act(T.ignoreBtn, 'diplo-help', `${q.id}/no`, 'quiet danger')}</div></article>`).join('')
  const offers = s.offers.map(o => `<article class="card demand alert"><p>${T.offerText(dipText.actor[o.from], o.tribute, o.hostages)}</p>
    <div class="button-row">${act(T.accept, 'diplo-offer', `${o.id}/yes`, 'primary')}${act(T.refuse, 'diplo-offer', `${o.id}/no`, 'quiet danger')}</div></article>`).join('')
  const arrears = s.arrears.map(a => `<article class="card demand alert"><p>${T.arrearText(dipText.actor[a.from], a.amount)}</p>
    <div class="button-row">${act(T.demandArrear, 'diplo-arrear', `${a.id}/demand`, 'primary')}${act(T.forgive, 'diplo-arrear', `${a.id}/forgive`, 'quiet')}${act(T.warArrear, 'diplo-arrear', `${a.id}/war`, 'quiet danger')}</div></article>`).join('')
  const shown = shownFactions(s, env.era)
  return `<div class="diplo">${head}
    ${offers ? `<section><h2>${T.offers}</h2>${offers}</section>` : ''}
    ${arrears ? `<section><h2>${T.arrears}</h2>${arrears}</section>` : ''}
    ${demands ? `<section><h2>${T.demands}</h2>${demands}</section>` : ''}
    ${requests ? `<section><h2>${T.requests}</h2>${requests}</section>` : ''}
    <section>${shown.map(f => listCard(s, f, env)).join('') || `<p class="muted">${T.empty}</p>`}</section></div>`
}

/** Gestiona los data-action `diplo-*` que cambian el estado. El motor descuenta `cost.coins` del resultado. */
export function handleDiploAction(s: DiplomacyState, command: string, value: string, env: DipEnv): DipResult {
  const [a, b, c] = value.split('/')
  switch (command) {
    case 'diplo-act': return dipAction(s, a as FactionId, b as DipAction, env, (c as PeaceCondition) ?? 'none')
    case 'diplo-answer': return answerDemand(s, Number(a), b === 'yes', env)
    case 'diplo-offer': return answerOffer(s, Number(a), b === 'yes', env)
    case 'diplo-arrear': return answerArrear(s, Number(a), b as ArrearChoice, env)
    case 'diplo-help': return answerRequest(s, Number(a), b === 'yes', env)
    case 'diplo-break': return breakTreaty(s, a as FactionId, b as TreatyKind, env)
    default: return { ok: false, accepted: false, slice: s, message: '' }
  }
}
