// Regiones del mapa (§14.1). Datos puros: nombre, época, terreno, bien, pasivo, fuerza por año, dueños por periodo,
// vecinos y coordenadas reales (lon/lat) proyectadas al lienzo del mapa (x, y normalizados 0–1).
import type { Era, GoodId, FactionId, Mods, RegionId, Terrain } from '../game/contracts'
import { regionIds } from '../game/contracts'
import type { Resource } from './rules'
import { mapSize, projectUnits } from './geo-proj'

/** Dueño de una región: una potencia, el jugador ('rome') o nadie en concreto ('free': tribus, ciudades sueltas). */
export type Owner = FactionId | 'rome' | 'free'
/** Curva por año: puntos [año, valor] con interpolación lineal. Antes del primero vale el primero; después del último, el último. */
export type Curve = readonly (readonly [year: number, value: number])[]
export type RegionData = {
  id: RegionId
  name: string
  /** Época desde la que aparece en el mapa. */
  era: Era
  terrain: Terrain
  coast: boolean
  good: GoodId
  /** Recurso base de la región y cantidad anual al tributar como provincia. */
  resource: Resource
  yield: number
  /** Pasivo al sojuzgarla (§9.3). */
  passive: Mods
  /** Fuerza base (soldados equivalentes) por año. Valores de partida, a equilibrar. */
  strength: Curve
  owners: readonly (readonly [year: number, owner: Owner])[]
  x: number
  y: number
  land: readonly RegionId[]
  sea: readonly RegionId[]
}

/** Los años van …, −2, −1, 1, 2…: no hay año 0. `ord` lo vuelve continuo para interpolar y restar. */
export const ord = (year: number) => (year > 0 ? year - 1 : year)
export const curveAt = (curve: Curve, year: number) => {
  if (!curve.length) return 0
  const y = ord(year)
  const next = curve.findIndex(([from]) => ord(from) >= y)
  if (next < 0) return curve.at(-1)![1]
  if (next === 0) return curve[0][1]
  const [y0, v0] = curve[next - 1]
  const [y1, v1] = curve[next]
  return v0 + (v1 - v0) * (y - ord(y0)) / (ord(y1) - ord(y0))
}

/** Proyección del mapa (cónica conforme de Lambert, generada por scripts/build-geo.mjs): lon/lat → x, y normalizados 0–1 del lienzo. */
export { mapSize }
export const project = (lon: number, lat: number) => {
  const [x, y] = projectUnits(lon, lat)
  return { x: x / mapSize.w, y: y / mapSize.h }
}

// Pares «a-b» de regiones contiguas por tierra y de enlaces marítimos. Se expanden a listas simétricas.
const landEdges = `roma-latium roma-sabina roma-veii veii-etruria veii-sabina sabina-umbria sabina-latium sabina-samnium
latium-samnium latium-campania etruria-umbria etruria-cisalpina etruria-liguria umbria-picenum umbria-cisalpina
picenum-samnium picenum-cisalpina picenum-sabina samnium-campania samnium-apulia samnium-lucania campania-lucania
apulia-lucania apulia-tarentum lucania-tarentum lucania-bruttium tarentum-bruttium cisalpina-liguria cisalpina-raetia
cisalpina-illyria cisalpina-narbonensis liguria-narbonensis narbonensis-citerior narbonensis-gallia citerior-ulterior
citerior-lusitania ulterior-lusitania africa-numidia numidia-mauretania africa-cyrenaica cyrenaica-aegyptus
gallia-germania gallia-raetia germania-raetia germania-pannonia germania-dacia raetia-pannonia pannonia-illyria
pannonia-dacia pannonia-thracia dacia-thracia thracia-macedonia macedonia-epirus macedonia-achaea epirus-achaea
illyria-epirus illyria-macedonia asia-pontus asia-cappadocia asia-cilicia pontus-cappadocia pontus-armenia
cappadocia-cilicia cappadocia-armenia cilicia-syria armenia-mesopotamia syria-mesopotamia syria-judaea syria-arabia
judaea-arabia judaea-aegyptus arabia-aegyptus arabia-mesopotamia`
const seaEdges = `latium-sardinia etruria-sardinia liguria-sardinia campania-sicilia bruttium-sicilia sicilia-sardinia sicilia-africa
sardinia-africa sardinia-citerior sardinia-narbonensis apulia-epirus tarentum-epirus tarentum-achaea apulia-illyria
picenum-illyria sicilia-achaea tarentum-sicilia ulterior-mauretania citerior-numidia gallia-britannia germania-britannia
thracia-asia pontus-dacia pontus-thracia aegyptus-achaea aegyptus-asia cyrenaica-achaea cilicia-aegyptus asia-achaea
asia-macedonia`
const pairs = (text: string) => text.split(/\s+/).filter(Boolean).map(p => p.split('-') as [RegionId, RegionId])
const links = (edges: [RegionId, RegionId][]) => {
  const map = Object.fromEntries(regionIds.map(id => [id, new Set<RegionId>()])) as Record<RegionId, Set<RegionId>>
  for (const [a, b] of edges) { map[a].add(b); map[b].add(a) }
  return Object.fromEntries(regionIds.map(id => [id, regionIds.filter(o => map[id].has(o))])) as Record<RegionId, RegionId[]>
}
export const landLinks = links(pairs(landEdges))
export const seaLinks = links(pairs(seaEdges))

