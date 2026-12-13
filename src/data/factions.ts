// Pueblos y potencias (§11). Datos puros; los nombres de los esdeveniments y mensajes están en text-world.ts.
import type { FactionId, RegionId, Stance } from '../game/contracts'
import { factionIds } from '../game/contracts'
import { curveAt, type Curve } from './regions'

export type Tendency = 'aggressive' | 'merchant' | 'defensive'
export type FactionData = {
  id: FactionId
  name: string
  /** Años en que actúa como actor (inclusive). Fuera de ese rango sus regiones quedan libres y sus ejércitos se disuelven. */
  active: readonly [from: number, to: number]
  /** Regiones de origen. Si `nomad`, pueden salir de ellas aunque no sean suyas (pueblos en movimiento). */
  home: readonly RegionId[]
  tendency: Tendency
  /** Probabilidad de cada postura (§8.2): suma 1. Los parthos y similares (arqueros a caballo) pesan en la emboscada. */
  stance: Record<Stance, number>
  /** Composición de sus ejércitos para el informe de exploradores (§8.1): suma 1. */
  mix: { infantry: number; cavalry: number; ranged: number }
  /** Fuerza del ejército que pueden levantar (soldados equivalentes) por año. */
  strength: Curve
  /** Puede cruzar enlaces marítimos. */
  navy: boolean
  nomad: boolean
  /** Regiones por año por tierra: 2 si son jinetes. */
  speed: 1 | 2
  /** Lealtad base (1 traidor … 5 leal): ¿cumplirá su palabra? Juicio de diseño [VALIDAR] (DIPLOMACIA.md §2). */
  loyalty: Trait
  /** Temperamento base (1 pacífico … 5 belicoso): ¿ataca por iniciativa propia? */
  temper: Trait
}
export type Trait = 1 | 2 | 3 | 4 | 5
type Raw = Omit<FactionData, 'id' | 'loyalty' | 'temper'>
const mix = (infantry: number, cavalry: number, ranged: number) => ({ infantry, cavalry, ranged })
const st = (charge: number, ambush: number, phalanx: number): Record<Stance, number> => ({ charge, ambush, phalanx })

