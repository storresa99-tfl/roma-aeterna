import type { Units } from './army'
import { isUnit } from '../data/units'

/** Puntos por combatiente de cada tipo. Un grupo nuevo empieza a cero. */
export type Experience = Record<string, number>
export const experienceMax = 60
export const veteranRank = (xp: number) => xp >= 45 ? 3 : xp >= 24 ? 2 : xp >= 8 ? 1 : 0
export const veteranNames = ['Reclutas', 'Curtidos', 'Veteranos', 'Élite'] as const
export const veteranBonus = (xp: number) => 1 + veteranRank(xp) * 0.035

function forRoster(roster: Units, xp: (id: string, count: number) => number): Experience | undefined {
  const values = Object.entries(roster).flatMap(([id, count]) => {
    const points = count > 0 ? Math.round(xp(id, count) * 100) / 100 : 0
    return points > 0 ? [[id, points]] : []
  })
  return values.length ? Object.fromEntries(values) : undefined
}

export const retainExperience = (roster: Units, old?: Experience) =>
  old ? forRoster(roster, id => old[id] ?? 0) : undefined

export function mergeExperience(a: Units, b: Units, merged: Units, first?: Experience, second?: Experience) {
  if (!first && !second) return undefined
  return forRoster(merged, (id, count) => ((a[id] ?? 0) * (first?.[id] ?? 0) + (b[id] ?? 0) * (second?.[id] ?? 0)) / count)
}

export const gainExperience = (roster: Units, won: boolean, old?: Experience) =>
  forRoster(roster, id => Math.min(experienceMax, (old?.[id] ?? 0) + (won ? 8 : 3)))

export function averageExperience(roster: Units, xp?: Experience) {
  if (!xp) return 0
  let heads = 0, total = 0
  for (const [id, n] of Object.entries(roster)) {
    heads += n
    total += n * (xp[id] ?? 0)
  }
  return heads ? total / heads : 0
}

export function validExperience(raw: unknown) {
  return raw === undefined || (raw !== null && typeof raw === 'object' && !Array.isArray(raw) &&
    Object.entries(raw).every(([id, xp]) => isUnit(id) && typeof xp === 'number' && Number.isFinite(xp) && xp >= 0 && xp <= experienceMax))
}
