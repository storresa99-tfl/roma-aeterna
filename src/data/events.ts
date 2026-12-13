// Esdeveniments históricos (§14.2) y aleatorios (§14.3). Solo mecánica: los textos están en text-world.ts (eventText).
// Las cantidades de `stock` están en «unidades base» y se multiplican por `eraScale[época]` al aplicarlas.
// Fechas: solo las de DISSENY §20 / §14.2. Lo legendario va marcado `legend` (el juego lo muestra «según la tradición»).
import { nightEntries } from './events-night'
import { nightThreats } from './threats-night'
import type { Era, FactionId, GoodId, Mods, RegionId } from '../game/contracts'
import type { Resource, Stock } from './rules'

export const eventRules = {
  /** Años entre dos aleatorios: 3 o 4 (§14.3). */
  randomGap: [3, 4] as const,
  /** Máximo de decisiones históricas nuevas por año; el resto espera dentro de su `window`. */
  maxChoicesPerYear: 2,
  defaultWindow: 3,
  eraScale: [1, 2, 4, 8, 14, 18, 22] as readonly number[],
  logSize: 120,
  randomRepeatYears: 15,
  reserveCostShare: 0.06,
  maximumCostFactor: 3,
} as const

export type SpawnSpec = { faction: FactionId; name?: string; strength: number; at: RegionId; target?: RegionId }
export type PriceShock = { pct: number; years: number }
/** Consecuencias en datos. Las aplica el motor; world.ts aplica `spawn`, `conquer`, `release` y `dismiss`. */
export type Effects = {
  stock?: Partial<Stock>
  happiness?: number
  influence?: number
  /** Fracción de la población: −0.05 = −5 %. */
  people?: number
  /** Fracción de las tropas: −0.1 = se pierde el 10 %. */
  army?: number
  mods?: readonly { mods: Mods; years: number }[]
  prices?: Partial<Record<Resource | GoodId, PriceShock>>
  spawn?: readonly SpawnSpec[]
  conquer?: readonly RegionId[]
  release?: readonly RegionId[]
  dismiss?: readonly FactionId[]
  unlock?: readonly string[]
}
/** Condición en datos. Todos los campos presentes deben cumplirse. */
export type Cond = {
  /** El jugador tiene todas estas regiones. */
  held?: readonly RegionId[]
  /** El jugador no tiene ninguna de estas regiones. */
  free?: readonly RegionId[]
  heldCount?: number
  flags?: readonly string[]
  noFlags?: readonly string[]
  minEra?: Era
  maxEra?: Era
  minYear?: number
  minPeople?: number
}
export type EventOption = { id: string; effects: Effects; followup?: { id: string; years: number } }
export type EventDef = {
  id: string
  kind: 'historic' | 'random'
  /** Tipo (aleatorios): nunca dos seguidos del mismo. */
  tag: string
  /** Año del esdeveniment histórico. */
  year: number
  window?: number
  /** Marca que el relato es tradición y no historia comprobada. */
  legend?: boolean
  /** Si no se cumple, el esdeveniment no ocurre (la historia ya cambió y no hay nada que contar). */
  when?: Cond
  /** Si se cumple, se aplica esta variante en lugar de la normal (texto `eventText[id].adapt`). */
  adapt?: { if: Cond; auto?: Effects }
  /** Efectos automáticos cuando no hay opciones. */
  auto?: Effects
  options: readonly EventOption[]
  weight?: number
}

const h = (id: string, year: number, def: Partial<EventDef> & { options?: readonly EventOption[] }): EventDef =>
  ({ id, kind: 'historic', tag: id, year, options: [], ...def })
const r = (id: string, def: Partial<EventDef> & { options?: readonly EventOption[] }, tag = id): EventDef =>
  ({ id, kind: 'random', tag, year: 0, weight: 1, options: [], ...def })
const o = (id: string, effects: Effects, followup?: EventOption['followup']): EventOption => ({ id, effects, followup })

