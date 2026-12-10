// Mapa del mundo romano dibujado a la gouache sobre la geografía real (Natural Earth, ver scripts/build-geo.mjs), en SVG en línea.
// Pensado para móvil vertical: se mueve arrastrando (con inercia), se acerca con pellizco, doble toque o botones (Pointer Events,
// sin librerías). Tocar un territorio abre su ficha.
import { regionIds, factionIds, type Era, type FactionId, type RegionId } from '../game/contracts'
import { factions } from '../data/factions'
import { isRelevant, landLinks, mapSize, regions, seaLinks, type Owner } from '../data/regions'
import { projectUnits } from '../data/geo-proj'
import { geo } from '../data/geo'
import { wt } from '../data/text-world'
import { armiesAt, strengthEstimate, type ForeignArmy, type WorldState } from '../game/world'
import { btn } from './format'
import { icon } from './icons'

export type MapAction = 'map-attack' | 'map-move' | 'map-info'
/** Ejército o flota del jugador: su posición la decide el sistema de ejército; el mapa solo la dibuja. */
export type MapArmy = { id: number | string; at: RegionId; strength?: number; label?: string }
export type MapTrait = { label: string; kind?: 'good' | 'bad' | 'warn' | ''; title?: string }
export type MapData = {
  year: number
  era: Era
  world: WorldState
  armies?: readonly MapArmy[]
  fleets?: readonly RegionId[]
  selected?: RegionId | null
  /** Margen de error de las estimaciones de fuerza (0,3 por omisión; baja con tecnología y héroes). */
  scouting?: number
  enemyStrength?: (id: RegionId) => number
  /** ¿Se ofrece «Atacar» / «Mover» en esta región? Por omisión: atacar si no es tuya, mover si lo es. */
  canAttack?: (id: RegionId) => boolean
  canMove?: (id: RegionId) => boolean
  /** Actitud de cada potencia hacia ti (−100 hostil … +100 aliada); sin dato = neutral. */
  attitude?: Partial<Record<FactionId, number>>
  /** Rasgos diplomáticos de una potencia (lealtad↔traición, pacifismo↔belicismo…) para las dos insignias de la ficha. */
  traits?: (faction: FactionId) => readonly MapTrait[]
}
export type MapViewport = { x: number; y: number; scale: number }
export type MapController = {
  viewport?: () => MapViewport
  update: (data: MapData) => void
  select: (id: RegionId | null) => void
  focus: (id: RegionId, zoom?: number) => void
  destroy: () => void
}

// ── Geometría ───────────────────────────────────────────────────────────────
const f1 = (n: number) => Math.round(n * 10) / 10
const at = (lon: number, lat: number) => { const [x, y] = projectUnits(lon, lat); return [f1(x), f1(y)] as const }
const spot = (id: RegionId) => ({ x: regions[id].x * mapSize.w, y: regions[id].y * mapSize.h })
const ownerName = (o: Owner) => (o === 'rome' ? wt.owner.rome : o === 'free' ? wt.owner.free : factions[o].name)
const factionOf = (o: Owner) => (o === 'rome' || o === 'free' ? undefined : factions[o])
const hue = (owner: string) => (factionIds as readonly string[]).indexOf(owner) * 47 % 360
/** Color de un dueño: Roma en oro, los libres en arena y cada potencia con su matiz. */
const ownerColor = (o: Owner) => (o === 'rome' ? '#c9962f' : o === 'free' ? '#b9a888' : `hsl(${hue(o)} 42% 46%)`)

