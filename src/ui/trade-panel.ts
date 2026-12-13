// Panel de comercio (HTML en cadena, como panels.ts): mercado, rutas y política (annona, collegia, moneda).
// Todas las acciones llevan el prefijo `trade-`. `handleTradeAction` aplica la acción y devuelve el nuevo estado.
import { baseGoods, collegia, collegiumIds, goods, isLuxury, luxuryIds, tradeRules, type MarketId } from '../data/goods'
import type { Stock } from '../data/rules'
import { collegiumText, goodText, regionLabel, tradeErrors, tt } from '../data/text-trade'
import type { Era, Mods, RegionId } from '../game/contracts'
import { CurrencyFault, debase, isFrozen, priceIndex, proclaimEdict, quoteDebasement, revokeEdict } from '../game/currency'
import {
  annonaCost, buyVehicle, capacityPool, contractOffer, createRoute, dissolveCollegium, foundCollegium, levelFor, quoteRoute, removeRoute,
  sellSurplus, setAnnona, spreadOf, surplusKeep, tradeGoods, TradeFault, trend, unitPrice, usedCapacity, validateRoute, vehicleCost, vehicleUpkeep,
  type Pay, type RouteInput, type RouteKind, type TradeFacts, type TradeState, type Vehicle,
} from '../game/trade'
import { delta, num, percent, stockString } from './format'
import { icon } from './icons'
import './trade.css'
import { annonaArt, glyph, goodPict, goodTint, marketBackdrop, routeMap, sparkline } from './trade-art'

export type Lot = 1 | 10 | 50 | 200
export type TradeTab = 'market' | 'routes' | 'policy'
export type RouteDraft = { to?: RegionId; kind: RouteKind; export: MarketId; import: MarketId; capacity: number }
export const initialDraft = (): RouteDraft => ({ kind: 'land', export: 'wheat', import: 'wine', capacity: 10 })

export type TradeView = {
  slice: TradeState
  /** Existencias de la ciudad (recursos base y denarios). */
  stock: Stock
  influence: number
  /** Tope de cada almacén y trigo que come la ciudad al año (para «vender excedente»). */
  caps?: Stock
  grain?: number
  era: Era
  year: number
  people: number
  /** Recaudación anual de impuestos (base de la devaluación). */
  taxes: number
  mods: Mods
  facts: TradeFacts
  fleets?: readonly { id: string; name: string }[]
  contractEsteem?: boolean
  regionName?: (id: RegionId) => string
  lot?: Lot
  tab?: TradeTab
  draft?: RouteDraft
}
export type TradeResult = {
  slice: TradeState
  stock?: Partial<Stock>
  influence?: number
  lot?: Lot
  tab?: TradeTab
  draft?: RouteDraft
  /** Texto de error en castellano si la acción no se pudo aplicar. */
  error?: string
}

const lots: Lot[] = [1, 10, 50, 200]
const capacities = [5, 10, 15, 20, 30, 40, 60, 80]
const goodName = (id: MarketId) => goodText[id][0]
const have = (view: TradeView, id: MarketId) => isLuxury(id) ? view.slice.luxuries[id] : view.stock[id]
const sign = (n: number) => n > 0 ? 'gain' : n < 0 ? 'loss' : ''
const names = (view: TradeView) => view.regionName ?? regionLabel
const money = (n: number) => `${n < 0 ? '−' : ''}${num(Math.abs(Math.round(n)))}`

const action = (label: string, command: string, value: string, opts: { css?: string; disabled?: boolean; small?: string; title?: string } = {}) =>
  `<button type="button" class="${opts.css ?? 'quiet'}" data-action="${command}" data-value="${value}" ${opts.disabled ? 'disabled' : ''}${opts.title ? ` title="${opts.title}" aria-label="${opts.title}"` : ''}>
    <span>${label}</span>${opts.small ? `<small>${opts.small}</small>` : ''}</button>`