const raw: Record<FactionId, Raw> = {
  etruscans: { name: 'Etruscos', active: [-753, -264], home: ['etruria', 'veii'], tendency: 'merchant', stance: st(0.25, 0.25, 0.5), mix: mix(0.7, 0.1, 0.2),
    strength: [[-753, 80], [-509, 130], [-264, 200]], navy: true, nomad: false, speed: 1 },
  // Ventanas de juego y límites históricos explicados en docs/FONTS-JUGABILITAT.md.
  latins: { name: 'Latinos', active: [-753, -338], home: ['latium'], tendency: 'defensive', stance: st(0.4, 0.2, 0.4), mix: mix(0.8, 0.1, 0.1),
    strength: [[-753, 45], [-509, 60]], navy: false, nomad: false, speed: 1 },
  sabines: { name: 'Sabinos', active: [-753, -290], home: ['sabina'], tendency: 'aggressive', stance: st(0.3, 0.5, 0.2), mix: mix(0.8, 0.05, 0.15),
    strength: [[-753, 50], [-509, 70]], navy: false, nomad: false, speed: 1 },
  volsci: { name: 'Volscos', active: [-509, -304], home: ['latium'], tendency: 'aggressive', stance: st(0.3, 0.5, 0.2), mix: mix(0.75, 0.05, 0.2),
    strength: [[-509, 70], [-264, 120]], navy: false, nomad: true, speed: 1 },
  samnites: { name: 'Samnitas', active: [-509, -264], home: ['samnium', 'campania', 'lucania'], tendency: 'aggressive', stance: st(0.15, 0.65, 0.2), mix: mix(0.7, 0.1, 0.2),
    strength: [[-509, 150], [-321, 380], [-264, 320]], navy: false, nomad: false, speed: 1 },
  gauls: { name: 'Galos', active: [-509, -51], home: ['cisalpina', 'gallia', 'narbonensis'], tendency: 'aggressive', stance: st(0.7, 0.2, 0.1), mix: mix(0.6, 0.35, 0.05),
    strength: [[-509, 200], [-390, 300], [-218, 500], [-27, 600]], navy: false, nomad: true, speed: 1 },
  italiots: { name: 'Griegos del sur', active: [-509, -264], home: ['tarentum', 'bruttium', 'sicilia'], tendency: 'merchant', stance: st(0.1, 0.15, 0.75), mix: mix(0.75, 0.1, 0.15),
    strength: [[-509, 120], [-281, 300]], navy: true, nomad: false, speed: 1 },
  epirus: { name: 'Epiro de Pirro', active: [-281, -264], home: ['epirus', 'tarentum'], tendency: 'aggressive', stance: st(0.2, 0.15, 0.65), mix: mix(0.7, 0.15, 0.15),
    strength: [[-281, 600], [-264, 400]], navy: true, nomad: true, speed: 1 },
  carthage: { name: 'Cartago', active: [-509, -146], home: ['africa', 'sicilia', 'sardinia', 'ulterior'], tendency: 'aggressive', stance: st(0.25, 0.3, 0.45), mix: mix(0.55, 0.25, 0.2),
    strength: [[-509, 300], [-264, 900], [-218, 1300], [-146, 800]], navy: true, nomad: false, speed: 1 },
  macedon: { name: 'Macedonia', active: [-264, -146], home: ['macedonia', 'achaea'], tendency: 'aggressive', stance: st(0.1, 0.1, 0.8), mix: mix(0.8, 0.1, 0.1),
    strength: [[-264, 700], [-146, 900]], navy: false, nomad: false, speed: 1 },
  seleucids: { name: 'Imperio seléucida', active: [-312, -64], home: ['syria', 'mesopotamia'], tendency: 'merchant', stance: st(0.15, 0.15, 0.7), mix: mix(0.65, 0.2, 0.15),
    strength: [[-264, 900], [-133, 700]], navy: true, nomad: false, speed: 1 },
  ptolemies: { name: 'Egipto ptolemaico', active: [-264, -27], home: ['aegyptus', 'cyrenaica'], tendency: 'merchant', stance: st(0.15, 0.15, 0.7), mix: mix(0.7, 0.15, 0.15),
    strength: [[-264, 700], [-133, 550], [-27, 450]], navy: true, nomad: false, speed: 1 },
  numidians: { name: 'Numidia', active: [-264, -27], home: ['numidia', 'mauretania'], tendency: 'aggressive', stance: st(0.35, 0.5, 0.15), mix: mix(0.25, 0.65, 0.1),
    strength: [[-264, 250], [-133, 420], [-27, 500]], navy: false, nomad: false, speed: 2 },
  iberians: { name: 'Iberos', active: [-509, -133], home: ['citerior', 'ulterior'], tendency: 'defensive', stance: st(0.2, 0.65, 0.15), mix: mix(0.65, 0.2, 0.15),
    strength: [[-509, 150], [-133, 350]], navy: false, nomad: false, speed: 1 },
  lusitanians: { name: 'Lusitanos', active: [-264, -133], home: ['lusitania'], tendency: 'defensive', stance: st(0.2, 0.7, 0.1), mix: mix(0.7, 0.1, 0.2),
    strength: [[-264, 120], [-133, 240]], navy: false, nomad: false, speed: 1 },
  illyrians: { name: 'Ilirios', active: [-264, -27], home: ['illyria'], tendency: 'aggressive', stance: st(0.3, 0.5, 0.2), mix: mix(0.75, 0.05, 0.2),
    strength: [[-264, 140], [-27, 300]], navy: true, nomad: false, speed: 1 },
  pontus: { name: 'Ponto de Mitrídates', active: [-133, -27], home: ['pontus', 'cappadocia', 'asia'], tendency: 'aggressive', stance: st(0.2, 0.15, 0.65), mix: mix(0.6, 0.25, 0.15),
    strength: [[-133, 500], [-88, 1500], [-27, 900]], navy: true, nomad: false, speed: 1 },
  parthia: { name: 'Partia', active: [-133, 235], home: ['mesopotamia', 'armenia'], tendency: 'aggressive', stance: st(0.1, 0.65, 0.25), mix: mix(0.1, 0.4, 0.5),
    strength: [[-133, 700], [235, 1500]], navy: false, nomad: false, speed: 2 },
  germans: { name: 'Germanos', active: [-133, 235], home: ['germania', 'raetia'], tendency: 'aggressive', stance: st(0.3, 0.6, 0.1), mix: mix(0.8, 0.1, 0.1),
    strength: [[-133, 600], [235, 1200]], navy: false, nomad: true, speed: 1 },
  britons: { name: 'Britanos', active: [-27, 476], home: ['britannia'], tendency: 'defensive', stance: st(0.45, 0.45, 0.1), mix: mix(0.65, 0.3, 0.05),
    strength: [[-27, 250], [235, 400]], navy: false, nomad: false, speed: 1 },
  dacians: { name: 'Dacios', active: [-27, 106], home: ['dacia'], tendency: 'aggressive', stance: st(0.35, 0.5, 0.15), mix: mix(0.65, 0.25, 0.1),
    strength: [[-27, 500], [235, 900]], navy: false, nomad: false, speed: 1 },
  sassanids: { name: 'Persia sasánida', active: [235, 476], home: ['mesopotamia', 'armenia'], tendency: 'aggressive', stance: st(0.15, 0.3, 0.55), mix: mix(0.35, 0.4, 0.25),
    strength: [[235, 1400], [476, 1800]], navy: false, nomad: false, speed: 2 },
  goths: { name: 'Godos', active: [235, 476], home: ['dacia', 'thracia'], tendency: 'aggressive', stance: st(0.55, 0.3, 0.15), mix: mix(0.55, 0.4, 0.05),
    strength: [[235, 900], [378, 1600], [476, 1900]], navy: true, nomad: true, speed: 1 },
  alamanni: { name: 'Alamanes', active: [235, 476], home: ['raetia', 'germania'], tendency: 'aggressive', stance: st(0.4, 0.5, 0.1), mix: mix(0.7, 0.25, 0.05),
    strength: [[235, 700], [476, 1100]], navy: false, nomad: true, speed: 1 },
  franks: { name: 'Francos', active: [284, 476], home: ['germania', 'gallia'], tendency: 'aggressive', stance: st(0.45, 0.45, 0.1), mix: mix(0.8, 0.1, 0.1),
    strength: [[284, 500], [476, 1200]], navy: false, nomad: true, speed: 1 },
  vandals: { name: 'Vándalos', active: [284, 476], home: ['pannonia', 'germania'], tendency: 'aggressive', stance: st(0.4, 0.4, 0.2), mix: mix(0.55, 0.4, 0.05),
    strength: [[284, 500], [476, 1100]], navy: true, nomad: true, speed: 2 },
  huns: { name: 'Hunos', active: [370, 476], home: ['dacia', 'pannonia'], tendency: 'aggressive', stance: st(0.2, 0.55, 0.25), mix: mix(0.1, 0.6, 0.3),
    strength: [[284, 700], [451, 1700]], navy: false, nomad: true, speed: 2 },
  palmyra: { name: 'Palmira', active: [270, 273], home: ['syria'], tendency: 'defensive', stance: st(0.15, 0.4, 0.45), mix: mix(0.3, 0.4, 0.3),
    strength: [[235, 500], [273, 800]], navy: false, nomad: false, speed: 2 },
  gallicEmpire: { name: 'Imperio galo', active: [260, 274], home: ['gallia', 'narbonensis'], tendency: 'defensive', stance: st(0.4, 0.25, 0.35), mix: mix(0.7, 0.2, 0.1),
    strength: [[235, 900], [274, 1000]], navy: false, nomad: false, speed: 1 },
  eastRome: { name: 'Imperio de Oriente', active: [395, 476], home: ['thracia', 'asia', 'macedonia'], tendency: 'defensive', stance: st(0.2, 0.2, 0.6), mix: mix(0.6, 0.25, 0.15),
    strength: [[395, 1500]], navy: true, nomad: false, speed: 1 },
  pirates: { name: 'Piratas', active: [-133, -27], home: ['cilicia', 'illyria'], tendency: 'aggressive', stance: st(0.3, 0.6, 0.1), mix: mix(0.8, 0, 0.2),
    strength: [[-133, 100], [-67, 500], [-27, 200]], navy: true, nomad: true, speed: 1 },
}

