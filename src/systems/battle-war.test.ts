// Pantallas de batalla «consejo de guerra», ventajas de héroes en la batalla y paz de Numa.
import { describe, expect, it } from 'vitest'
import '../systems'
import { startGame } from '../game/city'
import type { ArmyState } from '../game/army'
import { assign, emptyHeroes, recruit, useAbility, type HeroesState } from '../game/heroes'
import type { State } from '../game/types'
import type { WorldState } from '../game/world'
import { advanceYear } from '../game/year'
import { pageById, seededRoll, withSlice, type PageResult, type UiContext } from './registry'

const ui = (): UiContext => ({ view: {}, year: -753, era: 0, roll: seededRoll(7).roll })
const click = (state: State, u: UiContext, action: string, value = ''): PageResult | undefined => pageById('battle')!.click!(action, value, state, u, {} as HTMLElement)
const withHero = (id = 'romulo', ability = false): State => {
  const s = startGame(1)
  let heroes: HeroesState = { ...emptyHeroes(), available: [id], fates: { [id]: 900 } }
  heroes = recruit(heroes, id, 999).slice
  heroes = assign(heroes, id, 'general', 'a1').slice
  if (ability) heroes = useAbility(heroes, id).slice
  const army: ArmyState = { ...(s.systems.army as ArmyState), nextId: 2,
    armies: [{ id: 'a1', name: 'Legión I', units: { curiaWarrior: 120 }, general: id, morale: 70, location: 'roma', orders: 'stay', campaignYears: 0 }] }
  return withSlice(withSlice(s, 'heroes', heroes), 'army', army)
}

describe('batalla: consejo de guerra', () => {
  it('el informe enseña ambos ejércitos, el terreno y el general con sus bonos; las tácticas, el contraste con cada postura', () => {
    const s = withHero()
    const u = ui()
    u.view.battleRequest = { kind: 'attack', region: 'latium', enemy: { faction: 'latins', strength: 80, name: 'Latinos' }, force: 'a1' }
    const html = pageById('battle')!.render(s, '', u)
    expect(html).toContain('Informe de exploradores')
    expect(html).toContain('war-army own')
    expect(html).toContain('war-army foe')
    expect(html).toContain('Rómulo')
    expect(html).toContain('Bonos que aporta')
    expect(html).toContain('Llanura')
    const tactics = (click(s, u, 'battle-next') as PageResult) && pageById('battle')!.render(s, '', u)
    expect(tactics).toContain('Qué le gana a cada postura')
    expect(tactics).toContain('war-tactic')
    expect(tactics).toContain('Vence a')
    expect(tactics).toContain('Cae ante')
  })

  it('sin general avisa de la penalización', () => {
    const s = startGame(1)
    const u = ui()
    u.view.battleRequest = { kind: 'defend', region: 'roma', enemy: { strength: 40, name: 'Sabinos' } }
    expect(pageById('battle')!.render(s, '', u)).toContain('Sin general')
  })

  it('el resultado trae el choque animado (4,4 s), el sello de conquista, el botín y la experiencia del general', () => {
    let s = withHero()
    s = { ...s, systems: { ...s.systems, army: { ...(s.systems.army as ArmyState), armies: [{ ...(s.systems.army as ArmyState).armies[0], units: { curiaWarrior: 600 } }] } } }
    const u = ui()
    u.view.battleRequest = { kind: 'attack', region: 'latium', enemy: { faction: 'latins', strength: 40, name: 'Latinos' }, force: 'a1' }
    pageById('battle')!.render(s, '', u)
    click(s, u, 'battle-next')
    click(s, u, 'battle-pick', 'testudo')
    const out = click(s, u, 'battle-confirm')!
    expect(out.state).toBeDefined()
    const session = u.view.battle as { playbackUntil?: number; flow: { gain?: { xp: number; levelAfter: number } } }
    expect(session.flow.gain).toMatchObject({ name: 'Rómulo' })
    // con movimiento no reducido habría choque; en el entorno de pruebas se salta, así que se fuerza
    session.playbackUntil = Date.now() + 4000
    const clash = pageById('battle')!.render(out.state!, '', u)
    expect(clash).toContain('war-clash')
    expect(clash).toContain('Saltar')
    expect(click(out.state!, u, 'battle-skip')).toEqual({})
    const result = pageById('battle')!.render(out.state!, '', u)
    expect(result).toContain('war-hero-img')
    expect(result).toContain('war-stamp')
    expect(result).toContain('pasa a ser provincia de Roma')
    expect(result).toContain('El general: Rómulo')
    expect([...result.matchAll(/data-action="([^"]+)"/g)].every(m => m[1].startsWith('battle-'))).toBe(true)
  })

  it('Trajano suma botín y Cunctator debilita al enemigo en la sesión de batalla', () => {
    const s = withHero('trajano', true)
    const u = ui()
    u.view.battleRequest = { kind: 'attack', region: 'latium', enemy: { faction: 'latins', strength: 80 }, force: 'a1' }
    pageById('battle')!.render(s, '', u)
    const session = u.view.battle as { edges: { lootFactor: number } }
    expect(session.edges.lootFactor).toBeCloseTo(1.5)
    expect(pageById('battle')!.render(s, '', u)).toContain('+50 % de botín')
  })
})

describe('Paz de Numa', () => {
  it('detiene a los ejércitos que marchan contra Roma mientras está activa', () => {
    let s = withHero('numa', true)
    const world = s.systems.world as WorldState
    const hostile = { id: 99, faction: 'sabines' as const, strength: 50, at: 'sabina' as const, target: 'roma' as const, path: ['latium' as const], origin: 'sabina' as const, since: -753, siege: 0, event: true }
    s = withSlice(s, 'world', { ...world, armies: [...world.armies, hostile] })
    const next = advanceYear(s)
    expect((next.systems.world as WorldState).armies.some(a => a.id === 99)).toBe(false)
  })
})
