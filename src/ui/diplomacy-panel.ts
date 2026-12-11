// Panel de diplomacia para movil vertical: expedientes (dossiers) de los pueblos y, al tocar uno, su ficha (DIPLOMACIA.md §6).
// Todo visual: retratos grandes, sellos de cera, medidor de estima, pergaminos de tratado, escudos de bloque y avisos dramaticos.
import './diplo.css'
import { dipRules } from '../data/politics'
import { dipText, uiText } from '../data/text-politics'
import { factionIds, type Era, type FactionId, type Mods } from '../game/contracts'
import {
  actionCost, actorsOf, annexable, answerArrear, answerDemand, answerOffer, answerRequest, blocked, blocsOf, kinOf, breakCost, breakTreaty, chanceFor, dipAction, esteemOf, fidesLevel, helpCost,
  canRenew, isNegotiable, negotiationTerms, pactKinds, powerRatio, relationOf, stageOf, traitsOf, treatyOf, warMandate,
  type ArrearChoice, type DipAction, type Negotiable, type DiplomacyState, type DipResult, type PeaceCondition, type TreatyKind, type World,
} from '../game/diplomacy'
import { portrait as artPortrait } from './art'
import { blocShields, dIcon, diploBackdrop, fidesSeal, gauge, pips, treatyIcon, treatyWax, wax, type DIcon } from './diplo-art'
import { dipSorts, nearnessOf, sortFactions, threatOf, type DipSort } from './diplo-sort'
import { traitBadges } from './diplo-traits'

const T = uiText.diplo
const L = {
  sort: { priority: 'Aviso', friend: 'Amistad', threat: 'Amenaza', near: 'Cercanía' } as Record<DipSort, string>,
  sortLabel: 'Ordenar', threat: 'Amenaza', near: 'Cercanía', embassyCalm: 'Enviar embajada', warTitle: 'Guerra', peaceTitle: 'Ofrecer paz',
  alerts: 'Avisos', confirmWar: 'Sí, a la guerra', demand: 'Exigencia', help: 'Petición de ayuda',
}
/** Estado de interfaz de la pagina (no se guarda). */
export type DipView = {
  /** Pueblo con la ficha abierta. */
  open?: FactionId
  why?: boolean; more?: boolean; fides?: boolean
  embassy?: FactionId
  negotiation?: { faction: FactionId; action: Negotiable; condition: PeaceCondition; round: number }
  /** Pueblo al que se va a declarar la guerra, pendiente de confirmar (segundo paso). */
  confirmWar?: FactionId
  /** `pueblo/tratado` que se va a romper, pendiente de confirmar. */
  confirmBreak?: string
  /** Valor con el que se abrio la pagina por ultima vez (para abrir una ficha desde una noticia). */
  seen?: string
  /** Orden de la lista de pueblos (por defecto, los avisos y las guerras primero). */
  sort?: DipSort
}
export type DipEnv = DipView & { era: Era; year: number; coins: number; world: World; roll: () => number; influence?: number; mods?: Mods; envoys?: { id: string; name: string; level: number }[] }

const strengthLabel = (ratio: number) => ratio >= 1.25 ? T.weaker : ratio <= 0.8 ? T.stronger : T.similar
const signed = (n: number) => n > 0 ? `+${n}` : `${n}`
const hueOf = (f: string) => { let h = 0; for (const c of f) h = (h * 31 + c.charCodeAt(0)) % 360; return h }

/** Pueblos visibles: los activos de la epoca y los que tengan guerra o tratados. Los avisos y las guerras, primero. */
export function shownFactions(s: DiplomacyState, era: Era): FactionId[] {
  const list = factionIds.filter(f => actorsOf(era).includes(f) || (s.relations[f] && (s.relations[f]!.war || s.relations[f]!.treaties.length)))
  const rank = (f: FactionId) => s.warnings[f] !== undefined ? 0 : relationOf(s, f).war ? 1 : s.demands.some(d => d.from === f) || s.requests.some(q => q.from === f) || s.offers.some(o => o.from === f) || s.arrears.some(a => a.from === f) ? 2 : 3
  return list.map((f, i) => ({ f, i })).sort((a, b) => rank(a.f) - rank(b.f) || a.i - b.i).map(x => x.f)
}

