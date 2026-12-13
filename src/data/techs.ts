import {citizenshipYear} from './chronology'
import { velitesFrom } from './units'
// Tecnologías de la Academia (§13 del diseño). Todo el contenido de la investigación vive aquí:
// los textos en castellano están en text-research.ts y la lógica en game/research.ts.
import type { Era, Mods } from '../game/contracts'
import { eras } from './rules'

export const branches = ['military', 'economy', 'trade', 'engineering', 'civic', 'religion'] as const
export type Branch = typeof branches[number]

/** Ids planos que otros sistemas definen (edificios, tropas, tácticas, leyes). */
export type Unlocks = { buildings?: string[]; units?: string[]; tactics?: string[]; laws?: string[] }

export type TechData = {
  id: string
  branch: Branch
  era: Era
  /** Puntos de investigación del nivel 1; los niveles siguientes escalan con `researchRules.levelGrowth`. */
  cost: number
  levels: number
  requires: string[]
  /** Modificadores por nivel completado (se multiplican por el nivel alcanzado). */
  mods: Mods
  /** Se concede al completar el nivel 1. */
  unlocks?: Unlocks
  naval?: boolean
}

export const researchRules = {
  baseYearly: 2, perAcademyLevel: 1.5, perLibraryLevel: 2,
  slots: 1, libraryLevelForSecondSlot: 10, queueMax: 5,
  /** Años de adelanto con los que se puede investigar la época siguiente. */
  aheadYears: 25,
  /** Coste del nivel 1 de una tecnología de peso 1, por época. */
  eraCost: [30, 60, 120, 200, 320, 480, 640],
  levelGrowth: 1.5,
} as const

const tech = (branch: Branch, era: Era, weight: number, levels: number, requires: string[], mods: Mods, unlocks?: Unlocks) =>
  ({ branch, era, cost: Math.round(researchRules.eraCost[era] * weight), levels, requires, mods, unlocks })
const naval = (...args: Parameters<typeof tech>) => ({ ...tech(...args), naval: true })