const tryQuote = (view: TradeView, id: MarketId, units: number) => {
  try { return tradeGoods(view.slice, id, units, view.stock, view.mods, view.facts.marketLevel).coins } catch { return undefined }
}
const coinsChip = (n: number, cls = '') => `<span class="tr-coins ${cls}">${icon('coins')}<b>${num(n)}</b></span>`
const tarrow = (dir: -1 | 0 | 1) => `<svg class="tarrow ${dir > 0 ? 'up' : dir < 0 ? 'down' : 'flat'}" viewBox="0 0 12 12" aria-hidden="true">${dir === 0 ? '<rect x="2" y="5" width="8" height="2" rx="1"/>' : '<path d="M6 2 10.500 9.500h-9Z"/>'}</svg>`
/** Barra de capacidad con relleno animado; `warn` cuando casi no queda sitio. */
const capBar = (used: number, total: number, cls = '') => {
  const pct = total > 0 ? Math.min(100, Math.round(used / total * 100)) : 0
  return `<div class="cap-bar ${cls} ${pct >= 90 ? 'full' : ''}" role="progressbar" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="${used}" style="--pct:${pct}%"><i></i></div>`
}

// ── Cabecera común ─────────────────────────────────────────────────────────────
function hero(view: TradeView) {
  const f = view.facts, s = view.slice
  const used = usedCapacity(s, 'land') + usedCapacity(s, 'sea')
  const pool = capacityPool(s, 'land', f, view.mods) + capacityPool(s, 'sea', f, view.mods)
  const idx = Math.round(priceIndex(s) * 100) / 100
  return `<header class="tr-hero"><div class="tr-hero-art">${marketBackdrop()}</div>
    <div class="tr-hero-body"><div class="tr-hero-top"><h2>${tt.market}</h2>${coinsChip(Math.floor(view.stock.coins), 'big')}</div>
      <div class="tr-hero-chips">
        <span class="tr-chip" title="${tt.priceIndex}">${icon('trade')} Precios ×${num(idx)}</span>
        <span class="tr-chip" title="${tt.spread}">Margen ${percent(Math.round(spreadOf(view.mods, f.marketLevel) * 100))}</span>
        <span class="tr-chip lvl" title="Nivel del Mercado">${icon('market')} Mercado ${f.marketLevel}</span>
        ${isFrozen(s) ? `<span class="tr-chip bad">${icon('lock')}${tt.frozen}</span>` : ''}
      </div>
      <div class="tr-merchants" title="Capacidad de los mercaderes">${glyph('land', 'sm')}${capBar(used, pool)}<span>Capacidad ${num(used)}/${num(pool)}</span></div></div></header>`
}

