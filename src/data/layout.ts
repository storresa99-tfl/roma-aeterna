// Plano de la ciudad: posiciones fijas de los edificios en el mundo (estilo Grepolis / Guerras Tribales).
// El jugador no coloca nada: cada tipo de edificio tiene sus solares reservados; la copia n de un tipo ocupa
// layout[kind][n] (o el primer solar libre de su lista si se derribó alguna copia anterior). Un solar es un punto
// del mundo (x este, z sur), la orientación `rot` (la fachada, +z del modelo, mira a (sin rot, cos rot)) y el radio
// de su huella; todos están dentro del área de su barrio (districts.ts), fuera de los caminos (lanes.ts) y no se
// solapan. Contrato compartido: la escena 3D solo lo lee (también para sugerir los solares todavía vacíos).
//
//  - Palatino: el primer núcleo. El Foro (cabaña real y plaza abierta) en el centro; casas en bloques a los lados
//    de las sendas; campos y aserradero hacia fuera; cantera en la ladera este; granero tras el Foro.
//  - Foro: huertas y talleres en el valle, a los lados de la senda que sube al Campo de Marte.
//  - Capitolino: colina sagrada: aserradero en la cima, canteras en la roca y un granero al pie.
//  - Aventino: casas a ambos lados del camino hacia el río; huertas al sur.
//  - Subura: casas apretadas junto a la calle mayor; talleres y canteras en los bordes.
//  - Campo de Marte: campos de cultivo y un granero junto al río.
//  - Trastevere (otra orilla del Tíber): casas a los lados de la calle mayor, huertas hacia el exterior y
//    aserraderos junto al muelle. Ostia (desembocadura): casas y graneros del puerto.
//    Los solares de estos dos barrios van al FINAL de la lista de cada tipo, para que los índices de las
//    partidas guardadas (copia n = layout[kind][n]) no cambien.
import type { BuildingKind } from './buildings'
import type { District } from './districts'
import { districtOf } from './districts'
import { nearestLanePoint } from './lanes'

export type Slot = {
  district: District
  x: number
  z: number
  /** Giro (radianes) del modelo: su fachada mira a (sin rot, cos rot). */
  rot: number
  /** Radio de la huella (por defecto, el del tipo de edificio). */
  footprint?: number
}

/** Radio de huella de cada tipo (el modelo, con su patio, cabe en este círculo). */
export const footprints: Record<BuildingKind, number> = {
  forum: 4.2, house: 1.9, farm: 2.2, sawmill: 2.0, quarry: 2.0, granary: 1.9, wall: 0,
  barracks: 2.6, stables: 2.4, smithy: 2.0, market: 2.4, curia: 2.6, academy: 2.4, library: 2.2, temple: 2.4,
  statue: 1.4, port: 2.2, baths: 2.6, aqueduct: 2.0,
}
export const footprintOf = (kind: BuildingKind, slot: Slot) => slot.footprint ?? footprints[kind]

/** Giro hacia el camino más cercano (o hacia el centro del barrio si no hay ninguno a mano), más un pequeño desvío. */
function facing(district: District, x: number, z: number, skew: number) {
  const lane = nearestLanePoint(x, z)
  const d = districtOf(district)
  const [tx, tz] = lane.d < 13 ? [lane.x, lane.z] : [d.x, d.z]
  return +(Math.atan2(tx - x, tz - z) + skew).toFixed(2)
}
const at = (district: District, ...spots: [x: number, z: number, skew?: number][]): Slot[] =>
  spots.map(([x, z, skew = 0]) => ({ district, x, z, rot: facing(district, x, z, skew) }))