const defs = {
  // --- Militar (la marina va dentro, con `naval`) ---
  serviusPhalanx: tech('military', 0, 1, 3, [], { 'attack.infantry': 0.04, defense: 0.03 }, { units: ['phalanx'] }),
  celeres: tech('military', 0, 0.8, 2, [], { 'attack.cavalry': 0.05, scouting: 0.03 }),
  manipularLegion: tech('military', 1, 1.4, 3, ['serviusPhalanx'], { 'attack.infantry': 0.05, morale: 2 },
    { units: ['hastatus', 'princeps', 'triarius'] }),
  pilum: tech('military', 1, 1, 3, ['manipularLegion'], { 'attack.infantry': 0.04, 'attack.ranged': 0.02 }),
  equites: tech('military', 1, 1, 3, ['celeres'], { 'attack.cavalry': 0.05 }, { units: ['eques'] }),
  velites: tech('military', 2, 1, 2, [], { 'attack.ranged': 0.05 }, { units: ['velites'] }),
  ramMachines: tech('military', 1, 1, 2, ['serviusPhalanx'], { 'attack.siege': 0.06 }, { units: ['ram'] }),
  gladiusHispaniensis: tech('military', 2, 1.2, 3, ['pilum'], { 'attack.infantry': 0.05, recruitCost: -0.02 }),
  exploratores: tech('military', 2, 1, 3, [], { scouting: 0.1 }, { tactics: ['nightAssault'] }),
  siegeEngines: tech('military', 2, 1.3, 3, ['ramMachines'], { 'attack.siege': 0.06 },
    { units: ['ballista', 'siegeTower'], tactics: ['starvationSiege'], buildings: ['siegeWorkshop'] }),
  cretanArchers: tech('military', 2, 0.9, 2, ['velites'], { 'attack.ranged': 0.05 }, { units: ['cretanArcher'] }),
  numidianCavalry: tech('military', 2, 1, 2, ['equites'], { 'attack.cavalry': 0.04, scouting: 0.04 }, { units: ['numidianCavalry'] }),
  marianReforms: tech('military', 3, 2, 3, ['gladiusHispaniensis'], { 'attack.infantry': 0.05, armySize: 0.06, upkeep: -0.03 }, { units: ['legionary'] }),
  cohorts: tech('military', 3, 1.5, 3, ['marianReforms'], { defense: 0.04, morale: 2 }, { tactics: ['feignedRetreat'] }),
  gallicAuxiliaries: tech('military', 3, 1, 2, ['equites'], { 'attack.cavalry': 0.05 }, { units: ['gallicCavalry'], tactics: ['encirclement'] }),
  sagittarii: tech('military', 3, 1, 2, ['cretanArchers'], { 'attack.ranged': 0.05 }, { units: ['sagittarius'] }),
  scorpionOnager: tech('military', 3, 1.2, 2, ['siegeEngines'], { 'attack.siege': 0.06 }, { units: ['scorpio', 'onager'] }),
  castraPermanentia: tech('military', 4, 1.5, 3, ['cohorts'], { defense: 0.04, upkeep: -0.03, morale: 2 }, { buildings: ['castrum'] }),
  praetorians: tech('military', 4, 1.3, 2, ['cohorts'], { loyalty: 3, defense: 0.02 }, { units: ['praetorian'], buildings: ['praetorianCamp'] }),
  auxiliaryArchers: tech('military', 4, 1, 2, ['sagittarii'], { 'attack.ranged': 0.05 }, { units: ['syrianArcher'] }),
  auxiliaryAlae: tech('military', 4, 1, 2, ['gallicAuxiliaries'], { 'attack.cavalry': 0.04 }, { units: ['ala'] }),
  vexillations: tech('military', 5, 1.5, 3, ['castraPermanentia'], { armySize: 0.05, morale: 2 }, { units: ['vexillatio'] }),
  mobileCavalry: tech('military', 5, 1.4, 3, ['auxiliaryAlae'], { 'attack.cavalry': 0.06 }, { units: ['mountedArcher'] }),
  comitatenses: tech('military', 6, 1.8, 3, ['vexillations'], { 'attack.infantry': 0.05, defense: 0.04 }, { units: ['comitatensis', 'limitaneus'] }),
  limes: tech('military', 6, 1.5, 3, ['castraPermanentia'], { cityDefense: 0.08, defense: 0.03 }),
  cataphracts: tech('military', 6, 1.5, 3, ['mobileCavalry'], { 'attack.cavalry': 0.06 }, { units: ['cataphract', 'clibanarius'] }),
  foederati: tech('military', 6, 1.2, 2, ['auxiliaryArchers'], { diplomacy: 0.04, armySize: 0.04 }, { units: ['foederatus'] }),
  quinquereme: naval('military', 2, 1.3, 3, ['ports'], { 'attack.naval': 0.06 }, { units: ['trireme', 'quinquereme'], buildings: ['shipyard'] }),
  corvus: naval('military', 2, 1, 2, ['quinquereme'], { 'attack.naval': 0.08 }),
  liburnians: naval('military', 3, 1.2, 3, ['quinquereme'], { 'attack.naval': 0.05, scouting: 0.02 }, { units: ['liburna'] }),
  classisMisenensis: naval('military', 4, 1.5, 3, ['liburnians'], { 'attack.naval': 0.05, defense: 0.02, tradeRisk: -0.05 }),

  // --- Economía ---
  ploughing: tech('economy', 0, 0.8, 3, [], { 'production.wheat': 0.04 }),
  timberFelling: tech('economy', 0, 0.8, 3, [], { 'production.wood': 0.05 }),
  granaries: tech('economy', 0, 0.7, 3, [], { storage: 0.05 }),
  cropRotation: tech('economy', 1, 1, 3, ['ploughing'], { 'production.wheat': 0.06 }),
  bronzeCoinage: tech('economy', 1, 1, 2, [], { 'production.coins': 0.05, taxes: 0.03 }),
  ironSmelting: tech('economy', 1, 1, 3, ['timberFelling'], { 'production.iron': 0.06 }, { buildings: ['mine'] }),
  horrea: tech('economy', 1, 0.9, 3, ['granaries'], { storage: 0.06 }),
  silverDenarius: tech('economy', 2, 1.4, 3, ['bronzeCoinage'], { taxes: 0.05, 'production.coins': 0.04 }),
  villae: tech('economy', 2, 1.2, 3, ['cropRotation'], { 'production.wheat': 0.06, storage: 0.04 }),
  collegia: tech('economy', 3, 1.3, 3, ['villae'], { 'production.coins': 0.04, 'production.wood': 0.03, taxes: 0.03 }),
  argentarii: tech('economy', 3, 1.4, 3, ['silverDenarius'], { taxes: 0.05, tradeIncome: 0.03 }, { buildings: ['mint'] }),
  annona: tech('economy', 3, 1.3, 2, ['villae'], { happiness: 2, 'production.wheat': 0.03 }, { laws: ['freeGrain'] }),
  deepMining: tech('economy', 3, 1.2, 3, ['ironSmelting'], { 'production.iron': 0.06, 'production.stone': 0.04 }),
  waterMills: tech('economy', 4, 1.2, 3, ['villae'], { 'production.wheat': 0.05, 'production.wood': 0.03 }),
  aurelianReform: tech('economy', 5, 1.4, 2, ['argentarii'], { inflation: -0.08, taxes: 0.03 }),
  priceEdict: tech('economy', 6, 1.6, 1, ['aurelianReform'], { inflation: -0.15, upkeep: -0.05 }, { laws: ['priceEdict'] }),
  solidus: tech('economy', 6, 1.4, 2, ['aurelianReform'], { inflation: -0.05, taxes: 0.04 }),

  // --- Comercio ---
  nundinae: tech('trade', 0, 1, 3, [], { tradeIncome: 0.05, 'production.coins': 0.03 }, { buildings: ['market'] }),
  roads: tech('trade', 1, 1.2, 3, ['nundinae'], { tradeCapacity: 2, tradeRisk: -0.03, scouting: 0.03 }),
  viticulture: tech('trade', 2, 1, 2, ['nundinae'], { tradeIncome: 0.04, happiness: 1 }),
  ports: tech('trade', 2, 1.3, 3, ['roads'], { tradeCapacity: 2, tradeIncome: 0.04 }, { buildings: ['port', 'lighthouse'] }),
  seaRoutes: tech('trade', 2, 1.3, 3, ['ports'], { tradeIncome: 0.05, tradeRisk: -0.04 }),
  portoria: tech('trade', 3, 1.2, 3, ['roads'], { tradeIncome: 0.05, taxes: 0.02 }),
  publicani: tech('trade', 3, 1.3, 3, ['portoria'], { tradeIncome: 0.06, taxes: 0.03 }),
  silkRoad: tech('trade', 4, 1.6, 3, ['seaRoutes', 'publicani'], { tradeIncome: 0.06, tradeCapacity: 2 }),
  indiaTrade: tech('trade', 4, 1.3, 3, ['seaRoutes'], { tradeIncome: 0.05, tradeCapacity: 2 }),
  cursusPublicus: tech('trade', 4, 1.1, 2, ['roads'], { scouting: 0.05, tradeRisk: -0.03, diplomacy: 0.02 }),
  convoyEscort: tech('trade', 4, 1.2, 3, ['classisMisenensis'], { tradeRisk: -0.06 }),

  // --- Ingeniería ---
  palisade: tech('engineering', 0, 0.8, 3, [], { cityDefense: 0.06 }),
  cloacaMaxima: tech('engineering', 0, 1, 2, [], { plague: -0.08, happiness: 1 }),
  stoneWall: tech('engineering', 1, 1.2, 3, ['palisade'], { cityDefense: 0.08, defense: 0.03 }),
  aqueducts: tech('engineering', 1, 1.3, 3, ['cloacaMaxima'], { growth: 0.03, happiness: 1 }, { buildings: ['aqueduct'] }),
  surveying: tech('engineering', 1, 1, 2, [], { builders: 1, buildTime: -0.03 }),
  romanConcrete: tech('engineering', 2, 1.4, 3, ['stoneWall', 'surveying'], { buildTime: -0.05, storage: 0.03 }, { buildings: ['basilica'] }),
  vaultAndDome: tech('engineering', 3, 1.4, 3, ['romanConcrete'], { culture: 0.05, buildTime: -0.03 }),
  cranes: tech('engineering', 3, 1.2, 2, ['romanConcrete'], { builders: 1, buildTime: -0.05 }),
  hypocaust: tech('engineering', 4, 1.3, 3, ['vaultAndDome'], { happiness: 1, plague: -0.04 }, { buildings: ['baths'] }),
  amphitheaterBuilding: tech('engineering', 4, 1.2, 2, ['vaultAndDome'], { culture: 0.04, happiness: 1 }, { buildings: ['amphitheater', 'circus'] }),
  aurelianWalls: tech('engineering', 5, 1.6, 3, ['stoneWall', 'romanConcrete'], { cityDefense: 0.1, defense: 0.03 }),
  fortifiedCities: tech('engineering', 6, 1.4, 3, ['aurelianWalls'], { cityDefense: 0.1, loyalty: 1 }),

  // --- Civil y política ---
  elderSenate: tech('civic', 0, 1, 3, [], { influence: 1, loyalty: 1 }, { buildings: ['curia'] }),
  servianCensus: tech('civic', 0, 1, 3, [], { taxes: 0.04 }),
  twelveTables: tech('civic', 1, 1.2, 2, ['elderSenate'], { happiness: 2, loyalty: 1 }, { laws: ['twelveTables'] }),
  plebTribunate: tech('civic', 1, 1.1, 3, ['twelveTables'], { happiness: 2, influence: 1 }, { laws: ['lexHortensia'] }),
  liciniaSextiae: tech('civic', 1, 1, 2, ['plebTribunate'], { happiness: 2, 'production.wheat': 0.02 }, { laws: ['liciniaSextiae'] }),
  cursusHonorum: tech('civic', 2, 1.2, 3, ['plebTribunate'], { influence: 2, diplomacy: 0.03 }),
  provincialAdministration: tech('civic', 2, 1.3, 3, ['cursusHonorum'], { loyalty: 2, taxes: 0.03 }),
  agrarianReform: tech('civic', 3, 1.1, 2, ['liciniaSextiae'], { happiness: 2, 'production.wheat': 0.03 }, { laws: ['lexAgraria'] }),
  italicCitizenship: tech('civic', 3, 1.4, 2, ['cursusHonorum'], { armySize: 0.06, loyalty: 2, growth: 0.02 }, { laws: ['italicCitizenship'] }),
  municipalCharters: tech('civic', 3, 1.2, 3, ['provincialAdministration'], { loyalty: 2, taxes: 0.03 }),
  principate: tech('civic', 4, 1.6, 2, ['italicCitizenship'], { influence: 3, loyalty: 2 }),
  constitutioAntoniniana: tech('civic', 4, 1.5, 1, ['principate', 'municipalCharters'], { taxes: 0.06, loyalty: 3 }, { laws: ['antonineCitizenship'] }),
  crisisAdministration: tech('civic', 5, 1.2, 2, ['constitutioAntoniniana'], { loyalty: 2, happiness: 1 }),
  imperialBureaucracy: tech('civic', 6, 1.6, 3, ['constitutioAntoniniana'], { taxes: 0.05, loyalty: 2, influence: 2 }),
  tetrarchy: tech('civic', 6, 1.3, 2, ['imperialBureaucracy'], { loyalty: 3, cityDefense: 0.04 }, { laws: ['tetrarchy'] }),

  // --- Religión y cultura ---
  collegeOfPontiffs: tech('religion', 0, 1, 3, [], { happiness: 1, culture: 0.04 }, { buildings: ['temple'] }),
  auguries: tech('religion', 0, 0.9, 3, [], { morale: 1, diplomacy: 0.02 }),
  vesta: tech('religion', 0, 1, 2, ['collegeOfPontiffs'], { happiness: 2, plague: -0.04 }),
  romanGames: tech('religion', 1, 1.1, 3, ['collegeOfPontiffs'], { happiness: 2, culture: 0.04 }),
  greekLearning: tech('religion', 1, 1, 3, [], { research: 0.06 }, { buildings: ['academy'] }),
  libraries: tech('religion', 2, 1.2, 3, ['greekLearning'], { research: 0.06, culture: 0.04 }, { buildings: ['library'] }),
  greekCults: tech('religion', 2, 1, 2, ['romanGames'], { plague: -0.06, culture: 0.03 }),
  stoneTheater: tech('religion', 3, 1.3, 3, ['romanGames'], { happiness: 2, culture: 0.05 }, { buildings: ['theater'] }),
  imperialCult: tech('religion', 4, 1.4, 3, ['stoneTheater'], { loyalty: 2, influence: 1, culture: 0.04 }, { buildings: ['imperialTemple'] }),
  stoicism: tech('religion', 4, 1.1, 3, ['libraries'], { happiness: 1, research: 0.04 }),
  solInvictus: tech('religion', 5, 1.2, 2, ['imperialCult'], { morale: 2, loyalty: 1 }),
  christianity: tech('religion', 6, 1.8, 3, ['greekCults'], { happiness: 2, loyalty: 1, culture: 0.05 },
    { buildings: ['christianBasilica'], laws: ['edictOfMilan'] }),
  councils: tech('religion', 6, 1.2, 2, ['christianity'], { loyalty: 2, influence: 1 }),
} satisfies Record<string, Omit<TechData, 'id'>>