/** Radio máximo (unidades del lienzo, 1 ≈ 5,4 km) del territorio de una región aislada; por omisión 60. */
const reach: Partial<Record<RegionId, number>> = { britannia: 110, germania: 85, gallia: 78, arabia: 95, mesopotamia: 85, armenia: 80, pontus: 80, dacia: 70, cyrenaica: 80, aegyptus: 75, mauretania: 85, numidia: 75 }
type Pt = readonly [number, number]
/** Recorta un polígono a la celda de Voronoi de la región `id` (el semiplano más cercano a su ficha que a cualquier otra). */
const voronoi = (id: RegionId, start: Pt[]): Pt[] => {
  const p = spot(id)
  let poly = start
  for (const other of regionIds) {
    if (other === id || !poly.length) continue
    const q = spot(other)
    const nx = q.x - p.x, ny = q.y - p.y
    const lim = (nx * (p.x + q.x) + ny * (p.y + q.y)) / 2
    const inside = (v: Pt) => v[0] * nx + v[1] * ny <= lim
    const next: Pt[] = []
    poly.forEach((cur, i) => {
      const prev = poly[(i + poly.length - 1) % poly.length]
      const cross = (): Pt => { const a = prev[0] * nx + prev[1] * ny - lim, b = cur[0] * nx + cur[1] * ny - lim, t = a / (a - b); return [prev[0] + t * (cur[0] - prev[0]), prev[1] + t * (cur[1] - prev[1])] }
      if (inside(cur)) { if (!inside(prev)) next.push(cross()); next.push(cur) } else if (inside(prev)) next.push(cross())
    })
    poly = next
  }
  return poly
}
const pathOf = (poly: readonly Pt[]) => (poly.length ? `M${poly.map(v => `${f1(v[0])} ${f1(v[1])}`).join('L')}Z` : '')
/** Zonas de toque: celdas de Voronoi de las regiones recortadas a un círculo (invisibles; la ficha más cercana gana). La tierra las recorta después (clip-path). */
const cells = (() => {
  const out = {} as Record<RegionId, string>
  for (const id of regionIds) {
    const p = spot(id)
    const r = reach[id] ?? 60
    out[id] = pathOf(voronoi(id, Array.from({ length: 28 }, (_, i) => [p.x + Math.cos(i / 28 * 2 * Math.PI) * r, p.y + Math.sin(i / 28 * 2 * Math.PI) * r] as Pt)))
  }
  return out
})()
/** Radio del lavado de color de cada territorio (unidades del lienzo): se desvanece hacia el borde. */
const tintRadius = (id: RegionId) => Math.min(reach[id] ?? 46, 66)
const seed = (id: string) => [...id].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) % 997, 7)
/** Círculo orgánico (ondulaciones fijas por región) alrededor de la ficha. */
const blobPoly = (id: RegionId, r: number): Pt[] => {
  const p = spot(id)
  const h = seed(id)
  const a = h % 6.28, b = (h * 7) % 6.28, c = (h * 13) % 6.28
  return Array.from({ length: 44 }, (_, i) => {
    const t = i / 44 * 2 * Math.PI
    const k = 1 + 0.1 * Math.sin(2 * t + a) + 0.07 * Math.sin(3 * t + b) + 0.035 * Math.sin(5 * t + c)
    return [p.x + Math.cos(t) * r * k, p.y + Math.sin(t) * r * k] as Pt
  })
}
/** Lavado de color (blob entero, sin recortes rectos) y contorno de la región elegida (blob más ceñido, centrado en la ficha). */
const washes = {} as Record<RegionId, string>
const outlines = {} as Record<RegionId, string>
for (const id of regionIds) {
  washes[id] = pathOf(blobPoly(id, tintRadius(id) * 1.1))
  outlines[id] = pathOf(blobPoly(id, tintRadius(id) * 0.4))
}

// Nombres en latín: mares (lon, lat, texto, giro°, tamaño), cordilleras y ríos.
const seaLabels: readonly (readonly [number, number, string, number?, number?])[] = [
  [18, 34.9, 'Mare Nostrum', 0, 20], [25.5, 33.2, 'Mare Libycum', 0, 12], [11.8, 39.6, 'Mare Tyrrhenum', 0, 12], [16.2, 42.9, 'Mare Adriaticum', 38, 11],
  [19, 38.1, 'Mare Ionium', 0, 12], [25, 38.9, 'Mare Aegaeum', 0, 12], [4.3, 42.4, 'Sinus Gallicus', 0, 10], [34, 43.2, 'Pontus Euxinus', 0, 17],
  [-12.2, 37.5, 'Oceanus Atlanticus', -90, 17], [-6.5, 49.6, 'Oceanus Britannicus', 0, 12], [3.3, 54.6, 'Mare Germanicum', 0, 12], [19.5, 56.1, 'Mare Suebicum', 0, 11],
  [50.7, 42, 'Mare Caspium', -90, 12], [-1, 39.6, 'Mare Hibericum', 0, 10],
]
const rangeLabels: readonly (readonly [number, number, string, number])[] = [
  [10.4, 46.5, 'Alpes', -6], [0.9, 42.8, 'Pyrenaei', -2], [13.7, 42.4, 'Apenninus', 52], [25.6, 47.5, 'Carpates', 20], [-3, 34.1, 'Atlas', -28], [34, 37.6, 'Taurus', -8],
  [43.5, 42.9, 'Caucasus', 14], [47.4, 33.6, 'Zagros', 42], [24.6, 43.1, 'Haemus', 0], [19.2, 43.7, 'Dinara', 42],
]
const riverLabels: readonly (readonly [number, number, string, number])[] = [
  [12.7, 42.55, 'Tiberis', 80], [11.3, 44.95, 'Padus', -3], [4.75, 44.9, 'Rhodanus', 80], [8.05, 50.2, 'Rhenus', 80], [22.4, 44.2, 'Danuvius', 10],
  [31.4, 27.4, 'Nilus', 80], [40.4, 35.7, 'Euphrates', 35], [43.2, 35.9, 'Tigris', 80], [-3.9, 39.9, 'Tagus', 0], [10.5, 52.2, 'Albis', 80], [1.8, 47.3, 'Liger', 5],
]
const text = (x: number, y: number, label: string, rot = 0, size = 12) =>
  `<text x="${f1(x)}" y="${f1(y)}" style="font-size:${size}px"${rot ? ` transform="rotate(${rot} ${f1(x)} ${f1(y)})"` : ''}>${label}</text>`
const names = (list: readonly (readonly [number, number, string, number?, number?])[], size?: number) =>
  list.map(([lon, lat, label, rot, s]) => { const [x, y] = at(lon, lat); return text(x, y, label, rot, size ?? s) }).join('')