/** Boton con icono; `css` lleva las clases de color. */
const btn = (label: string, command: string, value = '', css = '', o: { icon?: DIcon; disabled?: boolean; title?: string; sub?: string } = {}) =>
  `<button type="button" class="${css}" data-action="${command}" data-value="${value}"${o.disabled ? ' disabled' : ''}${o.title ? ` title="${o.title}"` : ''}>${o.icon ? dIcon(o.icon) : ''}<span class="bl">${label}${o.sub ? `<small>${o.sub}</small>` : ''}</span></button>`

const frame = (f: FactionId, size: 'sm' | 'md' | 'lg' = 'md') => `<span class="pframe ${size}" style="--h:${hueOf(f)}">${artPortrait(f)}</span>`

// ── Tratados, bloques y estado ─────────────────────────────────────────────────
const treatyChip = (f: FactionId, s: DiplomacyState, kind: TreatyKind) => {
  const t = treatyOf(s, f, kind)!
  const extra = [
    t.hostages ? 'rehenes' : '',
    kind === 'tributeIn' || kind === 'tributeOut' || kind === 'client' ? T.tribute(t.amount ?? 0) : '',
    kind === 'client' ? T.clientLoyalty(Math.round(t.loyalty ?? 0)) : '',
    t.until !== undefined ? T.until(t.until) : '',
  ].filter(Boolean)
  return `<span class="parch k-${kind}">${wax(treatyWax[kind] ?? '#8a5a1e', dIcon(treatyIcon[kind] ?? 'pact'), { size: 26, id: kind })}<span class="pt"><b>${uiText.treaty[kind]}</b>${extra.length ? `<small>${extra.join(' · ')}</small>` : ''}</span></span>`
}
const warSeal = () => `<span class="war-flag" title="${T.war}">${dIcon('swords')}<b>${T.war}</b></span>`
const rumorFlag = () => `<span class="rumor-flag" title="${T.rumor}">${dIcon('dagger')}<b>${T.rumor}</b></span>`
const blocOf = (s: DiplomacyState, f: FactionId) => blocsOf(s).find(b => b.members.includes(f))
const blocRow = (s: DiplomacyState, f: FactionId) => {
  const bloc = blocOf(s, f)
  return bloc ? `<span class="bloc" title="${T.blocHint}">${blocShields(bloc.members, f)}</span>` : ''
}
const status = (s: DiplomacyState, f: FactionId, compact = false) => {
  const r = relationOf(s, f)
  const items = [r.war ? warSeal() : '', s.warnings[f] !== undefined ? rumorFlag() : '', ...r.treaties.map(t => treatyChip(f, s, t.kind)), blocRow(s, f)].filter(Boolean)
  return items.length ? `<span class="statusrow ${compact ? 'compact' : ''}">${items.join('')}</span>` : ''
}

/** Sello de la Fides de Roma: toca para ver que es. */
const fides = (s: DiplomacyState, open?: boolean) => {
  const level = fidesLevel(s.fides)
  return fidesSeal(level, s.fides, T.fidesLevel[level], !!open, T.fides)
}

// ── Lista ──────────────────────────────────────────────────────────────────────
function listCard(s: DiplomacyState, f: FactionId, env: DipEnv) {
  const r = relationOf(s, f)
  const e = esteemOf(s, f, env.year, env.world).total
  const alert = s.warnings[f] !== undefined
  const extra = env.sort === 'threat' ? `<span class="dc-pips">${pips(threatOf(s, f, env.world), 'threat', L.threat)}</span>`
    : env.sort === 'near' ? `<span class="dc-pips">${pips(nearnessOf(f), 'near', L.near)}</span>` : ''
  return `<article class="dcard ${r.war ? 'war' : ''} ${alert ? 'rumor' : ''} st-${stageOf(e)}" data-faction="${f}" style="--h:${hueOf(f)}"><button type="button" class="hit" data-action="diplo-open" data-value="${f}" aria-label="${dipText.actor[f]}">
    ${frame(f)}
    <span class="dc-main"><span class="dc-name"><h3>${dipText.actor[f]}</h3>${traitBadges(f, traitsOf(s, f))}</span>
      ${gauge(e, T.attitude)}
      <span class="dc-esteem"><span class="dc-stage">${T.stage[stageOf(e)]}</span>${extra}<strong>${signed(e)}</strong></span>
      ${status(s, f, true)}</span>
    <span class="dc-go" aria-hidden="true">${dIcon('chevron')}</span></button></article>`
}