export const historicEvents: readonly EventDef[] = [
  ...nightThreats,
  ...nightEntries.filter(item => item.event.kind === 'historic').map(item => item.event),
  // Época 1 · Monarquía (tradición)
  h('sabine-women', -750, { legend: true, when: { free: ['sabina'] }, adapt: { if: { held: ['sabina'] }, auto: { happiness: 3 } }, options: [
    o('reparation', { stock: { coins: -30, wheat: -40 }, happiness: 4, unlock: ['sabine-alliance'] }),
    o('keep', { happiness: 2, spawn: [{ faction: 'sabines', strength: 60, at: 'sabina', target: 'roma' }] })] }),
  h('alba-longa', -670, { legend: true, when: { free: ['latium'] }, adapt: { if: { held: ['latium'] }, auto: { happiness: 3 } }, options: [
    o('duel', { stock: { wheat: -20 }, happiness: 3 }),
    o('war', { stock: { wood: -20 }, spawn: [{ faction: 'latins', strength: 55, at: 'latium', target: 'roma' }] })] }),
  h('cloaca', -600, { legend: true, options: [
    o('build', { stock: { stone: -60, wood: -20 }, happiness: 3, mods: [{ mods: { plague: -0.3, happiness: 2 }, years: 60 }] }),
    o('postpone', {})] }),
  h('tarquin-exile', -509, { options: [
    o('republic', { happiness: 5, influence: 4, unlock: ['republic'] }),
    o('monarchy', { happiness: -6, unlock: ['monarchy-kept'], spawn: [{ faction: 'etruscans', strength: 110, at: 'veii', target: 'roma' }] })] }),
  // Época 2 · República primerenca
  h('plebs-secession', -494, { options: [
    o('tribunes', { happiness: 8, influence: -3, unlock: ['tribunes'] }),
    o('repress', { happiness: -10, influence: 3, army: -0.02 })] }),
  h('twelve-tables', -451, { options: [
    o('approve', { happiness: 6, influence: 2, unlock: ['xii-tablas'] }),
    o('delay', { happiness: -3 })] }),
  h('veii', -396, { when: { free: ['veii'] }, adapt: { if: { held: ['veii'] }, auto: { happiness: 4, stock: { coins: 40 } } }, options: [
    o('siege', { stock: { wheat: -80, wood: -40 }, army: -0.05, conquer: ['veii'], happiness: 4, unlock: ['veii-taken'] }),
    o('delay', {})] }),
  // Representación de las tradiciones sobre la paga y de la transición manipular. Turnos de diseño, véase docs/REVISIO-HISTORICA-REFINAR.md.
  h('camillus-pay', -405, { options: [
    o('pay', { stock: { coins: -32 }, unlock: ['military-pay'], mods: [{ mods: { morale: 4, upkeep: 0.06 }, years: 18 }] }),
    o('levy', { happiness: -2, influence: 2 }),
  ] }),
  h('manipular-reform', -340, { options: [
    o('reorganize', { stock: { iron: -20, wheat: -30 }, unlock: ['manipular-reform'], mods: [{ mods: { 'attack.infantry': 0.07, scouting: 0.04 }, years: 28 }] }),
    o('keep', { happiness: 1, mods: [{ mods: { defense: 0.055 }, years: 12 }] }),
  ] }),
  // Salustio, Guerra de Jugurta 86.2 (reclutamiento); la derrota de Arausio es un episodio aparte.
  h('marian-mules', -107, { options: [
    o('professional', { stock: { coins: -45, wheat: -25 }, unlock: ['marian-professionals'], mods: [{ mods: { armySize: 0.08, upkeep: -0.07 }, years: 25 }] }),
    o('seasonal', { influence: 2, happiness: 1 }),
  ] }),
  h('gaul-sack', -390, { when: { free: ['cisalpina'] }, adapt: { if: { held: ['cisalpina'] }, auto: { happiness: 3 } }, options: [
    o('ransom', { stock: { coins: -100 }, happiness: -8, influence: -2 }),
    o('resist', { happiness: -4, mods: [{ mods: { morale: 3 }, years: 5 }], spawn: [{ faction: 'gauls', name: 'Hueste de Breno', strength: 220, at: 'cisalpina', target: 'roma' }] })] }),
  h('caudine-forks', -321, { when: { free: ['samnium'] }, adapt: { if: { held: ['samnium'] }, auto: { happiness: 3 } }, options: [
    o('accept', { stock: { coins: -40 }, happiness: -8, influence: -3, unlock: ['caudine-treaty'] }),
    o('reject', { happiness: 2, mods: [{ mods: { morale: -3 }, years: 4 }], spawn: [{ faction: 'samnites', strength: 260, at: 'samnium' }] })] }),
  h('pyrrhus', -280, { when: { free: ['tarentum'] }, adapt: { if: { held: ['tarentum'] }, auto: { happiness: 4, unlock: ['pyrrhic-war'] } }, options: [
    o('fight', { stock: { wheat: -60 }, unlock: ['pyrrhic-war'], mods: [{ mods: { morale: 2 }, years: 5 }], spawn: [{ faction: 'epirus', name: 'Ejército de Pirro', strength: 350, at: 'tarentum' }] }),
    o('pact', { stock: { coins: -120 }, happiness: -5, unlock: ['pyrrhic-war'] })] }),
  h('pyrrhus-end', -275, { when: { flags: ['pyrrhic-war'] }, auto: { dismiss: ['epirus'], happiness: 4, stock: { coins: 60 } } }),
  // Época 3 · Guerras Púnicas
  h('punic-war-1', -264, { options: [
    o('sicily', { stock: { wheat: -60, wood: -50 }, unlock: ['punic-war-1'], spawn: [{ faction: 'carthage', strength: 450, at: 'sicilia' }] }),
    o('neutral', { happiness: -3, influence: -1 })] }),
  h('mylae', -260, { when: { flags: ['punic-war-1'] }, auto: { happiness: 4, mods: [{ mods: { 'attack.naval': 0.25, morale: 2 }, years: 10 }], unlock: ['corvus'] } }),
  h('punic-war-1-end', -241, { when: { flags: ['punic-war-1'] }, auto: { dismiss: ['carthage'], stock: { coins: 150 }, happiness: 4 } }),
  h('hannibal-alps', -218, { adapt: { if: { heldCount: 12 }, auto: { happiness: 3, unlock: ['hannibal-war'] } }, options: [
    o('legions', { stock: { wheat: -80, coins: -60 }, unlock: ['hannibal-war'], spawn: [{ faction: 'carthage', name: 'Ejército de Aníbal', strength: 480, at: 'cisalpina' }] }),
    o('wait', { happiness: -3, unlock: ['hannibal-war'], mods: [{ mods: { defense: 0.15 }, years: 5 }], spawn: [{ faction: 'carthage', name: 'Ejército de Aníbal', strength: 480, at: 'cisalpina' }] })] }),
  h('fabius', -217, { when: { flags: ['hannibal-war'] }, options: [
    o('attrition', { happiness: -3, influence: 2, mods: [{ mods: { defense: 0.1 }, years: 6 }] }),
    o('battle', { army: -0.03, mods: [{ mods: { 'attack.infantry': 0.1 }, years: 3 }] })] }),
  h('cannae', -216, { when: { flags: ['hannibal-war'] }, options: [
    o('levy', { army: -0.2, people: -0.03, happiness: -6, mods: [{ mods: { armySize: 0.1 }, years: 6 }] }),
    o('allies', { army: -0.2, stock: { coins: -100 }, influence: -2 })] }),
  h('zama', -202, { when: { flags: ['hannibal-war'] }, adapt: { if: { held: ['africa'] }, auto: { happiness: 5, dismiss: ['carthage'] } }, options: [
    o('africa', { stock: { wheat: -100, wood: -60 }, happiness: 4, spawn: [{ faction: 'carthage', strength: 500, at: 'africa' }] }),
    o('peace', { stock: { coins: 100 }, dismiss: ['carthage'], happiness: 3, influence: -1 })] }),
  h('carthage-corinth', -146, { adapt: { if: { held: ['africa'] }, auto: { happiness: 3, dismiss: ['carthage', 'macedon'] } }, options: [
    o('raze', { stock: { coins: 150 }, happiness: -2, influence: 2, dismiss: ['carthage', 'macedon'], unlock: ['razed'] }),
    o('spare', { happiness: 5, influence: -1, dismiss: ['carthage', 'macedon'] })] }),
  // Época 4 · República tardana
  h('gracchi', -133, { options: [
    o('reform', { happiness: 6, influence: -3, unlock: ['agrarian-reform'], mods: [{ mods: { growth: 0.05 }, years: 15 }] }),
    o('oppose', { happiness: -6, influence: 3 })] }),
  h('arausio', -105, { options: [
    o('marian', { stock: { coins: -80 }, happiness: -3, unlock: ['marian-levy', 'cimbri-war'], mods: [{ mods: { armySize: 0.15, recruitCost: -0.1 }, years: 15 }],
      spawn: [{ faction: 'germans', name: 'Cimbrios y teutones', strength: 700, at: 'narbonensis' }] }),
    o('traditional', { happiness: 1, army: -0.1, unlock: ['cimbri-war'], spawn: [{ faction: 'germans', name: 'Cimbrios y teutones', strength: 700, at: 'narbonensis' }] })] }),
  h('vercellae', -101, { when: { flags: ['cimbri-war'] }, auto: { dismiss: ['germans'], happiness: 5, stock: { coins: 120 }, mods: [{ mods: { morale: 2 }, years: 5 }] } }),
  h('social-war', -91, { options: [
    o('citizenship', { happiness: 4, influence: -4, unlock: ['citizenship-italics'] }),
    o('force', { happiness: -6, army: -0.08, spawn: [{ faction: 'samnites', strength: 380, at: 'samnium' }] })] }),
  h('spartacus', -73, { options: [
    o('legions', { stock: { coins: -80, wheat: -60 }, army: -0.04, happiness: 3, spawn: [{ faction: 'samnites', name: 'Rebeldes de Espartaco', strength: 240, at: 'campania' }] }),
    o('ignore', { stock: { wheat: -100 }, happiness: -6, spawn: [{ faction: 'samnites', name: 'Rebeldes de Espartaco', strength: 380, at: 'campania' }] })] }),
  h('lex-gabinia', -67, { adapt: { if: { held: ['cilicia'] }, auto: { happiness: 3, mods: [{ mods: { tradeRisk: -0.2 }, years: 15 }] } }, options: [
    o('command', { stock: { coins: -150 }, happiness: 4, dismiss: ['pirates'], release: ['cilicia'], unlock: ['lex-gabinia'], mods: [{ mods: { tradeRisk: -0.4 }, years: 20 }] }),
    o('refuse', { happiness: -3, mods: [{ mods: { tradeRisk: 0.2 }, years: 6 }] })] }),
  h('rubicon', -49, { options: [
    o('cross', { happiness: -8, influence: 4, army: -0.05, unlock: ['civil-war-caesar'] }),
    o('legal', { stock: { coins: -60 }, happiness: -2, influence: -2 })] }),
  h('ides-march', -44, { options: [
    o('avenge', { happiness: -4, influence: 2, army: -0.03 }),
    o('concord', { happiness: 2, influence: -2 })] }),
  h('actium', -31, { adapt: { if: { held: ['aegyptus'] }, auto: { happiness: 4, dismiss: ['ptolemies'] } }, options: [
    o('fleet', { stock: { wood: -80, coins: -80 }, happiness: 5, dismiss: ['ptolemies'], unlock: ['actium'], mods: [{ mods: { 'attack.naval': 0.15 }, years: 5 }] }),
    o('wait', { happiness: -2, influence: -1 })] }),
  // Época 5 · Alto Imperio
  h('teutoburg', 9, { when: { free: ['germania'] }, adapt: { if: { held: ['germania'] }, auto: { happiness: 3 } }, options: [
    o('rhine', { stock: { coins: -80, stone: -40 }, army: -0.1, happiness: -3, mods: [{ mods: { defense: 0.1 }, years: 15 }] }),
    o('punish', { stock: { coins: -100, wheat: -80 }, army: -0.08, spawn: [{ faction: 'germans', strength: 500, at: 'germania' }] })] }),
  h('fire-rome', 64, { options: [
    o('plan', { stock: { stone: -80, wood: -60, coins: -60 }, happiness: 3, mods: [{ mods: { plague: -0.1 }, years: 40 }] }),
    o('quick', { stock: { wood: -60, coins: -40 }, happiness: -3, people: -0.02 })] }),
  h('four-emperors', 69, { options: [
    o('legions', { happiness: -3, influence: 3 }),
    o('senate', { stock: { coins: -60 }, happiness: -5, influence: -1 })] }),
  h('vesuvius', 79, { options: [
    o('relief', { stock: { wheat: -100, coins: -60 }, happiness: 3 }),
    o('ignore', { happiness: -5, people: -0.01 })] }),
  h('trajan', 117, { adapt: { if: { heldCount: 30 }, auto: { happiness: 6, influence: 4, mods: [{ mods: { taxes: 0.08 }, years: 10 }] } },
    auto: { happiness: 4, influence: 2, mods: [{ mods: { taxes: 0.05 }, years: 10 }] } }),
  h('antonine-plague', 165, { window: 5, options: [
    o('quarantine', { stock: { coins: -80, wheat: -60 }, people: -0.04, happiness: -2 }),
    o('endure', { people: -0.09, happiness: -6 })] }),
  // Época 6 · Crisis del siglo III
  h('valerian', 260, { options: [
    o('defense', { stock: { coins: -120 }, happiness: -5, mods: [{ mods: { defense: 0.1 }, years: 15 }], spawn: [{ faction: 'sassanids', strength: 600, at: 'armenia' }] }),
    o('ransom', { stock: { coins: -200 }, happiness: -3, influence: -2 })] }),
  h('gallic-empire', 260, { when: { free: ['gallia'] }, adapt: { if: { held: ['gallia'] }, auto: { happiness: 3 } }, options: [
    o('reconquer', { stock: { wheat: -100, coins: -80 }, happiness: -3, spawn: [{ faction: 'gallicEmpire', strength: 600, at: 'gallia' }] }),
    o('tolerate', { happiness: -4, influence: -2, mods: [{ mods: { taxes: -0.05 }, years: 14 }] })] }),
  h('palmyra', 270, { when: { free: ['syria'] }, adapt: { if: { held: ['syria'] }, auto: { happiness: 3 } }, options: [
    o('march', { stock: { wheat: -80, coins: -80 }, spawn: [{ faction: 'palmyra', strength: 600, at: 'syria' }] }),
    o('tolerate', { happiness: -3, mods: [{ mods: { taxes: -0.04 }, years: 3 }] })] }),
  h('aurelian-walls', 271, { options: [
    o('build', { stock: { stone: -150, coins: -100 }, happiness: -2, mods: [{ mods: { cityDefense: 0.3 }, years: 200 }] }),
    o('skip', {})] }),
  h('palmyra-end', 273, { when: { free: ['syria'] }, auto: { dismiss: ['palmyra'], happiness: 4 } }),
  h('gallic-empire-end', 274, { when: { free: ['gallia'] }, auto: { dismiss: ['gallicEmpire'], happiness: 5 } }),
  // Época 7 · Bajo Imperio
  h('tetrarchy', 293, { options: [
    o('accept', { happiness: 2, influence: -3, mods: [{ mods: { loyalty: 5 }, years: 20 }] }),
    o('single', { happiness: -2, influence: 3, mods: [{ mods: { loyalty: -3 }, years: 20 }] })] }),
  h('price-edict', 301, { options: [
    o('decree', { happiness: 2, mods: [{ mods: { inflation: -0.2, tradeIncome: -0.1 }, years: 15 }] }),
    o('free', {})] }),
  h('milvian-bridge', 312, { options: [
    o('adopt', { happiness: 2, influence: 2, unlock: ['christian-sign'] }),
    o('traditional', { happiness: -1, influence: 1 })] }),
  h('edict-milan', 313, { auto: { happiness: 3, unlock: ['edict-milan'] } }),
  h('constantinople', 330, { options: [
    o('found', { stock: { stone: -150, coins: -150 }, influence: -3, unlock: ['constantinople'], mods: [{ mods: { culture: 0.08 }, years: 100 }] }),
    o('keep', { happiness: 3, influence: 2 })] }),
  h('adrianople', 378, { options: [
    o('fight', { army: -0.08, spawn: [{ faction: 'goths', strength: 800, at: 'thracia' }] }),
    o('tribute', { stock: { coins: -250 }, happiness: -4, influence: -2 })] }),
  h('division', 395, { auto: { happiness: -4, influence: -2, unlock: ['division-395'] } }),
  h('alaric', 410, { options: [
    o('ransom', { stock: { coins: -300 }, happiness: -6, influence: -3 }),
    o('gates', { happiness: -3, spawn: [{ faction: 'goths', name: 'Hueste de Alarico', strength: 800, at: 'latium' }] })] }),
  h('catalaunian', 451, { options: [
    o('aetius', { stock: { coins: -200, wheat: -100 }, happiness: 4, dismiss: ['huns'], unlock: ['catalaunian'], mods: [{ mods: { morale: 3 }, years: 5 }] }),
    o('stay', { happiness: -4, spawn: [{ faction: 'huns', name: 'Hueste de Atila', strength: 1000, at: 'gallia' }] })] }),
  h('vandal-sack', 455, { options: [
    o('negotiate', { stock: { coins: -250 }, happiness: -5, influence: -2 }),
    o('resist', { happiness: -3, spawn: [{ faction: 'vandals', strength: 800, at: 'sardinia' }] })] }),
  h('romulus-augustulus', 476, { adapt: { if: { heldCount: 8 }, auto: { happiness: 6, influence: 3, unlock: ['empire-holds'] } }, auto: { happiness: -10, unlock: ['end-476'] } }),
]

