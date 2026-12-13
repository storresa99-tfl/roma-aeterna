import { describe, expect, it } from 'vitest'
import './index'
import { startScenario } from './timeline'
import { isActive } from '../data/factions'
import { ownerAt } from '../data/regions'
import { actorsOf } from '../game/diplomacy'
import { advanceYear } from '../game/year'
import { encode, decode } from '../game/save'
import { describeEvent } from '../game/events'
import { eventCard } from '../ui/event-panel'
import { campaignGoals, scenario, run, deadline, result, closingReason } from '../game/timeline'
import type { ArmyState } from '../game/army'

describe('Calendario y campañas de época', () => {
  it('mantiene el objetivo anunciado en los guardados anteriores de los Gracos', () => {
    const s = advanceYear(startScenario(7,-133))
    const d = scenario(s)!
    expect(d.goal).toContain('65')
    const last = s.journal.at(-1)!
    last.happinessAfter = 64
    last.year = deadline(d)
    s.foodDeficit = false
    run(s).success = 1
    run(s).unrest = 0
    expect(result(s)).toBe('Empate')
    expect(closingReason(s)).toContain('inferior a 65')
    last.happinessAfter = 65
    expect(result(s)).toBe('Victoria')
    const old = advanceYear(startScenario(7,-133))
    delete run(old).happinessGoal
    const saved = decode(encode(old))
    expect(scenario(saved)!.goal).toContain('50')
    saved.journal.at(-1)!.happinessAfter = 50
    expect(campaignGoals(saved, scenario(saved)!).special).toBe('')
    saved.journal.at(-1)!.happinessAfter = 49
    expect(campaignGoals(saved, scenario(saved)!).special).toContain('50')
    expect(run(decode(encode(startScenario(7,-133)))).happinessGoal).toBe(65)
  })
  it('despliega la legión inicial de la crisis en Siria', () => {
    const s = decode(encode(startScenario(8,235)))
    expect((s.systems.army as ArmyState).armies[0].location).toBe('syria')
  })
  it('sincroniza los límites de facción, mapa y diplomacia', () => {
    expect(actorsOf(1)).toContain('sabines')
    expect(actorsOf(3)).toContain('seleucids')
    for (const [region, faction, until] of [
      ['latium','latins',-338],['sabina','sabines',-290],['syria','seleucids',-64],
      ['gallia','gauls',-51],['dacia','dacians',106],['syria','palmyra',273],['gallia','gallicEmpire',274]
    ] as const) {
      expect(ownerAt(region,until-1)).toBe(faction)
      expect(ownerAt(region,until)).toBe('free')
      expect(isActive(faction,until+1)).toBe(false)
    }
    expect(isActive('huns',369)).toBe(false)
    expect(isActive('huns',370)).toBe(true)
    expect(isActive('gallicEmpire',235)).toBe(false)
    expect(isActive('palmyra',235)).toBe(false)
  })
  it('separa la ficción de la tradición y el contexto histórico', () => {
    const card = (id:string) => eventCard(describeEvent({id, year:-500, adapted:false}))
    expect(card('fire-watch')).toContain('Ficción del juego')
    expect(card('potters-kiln')).toContain('Ficción del juego')
    expect(card('sabine-women')).toContain('Según la tradición')
    expect(card('camillus-pay')).toContain('Contexto histórico')
    expect(card('camillus-pay')).not.toContain('Camilo')
  })
})
