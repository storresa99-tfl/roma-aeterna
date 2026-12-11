import { describe, expect, it } from 'vitest'
import { nightEntries } from '../data/events-night'
import { eventById } from '../data/events'
import { missions } from '../data/politics'
import { nightThreats } from '../data/threats-night'
import { eventText } from '../data/text-world'
import { chooseOption, initEvents } from './events'
import { applyWorldEffects, initWorld } from './world'

describe('contenido de campaña', () => {
  it('integra 40 decisiones, las siete épocas y sus seis continuaciones', () => {
    expect(nightEntries).toHaveLength(40)
    const chain = nightEntries.flatMap(item => item.event.options.flatMap(option => option.followup ? [{ event: item.event, option }] : []))
    expect(new Set(chain.map(x => x.option.followup?.id)).size).toBeGreaterThanOrEqual(6)
    for (const { event, option } of chain) {
      expect(eventById(option.followup!.id)?.options.length).toBeGreaterThanOrEqual(2)
      const previous = { ...initEvents(), pending: [{ id: event.id, year: -700, adapted: false }] }
      const result = chooseOption(previous, event.id, option.id, undefined, -700)
      expect(result.slice.followups?.some(x => x.id === option.followup?.id)).toBe(true)
    }
    for (const { event } of nightEntries) {
      expect(eventById(event.id)).toBe(event)
      expect(event.options.length).toBeGreaterThanOrEqual(2)
      for (const choice of event.options) expect(eventText[event.id].options?.[choice.id]?.[0]).toBeTruthy()
    }
  })

  it('ofrece quince misiones con plazo y recompensa', () => {
    const added = missions.filter(mission => /^n[0-6]-/.test(mission.id))
    expect(added).toHaveLength(15)
    for (const mission of added) {
      expect(mission.years).toBeGreaterThan(0)
      expect(mission.reward.coins).toBeGreaterThan(0)
    }
  })

  it('despliega las huestes históricas identificadas en el mapa', () => {
    for (const event of nightThreats.filter(candidate => candidate.options.length)) {
      const fx = event.options[0].effects
      const next = applyWorldEffects(initWorld(event.year), fx, event.year)
      expect(next.armies.map(a => a.name)).toEqual(fx.spawn?.map(a => a.name))
      expect(next.armies.every(army => army.target === 'roma')).toBe(true)
    }
  })
})