export const followupEvents: readonly EventDef[] = [
  ...nightEntries.filter(item => item.followupOnly).map(item => item.event),
  r('fire-watch', { options: [
    o('found', { stock: { coins: -75 }, mods: [{ mods: { upkeep: -0.12, happiness: 2 }, years: 15 }] }),
    o('volunteers', { mods: [{ mods: { happiness: -2 }, years: 6 }] }),
  ] }),
  r('river-banks', { options: [
    o('reinforce', { stock: { coins: -65, stone: -25 }, mods: [{ mods: { growth: 0.1, 'production.wheat': 0.1 }, years: 12 }] }),
    o('repair', { mods: [{ mods: { 'production.wheat': -0.1 }, years: 5 }] }),
  ] }),
]

export const randomEvents: readonly EventDef[] = [
  ...nightEntries.filter(item => item.event.kind === 'random' && !item.followupOnly).map(item => item.event),
  r('plague', { options: [
    o('isolate', { stock: { coins: -30 }, people: -0.03, happiness: -2 }),
    o('pray', { people: -0.08, happiness: -5 })] }),
  r('fire', { options: [
    o('rebuild', { stock: { wood: -40, stone: -20 }, happiness: -1, mods: [{ mods: { upkeep: -0.07 }, years: 8 }] },
      { id: 'fire-watch', years: 3 }),
    o('leave', { stock: { wood: -20 }, people: -0.01, happiness: -6, mods: [{ mods: { upkeep: 0.1 }, years: 8 }] },
      { id: 'fire-watch', years: 3 })] }),
  r('flood', { options: [
    o('evacuate', { stock: { wheat: -30, coins: -20 }, happiness: -1 }, { id: 'river-banks', years: 2 }),
    o('wait', { stock: { wheat: -70, wood: -30 }, happiness: -3 }, { id: 'river-banks', years: 2 })] }),
  r('harvest-good', { auto: { stock: { wheat: 80 }, happiness: 2, prices: { wheat: { pct: -0.2, years: 2 } } } }, 'harvest'),
  r('drought', { options: [
    o('granaries', { stock: { wheat: -60 }, happiness: -1, prices: { wheat: { pct: 0.3, years: 3 } } }),
    o('import', { stock: { coins: -60 }, prices: { wheat: { pct: 0.3, years: 3 } } })] }, 'harvest'),
  r('prodigy', { options: [
    o('augurs', { stock: { coins: -20 }, happiness: 3 }),
    o('dismiss', { happiness: -2 })] }),
  r('embassy', { options: [
    o('welcome', { stock: { coins: -40 }, happiness: 1, mods: [{ mods: { diplomacy: 0.1 }, years: 5 }] }),
    o('refuse', { mods: [{ mods: { diplomacy: -0.05 }, years: 3 }] })] }),
  r('scandal', { options: [
    o('prosecute', { influence: -3, happiness: 3 }),
    o('cover', { influence: 3, happiness: -4 })] }),
  r('pirates', { when: { minEra: 1 }, options: [
    o('patrol', { stock: { wood: -40, coins: -30 }, mods: [{ mods: { tradeRisk: -0.1 }, years: 5 }] }),
    o('ransom', { stock: { coins: -70 }, mods: [{ mods: { tradeRisk: 0.1 }, years: 3 }] })] }),
  r('mine', { options: [
    o('exploit', { stock: { coins: -50 }, mods: [{ mods: { ironIncome: 6 }, years: 20 }] }),
    o('sell', { stock: { coins: 80 } })] }),
  r('strike', { when: { minYear: -493 }, options: [
    o('concede', { stock: { wheat: -40 }, happiness: 4, influence: -1 }),
    o('repress', { happiness: -6, influence: 2 })] }),
  r('vestal', { options: [
    o('trial', { happiness: -1, influence: 2 }),
    o('absolve', { happiness: 2, influence: -2 })] }),
  r('philosopher', { when: { minEra: 2 }, options: [
    o('welcome', { stock: { coins: -30 }, mods: [{ mods: { research: 0.05, culture: 0.05 }, years: 10 }] }),
    o('ignore', {})] }),
]

export const allEvents: readonly EventDef[] = [...historicEvents, ...randomEvents, ...followupEvents]
export const eventById = (id: string) => allEvents.find(e => e.id === id)
