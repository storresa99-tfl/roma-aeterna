import { num, numFixed } from '../data/numbers'
// Dibujos del comercio: pictogramas de bienes, gráfico de precio, glifos de caravana y barco, cabecera y mapa de rutas.
// La cabecera usa la pintura específica o la del edificio, con una escena SVG de reserva.
import type { MarketId } from '../data/goods'
import { goods } from '../data/goods'
import { mapSize, regions } from '../data/regions'
import type { RegionId } from '../game/contracts'
import { icon, type Icon } from './icons'
import { painted } from './art/painted'

const luxury: Record<string, string> = {
  wine: '<path d="M9 3h6M10 3v3c-3 1.3-4 3.6-4 6.5C6 17 8.5 21 12 21s6-4 6-8.5C18 9.600 17 7.300 14 6V3" fill="#8e2a4f" stroke="#4b1328" stroke-width=".9" stroke-linejoin="round"/><path d="M7 12h10" stroke="#e8b4c6" stroke-width="1.2" opacity=".7"/><path d="M5.500 10.500c-2 .2-2 4 .5 4.500M18.500 10.500c2 .2 2 4-.5 4.500" fill="none" stroke="#4b1328" stroke-width=".9"/>',
  oil: '<path d="M10 3.500h4l.5 3c2.500 1.200 3.500 3.400 3.500 6 0 4.200-2.700 7.500-6 7.500s-6-3.300-6-7.500c0-2.600 1-4.800 3.500-6l.5-3Z" fill="#c9b52c" stroke="#6b5d0a" stroke-width=".9" stroke-linejoin="round"/><path d="M9 11c0-1.500 1-2.500 2-2.800" fill="none" stroke="#fff6b0" stroke-width="1.300" stroke-linecap="round"/><path d="M10 3.500h4" stroke="#6b5d0a" stroke-width="1.600" stroke-linecap="round"/>',
  garum: '<path d="M8 4.500h8l1 3c1.500 1.500 2 3.500 2 5.500 0 4-3 7-7 7s-7-3-7-7c0-2 .5-4 2-5.500l1-3Z" fill="#b8704a" stroke="#5a2f17" stroke-width=".9" stroke-linejoin="round"/><path d="M8 4.500h8" stroke="#5a2f17" stroke-width="1.600" stroke-linecap="round"/><path d="M8.500 14c1.500-1.800 3-1.800 4 0-1 1.800-2.500 1.800-4 0Zm4 0 2 -1.500v3L12.500 14Z" fill="#f2d7b8" stroke="#5a2f17" stroke-width=".6"/>',
  marble: '<path d="M3.500 10 12 5l8.500 5v7L12 22l-8.500-5v-7Z" fill="#e9e6df" stroke="#8a857a" stroke-width=".9" stroke-linejoin="round"/><path d="M3.500 10 12 15l8.500-5M12 15v7" fill="none" stroke="#8a857a" stroke-width=".8"/><path d="M7 11.500l2 2M14 17l3-2.500M10 8l1.500-1" fill="none" stroke="#b9b3a6" stroke-width=".8" stroke-linecap="round"/>',
  silk: '<rect x="4" y="6" width="16" height="12" rx="2.500" fill="#c2243a" stroke="#6b0f1e" stroke-width=".9"/><ellipse cx="4.500" cy="12" rx="2" ry="6" fill="#e4506a" stroke="#6b0f1e" stroke-width=".9"/><path d="M9 6c1.500 3 1.500 9 0 12M14 6c1.500 3 1.500 9 0 12" fill="none" stroke="#ff9db0" stroke-width=".9" opacity=".8"/>',
  spices: '<path d="M4 11h16l-1.500 8a2 2 0 0 1-2 1.500h-9a2 2 0 0 1-2-1.500L4 11Z" fill="#d1601c" stroke="#7a2f08" stroke-width=".9" stroke-linejoin="round"/><path d="M6.500 11c.5-3 2-5 5.500-5s5 2 5.500 5" fill="#e8a13a" stroke="#7a2f08" stroke-width=".9"/><circle cx="10" cy="8.800" r=".9" fill="#7a2f08"/><circle cx="13.500" cy="8" r=".9" fill="#a8321a"/><circle cx="15" cy="9.800" r=".8" fill="#7a2f08"/>',
  tin: '<path d="M3 16.500 5 11h9l2 5.500H3Z" fill="#a8b5c0" stroke="#4a5864" stroke-width=".9" stroke-linejoin="round"/><path d="M9 16.500 11 11h9l2 5.500H9Z" fill="#c4cfd8" stroke="#4a5864" stroke-width=".9" stroke-linejoin="round"/><path d="M6 8.500 7.500 5h8l1.500 3.500H6Z" fill="#dde4ea" stroke="#4a5864" stroke-width=".9" stroke-linejoin="round"/>',
  silver: '<circle cx="9.500" cy="13.500" r="6.500" fill="#cdd3da" stroke="#59626c" stroke-width=".9"/><circle cx="9.500" cy="13.500" r="4.300" fill="none" stroke="#8a939e" stroke-width=".8"/><circle cx="15.500" cy="8.500" r="5" fill="#e3e8ee" stroke="#59626c" stroke-width=".9"/><path d="M13.500 8.500h4M15.500 6.500v4" stroke="#8a939e" stroke-width=".9" stroke-linecap="round"/>',
}
/** Tinte de cada bien (borde y fondo de la tarjeta). */
export const goodTint: Record<string, string> = {
  wheat: 'var(--res-wheat)', wood: 'var(--res-wood)', stone: 'var(--res-stone)', iron: 'var(--res-iron)',
  wine: '#8e2a4f', oil: '#b9a21d', garum: '#b8704a', marble: '#a9a396', silk: '#c2243a', spices: '#d1601c', tin: '#7c8b99', silver: '#8a939e',
}
/** Pictograma de un bien de mercado: los recursos usan el juego de iconos; los lujos, dibujos propios. */
export const goodPict = (id: MarketId, size = ''): string =>
  luxury[id] ? `<svg class="pict goodpict ${size}" viewBox="0 0 24 24" aria-hidden="true">${luxury[id]}</svg>` : icon(id as Icon)