// ── Ficha (dossier) ────────────────────────────────────────────────────────────
const chanceClass = (p: number) => p >= 60 ? 'ok' : p >= 30 ? 'mid' : 'low'
const actionIcon: Record<DipAction, DIcon> = {
  embassy: 'embassy', nap: 'pact', alliance: 'hands', peace: 'dove', demandTribute: 'coins', payTribute: 'gift', client: 'crown', marriage: 'ring', declareWar: 'swords', annex: 'chain',
}
function tile(s: DiplomacyState, f: FactionId, a: DipAction, env: DipEnv, cond: PeaceCondition = 'none', label?: string) {
  const why = blocked(s, f, a, env, cond)
  const cost = actionCost(a, env.era, cond)
  const p = Math.round(100 * chanceFor(s, f, a, env.world, cond, env.year))
  const sure = a === 'embassy' || a === 'annex'
  const command = a === 'embassy' ? 'diplo-embassy-ask' : isNegotiable(a) ? 'diplo-negotiate' : 'diplo-act'
  // Accion no disponible: se explica el motivo en pantalla (el movil no tiene `title`) y no se muestra un % engañoso.
  const meta = why ? '' : [cost ? `<span class="m cost">${dIcon('coins')}${cost}</span>` : '', sure ? '' : `<span class="m chance">${p < 15 ? T.unlikely : T.chance(p)}</span>`].join('')
  const reason = why ? `<small class="why-off">${why}</small>` : ''
  return `<button type="button" class="tile ${why ? 'off' : sure ? '' : `chance-${chanceClass(p)}`} a-${a}" data-action="${command}" data-value="${f}/${a}${cond !== 'none' ? `/${cond}` : ''}"${why ? ` disabled aria-disabled="true" title="${why}"` : ''}>
    ${dIcon(actionIcon[a], 'big')}<span class="tl">${label ?? uiText.dipAction[a]}</span>${reason}<span class="tm">${meta}</span></button>`
}

function warBlock(s: DiplomacyState, f: FactionId, env: DipEnv) {
  if (env.confirmWar === f) {
    const mandate = warMandate(s, f, env)
    const loss = breakCost(s, f, pactKinds, env.year) + mandate.loss
    const senate = mandate.influence ? ` Senadores a favor: ${mandate.votes} %. Coste: ${mandate.influence} de Influencia.` : ''
    const blocked = mandate.influence > 0 && ((env.influence ?? 0) < mandate.influence || mandate.votes < 50)
    return `<div class="war-confirm" role="alertdialog">${dIcon('swords', 'huge')}<h4>${L.warTitle}</h4><p>${T.warWarning(dipText.actor[f])}${loss ? ` ${T.warFides(loss)}` : ''} ${mandate.reason ? 'Hay un motivo de guerra.' : 'Sin motivo de guerra.'}${senate}</p>
      <div class="two">${btn(L.confirmWar, 'diplo-war', `${f}/yes`, 'big-war', { icon: 'swords', disabled: blocked })}${btn(T.cancel, 'diplo-war', `${f}/no`, 'big-quiet')}</div></div>`
  }
  return relationOf(s, f).war ? '' : btn(T.declareWar, 'diplo-war', `${f}/ask`, 'big-war ghost', { icon: 'swords' })
}
function breakBlock(s: DiplomacyState, f: FactionId, env: DipEnv) {
  const kinds = relationOf(s, f).treaties.map(t => t.kind)
  if (!kinds.length) return ''
  const confirm = env.confirmBreak?.split('/')
  const rows = kinds.map(k => {
    const loss = pactKinds.includes(k) ? breakCost(s, f, [k], env.year) : k === 'tributeOut' ? dipRules.fides.breakTribute : 0
    if (confirm?.[0] === f && confirm[1] === k)
      return `<div class="war-confirm soft"><p>${loss ? `Fides −${loss}.` : ''}${k === 'tributeOut' ? ' Es la guerra.' : ''}</p><div class="two">${btn(T.confirmBreak, 'diplo-break', `${f}/${k}/yes`, 'big-war')}${btn(T.cancel, 'diplo-break', `${f}/${k}/no`, 'big-quiet')}</div></div>`
    const label = k === 'client' ? T.release : T.breakTreaty(uiText.treaty[k])
    const renew = canRenew(s, f, k, env.year) ? btn(`Renovar · ${12 + env.era * 8} denarios`, 'diplo-renew', `${f}/${k}`, 'big-quiet', { icon: 'pact' }) : ''
    return renew + btn(`${label}${loss ? ` · Fides −${loss}` : ''}`, 'diplo-break', `${f}/${k}/ask`, 'big-quiet danger')
  })
  return `<h4 class="ds-h">${T.pacts}</h4><div class="stack">${rows.join('')}</div>`
}