export type TechId = keyof typeof defs

/**
 * Año histórico a partir del cual se puede investigar, cuando es posterior al inicio de su época (a. C. en negativo).
 * Fechas de referencia de uso común; las marcadas [VALIDAR] son aproximadas o de tradición y no están contrastadas.
 */
export const techFrom: Partial<Record<TechId, number>> = {
  serviusPhalanx: -578, servianCensus: -578, // reinado de Servio Tulio, según la tradición (docs/FONTS-JUGABILITAT.md)
  twelveTables: -450, // Ley de las XII Tablas
  plebTribunate: -494, // primera secesión de la plebe
  liciniaSextiae: -367, // leyes Licinias-Sextias
  stoneWall: -378, // muralla serviana en piedra (Oxford)
  roads: -312, aqueducts: -312, // vía Apia y acueducto Apia
  manipularLegion: -340, // s. IV a. C., turno de diseño (docs/REVISIO-HISTORICA-REFINAR.md)
  velites: velitesFrom, // Livio 26.4 (Capua); hito de juego
  silverDenarius: -211, // primer denario
  gladiusHispaniensis: -218, // guerras púnicas [VALIDAR]
  cursusHonorum: -180, // ley Villia annalis (Oxford)
  romanConcrete: -200, // opus caementicium, s. II a. C. [VALIDAR]
  libraries: -167, // biblioteca de Perseo traída a Roma
  marianReforms: -107, cohorts: -107, // reformas de Mario
  annona: -123, // ley frumentaria de Cayo Graco
  numidianCavalry: -206,
  italicCitizenship: citizenshipYear, // guerra social y ley Julia
  constitutioAntoniniana: 212, // edicto de Caracalla
  aurelianWalls: 271, // muralla aureliana
  mobileCavalry: 260, vexillations: 260, // ejército móvil de Galieno [VALIDAR]
  aurelianReform: 274, solInvictus: 274, // reformas de Aureliano
  imperialBureaucracy: 284, cataphracts: 284, limes: 284, fortifiedCities: 284,
  tetrarchy: 293, comitatenses: 300, // tetrarquía documentada, [VALIDAR] año exacto del ejército móvil
  priceEdict: 301, solidus: 309,
  christianity: 313, // edicto de Milán
  councils: 325, // concilio de Nicea
  foederati: 382, // tratado con los godos (Oxford)
}
/** Año a partir del cual puede investigarse la tecnología. */
export const techFromYear = (id: TechId): number => techFrom[id] ?? eras[techs[id].era]
/** Antelación (años) con la que una tecnología futura se deja ver, bloqueada, en la Academia. */
export const techTeaserYears = 60
export const techs = Object.fromEntries(
  Object.entries(defs).map(([id, data]) => [id, { id, ...data }]),
) as Record<TechId, TechData>
export const techIds = Object.keys(techs) as TechId[]