const caravanBody = '<path d="M3 15.500h12V8H3z" fill="#c9965a" stroke="#6b4420" stroke-width=".9" stroke-linejoin="round"/><path d="M3 8c2-3 10-3 12 0" fill="#f1e3c4" stroke="#6b4420" stroke-width=".9"/><path d="M15 12h4l2 2.500v1h-6" fill="#a9703a" stroke="#6b4420" stroke-width=".9" stroke-linejoin="round"/><circle cx="7" cy="17" r="2.300" fill="#5a3515" stroke="#2b190a" stroke-width=".8"/><circle cx="17" cy="17" r="2.300" fill="#5a3515" stroke="#2b190a" stroke-width=".8"/><circle cx="7" cy="17" r=".8" fill="#e3b57a"/><circle cx="17" cy="17" r=".8" fill="#e3b57a"/>'
const shipBody = '<path d="M12 3v12" stroke="#4a3018" stroke-width="1.200" stroke-linecap="round"/><path d="M12 4c4 1.500 6 5 6.500 9H12V4Z" fill="#f4ead2" stroke="#6b4420" stroke-width=".9" stroke-linejoin="round"/><path d="M12 6c-3 1.500-4.500 4-5 7h5V6Z" fill="#c2423a" stroke="#6b4420" stroke-width=".9" stroke-linejoin="round"/><path d="M3 15h18l-2.500 4.500h-13L3 15Z" fill="#8b5a2b" stroke="#4a2f14" stroke-width=".9" stroke-linejoin="round"/><path d="M2 21.500c2-1 3-1 5 0s3 1 5 0 3-1 5 0 3 1 5 0" fill="none" stroke="#3f7fa8" stroke-width="1.100" stroke-linecap="round"/>'
export const glyphBody = { land: caravanBody, sea: shipBody } as const
export const glyph = (kind: 'land' | 'sea', cls = '') =>
  `<svg class="pict glyph ${cls}" viewBox="0 0 24 24" aria-hidden="true">${glyphBody[kind]}</svg>`

/** Serie nominal anual y precio de la sesión. La línea discontinua es la referencia sin inflación. */
export function sparkline(id: MarketId, now: number, open: number, history: readonly number[] = []) {
  const base = goods[id].price
  const W = 76, H = 34, pad = 4
  const series = [...history, now]
  const min = Math.min(base, ...series), max = Math.max(base, ...series)
  const span = Math.max(max - min, base * 0.12)
  const y = (price: number) => pad + ((max + min) / 2 + span / 2 - price) / span * (H - pad * 2)
  const x = (i: number) => pad + i / Math.max(1, series.length - 1) * (W - pad * 2)
  const x0 = x(0), x1 = x(series.length - 1), yb = y(base), yn = y(now)
  const pts = series.map((price, i) => `${x(i).toFixed(2)},${y(price).toFixed(2)}`).join(' ')
  const cls = now > base * 1.01 ? 'rich' : now < base * 0.99 ? 'cheap' : 'even'
  const trend = now > open * 1.01 ? 'up' : now < open * 0.99 ? 'down' : 'flat'
  const label = history.length ? `Precio · ${num(history.length)} años registrados. Actual: ${numFixed(now,2)} denarios.` : `Precio actual: ${numFixed(now,2)} denarios. Aún no hay historial.`
  return `<svg class="tspark ${cls} ${trend}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${label}">
    <line class="tspark-base" x1="1" y1="${yb}" x2="${W - 1}" y2="${yb}"/>
    <polygon class="tspark-area" points="${x0},${yb} ${pts} ${x1},${yb}"/>
    <polyline class="tspark-line" points="${pts}" pathLength="1"/>
    <circle class="tspark-dot" cx="${x1}" cy="${yn}" r="3"/></svg>`
}

