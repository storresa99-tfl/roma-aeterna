import {citizenshipYear} from './chronology'
// Leyes del Senado (§10.3). Años: fechas verificadas en DISSENY.md §20 (a. C. en negativo, sin año 0).
// `lean` = inclinación de cada facción hacia la ley (−1…1); `sympathy` = cambio de simpatía si se aprueba.
import type { Era, Mods } from '../game/contracts'
import type { Named } from './heroes'
import type { SenateFactionId } from './politics'

export type Law = {
  id: string; name: string; text: string; era: Era
  /** Año histórico a partir del cual se puede proponer. */
  from: number; uncertain?: boolean
  /** Coste político base en influencia (se paga aunque pierda la votación). */
  cost: number
  threshold?: number
  lean: Partial<Record<SenateFactionId, number>>
  sympathy: Partial<Record<SenateFactionId, number>>
  mods?: Mods
  keys?: Named[]
  needs?: string[]
}

export const laws: Law[] = [
  { id: 'censo', name: 'Reforma del censo', era: 0, from: -578, uncertain: true, cost: 10,
    text: 'Según la tradición, Servio Tulio ordena a los ciudadanos por riqueza: más impuestos y mejor reclutamiento.',
    lean: { ancianos: -0.2, familias: 0.3 }, sympathy: { familias: 8, ancianos: -4 }, mods: { taxes: 0.08, armySize: 0.05 } },
  { id: 'tribunado', name: 'Tribunado de la plebe', era: 1, from: -494, cost: 15,
    text: 'Nace tras la secesión de la plebe (494 a. C.): tribunos que protegen a los plebeyos.',
    lean: { patricios: -0.6, plebeyos: 0.9 }, sympathy: { plebeyos: 15, patricios: -10 }, mods: { happiness: 3, loyalty: 3 } },
  { id: 'doceTablas', name: 'Ley de las XII Tablas', era: 1, from: -450, uncertain: true, cost: 15,
    text: 'Primera ley escrita de Roma (hacia 450 a. C.): el derecho deja de ser secreto de los patricios.',
    lean: { patricios: -0.1, plebeyos: 0.7 }, sympathy: { plebeyos: 10 }, mods: { loyalty: 5, taxes: 0.03 } },
  { id: 'liciniasSextias', name: 'Leyes Licinias-Sextias', era: 2, from: -367, cost: 20,
    text: 'Abren el consulado a los plebeyos y limitan la tierra pública que puede acaparar cada familia.',
    lean: { patricios: -0.7, plebeyos: 0.9, caballeros: 0.2 }, sympathy: { plebeyos: 15, patricios: -12 }, mods: { happiness: 3, growth: 0.04 } },
  { id: 'hortensia', name: 'Lex Hortensia', era: 2, from: -287, cost: 20,
    text: 'Los plebiscitos obligan a todos los ciudadanos, también a los patricios.',
    lean: { patricios: -0.5, plebeyos: 0.8, caballeros: 0.1 }, sympathy: { plebeyos: 10, patricios: -8 }, mods: { happiness: 4, influence: 1 } },
  { id: 'gabinia', name: 'Lex Gabinia', era: 3, from: -67, cost: 25,
    text: 'Un mando extraordinario contra los piratas: mares más seguros para el comercio.',
    lean: { optimates: -0.7, populares: 0.7, caballeros: 0.6 }, sympathy: { optimates: -8, populares: 8, caballeros: 10 }, mods: { tradeRisk: -0.3, 'attack.naval': 0.1 } },
  { id: 'agraria', name: 'Ley agraria de los Gracos', era: 3, from: -133, cost: 25,
    text: 'Reparte tierra pública entre los ciudadanos pobres. Los grandes propietarios se oponen con dureza.',
    lean: { optimates: -0.9, populares: 0.9, caballeros: -0.3 }, sympathy: { populares: 20, optimates: -25 }, mods: { happiness: 6, growth: 0.05 } },
  { id: 'italicos', name: 'Ciudadanía para los itálicos', era: 3, from: citizenshipYear, uncertain: true, cost: 30,
    text: 'Al terminar la Guerra Social (91–88/87 a. C.) los aliados itálicos reciben la ciudadanía romana.',
    lean: { optimates: -0.3, populares: 0.4, caballeros: 0.5 }, sympathy: { optimates: -6, populares: 6, caballeros: 6 }, mods: { loyalty: 10, armySize: 0.1, taxes: 0.05 } },
  { id: 'annona', name: 'Annona gratuita', era: 3, from: -58, cost: 25,
    text: 'Reparto gratuito de trigo a la plebe urbana: más felicidad, menos ingresos.',
    lean: { optimates: -0.5, populares: 0.9, caballeros: -0.2, plebe: 0.9, senado: -0.2 }, sympathy: { populares: 15, caballeros: -8, plebe: 15 }, mods: { happiness: 8, taxes: -0.05 } },
  { id: 'antoniniana', name: 'Constitutio Antoniniana', era: 4, from: 212, cost: 25,
    text: 'El edicto de Caracalla (212) concede la ciudadanía a casi todos los habitantes libres del Imperio.',
    lean: { senado: -0.1, ejercito: 0.2, pretorianos: 0, plebe: 0.6 }, sympathy: { plebe: 10, senado: -4 }, mods: { taxes: 0.08, loyalty: 5 } },
  { id: 'precios', name: 'Edicto de precios', era: 6, from: 301, cost: 25,
    text: 'Diocleciano fija precios máximos (301) para frenar la inflación.',
    lean: { senado: -0.2, ejercito: 0.3, corte: 0.5, plebe: 0.4, obispos: 0.1 }, sympathy: { plebe: 6, corte: 6 }, mods: { inflation: -0.2, happiness: 2 } },
  { id: 'milan', name: 'Edicto de Milán', era: 6, from: 313, cost: 25,
    text: 'Libertad de culto para los cristianos (313).',
    lean: { senado: -0.3, ejercito: 0, corte: 0.3, plebe: 0.2, obispos: 0.9 }, sympathy: { obispos: 15, senado: -4 }, mods: { happiness: 4, loyalty: 5 } },
]
export const lawById: Record<string, Law> = Object.fromEntries(laws.map(l => [l.id, l]))