// ── Ficha de región ─────────────────────────────────────────────────────────
const strokeIcon = (d: string) => `<svg class="map-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`
const terrainIcon: Record<string, string> = {
  plain: strokeIcon('<path d="M3 18h18M7 14l1-4m4 4V8m5 6-1-4M4 14h16"/>'),
  hills: strokeIcon('<path d="M2.5 18c2.5-6 5.5-6 7.5 0 2-4.5 4.5-7 7.5-1.5.7 1 1.7 1.5 4 1.5"/>'),
  forest: strokeIcon('<path d="m12 3.5 5 8h-3l4 6H6l4-6H7l5-8ZM12 17.5v3.5"/>'),
  mountain: strokeIcon('<path d="m2.5 19 6.5-11.5 4 6.5 2.5-3.5 6 8.5H2.5ZM9 7.5l1.8 3.2"/>'),
  river: strokeIcon('<path d="M4 6c5 0 3 4 8 4s3 4 8 4M4 14c5 0 3 4 8 4"/>'),
  city: strokeIcon('<path d="M3 9.5 12 4l9 5.5H3ZM6 12v6m4-6v6m4-6v6m4-6v6M3.5 20.5h17"/>'),
  coast: strokeIcon('<path d="M3 16c3-3 6 3 9 0s6 3 9 0M3 10.5c3-3 6 3 9 0s6 3 9 0"/>'),
  desert: strokeIcon('<path d="M3 19c4-6 8-6 18 0M17.5 5.5a2.6 2.6 0 1 0 .01 0"/>'),
}
const goodIcon: Record<string, string> = {
  wine: strokeIcon('<path d="M8 4h8l-.5 5a3.5 3.5 0 0 1-7 0L8 4ZM12 12.5V20M8.5 20h7"/>'),
  oil: strokeIcon('<path d="M12 3.5c3 4 5 6.5 5 9.5a5 5 0 0 1-10 0c0-3 2-5.5 5-9.5Z"/>'),
  garum: strokeIcon('<path d="M9.5 3.5h5M10.5 3.5v3C7 8 6.5 11 6.5 14c0 3.5 2.5 6 5.5 6.5 3-.5 5.5-3 5.5-6.5 0-3-.5-6-4-7.5v-3"/>'),
  marble: strokeIcon('<path d="m4 9 8-5 8 5v9l-8 3-8-3V9Zm0 0 8 3 8-3M12 12v9"/>'),
  silk: strokeIcon('<path d="M4 8c3-2 5 2 8 0s5 2 8 0M4 13c3-2 5 2 8 0s5 2 8 0M4 18c3-2 5 2 8 0s5 2 8 0"/>'),
  spices: strokeIcon('<path d="M5 19C5 10 10 5 19 5c0 9-5 14-14 14ZM5 19l8-8"/>'),
  tin: strokeIcon('<path d="m3.5 17 2.5-7h12l2.5 7h-17ZM8 10l1-4h6l1 4"/>'),
  silver: strokeIcon('<path d="M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16ZM8.5 12h7M12 8.5v7"/>'),
}
const relation = (attitude: number | undefined, own: boolean, free: boolean) => {
  if (own) return { label: 'Tuya', kind: 'gold' }
  if (free) return { label: 'Libre', kind: '' }
  const a = attitude ?? 0
  return a >= 50 ? { label: 'Aliada', kind: 'good' } : a >= 15 ? { label: 'Amistosa', kind: 'good' } : a > -15 ? { label: 'Neutral', kind: '' } : a > -50 ? { label: 'Tensa', kind: 'warn' } : { label: 'Hostil', kind: 'bad' }
}
const chipOf = (inner: string, kind = '', title = '') => `<span class="map-chip${kind ? ` ${kind}` : ''}"${title ? ` title="${title}" aria-label="${title}"` : ''}>${inner}</span>`
/** Fuerza en una barra (escala logarítmica: 0 … ~1500 soldados equivalentes). */
const strengthBar = (value: number) => {
  const pct = Math.max(4, Math.min(100, Math.log(1 + value) / Math.log(1501) * 100))
  const kind = pct < 45 ? 'good' : pct < 72 ? 'warn' : 'bad'
  return `<div class="map-bar ${kind}" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(pct)}" style="--v:${pct.toFixed(0)}%"><i></i></div>`
}
const armyChip = (a: ForeignArmy, error?: number) => {
  const [lo, hi] = strengthEstimate(a.strength, error)
  const where = a.siege > 0 ? wt.map.sieging : a.target ? `→ ${regions[a.target].name}` : wt.map.idle
  return chipOf(`${icon('sword')}<b>${wt.map.estimate(lo, hi)}</b><span>${factions[a.faction].name} · ${where}</span>`, 'bad', wt.map.hostile)
}