function moreBlock(s: DiplomacyState, f: FactionId, env: DipEnv) {
  const r = relationOf(s, f)
  const rescue = dipRules.paceOnly.includes(f)
  const tiles = [
    ...(r.war ? [] : [tile(s, f, 'demandTribute', env), tile(s, f, 'payTribute', env, 'none', rescue ? T.ransom : undefined)]),
    tile(s, f, 'client', env),
    ...(env.era >= dipRules.marriage.fromEra ? [tile(s, f, 'marriage', env)] : []),
    ...(annexable(s, f) ? [tile(s, f, 'annex', env, 'none', T.annex)] : []),
  ]
  return `<div class="more"><div class="tiles">${tiles.join('')}</div>${breakBlock(s, f, env)}</div>`
}

const reasonIcon: Record<string, DIcon> = { character: 'flame', pact: 'pact', embassy: 'embassy', power: 'shield', border: 'eye', recent: 'unrest', fides: 'crown', commonEnemy: 'swords' }

const diplomaticHistory = {
  contract: 'Roma cumplió un contrato comercial', embassy: 'Llegó una embajada', signed: 'Se firmó un tratado', paid: 'Roma realizó un pago',
  helped: 'Roma prestó ayuda', attack: 'Roma lanzó un ataque', broke: 'Se rompió un pacto',
  ignored: 'Roma ignoró una petición', refused: 'Se rechazó una petición',
  demanded: 'Roma exigió un tributo', forgave: 'Roma perdonó un impago',
} satisfies Record<keyof typeof dipRules.events, string>

function negotiationCard(s: DiplomacyState, f: FactionId, env: DipEnv) {
  const draft = env.negotiation
  if (!draft || draft.faction !== f) return ''
  const terms = negotiationTerms(s, f, draft.action, draft.condition, env, draft.round)
  const temper = traitsOf(s, f).temper
  const lines = temper >= 4 ? ['Hablad claro. Roma conoce nuestro precio.', 'Aún podéis mejorar la oferta.', 'Son nuestras últimas condiciones.']
    : ['Escucharemos la propuesta de Roma.', 'Podemos acercar nuestras posiciones.', 'Presentemos estos términos al consejo.']
  const tribute = terms.tribute && terms.amount !== undefined
    ? ` · ${terms.amount} denarios al año ${terms.tribute === 'in' ? 'para Roma' : 'para ellos'}` : ''
  return `<section class="ds-esteem"><h4>${uiText.dipAction[draft.action]} · Ronda ${draft.round + 1} de 3</h4>
    <div class="ds-facts">${frame(f, 'sm')}<p>${lines[draft.round]}</p></div>
    <p>Aceptación ${Math.round(terms.chance * 100)} %${tribute}${terms.cost ? ` · Coste inicial ${terms.cost}` : ''}</p>
    <div class="stack">${btn('Presentar términos', 'diplo-negotiate-send', f, 'big-quiet', { icon: 'pact', disabled: terms.cost > env.coins })}
      ${draft.round < 2 ? btn('Hacer una concesión', 'diplo-negotiate-next', f, 'big-quiet', { icon: 'gift' }) : ''}
      ${btn(T.cancel, 'diplo-negotiate-cancel', f, 'why-btn', { icon: 'back' })}</div></section>`
}

