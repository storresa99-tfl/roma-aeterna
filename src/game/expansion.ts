// Ritmo de la expansión (equilibrio de conquista, 11/12/2026). Funciones puras y constantes: nada de aquí toca el estado.
// Objetivos de diseño (no son hechos): el Lacio y el centro de Italia hacia el 350 a. C., la península hacia el 270 a. C.,
// las primeras provincias de ultramar en los siglos III–II a. C. y la mayor parte del Mediterráneo hacia el 30 a. C. [VALIDAR: referencia aproximada de la historia].
import type { FactionId, RegionId } from './contracts'
import { regionIds } from './contracts'
import { curveAt, type Curve } from '../data/regions'
import { distance, type WorldState } from './world'

export const expansionRules = {
  /** Resistencia de una región ante un ataque romano: multiplica su fuerza de campaña. */
  resistance: {
    /** Regiones a menos de `freeSteps` pasos de Roma no cuentan la distancia; cada paso más suma `perStep` (con tope `maxDistance`). */
    freeSteps: 1, perStep: 0.10, maxDistance: 1.0,
    /** Las grandes potencias ponen más tropas que sus datos de región (Cartago, Macedonia, seléucidas, Egipto, Partia…). */
    power: { carthage: 1.5, macedon: 1.4, seleucids: 1.4, ptolemies: 1.4, parthia: 1.4, sassanids: 1.4, pontus: 1.3, samnites: 1.2, gauls: 1.2, germans: 1.2, goths: 1.2, huns: 1.2 } as Partial<Record<FactionId, number>>,
    /**
     * Presión de la época: las curvas de fuerza de las regiones se calibraron para un ejército romano mucho menor que el que da
     * la economía. Esta curva (año → multiplicador) devuelve la razón de fuerzas que se quería: los pueblos de Italia resisten
     * generaciones (guerras samnitas, Pirro) y, con el tiempo, Roma se impone por organización más que por número.
     */
    era: [[-753, 1.8], [-650, 2.0], [-509, 2.8], [-440, 2.5], [-380, 2.2], [-264, 1.65], [-133, 1.2], [-27, 1.0]] as Curve,
    /** Coalición: cada región que Roma tiene por encima de `free` alarma a sus vecinos y suma `per` (con tope `cap`). */
    coalition: { free: 4, per: 0.035, cap: 0.7 },
  },
  /** Coste anual de administrar una provincia lejana (denarios): `base + perStep × distancia`, más un `perProvince` por cada provincia que ya se tiene. */
  admin: { base: 3, perStep: 2.5, perProvince: 0.03 },
  /** Cansancio de guerra (0–100): sube con cada ofensiva, baja cada año y pesa en la felicidad y el Senado. */
  weariness: { perOffensive: 10, perDefeat: 5, decay: 2, max: 100, happinessEvery: 12, senateAt: 50, warnAt: 30 },
  /** Ofensivas que se pueden abrir en un año según la época (campaña = estación; un ejército no ataca dos veces). */
  season: [1, 1, 2, 2, 3, 3, 3] as readonly number[],
} as const

const rules = expansionRules
const cache = new Map<RegionId, number>()
/** Pasos de Roma a la región (tierra y mar). */
export function distanceFromRome(id: RegionId): number {
  let d = cache.get(id)
  if (d === undefined) { d = id === 'roma' ? 0 : distance('roma', id, true); cache.set(id, d) }
  return d
}
export type ResistanceParts = { distance: number; power: number; era: number; coalition: number; total: number }
/** Multiplicador de la fuerza de campaña de `region` en `year`, con su desglose para mostrarlo. */
export function resistance(region: RegionId, year: number, faction: FactionId | undefined, held: number): ResistanceParts {
  const r = rules.resistance
  const d = distanceFromRome(region)
  const steps = Number.isFinite(d) ? Math.max(0, d - r.freeSteps) : 0
  const dist = Math.min(r.maxDistance, steps * r.perStep)
  const power = (faction && r.power[faction]) || 1
  const era = curveAt(r.era, year)
  const coalition = Math.min(r.coalition.cap, Math.max(0, held - r.coalition.free) * r.coalition.per)
  return { distance: 1 + dist, power, era, coalition: 1 + coalition, total: (1 + dist) * power * era * (1 + coalition) }
}

/** Coste anual de administración de una provincia (denarios, entero). */
export const adminCost = (region: RegionId, provinces: number) => {
  const d = distanceFromRome(region)
  const steps = Number.isFinite(d) ? d : 0
  return Math.round((rules.admin.base + rules.admin.perStep * steps) * (1 + rules.admin.perProvince * Math.max(0, provinces - 1)))
}

// ── Cansancio de guerra y estación de campaña ──────────────────────────────────
export const wearinessOf = (world: Pick<WorldState, 'weariness'>) => world.weariness ?? 0
/** Tras una ofensiva (ganada o perdida) sube el cansancio y se anota la campaña del año. */
export function recordOffensive(world: WorldState, year: number, won: boolean): WorldState {
  const w = rules.weariness
  const n = world.offensives?.year === year ? world.offensives.n : 0
  return { ...world, weariness: Math.min(w.max, wearinessOf(world) + w.perOffensive + (won ? 0 : w.perDefeat)), offensives: { year, n: n + 1 } }
}
/** Cada año el pueblo descansa: baja el cansancio. */
export const restYear = (world: WorldState): WorldState =>
  wearinessOf(world) > 0 ? { ...world, weariness: Math.max(0, wearinessOf(world) - rules.weariness.decay) } : world
/** Puntos de felicidad que cuesta el cansancio (negativo). */
export const wearinessHappiness = (w: number) => -Math.floor(w / rules.weariness.happinessEvery) || 0
export const seasonLimit = (era: number) => rules.season[Math.max(0, Math.min(rules.season.length - 1, era))]
export const offensivesLeft = (world: WorldState, year: number, era: number) =>
  Math.max(0, seasonLimit(era) - (world.offensives?.year === year ? world.offensives.n : 0))

/** Regiones válidas para el desglose (solo por si un dato externo trae un id desconocido). */
export const knownRegion = (id: string): id is RegionId => (regionIds as readonly string[]).includes(id)
