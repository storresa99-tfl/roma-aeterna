// Campaña (hitos por época y cadenas de transición). Solo mecánica: los textos están en text-campaign.ts.
// Los hitos se evalúan con `CampaignFacts` (lo que el sistema lee del estado); las cadenas usan los `Effects` de los esdeveniments.
import type { Era, RegionId } from '../game/contracts'
import type { Stock } from './rules'
import type { Effects } from './events'

/** Hechos del estado que miden los hitos. */
export type CampaignFacts = {
  year: number
  era: Era
  held: ReadonlySet<RegionId>
  people: number
  glory: number
  influence: number
  coins: number
  happiness: number
  buildings: number
  /** Nivel más alto de un tipo de edificio (0 si no hay ninguno). */
  level: (kind: string) => number
  flags: ReadonlySet<string>
  culture: number
  wins: number
}
export type Reward = { glory?: number; influence?: number; stock?: Partial<Stock> }
export type GoalDef = {
  id: string
  /** Época en la que se propone (se puede cumplir después). */
  era: Era
  target: number
  /** Avance actual: llega a `target` cuando se cumple. */
  value: (f: CampaignFacts) => number
  reward: Reward
}

const count = (f: CampaignFacts, ids: readonly RegionId[]) => ids.filter(id => f.held.has(id)).length
const flag = (f: CampaignFacts, ...ids: string[]) => (ids.some(id => f.flags.has(id)) ? 1 : 0)
const span = (f: CampaignFacts, from: number, to: number) => Math.max(0, Math.min(to - from, f.year - from))
const goal = (id: string, era: Era, target: number, value: GoalDef['value'], reward: Reward): GoalDef => ({ id, era, target, value, reward })

const italy: readonly RegionId[] = ['latium', 'sabina', 'veii', 'etruria', 'umbria', 'picenum', 'samnium', 'campania', 'apulia', 'lucania', 'bruttium', 'tarentum', 'cisalpina', 'liguria']

export const goals: readonly GoalDef[] = [
  // Monarquía
  goal('found-city', 0, 10, f => f.buildings, { glory: 4, stock: { coins: 60 } }),
  goal('unify-latium', 0, 2, f => count(f, ['latium', 'sabina']), { glory: 8, influence: 2, stock: { wheat: 80 } }),
  goal('five-hundred', 0, 500, f => f.people, { glory: 4, stock: { wheat: 100 } }),
  goal('forum-two', 0, 2, f => f.level('forum'), { glory: 3, influence: 1, stock: { stone: 60 } }),
  // República temprana
  goal('expel-kings', 1, 1, f => flag(f, 'republic'), { glory: 8, influence: 3 }),
  goal('conquer-veii', 1, 1, f => count(f, ['veii']), { glory: 10, stock: { coins: 120, stone: 80 } }),
  goal('give-laws', 1, 1, f => flag(f, 'xii-tablas', 'tribunes'), { glory: 5, influence: 3 }),
  goal('central-italy', 1, 8, f => f.held.size, { glory: 12, influence: 2, stock: { coins: 150 } }),
  goal('whole-italy', 1, 14, f => count(f, italy), { glory: 25, influence: 4, stock: { coins: 300, iron: 60 } }),
  // Guerras púnicas
  goal('sicily', 2, 1, f => count(f, ['sicilia']), { glory: 12, stock: { wheat: 200, coins: 150 } }),
  goal('survive-hannibal', 2, 17, f => (f.flags.has('hannibal-war') ? span(f, -218, -201) : 0), { glory: 15, influence: 3 }),
  goal('defeat-carthage', 2, 1, f => count(f, ['africa']), { glory: 25, influence: 4, stock: { coins: 400 } }),
  goal('hispania', 2, 2, f => count(f, ['citerior', 'ulterior']), { glory: 14, stock: { iron: 120, coins: 200 } }),
  goal('greece', 2, 2, f => count(f, ['macedonia', 'achaea']), { glory: 14, influence: 2, stock: { coins: 250 } }),
  // República tardía
  goal('mare-nostrum', 3, 20, f => f.held.size, { glory: 20, influence: 3, stock: { coins: 500 } }),
  goal('civil-peace', 3, 1, f => flag(f, 'civil-wars-over'), { glory: 12, influence: 4 }),
  goal('conquer-gaul', 3, 2, f => count(f, ['gallia', 'narbonensis']), { glory: 18, stock: { wheat: 300, coins: 400 } }),
  goal('egypt', 3, 1, f => count(f, ['aegyptus']), { glory: 18, stock: { wheat: 400, coins: 400 } }),
  // Alto Imperio
  goal('new-regime', 4, 1, f => flag(f, 'principate', 'republic-restored'), { glory: 10, influence: 3 }),
  goal('pax-romana', 4, 127, f => span(f, -27, 100), { glory: 20, influence: 3, stock: { coins: 600 } }),
  goal('max-extent', 4, 30, f => f.held.size, { glory: 30, influence: 5, stock: { coins: 800 } }),
  goal('imperial-rome', 4, 5, f => f.level('forum'), { glory: 15, stock: { stone: 300, coins: 500 } }),
  // Crisis del siglo III
  goal('survive-crisis', 5, 49, f => span(f, 235, 284), { glory: 30, influence: 5, stock: { coins: 650 } }),
  goal('aurelian-walls', 5, 3, f => f.level('wall'), { glory: 12, stock: { stone: 300 } }),
  goal('keep-treasury', 5, 500, f => f.coins, { glory: 8, influence: 2 }),
  goal('reconquer-east-west', 5, 2, f => count(f, ['gallia', 'syria']), { glory: 20, influence: 3, stock: { coins: 600 } }),
  // Bajo Imperio
  goal('empire-decision', 6, 1, f => flag(f, 'dominate', 'principate-kept'), { glory: 8, influence: 2 }),
  goal('reunified', 6, 1, f => flag(f, 'reunified'), { glory: 15, influence: 3, stock: { coins: 600 } }),
  goal('eight-provinces', 6, 8, f => f.held.size, { glory: 20, influence: 3, stock: { coins: 800 } }),
  goal('hold-476', 6, 192, f => span(f, 284, 476), { glory: 50, influence: 5, stock: { coins: 800 } }),
]
export const goalById = (id: string) => goals.find(g => g.id === id)
export const goalsOfEra = (era: number) => goals.filter(g => g.era === era)