// ── Mercado ────────────────────────────────────────────────────────────────────
function marketCard(view: TradeView, id: MarketId) {
  const lot = view.lot ?? 10
  const t = trend(view.slice, id)
  const buy = tryQuote(view, id, lot)
  const sell = tryQuote(view, id, -lot)
  const ratio = view.slice.prices[id] / goods[id].price
  const pct = Math.round((ratio - 1) * 100)
  const level = ratio > 1.01 ? 'rich' : ratio < 0.99 ? 'cheap' : 'even'
  const lux = isLuxury(id) ? `<span class="mk-badges">${goods[id].happiness ? `<span class="mk-badge" title="${tt.happiness}">${icon('happy')}+${goods[id].happiness}</span>` : ''}${goods[id].culture ? `<span class="mk-badge" title="${tt.culture}">${icon('culture')}+${goods[id].culture}</span>` : ''}</span>` : ''
  const price = Math.round(unitPrice(view.slice, id) * 100) / 100
  return `<article class="mk-card ${level}" style="--tint:${goodTint[id]}" data-good="${id}">
    <div class="mk-top">
      <span class="mk-pict">${goodPict(id)}</span>
      <div class="mk-name"><h4>${goodName(id)}</h4><span class="mk-stock" title="${tt.stock}">${num(have(view, id))}</span>${lux}</div>
      <div class="mk-price" title="Denarios por unidad"><strong>${num(price)}</strong>
        <span class="mk-trend ${t > 0 ? 'up' : t < 0 ? 'down' : 'flat'}" role="img" aria-label="${t > 0 ? tt.up : t < 0 ? tt.down : tt.flat}">${tarrow(t as -1 | 0 | 1)}<small class="${ratio > 1 ? 'rich' : ratio < 1 ? 'cheap' : ''}">${pct === 0 ? '0' : delta(pct)} %</small></span></div>
      ${sparkline(id, unitPrice(view.slice, id), view.slice.open[id] * (unitPrice(view.slice, id) / view.slice.prices[id]), view.slice.priceHistory?.map(entry => entry.prices[id]))}
    </div>
    <div class="mk-ops">
      ${action('Vender', 'trade-sell', `${id}/${lot}`, { css: 'mk-sell', disabled: sell === undefined, small: sell === undefined ? '' : `+${num(sell)}`, title: `Vender ${lot} ${goodName(id)}` })}
      <span class="mk-lot" aria-hidden="true">×${lot}</span>
      ${action('Comprar', 'trade-buy', `${id}/${lot}`, { css: 'mk-buy primary', disabled: buy === undefined, small: buy === undefined ? '' : `−${num(buy)}`, title: `Comprar ${lot} ${goodName(id)}` })}
    </div></article>`
}
/** Existencias que se conservan al vender el excedente (nada si la vista no trae los topes). */
function surplusKeepOf(view: TradeView) {
  return Object.fromEntries(baseGoods.map(id => [id, view.caps ? surplusKeep(id, view.caps[id], view.grain ?? 0) : Infinity])) as Record<typeof baseGoods[number], number>
}
function surplusCard(view: TradeView) {
  if (!view.caps) return ''
  let sale: number | undefined
  try { sale = sellSurplus(view.slice, view.stock, surplusKeepOf(view), view.mods, view.facts.marketLevel).coins } catch { sale = undefined }
  const keep = surplusKeepOf(view)
  const hasSurplus = baseGoods.some(id => view.stock[id] - keep[id] >= 1)
  const auto = !!view.slice.autoSell
  return `<div class="card tr-surplus"><div class="tr-surplus-row">
      ${action(`${icon('coins')} Vender excedente`, 'trade-surplus', '', { css: 'primary', disabled: sale === undefined, small: sale === undefined ? (hasSurplus ? 'Mercado saturado' : 'Nada que sobre') : `+${num(sale)}`,
        title: 'Vende lo que sobra por encima de la reserva (trigo para dos años, 40 % del resto)' })}
      <button type="button" class="${auto ? 'primary' : 'quiet'}" role="switch" aria-checked="${auto}" data-action="trade-autosell" data-value="${auto ? 'off' : 'on'}"
        title="Al acabar el año, lo que no cabe en el almacén se vende en vez de perderse"><span>Venta automática</span><small>${auto ? 'Activada' : 'Desactivada'}</small></button>
    </div><p class="tr-meta">Vender mucho de golpe hunde el precio; se recupera poco a poco.</p></div>`
}
export function marketPanel(view: TradeView) {
  const lot = view.lot ?? 10
  return `<section class="trade-market">
    ${surplusCard(view)}
    <div class="trade-lots" role="group" aria-label="${tt.lot}"><span class="lots-label">${tt.lot}</span>${lots.map(l =>
      `<button type="button" class="${l === lot ? 'primary' : 'quiet'}" data-action="trade-lot" data-value="${l}" aria-pressed="${l === lot}">×${l}</button>`).join('')}</div>
    <h3 class="tr-group">${tt.basics}</h3><div class="mk-grid">${baseGoods.map(id => marketCard(view, id)).join('')}</div>
    <h3 class="tr-group">${tt.luxuries}</h3><div class="mk-grid">${luxuryIds.map(id => marketCard(view, id)).join('')}</div>
  </section>`
}

// ── Rutas ──────────────────────────────────────────────────────────────────────
/** Borrador inicial: el par exportar/importar más rentable hacia el primer destino (antes «trigo por vino» perdía denarios). */
function defaultDraft(view: TradeView): RouteDraft {
  const base = initialDraft()
  const { to } = draftTarget(view, base)
  if (!to) return base
  const ids = [...baseGoods, ...luxuryIds] as MarketId[]
  let best = base
  let top = -Infinity
  for (const out of ids) for (const into of ids) {
    if (out === into) continue
    const q = quoteRoute(view.slice, { to, kind: 'land', export: out, import: into, capacity: base.capacity }, view.facts, view.mods, have(view, out))
    if (q.units > 0 && q.profit > top) { top = q.profit; best = { ...base, export: out, import: into } }
  }
  return best
}
const draftOf = (view: TradeView) => view.draft ?? defaultDraft(view)
const routeQuote = (view: TradeView, route: RouteInput) => quoteRoute(view.slice, route, view.facts, view.mods, have(view, route.export))
const tradeFlow = (route: RouteInput, q: ReturnType<typeof quoteRoute>) =>
  `<div class="rt-flow"><span class="rt-good">${goodPict(route.export)}<b>${num(q.units)}</b></span><span class="rt-arrow" aria-hidden="true">${icon('arrow')}</span><span class="rt-good">${goodPict(route.import)}<b>${num(q.importUnits)}</b></span></div>`
