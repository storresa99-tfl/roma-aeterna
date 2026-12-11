import { describe, expect, it } from 'vitest'
import { emptyArmy, validateArmy } from './army'
import { equipmentMods, equipmentStatus, forge, type ArmoryFacts } from './armory'
import { resolveBattle, type BattleInput } from './combat'

const facts: ArmoryFacts = { era: 2, smithy: 3, known: ['pilum'], stock: { iron: 100, coins: 200 } }

describe('equipo de la herrería', () => {
  it('requiere herramienta, época, investigación y recursos, y solo se compra una vez', () => {
    expect(equipmentStatus('heavyPilum', [], { ...facts, era: 0 })).toBe('era')
    expect(equipmentStatus('heavyPilum', [], { ...facts, smithy: 0 })).toBe('smithy')
    expect(equipmentStatus('heavyPilum', [], { ...facts, known: [] })).toBe('academy')
    expect(forge(emptyArmy(), 'heavyPilum', { ...facts, stock: { iron: 1 } })).toBeUndefined()
    const result = forge(emptyArmy(), 'heavyPilum', facts)!
    expect(result.cost).toEqual({ iron: 35, coins: 90 })
    expect(result.slice.equipment).toEqual(['heavyPilum'])
    expect(forge(result.slice, 'heavyPilum', facts)).toBeUndefined()
    expect(validateArmy(result.slice)).toBe(true)
    expect(validateArmy(emptyArmy())).toBe(true)
  })

  it('aplica equipo solo al contingente adecuado en una batalla', () => {
    const input: BattleInput = {
      player: { units: { hastati: 30 }, morale: 60 },
      enemy: { units: { gallicWarband: 30 }, morale: 60 },
      tactic: 'triplexAcies', stance: 'phalanx', terrain: 'plain', roll: () => 0.5,
    }
    const equipped = resolveBattle({ ...input, player: { ...input.player, equipment: ['heavyPilum'] } })
    expect(equipped.playerForce / resolveBattle(input).playerForce).toBeCloseTo(1.06, 3)
    expect(equipmentMods('cavalry', ['heavyPilum'])).toEqual({})
  })
})