/** Cabecera del mercado: pintura (`headers/market`) o toldo de rayas con ánforas en SVG. */
export const marketBackdrop = () => painted('headers/market', 'Puesto del mercado romano') ?? painted('buildings/market-0', '', 'art painted', true) ?? `<svg class="hero-art" viewBox="0 0 360 120" preserveAspectRatio="xMaxYMid slice" aria-hidden="true">
  <defs><linearGradient id="mk-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f8e3b7"/><stop offset="1" stop-color="#e9b684"/></linearGradient></defs>
  <rect width="360" height="120" fill="url(#mk-sky)"/>
  <path d="M0 96c40-10 80-8 120 0s90 10 130 0 80-6 110 2v22H0z" fill="#c98a55" opacity=".55"/>
  <g fill="#8e4a2a" stroke="#4a2410" stroke-width="1.200"><path d="M286 52c-9 3-13 12-13 24 0 14 6 24 13 24s13-10 13-24c0-12-4-21-13-24Z"/><path d="M322 62c-7 2-10 9-10 18 0 11 5 19 10 19s10-8 10-19c0-9-3-16-10-18Z" fill="#b26a3a"/></g>
  <path d="M283 50h6M319 60h6" stroke="#4a2410" stroke-width="2.500" stroke-linecap="round"/>
  <g stroke="#4a2410" stroke-width="1"><rect x="246" y="86" width="28" height="14" rx="2" fill="#d6a45f"/><circle cx="236" cy="92" r="9" fill="#e8c26a"/><circle cx="236" cy="92" r="5" fill="none" stroke="#8a5a06"/></g></svg>`

/** Escena de la annona: hogazas y sacos. */
export const annonaArt = () => painted('headers/annona', 'Reparto de grano') ?? painted('buildings/granary-0') ?? `<svg class="hero-art" viewBox="0 0 160 90" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
  <rect width="160" height="90" fill="#f4dfae"/><path d="M0 70c30-8 60-8 90 0s50 6 70-2v22H0z" fill="#d9b06a" opacity=".6"/>
  <g stroke="#6b3d12" stroke-width="1.400"><ellipse cx="54" cy="58" rx="22" ry="12" fill="#d79a46"/><ellipse cx="102" cy="62" rx="20" ry="11" fill="#c98836"/></g>
  <g stroke="#6b3d12" stroke-width="1.100" fill="none"><path d="M42 54l6 8M54 52l5 9M66 54l4 8"/><path d="M92 58l5 7M103 57l4 8M114 60l3 6"/></g>
  <g fill="#e3b92a" stroke="#a97a12" stroke-width=".8"><ellipse cx="128" cy="26" rx="3" ry="7" transform="rotate(-20 128 26)"/><ellipse cx="136" cy="24" rx="3" ry="7"/><ellipse cx="144" cy="27" rx="3" ry="7" transform="rotate(20 144 27)"/></g></svg>`

export type MapRoute = { id: number; to: RegionId; kind: 'land' | 'sea'; profit: number; idle: boolean }
const mapPoint = (id: RegionId) => ({ x: regions[id].x * mapSize.w, y: regions[id].y * mapSize.h })
const world = `${import.meta.env?.BASE_URL ?? '/'}art/map/world.webp`