/** HTML de la ficha de una región: nombre, dueño y relación, fuerza, terreno y bien en iconos, ejércitos y acciones. */
export function regionSheet(data: MapData, id: RegionId): string {
  const r = regions[id]
  const st = data.world.regions[id]
  const own = st.owner === 'rome'
  const free = st.owner === 'free'
  const faction = factionOf(st.owner)
  const here = armiesAt(data.world, id)
  const mine = (data.armies ?? []).filter(a => a.at === id)
  const strength = data.enemyStrength?.(id) ?? st.strength
  const [lo, hi] = strengthEstimate(strength, data.scouting)
  const rel = relation(faction ? data.attitude?.[faction.id] : undefined, own, free)
  const traits = faction && data.traits ? data.traits(faction.id).slice(0, 2) : []
  const attack = data.canAttack ? data.canAttack(id) : !own
  const move = data.canMove ? data.canMove(id) : own
  const swatch = `<i class="map-swatch" style="background:${ownerColor(st.owner)}"></i>`
  return `<div class="map-card" data-region-sheet="${id}">
    <header class="map-card-head"><i class="map-swatch lg" style="background:${ownerColor(st.owner)}"></i><h3>${r.name}</h3>
      <button type="button" class="map-close" data-action="map-close" aria-label="${wt.map.close}"><span aria-hidden="true">×</span></button></header>
    <div class="map-chips">
      ${chipOf(`${swatch}<span>${ownerName(st.owner)}</span>`, '', wt.map.owner)}
      ${chipOf(rel.label, rel.kind, 'Relación')}
      <span class="map-traits" data-slot="traits">${traits.map(t => chipOf(t.label, t.kind ?? '', t.title ?? t.label)).join('')}</span>
    </div>
    <div class="map-strength" title="${wt.map.strength}">${icon('shield')}${strengthBar(strength)}<b>${own ? wt.status[st.status] : wt.map.estimate(lo, hi)}</b></div>
    <details class="map-extra"><summary>Terreno y contingentes</summary><div class="map-chips">
      ${chipOf(`${terrainIcon[r.terrain] ?? ''}<span>${wt.terrain[r.terrain]}</span>`, '', wt.map.terrain)}
      ${chipOf(`${goodIcon[r.good] ?? ''}<span>${wt.good[r.good]}</span>`, '', wt.map.good)}
      ${r.yield ? chipOf(`${icon(r.resource)}<b>${r.yield}</b>`, '', wt.map.resource) : ''}
    </div>
    ${here.length || mine.length ? `<div class="map-chips">${here.map(a => armyChip(a, data.scouting)).join('')}${mine.map(a => chipOf(`${icon('flag')}<b>${a.strength ?? ''}</b><span>${a.label ?? wt.map.garrison}</span>`, 'good', wt.map.garrison)).join('')}</div>` : ''}</details>
    <div class="map-actions">
      ${attack ? btn(wt.map.attack, 'map-attack', id, 'primary', 'sword') : ''}
      ${move ? btn('Mover', 'map-move', id, 'primary', 'arrow') : ''}
      ${btn('Detalles', 'map-info', id, 'quiet', 'info')}
    </div></div>`
}

// ── Montaje ─────────────────────────────────────────────────────────────────
type View = { s: number; x: number; y: number }
const flag = (cls: string, dx: number, dy: number, count = 0) =>
  `<g class="map-flag ${cls}" transform="translate(${dx} ${dy})"><path d="M0 0V-16L11-11 0-6Z"/>${count > 1 ? `<text x="13" y="-6">${count}</text>` : ''}</g>`
const ship = (dx: number, dy: number) => `<g class="map-ship" transform="translate(${dx} ${dy})"><path d="M-7 0H7L4 5H-4ZM0 0V-10L6-3Z"/></g>`
const tower = '<path class="map-glyph" d="M-3.4 3.2V-1.6l1.7-1.7L0-1.6l1.7-1.7 1.7 1.7v4.8Z"/>'
const pediment = '<path class="map-glyph" d="M-6.5-1.5 0-6.2l6.5 4.7ZM-5 0v5m3.3-5v5m3.4-5v5M5 0v5M-6.5 6.2h13"/>'

