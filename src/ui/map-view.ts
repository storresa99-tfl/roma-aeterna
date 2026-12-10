// Mapa 2D estilizado del Mediterráneo (pergamino), en SVG en línea. Pensado para móvil vertical: ocupa el ancho,
// se acerca con pellizco y se mueve arrastrando (Pointer Events, sin librerías). Tocar una región abre su ficha.
import { regionIds, factionIds, type Era, type RegionId } from '../game/contracts'
import { factions, likelyStance } from '../data/factions'
import { isRelevant, landLinks, mapSize, project, regions, seaLinks, type Owner } from '../data/regions'
import { wt, modLine } from '../data/text-world'
import { armiesAt, strengthEstimate, type ForeignArmy, type WorldState } from '../game/world'
import { btn } from './format'

export type MapAction = 'map-attack' | 'map-move' | 'map-info'
/** Ejército o flota del jugador: su posición la decide el sistema de ejército; el mapa solo la dibuja. */
export type MapArmy = { id: number | string; at: RegionId; strength?: number; label?: string }
export type MapData = {
  year: number
  era: Era
  world: WorldState
  armies?: readonly MapArmy[]
  fleets?: readonly RegionId[]
  selected?: RegionId | null
  /** Margen de error de las estimaciones de fuerza (0,3 por omisión; baja con tecnología y héroes). */
  scouting?: number
  /** ¿Se ofrece «Atacar» / «Mover» en esta región? Por omisión: atacar si no es tuya, mover si lo es. */
  canAttack?: (id: RegionId) => boolean
  canMove?: (id: RegionId) => boolean
}
export type MapController = {
  update: (data: MapData) => void
  select: (id: RegionId | null) => void
  focus: (id: RegionId, zoom?: number) => void
  destroy: () => void
}

