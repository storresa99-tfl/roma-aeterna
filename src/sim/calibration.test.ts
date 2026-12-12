// Pruebas de calibrado de combate y de escala de invasiones (valores fijados en docs/sim/CALIBRATGE.md).
import { describe, expect, it } from 'vitest'
import { combat } from '../data/tactics'
import { rules } from '../data/rules'
import { campaignUnit, worldRules } from '../game/world'
import { dispatch, startGame } from '../game/city'
import { advanceYear, fastStop, workAvailable } from '../game/year'
import '../systems'
import { militiaVsEnemy, outcomeCounts, ratioRange } from './scenarios'

describe('calibrado del combate', () => {
  it('la milicia inicial (60 hombres, 640 puntos) no aplasta a un enemigo de unos 410 puntos con ninguna táctica ni postura', () => {
    const duels = militiaVsEnemy(410)
    expect(outcomeCounts(duels).crushing ?? 0).toBe(0)
    const { max, min } = ratioRange(duels)
    expect(max).toBeLessThan(combat.bands[0].from)
    // Un combate parejo: puede salir mal con la táctica equivocada y bien con la acertada.
    expect(min).toBeLessThan(1)
    expect(max).toBeGreaterThan(1)
  })

  it('contra 300 puntos la milicia gana casi siempre, y contra 600 casi siempre pierde', () => {
    const wins = (strength: number) => { const c = outcomeCounts(militiaVsEnemy(strength)); return ((c.victory ?? 0) + (c.crushing ?? 0)) / 27 }
    expect(wins(300)).toBeGreaterThan(0.85)
    expect(wins(600)).toBeLessThan(0.2)
  })

  it('el que defiende en su casa lleva la ventaja del defensor', () => {
    const attacks = ratioRange(militiaVsEnemy(410)).mean
    const defends = ratioRange(militiaVsEnemy(410, { defends: true })).mean
    expect(defends / attacks).toBeCloseTo(combat.defender ** 2, 1)
  })
})

describe('escala de las invasiones', () => {
  it('los ejércitos extranjeros se miden en puntos de ataque, igual que las regiones (escala × crecimiento)', () => {
    expect(campaignUnit(rules.firstYear)).toBe(worldRules.campaign.strengthScale)
    expect(campaignUnit(476)).toBeCloseTo(worldRules.campaign.strengthScale * worldRules.campaign.growthCap * worldRules.campaign.latePressure)
    expect(campaignUnit(-300)).toBeGreaterThan(campaignUnit(-700))
  })
})

describe('Cadencia interna del simulador al poder actuar', () => {
  it('pide la pausa solo cuando antes no se podía construir y ahora sí', () => {
    let state = startGame(3)
    expect(workAvailable(state)).toBe(true)
    state = dispatch(dispatch(state, { kind: 'build', building: 'quarry' }), { kind: 'build', building: 'academy' })
    expect(workAvailable(state)).toBe(false)
    const next = advanceYear(state)
    const report = next.journal.at(-1)!
    expect(workAvailable(next)).toBe(true)
    expect(fastStop(report, 1, 10, { reasons: ['work'], before: state, after: next })).toContainEqual({ kind: 'work' })
    // Sin pedirlo (comportamiento anterior) o si ya se podía actuar antes, no se corta.
    expect(fastStop(report, 1, 10, { before: state, after: next })).toEqual([])
    expect(fastStop(report, 1, 10, { reasons: ['work'], before: next, after: next })).toEqual([])
    // El límite de años sigue mandando.
    expect(fastStop(report, 10, 10, { reasons: ['work'], before: next, after: next })).toEqual([{ kind: 'limit' }])
  })
})
