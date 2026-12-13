import { regionName } from '../data/text-world'
import { t } from '../data/text'
import { num } from './format'
// Panel de diplomacia para movil vertical: expedientes (dossiers) de los pueblos y, al tocar uno, su ficha (DIPLOMACIA.md §6).
// Todo visual: retratos grandes, sellos de cera, medidor de estima, pergaminos de tratado, escudos de bloque y avisos dramaticos.
import './diplo.css'
import { isActive } from '../data/factions'
import { dipRules } from '../data/politics'
import { dipText, uiText } from '../data/text-politics'
import { factionIds, type Era, type FactionId, type Mods, type RegionId } from '../game/contracts'
import {
  currentDiplomacy, clauseNames, foreignOptions, actionCost, actorsOf, annexable, answerArrear, answerDemand, answerOffer, answerRequest, blocked, blocsOf, kinOf, breakCost, breakTreaty, chanceFor, dipAction, esteemOf, fidesLevel, helpCost,
  canRenew, commercialRightsYears, hasMilitaryAccess, hasTradeRights, isNegotiable, militaryAccessYears, negotiationTerms, paymentStep, pactKinds, powerRatio, relationOf, stageOf, traitsOf, treatyOf, warMandate,
  type ArrearChoice, type DipAction, type Negotiable, type DiplomacyState, type DipResult, type Negotiation, type PeaceCondition, type TreatyKind, type World,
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
  counter?: { payment: number; removeAccess: boolean; year: number }
  open?: FactionId
  why?: boolean; more?: boolean; fides?: boolean
  embassy?: FactionId
  negotiation?: Negotiation & { faction: FactionId; action: Negotiable; condition: PeaceCondition }
  /** Pueblo al que se va a declarar la guerra, pendiente de confirmar (segundo paso). */
  confirmWar?: FactionId
  /** `pueblo/tratado` que se va a romper, pendiente de confirmar. */
  confirmBreak?: string
  /** Valor con el que se abrio la pagina por ultima vez (para abrir una ficha desde una noticia). */
  seen?: string
  /** Orden de la lista de pueblos (por defecto, los avisos y las guerras primero). */
  sort?: DipSort
}
export type DipEnv = DipView & { era: Era; year: number; coins: number; world: World; roll: () => number; influence?: number; mods?: Mods; envoys?: { id: string; name: string; level: number }[]
  commerceRisk?: string
  places?: { id: RegionId; name: string; port: boolean }[]
}