const riskChip = (q: ReturnType<typeof quoteRoute>) =>
  `<span class="tr-chip risk ${q.risk >= 0.25 ? 'bad' : q.risk <= 0.1 ? 'ok' : ''}" title="${tt.risk}">${icon('shield')}${percent(Math.round(q.risk * 100))}</span>`
const escapeText = (value: string) => value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

function contractCard(view: TradeView) {
  const active = view.slice.contract
  const offer = active ?? contractOffer(view.slice, view.facts, view.year, view.era)
  if (!offer) return ''
  const ready = have(view, offer.good) >= offer.amount
  const year = `${Math.abs(offer.deadline)} ${offer.deadline < 0 ? 'a. C.' : 'd. C.'}`
  return `<article class="rt-card">
    <header>${icon('pact')}<div><h4>Contrato · ${names(view)(offer.to)}</h4><span class="tr-meta">Hasta ${year}</span></div></header>
    <p>${goodPict(offer.good)} ${num(offer.amount)} de ${goodName(offer.good)} · ${num(offer.coins)} denarios</p>
    <div class="button-row">${active
      ? action('Entregar por denarios', 'trade-contract-deliver', 'coins', { css: 'primary', disabled: !ready }) +
        (view.contractEsteem ? action('Entregar por estima', 'trade-contract-deliver', 'esteem', { css: 'quiet', disabled: !ready }) : '')
      : action('Aceptar contrato', 'trade-contract-accept', '', { css: 'primary' })}</div></article>`
}

function escortOptions(view: TradeView, id: number, assigned: string | undefined) {
  const fleets = view.fleets ?? []
  if (!fleets.length && !assigned) return ''
  const selected = fleets.find(fleet => fleet.id === assigned)
  return `<details class="rt-escorts"><summary>${selected ? `Escolta · ${escapeText(selected.name)}` : 'Asignar escolta'}</summary>
    <div class="button-row">${fleets.filter(fleet => fleet.id !== assigned).map(fleet =>
      action(escapeText(fleet.name), 'trade-escort', `${id}:${escapeText(fleet.id)}`, { css: 'quiet' })).join('')}
    ${assigned ? action('Retirar escolta', 'trade-escort', String(id), { css: 'quiet' }) : ''}</div></details>`
}

function routeCard(view: TradeView, id: number) {
  const route = view.slice.routes.find(r => r.id === id)!
  const q = routeQuote(view, route)
  const embargo = view.facts.regions[route.to]?.embargo
  const commercial = view.facts.agreements?.commercial?.includes(route.to)
  return `<article class="rt-card ${route.kind} ${q.units < 1 ? 'idle' : ''}">
    <header>${glyph(route.kind, 'lg')}<div><h4>${names(view)(route.to)}</h4><span class="tr-meta">${tt[route.kind]} · ${num(route.capacity)} ${tt.perYear}</span></div>
      <strong class="rt-profit ${sign(q.profit)}" title="${tt.profit}">${q.profit > 0 ? '+' : ''}${money(q.profit)}<small>/año</small></strong></header>
    ${tradeFlow(route, q)}
    <footer>${riskChip(q)}<span class="tr-chip" title="${tt.customs}">${icon('scroll')}${percent(Math.round(q.customs * 100))}</span><span class="tr-chip" title="${tt.portoria}">${icon('coins')}+${num(q.portoria)}</span>
      ${action(icon('trash'), 'trade-route-remove', String(id), { css: 'quiet danger rt-remove', title: tt.remove })}</footer>
    ${route.kind === 'sea' ? escortOptions(view, id, route.escort) : ''}
    ${embargo ? `<p class="blocked">${tradeErrors.embargo}</p>` : q.units < 1 ? `<p class="blocked">${tt.idle}</p>` : ''}
    ${commercial ? '<p class="notice">Acuerdo comercial vigente</p>' : ''}</article>`
}
const select = (field: string, value: string, options: [string, string][]) =>
  `<select data-change="trade-draft" data-field="${field}" aria-label="${field}">${options.map(([v, label]) =>
    `<option value="${v}" ${v === value ? 'selected' : ''}>${label}</option>`).join('')}</select>`