// ── Costas (lon, lat) ───────────────────────────────────────────────────────
type Poly = readonly (readonly [number, number])[]
const land: Poly[] = [
  // Europa y Asia (la costa mediterránea es su borde sur)
  [[-9.5, 37], [-9.5, 43], [-2, 43.5], [-1.3, 46], [-4.7, 48.4], [-1.5, 48.7], [1.3, 50.1], [4, 51.4], [8.5, 53.6], [8.5, 57.5], [50, 57.5], [50, 27],
    [34.2, 27], [34.2, 31.3], [35, 32.8], [35.9, 34.5], [35.9, 36], [36.2, 36.7], [34.5, 36.7], [32.5, 36.1], [30.5, 36.6], [29, 36.6], [27.5, 37],
    [27, 38.2], [26.2, 39.4], [26.3, 40.1], [26.6, 40.5], [24.5, 40.9], [23.7, 40.2], [23, 40], [22.7, 40.5], [22.8, 39.3], [23.3, 38.5], [24, 38],
    [23, 37.8], [23.1, 36.5], [22, 36.5], [21.5, 37], [21.2, 38.2], [20.7, 39], [20, 39.7], [19.5, 40.4], [19.4, 41.8], [18.5, 42.5], [16, 43.5],
    [15, 44.5], [14, 45.2], [13, 45.7], [12.3, 45.3], [12.5, 44.5], [13.6, 43.6], [14.2, 42.5], [15.8, 41.9], [16.2, 41.9], [17, 41.1], [18.5, 40.1],
    [17.9, 40.4], [17.2, 40.45], [16.7, 40], [16.6, 39.2], [16.5, 38.4], [16, 37.9], [15.7, 38], [16.2, 38.8], [15.7, 40], [14.8, 40.2], [14.2, 40.8],
    [13, 41.3], [12.2, 41.9], [11, 42.7], [10.4, 43.5], [9.5, 44.2], [8, 43.9], [7, 43.6], [4.8, 43.4], [3.2, 43.2], [3.1, 42], [1, 41.2], [-0.3, 39.4],
    [0, 38.7], [-1, 37.5], [-2.2, 36.7], [-4.5, 36.7], [-5.4, 36], [-6.3, 36.7]],
  // África
  [[-10, 27], [-10, 35.8], [-5.9, 35.8], [-2, 35.1], [1, 36.5], [3, 36.8], [6, 37], [9, 37.2], [10.2, 37.3], [11.1, 37], [10.6, 36.2], [11, 35.3],
    [10.2, 34], [11, 33.2], [13, 32.8], [15.2, 32.3], [15.7, 31.4], [19, 30.3], [20.1, 31], [20.1, 32.2], [21.5, 32.9], [23, 32.6], [25, 31.9],
    [26, 31.6], [29, 30.9], [31, 31.5], [32.3, 31.3], [34.8, 31.3], [34.8, 27]],
  [[12.4, 37.9], [13.5, 38.2], [15.6, 38.3], [15.1, 37], [15.2, 36.7], [14.3, 36.8], [12.5, 37.6]], // Sicilia
  [[8.2, 41], [9.2, 41.2], [9.7, 40.5], [9.6, 39.2], [8.9, 38.9], [8.4, 39.2], [8.4, 40.4]], // Cerdeña
  [[8.6, 42.9], [9.4, 43], [9.5, 42], [9.2, 41.4], [8.7, 41.8]], // Córcega
  [[23.5, 35.4], [26.3, 35.3], [26, 35], [23.6, 35.1]], // Creta
  [[32.3, 35], [34.5, 35.7], [34, 35], [32.9, 34.6]], // Chipre
  [[-5.5, 50], [1.5, 51], [1.7, 52.8], [-0.2, 54], [-1.7, 55.5], [-2.2, 57.5], [-5.5, 57.5], [-4.5, 54.5], [-3, 53.3], [-4.5, 52], [-5.2, 51.7]], // Britania
  [[-10, 51.7], [-6.2, 52.2], [-6, 54.5], [-7.5, 55.2], [-10, 54.3]], // Hibernia
]
const blackSea: Poly = [[28, 41.2], [29.2, 41.2], [31, 41.1], [35, 42], [38, 41], [41.5, 41.5], [41.5, 43], [38, 44.8], [37.5, 46.5], [35, 45],
  [33.5, 44.5], [32, 46], [30, 45.5], [29.7, 44.5], [28.5, 43.5], [28, 42]]
const seaLabels: readonly (readonly [string, number, number, string?])[] = [
  ['Mare Nostrum', 15, 38.4], ['Oceanus Atlanticus', -8.6, 31.5, 'v'], ['Pontus Euxinus', 34.5, 43.5],
]

const f1 = (n: number) => Math.round(n * 10) / 10
const at = (lon: number, lat: number) => { const p = project(lon, lat); return [f1(p.x * mapSize.w), f1(p.y * mapSize.h)] as const }
const smooth = (poly: Poly) => {
  const pts = poly.map(([lon, lat]) => at(lon, lat))
  const mid = (a: readonly number[], b: readonly number[]) => `${f1((a[0] + b[0]) / 2)} ${f1((a[1] + b[1]) / 2)}`
  return `M${mid(pts.at(-1)!, pts[0])}${pts.map((p, i) => `Q${p[0]} ${p[1]} ${mid(p, pts[(i + 1) % pts.length])}`).join('')}Z`
}
const landPaths = land.map(smooth)
const seaPath = smooth(blackSea)
const spot = (id: RegionId) => ({ x: regions[id].x * mapSize.w, y: regions[id].y * mapSize.h })
const ownerName = (o: Owner) => (o === 'rome' ? wt.owner.rome : o === 'free' ? wt.owner.free : factions[o].name)
const factionOf = (o: Owner) => (o === 'rome' || o === 'free' ? undefined : factions[o])
const hue = (owner: string) => (factionIds as readonly string[]).indexOf(owner) * 47 % 360