function sheet(s: DiplomacyState, f: FactionId, env: DipEnv) {
  const r = relationOf(s, f)
  const ratio = powerRatio(env.world, f)
  const { total, reasons } = esteemOf(s, f, env.year, env.world)
  const alert = s.warnings[f] !== undefined
  const top = [...reasons].sort((a, b) => Math.abs(b.value) - Math.abs(a.value))
  const shown = env.why ? top : top.slice(0, 3)
  const chips = `<div class="why ${env.why ? 'open' : ''}">${shown.map(x => `<span class="rchip ${x.value < 0 ? 'neg' : 'pos'}" title="${T.reason[x.key]}">${dIcon(reasonIcon[x.key] ?? 'pact')}${env.why ? `<span class="rl">${T.reason[x.key]}</span>` : ''}<b>${signed(x.value)}</b></span>`).join('')}</div>`
  const peace = r.war
    ? `<h4 class="ds-h">${L.peaceTitle}</h4><div class="tiles">${(['none', 'weTribute', 'theyTribute', 'hostages'] as PeaceCondition[]).map(c => tile(s, f, 'peace', env, c, uiText.peaceCondition[c])).join('')}</div>`
    : ''
  const mission = s.embassies?.find(item => item.faction === f)
  const embassyList = env.embassy === f ? `<section class="ds-esteem"><h4>¿Quién viaja?</h4>
    <div class="tiles">${btn('Enviado de Roma', 'diplo-embark', f, 'tile', { icon: 'embassy' })}
    ${(env.envoys ?? []).map(hero => btn(hero.name, 'diplo-embark', `${f}/${hero.id}`, 'tile', { icon: 'pact', sub: `Nivel ${hero.level}` })).join('')}</div>
    ${btn('Volver a la ficha', 'diplo-embassy-cancel', f, 'why-btn', { icon: 'chevron' })}</section>` : ''
  const main = r.war ? '' : `<div class="tiles three">${tile(s, f, 'embassy', env)}${tile(s, f, 'nap', env)}${tile(s, f, 'alliance', env)}</div>`
  const missionNote = mission ? `<p class="rivals">${dIcon('embassy')}<span>Embajada en camino · llega en ${Math.abs(mission.arrives)} ${mission.arrives < 0 ? 'a. C.' : 'd. C.'}</span></p>` : ''
  const moreBtn = btn(`${T.more}`, 'diplo-more', '', `big-quiet more-btn ${env.more ? 'open' : ''}`, { icon: 'chevron' })
  const rivals = kinOf(s, f).rivals
  const rivalNote = rivals.length ? `<p class="rivals">${dIcon('swords')}<span>${T.rivals(rivals.map(g => dipText.actor[g]).join(', '))}</span></p>` : ''
  const hue = hueOf(f)
  const history = r.events.length ? `<details class="dip-history"><summary>Historial diplomático</summary><ol>${[...r.events].reverse().map(e =>
    `<li><b>${e.year < 0 ? `${-e.year} a. C.` : `${e.year} d. C.`}</b> · ${diplomaticHistory[e.kind]}</li>`).join('')}</ol></details>` : ''
  return `<article class="dossier ${r.war ? 'war' : ''} ${alert ? 'rumor' : ''} st-${stageOf(total)}" data-faction="${f}" style="--h:${hue}">
    <header class="ds-hero">${frame(f, 'lg')}<div class="ds-id"><h3>${dipText.actor[f]}</h3>${traitBadges(f, traitsOf(s, f))}${r.war ? warSeal() : ''}</div></header>
    ${alert ? `<div class="alert-card betrayal inline">${dIcon('dagger', 'huge')}<div><h4>${T.rumor}</h4><p>${T.rumorNote}</p></div></div>` : ''}
    <section class="ds-esteem"><div class="row"><span class="ds-stage">${T.attitude}: <b>${T.stage[stageOf(total)]}</b></span><strong class="val ${total < 0 ? 'neg' : 'pos'}">${signed(total)}</strong></div>
      ${gauge(total, T.attitude, true)}
      <div class="ticks" aria-hidden="true"><span>${T.stage.hostile}</span><span>${T.stage.neutral}</span><span>${T.stage.allied}</span></div>
      ${chips}${btn(env.why ? T.hideWhy : T.why, 'diplo-why', '', 'why-btn', { icon: 'chevron' })}</section>
    <div class="ds-facts"><span class="fact">${dIcon('shield')}<span>${T.strength}: <b>${strengthLabel(ratio)}</b></span></span>
      <span class="fact">${pips(threatOf(s, f, env.world), 'threat', L.threat)}<small>${L.threat}</small></span><span class="fact">${pips(nearnessOf(f), 'near', L.near)}<small>${L.near}</small></span></div>
    ${status(s, f)}${rivalNote}${history}
    ${peace}${main}${missionNote}${embassyList}${negotiationCard(s, f, env)}
    <div class="stack">${moreBtn}</div>${env.more ? moreBlock(s, f, env) : ''}
    <div class="danger-zone">${warBlock(s, f, env)}</div></article>`
}