/* ───────────── Cadenas de transición de época ───────────── */

export type ChainEffects = Effects & { glory?: number }
export type ChainOption = {
  id: string
  effects: ChainEffects
  /** Marcas que deja la decisión (se guardan en la campaña y en las del Senado/esdeveniments). */
  flags?: readonly string[]
  /** Paso siguiente; sin él la cadena termina. */
  next?: string
}
export type ChainStep = {
  id: string
  /** Años de espera tras el paso anterior (o tras el inicio, en el primero). Se cuenta sin año 0, como `ord` de regions.ts. */
  after: number
  /** Solo si estas marcas están (o no) puestas. Sirve para las variantes del primer paso. */
  flags?: readonly string[]
  noFlags?: readonly string[]
  options: readonly ChainOption[]
}
export type Chain = {
  id: string
  /** Época a la que da paso la cadena (para el cartel). */
  era: Era
  /** Año desde el que puede empezar (ver `anyFlags`). */
  year: number
  /** Si se indica, empieza cuando haya alguna de estas marcas. */
  anyFlags?: readonly string[]
  /** Años de margen: pasado ese plazo sin condiciones, la cadena se descarta. */
  window: number
  /** Primeros pasos posibles; entra el primero cuyas condiciones se cumplen. */
  entry: readonly string[]
  steps: readonly ChainStep[]
}
const opt = (id: string, effects: ChainEffects, next?: string, flags?: readonly string[]): ChainOption => ({ id, effects, ...(next ? { next } : {}), ...(flags ? { flags } : {}) })