/** Destinos posibles del borrador (los puertos para el mar) y el elegido. Lo comparten el formulario y la acción de crear. */
function draftTarget(view: TradeView, d: RouteDraft) {
  const destinations: RegionId[] = (Object.keys(view.facts.regions) as RegionId[]).filter(r => r !== 'roma' && (d.kind === 'land' || view.facts.regions[r]?.port))
  const to = d.to && destinations.includes(d.to) ? d.to : destinations[0]
  return { destinations, to }
}
const goodPicker = (field: 'export' | 'import', value: MarketId) =>
  `<div class="gp" role="radiogroup" aria-label="${field === 'export' ? tt.exportLabel : tt.importLabel}">${([...baseGoods, ...luxuryIds] as MarketId[]).map(id =>
    `<button type="button" role="radio" aria-checked="${id === value}" class="gp-item ${id === value ? 'on' : ''}" style="--tint:${goodTint[id]}" data-action="trade-draft" data-value="${field}:${id}" title="${goodName(id)}" aria-label="${goodName(id)}">${goodPict(id)}</button>`).join('')}</div>`
function routeForm(view: TradeView) {
  const d = draftOf(view)
  const { destinations, to } = draftTarget(view, d)
  const input: RouteInput | undefined = to ? { to, kind: d.kind, export: d.export, import: d.import, capacity: d.capacity } : undefined
  const error = input ? validateRoute(view.slice, input, view.facts, view.mods) : 'unreachable'
  const q = input ? routeQuote(view, input) : undefined
  const at = capacities.indexOf(d.capacity)
  const step = (dir: -1 | 1) => String(capacities[Math.max(0, Math.min(capacities.length - 1, (at < 0 ? 1 : at) + dir))])
  const kindBtn = (k: RouteKind) => `<button type="button" role="radio" aria-checked="${d.kind === k}" class="kind-btn ${k} ${d.kind === k ? 'on' : ''}" data-action="trade-draft" data-value="kind:${k}">${glyph(k, 'lg')}<span>${tt[k]}</span></button>`
  return `<form class="card trade-form" onsubmit="return false">
    <h3>${tt.newRoute}</h3>
    <div class="kind-pick" role="radiogroup" aria-label="${tt.kind}">${kindBtn('land')}${kindBtn('sea')}</div>
    <label class="control">${tt.destination}${select('to', to ?? '', destinations.length ? destinations.map(r => [r, names(view)(r)] as [string, string]) : [['', tt.chooseDestination]])}</label>
    ${to ? `<p class="tr-meta">Produce: ${view.facts.regions[to]?.produces?.map(goodName).join(', ') || '—'}. Demanda: ${view.facts.regions[to]?.demands?.map(goodName).join(', ') || '—'}.</p>` : ''}
    <div class="gp-row"><span class="gp-label">${tt.exportLabel}</span><b>${goodName(d.export)}</b></div>${goodPicker('export', d.export)}
    <div class="gp-row"><span class="gp-label">${tt.importLabel}</span><b>${goodName(d.import)}</b></div>${goodPicker('import', d.import)}
    <div class="cap-step"><span class="gp-label">${tt.capacity}</span>
      <div class="stepper">${action('−', 'trade-draft', `capacity:${step(-1)}`, { css: 'quiet', disabled: at === 0, title: 'Menos' })}<output>${num(d.capacity)}</output>${action('+', 'trade-draft', `capacity:${step(1)}`, { css: 'quiet', disabled: at === capacities.length - 1, title: 'Más' })}</div></div>
    ${q && input ? `<div class="rt-quote">${tradeFlow(input, q)}<strong class="rt-profit ${sign(q.profit)}">${q.profit > 0 ? '+' : ''}${money(q.profit)}<small>/año</small></strong>${riskChip(q)}</div>` : ''}
    ${to && view.facts.agreements?.commercial?.includes(to) ? '<p class="notice">Acuerdo comercial · mitad de aranceles y menos riesgo.</p>' : ''}
    ${error ? `<p class="blocked">${tradeErrors[error]}</p>` : ''}
    ${to && error === 'tradeRights' ? action('Negociar derechos comerciales', 'trade-negotiate', to, { css: 'quiet' }) : ''}
    ${action(tt.create, 'trade-route-create', '', { css: 'primary', disabled: !!error })}</form>`
}
function vehicleCard(view: TradeView, kind: RouteKind) {
  const s = view.slice
  const vehicle: Vehicle = kind === 'land' ? 'caravan' : 'ship'
  const cost = vehicleCost(s, vehicle)
  const used = usedCapacity(s, kind), total = capacityPool(s, kind, view.facts, view.mods)
  const level = levelFor(kind, view.facts)
  const count = kind === 'land' ? s.caravans : s.ships
  const can = level >= 1 && view.stock.coins >= cost.coins && view.stock.wood >= cost.wood
  return `<article class="cap-card ${kind}">${glyph(kind, 'xl')}
    <div class="cap-info"><div class="cap-head"><b>${kind === 'land' ? 'Caravanas' : 'Barcos'} ×${count}</b><span>${num(used)}/${num(total)}</span></div>${capBar(used, total, kind)}
      <span class="cap-costs" title="${kind === 'land' ? 'Nivel del Mercado' : 'Nivel del Puerto'}"><span>${icon(kind === 'land' ? 'market' : 'city')}${level}</span><span>${icon('coins')}${num(cost.coins)}</span><span>${icon('wood')}${num(cost.wood)}</span></span>
      ${level < 1 ? `<span class="blocked">${kind === 'land' ? tradeErrors.noMarket : tradeErrors.noPort}</span>` : ''}</div>
    ${action('+1', 'trade-vehicle', vehicle, { css: 'primary cap-buy', disabled: !can, title: `Comprar ${kind === 'land' ? 'caravana' : 'barco'}` })}</article>`
}
export function routesPanel(view: TradeView) {
  const s = view.slice
  const d = draftOf(view)
  const { destinations, to } = draftTarget(view, d)
  const quotes = s.routes.map(r => ({ r, q: routeQuote(view, r) }))
  const total = quotes.reduce((n, x) => n + x.q.profit, 0)
  const map = routeMap({
    routes: quotes.map(({ r, q }) => ({ id: r.id, to: r.to, kind: r.kind, profit: q.profit, idle: q.units < 1 })),
    candidates: destinations, selected: to, kind: d.kind, name: names(view),
  })
  return `<section class="trade-routes">
    <div class="rt-map card">${map}<div class="rt-map-total ${sign(total)}" title="${tt.profit}">${icon('coins')}<b>${total > 0 ? '+' : ''}${money(total)}</b><small>/año</small></div></div>
    <div class="cap-pair">${vehicleCard(view, 'land')}${vehicleCard(view, 'sea')}</div>
    <p class="tr-meta">${icon('coins')} ${tt.upkeep}: ${num(vehicleUpkeep(s))} ${tt.perYear}</p>
    <h3 class="tr-group">${tt.routes}</h3>
    ${quotes.length ? quotes.map(({ r }) => routeCard(view, r.id)).join('') : `<p class="tr-meta">${tt.noRoutes}</p>`}
    ${routeForm(view)}<details><summary>Contratos de suministro</summary>${contractCard(view)}</details></section>`
}