/** [lealtad, temperamento] base de cada pueblo (DIPLOMACIA.md §2). Valores de diseño con base histórica: [VALIDAR]. */
const traits: Record<FactionId, [Trait, Trait]> = {
  etruscans: [3, 2], latins: [4, 2], sabines: [3, 4], volsci: [2, 4], samnites: [3, 5], gauls: [2, 5], italiots: [2, 2], epirus: [2, 5],
  carthage: [2, 4], macedon: [3, 4], seleucids: [3, 3], ptolemies: [4, 2], numidians: [2, 4], iberians: [2, 3], lusitanians: [1, 4],
  illyrians: [1, 4], pontus: [2, 5], parthia: [3, 4], germans: [2, 5], britons: [3, 3], dacians: [3, 4], sassanids: [3, 5], goths: [3, 4],
  alamanni: [2, 5], franks: [4, 4], vandals: [1, 5], huns: [2, 5], palmyra: [3, 3], gallicEmpire: [3, 2], eastRome: [4, 2], pirates: [1, 5],
}
export const factions = Object.fromEntries(factionIds.map(id => [id, { id, ...raw[id], loyalty: traits[id][0], temper: traits[id][1] }])) as Record<FactionId, FactionData>
export const factionList: readonly FactionData[] = factionIds.map(id => factions[id])
export const isActive = (id: FactionId, year: number) => year >= factions[id].active[0] && year <= factions[id].active[1]
export const factionStrength = (id: FactionId, year: number) => Math.round(curveAt(factions[id].strength, year))
export const activeFactions = (year: number) => factionList.filter(f => isActive(f.id, year))
/** Postura más probable (la que el informe de exploradores anuncia). */
export const likelyStance = (id: FactionId): Stance =>
  (Object.entries(factions[id].stance) as [Stance, number][]).reduce((best, e) => (e[1] > best[1] ? e : best))[0]
/** Elige una postura con un `roll()` en [0, 1). */
export const rollStance = (id: FactionId, roll: number): Stance => {
  let acc = 0
  for (const [stance, w] of Object.entries(factions[id].stance) as [Stance, number][]) if (roll < (acc += w)) return stance
  return likelyStance(id)
}