// Fechas de referencia y desplazamientos históricos [VALIDAR]; ver DECISIONES-NOCHE.md.
export const chains: readonly Chain[] = [
  {
    id: 'fall-of-monarchy', era: 1, year: -509, anyFlags: ['republic', 'monarchy-kept'], window: 40, entry: ['consuls', 'king-holds'],
    steps: [
      { id: 'consuls', after: 0, flags: ['republic'], options: [
        opt('two-consuls', { influence: 2, happiness: 2, glory: 3 }, 'porsena', ['consulate']),
        opt('dictator', { influence: -1, mods: [{ mods: { morale: 3 }, years: 6 }], glory: 2 }, 'porsena', ['dictatorship']),
      ] },
      { id: 'king-holds', after: 0, noFlags: ['republic'], options: [
        opt('reform', { stock: { coins: -40 }, happiness: 2, influence: 1, glory: 2 }, 'porsena', ['republic']),
        opt('harden', { happiness: -4, influence: 2 }, 'porsena'),
      ] },
      { id: 'porsena', after: 1, options: [
        opt('bridge', { army: -0.03, happiness: 3, glory: 8, mods: [{ mods: { morale: 2 }, years: 5 }] }, 'latin-league', ['bridge-held']),
        opt('tribute', { stock: { coins: -50, wheat: -40 }, happiness: -2, influence: 1 }, 'latin-league'),
      ] },
      { id: 'latin-league', after: 12, options: [
        opt('treaty', { stock: { coins: -25 }, influence: 2, happiness: 2, glory: 4, mods: [{ mods: { diplomacy: 0.1 }, years: 20 }] }, undefined, ['latin-treaty']),
        opt('war', { army: -0.04, happiness: -1, glory: 8 }, undefined, ['latin-war']),
      ] },
    ],
  },
  {
    id: 'civil-wars', era: 3, year: -88, window: 6, entry: ['sulla'],
    steps: [
      { id: 'sulla', after: 0, options: [
        opt('sulla', { influence: 3, happiness: -4, army: -0.02, glory: 4 }, 'triumvirate', ['sullan']),
        opt('marius', { influence: -2, happiness: 3, glory: 2, mods: [{ mods: { armySize: 0.05 }, years: 10 }] }, 'triumvirate', ['marian']),
      ] },
      { id: 'triumvirate', after: 28, options: [
        opt('join', { stock: { coins: 60 }, influence: -2, happiness: -2, glory: 3 }, 'proscriptions', ['triumvirate']),
        opt('oppose', { influence: 2, happiness: -3, stock: { coins: -20 } }, 'proscriptions'),
      ] },
      { id: 'proscriptions', after: 17, options: [
        opt('lists', { stock: { coins: 100 }, happiness: -7, influence: 3 }, 'peace'),
        opt('clemency', { happiness: 4, influence: -2, glory: 3 }, 'peace'),
      ] },
      { id: 'peace', after: 13, options: [
        opt('amnesty', { happiness: 4, influence: 2, glory: 6 }, undefined, ['civil-wars-over']),
        opt('veterans', { stock: { coins: -60 }, happiness: 2, army: 0.05, glory: 4 }, undefined, ['civil-wars-over']),
      ] },
    ],
  },
  {
    id: 'principate', era: 4, year: -27, window: 8, entry: ['powers'],
    steps: [
      { id: 'powers', after: 0, options: [
        opt('princeps', { influence: -3, happiness: 4, glory: 8, mods: [{ mods: { loyalty: 3 }, years: 30 }] }, 'pax', ['principate']),
        opt('restore', { influence: 3, happiness: -2, glory: 4 }, 'pax', ['republic-restored']),
      ] },
      { id: 'pax', after: 14, options: [
        opt('altar', { stock: { coins: -80 }, happiness: 5, glory: 6, mods: [{ mods: { culture: 0.05 }, years: 20 }] }, 'succession', ['pax-augusta']),
        opt('frontier', { army: 0.04, glory: 4, mods: [{ mods: { defense: 0.08 }, years: 20 }] }, 'succession'),
      ] },
      { id: 'succession', after: 26, options: [
        opt('dynasty', { influence: 2, happiness: 1, glory: 2 }, undefined, ['dynastic-succession']),
        opt('adopt-best', { influence: -1, happiness: 3, glory: 5 }, undefined, ['adoptive-succession']),
      ] },
    ],
  },
  {
    id: 'crisis', era: 5, year: 235, window: 10, entry: ['soldier-emperors'],
    steps: [
      { id: 'soldier-emperors', after: 0, options: [
        opt('donative', { stock: { coins: -80 }, happiness: -2, mods: [{ mods: { loyalty: 4 }, years: 10 }] }, 'debasement', ['legions-paid']),
        opt('discipline', { happiness: -4, influence: 2, army: -0.02, glory: 2 }, 'debasement'),
      ] },
      { id: 'debasement', after: 14, options: [
        opt('debase', { stock: { coins: 100 }, happiness: -2, mods: [{ mods: { inflation: 0.2 }, years: 15 }] }, 'claudius', ['coin-debased']),
        opt('honest', { stock: { coins: -60 }, happiness: 2, influence: 1 }, 'claudius'),
      ] },
      { id: 'claudius', after: 19, options: [
        opt('naissus', { stock: { coins: -60, wheat: -40 }, happiness: 3, glory: 12, mods: [{ mods: { morale: 3 }, years: 8 }] }, undefined, ['crisis-survived']),
        opt('hold', { happiness: -3, influence: 1, mods: [{ mods: { defense: 0.1 }, years: 12 }] }, undefined, ['crisis-survived']),
      ] },
    ],
  },
  {
    id: 'dominate', era: 6, year: 284, window: 10, entry: ['diocletian'],
    steps: [
      { id: 'diocletian', after: 0, options: [
        opt('dominate', { influence: -3, happiness: -2, glory: 4, mods: [{ mods: { taxes: 0.08 }, years: 20 }] }, 'provinces', ['dominate']),
        opt('keep-principate', { influence: 2, happiness: 1, glory: 2 }, 'provinces', ['principate-kept']),
      ] },
      { id: 'provinces', after: 13, options: [
        opt('census', { happiness: -3, stock: { coins: 80 }, mods: [{ mods: { taxes: 0.1 }, years: 15 }] }, 'constantine'),
        opt('local-rule', { happiness: 2, influence: 1, mods: [{ mods: { loyalty: 3 }, years: 15 }] }, 'constantine'),
      ] },
      { id: 'constantine', after: 27, options: [
        opt('reunify', { stock: { coins: -100 }, army: -0.05, happiness: 2, glory: 12 }, undefined, ['reunified']),
        opt('divide', { happiness: -1, influence: 2, glory: 3 }, undefined, ['empire-divided']),
      ] },
    ],
  },
]
export const chainById = (id: string) => chains.find(c => c.id === id)
export const stepOf = (chain: Chain, id: string) => chain.steps.find(s => s.id === id)