// ── Política: annona, collegia, moneda ─────────────────────────────────────────
const collegiumIcon: Record<string, string> = { merchants: icon('coins'), builders: icon('builders'), shipowners: glyph('sea'), smiths: icon('iron'), bakers: icon('wheat') }
function annonaCard(view: TradeView) {
  const a = view.slice.annona
  const cost = annonaCost(view.slice, view.people)
  const available = view.era >= tradeRules.annona.minEra
  return `<article class="card pol-card annona ${a.active ? 'on' : ''}"><div class="pol-art">${annonaArt()}<span class="pol-badge">${icon('happy')}+${tradeRules.annona.happiness}</span></div>
    <h3>${tt.annona}</h3><p class="tr-meta">${tt.annonaText}</p>
    <div class="pol-cost" title="${tt.annonaCostLabel}">${stockString(cost)}<span class="tr-meta">${tt.perYear}</span></div>
    <div class="seg" role="group">${action(`${icon('wheat')}${tt.annonaPayWheat}`, 'trade-pay', 'wheat', { css: a.pay === 'wheat' ? 'primary' : 'quiet' })}${action(`${icon('coins')}${tt.annonaPayCoins}`, 'trade-pay', 'coins', { css: a.pay === 'coins' ? 'primary' : 'quiet' })}</div>
    ${a.active ? `<p class="blocked">${tt.annonaRevolt}</p>${action(tt.annonaOff, 'trade-annona', 'off', { css: 'quiet danger' })}`
      : action(tt.annonaOn, 'trade-annona', 'on', { css: 'primary', disabled: !available })}</article>`
}
function collegiaCard(view: TradeView) {
  return `<article class="card pol-card"><h3>${tt.collegia}</h3><p class="tr-meta">${tt.collegiaText}</p><div class="col-grid">${collegiumIds.map(id => {
    const data = collegia[id]
    const owned = view.slice.collegia.includes(id)
    const ready = view.era >= data.minEra && view.stock.coins >= data.cost.coins && view.influence >= data.cost.influence
    return `<div class="col-card ${owned ? 'owned' : ''}"><span class="col-seal">${collegiumIcon[id]}</span><div><h4>${collegiumText[id][0].replace('Collegium de ', '')}</h4><p class="tr-meta">${collegiumText[id][1]}</p></div>
      ${owned ? action(tt.dissolve, 'trade-dissolve', id, { css: 'quiet danger' })
        : action(tt.found, 'trade-found', id, { disabled: !ready, small: `${icon('coins')}${num(data.cost.coins)} ${icon('influence')}${num(data.cost.influence)}` })}</div>`
  }).join('')}</div></article>`
}
function currencyCard(view: TradeView) {
  const c = view.slice.currency
  const q = quoteDebasement(c, view.year, view.taxes, view.mods)
  const edictOk = view.era >= tradeRules.currency.edictEra
  const purity = Math.round(c.purity * 100)
  return `<article class="card pol-card"><h3>${tt.currency}</h3>
    <div class="coin-gauge"><div class="coin" style="--purity:${purity}%" title="${tt.purity}"><span>${purity}</span></div>
      <div class="coin-info"><div class="cap-head"><b>${tt.inflationLabel}</b><span>${percent(Math.round(c.inflation * 100))}</span></div>${capBar(Math.round(c.inflation * 100), 100, 'infl')}<span class="tr-meta">${tt.purity}: ${percent(purity)}</span></div></div>
    <p class="tr-meta">${tt.debaseText}</p>
    <div class="pol-cost">${coinsChip(q.coins, 'gain')}<span class="tr-chip bad">${icon('alert')}+${Math.round(q.inflation * 100)} %</span></div>
    ${action(tt.debase, 'trade-debase', '', { css: 'quiet danger', disabled: view.era < tradeRules.currency.mintEra })}
    <h4>${tt.edict}</h4><p class="tr-meta">${tt.edictText}</p>
    ${c.edict ? `<p class="notice">${tt.edictLeft(c.edict.years)}</p>${action(tt.edictOff, 'trade-edict', 'off', { css: 'quiet' })}`
      : action(tt.edictOn, 'trade-edict', 'on', { css: 'quiet', disabled: !edictOk || c.cooldown > 0 })}</article>`
}
export const policyPanel = (view: TradeView) =>
  `<section class="trade-policy"><details ${view.slice.annona.active?'open':''}><summary>Abastecimiento · ${view.slice.annona.active?'Anona activa':'Anona inactiva'}</summary>${annonaCard(view)}</details><details><summary>Colegios · ${view.slice.collegia.length} activos</summary>${collegiaCard(view)}</details>${currencyCard(view)}</section>`