/** Todos los ids de desbloqueo referenciados por las tecnologías, para que el motor los reconcilie. */
export const unlockIds = {
  buildings: [
    'temple', 'curia', 'academy', 'library', 'aqueduct', 'market', 'port', 'lighthouse', 'shipyard', 'siegeWorkshop',
    'mine', 'mint', 'basilica', 'theater', 'baths', 'amphitheater', 'circus', 'castrum', 'praetorianCamp',
    'imperialTemple', 'christianBasilica',
  ],
  units: [
    'phalanx', 'hastatus', 'princeps', 'triarius', 'eques', 'velites', 'ram', 'ballista', 'siegeTower', 'cretanArcher',
    'numidianCavalry', 'legionary', 'gallicCavalry', 'sagittarius', 'scorpio', 'onager', 'praetorian', 'syrianArcher',
    'ala', 'vexillatio', 'mountedArcher', 'comitatensis', 'limitaneus', 'cataphract', 'clibanarius', 'foederatus',
    'trireme', 'quinquereme', 'liburna',
  ],
  tactics: ['nightAssault', 'starvationSiege', 'feignedRetreat', 'encirclement'],
  laws: [
    'twelveTables', 'lexHortensia', 'liciniaSextiae', 'lexAgraria', 'italicCitizenship', 'freeGrain',
    'antonineCitizenship', 'priceEdict', 'tetrarchy', 'edictOfMilan',
  ],
} as const satisfies Record<keyof Unlocks, readonly string[]>