/** Solares por tipo, en orden de construcción (el orden sigue el desbloqueo de los barrios). */
export const layout: Record<BuildingKind, Slot[]> = {
  forum: [{ district: 'palatine', x: 0, z: 0, rot: 0 }],
  house: [
    ...at('palatine', [-8.6, 2.6, 0.1], [8.6, 3.6, -0.12], [-8.8, -4.8, 0.2], [9.0, -3.4, -0.08], [-5.4, 15.0, 0.12], [5.8, 15.6, -0.15]),
    ...at('aventine', [-10.6, 29.6, 0.1], [-4.8, 35.8, -0.1], [-9.6, 39.0, 0.15], [-17.2, 33.0, 0.05]),
    ...at('subura', [26.6, -17.8, 0.08], [33.4, -18.6, -0.1], [26.2, -8.6, 0.12], [33.2, -9.6, -0.06]),
    ...at('trastevere', [-56.8, 5.2, 0.1], [-56.4, 9.9, -0.1], [-56.2, -4.8, 0.12], [-47.2, -8.8, -0.08], [-52.0, 8.4, 0.1]),
    ...at('ostia', [-49.0, 44.8, 0.1], [-54.0, 46.2, -0.1], [-56.8, 49.6, 0.12], [-48.0, 54.2, -0.08]),
  ],
  farm: [
    ...at('palatine', [-7.4, 10.4, 0.15], [-13.0, 6.4, 0.2]),
    ...at('forum', [6.6, -25.2, 0.1], [-8.8, -31.6, -0.1]),
    ...at('aventine', [3.8, 36.6, 0.1], [0.6, 42.2, -0.1], [-6.0, 44.2, 0.1]),
    ...at('field', [-9.6, -57.4, 0.1], [-4.4, -49.2, -0.1]),
    ...at('trastevere', [-58.0, -0.2, 0.1], [-44.8, 8.4, -0.1]),
  ],
  sawmill: [
    ...at('palatine', [7.6, 10.2, -0.1]),
    ...at('forum', [3.6, -32.0, 0.1]),
    ...at('capitoline', [-22.5, -31.2, 0.1]),
    ...at('aventine', [-18.4, 40.4, 0.1]),
    ...at('subura', [36.0, -22.0, 0.1], [38.4, -8.6, -0.1]),
    ...at('field', [-22.0, -50.0, 0.1]),
    ...at('trastevere', [-43.0, -4.0, 0.1], [-43.8, 4.0, -0.1]),
  ],
  quarry: [
    ...at('palatine', [13.0, -6.6, -0.1]),
    ...at('forum', [9.6, -32.6, 0.1]),
    ...at('capitoline', [-20.1, -35.6, 0.1], [-26.1, -35.4, -0.1]),
    ...at('aventine', [-14.4, 26.6, 0.1]),
    ...at('subura', [27.6, -24.4, 0.1], [41.4, -12.0, -0.1]),
  ],
  granary: [
    ...at('palatine', [2.6, -10.4, 0.1]),
    ...at('forum', [2.8, -27.6, 0.1]),
    ...at('capitoline', [-15.9, -34.6, 0.1]),
    ...at('aventine', [3.4, 26.6, -0.1]),
    ...at('subura', [30.0, -3.6, 0.1]),
    ...at('field', [-17.6, -45.4, 0.1]),
    ...at('ostia', [-47.0, 50.2, 0.1], [-54.6, 56.0, -0.1], [-61.0, 49.4, 0.1]),
  ],
  // La muralla no ocupa un solar: es un perímetro que rodea el núcleo (scene/perimeter.ts). Este punto es solo su
  // ancla (junto a la puerta principal) para el registro del edificio.
  wall: [{ district: 'palatine', x: 1.0, z: 19.0, rot: 0, footprint: 0 }],

  // Edificios de la segunda ola (militares, comerciales y cívicos). Una lista por tipo, en orden de construcción.
  //  - Cuartel y Cuadras: la primera copia en la explanada este del Palatino (accesible desde la fundación); la segunda
  //    en el Campo de Marte. Herrería: al oeste del Palatino; la segunda copia en el borde de la Subura.
  //  - Mercado, Curia, Templo y Estatua: en el valle del Foro (el segundo Templo, en el Capitolio).
  //  - Academia: al oeste del Palatino. Biblioteca y Termas: en el Aventino. Acueducto: al este de la Subura.
  //  - Puerto: en la desembocadura (Ostia), junto al río.
  barracks: [...at('palatine', [14.4, 4.8, -0.1]), ...at('field', [-16.4, -57.6, 0.1])],
  stables: [...at('palatine', [13.2, 10.6, -0.1]), ...at('field', [-22.0, -55.2, -0.1])],
  smithy: [...at('palatine', [-13.6, 11.6, 0.1]), ...at('subura', [18.8, -18.6, 0.1])],
  market: at('forum', [10.4, -28.2, 0.1]),
  curia: at('forum', [-5.2, -28.2, 0.1]),
  academy: at('palatine', [-13.2, 0.4, 0.1]),
  library: at('aventine', [-5.6, 26.8, 0.1]),
  temple: [...at('forum', [-1.2, -35.4, 0.1]), ...at('capitoline', [-24.5, -24.6, 0.1])],
  statue: at('forum', [0.4, -30.6, 0.1]),
  port: at('ostia', [-43.2, 48.4, 0.1]),
  baths: at('aventine', [-0.8, 33.2, 0.1]),
  aqueduct: at('subura', [22.8, -5.8, 0.1]),
}

/** Solar de la copia `index` (0 = primera) de un tipo, si existe. */
export const slotFor = (kind: BuildingKind, index: number): Slot | undefined => layout[kind][index]
/** Solar que ocupa una posición (distrito, x, z) de un tipo, si es uno de los reservados. */
export const slotAt = (kind: BuildingKind, plot: { district: District; x: number; z: number }) =>
  layout[kind].find(s => s.district === plot.district && s.x === plot.x && s.z === plot.z)
/** Número de solar (1, 2, 3…) dentro de su tipo, para mostrarlo al jugador. */
export const slotNumber = (kind: BuildingKind, plot: { district: District; x: number; z: number }) =>
  layout[kind].findIndex(s => s.district === plot.district && s.x === plot.x && s.z === plot.z) + 1
