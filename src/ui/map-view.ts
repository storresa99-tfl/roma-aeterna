import {esc} from './art/ornaments'
import { mapPasses, mapSites, viaAppia } from '../data/map-sites'
import type { Campaign } from '../campaign/view'
import { markSlow,useCampaign } from './map-mode'
import { powerSaver } from './settings-power'
import type { Siege } from '../game/sieges'
// Mapa del mundo romano dibujado a la gouache sobre la geografía real (Natural Earth, ver scripts/build-geo.mjs), en SVG en línea.
// Pensado para móvil vertical: se mueve arrastrando (con inercia), se acerca con pellizco, doble toque o botones (Pointer Events,
// sin librerías). Tocar un territorio abre su ficha.
import { regionIds, factionIds, type Era, type FactionId, type RegionId } from '../game/contracts'
import { factions } from '../data/factions'
import { isRelevant, landLinks, mapSize, regions, seaLinks, type Owner } from '../data/regions'
import { projectUnits } from '../data/geo-proj'
import { geo } from '../data/geo'
import { borders } from '../data/geo-borders'
import { orderText } from '../data/text-army'
import { mapUi } from '../data/text-map'
import { wt } from '../data/text-world'
import { t } from '../data/text'
import { armiesAt, route, strengthEstimate, type ForeignArmy, type WorldState } from '../game/world'
import { btn, num, stockString } from './format'
import { icon, type Icon } from './icons'
import { detailRatio, insetRects, maxZoom, parseTiles, tileRects, tileVisible, wantsTiles, type TileRect, type Tiles } from './map-tiles'

/** map-send: enviar la fuerza `extra` a la región `value` (mover si es tuya, atacar si no); map-force: abrir el panel de la fuerza `value`;
 *  map-threat: abrir la hoja de amenaza del ejército enemigo `value`. */