function markup(data: MapData) {
  const visible = regionIds.filter(id => isRelevant(id, data.era))
  const show = new Set<string>(visible)
  const sel = data.selected
  const sea = visible.flatMap(a => seaLinks[a].filter(b => a < b && show.has(b)).map(b => {
    const p = spot(a)
    const q = spot(b)
    return `<line class="map-sea-link" x1="${f1(p.x)}" y1="${f1(p.y)}" x2="${f1(q.x)}" y2="${f1(q.y)}"/>`
  })).join('')
  const landLines = sel && show.has(sel) ? landLinks[sel].filter(b => show.has(b)).map(b => {
    const p = spot(sel)
    const q = spot(b)
    return `<line class="map-link" x1="${f1(p.x)}" y1="${f1(p.y)}" x2="${f1(q.x)}" y2="${f1(q.y)}"/>`
  }).join('') : ''
  const routes = data.world.armies.filter(a => a.path.length).map(a => {
    const pts = [a.at, ...a.path].map(spot).map(p => `${f1(p.x)},${f1(p.y)}`).join(' ')
    return `<polyline class="map-route" points="${pts}" marker-end="url(#map-arrow)"/>`
  }).join('')
  // Lavado suave: un degradado radial del color del dueño por región (sin recortes rectos); los libres debajo, los de Roma encima.
  const rank = (id: RegionId) => { const o = data.world.regions[id].owner; return o === 'free' ? 0 : o === 'rome' ? 2 : 1 }
  const ordered = [...visible].sort((a, b) => rank(a) - rank(b))
  const alpha = (o: Owner) => (o === 'rome' ? 0.26 : o === 'free' ? 0.1 : 0.24)
  const tints = ordered.map(id => {
    const o = data.world.regions[id].owner
    const p = spot(id)
    const r = tintRadius(id) * 1.12
    const a = alpha(o) * (sel === id ? 1.5 : 1)
    const col = ownerColor(o)
    return `<radialGradient id="map-g-${id}" gradientUnits="userSpaceOnUse" cx="${f1(p.x)}" cy="${f1(p.y)}" r="${f1(r)}">
      <stop offset="0" stop-color="${col}" stop-opacity="${a.toFixed(2)}"/><stop offset=".55" stop-color="${col}" stop-opacity="${(a * 0.75).toFixed(2)}"/><stop offset="1" stop-color="${col}" stop-opacity="0"/></radialGradient>
      <path class="map-tint" d="${washes[id]}" fill="url(#map-g-${id})"/>`
  }).join('')
  const outline = sel && show.has(sel) ? `<path class="map-outline-glow" d="${outlines[sel]}"/><path class="map-outline" d="${outlines[sel]}"/>` : ''
  // Zonas de toque: celdas de Voronoi invisibles (la ficha más cercana gana).
  const hits = visible.map(id => `<path class="map-cell" data-region="${id}" d="${cells[id]}"/>`).join('')
  const territories = tints + hits
  const markers = visible.map(id => {
    const st = data.world.regions[id]
    const p = spot(id)
    const own = st.owner === 'rome'
    const rome = id === 'roma'
    const cls = `${own ? 'own' : st.owner === 'free' ? 'free' : 'foreign'}${rome ? ' rome' : ''}${sel === id ? ' sel' : ''}`
    const foreign = armiesAt(data.world, id)
    const mine = (data.armies ?? []).filter(a => a.at === id).length
    const owner = ownerName(st.owner)
    return `<g class="map-region ${cls}" data-region="${id}" tabindex="0" role="button" aria-label="${regions[id].name}. ${owner}"
      style="transform:translate(${f1(p.x)}px,${f1(p.y)}px) scale(var(--inv,1))">
      <circle class="map-hit" r="24"/>${rome ? '<circle class="map-halo" r="17"/>' : ''}<circle class="map-dot" r="${rome ? 12 : 8}" style="fill:${ownerColor(st.owner)}"/>${rome ? pediment : tower}
      ${foreign.length ? flag('foreign', 9, -9, foreign.length) : ''}${mine ? flag('mine', -9, -9, mine) : ''}${data.fleets?.includes(id) ? ship(13, 12) : ''}
      <text class="map-label" y="${rome ? 27 : 22}">${regions[id].name}</text></g>`
  }).join('')
  return { links: sea + landLines, routes, territories, outline, markers }
}