/* Las tácticas base (testudo, triplex acies, flanqueo de caballería, abordaje, embestida, maniobra) están disponibles desde el principio:
 * la Academia solo desbloquea las avanzadas, para no anunciar lo que ya se tiene. */
/**
 * Ids que usa el sistema de ejército (units.ts / tactics.ts) y la tecnología de la Academia que los concede.
 * El ejército pregunta por «military.maniple»; la Academia lo da al completar «manipularLegion».
 */
export const armyTechAliases: Readonly<Record<string, TechId>> = {
  'military.maniple': 'manipularLegion',
  'military.veteranManiple': 'gladiusHispaniensis',
  'military.marianReform': 'marianReforms',
  'military.praetorians': 'praetorians',
  'military.cretanArchers': 'cretanArchers',
  'military.syrianArchers': 'auxiliaryArchers',
  'military.gallienusCavalry': 'mobileCavalry',
  'military.horseArchers': 'mobileCavalry',
  'military.cataphracts': 'cataphracts',
  'siege.ram': 'ramMachines',
  'siege.ballista': 'siegeEngines',
  'siege.tower': 'siegeEngines',
  'siege.circumvallation': 'siegeEngines',
  'siege.scorpion': 'scorpionOnager',
  'siege.onager': 'scorpionOnager',
  'naval.shipbuilding': 'quinquereme',
  'naval.corvus': 'corvus',
  'naval.liburna': 'liburnians',
  'tactics.feignedRetreat': 'cohorts',
  'tactics.nightAssault': 'exploratores',
  'tactics.encirclement': 'gallicAuxiliaries',
  'diplomacy.foederati': 'foederati',
  'diplomacy.numidianAlliance': 'numidianCavalry',
}