export type MapAction = 'map-attack' | 'map-move' | 'map-info' | 'map-send' | 'map-force' | 'map-threat' | 'map-diplomacy' | 'map-trade' | 'map-rush' | 'map-scout' | 'siege-open'
/** Ejército o flota del jugador: su posición la decide el sistema de ejército; el mapa solo la dibuja. */
export type MapArmy = {
  id: number | string; at: RegionId; strength?: number; count?:number; stops?:number[]; label?: string
  /** Nombre del general que manda, moral (0–100) y órdenes (stay | march | siege | patrol). */
  general?: string; morale?: number; orders?: string; supplied?: boolean; path?: readonly RegionId[]; target?: RegionId; arrival?: number
}
export type MapTrait = { label: string; kind?: 'good' | 'bad' | 'warn' | ''; title?: string }
const layers = {
  politics: { label: 'Política', icon: 'flag' },
  diplomacy: { label: 'Diplomacia', icon: 'diplomacy' },
  romanization: { label: 'Romanización', icon: 'aqueduct' },
  unrest: { label: 'Orden', icon: 'unrest' },
  trade: { label: 'Comercio', icon: 'trade' },
  military: { label: 'Militar', icon: 'army' },
} satisfies Record<string, { label: string; icon: Icon }>
export type MapLayer = keyof typeof layers
type Attitude = 'war' | 'client' | 'ally' | 'hostile' | 'neutral'
type March = { path: RegionId[]; stops?:number[]; years: number; rushed?: number; cost?: { wheat: number; coins: number }; blocked?: RegionId; unsupplied?: RegionId }
export type MapData = {
  year: number
  appianRoad?: boolean
  peopleOf?: (id: RegionId) => FactionId | undefined
  undo?:string[]
  provinces?: Partial<Record<RegionId, { years?:number;detail?:string;people?:number;loyalty: number; required?: number; present?: number }>>
  known?: ReadonlySet<RegionId>
  scout?: (id: RegionId) => number | undefined
  sieges?: readonly Siege[]
  layer?: MapLayer
  relations?: Partial<Record<FactionId, Attitude>>
  pacts?: readonly (readonly [FactionId, FactionId])[]
  rumors?: readonly FactionId[]
  romanization?: Partial<Record<RegionId, number>>
  unrest?: Partial<Record<RegionId, number>>
  passage?: readonly RegionId[]
  tradePartners?: readonly FactionId[]
  trade?: readonly { kind: 'land' | 'sea'; to: RegionId }[]
  march?: (force: string, destination: RegionId) => March | undefined
  era: Era
  world: WorldState
  armies?: readonly MapArmy[]
  /** Flotas del jugador con su ficha; si falta, se dibuja una por cada región de `fleets`. */
  fleetForces?: readonly MapArmy[]
  fleets?: readonly RegionId[]
  /** Dónde estaba cada unidad la última vez que se vio el mapa («a:<id>» ejército propio, «s:<id>» flota, «f:<id>» enemigo): las que se han movido se animan. */
  from?: Readonly<Record<string, RegionId>>
  selected?: RegionId | null
  /** Margen de error de las estimaciones de fuerza (0,3 por omisión; baja con tecnología y héroes). */
  guard?:number
  recent?: RegionId[]
  contested?: RegionId[]
  seats?: RegionId[]
  intel?: (id: RegionId) => { error: number; label: string }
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
export type MapViewport = { yaw?:number; x: number; y: number; scale: number }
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
export const spot = (id: RegionId) => ({ x: regions[id].x * mapSize.w, y: regions[id].y * mapSize.h })
const ownerName = (o: Owner) => (o === 'rome' ? wt.owner.rome : o === 'free' ? wt.owner.free : factions[o].name)
const factionOf = (o: Owner) => (o === 'rome' || o === 'free' ? undefined : factions[o])
const hue = (owner: string) => (factionIds as readonly string[]).indexOf(owner) * 47 % 360
/** Color de un dueño: Roma en el rojo romano, los libres en arena y cada potencia con su matiz. */
export const ownerColor = (o: Owner) => (o === 'rome' ? '#a3262a' : o === 'free' ? '#b9a888' : `hsl(${hue(o)} 42% 46%)`)
/** Tinta de la frontera de un dueño: el mismo matiz, más oscuro. */
const ownerInk = (o: Owner) => (o === 'rome' ? '#6e1519' : o === 'free' ? '#7a6a4c' : `hsl(${hue(o)} 45% 26%)`)

type Pt = readonly [number, number]
/** Territorio de cada región (scripts/build-borders.mjs): relleno, frontera con otra región y límite con tierra sin reclamar. */
const territory = (id: RegionId) => borders[id]
/** Ancla de las flotas: vector hacia el mar más próximo (si el script no lo trae, hacia abajo). */
const seaDir = (id: RegionId): Pt => { const s = territory(id)?.sea; return s ? [s[0], s[1]] : [0, 1] }

// Nombres geográficos: mares (lon, lat, texto, giro°, tamaño), cordilleras y ríos.
export const seaLabels: readonly (readonly [number, number, string, number?, number?])[] = [
  [18, 34.9, 'Mediterráneo', 0, 20], [25.5, 33.2, 'Mar de Libia', 0, 12], [11.8, 39.6, 'Mar Tirreno', 0, 12], [16.2, 42.9, 'Mar Adriático', 38, 11],
  [19, 38.1, 'Mar Jónico', 0, 12], [25, 38.9, 'Mar Egeo', 0, 12], [4.3, 42.4, 'Golfo de León', 0, 10], [34, 43.2, 'Mar Negro', 0, 17],
  [-12.2, 37.5, 'Océano Atlántico', -90, 17], [-6.5, 49.6, 'Canal de la Mancha', 0, 12], [3.3, 54.6, 'Mar del Norte', 0, 12], [19.5, 56.1, 'Mar Báltico', 0, 11],
  [50.7, 42, 'Mar Caspio', -90, 12], [-1, 39.6, 'Mar Ibérico', 0, 10],
]
export const rangeLabels: readonly (readonly [number, number, string, number])[] = [
  [10.4, 46.5, 'Alpes', -6], [0.9, 42.8, 'Pirineos', -2], [13.7, 42.4, 'Apeninos', 52], [25.6, 47.5, 'Cárpatos', 20], [-3, 34.1, 'Atlas', -28], [34, 37.6, 'Taurus', -8],
  [43.5, 42.9, 'Cáucaso', 14], [47.4, 33.6, 'Zagros', 42], [24.6, 43.1, 'Balcanes', 0], [19.2, 43.7, 'Alpes Dináricos', 42],
]
export const riverLabels: readonly (readonly [number, number, string, number])[] = [
  [12.7, 42.55, 'Tíber', 80], [11.3, 44.95, 'Po', -3], [4.75, 44.9, 'Ródano', 80], [8.05, 50.2, 'Rin', 80], [22.4, 44.2, 'Danubio', 10],
  [31.4, 27.4, 'Nilo', 80], [40.4, 35.7, 'Éufrates', 35], [43.2, 35.9, 'Tigris', 80], [-3.9, 39.9, 'Tajo', 0], [10.5, 52.2, 'Elba', 80], [1.8, 47.3, 'Loira', 5],
]
const text = (x: number, y: number, label: string, rot = 0, size = 12) =>
  `<text x="${f1(x)}" y="${f1(y)}" style="font-size:${size}px"${rot ? ` transform="rotate(${rot} ${f1(x)} ${f1(y)})"` : ''}>${label}</text>`
const names = (list: readonly (readonly [number, number, string, number?, number?])[], size?: number) =>
  list.map(([lon, lat, label, rot, s]) => { const [x, y] = at(lon, lat); return text(x, y, label, rot, size ?? s) }).join('')

// ── Unidades (ejércitos y flotas) ───────────────────────────────────────────
/** Una ficha del mapa: ejército propio, flota propia o ejército enemigo. */
export type Unit = {
  key: string
  kind: 'army' | 'fleet' | 'foe'
  id: string
  at: RegionId
  name: string
  strength: number
  count?:number
  faction?: FactionId
  siege: boolean
  supplied?: boolean
  target: RegionId | null
  origin?: RegionId
  arrival?: number
  morale?: number
  general?: string
  orders?: string
}
/** Todas las fichas visibles (en la época del mapa), enemigas primero. */
export function unitsOf(data: MapData): Unit[] {
  const out: Unit[] = []
  for (const a of data.world.armies) {
    if (!isRelevant(a.at, data.era) || data.known && !data.known.has(a.at)) continue
    out.push({ key: `f:${a.id}`, kind: 'foe', id: String(a.id), at: a.at, name: a.name ?? factions[a.faction].name, strength: a.strength, faction: a.faction, siege: a.siege > 0, target: a.target, origin: a.origin })
  }
  const mine = (kind: 'army' | 'fleet', list: readonly MapArmy[]) => {
    for (const a of list) {
      if (!isRelevant(a.at, data.era)) continue
      out.push({ key: `${kind === 'army' ? 'a' : 's'}:${a.id}`, kind, id: String(a.id), at: a.at, name: a.label ?? (kind === 'army' ? mapUi.unit.army : mapUi.unit.fleet),
        strength: a.strength ?? 0, count:a.count, siege: a.orders === 'siege', target: a.target ?? a.path?.at(-1) ?? null, arrival: a.arrival, morale: a.morale, general: a.general, orders: a.orders, supplied: a.supplied })
    }
  }
  mine('army', data.armies ?? [])
  mine('fleet', data.fleetForces ?? (data.fleets ?? []).map((at, i) => ({ id: `legacy${i}`, at })))
  return out
}
export type Placed = Unit & { dx: number; dy: number; more: number }
/** Separación entre fichas contiguas (unidades de ficha; × --us = ≥ 33 px en pantalla): cada ficha conserva un blanco táctil de 32 px propio. */
const tokenStep = 28
/** Hueco de cada ficha junto a su región (px de pantalla desde el centro): propias a la izquierda, enemigas a la derecha, flotas hacia el mar. */
export function arrange(units: readonly Unit[]): { placed: Placed[]; deco: Map<RegionId, readonly [number, number, number, number]> } {
  const byRegion = new Map<RegionId, Unit[]>()
  for (const u of units) (byRegion.get(u.at) ?? byRegion.set(u.at, []).get(u.at)!).push(u)
  const placed: Placed[] = []
  const deco = new Map<RegionId, readonly [number, number, number, number]>()
  for (const [id, list] of byRegion) {
    const rt = id === 'roma' ? 12 : 8
    const ext = [rt + 2, rt + 2, rt + 2, rt + 2]
    const [sx, sy] = seaDir(id)
    const grow = (dx: number, dy: number) => { ext[0] = Math.max(ext[0], 12 - dx); ext[1] = Math.max(ext[1], 30 - dy); ext[2] = Math.max(ext[2], dx + 18); ext[3] = Math.max(ext[3], dy + 9) }
    for (const kind of ['army', 'foe', 'fleet'] as const) {
      const group = list.filter(u => u.kind === kind)
      group.slice(0, 3).forEach((u, i) => {
        const more = i === 2 ? group.length - 3 : 0
        let dx: number, dy: number
        if (kind === 'army') { dx = -(rt + 18 + i * tokenStep); dy = 6 }
        else if (kind === 'foe') { dx = rt + 16 + i * tokenStep; dy = 6 }
        else { const off = rt + 26; dx = sx * off - sy * i * tokenStep; dy = sy * off + sx * i * tokenStep + 4 }
        placed.push({ ...u, dx: Math.round(dx), dy: Math.round(dy), more })
        grow(dx, dy)
      })
    }
    deco.set(id, ext as unknown as readonly [number, number, number, number])
  }
  return { placed, deco }
}
const unitColor = (u: Unit) => (u.kind === 'foe' ? `hsl(${hue(u.faction ?? '')} 48% 38%)` : '#a3262a')
const unitInk = (u: Unit) => (u.kind === 'foe' ? `hsl(${hue(u.faction ?? '')} 40% 20%)` : '#5a1014')
/** Ficha pintada: asta, banderín del dueño, escudo (ejército) o casco con vela (flota); un asedio añade una llama. */
const tokenSvg = (u: Placed) => {
  const body = u.kind === 'fleet'
    ? `<path class="u-hull" d="M-11 0H11L7 6H-7Z"/><path class="u-pole" d="M0 0V-22"/><path class="u-sail" d="M1.5-20Q11-14 10-3H1.5Z"/><path class="u-ban" d="M0-22H9l-2.5 3L9-16H0Z"/>`
    : `<path class="u-pole" d="M0 3V-25"/><path class="u-ban" d="M0-25H13l-3.5 4.5L13-16H0Z"/>
      <path class="u-shd" d="M-7.5-10h15v8.5c0 4.5-3.4 7.4-7.5 9.5-4.1-2.1-7.5-5-7.5-9.5Z"/>
      ${u.kind === 'foe' ? '<path class="u-gly" d="M-3.5-5.5 3.5 1.5M3.5-5.5-3.5 1.5"/>' : '<path class="u-gly" d="M0-7.5V3M-3.5-3H3.5"/>'}`
  const siege = u.siege ? '<g class="u-siege" transform="translate(-10 -17)"><circle r="5.5"/><path d="M0 2.5C-2.5 1-2.5-1.5-.5-3.5c0 1.5 1 2 1.5 1.5.5 1 1.5 1.5 1 4Z"/></g>' : ''
  const count = u.more > 0 ? `<g class="u-more" transform="translate(11 6)"><circle r="6.5"/><text y="3">+${num(u.more)}</text></g>` : ''
  return `<ellipse class="u-sh" cy="${u.kind === 'fleet' ? 5 : 8}" rx="${u.kind === 'fleet' ? 12 : 9}" ry="3"/>${body}${siege}${count}`
}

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

/** Plegar la ficha a su cabecera y sus datos clave (deja ver el mapa). */
const foldButton = `<button type="button" class="map-fold" data-action="map-fold" aria-label="Plegar o desplegar la ficha" aria-expanded="true"><span aria-hidden="true"></span></button>`

const sendButton = (u: Unit, id: RegionId, own: boolean, primary: boolean) =>
  `<button type="button" class="${primary ? 'primary' : 'quiet'}" data-action="map-send" data-value="${id}" data-force="${u.id}">${icon(own ? 'arrow' : 'sword')}<span>${own ? mapUi.act.sendHere(u.name) : mapUi.act.attackWith(u.name)}</span></button>`
/** Botones para llevar una fuerza propia a esta región: la que se está moviendo (destacada) o, si no, cada una de las demás. */
function sendRow(data: MapData, id: RegionId, moving?: Unit) {
  const own = data.world.regions[id].owner === 'rome'
  const canPass = !!data.passage?.includes(id)
  if (moving) {
    if (moving.at === id) return ''
    const canMove = own || (canPass && moving.kind === 'army')
    const plan = canMove ? data.march?.(moving.id, id) : undefined
    if (canMove && data.march && !plan) return '<p class="map-hint">No hay una ruta segura hasta aquí.</p>'
    const eta = plan ? `<p class="map-hint"><b>${t.turns(plan.years)}</b> · ${plan.path.map(region => regions[region].name).join(' → ')}</p>
      ${plan.cost ? `<div class="map-hint">Extra por año ${stockString(plan.cost)}</div>` : ''}
      ${plan.blocked ? `<p class="map-hint">Enemigos en ${regions[plan.blocked].name}: pueden detener la marcha.</p>` : ''}
      ${plan.unsupplied ? `<p class="map-hint">Sin suministros en ${regions[plan.unsupplied].name}.</p>` : ''}` : ''
    const fast = plan?.rushed !== undefined && plan.rushed < plan.years
      ? `<button type="button" class="quiet" data-action="map-rush" data-value="${id}" data-force="${moving.id}">${icon('arrow')}<span>Forzar marcha · ${t.turns(plan.rushed)}</span></button>` : ''
    return `${eta}<div class="map-actions map-sends">${sendButton(moving, id, canMove, true)}${fast}</div>
      ${fast ? '<p class="map-hint">La marcha forzada causa fatiga y desgaste.</p>' : ''}`
  }
  const mine = unitsOf(data).filter(u => u.kind !== 'foe' && u.at !== id && !u.id.startsWith('legacy') && (u.kind === 'army' || data.world.regions[id].owner === 'rome' || regions[id].coast))
  return mine.length ? `<div class="map-actions map-sends strip">${mine.slice(0, 2).map(u => sendButton(u, id, own || (canPass && u.kind === 'army'), false)).join('')}</div>` : ''
}
/** Órdenes de una fuerza propia: quieta en tierra ajena no está «en guarnición», está acampada. */
export function ordersLabel(data: MapData, u: Unit) {
  const order = u.siege ? 'siege' : u.orders ?? 'stay'
  if (order === 'stay' && data.world.regions[u.at].owner !== 'rome') return mapUi.unit.camped
  return orderText[order] ?? orderText.stay
}
/** Ficha de una unidad: ejército o flota propios (fuerza, moral, general, órdenes) o ejército enemigo (estimación, objetivo, asedio). */
export function unitSheet(data: MapData, u: Unit): string {
  const where = regions[u.at].name
  const close = `${foldButton}<button type="button" class="map-close" data-action="map-close" aria-label="${wt.map.close}"><span aria-hidden="true">×</span></button>`
  if (u.kind === 'foe') {
    const faction = factions[u.faction!]
    const [lo, hi] = strengthEstimate(u.strength, data.scouting)
    const status = u.siege ? mapUi.unit.sieging(where) : u.target ? mapUi.unit.marching(regions[u.target].name) : mapUi.unit.camped
    const own = data.world.regions[u.at].owner === 'rome'
    return `<div class="map-card" data-unit-sheet="${u.key}">
      <header class="map-card-head"><i class="map-swatch lg" style="background:${unitColor(u)}"></i><h3>${mapUi.unit.foe}</h3>${close}</header>
      <div class="map-chips">
        ${chipOf(`<i class="map-swatch" style="background:${unitColor(u)}"></i><span>${faction.name}</span>`, 'bad', wt.map.owner)}
        ${chipOf(`${icon('sword')}<b>${wt.map.estimate(lo, hi)}</b><span>puntos de fuerza</span>`, 'bad', mapUi.unit.estimate)}
        ${chipOf(status, u.siege ? 'warn' : '', mapUi.unit.orders)}
        ${u.origin && u.origin !== u.at ? chipOf(`${mapUi.unit.origin} ${regions[u.origin].name}`, '', mapUi.unit.origin) : ''}
      </div>
      <div class="map-actions">
        ${u.siege || u.target ? btn(mapUi.act.threat, 'map-threat', u.id, 'primary', 'shield') : ''}
        ${!own ? btn(mapUi.act.attackHere, 'map-attack', u.at, 'quiet', 'sword') : ''}
        ${btn(wt.map.info, 'map-info', u.at, 'quiet', 'info')}
      </div></div>`
  }
  const fleet = u.kind === 'fleet'
  return `<div class="map-card" data-unit-sheet="${u.key}">
    <header class="map-card-head"><i class="map-swatch lg" style="background:${unitColor(u)}"></i><h3>${u.name}</h3>${close}</header>
    <div class="map-chips">
      ${chipOf(`${icon('sword')}<b>${num(u.strength)}</b>`, 'good', mapUi.unit.strength)}
      ${u.count!==undefined?chipOf(num(u.count)+(fleet?' naves':' soldados')):''}
      ${u.morale === undefined ? '' : chipOf(`${icon('happy')}<b>${mapUi.unit.moraleOf(Math.round(u.morale))}</b>`, u.morale < 40 ? 'bad' : u.morale < 60 ? 'warn' : '', mapUi.unit.morale)}
      ${chipOf(u.general ?? mapUi.unit.noGeneral, u.general ? 'gold' : '', mapUi.unit.general)}
      ${u.supplied === false ? chipOf('Sin suministros', 'bad', 'Suministros') : u.supplied ? chipOf('Abastecido', 'good', 'Suministros') : ''}
      ${u.target && u.orders === 'march' ? chipOf(`Destino: ${regions[u.target].name}${u.arrival === undefined ? '' : ` · ${t.monthless(u.arrival)}`}`, '', 'Llegada estimada') : ''}
      ${chipOf(ordersLabel(data, u), u.siege ? 'warn' : '', mapUi.unit.orders)}
      ${chipOf(`${terrainIcon[regions[u.at].terrain] ?? ''}<span>${where}</span>`, '', mapUi.unit.place)}
    </div>
    <div class="map-actions">
      ${btn(mapUi.act.pickDest, 'map-pick', u.key, 'primary', 'arrow')}
      ${btn(fleet ? mapUi.unit.fleet : mapUi.act.troops, 'map-force', u.id, 'quiet', 'army')}
    </div></div>`
}
/** Aviso mientras se elige destino. */
const movingBanner = (u: Unit) => `<div class="map-card map-moving"><header class="map-card-head"><i class="map-swatch lg" style="background:${unitColor(u)}"></i>
  <h3>${mapUi.act.moving(u.name)}</h3></header><p class="map-hint">${mapUi.act.movingHint}</p>
  <div class="map-actions">${btn(mapUi.act.cancel, 'map-cancel', '', 'quiet')}</div></div>`

/** HTML de la ficha de una región: nombre, dueño y relación, fuerza, terreno y bien en iconos, ejércitos y acciones. */
export function regionSheet(data: MapData, id: RegionId, moving?: Unit): string {
  const r = regions[id]
  if (data.known && !data.known.has(id)) {
    const cost = data.scout?.(id)
    return `<div class="map-card" data-region-sheet="${id}">
      <header class="map-card-head"><h3>${r.name}</h3>
        <button type="button" class="map-close" data-action="map-close" aria-label="${wt.map.close}"><span aria-hidden="true">×</span></button></header>
      <p class="map-hint">Territorio por explorar.</p>
      ${cost === undefined ? '<p class="map-hint">Explora primero una región vecina o llega por mar desde un puerto.</p>'
        : btn(`Enviar exploradores · ${num(cost)} denarios`, 'map-scout', id, 'primary', 'eye')}</div>`
  }
  const st = data.world.regions[id]
  const own = st.owner === 'rome'
  const free = st.owner === 'free'
  const people = free ? data.peopleOf?.(id) : undefined
  const faction = people ? factions[people] : factionOf(st.owner)
  const here = armiesAt(data.world, id)
  const mine = (data.armies ?? []).filter(a => a.at === id)
  const strength = data.enemyStrength?.(id) ?? st.strength
  const [lo, hi] = strengthEstimate(strength, data.intel?.(id).error ?? data.scouting)
  const rel = relation(faction ? data.attitude?.[faction.id] : undefined, own, free && !faction)
  const traits = faction && data.traits ? data.traits(faction.id).slice(0, 2) : []
  const province = data.provinces?.[id]
  const siege = data.sieges?.find(item => item.target === id)
  const attack = data.canAttack ? data.canAttack(id) : !own
  const swatch = `<i class="map-swatch" style="background:${ownerColor(faction?.id ?? st.owner)}"></i>`
  return `<div class="map-card" data-region-sheet="${id}">
    <header class="map-card-head"><i class="map-swatch lg" style="background:${ownerColor(st.owner)}"></i><h3>${r.name}</h3>
      <button type="button" class="map-info-btn" data-action="map-info" data-value="${id}" aria-label="Detalles de ${r.name}" title="Detalles">${icon('info')}</button>${foldButton}<button type="button" class="map-close" data-action="map-close" aria-label="${wt.map.close}"><span aria-hidden="true">×</span></button></header>
    <div class="map-chips">
      ${chipOf(`${swatch}<span>${faction?.name ?? ownerName(st.owner)}</span>`, '', wt.map.owner)}
      ${chipOf(rel.label, rel.kind, 'Relación')}
      ${id==='roma'&&own&&data.guard?chipOf(num(data.guard)+' en guarnición') : ''}
      ${data.passage?.includes(id) ? chipOf('Paso militar', 'good', 'Permiso de tránsito') : ''}
      ${faction && data.tradePartners?.includes(faction.id) ? chipOf('Derechos comerciales', 'good', 'Comercio') : ''}
      <span class="map-traits" data-slot="traits">${traits.map(t => chipOf(t.label, t.kind ?? '', t.title ?? t.label)).join('')}</span>
    </div>
    <div class="map-strength" title="${wt.map.strength}">${icon('shield')}<span class="map-strength-label">${own ? mapUi.region.status : mapUi.region.defence}</span>${strengthBar(strength)}<b>${own ? wt.status[st.status] : wt.map.estimate(lo, hi)}${own ? '' : `<small>puntos de fuerza</small>`}</b></div>
    ${province ? `<div class="map-chips">
      <details class="map-extra"><summary>Lealtad ${num(province.loyalty)}/100 · Riesgo de revuelta ${Math.round(100*(data.unrest?.[id]??0))} %</summary>${province.detail??''}</details>
      ${province.required === undefined ? '' : chipOf(`Guarnición ${num(province.present ?? 0)} / ${num(province.required)}`, (province.present ?? 0) < province.required ? 'warn' : 'good', 'Soldados')}
      </div>` : ''}
    <details class="map-extra"><summary>Terreno y contingentes</summary><div class="map-chips">
      ${chipOf(`${terrainIcon[r.terrain] ?? ''}<span>${wt.terrain[r.terrain]}</span>`, '', wt.map.terrain)}
      ${chipOf(`${goodIcon[r.good] ?? ''}<span>${wt.good[r.good]}</span>`, '', wt.map.good)}
      ${r.yield ? chipOf(`${icon(r.resource)}<b>${r.yield}</b>`, '', wt.map.resource) : ''}
    </div>
    ${here.length || mine.length ? `<div class="map-chips">${here.map(a => armyChip(a, data.scouting)).join('')}${mine.map(a => chipOf(`${icon('soldiers')}<b>${a.strength === undefined ? '' : num(a.strength)}</b><span>${a.label ?? wt.map.garrison}</span>`, 'good', wt.map.garrison)).join('')}</div>` : ''}</details>
    ${sendRow(data, id, moving)}
    <div class="map-actions" data-empty-hide>
      ${siege ? btn(`Asedio · ${siege.supplies} % de víveres`, 'siege-open', id, 'primary', 'wall') : ''}
      ${attack ? btn(wt.map.attack, 'map-attack', id, moving ? 'quiet' : 'primary', 'sword') : ''}
      ${faction && data.layer === 'diplomacy' ? btn('Negociar', 'map-diplomacy', faction.id, 'quiet', 'diplomacy') : ''}
      ${id !== 'roma' && !moving ? btn('Ver rutas', 'map-trade', id, 'quiet', 'trade') : ''}
    </div></div>`
}

// ── Montaje ─────────────────────────────────────────────────────────────────
type View = { s: number; x: number; y: number }
const tower = '<path class="map-glyph" d="M-3.4 3.2V-1.6l1.7-1.7L0-1.6l1.7-1.7 1.7 1.7v4.8Z"/>'
const pediment = '<path class="map-glyph" d="M-6.5-1.5 0-6.2l6.5 4.7ZM-5 0v5m3.3-5v5m3.4-5v5M5 0v5M-6.5 6.2h13"/>'

const legendText: Record<MapLayer, string> = {
  politics: 'Rojo: Roma. Doble anillo: sede de una facción. Línea discontinua: región en disputa.',
  diplomacy: 'Verde: aliado. Morado: cliente. Ocre: neutral. Naranja: hostil. Rojo: en guerra. El signo de aviso señala rumores.',
  romanization: 'El tono ocre intenso señala las provincias más romanizadas.',
  unrest: 'Verde: riesgo bajo. Rojo: riesgo alto de revuelta provincial.',
  trade: 'Azul: rutas marítimas. Marrón: rutas terrestres.',
  military: 'Magenta: regiones con ejércitos enemigos. Los trazos discontinuos son marchas.',
}

const diplomaticColor: Record<Attitude, string> = { ally: '#35744b', client: '#66559a', neutral: '#987b52', hostile: '#b57230', war: '#9e272c' }
/** Capa militar: magenta, para que no se confunda con el rojo de Roma (Política) ni con el de guerra (Diplomacia). */
export const militaryColor = '#b3306f'
export function regionShade(data: MapData, id: RegionId): string | undefined {
  if (data.sieges?.some(s => s.target === id)) return '#794023'
  const owner = data.world.regions[id].owner
  if (data.layer === 'diplomacy' && owner !== 'free' && owner !== 'rome') return diplomaticColor[data.relations?.[owner] ?? 'neutral']
  if (data.layer === 'romanization' && data.romanization?.[id] !== undefined) return `hsl(35 70% ${80 - data.romanization[id] * 0.5}%)`
  if (data.layer === 'unrest' && data.unrest?.[id] !== undefined) return `hsl(${120 - Math.min(1, data.unrest[id] * 2) * 120} 64% 38%)`
  if (data.layer === 'military' && data.world.armies.some(a => a.at === id)) return militaryColor
  if (data.layer === 'trade' && data.trade?.some(r => r.to === id)) return '#387f86'
  return undefined
}

/** Territorios: relleno del color del dueño, banda interior de frontera (recortada a la propia región, así cada lado pinta la suya) y límite abierto. */
function territories(data: MapData, visible: readonly RegionId[]) {
  const rank = (id: RegionId) => { const o = data.world.regions[id].owner; return o === 'free' ? 0 : o === 'rome' ? 2 : 1 }
  const ordered = [...visible].filter(id => territory(id)).sort((a, b) => rank(a) - rank(b))
  const fill = (o: Owner) => (o === 'rome' ? 0.4 : o === 'free' ? 0.12 : 0.3)
  let defs = '', wash = '', band = '', edge = '', gold = ''
  for (const id of ordered) {
    const hidden = data.known && !data.known.has(id)
    const o = hidden ? 'free' : data.world.regions[id].owner
    const t = territory(id)
    defs += `<clipPath id="map-c-${id}"><path d="${t.d}"/></clipPath>`
    const shade = hidden ? '#bcb29e' : regionShade(data, id)
    wash += `<path class="map-cell map-t" data-region="${id}" d="${t.d}" style="fill:${shade ?? ownerColor(o)};fill-opacity:${hidden ? 0.78 : shade ? 0.58 : fill(o)}"/>`
    if (t.b) band += `<path class="map-bd ${o === 'rome' ? 'rome' : o === 'free' ? 'free' : 'foe'}" d="${t.b}" clip-path="url(#map-c-${id})" style="stroke:${ownerInk(o)}"/>`
    if (t.f) edge += `<path class="map-fr" d="${t.f}" style="stroke:${ownerInk(o)}"/>`
    if (o === 'rome' && t.b) gold += `<path class="map-gold" d="${t.b}"/>`
  }
  return `<defs>${defs}</defs>${wash}${band}${gold}${edge}`
}

function markup(data: MapData, moving?: Unit) {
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
  const paths = [
    ...data.world.armies.filter(army => !data.known || data.known.has(army.at)).map(a => ({ at: a.at, path: a.path, own: false })),
    ...[...(data.armies ?? []), ...(data.fleetForces ?? [])].map(a => ({ at: a.at, path: a.path ?? [], own: true })),
  ]
  const armyLines = paths.filter(a => a.path.length).map(a => {
    const pts = [a.at, ...a.path].map(spot).map(p => `${f1(p.x)},${f1(p.y)}`).join(' ')
    return `<polyline class="map-route${a.own ? ' map-route-rome' : ''}" points="${pts}" marker-end="url(#map-arrow)"/>`
  }).join('')
  const preview = sel && moving && data.march?.(moving.id, sel)?.path
  const lines = (points: readonly RegionId[], style: string) => `<polyline class="map-route ${style}" points="${points.map(spot).map(p => `${f1(p.x)},${f1(p.y)}`).join(' ')}"/>`
  const moveCargo = typeof matchMedia === 'function' && !matchMedia('(prefers-reduced-motion: reduce)').matches && !powerSaver.get()
  const tradeLines = (data.trade ?? []).map((r, i) => {
    const path = ['roma' as const, ...(route('roma', r.to, r.kind === 'sea') ?? [r.to])]
    const marker = r.kind === 'sea' ? 'M-3.5 0h7l-1.6 2h-4zM0-4v4l2-1.2z' : 'M-3 0h6v2h-6zM-2 2v1m4-1v1M-1 0v-2h3v2'
    const track = path.map((id, index) => { const { x, y } = spot(id); return `${index ? 'L' : 'M'}${f1(x)},${f1(y)}` }).join(' ')
    const cargo = moveCargo ? `<path class="map-cargo ${r.kind}" d="${marker}"><animateMotion path="${track}" begin="-${i * 2}s" dur="${6 + path.length}s" repeatCount="indefinite"/></path>` : ''
    return lines(path, `map-route-trade ${r.kind}`) + cargo
  }).join('')
  const pactLines = (data.pacts ?? []).map(([a, b]) => {
    const homes = [a, b].map(f => factions[f].home.find(id => show.has(id) && (!data.known || data.known.has(id)) && data.world.regions[id].owner === f))
    return homes[0] && homes[1] && homes[0] !== homes[1] ? lines([homes[0], homes[1]], 'map-route-pact') : ''
  }).join('')
  const routes = (data.layer === 'trade' ? tradeLines : data.layer === 'diplomacy' ? pactLines : armyLines) +
    (preview?.length && moving ? lines([moving.at, ...preview], 'map-route-preview') : '')
  const outline = sel && show.has(sel) && territory(sel) ? `<path class="map-outline-glow" d="${territory(sel).d}"/><path class="map-outline" d="${territory(sel).d}"/>` : ''
  const { placed, deco } = arrange(unitsOf(data))
  const sieged = new Set(placed.filter(u => u.siege && u.kind === 'foe').map(u => u.at))
  const markers = visible.map(id => {
    const known = !data.known || data.known.has(id)
    const st = data.world.regions[id]
    const p = spot(id)
    if (!known) return `<g class="map-region map-unexplored" data-region="${id}" tabindex="0" role="button"
      aria-label="${regions[id].name}. Territorio por explorar" style="transform:translate(${f1(p.x)}px,${f1(p.y)}px) scale(var(--inv,1))">
      <circle class="map-hit" r="24"/><circle class="map-dot" r="5"/><text class="map-label" y="21">${regions[id].name}</text></g>`
    const own = st.owner === 'rome'
    const rome = id === 'roma'
    const cls = `${own ? 'own' : st.owner === 'free' ? 'free' : 'foreign'}${rome ? ' rome' : ''}${sel === id ? ' sel' : ''}${sieged.has(id) ? ' besieged' : ''}${moving?.at === id ? ' cur' : ''}`
    const people = st.owner === 'free' ? data.peopleOf?.(id) : undefined
    const owner = people ? factions[people].name : ownerName(st.owner)
    const rumor = data.layer === 'diplomacy' && st.owner !== 'rome' && st.owner !== 'free' && data.rumors?.includes(st.owner)
    const warning = rumor ? '<circle class="map-rumor" cx="11" cy="-12" r="6"/><text class="map-rumor-mark" x="11" y="-8.5">!</text>' : ''
    const ring = data.contested?.includes(id) ? '<circle r="14" fill="none" stroke="#a3262a" stroke-dasharray="4 2" stroke-width="2"/>'
      : data.seats?.includes(id) ? '<circle r="12" fill="none" stroke="#735020" stroke-width="2"/>' : ''
    const siege = sieged.has(id) ? `<circle class="map-siege-ring" r="${rome ? 22 : 18}"/><g class="map-siege-ico" transform="translate(0 ${rome ? -24 : -20})"><circle r="6.5"/><path d="M-3 3 3-3M3 3-3-3"/></g>` : ''
    return `<g class="map-region ${cls}" data-region="${id}" tabindex="0" role="button" aria-label="${regions[id].name}. ${owner}${sieged.has(id) ? `. ${mapUi.unit.besieged(regions[id].name)}` : ''}${rumor ? '. Rumores de traición' : ''}"
      style="transform:translate(${f1(p.x)}px,${f1(p.y)}px) scale(var(--inv,1))">
      <circle class="map-hit" r="24"/>${ring}${siege}${rome ? '<circle class="map-halo" r="17"/>' : ''}<circle class="map-dot" r="${rome ? 12 : 8}" style="fill:${ownerColor(st.owner)}"/>${rome ? pediment : tower}${warning}
      <text class="map-label" y="${rome ? 27 : 22}">${regions[id].name}</text></g>`
  }).join('')
  const settlements = mapSites.filter(site => show.has(site.region) && (!data.known || data.known.has(site.region)) && (!site.from || data.year >= site.from)).map(site => {
    const [x, y] = at(site.lon, site.lat)
    const shape = site.rank === 'capital' ? '<path d="M0-4 4 0 0 4-4 0Z"/>' : site.rank === 'city' ? '<rect x="-2.7" y="-2.7" width="5.4" height="5.4"/>'
      : site.rank === 'town' ? '<circle r="2.4"/>' : '<circle r="1.5"/>'
    return `<g class="map-site ${site.rank}" data-sx="${x}" data-sy="${y}" style="transform:translate(${x}px,${y}px) scale(var(--inv,1))">${shape}<text x="5" y="-4">${site.name}</text></g>`
  }).join('')
  const passes = mapPasses.map(pass => {
    const [x, y] = at(pass.lon, pass.lat)
    return `<g class="map-site pass" data-sx="${x}" data-sy="${y}" style="transform:translate(${x}px,${y}px) scale(var(--inv,1))"><path d="M-5 3l3-6 2 4 2-4 3 6"/><text x="6" y="-3">${pass.name}</text></g>`
  }).join('')
  const road = data.appianRoad ? `<polyline class="map-road" points="${viaAppia.places.map(([lon, lat]) => at(lon, lat).join(',')).join(' ')}"><title>Vía Apia</title></polyline>` : ''
  return { links: sea + landLines + road + settlements + passes, routes, outline, markers, placed, deco }
}

/** Pintura base del mapa (misma caja y proyección que el lienzo: 1000×H unidades, ver geo-proj.ts). Si no existe, se dibuja el vector. */
/** Anchura en píxeles de la pintura base (public/art/map/world.webp). */
const artPx = 2048
const artBase = `${import.meta.env?.BASE_URL ?? '/'}art/map/`
const artUrl = `${artBase}world.webp`
/** Teselas de alta resolución (scripts/map-tiles.mjs, lógica en map-tiles.ts): `world-hi/manifest.json` + `t<col>-<fila>.<ext>`; si no existen se sigue con world.webp. */
let tilesProbe: Promise<Tiles | null> | undefined
const loadTiles = () => (tilesProbe ??= typeof fetch !== 'function' ? Promise.resolve(null) : fetch(`${artBase}world-hi/manifest.json`)
  .then(r => (r.ok && /json/.test(r.headers.get('content-type') ?? '') ? r.json() as Promise<unknown> : null))
  .then(parseTiles)
  .catch(() => null))
const chrome = `
  <svg class="map-svg" role="img" aria-label="${wt.map.ariaMap}" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <path id="map-land" fill-rule="evenodd" d="${geo.land}"/>
      <clipPath id="map-clip"><use href="#map-land" clip-rule="evenodd"/></clipPath>
      <linearGradient id="map-sea-grad" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--map-sea-a)"/><stop offset="1" stop-color="var(--map-sea-b)"/></linearGradient>
      <linearGradient id="atlas-land" x1="0" x2="0.35" y1="0" y2="1"><stop stop-color="var(--atlas-north)"/><stop offset=".48" stop-color="var(--map-land)"/><stop offset="1" stop-color="var(--atlas-south)"/></linearGradient>
      <pattern id="atlas-lines" width="13" height="9" patternUnits="userSpaceOnUse"><path d="M1 1l2 -.35m5 5l4 -.8M1 7h1" fill="none" stroke="var(--map-coast)" stroke-opacity=".16" stroke-width=".27"/></pattern>
      <marker id="map-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0L10 5 0 10Z" class="map-arrowhead"/></marker>
    </defs>
    <g class="map-view">
      <rect class="map-sea" x="-600" y="-600" width="${mapSize.w + 1200}" height="${mapSize.h + 1200}" fill="url(#map-sea-grad)"/>
      <image class="map-art" width="${mapSize.w}" height="${mapSize.h}" preserveAspectRatio="none"/>
      <g class="map-hi"></g>
      <g class="map-shallow"><use href="#map-land" class="s3"/><use href="#map-land" class="s2"/><use href="#map-land" class="s1"/></g>
      <path class="map-waves" d="${geo.waves}"/>
      <use href="#map-land" class="map-ground"/>
      <g clip-path="url(#map-clip)">
        <use href="#map-land" class="map-inner"/><use href="#map-land" class="atlas-lines" fill="url(#atlas-lines)"/>
        <path class="map-deserts" fill-rule="evenodd" d="${geo.deserts}"/><path class="map-deltas" d="${geo.deltas}"/>
        <path class="map-fertile" d="${geo.fertile}"/>
        <path class="map-ranges" d="${geo.ranges}"/>
      </g>
      <g class="map-cells"></g>
      <g class="map-outlines"></g>
      <path class="map-desertdots" d="${geo.desertDots}"/>
      <g class="map-hydro"><path class="map-lakes" fill-rule="evenodd" d="${geo.lakes}"/>
      <path class="map-river r0" d="${geo.rivers[0]}"/><path class="map-river r1" d="${geo.rivers[1]}"/><path class="map-river r2" d="${geo.rivers[2]}"/>
      <use href="#map-land" class="map-coast"/></g>
      <path class="map-trees d" d="${geo.treesD}"/><path class="map-trees c" d="${geo.treesC}"/>
      <path class="map-peaks p2" d="${geo.peaks2}"/><path class="map-peaks p1" d="${geo.peaks1}"/>
      <g class="map-seanames">${names(seaLabels)}</g>
      <g class="map-rangenames">${rangeLabels.map(([lon, lat, label, rot]) => { const [x, y] = at(lon, lat); return text(x, y, label, rot, 11) }).join('')}</g>
      <g class="map-rivernames">${riverLabels.map(([lon, lat, label, rot]) => { const [x, y] = at(lon, lat); return text(x, y, label, rot, 7.5) }).join('')}</g>
      <g class="map-links"></g><g class="map-routes"></g><g class="map-markers"></g><g class="map-units"></g>
    </g>
  </svg>
  <details class="map-layer-picker"><summary aria-label="Capas del mapa">${icon('layers')}<span>Capas</span></summary>
    <div role="group" aria-label="Capas del mapa">${Object.entries(layers).map(([id, layer]) =>
      `<button type="button" class="quiet" data-action="map-layer" data-value="${id}" aria-pressed="${id === 'politics'}">${icon(layer.icon)}${layer.label}</button>`).join('')}
      <button type="button" class="quiet map-atlas" data-action="map-atlas" aria-pressed="false">${icon('atlas')}Relieve vectorial</button><button type="button" class="quiet" data-action="imp-open">Gobierno</button><button type="button" class="quiet" data-action="imp-history">Evolución territorial</button></div>
  </details>
  <details class="map-legend"><summary aria-label="Leyenda del mapa">${icon('legend')}<span>Leyenda</span></summary><p>${legendText.politics}</p></details>
  <div class="map-hud">
    <button type="button" class="map-find" data-action="map-find" aria-label="Localizar mi ejército" title="Localizar mi ejército">${icon('target')}</button>
    <button type="button" data-action="map-zoom-in" aria-label="${wt.map.zoomIn}"><span aria-hidden="true">+</span></button>
    <button type="button" data-action="map-zoom-out" aria-label="${wt.map.zoomOut}"><span aria-hidden="true">−</span></button>
    <button type="button" data-action="map-center" aria-label="${wt.map.center}"><span aria-hidden="true">◎</span></button>
  </div>
  <button type="button" hidden class="quick-order quiet" data-action="map-pick">Mover ejército</button>
  <button type="button" class="campaign-compass" data-action="map-north" aria-label="Orientar al norte"><span class="campaign-needle">▲</span>N</button>
  <div class="campaign-stack" hidden></div>
  <div class="map-sheet" hidden></div>`

/**
 * Monta el mapa en `container`. `onAction` recibe 'map-attack' | 'map-move' | 'map-info' y el id de la región;
 * los clics de las fichas y los botones del mapa no se propagan al resto de la página.
 */
export function mountMap(container: HTMLElement, initial: MapData, onAction: (action: MapAction, value: string, extra?: string) => void, saved?: MapViewport): MapController {
  let data = initial
  let campaign:Campaign|undefined,disposed=false,requested:RegionId|undefined
  const can3d=useCampaign(powerSaver.get())
  container.classList.add('map')
  container.innerHTML = chrome
  const svg = container.querySelector<SVGSVGElement>('.map-svg')!
  const atlasButton = container.querySelector<HTMLButtonElement>('.map-atlas')!
  let preferAtlas = false, artReady = false
  try { preferAtlas = localStorage.getItem('roma-aeterna:atlas') === '1' } catch { /* preferencia opcional */ }
  const syncAtlas = () => {
    const vector = preferAtlas || !artReady
    container.classList.toggle('map-painted', !vector)
    atlasButton.setAttribute('aria-pressed',String(vector))
    atlasButton.disabled = !artReady && !campaign
  }
  syncAtlas()
  const view = svg.querySelector<SVGGElement>('.map-view')!
  const links = svg.querySelector<SVGGElement>('.map-links')!
  const routes = svg.querySelector<SVGGElement>('.map-routes')!
  const markers = svg.querySelector<SVGGElement>('.map-markers')!
  const cellLayer = svg.querySelector<SVGGElement>('.map-cells')!
  const unitLayer = svg.querySelector<SVGGElement>('.map-units')!
  const hiLayer = svg.querySelector<SVGGElement>('.map-hi')!
  const outlineLayer = svg.querySelector<SVGGElement>('.map-outlines')!
  const sheet = container.querySelector<HTMLElement>('.map-sheet')!
  let v: View = { s: 1, x: 0, y: 0 }
  let size = { w: 0, h: 0 }
  let fitted = false
  const raf: (cb: () => void) => number = typeof requestAnimationFrame === 'function' ? cb => requestAnimationFrame(cb) : cb => setTimeout(cb, 16) as unknown as number
  /** El mapa siempre cubre el visor (sin bordes de agua vacía); se puede alejar hasta ver casi todo el Mediterráneo. */
  const minS = () => Math.max(size.w / mapSize.w, size.h / mapSize.h)
  /** Tope de zoom: la pintura (2048 px para 1000 unidades) se ve a lo sumo al doble de su resolución. */
  let baseWidth = artPx
  const dpr = () => (typeof devicePixelRatio === 'number' ? devicePixelRatio : 1)
  const tileEls: (TileRect & { el: SVGImageElement; file:string; minScale:number; resolution:number; ready:boolean })[] = []
  const pixels = (view:View) => {
    const x = (size.w/2-view.x)/view.s, y = (size.h/2-view.y)/view.s
    return tileEls.reduce((w,t)=>t.ready && view.s>=t.minScale && tileVisible(t,x,y,x,y) ? Math.max(w,t.resolution) : w,baseWidth)
  }
  const maxS = (view=v) => preferAtlas || !artReady ? Math.max(6, minS()*2) : maxZoom(pixels(view), mapSize.w, minS(), dpr())

  const clamp = (n: View): View => {
    const s = Math.max(minS(), Math.min(maxS(n), n.s))
    const sw = mapSize.w * s
    const sh = mapSize.h * s
    // Si la base disponible impone otra escala, conservar el punto que miraba el jugador.
    const x = size.w / 2 + (n.x - size.w / 2) * s / n.s
    const y = size.h / 2 + (n.y - size.h / 2) * s / n.s
    return { s, x: sw <= size.w ? (size.w - sw) / 2 : Math.max(size.w - sw, Math.min(0, x)), y: sh <= size.h ? (size.h - sh) / 2 : Math.max(size.h - sh, Math.min(0, y)) }
  }
  let pending = 0
  const paint = () => {
    pending = 0
    if(campaign||disposed)return
    view.setAttribute('transform', `translate(${f1(v.x)} ${f1(v.y)}) scale(${+v.s.toFixed(4)})`)
    svg.style.setProperty('--inv', String(1 / v.s))
    container.classList.toggle('map-far', v.s < 1.15)
    // Al cruzar el umbral de «cerca» aparecen (o desaparecen) los nombres de poblaciones: hay que recolocar los rótulos.
    if (container.classList.contains('map-near') !== (v.s >= 2.4)) labelScale = 0
    container.classList.toggle('map-near', v.s >= 2.4)
    if (v.s !== labelScale) layoutLabels()
    else hideCutLabels()
    container.dataset.artRatio = detailRatio(pixels(v), mapSize.w, v.s, dpr()).toFixed(2)
    loadVisibleTiles()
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
  const focus = (id: RegionId, zoom = 4) => {
    requested=id
    if(campaign){campaign.focus(id,Math.max(6,zoom*1.6),find(selUnit));return}
    stop(); v = clamp(viewOn(spot(id), Math.max(minS(), Math.min(maxS(), minS() * zoom)))); apply() }

  // Rótulos: se colocan alrededor de la ficha (debajo, derecha, izquierda, encima y diagonales) en el primer hueco libre;
  // si no cabe ninguno al zoom actual, se ocultan. Roma y la región elegida se muestran siempre. Se recalcula al cambiar el zoom.
  type LabelPosition = readonly [anchor: string, dx: number, dy: number]
  const setLabelPosition = (el: SVGTextElement, [anchor, dx, dy]: LabelPosition) => {
    const x = String(dx), y = String(dy)
    if (el.getAttribute('x') !== x) el.setAttribute('x', x)
    if (el.getAttribute('y') !== y) el.setAttribute('y', y)
    if (el.style.textAnchor !== anchor) el.style.textAnchor = anchor
  }
  type Slot = { el: SVGTextElement; id: RegionId; x: number; y: number; rt: number; w: number; prio: number; always: boolean; deco: readonly [number, number, number, number]; box?: Box }
  let slots: Slot[] = []
  let labelScale = 0
  type Box = { l: number; t: number; r: number; b: number }
  const overlap = (a: Box, b: Box) => a.l < b.r && a.r > b.l && a.t < b.b && a.b > b.t
  let decoOf = new Map<RegionId, readonly [number, number, number, number]>()
  const buildLabels = () => {
    const sel = data.selected
    slots = [...markers.querySelectorAll<SVGGElement>('.map-region')].map(g => {
      const id = g.dataset.region as RegionId
      const p = spot(id)
      const owner = data.world.regions[id].owner
      const rt = id === 'roma' ? 12 : 8
      const deco = decoOf.get(id) ?? [rt + 2, rt + 2, rt + 2, rt + 2] as const
      const prio = id === sel ? 0 : id === 'roma' ? 1 : (owner === 'rome' ? 100 : 0) + regions[id].yield
      return { el: g.querySelector<SVGTextElement>('.map-label')!, id, x: p.x, y: p.y, rt, w: 0, prio: id === sel ? 1e9 : id === 'roma' ? 1e8 : prio, always: id === sel || id === 'roma', deco }
    }).filter(sl => sl.el).sort((a, b) => b.prio - a.prio)
    labelScale = 0
  }
  const layoutLabels = () => {
    labelScale = v.s
    // Agrupar las lecturas SVG antes de modificar posiciones evita relayout por rótulo.
    const fresh = slots.filter(sl=>!sl.w)
    for (const {el} of fresh) el.classList.remove('off','edge')
    for (const sl of fresh) sl.w = (sl.el.getComputedTextLength?.() || sl.el.textContent!.length * 7.4) + 4
    const placed: Box[] = slots.map(sl => ({ l: sl.x * v.s - sl.deco[0], t: sl.y * v.s - sl.deco[1], r: sl.x * v.s + sl.deco[2], b: sl.y * v.s + sl.deco[3] }))
    const taken: Box[] = []
    for (const sl of slots) {
      const cx = sl.x * v.s, cy = sl.y * v.s, r = sl.rt
      const w = sl.w
      const opts: readonly LabelPosition[] = [
        ['middle', 0, r + 17], ['start', r + 7, 4], ['end', -(r + 7), 4], ['middle', 0, -(r + 9)],
        ['start', r - 1, r + 15], ['end', 1 - r, r + 15], ['start', r - 1, -(r + 8)], ['end', 1 - r, -(r + 8)],
      ]
      const boxOf = ([anchor, dx, dy]: (typeof opts)[number]): Box => {
        const x0 = cx + dx - (anchor === 'middle' ? w / 2 : anchor === 'end' ? w : 0)
        return { l: x0 - 3, t: cy + dy - 14, r: x0 + w + 3, b: cy + dy + 6 }
      }
      // Fichas (con sus banderas) y rótulos ya colocados ocupan sitio.
      const free = (box: Box) => !placed.some(o => overlap(box, o)) && !taken.some(o => overlap(box, o))
      let pick = opts.find(o => free(boxOf(o)))
      if (!pick && sl.always) pick = opts.find(o => !taken.some(box => overlap(boxOf(o), box)))
      sl.el.classList.toggle('off', !pick)
      sl.box = pick ? boxOf(pick) : undefined
      if (pick) {
        setLabelPosition(sl.el, pick)
        taken.push(sl.box!)
      }
    }
    // Las poblaciones solo esquivan la ficha de cada región y los rótulos ya puestos (no la zona reservada a las fichas de ejército).
    layoutSites(slots.map(sl => ({ l: sl.x * v.s - 15, t: sl.y * v.s - 15, r: sl.x * v.s + 15, b: sl.y * v.s + 15 })), taken)
    hideCutLabels()
  }
  // Poblaciones y pasos (solo de cerca): su rótulo ocupa el primer hueco libre junto al punto (derecha, izquierda, encima, debajo) sin pisar fichas
  // ni rótulos de región ni otros nombres; si no cabe, se oculta el rótulo y queda el punto. Prioridad: capital > ciudad > pueblo > aldea > paso.
  type SiteSlot = { text: SVGTextElement; x: number; y: number; w: number; box?: Box }
  let siteSlots: SiteSlot[] = []
  const siteRank = ['capital', 'city', 'town', 'village', 'pass']
  const buildSites = () => {
    const groups = [...links.querySelectorAll<SVGGElement>('.map-site')]
    const rank = (g: SVGGElement) => siteRank.findIndex(r => g.classList.contains(r))
    siteSlots = groups.sort((a, b) => rank(a) - rank(b)).flatMap(g => {
      const text = g.querySelector<SVGTextElement>('text')
      return text ? [{ text, x: Number(g.dataset.sx), y: Number(g.dataset.sy), w: 0 }] : []
    })
  }
  const layoutSites = (placed: Box[], taken: Box[]) => {
    if (!container.classList.contains('map-near')) return
    const fresh = siteSlots.filter(sl=>!sl.w)
    for (const {text} of fresh) text.classList.remove('off','edge')
    for (const sl of fresh) sl.w = (sl.text.getComputedTextLength?.() || sl.text.textContent!.length * 5.6) + 4
    for (const slot of siteSlots) {
      const { text } = slot
      const cx = slot.x * v.s, cy = slot.y * v.s, w = slot.w
      const opts: readonly LabelPosition[] = [
        ['start', 6, -4], ['start', 6, 10], ['end', -6, -4], ['end', -6, 10], ['middle', 0, -9], ['middle', 0, 16],
      ]
      const boxOf = ([anchor, dx, dy]: (typeof opts)[number]): Box => {
        const x0 = cx + dx - (anchor === 'middle' ? w / 2 : anchor === 'end' ? w : 0)
        return { l: x0 - 2, t: cy + dy - 11, r: x0 + w + 2, b: cy + dy + 4 }
      }
      const dot: Box = { l: cx - 3, t: cy - 3, r: cx + 3, b: cy + 3 }
      const free = (box: Box) => !placed.some(o => overlap(box, o)) && !taken.some(o => overlap(box, o))
      const pick = opts.find(o => free(boxOf(o)) && !overlap(boxOf(o), dot))
      text.classList.toggle('off', !pick)
      slot.box = pick ? boxOf(pick) : undefined
      if (pick) {
        setLabelPosition(text, pick)
        taken.push(slot.box!)
      }
    }
  }
  /** Un rótulo que se asoma por el borde del visor se oculta entero (no se ven letras sueltas cortadas). Se repasa al mover el mapa. */
  const hideCutLabels = () => {
    const cut = (box?: Box) => !!box && (box.l + v.x < 2 || box.r + v.x > size.w - 2 || box.t + v.y < 2 || box.b + v.y > size.h - 2)
    for (const sl of slots) sl.el.classList.toggle('edge', cut(sl.box))
    if (v.s >= 2.4) for (const sl of siteSlots) sl.text.classList.toggle('edge', cut(sl.box))
  }
  document.fonts?.ready.then(() => {
    for (const slot of [...slots, ...siteSlots]) slot.w = 0
    if (slots.length) layoutLabels()
  }).catch(() => {})

  // ── Unidades: fichas junto a las regiones, animadas por la ruta cuando cambian de sitio ─────────────────────────────
  let selUnit: string | null = null
  let folded = false
  let movingKey: string | null = null
  let terrKey = ''
  type Move = { pts: Pt[]; cum: number[]; total: number; t0: number; dur: number }
  const moves = new Map<string, Move>()
  let unitEls = new Map<string, { outer: SVGGElement; slot: SVGGElement; p: Placed }>()
  let spin = 0
  const reduced = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
  const find = (key: string | null) => (key ? unitsOf(data).find(u => u.key === key) : undefined)
  const placeUnit = (key: string, now: number) => {
    const e = unitEls.get(key)
    if (!e) return
    const home = spot(e.p.at)
    let x = home.x, y = home.y, bob = 0
    const mv = moves.get(key)
    if (mv) {
      const t = Math.max(0, Math.min(1, (now - mv.t0) / mv.dur))
      const k = t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2
      const d = k * mv.total
      let i = 1
      while (i < mv.cum.length - 1 && mv.cum[i] < d) i++
      const seg = mv.cum[i] - mv.cum[i - 1] || 1
      const f = Math.max(0, Math.min(1, (d - mv.cum[i - 1]) / seg))
      x = mv.pts[i - 1][0] + (mv.pts[i][0] - mv.pts[i - 1][0]) * f
      y = mv.pts[i - 1][1] + (mv.pts[i][1] - mv.pts[i - 1][1]) * f
      if (t > 0 && t < 1) bob = -Math.abs(Math.sin((now - mv.t0) / 95)) * 2.5
    }
    e.outer.style.transform = `translate(${f1(x)}px,${f1(y)}px) scale(calc(var(--inv,1) * var(--us,1)))`
    e.slot.setAttribute('transform', `translate(${e.p.dx} ${f1(e.p.dy + bob)})`)
  }
  const tickMoves = () => {
    spin = 0
    const now = performance.now()
    for (const [key, mv] of moves) {
      if (now - mv.t0 >= mv.dur) moves.delete(key)
      placeUnit(key, now)
    }
    if (moves.size) spin = raf(tickMoves)
  }
  /** Anima desde su sitio anterior (`from`) las fichas que han cambiado de región, siguiendo la ruta de regiones. */
  const startMoves = (from: MapData['from']) => {
    if (!from || reduced()) return
    const now = performance.now()
    let n = 0
    for (const u of current) {
      const before = from[u.key]
      if (!before || before === u.at || !unitEls.has(u.key)) continue
      const steps = route(before, u.at, true) ?? [u.at]
      const pts = [before, ...steps].map(id => { const p = spot(id); return [p.x, p.y] as Pt })
      const cum = [0]
      for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]))
      moves.set(u.key, { pts, cum, total: cum.at(-1) || 1, t0: now + 250 + n++ * 90, dur: Math.max(800, Math.min(3000, 500 + (pts.length - 1) * 560)) })
      placeUnit(u.key, now)
    }
    if (moves.size && !spin) spin = raf(tickMoves)
  }
  let current: Placed[] = []
  const drawUnits = (placed: Placed[]) => {
    current = placed
    unitLayer.innerHTML = placed.map(u => {
      const kind = u.kind === 'foe' ? mapUi.unit.foe : u.kind === 'fleet' ? mapUi.unit.fleet : mapUi.unit.army
      return `<g class="map-unit ${u.kind}${selUnit === u.key ? ' sel' : ''}${movingKey === u.key ? ' moving' : ''}" data-unit="${u.key}" tabindex="0" role="button"
        aria-label="${mapUi.aria.unit(`${kind} ${u.name}`, regions[u.at].name)}" style="--c:${unitColor(u)};--ink:${unitInk(u)}">
        <g class="u-slot"><circle class="u-hit" r="13.5" cy="-8"/><circle class="u-ring" r="16" cy="-9"/>${tokenSvg(u)}</g></g>`
    }).join('')
    unitEls = new Map()
    const now = performance.now()
    for (const el of unitLayer.querySelectorAll<SVGGElement>('.map-unit')) {
      const key = el.dataset.unit!
      const p = placed.find(x => x.key === key)
      const slot = el.querySelector<SVGGElement>('.u-slot')
      if (p && slot) { unitEls.set(key, { outer: el, slot, p }); placeUnit(key, now) }
    }
  }

  // ── Pintura de alta resolución por teselas (solo las visibles y solo cuando la base se quedaría corta) ──────────────
  let tiles: Tiles | null = null

  const loadVisibleTiles = () => {
    if (campaign || !tiles || !tileEls.length || preferAtlas || !artReady) return
    const zoomed = wantsTiles(baseWidth, mapSize.w, v.s, dpr())
    const x0 = -v.x / v.s - 30, y0 = -v.y / v.s - 30, x1 = x0 + size.w / v.s + 60, y1 = y0 + size.h / v.s + 60
    for (const t of tileEls) {
      const active = zoomed && v.s >= t.minScale
      t.el.style.visibility = active ? 'visible' : 'hidden'
      if (!active || t.el.getAttribute('href') || !tileVisible(t, x0, y0, x1, y1)) continue
      t.el.addEventListener('load', () => { t.ready=true; t.el.classList.add('on'); apply() }, { once: true })
      t.el.addEventListener('error', () => t.el.remove(), { once: true })
      t.el.setAttribute('href', `${artBase}world-hi/${t.file}`)
    }
  }
  void loadTiles().then(m => {
    if (!m || !container.contains(svg)) return
    tiles = m
    const base = tileRects(m,mapSize.w,mapSize.h).map(t=>({...t,file:'t'+t.c+'-'+t.r+'.'+m.ext,minScale:0,resolution:m.w}))
    for (const t of [...base,...insetRects(m,mapSize.w,mapSize.h)]) {
      const {x0,y0,x1,y1} = t
      const gap = t.r<0 ? 0 : .25
      // Un poco más grandes que su hueco (0,25 u) para que no asome una rendija entre teselas.
      const el = document.createElementNS('http://www.w3.org/2000/svg', 'image')
      for (const [k, val] of Object.entries({ x: x0-gap, y:y0-gap, width:x1-x0+2*gap, height:y1-y0+2*gap, preserveAspectRatio: 'none', class: 'map-tile' })) el.setAttribute(k, String(val))
      hiLayer.appendChild(el)
      tileEls.push({ el,...t,ready:false })
    }
    apply()
    loadVisibleTiles()
  })

  const draw = () => {
    const moving = find(movingKey)
    if (movingKey && !moving) movingKey = null
    if (selUnit && !find(selUnit)) selUnit = null
    container.classList.toggle('map-moving', !!moving)
    const m = markup(data, moving)
    const visible = regionIds.filter(id => isRelevant(id, data.era))
    const key = visible.map(id => `${id}:${data.world.regions[id].owner}:${regionShade(data, id) ?? ''}`).join('|')
    if (key !== terrKey) { terrKey = key; cellLayer.innerHTML = territories(data, visible) }
    links.innerHTML = m.links
    routes.innerHTML = m.routes
    outlineLayer.innerHTML = m.outline
    markers.innerHTML = m.markers
    decoOf = m.deco
    drawUnits(m.placed)
    buildLabels()
    buildSites()
    layoutLabels()
    const id = data.selected
    const unit = find(selUnit)
    sheet.hidden = !(id || unit || moving)
    sheet.innerHTML = id ? regionSheet(data, id, moving) : moving ? movingBanner(moving) : unit ? unitSheet(data, unit) : ''
    for(const f of current)if(data.undo?.includes(f.id)&&f.kind!=='foe'&&(unit===f||id===f.target||id===f.at)){
      sheet.querySelector('.map-card')?.insertAdjacentHTML('beforeend',btn('Deshacer marcha · '+esc(f.name),'undo-march',f.id,'quiet'))
    }
    const field=current.filter(u=>u.kind==='army'&&!u.siege)
    const quick=container.querySelector<HTMLButtonElement>('.quick-order')!
    quick.hidden=field.length!==1||!!moving||!sheet.hidden
    quick.dataset.value=field[0]?.key
    applyFold()
    campaign?.update(data,moving,unit,preferAtlas)
    sheet.scrollTop = 0
    // Con la ficha abierta, los selectores flotantes se pliegan para no tapar el mapa.
    if (!sheet.hidden) for (const d of container.querySelectorAll<HTMLDetailsElement>('.map-layer-picker, .map-legend')) d.open = false
  }
  const applyFold = () => {
    sheet.classList.toggle('folded', folded)
    for (const b of sheet.querySelectorAll('.map-fold')) b.setAttribute('aria-expanded', String(!folded))
  }
  const select = (id: RegionId | null) => {
    selUnit = null
    data = { ...data, selected: id }
    draw()
    if (!id || campaign) return
    const marker = spot(id)
    const py = marker.y * v.s + v.y
    if (py > size.h * 0.5) tween({ ...v, y: v.y + size.h * 0.3 - py }, 180)
  }
  const selectUnit = (key: string | null) => {
    selUnit = key
    data = { ...data, selected: null }
    draw()
    const u = find(key)
    if (!u || campaign) return
    const py = spot(u.at).y * v.s + v.y
    if (py > size.h * 0.5) tween({ ...v, y: v.y + size.h * 0.3 - py }, 180)
  }
  const update = (next: MapData) => {
    data = { ...next, selected: next.selected === undefined ? data.selected : next.selected }
    draw()
    startMoves(next.from)
  }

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
  let tap: { x: number; y: number; id: RegionId | null; unit: string | null; moved: boolean } | null = null
  let pinch = 0
  let vel = { x: 0, y: 0 }
  let lastTap = { t: 0, x: 0, y: 0 }
  const local = (e: PointerEvent | WheelEvent) => { const b = svg.getBoundingClientRect(); return { x: e.clientX - b.left, y: e.clientY - b.top } }
  svg.addEventListener('pointerdown', e => {
    stop()
    const p = local(e)
    pointers.set(e.pointerId, p)
    vel = { x: 0, y: 0 }
    if (pointers.size === 1) {
      const target = e.target as Element
      tap = { ...p, id: target.closest<SVGElement>('[data-region]')?.dataset.region as RegionId | undefined ?? null, unit: target.closest<SVGElement>('[data-unit]')?.dataset.unit ?? null, moved: false }
    }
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
        zoomAround(p.x, p.y, 1.9, 260)
      } else {
        lastTap = { t: now, x: p.x, y: p.y }
        if (tap.unit && !movingKey) selectUnit(tap.unit)
        else select(tap.unit ? current.find(u => u.key === tap!.unit)?.at ?? tap.id : tap.id)
      }
    } else if (e.type === 'pointerup' && tap?.moved && pointers.size === 0 && performance.now() - lastMove < 80 && Math.hypot(vel.x, vel.y) > 0.15) glide(vel.x, vel.y)
    tap = null
    pinch = 0
  }
  svg.addEventListener('pointerup', lift)
  svg.addEventListener('pointercancel', lift)
  svg.addEventListener('wheel', e => { e.preventDefault(); stop(); const p = local(e); zoomAt(p.x, p.y, Math.exp(-e.deltaY * 0.0015)) }, { passive: false })
  svg.addEventListener('keydown', e => {
    if (e.key !== 'Enter' && e.key !== ' ') return
    const target = e.target as Element
    const unit = target.closest<SVGElement>('[data-unit]')?.dataset.unit
    const id = target.closest<SVGElement>('[data-region]')?.dataset.region as RegionId | undefined
    if (unit) { e.preventDefault(); if (movingKey) select(current.find(u => u.key === unit)?.at ?? null); else selectUnit(unit) }
    else if (id) { e.preventDefault(); select(id) }
  })
  /** Acerca/aleja alrededor de un punto del visor; el factor se recorta al zoom permitido para que el punto no se desplace al llegar al tope. */
  const zoomAround = (px: number, py: number, k: number, ms: number) => {
    const s = Math.max(minS(), Math.min(maxS(), v.s * k))
    const kk = s / v.s
    tween({ s, x: px - (px - v.x) * kk, y: py - (py - v.y) * kk }, ms)
  }
  const zoomBy = (k: number) => campaign?campaign.zoom(k):zoomAround(size.w / 2, size.h / 2, k, 260)
  const onClick = (e: MouseEvent) => {
    const el = (e.target as Element).closest<HTMLElement>('[data-action^="map-"]')
    if (!el) return
    e.stopPropagation()
    const action = el.dataset.action!
    const value = el.dataset.value as RegionId
    if(action==='map-north')campaign?.north()
    else if(action==='map-overview'){campaign?.overview();container.querySelector<HTMLDetailsElement>('.map-layer-picker')!.open=false}
    else if(action==='map-here')campaign?.centre()
    else if (action === 'map-fold') { folded = !folded; applyFold() }
    else if (action === 'map-close') { if (data.selected) select(null); else { selUnit = null; draw() } }
    else if (action === 'map-pick') { movingKey = value; selUnit = null; data = { ...data, selected: null }; draw() }
    else if (action === 'map-cancel') { movingKey = null; draw() }
    else if (action === 'map-zoom-in') zoomBy(1.7)
    else if (action === 'map-zoom-out') zoomBy(1 / 1.7)
    else if (action === 'map-atlas') {
      stop()
      preferAtlas = !preferAtlas
      try { localStorage.setItem('roma-aeterna:atlas', preferAtlas ? '1' : '0') } catch { /* memoria de sesión */ }
      syncAtlas()
      campaign?.update(data,find(movingKey),find(selUnit),preferAtlas)
      container.querySelector<HTMLDetailsElement>('.map-layer-picker')!.open = false
      container.querySelector<HTMLElement>('.map-layer-picker summary')!.focus({ preventScroll:true })
      apply()
    }
    else if (action === 'map-center') {
      if(campaign)campaign.focus('roma',7)
      else tween(home(),420)
    }
    else if (action === 'map-find') {
      const first = unitsOf(data).find(unit => unit.kind !== 'foe')
      if (first) { selUnit = first.key; data = { ...data, selected: null }; focus(first.at, 5); draw() }
      else focus('roma', 5)
    }
    else if (action === 'map-layer' && Object.hasOwn(layers, el.dataset.value ?? '')) {
      const layer = el.dataset.value as MapLayer
      data = { ...data, layer }
      for (const button of container.querySelectorAll<HTMLButtonElement>('[data-action="map-layer"]')) button.setAttribute('aria-pressed', String(button.dataset.value === layer))
      container.querySelector<HTMLDetailsElement>('.map-layer-picker')!.open = false
      container.querySelector('.map-legend p')!.textContent = legendText[layer]
      draw()
    }
    else {
      if (action === 'map-send' || action === 'map-rush') movingKey = null
      onAction(action as MapAction, value, el.dataset.force)
    }
  }
  container.addEventListener('click', onClick)

  // Pintura base opcional: si el archivo carga, el CSS oculta el vector (costas, relieve, bosques, nombres) y solo queda la capa interactiva.
  if (typeof Image !== 'undefined') {
    const probe = new Image()
    probe.onload = () => {
      if (!container.contains(svg)) return
      baseWidth = probe.naturalWidth || artPx
      const painting = svg.querySelector('.map-art')!
      painting.addEventListener('error', () => { artReady=false; syncAtlas(); apply() }, { once:true })
      painting.setAttribute('href',artUrl)
      artReady=true
      syncAtlas()
      apply()
    }
    probe.src = artUrl
  }

  draw()
  resize()
  startMoves(data.from)
  const center=container.querySelector<HTMLButtonElement>('[data-action=map-center]')!
  const original=center.getAttribute('aria-label')!
  const fallback=(slow:boolean)=>{
    if(disposed)return
    if(slow)markSlow()
    const pose=campaign?.viewport()
    campaign?.destroy()
    campaign=undefined
    if(pose)v=viewOn(pose,pose.scale)
    center.setAttribute('aria-label',original)
    center.removeAttribute('title')
    container.querySelectorAll('.campaign-here,.campaign-extras,.campaign-help').forEach(e=>e.remove())
    container.classList.remove('campaign-wait')
    syncAtlas();draw();resize()
    const note=document.createElement('span')
    note.className='campaign-notice'
    note.setAttribute('role','status')
    note.textContent=slow?'Mapa 2D por rendimiento':'Mapa 2D activo'
    container.append(note);window.setTimeout(()=>note.remove(),3200)
  }
  if(can3d && typeof WebGL2RenderingContext!=='undefined'){
    container.classList.add('campaign-wait')
    void Promise.all([import('../campaign/view'),import('../campaign/terrain').then(m=>m.geography())]).then(([module,geoData])=>{
      container.classList.remove('campaign-wait')
      if(disposed||!container.contains(svg)||powerSaver.get())return
      stop()
      const pose=saved?.yaw!==undefined?saved:undefined
      campaign=module.mountCampaign(container,sheet,geoData,pose,(id,unit)=>{
        if(unit&&!movingKey)selectUnit(unit.key)
        else select(id)
      },fallback)
      center.setAttribute('aria-label','Ir a Roma');center.title='Ir a Roma'
      container.querySelector('.map-hud')!.insertAdjacentHTML('beforeend',`<button type="button" class="campaign-here" data-action="map-here" aria-label="Centrar selección" title="Centrar selección">${icon('flag')}</button>`)
      container.querySelector('.map-layer-picker > div')!.insertAdjacentHTML('beforeend','<div class="campaign-extras"><button type="button" class="quiet" data-action="map-overview">Ver todo el mapa</button></div>')
      container.querySelector('.map-legend')!.insertAdjacentHTML('beforeend','<small class="campaign-help">Dos dedos para girar y acercar. La brújula recupera el norte. Las placas muestran efectivos propios o fuerza enemiga estimada. ★ General · ! Sin suministro.</small>')
      syncAtlas()
      campaign.update(data,find(movingKey),find(selUnit),preferAtlas)
      if(requested&&!data.selected)campaign.focus(requested)
    }).catch(()=>fallback(false))
  }
  const unlisten=powerSaver.listen(on=>{if(on&&campaign)fallback(false)})
  return { update, select, focus,
    viewport: () => campaign?.viewport()??({ scale: v.s, x: (size.w / 2 - v.x) / v.s, y: (size.h / 2 - v.y) / v.s }),
    destroy: () => {
      disposed=true
      unlisten()
      campaign?.destroy()
      container.classList.remove('campaign-wait')
      stop()
      moves.clear()
      observer.disconnect()
      container.removeEventListener('click', onClick)
      container.classList.remove('map', 'map-far', 'map-near', 'map-painted', 'map-moving')
      container.innerHTML = ''
    },
  }
}
