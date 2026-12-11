// Final y puntuación (§15): fin en el 476, derrota anticipada rara y epílogo escrito con los hechos de la partida.
import type { Era, RegionId } from './contracts'
import { regions } from '../data/regions'
import { rules } from '../data/rules'
import { t } from '../data/text'
import { epilogueText as et, wt } from '../data/text-world'

export const endRules = {
  /** Puntos por cada unidad de cada concepto de una época. */
  points: { territory: 20, population: 0.05, culture: 4, glory: 0.07, happiness: 2, objectives: 150 },
  /** Puntuación mínima de cada rango (misma longitud que `wt.end.ranks`). */
  ranks: [0, 500, 1200, 2200, 3500, 5000, 7000],
} as const
export type ScoreKey = keyof typeof endRules.points
/** Estadísticas de una época al cerrarla (o al acabar la partida). */
export type EraStats = {
  era: Era
  /** Regiones del jugador. */
  regions: number
  people: number
  culture: number
  glory: number
  /** Felicidad media de la época (0–100). */
  happiness: number
  /** Objetivos de época cumplidos. */
  objectives: number
}
export type Score = Record<ScoreKey, number> & { total: number }

const keys = Object.keys(endRules.points) as ScoreKey[]
const statOf: Record<ScoreKey, keyof EraStats> = { territory: 'regions', population: 'people', culture: 'culture', glory: 'glory', happiness: 'happiness', objectives: 'objectives' }
export function eraScore(stats: EraStats): Score {
  const line = Object.fromEntries(keys.map(k => [k, Math.round(stats[statOf[k]] * endRules.points[k])])) as Record<ScoreKey, number>
  return { ...line, total: keys.reduce((n, k) => n + line[k], 0) }
}
export function totalScore(all: readonly EraStats[]): Score {
  const lines = all.map(eraScore)
  const sum = Object.fromEntries(keys.map(k => [k, lines.reduce((n, l) => n + l[k], 0)])) as Record<ScoreKey, number>
  return { ...sum, total: lines.reduce((n, l) => n + l.total, 0) }
}
export const rankIndex = (score: number) => endRules.ranks.findLastIndex(min => score >= min)

/** Hechos de la partida que el motor pasa al final. */
export type EndFacts = {
  year: number
  /** Regiones del jugador (con Roma, si la conserva). */
  held: readonly RegionId[]
  people: number
  /** Felicidad media de toda la partida (0–100). */
  happinessAvg: number
  culture: number
  glory: number
  /** Fe (favor divino) e influencia en el Senado, normalizadas a 0–100 por el motor. */
  faith: number
  senate: number
  /** Marcas desbloqueadas durante la partida (`unlock` de los esdeveniments y leyes). */
  flags: readonly string[]
  score: number
}
export type EndState = 'playing' | 'victory' | 'defeat'
/**
 * Red de seguridad de las primeras eras (decisión de diseño): antes de `untilYear` la primera caída de Roma no acaba la partida.
 * La ciudad sobrevive saqueada, una sola vez, con grandes pérdidas (como con los galos, tradicionalmente en el 390 a. C.; [VALIDAR] año exacto).
 */
export const safetyNet = { untilYear: -600, people: -0.35, army: -0.5, stock: 0.5 } as const
export const canSack = (year: number, alreadySacked: boolean) => year < safetyNet.untilYear && !alreadySacked
/** Derrota: Roma ha caído (capital perdida), no queda ninguna región o la población se ha extinguido. */
export const earlyDefeat = (facts: Pick<EndFacts, 'held' | 'people'>) =>
  facts.held.length === 0 || !facts.held.includes('roma') || facts.people <= 0
export const endState = (facts: EndFacts): EndState => (earlyDefeat(facts) ? 'defeat' : facts.year >= rules.lastYear ? 'victory' : 'playing')

export type Epilogue = { state: Exclude<EndState, 'playing'>; title: string; paragraphs: string[]; rank: string; score: number }
const tier = <T>(list: readonly (readonly [number, T])[], value: number) => list.findLast(([min]) => value >= min)![1]
const list = (names: string[]) => (names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} y ${names.at(-1)}`)

export function epilogue(facts: EndFacts): Epilogue {
  const state = endState(facts) === 'defeat' ? 'defeat' : 'victory'
  const far = [...facts.held].filter(id => id !== 'roma').sort((a, b) => regions[b].era - regions[a].era || a.localeCompare(b)).slice(0, 3).map(id => regions[id].name)
  const size = tier(et.size, facts.held.length)(facts.held.length, far.length ? `, entre ellas ${list(far)}` : '')
  const paragraphs = state === 'defeat'
    ? [et.defeat(t.monthless(facts.year)), size, tier(et.happiness, facts.happinessAvg)]
    : [et.victory, size, `${et.population(new Intl.NumberFormat('es-ES').format(Math.round(facts.people)))} ${tier(et.happiness, facts.happinessAvg)}`,
      `${tier(et.faith, facts.faith)} ${tier(et.senate, facts.senate)}`]
  for (const flag of new Set(facts.flags)) if (et.flags[flag] && state === 'victory') paragraphs.push(et.flags[flag])
  paragraphs.push(`${wt.end.score}: ${et.score(facts.score)}.`)
  return { state, title: state === 'defeat' ? et.defeatTitle : et.victoryTitle, paragraphs, rank: wt.end.ranks[rankIndex(facts.score)], score: facts.score }
}