// ── Ficha de región ─────────────────────────────────────────────────────────
const armyLine = (a: ForeignArmy, error?: number) => {
  const [lo, hi] = strengthEstimate(a.strength, error)
  const what = a.siege > 0 ? wt.map.sieging : a.target ? `${wt.map.marching} ${regions[a.target].name}` : wt.map.idle
  return `<li><strong>${factions[a.faction].name}</strong> · ${wt.map.estimate(lo, hi)} · ${what}</li>`
}
const row = (label: string, value: string) => `<div class="map-row"><dt>${label}</dt><dd>${value}</dd></div>`

/** HTML de la ficha de una región: dueño, fuerza estimada, terreno, bien, pasivo, conexiones y botones de acción. */
export function regionSheet(data: MapData, id: RegionId): string {
  const r = regions[id]
  const st = data.world.regions[id]
  const own = st.owner === 'rome'
  const owner = ownerName(st.owner)
  const passive = Object.entries(r.passive).map(([k, v]) => modLine(k as keyof typeof wt.mod, v!))
  const here = armiesAt(data.world, id)
  const mine = (data.armies ?? []).filter(a => a.at === id)
  const [lo, hi] = strengthEstimate(st.strength, data.scouting)
  const faction = factionOf(st.owner)
  const names = (ids: readonly RegionId[]) => ids.filter(n => isRelevant(n, data.era)).map(n => regions[n].name).join(', ') || '—'
  const attack = data.canAttack ? data.canAttack(id) : !own
  const move = data.canMove ? data.canMove(id) : own
  return `<div class="map-card" data-region-sheet="${id}">
    <header class="map-card-head"><div><p class="map-kicker">${wt.terrain[r.terrain]}</p><h3>${r.name}</h3></div>
      <button type="button" class="map-close" data-action="map-close" aria-label="${wt.map.close}"><span aria-hidden="true">×</span></button></header>
    <dl class="map-rows">
      ${row(wt.map.owner, own ? `<span class="map-own">${owner}</span>` : owner)}
      ${own ? row(wt.map.status, wt.status[st.status]) : row(wt.map.strength, wt.map.estimate(lo, hi))}
      ${faction ? row(wt.map.tendency, `${wt.tendency[faction.tendency]} · ${wt.map.stance}: ${wt.stance[likelyStance(faction.id)]}`) : ''}
      ${row(wt.map.terrain, `${wt.terrain[r.terrain]}. ${wt.terrainNote[r.terrain]}`)}
      ${row(wt.map.good, wt.good[r.good])}
      ${row(wt.map.resource, r.yield ? `${wt.resource[r.resource]} · ${r.yield} ${wt.map.perYear}` : '—')}
      ${row(wt.map.passive, passive.length ? passive.join(' · ') : wt.noPassive)}
      ${row(wt.map.neighbours, `${names(r.land)}${r.sea.length ? `<br><em>${wt.map.sea}:</em> ${names(r.sea)}` : ''}`)}
    </dl>
    ${here.length || mine.length ? `<h4>${wt.map.armies}</h4><ul class="map-armies">${here.map(a => armyLine(a, data.scouting)).join('')}
      ${mine.map(a => `<li class="map-mine"><strong>${a.label ?? wt.map.garrison}</strong>${a.strength ? ` · ${a.strength}` : ''}</li>`).join('')}</ul>` : ''}
    <div class="map-actions">
      ${attack ? btn(wt.map.attack, 'map-attack', id, 'primary') : ''}
      ${move ? btn(wt.map.move, 'map-move', id, 'primary') : ''}
      ${btn(wt.map.info, 'map-info', id, 'quiet')}
    </div></div>`
}

// ── Montaje ─────────────────────────────────────────────────────────────────
type View = { s: number; x: number; y: number }
const flag = (cls: string, dx: number, dy: number, count = 0) =>
  `<g class="map-flag ${cls}" transform="translate(${dx} ${dy})"><path d="M0 0V-16L11-11 0-6Z"/>${count > 1 ? `<text x="13" y="-6">${count}</text>` : ''}</g>`