type Raw = Omit<RegionData, 'id' | 'x' | 'y' | 'land' | 'sea' | 'coast'> & { lon: number; lat: number }
const F = 'free' as const
const raw: Record<RegionId, Raw> = {
  roma: { name: 'Roma', era: 0, terrain: 'city', good: 'wine', resource: 'coins', yield: 0, passive: {}, lon: 12.5, lat: 41.9,
    strength: [[-753, 60], [-264, 800], [235, 3000]], owners: [[-753, 'rome']] },
  latium: { name: 'Lacio', era: 0, terrain: 'plain', good: 'wine', resource: 'wheat', yield: 18, passive: { 'production.wheat': 0.04 }, lon: 13.5, lat: 41.2,
    strength: [[-753, 45], [-509, 80], [-264, 120]], owners: [[-753, 'latins'], [-338, F]] },
  sabina: { name: 'Sabina', era: 0, terrain: 'hills', good: 'oil', resource: 'wheat', yield: 14, passive: { growth: 0.03 }, lon: 13.0, lat: 42.5,
    strength: [[-753, 50], [-509, 75], [-264, 100]], owners: [[-753, 'sabines'], [-290, F]] },
  veii: { name: 'Veyes', era: 0, terrain: 'hills', good: 'oil', resource: 'stone', yield: 12, passive: { 'production.stone': 0.05 }, lon: 11.9, lat: 42.3,
    strength: [[-753, 55], [-509, 110], [-396, 170]], owners: [[-753, 'etruscans'], [-264, F]] },
  etruria: { name: 'Etruria', era: 0, terrain: 'hills', good: 'wine', resource: 'iron', yield: 14, passive: { 'production.iron': 0.08 }, lon: 11.0, lat: 43.3,
    strength: [[-753, 90], [-509, 170], [-264, 260]], owners: [[-753, 'etruscans'], [-264, F]] },
  umbria: { name: 'Umbría', era: 1, terrain: 'mountain', good: 'oil', resource: 'wood', yield: 14, passive: { 'production.wood': 0.05 }, lon: 12.6, lat: 43.1,
    strength: [[-509, 50], [-264, 90]], owners: [[-753, F]] },
  picenum: { name: 'Piceno', era: 1, terrain: 'hills', good: 'wine', resource: 'wheat', yield: 12, passive: { 'production.wheat': 0.05 }, lon: 13.7, lat: 43.0,
    strength: [[-509, 50], [-264, 90]], owners: [[-753, F]] },
  samnium: { name: 'Samnio', era: 1, terrain: 'mountain', good: 'wine', resource: 'iron', yield: 12, passive: { 'attack.infantry': 0.05 }, lon: 14.6, lat: 41.6,
    strength: [[-509, 110], [-321, 230], [-264, 260]], owners: [[-753, F], [-509, 'samnites'], [-264, F]] },
  campania: { name: 'Campania', era: 1, terrain: 'plain', good: 'wine', resource: 'wheat', yield: 22, passive: { 'production.wheat': 0.08 }, lon: 14.3, lat: 40.9,
    strength: [[-509, 90], [-264, 160]], owners: [[-753, F], [-509, 'samnites'], [-264, F]] },
  apulia: { name: 'Apulia', era: 1, terrain: 'plain', good: 'oil', resource: 'wheat', yield: 16, passive: { 'production.wheat': 0.06 }, lon: 16.2, lat: 41.2,
    strength: [[-509, 70], [-264, 120]], owners: [[-753, F]] },
  lucania: { name: 'Lucania', era: 1, terrain: 'mountain', good: 'wine', resource: 'wood', yield: 12, passive: { 'production.wood': 0.05 }, lon: 15.7, lat: 40.2,
    strength: [[-509, 80], [-264, 140]], owners: [[-753, F], [-509, 'samnites'], [-264, F]] },
  bruttium: { name: 'Bruttium', era: 1, terrain: 'forest', good: 'oil', resource: 'wood', yield: 12, passive: { 'production.wood': 0.06 }, lon: 16.3, lat: 39.0,
    strength: [[-509, 60], [-264, 110]], owners: [[-753, F], [-509, 'italiots'], [-264, F]] },
  tarentum: { name: 'Tarento', era: 1, terrain: 'coast', good: 'oil', resource: 'coins', yield: 16, passive: { culture: 0.06, tradeIncome: 0.04 }, lon: 17.2, lat: 40.5,
    strength: [[-509, 120], [-281, 260], [-264, 230]], owners: [[-753, F], [-509, 'italiots'], [-264, F]] },
  cisalpina: { name: 'Galia Cisalpina', era: 1, terrain: 'river', good: 'wine', resource: 'wheat', yield: 24, passive: { 'production.wheat': 0.1 }, lon: 10.4, lat: 45.0,
    strength: [[-509, 100], [-390, 260], [-218, 320], [-27, 200]], owners: [[-753, F], [-509, 'gauls'], [-191, F]] },
  liguria: { name: 'Liguria', era: 1, terrain: 'mountain', good: 'oil', resource: 'wood', yield: 10, passive: { 'production.wood': 0.06 }, lon: 8.5, lat: 44.5,
    strength: [[-509, 70], [-133, 140]], owners: [[-753, F]] },
  sicilia: { name: 'Sicilia', era: 2, terrain: 'coast', good: 'wine', resource: 'wheat', yield: 30, passive: { 'production.wheat': 0.1 }, lon: 14.0, lat: 37.6,
    strength: [[-509, 150], [-264, 450], [-241, 300]], owners: [[-753, F], [-509, 'italiots'], [-264, 'carthage'], [-241, F]] },
  sardinia: { name: 'Cerdeña y Córcega', era: 2, terrain: 'hills', good: 'silver', resource: 'wheat', yield: 20, passive: { 'production.wheat': 0.08 }, lon: 9.0, lat: 40.0,
    strength: [[-509, 70], [-241, 160]], owners: [[-753, F], [-509, 'carthage'], [-238, F]] },
  illyria: { name: 'Iliria', era: 2, terrain: 'mountain', good: 'silver', resource: 'iron', yield: 12, passive: { 'attack.naval': 0.04 }, lon: 16.5, lat: 44.0,
    strength: [[-264, 140], [-133, 220], [-27, 260]], owners: [[-753, F], [-264, 'illyrians'], [-27, F]] },
  citerior: { name: 'Hispania Citerior', era: 2, terrain: 'hills', good: 'silver', resource: 'iron', yield: 18, passive: { 'production.iron': 0.08, 'production.coins': 0.04 }, lon: -1.0, lat: 41.6,
    strength: [[-264, 160], [-133, 320]], owners: [[-753, F], [-264, 'iberians'], [-133, F]] },
  ulterior: { name: 'Hispania Ulterior', era: 2, terrain: 'plain', good: 'oil', resource: 'coins', yield: 22, passive: { 'production.iron': 0.06, 'production.coins': 0.06 }, lon: -5.2, lat: 37.7,
    strength: [[-264, 200], [-202, 300], [-133, 260]], owners: [[-753, F], [-264, 'carthage'], [-202, 'iberians'], [-133, F]] },
  lusitania: { name: 'Lusitania', era: 2, terrain: 'hills', good: 'garum', resource: 'iron', yield: 12, passive: { 'production.iron': 0.06 }, lon: -8.0, lat: 39.6,
    strength: [[-264, 120], [-133, 240]], owners: [[-753, F], [-264, 'lusitanians'], [-133, F]] },
  africa: { name: 'África (Cartago)', era: 2, terrain: 'coast', good: 'oil', resource: 'wheat', yield: 34, passive: { 'production.wheat': 0.15 }, lon: 10.3, lat: 36.8,
    strength: [[-264, 600], [-218, 900], [-146, 1000]], owners: [[-753, 'carthage'], [-146, F]] },
  numidia: { name: 'Numidia', era: 2, terrain: 'plain', good: 'marble', resource: 'wheat', yield: 18, passive: { 'attack.cavalry': 0.08 }, lon: 6.0, lat: 35.2,
    strength: [[-264, 200], [-133, 420], [-27, 300]], owners: [[-753, F], [-264, 'numidians'], [-27, F]] },
  mauretania: { name: 'Mauritania', era: 3, terrain: 'mountain', good: 'garum', resource: 'wheat', yield: 12, passive: { 'attack.cavalry': 0.04 }, lon: -3.0, lat: 34.3,
    strength: [[-133, 150], [-27, 220]], owners: [[-753, F]] },
  macedonia: { name: 'Macedonia', era: 2, terrain: 'plain', good: 'silver', resource: 'iron', yield: 14, passive: { 'attack.infantry': 0.05 }, lon: 22.6, lat: 40.9,
    strength: [[-264, 400], [-168, 700], [-146, 300]], owners: [[-753, F], [-264, 'macedon'], [-146, F], [395, 'eastRome']] },
  achaea: { name: 'Acaya (Grecia)', era: 2, terrain: 'hills', good: 'marble', resource: 'coins', yield: 18, passive: { research: 0.08, culture: 0.1 }, lon: 22.0, lat: 38.0,
    strength: [[-264, 300], [-146, 400]], owners: [[-753, F], [395, 'eastRome']] },
  epirus: { name: 'Epiro', era: 1, terrain: 'mountain', good: 'oil', resource: 'wood', yield: 10, passive: { 'production.wood': 0.04 }, lon: 20.6, lat: 39.9,
    strength: [[-264, 180], [-146, 250]], owners: [[-753, F], [-281, 'epirus'], [-264, F], [395, 'eastRome']] },
  asia: { name: 'Asia Menor', era: 3, terrain: 'coast', good: 'marble', resource: 'coins', yield: 28, passive: { 'production.coins': 0.08 }, lon: 28.6, lat: 38.6,
    strength: [[-133, 300], [-27, 420]], owners: [[-753, F], [395, 'eastRome']] },
  pontus: { name: 'Ponto', era: 3, terrain: 'mountain', good: 'silver', resource: 'iron', yield: 14, passive: { 'production.iron': 0.06 }, lon: 36.5, lat: 40.7,
    strength: [[-133, 350], [-88, 1000], [-27, 900]], owners: [[-753, F], [-133, 'pontus'], [-27, F], [395, 'eastRome']] },
  cappadocia: { name: 'Capadocia', era: 3, terrain: 'mountain', good: 'marble', resource: 'iron', yield: 10, passive: { 'attack.cavalry': 0.05 }, lon: 34.8, lat: 38.6,
    strength: [[-133, 200], [-27, 320]], owners: [[-753, F], [395, 'eastRome']] },
  cilicia: { name: 'Cilicia', era: 3, terrain: 'coast', good: 'oil', resource: 'wood', yield: 12, passive: { 'attack.naval': 0.06 }, lon: 34.8, lat: 37.1,
    strength: [[-133, 150], [-67, 420], [-27, 150]], owners: [[-753, F], [-133, 'pirates'], [-67, F], [395, 'eastRome']] },
  syria: { name: 'Siria', era: 3, terrain: 'plain', good: 'silk', resource: 'coins', yield: 26, passive: { tradeIncome: 0.08 }, lon: 37.2, lat: 35.2,
    strength: [[-133, 550], [-27, 330], [235, 500]], owners: [[-753, F], [-312, 'seleucids'], [-64, F], [270, 'palmyra'], [273, F], [395, 'eastRome']] },
  judaea: { name: 'Judea', era: 3, terrain: 'hills', good: 'spices', resource: 'coins', yield: 14, passive: { taxes: 0.04 }, lon: 35.3, lat: 31.8,
    strength: [[-133, 140], [-27, 260]], owners: [[-753, F], [395, 'eastRome']] },
  aegyptus: { name: 'Egipto', era: 3, terrain: 'river', good: 'spices', resource: 'wheat', yield: 40, passive: { 'production.wheat': 0.25 }, lon: 31.2, lat: 30.0,
    strength: [[-264, 700], [-133, 600], [-27, 350]], owners: [[-753, F], [-264, 'ptolemies'], [-27, F], [395, 'eastRome']] },
  cyrenaica: { name: 'Cirenaica', era: 3, terrain: 'desert', good: 'spices', resource: 'wheat', yield: 12, passive: { research: 0.03 }, lon: 21.2, lat: 32.2,
    strength: [[-133, 150], [-27, 200]], owners: [[-753, F], [-264, 'ptolemies'], [-96, F], [395, 'eastRome']] },
  narbonensis: { name: 'Galia Narbonense', era: 3, terrain: 'plain', good: 'wine', resource: 'wheat', yield: 18, passive: { tradeIncome: 0.05 }, lon: 4.5, lat: 43.9,
    strength: [[-133, 160], [-27, 250]], owners: [[-753, F], [-133, 'gauls'], [-121, F]] },
  gallia: { name: 'Galia', era: 3, terrain: 'forest', good: 'wine', resource: 'wheat', yield: 26, passive: { 'attack.cavalry': 0.05, armySize: 0.04 }, lon: 2.5, lat: 47.6,
    strength: [[-133, 350], [-27, 500]], owners: [[-753, F], [-509, 'gauls'], [-51, F], [260, 'gallicEmpire'], [274, F]] },
  germania: { name: 'Germania', era: 3, terrain: 'forest', good: 'silver', resource: 'wood', yield: 14, passive: { armySize: 0.05 }, lon: 9.0, lat: 51.4,
    strength: [[-133, 350], [-27, 600], [235, 800], [400, 1000]], owners: [[-753, F], [-133, 'germans'], [235, 'alamanni'], [284, 'franks']] },
  britannia: { name: 'Britania', era: 4, terrain: 'forest', good: 'tin', resource: 'iron', yield: 12, passive: { 'production.iron': 0.05, tradeIncome: 0.04 }, lon: -0.2, lat: 51.6,
    strength: [[-27, 200], [235, 260]], owners: [[-753, F], [-27, 'britons']] },
  raetia: { name: 'Recia', era: 4, terrain: 'mountain', good: 'wine', resource: 'wood', yield: 10, passive: { armySize: 0.04 }, lon: 11.0, lat: 47.2,
    strength: [[-27, 150], [235, 300]], owners: [[-753, F], [235, 'alamanni']] },
  pannonia: { name: 'Panonia', era: 4, terrain: 'plain', good: 'wine', resource: 'wheat', yield: 14, passive: { armySize: 0.04 }, lon: 18.0, lat: 47.0,
    strength: [[-27, 250], [235, 400], [400, 700]], owners: [[-753, F], [284, 'vandals']] },
  dacia: { name: 'Dacia', era: 4, terrain: 'mountain', good: 'silver', resource: 'coins', yield: 22, passive: { 'production.coins': 0.12 }, lon: 24.5, lat: 46.0,
    strength: [[-27, 500], [235, 700]], owners: [[-753, F], [-27, 'dacians'], [106, F], [235, 'goths']] },
  thracia: { name: 'Tracia', era: 3, terrain: 'hills', good: 'wine', resource: 'wheat', yield: 12, passive: { 'attack.cavalry': 0.04 }, lon: 26.0, lat: 42.0,
    strength: [[-264, 150], [-27, 300], [378, 700]], owners: [[-753, F], [235, 'goths'], [395, 'eastRome']] },
  armenia: { name: 'Armenia', era: 4, terrain: 'mountain', good: 'silver', resource: 'iron', yield: 10, passive: { 'attack.ranged': 0.05 }, lon: 43.0, lat: 40.0,
    strength: [[-27, 350], [235, 500]], owners: [[-753, F], [-27, 'parthia'], [235, 'sassanids']] },
  mesopotamia: { name: 'Mesopotamia', era: 4, terrain: 'river', good: 'silk', resource: 'wheat', yield: 28, passive: { 'production.wheat': 0.12 }, lon: 43.5, lat: 35.2,
    strength: [[-133, 700], [235, 1000]], owners: [[-753, F], [-133, 'parthia'], [235, 'sassanids']] },
  arabia: { name: 'Arabia', era: 4, terrain: 'desert', good: 'spices', resource: 'coins', yield: 14, passive: { tradeIncome: 0.1 }, lon: 36.4, lat: 29.8,
    strength: [[-27, 180], [235, 260]], owners: [[-753, F]] },
}

/** Regiones sin costa propia (en el interior). */
const inland: ReadonlySet<RegionId> = new Set<RegionId>([
  'sabina', 'umbria', 'samnium', 'lucania', 'raetia', 'pannonia', 'dacia', 'germania', 'cappadocia', 'armenia', 'mesopotamia', 'arabia', 'macedonia',
])
const build = (id: RegionId): RegionData => {
  const { lon, lat, ...data } = raw[id]
  return { id, ...data, ...project(lon, lat), coast: !inland.has(id), land: landLinks[id], sea: seaLinks[id] }
}
export const regions = Object.fromEntries(regionIds.map(id => [id, build(id)])) as Record<RegionId, RegionData>
export const regionList: readonly RegionData[] = regionIds.map(id => regions[id])

export const ownerAt = (id: RegionId, year: number): Owner => {
  const y = ord(year)
  let owner: Owner = regions[id].owners[0][1]
  for (const [from, o] of regions[id].owners) if (ord(from) <= y) owner = o
  return owner
}
export const strengthAt = (id: RegionId, year: number) => Math.round(curveAt(regions[id].strength, year))
/** ¿Aparece ya en el mapa en esta época? */
export const isRelevant = (id: RegionId, era: Era) => era >= regions[id].era