export function tradePanel(view: TradeView) {
  const tab = view.tab ?? 'market'
  const tabs: [TradeTab, string, string][] = [['market', tt.market, icon('market')], ['routes', tt.routes, glyph('land')], ['policy', tt.policy, icon('senate')]]
  return `<div class="trade">${hero(view)}<nav class="trade-tabs" role="tablist">${tabs.map(([id, label, pict]) =>
    `<button type="button" role="tab" class="${id === tab ? 'primary' : 'quiet'}" aria-selected="${id === tab}" data-action="trade-tab" data-value="${id}">${pict}<span>${label}</span></button>`).join('')}</nav>
    ${tab === 'market' ? marketPanel(view) : tab === 'routes' ? routesPanel(view) : policyPanel(view)}</div>`
}

// ── Acciones ───────────────────────────────────────────────────────────────────
export const isTradeCommand = (command: string) => command.startsWith('trade-')
const keys = ['to', 'kind', 'export', 'import', 'capacity'] as const
/** Aplica un cambio del formulario de ruta. `value` de un selector: `campo:valor` (o usa `field` aparte). */
export function applyDraft(draft: RouteDraft, field: string, value: string): RouteDraft {
  if (!(keys as readonly string[]).includes(field)) return draft
  const next = { ...draft, [field]: field === 'capacity' ? Number(value) : value } as RouteDraft
  if (field === 'kind') next.to = undefined
  return next
}
/**
 * Ejecuta una acción `trade-*`. No modifica la vista: devuelve el nuevo `slice`, la variación de recursos
 * (`stock`, `influence`) que el motor debe aplicar y, si procede, el borrador/lote/pestaña de interfaz.
 */
