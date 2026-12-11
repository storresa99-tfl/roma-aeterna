import { describe, expect, it } from 'vitest'
import { addRecruits, dissolveForce, emptyArmy, formArmy, mergeForces, recordBattleExperience, splitForce, validateArmy } from './army'
import { averageExperience, veteranBonus, veteranRank } from './experience'

describe('veteranía', () => {
  it('mantiene la experiencia al dividir y la diluye al reponer bajas', () => {
    const base = addRecruits(emptyArmy(), { curiaWarrior: 18 })
    const trained = recordBattleExperience(recordBattleExperience(base, 'garrison', true), 'garrison', true)
    expect(trained.garrisonExperience).toEqual({ curiaWarrior: 16 })
    const group = formArmy(trained, 'Primera', { curiaWarrior: 12 })
    expect(group.ok).toBe(true)
    if (!group.ok) return
    const separated = splitForce(group.slice, group.id, { curiaWarrior: 5 }, 'Segunda')
    if (!separated.ok) throw new Error(separated.error)
    expect(separated.slice.armies.map(f => f.experience?.curiaWarrior)).toEqual([16, 16])
    const combined = mergeForces(separated.slice, group.id, separated.id)
    if (!combined.ok) throw new Error(combined.error)
    const home = dissolveForce(combined.slice, group.id)
    if (!home.ok) throw new Error(home.error)
    const replenished = addRecruits(home.slice, { curiaWarrior: 18 })
    expect(replenished.garrisonExperience).toEqual({ curiaWarrior: 8 })
    expect(averageExperience(replenished.garrison, replenished.garrisonExperience)).toBe(8)
    expect(veteranRank(8)).toBe(1)
    expect(veteranBonus(50)).toBeGreaterThan(veteranBonus(8))
    expect(validateArmy(JSON.parse(JSON.stringify(replenished)))).toBe(true)
    expect(validateArmy(emptyArmy())).toBe(true)
  })
})