const ship = (dx: number, dy: number) => `<g class="map-ship" transform="translate(${dx} ${dy})"><path d="M-7 0H7L4 5H-4ZM0 0V-10L6-3Z"/></g>`

function markup(data: MapData) {
  const visible = regionIds.filter(id => isRelevant(id, data.era))
  const show = new Set<string>(visible)
  const edges = (links: Record<RegionId, readonly RegionId[]>, cls: string) => visible.flatMap(a => links[a].filter(b => a < b && show.has(b)).map(b => {
    const p = spot(a)
    const q = spot(b)
    return `<line class="${cls}" x1="${f1(p.x)}" y1="${f1(p.y)}" x2="${f1(q.x)}" y2="${f1(q.y)}"/>`
  })).join('')
  const routes = data.world.armies.filter(a => a.path.length).map(a => {
    const pts = [a.at, ...a.path].map(spot).map(p => `${f1(p.x)},${f1(p.y)}`).join(' ')
    return `<polyline class="map-route" points="${pts}" marker-end="url(#map-arrow)"/>`
  }).join('')
  const markers = visible.map(id => {
    const st = data.world.regions[id]
    const p = spot(id)
    const own = st.owner === 'rome'
    const cls = `${own ? 'own' : st.owner === 'free' ? 'free' : 'foreign'}${data.selected === id ? ' sel' : ''}`
    const foreign = armiesAt(data.world, id)
    const mine = (data.armies ?? []).filter(a => a.at === id).length
    const style = factionOf(st.owner) ? ` style="fill:hsl(${hue(st.owner)} 42% 46%)"` : ''
    const owner = ownerName(st.owner)
    return `<g class="map-region ${cls}" data-region="${id}" tabindex="0" role="button" aria-label="${regions[id].name}. ${owner}"
      style="transform:translate(${f1(p.x)}px,${f1(p.y)}px) scale(var(--inv,1))">
      <circle class="map-hit" r="22"/><circle class="map-dot" r="9"${style}/>${own ? '<circle class="map-core" r="3.5"/>' : ''}
      ${foreign.length ? flag('foreign', 9, -9, foreign.length) : ''}${mine ? flag('mine', -9, -9, mine) : ''}${data.fleets?.includes(id) ? ship(13, 12) : ''}
      <text class="map-label" y="25">${regions[id].name}</text></g>`
  }).join('')
  return { links: edges(landLinks, 'map-link') + edges(seaLinks, 'map-sea-link'), routes, markers }
}

const chrome = `
  <svg class="map-svg" role="img" aria-label="${wt.map.ariaMap}" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="map-sea-grad" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--map-sea-a)"/><stop offset="1" stop-color="var(--map-sea-b)"/></linearGradient>
      <radialGradient id="map-land-grad" cx=".45" cy=".4" r=".8"><stop offset="0" stop-color="var(--map-land-a)"/><stop offset="1" stop-color="var(--map-land-b)"/></radialGradient>
      <marker id="map-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0L10 5 0 10Z" class="map-arrowhead"/></marker>
    </defs>
    <g class="map-view">
      <rect class="map-sea" x="-1000" y="-1000" width="${mapSize.w + 2000}" height="${mapSize.h + 2000}" fill="url(#map-sea-grad)"/>
      <g class="map-coast">${landPaths.map(d => `<path d="${d}"/>`).join('')}</g>
      <g class="map-ground">${landPaths.map(d => `<path d="${d}"/>`).join('')}</g>
      <path class="map-water" d="${seaPath}"/>
      <g class="map-seanames">${seaLabels.map(([name, lon, lat, v]) => { const [x, y] = at(lon, lat); return `<text x="${x}" y="${y}"${v ? ` transform="rotate(-90 ${x} ${y})"` : ''}>${name}</text>` }).join('')}</g>
      <g class="map-links"></g><g class="map-routes"></g><g class="map-markers"></g>
    </g>
  </svg>
  <div class="map-hud">
    <button type="button" data-action="map-zoom-in" aria-label="${wt.map.zoomIn}"><span aria-hidden="true">+</span></button>
    <button type="button" data-action="map-zoom-out" aria-label="${wt.map.zoomOut}"><span aria-hidden="true">−</span></button>
    <button type="button" data-action="map-center" aria-label="${wt.map.center}"><span aria-hidden="true">◎</span></button>
  </div>
  <div class="map-sheet" hidden></div>`