export function handleTradeAction(view: TradeView, command: string, value = ''): TradeResult {
  const same: TradeResult = { slice: view.slice }
  try {
    switch (command) {
      case 'trade-tab': return { ...same, tab: value as TradeTab }
      case 'trade-lot': return { ...same, lot: Number(value) as Lot }
      case 'trade-draft': {
        const [field, ...rest] = value.split(':')
        return { ...same, draft: applyDraft(draftOf(view), field, rest.join(':')) }
      }
      case 'trade-surplus': {
        const r = sellSurplus(view.slice, view.stock, surplusKeepOf(view), view.mods, view.facts.marketLevel)
        return { slice: r.slice, stock: r.stock }
      }
      case 'trade-autosell': return { slice: { ...view.slice, autoSell: value === 'on' } }
      case 'trade-buy': case 'trade-sell': {
        const [id, units] = value.split('/')
        const n = (command === 'trade-buy' ? 1 : -1) * Number(units)
        const r = tradeGoods(view.slice, id as MarketId, n, view.stock, view.mods, view.facts.marketLevel)
        return { slice: r.slice, stock: r.stock }
      }
      case 'trade-vehicle': {
        const r = buyVehicle(view.slice, value as Vehicle, view.stock, view.facts)
        return { slice: r.slice, stock: r.stock }
      }
      case 'trade-route-create': {
        const d = draftOf(view)
        const { to } = draftTarget(view, d)
        if (!to) throw new TradeFault('unreachable')
        return { slice: createRoute(view.slice, { to, kind: d.kind, export: d.export, import: d.import, capacity: d.capacity }, view.facts, view.mods) }
      }
      case 'trade-route-remove': return { slice: removeRoute(view.slice, Number(value)) }
      case 'trade-annona': return { slice: setAnnona(view.slice, value === 'on', view.era) }
      case 'trade-pay': return { slice: setAnnona(view.slice, view.slice.annona.active, view.era, value as Pay) }
      case 'trade-found': {
        const r = foundCollegium(view.slice, value as keyof typeof collegia, view.era, { coins: view.stock.coins, influence: view.influence })
        return { slice: r.slice, stock: r.stock, influence: r.influence }
      }
      case 'trade-dissolve': return { slice: dissolveCollegium(view.slice, value as keyof typeof collegia) }
      case 'trade-debase': {
        const r = debase(view.slice.currency, view.era, view.year, view.taxes, view.mods)
        return { slice: { ...view.slice, currency: r.currency }, stock: { coins: r.coins } }
      }
      case 'trade-edict': return {
        slice: { ...view.slice, currency: value === 'on' ? proclaimEdict(view.slice.currency, view.era) : revokeEdict(view.slice.currency) },
      }
      default: return same
    }
  } catch (error) {
    if (error instanceof TradeFault || error instanceof CurrencyFault) return { ...same, error: tradeErrors[error.code] }
    throw error
  }
}
