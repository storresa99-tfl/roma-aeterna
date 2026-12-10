// Panel de comercio (HTML en cadena, como panels.ts): mercado, rutas y política (annona, collegia, moneda).
// Todas las acciones llevan el prefijo `trade-`. `handleTradeAction` aplica la acción y devuelve el nuevo estado.
import { baseGoods, collegia, collegiumIds, goods, isLuxury, luxuryIds, tradeRules, type MarketId } from '../data/goods'
import type { Stock } from '../data/rules'
import { collegiumText, goodText, regionLabel, tradeErrors, tt } from '../data/text-trade'
import type { Era, Mods, RegionId } from '../game/contracts'
import { CurrencyFault, debase, isFrozen, priceIndex, proclaimEdict, quoteDebasement, revokeEdict } from '../game/currency'
import {
  annonaCost, buyVehicle, capacityPool, createRoute, dissolveCollegium, foundCollegium, levelFor, quoteRoute, removeRoute,
  setAnnona, spreadOf, tradeGoods, TradeFault, trend, unitPrice, usedCapacity, validateRoute, vehicleCost, vehicleUpkeep,
  type Pay, type RouteInput, type RouteKind, type TradeFacts, type TradeState, type Vehicle,
} from '../game/trade'
import { breakdown, delta, line, num, percent, stockString } from './format'
import { icon } from './icons'

export type Lot = 1 | 10 | 50
export type TradeTab = 'market' | 'routes' | 'policy'
export type RouteDraft = { to?: RegionId; kind: RouteKind; export: MarketId; import: MarketId; capacity: number }
export const initialDraft = (): RouteDraft => ({ kind: 'land', export: 'wheat', import: 'wine', capacity: 10 })