// ── Avisos dramaticos ──────────────────────────────────────────────────────────
const alertCard = (kind: string, icon: DIcon, from: FactionId, title: string, text: string, buttons: string) =>
  `<article class="alert-card ${kind}" style="--h:${hueOf(from)}">${frame(from, 'sm')}<span class="al-ico">${dIcon(icon, 'huge')}</span>
    <div class="al-body"><h4>${title}</h4><p>${text}</p></div><div class="al-btns">${buttons}</div></article>`

export function diplomacyPanel(s: DiplomacyState, env: DipEnv): string {
  const open = env.open && s.relations[env.open] ? env.open : undefined
  const head = `<header class="dp-hero"><div class="dp-art">${diploBackdrop()}</div><div class="dp-body"><div class="dp-top"><h2>${T.title}</h2>
    <span class="dp-coins" title="${T.coins}">${dIcon('coins')}<b>${Math.floor(env.coins)}</b></span></div>${fides(s, env.fides)}</div></header>
    ${env.fides ? `<p class="fides-text">${T.fidesText}</p>` : ''}`
  if (open) return `<div class="diplo">${head}<div class="stack">${btn(T.back, 'diplo-open', '', 'back-btn', { icon: 'back' })}</div>${sheet(s, open, env)}</div>`
  const rumors = factionIds.filter(f => s.warnings[f] !== undefined && s.relations[f]).map(f =>
    alertCard('betrayal', 'dagger', f, T.rumor, T.rumorNote, btn(L.embassyCalm, 'diplo-act', `${f}/embassy`, 'big-primary', { icon: 'embassy', disabled: !!blocked(s, f, 'embassy', env), title: blocked(s, f, 'embassy', env), sub: blocked(s, f, 'embassy', env) || undefined })
      + btn(T.more, 'diplo-open', f, 'big-quiet'))).join('')
  const offers = s.offers.map(o => alertCard('peace', 'dove', o.from, T.offer, T.offerText(dipText.actor[o.from], o.tribute, o.hostages),
    btn(T.accept, 'diplo-offer', `${o.id}/yes`, 'big-primary', { icon: 'dove' }) + btn(T.refuse, 'diplo-offer', `${o.id}/no`, 'big-quiet danger'))).join('')
  const arrears = s.arrears.map(a => alertCard('arrear', 'coins', a.from, T.arrears, T.arrearText(dipText.actor[a.from], a.amount),
    btn(T.demandArrear, 'diplo-arrear', `${a.id}/demand`, 'big-primary', { icon: 'coins' }) + btn(T.forgive, 'diplo-arrear', `${a.id}/forgive`, 'big-quiet') + btn(T.warArrear, 'diplo-arrear', `${a.id}/war`, 'big-quiet danger', { icon: 'swords' }))).join('')
  const demands = s.demands.map(d => alertCard('demand', 'unrest', d.from, L.demand, T.demandText(dipText.actor[d.from], d.amount),
    btn(T.accept, 'diplo-answer', `${d.id}/yes`, 'big-primary') + btn(T.refuse, 'diplo-answer', `${d.id}/no`, 'big-quiet danger'))).join('')
  const requests = s.requests.map(q => alertCard('help', 'help', q.from, L.help, T.helpText(dipText.actor[q.from], q.against ? dipText.actor[q.against] : undefined),
    btn(T.helpBtn(helpCost(env.era)), 'diplo-help', `${q.id}/yes`, 'big-primary', { icon: 'help', disabled: env.coins < helpCost(env.era) }) + btn(T.ignoreBtn, 'diplo-help', `${q.id}/no`, 'big-quiet danger'))).join('')
  const alerts = rumors + offers + arrears + demands + requests
  const sort = env.sort ?? 'priority'
  const shown = sortFactions(shownFactions(s, env.era), sort, s, env.year, env.world)
  const bar = `<div class="sortbar" role="group" aria-label="${L.sortLabel}"><span class="sl">${L.sortLabel}</span>${dipSorts.map(k =>
    `<button type="button" class="${k === sort ? 'on' : ''}" aria-pressed="${k === sort}" data-action="diplo-sort" data-value="${k}">${L.sort[k]}</button>`).join('')}</div>`
  return `<div class="diplo">${head}
    ${alerts ? `<section class="alerts" aria-label="${L.alerts}">${alerts}</section>` : ''}
    ${bar}
    <section class="dlist">${shown.map(f => listCard(s, f, { ...env, sort })).join('') || `<p class="muted">${T.empty}</p>`}</section></div>`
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