/**
 * Monta el mapa en `container`. `onAction` recibe 'map-attack' | 'map-move' | 'map-info' y el id de la región;
 * los clics de las fichas y los botones del mapa no se propagan al resto de la página.
 */
export function mountMap(container: HTMLElement, initial: MapData, onAction: (action: MapAction, value: RegionId) => void): MapController {
  let data = initial
  container.classList.add('map')
  container.innerHTML = chrome
  const svg = container.querySelector<SVGSVGElement>('.map-svg')!
  const view = svg.querySelector<SVGGElement>('.map-view')!
  const links = svg.querySelector<SVGGElement>('.map-links')!
  const routes = svg.querySelector<SVGGElement>('.map-routes')!
  const markers = svg.querySelector<SVGGElement>('.map-markers')!
  const sheet = container.querySelector<HTMLElement>('.map-sheet')!
  let v: View = { s: 1, x: 0, y: 0 }
  let size = { w: 0, h: 0 }
  let fitted = false
  const minS = () => size.w / mapSize.w
  const maxS = () => minS() * 10

  const apply = () => {
    v.s = Math.max(minS(), Math.min(maxS(), v.s))
    const sw = mapSize.w * v.s
    const sh = mapSize.h * v.s
    v.x = sw <= size.w ? (size.w - sw) / 2 : Math.max(size.w - sw, Math.min(0, v.x))
    v.y = sh <= size.h ? (size.h - sh) / 2 : Math.max(size.h - sh, Math.min(0, v.y))
    view.setAttribute('transform', `translate(${f1(v.x)} ${f1(v.y)}) scale(${v.s})`)
    svg.style.setProperty('--inv', String(1 / v.s))
    container.classList.toggle('map-far', v.s < minS() * 2.4)
  }
  const zoomAt = (px: number, py: number, k: number) => {
    const s = Math.max(minS(), Math.min(maxS(), v.s * k))
    v = { s, x: px - (px - v.x) * s / v.s, y: py - (py - v.y) * s / v.s }
    apply()
  }
  /** Encuadra un conjunto de regiones, con margen. */
  const fit = (ids: readonly RegionId[], pad = 52) => {
    if (!size.w || !ids.length) return
    const pts = ids.map(spot)
    const x0 = Math.min(...pts.map(p => p.x))
    const x1 = Math.max(...pts.map(p => p.x))
    const y0 = Math.min(...pts.map(p => p.y))
    const y1 = Math.max(...pts.map(p => p.y))
    const s = Math.max(minS(), Math.min(maxS() / 2, Math.min((size.w - pad * 2) / Math.max(1, x1 - x0), (size.h - pad * 2) / Math.max(1, y1 - y0))))
    v = { s, x: size.w / 2 - (x0 + x1) / 2 * s, y: size.h / 2 - (y0 + y1) / 2 * s }
    apply()
  }
  const visible = () => regionIds.filter(id => isRelevant(id, data.era))
  const focus = (id: RegionId, zoom = 4) => {
    const p = spot(id)
    const s = Math.max(minS(), Math.min(maxS(), minS() * zoom))
    v = { s, x: size.w / 2 - p.x * s, y: size.h / 2 - p.y * s }
    apply()
  }

  const draw = () => {
    const m = markup(data)
    links.innerHTML = m.links
    routes.innerHTML = m.routes
    markers.innerHTML = m.markers
    const id = data.selected
    sheet.hidden = !id
    sheet.innerHTML = id ? regionSheet(data, id) : ''
  }
  const select = (id: RegionId | null) => { data = { ...data, selected: id }; draw() }
  const update = (next: MapData) => { data = { ...next, selected: next.selected === undefined ? data.selected : next.selected }; draw() }

  const resize = () => {
    size = { w: container.clientWidth, h: container.clientHeight }
    if (!size.w || !size.h) return
    if (!fitted) { fitted = true; fit(visible()) } else apply()
  }
  const observer = new ResizeObserver(resize)
  observer.observe(container)

  // Gestos: un dedo arrastra, dos dedos pellizcan, la rueda acerca. Un toque corto selecciona.
  const pointers = new Map<number, { x: number; y: number }>()
  let tap: { x: number; y: number; id: RegionId | null; moved: boolean } | null = null
  let pinch = 0
  const local = (e: PointerEvent | WheelEvent) => { const b = svg.getBoundingClientRect(); return { x: e.clientX - b.left, y: e.clientY - b.top } }
  svg.addEventListener('pointerdown', e => {
    const p = local(e)
    pointers.set(e.pointerId, p)
    if (pointers.size === 1) tap = { ...p, id: (e.target as Element).closest<SVGElement>('[data-region]')?.dataset.region as RegionId | undefined ?? null, moved: false }
    else { tap = null; const [a, b] = [...pointers.values()]; pinch = Math.hypot(a.x - b.x, a.y - b.y) }
  })
  svg.addEventListener('pointermove', e => {
    const old = pointers.get(e.pointerId)
    if (!old) return
    const p = local(e)
    pointers.set(e.pointerId, p)
    if (pointers.size === 1) {
      if (tap && !tap.moved && Math.hypot(p.x - tap.x, p.y - tap.y) > 6) { tap.moved = true; svg.setPointerCapture(e.pointerId) }
      if (!tap || tap.moved) { v = { ...v, x: v.x + p.x - old.x, y: v.y + p.y - old.y }; apply() }
    } else if (pointers.size === 2) {
      const [a, b] = [...pointers.values()]
      const dist = Math.hypot(a.x - b.x, a.y - b.y)
      const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }
      v = { ...v, x: v.x + (p.x - old.x) / 2, y: v.y + (p.y - old.y) / 2 }
      if (pinch) zoomAt(mid.x, mid.y, dist / pinch)
      pinch = dist
    }
  })
  const lift = (e: PointerEvent) => {
    if (!pointers.delete(e.pointerId)) return
    if (e.type === 'pointerup' && tap && !tap.moved) select(tap.id)
    tap = null
    pinch = 0
  }
  svg.addEventListener('pointerup', lift)
  svg.addEventListener('pointercancel', lift)
  svg.addEventListener('wheel', e => { e.preventDefault(); const p = local(e); zoomAt(p.x, p.y, Math.exp(-e.deltaY * 0.0015)) }, { passive: false })
  svg.addEventListener('keydown', e => {
    const id = (e.target as Element).closest<SVGElement>('[data-region]')?.dataset.region as RegionId | undefined
    if (id && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); select(id) }
  })
  container.addEventListener('click', e => {
    const el = (e.target as Element).closest<HTMLElement>('[data-action^="map-"]')
    if (!el) return
    e.stopPropagation()
    const action = el.dataset.action!
    const value = el.dataset.value as RegionId
    if (action === 'map-close') select(null)
    else if (action === 'map-zoom-in') zoomAt(size.w / 2, size.h / 2, 1.6)
    else if (action === 'map-zoom-out') zoomAt(size.w / 2, size.h / 2, 1 / 1.6)
    else if (action === 'map-center') focus('roma', 3)
    else onAction(action as MapAction, value)
  })

  draw()
  resize()
  return { update, select, focus, destroy: () => { observer.disconnect(); container.classList.remove('map', 'map-far'); container.innerHTML = '' } }
}