const strengthLabel = (ratio: number) => ratio >= 1.25 ? T.weaker : ratio <= 0.8 ? T.stronger : T.similar
const signed = (n: number) => n > 0 ? `+${num(n)}` : `${num(n)}`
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
      <span class="dc-esteem"><span class="dc-stage">${r.war?'En guerra':T.stage[stageOf(e)]}</span>${extra}<strong>${signed(e)}</strong></span>
      ${status(s, f, true)}</span>
    <span class="dc-go" aria-hidden="true">${dIcon('chevron')}</span></button></article>`
}

// ── Ficha (dossier) ────────────────────────────────────────────────────────────
const chanceClass = (p: number) => p >= 60 ? 'ok' : p >= 30 ? 'mid' : 'low'
const actionIcon: Record<DipAction, DIcon> = {
  embassy: 'embassy', nap: 'pact', alliance: 'hands', peace: 'dove', demandTribute: 'coins', payTribute: 'gift', client: 'crown', marriage: 'ring', declareWar: 'swords', annex: 'chain', exchange: 'pact',
}
function tile(s: DiplomacyState, f: FactionId, a: DipAction, env: DipEnv, cond: PeaceCondition = 'none', label?: string) {
  const why = blocked(s, f, a, env, cond) || (a === 'exchange' && hasTradeRights(s, f, env.year) && hasMilitaryAccess(s, f, env.year) && !env.world.mapRegions?.[f] && !env.world.territories?.give.length && !env.world.territories?.receive.length && !foreignOptions(s, f, env.world).length
    ? 'El comercio y el paso ya están acordados, y conoces todo su territorio.' : '')
  const cost = actionCost(a, env.era, cond)
  const p = Math.round(100 * chanceFor(s, f, a, env.world, cond, env.year))
  const sure = a === 'embassy' || a === 'annex'
  const command = a === 'embassy' ? 'diplo-embassy-ask' : isNegotiable(a) ? 'diplo-negotiate' : 'diplo-act'
  // Accion no disponible: se explica el motivo en pantalla (el movil no tiene `title`) y no se muestra un % engañoso.
  const meta = why ? '' : [cost ? `<span class="m cost">${dIcon('coins')}${num(cost)}</span>` : '', sure ? '' : `<span class="m chance">${p < 15 ? T.unlikely : T.chance(p)}</span>`].join('')
  const reason = why ? `<small class="why-off">${why}</small>` : ''
  return `<button type="button" class="tile ${why ? 'off' : sure ? '' : `chance-${chanceClass(p)}`} a-${a}" data-action="${command}" data-value="${f}/${a}${cond !== 'none' ? `/${cond}` : ''}"${why ? ` disabled aria-disabled="true" title="${why}"` : ''}>
    ${dIcon(actionIcon[a], 'big')}<span class="tl">${label ?? uiText.dipAction[a]}</span>${reason}<span class="tm">${meta}</span></button>`
}

function warBlock(s: DiplomacyState, f: FactionId, env: DipEnv) {
  if (env.confirmWar === f) {
    const mandate = warMandate(s, f, env)
    const loss = breakCost(s, f, pactKinds, env.year) + mandate.loss
    const senate = mandate.influence ? ` Senadores a favor: ${num(mandate.votes)} %. Coste: ${num(mandate.influence)} de Influencia.` : ''
    const reason = mandate.influence <= 0 ? '' : (env.influence ?? 0) < mandate.influence
      ? 'Falta influencia para solicitar el mandato.' : mandate.votes < 50 ? 'Faltan votos en el Senado.' : ''
    return `<div class="war-confirm" role="alertdialog">${dIcon('swords', 'huge')}<h4>${L.warTitle}</h4><p>${T.warWarning(dipText.actor[f])}${loss ? ` ${T.warFides(loss)}` : ''} ${mandate.reason ? 'Hay un motivo de guerra.' : 'Sin motivo de guerra.'}${senate}</p>${env.commerceRisk ? `<p>${env.commerceRisk}</p>` : ''}
      <div class="two">${btn(L.confirmWar, 'diplo-war', `${f}/yes`, 'big-war', { icon: 'swords', disabled: !!reason, sub: reason || undefined })}${btn(T.cancel, 'diplo-war', `${f}/no`, 'big-quiet')}</div></div>`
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
    ...(annexable(s, f) ? [tile(s, f, 'annex', env, 'none', T.annex+' · 100 denarios por provincia')] : []),
  ]
  return `<div class="more"><div class="tiles">${tiles.join('')}</div>${breakBlock(s, f, env)}</div>`
}

const reasonIcon: Record<string, DIcon> = { character: 'flame', pact: 'pact', embassy: 'embassy', power: 'shield', border: 'eye', recent: 'unrest', fides: 'crown', commonEnemy: 'swords' }

const diplomaticHistory = {
  compensated:'Roma aceptó el ultimátum',defied:'Roma rechazó el ultimátum',
  contract: 'Roma cumplió un contrato comercial', embassy: 'Llegó una embajada', signed: 'Se firmó un tratado', paid: 'Roma realizó un pago',
  helped: 'Roma prestó ayuda', attack: 'Roma lanzó un ataque', broke: 'Se rompió un pacto',
  ignored: 'Roma ignoró una petición', refused: 'Se rechazó una petición',
  demanded: 'Roma exigió un tributo', forgave: 'Roma perdonó un impago',
} satisfies Record<keyof typeof dipRules.events, string>

function negotiationCard(s: DiplomacyState, f: FactionId, env: DipEnv) {
  const draft = env.negotiation
  if (!draft || draft.faction !== f) return ''
  const terms = negotiationTerms(s, f, draft.action, draft.condition, env, draft.round, draft)
  const available = env.world.territories?.faction === f ? env.world.territories : undefined
  const interventions = foreignOptions(s, f, env.world)
  const territorialChoice = (direction: 'give' | 'receive' | 'giveMore' | 'receiveMore', label: string) => {
    const chosen = draft[direction]
    const first = direction === 'giveMore' ? 'give' : direction === 'receiveMore' ? 'receive' : direction
    const options = (available?.[first] ?? []).filter(entry => first === direction || entry.id !== draft[first])
    if (first !== direction && !chosen && (!draft[first] || !options.length)) return ''
    if (!options.length && !chosen) return ''
    const unavailable = chosen && !options.some(entry => entry.id === chosen)
    return `<label class="territorial-choice">${label}
      <select data-change="diplo-territory" data-direction="${direction}" ${options.length || chosen ? '' : 'disabled'}>
        <option value="">${options.length || chosen ? 'Ninguna región' : 'Sin regiones disponibles'}</option>
        ${unavailable ? `<option value="${chosen}" selected>${regionName(chosen)} · no disponible</option>` : ''}
        ${options.map(({ id }) => `<option value="${id}" ${chosen === id ? 'selected' : ''}>${regionName(id)}</option>`).join('')}
      </select>
    </label>`
  }
  const tradeReason = env.world.embargo ? 'Hay un embargo comercial.' : hasTradeRights(s, f, env.year) ? 'El acuerdo ya está vigente.' : draft.action === 'client' ? 'El vasallaje se negocia sin esta condición.' : ''
  const mapCount = env.world.mapRegions?.[f] ?? 0
  const canRequest = terms.cost <= env.coins
  const submitReason = blocked(s, f, draft.action, env, draft.condition) || terms.reason || (canRequest ? '' : 'Faltan denarios.')
  const acceptance = 'Aceptación ' + num(Math.round(terms.chance * 100)) + ' %'
  const preset = (id: string, label: string, reason: string, detail = '') =>
    btn(label, 'diplo-preset', f + '/' + id, 'big-quiet', { disabled: !!reason, sub: reason || detail || undefined })
  const limits = (value: number) => ({ disabled: value >= 2, sub: value >= 2 ? 'Límite alcanzado' : undefined })
  const controls = (clause: 'trade' | 'maps' | 'access', label: string, reason: string, detail: string) =>
    btn(`${draft[clause] ? 'Quitar' : 'Añadir'} ${label}`, 'diplo-clause', `${f}/${clause}`, 'big-quiet', { disabled: !!reason, sub: reason || detail })
  const payment = terms.payment > 0 ? `Roma ofrece ${num(terms.payment)} denarios`
    : terms.payment < 0 ? `Roma pide ${num(-terms.payment)} denarios` : 'Sin pago único'
  const step = paymentStep(env.era)
  const temper = traitsOf(s, f).temper
  const lines = temper >= 4 ? ['Hablad claro. Roma conoce nuestro precio.', 'Aún podéis mejorar la oferta.', 'Son nuestras últimas condiciones.']
    : ['Escucharemos la propuesta de Roma.', 'Podemos acercar nuestras posiciones.', 'Presentemos estos términos al consejo.']
  const tribute = terms.tribute && terms.amount !== undefined
    ? ` · ${num(terms.amount)} denarios al año ${terms.tribute === 'in' ? 'para Roma' : 'para ellos'}` : ''
  return `<section class="ds-esteem negotiation"><h4>${uiText.dipAction[draft.action]} con ${dipText.actor[f]}</h4>
    <div class="ds-facts">${frame(f, 'sm')}<p>${lines[draft.round]} <small>Ronda ${num(draft.round + 1)} de 3</small></p></div>
    <p class="dip-chance" aria-live="polite">${acceptance}${tribute}${terms.cost ? ` · Coste inicial ${num(terms.cost)}` : ''}</p>
    <div class="stack">
      <div class="two presets">
        ${relationOf(s,f).war ? preset('peace','Paz con tributo',blocked(s,f,'peace',env,'weTribute'),'Roma paga cada año') : `
        ${preset('trade','Comercio y paso',blocked(s,f,'exchange',env) || (env.world.embargo ? 'Embargo comercial' : hasTradeRights(s,f,env.year) && hasMilitaryAccess(s,f,env.year) ? 'Ambos vigentes' : ''))}
        ${preset('alliance','Alianza',blocked(s,f,'alliance',env))}
        ${available?.give.length ? preset('give','Ceder región',blocked(s,f,'exchange',env),regionName(available.give[0].id)) : ''}`}
      </div>
      ${controls('trade', 'derechos comerciales', tradeReason, `${num(commercialRightsYears)} años con aranceles reducidos y rutas protegidas`)}
      ${controls('access', 'paso militar', hasMilitaryAccess(s, f, env.year) ? 'El permiso ya está vigente.' : '',
        `${num(militaryAccessYears)} años de tránsito terrestre`)}
      ${controls('maps', 'información cartográfica', mapCount ? '' : 'Ya conoces sus regiones visibles.', mapCount === 1 ? '1 región nueva' : `${num(mapCount)} regiones nuevas`)}
      ${territorialChoice('give', 'Región que ofrece Roma')}
      ${territorialChoice('giveMore', 'Segunda región ofrecida')}
      ${territorialChoice('receive', 'Región que pide Roma')}
      ${territorialChoice('receiveMore', 'Segunda región solicitada')}
      ${available?.give.length || available?.receive.length ? '<small>Consejo de Roma · Puedes negociar regiones conocidas sin tropas ni disputas. Roma queda fuera.</small>' : ''}
      ${interventions.length || draft.clause ? `<label class="territorial-choice">Política exterior
        <select data-change="diplo-foreign"><option value="">Sin condiciones</option>
        ${interventions.map(({action, target}) => `<option value="${action}/${target}" ${draft.clause === action && draft.target === target ? 'selected' : ''}>${clauseNames[action]}${action === 'withdraw' ? '' : ' · ' + dipText.actor[target]}</option>`).join('')}</select></label>` : ''}
      ${terms.tribute ? `<div class="two">${btn('Bajar tributo', 'diplo-clause', f + '/lower', 'big-quiet', limits(-(draft.tributeStep ?? 0)))}${btn('Subir tributo', 'diplo-clause', f + '/raise', 'big-quiet', limits(draft.tributeStep ?? 0))}</div>` : ''}
      <p>${payment}</p>
      <div class="two">${btn(`Pedir +${num(step)}`, 'diplo-clause', `${f}/ask`, 'big-quiet', { disabled: terms.payment <= -4 * step, sub: terms.payment <= -4 * step ? 'Límite alcanzado' : undefined })}
        ${btn(`Ofrecer +${num(step)}`, 'diplo-clause', `${f}/pay`, 'big-quiet', { disabled: terms.payment >= 4 * step, sub: terms.payment >= 4 * step ? 'Límite alcanzado' : undefined })}</div>
    </div>
    <div class="stack">
      ${btn(draft.pressure ? 'Retirar ultimátum' : 'Plantear ultimátum', 'diplo-clause', f + '/pressure', 'big-quiet', { disabled: !draft.pressure && s.fides < 6, sub: !draft.pressure && s.fides < 6 ? 'Necesitas 6 de Fides.' : '−6 de Fides al presentar. Depende de la fuerza relativa.' })}
      ${env.counter && env.counter.year === env.year ? `<div class="notice"><b>Consejo de Roma · Contraoferta de ${dipText.actor[f]}</b>
        <p>Pago único de Roma: ${num(env.counter.payment)} denarios.${env.counter.removeAccess ? ' Retira la petición de paso.' : ''} Se mantienen las demás cláusulas.</p>
        ${btn('Aplicar y revisar', 'diplo-counter', f, 'big-quiet')}</div>` : ''}
      ${btn('Presentar términos', 'diplo-negotiate-send', f, 'big-primary', { icon: 'pact', disabled: !!submitReason, sub: submitReason || acceptance })}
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
    ${(env.envoys ?? []).map(hero => btn(hero.name, 'diplo-embark', `${f}/${hero.id}`, 'tile', { icon: 'pact', sub: `Nivel ${num(hero.level)}` })).join('')}</div>
    ${btn('Volver a la ficha', 'diplo-embassy-cancel', f, 'why-btn', { icon: 'chevron' })}</section>` : ''
  const main = r.war ? '' : `<div class="tiles three">${tile(s, f, 'embassy', env)}${tile(s, f, 'nap', env)}${tile(s, f, 'alliance', env)}${tile(s, f, 'exchange', env)}</div>`
  const missionNote = mission ? `<p class="rivals">${dIcon('embassy')}<span>Embajada en camino · llega en ${t.monthless(mission.arrives)}</span></p>` : ''
  const moreBtn = btn(`${T.more}`, 'diplo-more', '', `big-quiet more-btn ${env.more ? 'open' : ''}`, { icon: 'chevron' })
  const rivals = kinOf(s, f).rivals
  const rivalNote = rivals.length ? `<p class="rivals">${dIcon('swords')}<span>${T.rivals(rivals.map(g => dipText.actor[g]).join(', '))}</span></p>` : ''
  const hue = hueOf(f)
  const territories = (env.places ?? []).map(place => `<li><strong>${place.name}</strong>${place.port ? ' · Puerto' : ''}<div class="button-row">
    ${btn('Ver en el mapa', 'map', place.id, 'big-quiet')}
    ${!r.war ? btn('Comerciar', 'diplo-route', place.id, 'big-quiet', { icon: 'coins' }) : ''}</div></li>`).join('')
  const territoryPanel = territories ? `<details class="dip-history"><summary>Territorios conocidos</summary><ul>${territories}</ul></details>` : ''
  const history = r.events.length ? `<details class="dip-history"><summary>Historial diplomático</summary><ol>${[...r.events].reverse().map(e =>
    `<li><b>${t.monthless(e.year)}</b> · ${diplomaticHistory[e.kind]}</li>`).join('')}</ol></details>` : ''
  return `<article class="dossier ${r.war ? 'war' : ''} ${alert ? 'rumor' : ''} st-${stageOf(total)}" data-faction="${f}" style="--h:${hue}">
    <header class="ds-hero">${frame(f, 'lg')}<div class="ds-id"><h3>${dipText.actor[f]}</h3>${traitBadges(f, traitsOf(s, f))}${r.war ? warSeal() : ''}</div></header>
    ${alert ? `<div class="alert-card betrayal inline">${dIcon('dagger', 'huge')}<div><h4>${T.rumor}</h4><p>${T.rumorNote}</p></div></div>` : ''}
    <section class="ds-esteem"><div class="row"><span class="ds-stage">${T.attitude}: <b>${r.war?'En guerra':T.stage[stageOf(total)]}</b></span><strong class="val ${total < 0 ? 'neg' : 'pos'}">${signed(total)}</strong></div>
      ${gauge(total, T.attitude, true)}
      <div class="ticks" aria-hidden="true"><span>${T.stage.hostile}</span><span>${T.stage.neutral}</span><span>${T.stage.allied}</span></div>
      ${chips}${btn(env.why ? T.hideWhy : T.why, 'diplo-why', '', 'why-btn', { icon: 'chevron' })}</section>
    <div class="ds-facts"><span class="fact">${dIcon('shield')}<span>Poder global: <b>${strengthLabel(ratio)}</b> · No mide la defensa de cada plaza</span></span>
      <span class="fact">${pips(threatOf(s, f, env.world), 'threat', L.threat)}<small>${L.threat}</small></span><span class="fact">${pips(nearnessOf(f), 'near', L.near)}<small>${L.near}</small></span></div>
    ${status(s, f)}${hasTradeRights(s, f, env.year) ? `<p class="rivals">${dIcon('coins')}<span>Derechos comerciales hasta ${t.monthless(r.tradeUntil!)}.</span></p>` : ''}${hasMilitaryAccess(s, f, env.year)
      ? `<p class="rivals">${dIcon('shield')}<span>Paso militar hasta ${t.monthless(r.accessUntil!)}.</span></p>` : ''}${rivalNote}${history}${territoryPanel}
    ${peace}${main}${missionNote}${embassyList}
    <div class="stack">${moreBtn}</div>${env.more ? moreBlock(s, f, env) : ''}
    <div class="danger-zone">${warBlock(s, f, env)}</div></article>`
}

// ── Avisos dramaticos ──────────────────────────────────────────────────────────
const alertCard = (kind: string, icon: DIcon, from: FactionId, title: string, text: string, buttons: string) =>
  `<article class="alert-card ${kind}" style="--h:${hueOf(from)}">${frame(from, 'sm')}<span class="al-ico">${dIcon(icon, 'huge')}</span>
    <div class="al-body"><h4>${title}</h4><p>${text}</p></div><div class="al-btns">${buttons}</div></article>`

export function diplomacyPanel(s: DiplomacyState, env: DipEnv): string {
  s = currentDiplomacy(s, env.year)
  const open = env.open && s.relations[env.open] && isActive(env.open, env.year) ? env.open : undefined
  if (open && env.negotiation?.faction === open)
    return `<div class="diplo"><article class="dossier" data-faction="${open}">${negotiationCard(s, open, env)}</article></div>`
  const head = `<header class="dp-hero"><div class="dp-art">${diploBackdrop()}</div><div class="dp-body"><div class="dp-top"><h2>${T.title}</h2>
    <span class="dp-coins" title="${T.coins}">${dIcon('coins')}<b>${num(Math.floor(env.coins))}</b></span></div>${fides(s, env.fides)}</div></header>
    ${env.fides ? `<p class="fides-text">${T.fidesText}</p>` : ''}`
  if (open) return `<div class="diplo">${head}<div class="stack">${btn(T.back, 'diplo-open', '', 'back-btn', { icon: 'back' })}</div>${sheet(s, open, env)}</div>`
  const rumors = factionIds.filter(f => s.warnings[f] !== undefined && s.relations[f]).map(f =>
    alertCard('betrayal', 'dagger', f, T.rumor, T.rumorNote, btn(L.embassyCalm, 'diplo-embassy-ask', f, 'big-primary', { icon: 'embassy', disabled: !!blocked(s, f, 'embassy', env), title: blocked(s, f, 'embassy', env), sub: blocked(s, f, 'embassy', env) || undefined })
      + btn(T.more, 'diplo-open', f, 'big-quiet'))).join('')
  const offers = s.offers.map(o => alertCard('peace', 'dove', o.from, T.offer, T.offerText(dipText.actor[o.from], o.tribute, o.hostages),
    btn(T.accept, 'diplo-offer', `${o.id}/yes`, 'big-primary', { icon: 'dove' }) + btn(T.refuse, 'diplo-offer', `${o.id}/no`, 'big-quiet danger'))).join('')
  const arrears = s.arrears.map(a => alertCard('arrear', 'coins', a.from, T.arrears, T.arrearText(dipText.actor[a.from], a.amount),
    btn(T.demandArrear, 'diplo-arrear', `${a.id}/demand`, 'big-primary', { icon: 'coins' }) + btn(T.forgive, 'diplo-arrear', `${a.id}/forgive`, 'big-quiet') + btn(T.warArrear, 'diplo-arrear', `${a.id}/war`, 'big-quiet danger', { icon: 'swords' }))).join('')
  const demands = s.demands.map(d => alertCard('demand', 'unrest', d.from, L.demand, T.demandText(dipText.actor[d.from], d.amount),
    btn(T.accept, 'diplo-answer', `${d.id}/yes`, 'big-primary') + btn(T.refuse, 'diplo-answer', `${d.id}/no`, 'big-quiet danger'))).join('')
  const requests = s.requests.map(q => alertCard('help', 'help', q.from, L.help, T.helpText(dipText.actor[q.from], q.against ? dipText.actor[q.against] : undefined),
    btn(T.helpBtn(helpCost(env.era)), 'diplo-help', `${q.id}/yes`, 'big-primary', { icon: 'help', disabled: env.coins < helpCost(env.era), sub: env.coins < helpCost(env.era) ? 'Faltan denarios.' : undefined }) + btn(T.ignoreBtn, 'diplo-help', `${q.id}/no`, 'big-quiet danger'))).join('')
  const alerts = rumors + offers + arrears + demands + requests
  const sort = env.sort ?? 'priority'
  // El motor proporciona el censo del año. Si solo se dispone de la era,
  // se conserva su catálogo, pero no se arrastran guerras de épocas pasadas.
  const available = env.world.active ?? actorsOf(env.era)
  const shown = sortFactions(shownFactions(s, env.era).filter(f => available.includes(f) || isActive(f, env.year)), sort, s, env.year, env.world)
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