export type TradeView = {
  slice: TradeState
  /** Existencias de la ciudad (recursos base y denarios). */
  stock: Stock
  influence: number
  era: Era
  year: number
  people: number
  /** Recaudación anual de impuestos (base de la devaluación). */
  taxes: number
  mods: Mods
  facts: TradeFacts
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

const lots: Lot[] = [1, 10, 50]
const capacities = [5, 10, 15, 20, 30, 40, 60, 80]
const arrows = { '-1': ['▼', 'down', tt.down], '0': ['▬', 'flat', tt.flat], '1': ['▲', 'up', tt.up] } as const
const goodName = (id: MarketId) => goodText[id][0]
const have = (view: TradeView, id: MarketId) => isLuxury(id) ? view.slice.luxuries[id] : view.stock[id]
const sign = (n: number) => n > 0 ? 'gain' : n < 0 ? 'loss' : ''
const names = (view: TradeView) => view.regionName ?? regionLabel

const action = (label: string, command: string, value: string, opts: { css?: string; disabled?: boolean; small?: string } = {}) =>
  `<button type="button" class="${opts.css ?? 'quiet'}" data-action="${command}" data-value="${value}" ${opts.disabled ? 'disabled' : ''}>
    <span>${label}</span>${opts.small ? `<small>${opts.small}</small>` : ''}</button>`
const tryQuote = (view: TradeView, id: MarketId, units: number) => {
  try { return tradeGoods(view.slice, id, units, view.stock, view.mods, view.facts.marketLevel).coins } catch { return undefined }
}

// ── Mercado ────────────────────────────────────────────────────────────────────
function marketRow(view: TradeView, id: MarketId) {
  const lot = view.lot ?? 10
  const [glyph, css, label] = arrows[String(trend(view.slice, id)) as keyof typeof arrows]
  const buy = tryQuote(view, id, lot)
  const sell = tryQuote(view, id, -lot)
  const base = goods[id].price
  const ratio = view.slice.prices[id] / base
  return `<tr class="trade-row">
    <th scope="row">${goodName(id)}</th><td class="trade-stock">${num(have(view, id))}</td>
    <td class="trade-price" title="Precio en denarios por unidad">
      <strong>${num(Math.round(unitPrice(view.slice, id) * 100) / 100)}</strong>
      <span class="trend ${css}" role="img" aria-label="${label}">${glyph}</span>
      <small class="${ratio > 1 ? 'gain' : ratio < 1 ? 'loss' : 'flat'}">${delta(Math.round((ratio - 1) * 100))} %</small>
    </td>
    <td><div class="trade-steppers">
      ${action('Vender', 'trade-sell', `${id}/${lot}`, { disabled: sell === undefined, small: sell === undefined ? '' : `+${num(sell)}` })}
      ${action('Comprar', 'trade-buy', `${id}/${lot}`, { disabled: buy === undefined, small: buy === undefined ? '' : `−${num(buy)}`, css: 'primary' })}
    </div></td></tr>`
}
export function marketPanel(view: TradeView) {
  const lot = view.lot ?? 10
  const frozen = isFrozen(view.slice)
  return `<section class="trade-market">
    <div class="trade-lots" role="group" aria-label="${tt.lot}">${lots.map(l =>
      `<button type="button" class="${l === lot ? 'primary' : 'quiet'}" data-action="trade-lot" data-value="${l}" aria-pressed="${l === lot}">${l}</button>`).join('')}</div>
    ${frozen ? `<p class="notice">${tt.frozen}</p>` : ''}
    <p class="trade-meta">${tt.spread}: ${percent(Math.round(spreadOf(view.mods, view.facts.marketLevel) * 100))} · ${tt.priceIndex}: ×${num(Math.round(priceIndex(view.slice) * 100) / 100)}</p>
    <p class="trade-meta">Lote de ${lot} unidades. Precios e importes en denarios.</p>
    <table class="market-table"><thead><tr><th scope="col">Recurso</th><th scope="col">Stock</th><th scope="col">Precio</th><th scope="col">Operar</th></tr></thead>
      <tbody><tr class="market-group"><th colspan="4" scope="rowgroup">${tt.basics}</th></tr>${baseGoods.map(id => marketRow(view, id)).join('')}</tbody>
      <tbody><tr class="market-group"><th colspan="4" scope="rowgroup">${tt.luxuries}</th></tr>${luxuryIds.map(id => marketRow(view, id)).join('')}</tbody>
    </table>
  </section>`
}

// ── Rutas ──────────────────────────────────────────────────────────────────────
const routeLines = (view: TradeView, route: RouteInput) => {
  const q = quoteRoute(view.slice, route, view.facts, view.mods, have(view, route.export))
  return { q, html: breakdown([
    line(tt.exportLabel, `${num(q.units)} ${goodName(route.export)}`),
    line(tt.receives, `${num(q.importUnits)} ${goodName(route.import)}`),
    line(tt.profit, `<span class="${sign(q.profit)}">${delta(Math.round(q.profit))}</span>`),
    line(tt.risk, percent(Math.round(q.risk * 100))),
    line(tt.customs, percent(Math.round(q.customs * 100))),
    line(tt.portoria, `+${num(q.portoria)}`),
  ]) }
}
function routeCard(view: TradeView, id: number) {
  const route = view.slice.routes.find(r => r.id === id)!
  const { q, html } = routeLines(view, route)
  return `<article class="card trade-route">
    <header><span class="tag">${tt[route.kind]}</span><h4>${names(view)(route.to)}</h4></header>
    <p class="trade-meta">${goodName(route.export)} ⇄ ${goodName(route.import)} · ${route.capacity} ${tt.perYear}</p>
    ${html}${q.units < 1 ? `<p class="blocked">${tt.idle}</p>` : ''}
    ${action(tt.remove, 'trade-route-remove', String(id), { css: 'quiet danger' })}</article>`
}
const select = (field: string, value: string, options: [string, string][]) =>
  `<select data-change="trade-draft" data-field="${field}" aria-label="${field}">${options.map(([v, label]) =>
    `<option value="${v}" ${v === value ? 'selected' : ''}>${label}</option>`).join('')}</select>`
function routeForm(view: TradeView) {
  const d = view.draft ?? initialDraft()
  const destinations: RegionId[] = (Object.keys(view.facts.regions) as RegionId[]).filter(r => r !== 'roma' && (d.kind === 'land' || view.facts.regions[r]?.port))
  const to = d.to && destinations.includes(d.to) ? d.to : destinations[0]
  const input: RouteInput | undefined = to ? { to, kind: d.kind, export: d.export, import: d.import, capacity: d.capacity } : undefined
  const error = input ? validateRoute(view.slice, input, view.facts, view.mods) : 'unreachable'
  const goodOptions = ([...baseGoods, ...luxuryIds] as MarketId[]).map(id => [id, goodName(id)] as [string, string])
  return `<form class="card trade-form" onsubmit="return false">
    <h3>${tt.newRoute}</h3>
    <label class="control">${tt.kind}${select('kind', d.kind, [['land', tt.land], ['sea', tt.sea]])}</label>
    <label class="control">${tt.destination}${select('to', to ?? '', destinations.length ? destinations.map(r => [r, names(view)(r)] as [string, string]) : [['', tt.chooseDestination]])}</label>
    <label class="control">${tt.exportLabel}${select('export', d.export, goodOptions)}</label>
    <label class="control">${tt.importLabel}${select('import', d.import, goodOptions)}</label>
    <label class="control">${tt.capacity}${select('capacity', String(d.capacity), capacities.map(c => [String(c), String(c)] as [string, string]))}</label>
    ${input ? routeLines(view, input).html : ''}
    ${error ? `<p class="blocked">${tradeErrors[error]}</p>` : ''}
    ${action(tt.create, 'trade-route-create', '', { css: 'primary', disabled: !!error })}</form>`
}
export function routesPanel(view: TradeView) {
  const s = view.slice
  const pool = (kind: RouteKind) => `${num(usedCapacity(s, kind))} / ${num(capacityPool(s, kind, view.facts, view.mods))}`
  const vehicle = (v: Vehicle, label: string, count: number) => {
    const cost = vehicleCost(s, v)
    const kind = tradeRules.vehicles[v].kind
    return `<div class="trade-fleet"><span>${label} · <b>${count}</b></span>
      ${action(`+1`, 'trade-vehicle', v, { disabled: levelFor(kind, view.facts) < 1 || view.stock.coins < cost.coins || view.stock.wood < cost.wood,
        small: `${icon('coins')} ${num(cost.coins)} · ${icon('wood')} ${num(cost.wood)}` })}</div>`
  }
  return `<section class="trade-routes">
    ${breakdown([line(tt.poolLand, pool('land')), line(tt.poolSea, pool('sea')), line(tt.upkeep, `${num(vehicleUpkeep(s))} ${tt.perYear}`)])}
    ${vehicle('caravan', tt.caravans, s.caravans)}${vehicle('ship', tt.ships, s.ships)}
    <h3>${tt.routes}</h3>
    ${s.routes.length ? s.routes.map(r => routeCard(view, r.id)).join('') : `<p class="trade-meta">${tt.noRoutes}</p>`}
    ${routeForm(view)}</section>`
}

// ── Política: annona, collegia, moneda ─────────────────────────────────────────
function annonaCard(view: TradeView) {
  const a = view.slice.annona
  const cost = annonaCost(view.slice, view.people)
  const available = view.era >= tradeRules.annona.minEra
  return `<article class="card trade-annona"><h3>${tt.annona}</h3><p>${tt.annonaText}</p>
    ${breakdown([line(tt.annonaCostLabel, stockString(cost)),
      line(tt.happiness, `+${tradeRules.annona.happiness}`)])}
    <div class="button-row">
      ${action(tt.annonaPayWheat, 'trade-pay', 'wheat', { css: a.pay === 'wheat' ? 'primary' : 'quiet' })}
      ${action(tt.annonaPayCoins, 'trade-pay', 'coins', { css: a.pay === 'coins' ? 'primary' : 'quiet' })}</div>
    ${a.active ? `<p class="blocked">${tt.annonaRevolt}</p>${action(tt.annonaOff, 'trade-annona', 'off', { css: 'quiet danger' })}`
      : action(tt.annonaOn, 'trade-annona', 'on', { css: 'primary', disabled: !available })}</article>`
}
function collegiaCard(view: TradeView) {
  return `<article class="card trade-collegia"><h3>${tt.collegia}</h3><p>${tt.collegiaText}</p>${collegiumIds.map(id => {
    const data = collegia[id]
    const owned = view.slice.collegia.includes(id)
    const ready = view.era >= data.minEra && view.stock.coins >= data.cost.coins && view.influence >= data.cost.influence
    return `<div class="trade-collegium"><div><h4>${collegiumText[id][0]}</h4><p class="trade-meta">${collegiumText[id][1]} · ${tt.favors}: ${data.favors}</p></div>
      ${owned ? action(tt.dissolve, 'trade-dissolve', id, { css: 'quiet danger' })
        : action(tt.found, 'trade-found', id, { disabled: !ready, small: `${icon('coins')} ${num(data.cost.coins)} · ${data.cost.influence} ${icon('laurel')}` })}</div>`
  }).join('')}</article>`
}
function currencyCard(view: TradeView) {
  const c = view.slice.currency
  const q = quoteDebasement(c, view.year, view.taxes, view.mods)
  const edictOk = view.era >= tradeRules.currency.edictEra
  return `<article class="card trade-currency"><h3>${tt.currency}</h3>
    ${breakdown([line(tt.inflationLabel, percent(Math.round(c.inflation * 100))), line(tt.purity, percent(Math.round(c.purity * 100)))])}
    <p>${tt.debaseText}</p>
    ${breakdown([line(tt.debaseGain, `+${num(q.coins)}`), line(tt.debaseInflation, `+${Math.round(q.inflation * 100)} %`)])}
    ${action(tt.debase, 'trade-debase', '', { css: 'quiet danger', disabled: view.era < tradeRules.currency.mintEra })}
    <h4>${tt.edict}</h4><p>${tt.edictText}</p>
    ${c.edict ? `<p class="notice">${tt.edictLeft(c.edict.years)}</p>${action(tt.edictOff, 'trade-edict', 'off', { css: 'quiet' })}`
      : action(tt.edictOn, 'trade-edict', 'on', { css: 'quiet', disabled: !edictOk || c.cooldown > 0 })}</article>`
}
export const policyPanel = (view: TradeView) =>
  `<section class="trade-policy">${annonaCard(view)}${collegiaCard(view)}${currencyCard(view)}</section>`

export function tradePanel(view: TradeView) {
  const tab = view.tab ?? 'market'
  const tabs: [TradeTab, string][] = [['market', tt.market], ['routes', tt.routes], ['policy', tt.policy]]
  return `<div class="trade"><nav class="trade-tabs" role="tablist">${tabs.map(([id, label]) =>
    `<button type="button" role="tab" class="${id === tab ? 'primary' : 'quiet'}" aria-selected="${id === tab}" data-action="trade-tab" data-value="${id}">${label}</button>`).join('')}</nav>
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
        return { ...same, draft: applyDraft(view.draft ?? initialDraft(), field, rest.join(':')) }
      }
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
        const d = view.draft ?? initialDraft()
        const destinations: RegionId[] = (Object.keys(view.facts.regions) as RegionId[]).filter(r => r !== 'roma' && (d.kind === 'land' || view.facts.regions[r]?.port))
        const to = d.to && destinations.includes(d.to) ? d.to : destinations[0]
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