/** Pintura base del mapa (misma caja y proyección que el lienzo: 1000×H unidades, ver geo-proj.ts). Si no existe, se dibuja el vector. */
/** Anchura en píxeles de la pintura base (public/art/map/world.webp). */
const artPx = 2048
const artUrl = `${import.meta.env?.BASE_URL ?? '/'}art/map/world.webp`
const chrome = `
  <svg class="map-svg" role="img" aria-label="${wt.map.ariaMap}" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <path id="map-land" fill-rule="evenodd" d="${geo.land}"/>
      <clipPath id="map-clip"><use href="#map-land" clip-rule="evenodd"/></clipPath>
      <linearGradient id="map-sea-grad" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--map-sea-a)"/><stop offset="1" stop-color="var(--map-sea-b)"/></linearGradient>
      <marker id="map-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0L10 5 0 10Z" class="map-arrowhead"/></marker>
    </defs>
    <g class="map-view">
      <rect class="map-sea" x="-600" y="-600" width="${mapSize.w + 1200}" height="${mapSize.h + 1200}" fill="url(#map-sea-grad)"/>
      <image class="map-art" width="${mapSize.w}" height="${mapSize.h}" preserveAspectRatio="none"/>
      <g class="map-shallow"><use href="#map-land" class="s3"/><use href="#map-land" class="s2"/><use href="#map-land" class="s1"/></g>
      <path class="map-waves" d="${geo.waves}"/>
      <use href="#map-land" class="map-ground"/>
      <g clip-path="url(#map-clip)">
        <use href="#map-land" class="map-inner"/>
        <path class="map-deserts" fill-rule="evenodd" d="${geo.deserts}"/><path class="map-deltas" d="${geo.deltas}"/>
        <path class="map-fertile" d="${geo.fertile}"/>
        <path class="map-ranges" d="${geo.ranges}"/>
        <g class="map-cells"></g>
      </g>
      <g class="map-outlines"></g>
      <path class="map-desertdots" d="${geo.desertDots}"/>
      <path class="map-lakes" fill-rule="evenodd" d="${geo.lakes}"/>
      <path class="map-river r0" d="${geo.rivers[0]}"/><path class="map-river r1" d="${geo.rivers[1]}"/><path class="map-river r2" d="${geo.rivers[2]}"/>
      <use href="#map-land" class="map-coast"/>
      <path class="map-trees d" d="${geo.treesD}"/><path class="map-trees c" d="${geo.treesC}"/>
      <path class="map-peaks p2" d="${geo.peaks2}"/><path class="map-peaks p1" d="${geo.peaks1}"/>
      <g class="map-seanames">${names(seaLabels)}</g>
      <g class="map-rangenames">${rangeLabels.map(([lon, lat, label, rot]) => { const [x, y] = at(lon, lat); return text(x, y, label, rot, 11) }).join('')}</g>
      <g class="map-rivernames">${riverLabels.map(([lon, lat, label, rot]) => { const [x, y] = at(lon, lat); return text(x, y, label, rot, 7.5) }).join('')}</g>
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
export function mountMap(container: HTMLElement, initial: MapData, onAction: (action: MapAction, value: RegionId) => void, saved?: MapViewport): MapController {
  let data = initial
  container.classList.add('map')
  container.innerHTML = chrome
  const svg = container.querySelector<SVGSVGElement>('.map-svg')!
  const view = svg.querySelector<SVGGElement>('.map-view')!
  const links = svg.querySelector<SVGGElement>('.map-links')!
  const routes = svg.querySelector<SVGGElement>('.map-routes')!
  const markers = svg.querySelector<SVGGElement>('.map-markers')!
  const cellLayer = svg.querySelector<SVGGElement>('.map-cells')!
  const outlineLayer = svg.querySelector<SVGGElement>('.map-outlines')!
  const sheet = container.querySelector<HTMLElement>('.map-sheet')!
  let v: View = { s: 1, x: 0, y: 0 }
  let size = { w: 0, h: 0 }
  let fitted = false
  const raf: (cb: () => void) => number = typeof requestAnimationFrame === 'function' ? cb => requestAnimationFrame(cb) : cb => setTimeout(cb, 16) as unknown as number
  /** El mapa siempre cubre el visor (sin bordes de agua vacía); se puede alejar hasta ver casi todo el Mediterráneo. */
  const minS = () => Math.max(size.w / mapSize.w, size.h / mapSize.h)
  /** Tope de zoom: la pintura (2048 px para 1000 unidades) se ve a lo sumo al doble de su resolución. */
  const maxS = () => Math.max(minS() * 1.5, (2 * artPx) / mapSize.w)

  const clamp = (n: View): View => {
    const s = Math.max(minS(), Math.min(maxS(), n.s))
    const sw = mapSize.w * s
    const sh = mapSize.h * s
    return { s, x: sw <= size.w ? (size.w - sw) / 2 : Math.max(size.w - sw, Math.min(0, n.x)), y: sh <= size.h ? (size.h - sh) / 2 : Math.max(size.h - sh, Math.min(0, n.y)) }
  }
  let pending = 0
  const paint = () => {
    pending = 0
    view.setAttribute('transform', `translate(${f1(v.x)} ${f1(v.y)}) scale(${+v.s.toFixed(4)})`)
    svg.style.setProperty('--inv', String(1 / v.s))
    container.classList.toggle('map-far', v.s < 1.15)
    container.classList.toggle('map-near', v.s >= 2.4)
    if (v.s !== labelScale) layoutLabels()
  }
  const apply = () => { v = clamp(v); if (!pending) pending = raf(paint) }
  const zoomAt = (px: number, py: number, k: number) => {
    const s = Math.max(minS(), Math.min(maxS(), v.s * k))
    v = { s, x: px - (px - v.x) * s / v.s, y: py - (py - v.y) * s / v.s }
    apply()
  }
  // Animaciones suaves (botones, doble toque, centrar) e inercia al soltar; cualquier gesto las corta.
  let anim = 0
  const stop = () => { anim++ }
  const tween = (to: View, ms = 320) => {
    const id = ++anim
    const from = v
    const goal = clamp(to)
    if (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches) {
      v = goal
      apply()
      return
    }
    const t0 = performance.now()
    const step = (now: number) => {
      if (id !== anim) return
      const t = Math.min(1, (now - t0) / ms)
      const e = 1 - (1 - t) ** 3
      // el zoom se interpola en escala logarítmica para que se sienta uniforme
      const s = from.s * (goal.s / from.s) ** e
      v = { s, x: from.x + (goal.x - from.x) * e, y: from.y + (goal.y - from.y) * e }
      apply()
      if (t < 1) raf(() => step(performance.now()))
    }
    raf(() => step(performance.now()))
  }
  const glide = (vx: number, vy: number) => {
    const id = ++anim
    let last = performance.now()
    const step = (now: number) => {
      if (id !== anim) return
      const dt = Math.min(48, now - last)
      last = now
      const k = 0.0045 ** (dt / 1000)
      vx *= k; vy *= k
      v = { ...v, x: v.x + vx * dt, y: v.y + vy * dt }
      apply()
      if (Math.hypot(vx, vy) > 0.02) raf(() => step(performance.now()))
    }
    raf(() => step(performance.now()))
  }
  const viewOn = (p: { x: number; y: number }, s: number): View => ({ s, x: size.w / 2 - p.x * s, y: size.h / 2 - p.y * s })
  /** Encuadre inicial: Roma, lo que domina el jugador y sus vecinas por tierra, a un zoom en que se distingan bien. */
  const home = (): View => {
    const vis = regionIds.filter(id => isRelevant(id, data.era))
    const set = new Set<RegionId>(['roma'])
    for (const id of vis) if (data.world.regions[id].owner === 'rome') set.add(id)
    for (const id of [...set]) for (const n of landLinks[id]) if (vis.includes(n)) set.add(n)
    const pts = [...set].map(spot)
    const x0 = Math.min(...pts.map(p => p.x)), x1 = Math.max(...pts.map(p => p.x)), y0 = Math.min(...pts.map(p => p.y)), y1 = Math.max(...pts.map(p => p.y))
    const fitS = Math.min((size.w - 70) / Math.max(1, x1 - x0), (size.h - 150) / Math.max(1, y1 - y0))
    return viewOn({ x: (x0 + x1) / 2, y: (y0 + y1) / 2 }, Math.max(minS() * 1.5, Math.min(3.35, fitS)))
  }
  const focus = (id: RegionId, zoom = 4) => { stop(); v = clamp(viewOn(spot(id), Math.max(minS(), Math.min(maxS(), minS() * zoom)))); apply() }

  // Rótulos: se colocan alrededor de la ficha (debajo, derecha, izquierda, encima y diagonales) en el primer hueco libre;
  // si no cabe ninguno al zoom actual, se ocultan. Roma y la región elegida se muestran siempre. Se recalcula al cambiar el zoom.
  type Slot = { el: SVGTextElement; id: RegionId; x: number; y: number; rt: number; w: number; prio: number; always: boolean; deco: readonly [number, number, number, number] }
  let slots: Slot[] = []
  let labelScale = 0
  type Box = { l: number; t: number; r: number; b: number }
  const overlap = (a: Box, b: Box) => a.l < b.r && a.r > b.l && a.t < b.b && a.b > b.t
  const buildLabels = () => {
    const sel = data.selected
    slots = [...markers.querySelectorAll<SVGGElement>('.map-region')].map(g => {
      const id = g.dataset.region as RegionId
      const p = spot(id)
      const owner = data.world.regions[id].owner
      const rt = id === 'roma' ? 12 : 8
      const foreign = armiesAt(data.world, id).length > 0
      const mine = (data.armies ?? []).some(a => a.at === id)
      const ship = !!data.fleets?.includes(id)
      // Hueco que ocupan banderas y barco junto a la ficha (izq, arriba, der, abajo, en px de pantalla).
      const deco = [rt + 2 + (mine ? 22 : 0), rt + 2 + (foreign || mine ? 18 : 0), rt + 2 + (foreign ? 24 : 0) + (ship ? 12 : 0), rt + 2 + (ship ? 14 : 0)] as const
      const prio = id === sel ? 0 : id === 'roma' ? 1 : (owner === 'rome' ? 100 : 0) + regions[id].yield
      return { el: g.querySelector<SVGTextElement>('.map-label')!, id, x: p.x, y: p.y, rt, w: 0, prio: id === sel ? 1e9 : id === 'roma' ? 1e8 : prio, always: id === sel || id === 'roma', deco }
    }).filter(sl => sl.el).sort((a, b) => b.prio - a.prio)
    labelScale = 0
  }
  const layoutLabels = () => {
    labelScale = v.s
    const placed: Box[] = slots.map(sl => ({ l: sl.x * v.s - sl.deco[0], t: sl.y * v.s - sl.deco[1], r: sl.x * v.s + sl.deco[2], b: sl.y * v.s + sl.deco[3] }))
    const taken: Box[] = []
    for (const sl of slots) {
      if (!sl.w) {
        sl.el.classList.remove('off')
        const measured = typeof sl.el.getComputedTextLength === 'function' ? sl.el.getComputedTextLength() : 0
        sl.w = (measured || sl.el.textContent!.length * 7.4) + 4
      }
      const cx = sl.x * v.s, cy = sl.y * v.s, r = sl.rt
      const w = sl.w
      const opts: readonly (readonly [anchor: string, dx: number, dy: number])[] = [
        ['middle', 0, r + 14], ['start', r + 5, 4], ['end', -(r + 5), 4], ['middle', 0, -(r + 7)],
        ['start', r - 1, r + 15], ['end', 1 - r, r + 15], ['start', r - 1, -(r + 8)], ['end', 1 - r, -(r + 8)],
      ]
      const boxOf = ([anchor, dx, dy]: (typeof opts)[number]): Box => {
        const x0 = cx + dx - (anchor === 'middle' ? w / 2 : anchor === 'end' ? w : 0)
        return { l: x0 - 2, t: cy + dy - 12, r: x0 + w + 2, b: cy + dy + 5 }
      }
      // Fichas (con sus banderas) y rótulos ya colocados ocupan sitio.
      const free = (box: Box) => !placed.some(o => overlap(box, o)) && !taken.some(o => overlap(box, o))
      let pick = opts.find(o => free(boxOf(o)))
      if (!pick && sl.always) pick = opts.find(o => !taken.some(box => overlap(boxOf(o), box)))
      sl.el.classList.toggle('off', !pick)
      if (pick) {
        sl.el.setAttribute('x', String(pick[1]))
        sl.el.setAttribute('y', String(pick[2]))
        sl.el.style.textAnchor = pick[0]
        taken.push(boxOf(pick))
      }
    }
  }
  document.fonts?.ready.then(() => { slots.forEach(sl => { sl.w = 0 }); if (slots.length) layoutLabels() }).catch(() => {})

  const draw = () => {
    const m = markup(data)
    links.innerHTML = m.links
    routes.innerHTML = m.routes
    cellLayer.innerHTML = m.territories
    outlineLayer.innerHTML = m.outline
    markers.innerHTML = m.markers
    buildLabels()
    layoutLabels()
    const id = data.selected
    sheet.hidden = !id
    sheet.innerHTML = id ? regionSheet(data, id) : ''
  }
  const select = (id: RegionId | null) => {
    data = { ...data, selected: id }
    draw()
    if (!id) return
    const marker = spot(id)
    const py = marker.y * v.s + v.y
    if (py > size.h * 0.53) tween({ ...v, y: v.y + size.h * 0.43 - py }, 180)
  }
  const update = (next: MapData) => { data = { ...next, selected: next.selected === undefined ? data.selected : next.selected }; draw() }

  const resize = () => {
    size = { w: container.clientWidth, h: container.clientHeight }
    if (!size.w || !size.h) return
    if (!fitted) { fitted = true; v = saved ? viewOn(saved, saved.scale) : home() }
    apply()
  }
  const observer = new ResizeObserver(resize)
  observer.observe(container)

  // Gestos: un dedo arrastra (con inercia), dos dedos pellizcan, la rueda y el doble toque acercan. Un toque corto selecciona.
  const pointers = new Map<number, { x: number; y: number }>()
  let tap: { x: number; y: number; id: RegionId | null; moved: boolean } | null = null
  let pinch = 0
  let vel = { x: 0, y: 0 }
  let lastTap = { t: 0, x: 0, y: 0 }
  const local = (e: PointerEvent | WheelEvent) => { const b = svg.getBoundingClientRect(); return { x: e.clientX - b.left, y: e.clientY - b.top } }
  svg.addEventListener('pointerdown', e => {
    stop()
    const p = local(e)
    pointers.set(e.pointerId, p)
    vel = { x: 0, y: 0 }
    if (pointers.size === 1) tap = { ...p, id: (e.target as Element).closest<SVGElement>('[data-region]')?.dataset.region as RegionId | undefined ?? null, moved: false }
    else { tap = null; const [a, b] = [...pointers.values()]; pinch = Math.hypot(a.x - b.x, a.y - b.y) }
  })
  let lastMove = 0
  svg.addEventListener('pointermove', e => {
    const old = pointers.get(e.pointerId)
    if (!old) return
    const p = local(e)
    pointers.set(e.pointerId, p)
    if (pointers.size === 1) {
      if (tap && !tap.moved && Math.hypot(p.x - tap.x, p.y - tap.y) > 6) { tap.moved = true; svg.setPointerCapture(e.pointerId) }
      if (!tap || tap.moved) {
        const now = performance.now()
        const dt = Math.max(1, now - lastMove)
        lastMove = now
        vel = { x: vel.x * 0.5 + (p.x - old.x) / dt * 0.5, y: vel.y * 0.5 + (p.y - old.y) / dt * 0.5 }
        v = { ...v, x: v.x + p.x - old.x, y: v.y + p.y - old.y }
        apply()
      }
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
    if (e.type === 'pointerup' && tap && !tap.moved) {
      const now = performance.now()
      const p = local(e)
      if (now - lastTap.t < 320 && Math.hypot(p.x - lastTap.x, p.y - lastTap.y) < 28) {
        lastTap = { t: 0, x: 0, y: 0 }
        tween({ s: v.s * 1.9, x: p.x - (p.x - v.x) * 1.9, y: p.y - (p.y - v.y) * 1.9 }, 260)
      } else { lastTap = { t: now, x: p.x, y: p.y }; select(tap.id) }
    } else if (e.type === 'pointerup' && tap?.moved && pointers.size === 0 && performance.now() - lastMove < 80 && Math.hypot(vel.x, vel.y) > 0.15) glide(vel.x, vel.y)
    tap = null
    pinch = 0
  }
  svg.addEventListener('pointerup', lift)
  svg.addEventListener('pointercancel', lift)
  svg.addEventListener('wheel', e => { e.preventDefault(); stop(); const p = local(e); zoomAt(p.x, p.y, Math.exp(-e.deltaY * 0.0015)) }, { passive: false })
  svg.addEventListener('keydown', e => {
    const id = (e.target as Element).closest<SVGElement>('[data-region]')?.dataset.region as RegionId | undefined
    if (id && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); select(id) }
  })
  const zoomBy = (k: number) => tween({ s: v.s * k, x: size.w / 2 - (size.w / 2 - v.x) * k, y: size.h / 2 - (size.h / 2 - v.y) * k }, 260)
  const onClick = (e: MouseEvent) => {
    const el = (e.target as Element).closest<HTMLElement>('[data-action^="map-"]')
    if (!el) return
    e.stopPropagation()
    const action = el.dataset.action!
    const value = el.dataset.value as RegionId
    if (action === 'map-close') select(null)
    else if (action === 'map-zoom-in') zoomBy(1.7)
    else if (action === 'map-zoom-out') zoomBy(1 / 1.7)
    else if (action === 'map-center') tween(home(), 420)
    else onAction(action as MapAction, value)
  }
  container.addEventListener('click', onClick)

  // Pintura base opcional: si el archivo carga, el CSS oculta el vector (costas, relieve, bosques, nombres) y solo queda la capa interactiva.
  if (typeof Image !== 'undefined') {
    const probe = new Image()
    probe.onload = () => { if (!container.contains(svg)) return; svg.querySelector('.map-art')?.setAttribute('href', artUrl); container.classList.add('map-painted') }
    probe.src = artUrl
  }

  draw()
  resize()
  return { update, select, focus,
    viewport: () => ({ scale: v.s, x: (size.w / 2 - v.x) / v.s, y: (size.h / 2 - v.y) / v.s }),
    destroy: () => {
      stop()
      observer.disconnect()
      container.removeEventListener('click', onClick)
      container.classList.remove('map', 'map-far', 'map-near', 'map-painted')
      container.innerHTML = ''
    },
  }
}