/** Mapa esquemático de rutas: pintura del mundo recortada, Roma al centro de las rutas y un trazo por ruta. */
export function routeMap(opts: {
  routes: MapRoute[]; candidates: RegionId[]; selected?: RegionId; kind: 'land' | 'sea'; name: (id: RegionId) => string
}) {
  const roma = mapPoint('roma')
  const pts = [roma, ...opts.routes.map(r => mapPoint(r.to)), ...(opts.selected ? [mapPoint(opts.selected)] : [])]
  let x0 = Math.min(...pts.map(p => p.x)), x1 = Math.max(...pts.map(p => p.x))
  let y0 = Math.min(...pts.map(p => p.y)), y1 = Math.max(...pts.map(p => p.y))
  const minW = 360, minH = 210
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2
  const w = Math.max(minW, (x1 - x0) * 1.35), h = Math.max(minH, (y1 - y0) * 1.35, w * 0.58)
  const vw = Math.max(w, h / 0.58)
  const vh = vw * 0.58
  x0 = Math.max(0, Math.min(mapSize.w - vw, cx - vw / 2)); y0 = Math.max(0, Math.min(mapSize.h - vh, cy - vh / 2))
  x1 = x0 + Math.min(vw, mapSize.w); y1 = y0 + Math.min(vh, mapSize.h)
  const VW = x1 - x0, VH = y1 - y0
  const u = VW / 360 // unidades de lienzo por píxel de pantalla de referencia
  const curve = (a: { x: number; y: number }, b: { x: number; y: number }, bend: number) => {
    const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, dx = b.x - a.x, dy = b.y - a.y
    return { d: `M${a.x.toFixed(1)} ${a.y.toFixed(1)}Q${(mx - dy * bend).toFixed(1)} ${(my + dx * bend).toFixed(1)} ${b.x.toFixed(1)} ${b.y.toFixed(1)}`, mx: (a.x + b.x) / 2 - dy * bend / 2, my: (a.y + b.y) / 2 + dx * bend / 2 }
  }
  const dots = opts.candidates.filter(c => c !== opts.selected && !opts.routes.some(r => r.to === c)).map(c => {
    const p = mapPoint(c)
    return `<g class="rm-cand" data-action="trade-draft" data-value="to:${c}" role="button" tabindex="0" aria-label="${opts.name(c)}"><circle class="hit" cx="${p.x}" cy="${p.y}" r="${22 * u}"/><circle class="dot" cx="${p.x}" cy="${p.y}" r="${3.2 * u}"/></g>`
  }).join('')
  const line = (to: RegionId, kind: 'land' | 'sea', cls: string, label = '') => {
    const p = mapPoint(to), c = curve(roma, p, kind === 'sea' ? 0.22 : 0.08)
    const sw = (kind === 'sea' ? 2.4 : 2.2) * u
    return `<path class="rm-line ${kind} ${cls}" d="${c.d}" style="stroke-width:${sw}"/>
      <g transform="translate(${c.mx.toFixed(1)} ${c.my.toFixed(1)}) scale(${(0.95 * u).toFixed(3)})" class="rm-vehicle ${cls}"><circle r="12" class="rm-chip"/><g transform="translate(-9 -9) scale(.75)">${glyphBody[kind]}</g></g>${label}`
  }
  const routes = opts.routes.map(r => {
    const p = mapPoint(r.to)
    const label = `<g class="rm-end" transform="translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})"><circle r="${5 * u}" class="rm-city"/>
      <text class="rm-name" y="${(-9 * u).toFixed(1)}" style="font-size:${(11 * u).toFixed(1)}px">${opts.name(r.to)}</text>
      <text class="rm-profit ${r.profit >= 0 ? 'gain' : 'loss'}" y="${(15 * u).toFixed(1)}" style="font-size:${(11.5 * u).toFixed(1)}px">${r.idle ? 'parada' : `${r.profit >= 0 ? '+' : '−'}${num(Math.abs(Math.round(r.profit)))}`}</text></g>`
    return line(r.to, r.kind, r.idle ? 'idle' : 'live', label)
  }).join('')
  const sel = opts.selected ? line(opts.selected, opts.kind, 'draft', `<g transform="translate(${mapPoint(opts.selected).x} ${mapPoint(opts.selected).y})"><circle r="${6 * u}" class="rm-city draft"/><text class="rm-name" y="${(-10 * u).toFixed(1)}" style="font-size:${(11 * u).toFixed(1)}px">${opts.name(opts.selected)}</text></g>`) : ''
  return `<svg class="route-map" viewBox="${x0.toFixed(1)} ${y0.toFixed(1)} ${VW.toFixed(1)} ${VH.toFixed(1)}" role="img" aria-label="Mapa de rutas comerciales" preserveAspectRatio="xMidYMid slice">
    <rect x="${x0}" y="${y0}" width="${VW}" height="${VH}" fill="#8eb5b7"/>
    <image href="${world}" x="0" y="0" width="${mapSize.w}" height="${mapSize.h}" preserveAspectRatio="none" opacity=".85"/>
    <rect x="${x0}" y="${y0}" width="${VW}" height="${VH}" fill="#fbf3e0" opacity=".28"/>
    ${dots}${sel}${routes}
    <g transform="translate(${roma.x} ${roma.y})"><circle r="${8 * u}" class="rm-rome"/><text class="rm-name rome" y="${(-13 * u).toFixed(1)}" style="font-size:${(12 * u).toFixed(1)}px">Roma</text></g></svg>`
}
