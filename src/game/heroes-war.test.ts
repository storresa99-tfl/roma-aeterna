// Héroes y guerra: Estatua (cupo y resurrección), efectos con nombre aplicados, generales y sucesión.
import { describe, expect, it } from 'vitest'
import '../systems'
import { effectKeys, effectStatus, heroById, heroDefs, keyMods } from '../data/heroes'
import { modLines } from '../data/heroes-text'
import type { ArmyState } from './army'
import { startGame } from './city'
import { sumMods } from './contracts'
import { reconcileGenerals, succeedGenerals } from './generals'
import {
  assign, battleEdges, emptyHeroes, generalSummary, heroFell, heroMods, noEdges, recruit, revivable, reviveCost, revive, roleMods, useAbility, validateHeroes,
  type HeroesState,
} from './heroes'
import type { State } from './types'

const withAvailable = (ids: string[], year = 100): HeroesState => ({
  ...emptyHeroes(), available: ids, fates: Object.fromEntries(ids.map(id => [id, year + 200])),
})
const hire = (s: HeroesState, id: string) => recruit(s, id, 999).slice

describe('Estatua del héroe: cupo y resurrección', () => {
  it('sin Estatua no se recluta; con ella, hasta el cupo', () => {
    const s = withAvailable(['romulo', 'cesar', 'augusto'])
    expect(recruit(s, 'romulo', 999, { level: 0, cap: 0 }).ok).toBe(false)
    const one = recruit(s, 'romulo', 999, { level: 1, cap: 1 })
    expect(one.ok).toBe(true)
    const second = recruit(one.slice, 'cesar', 999, { level: 1, cap: 1 })
    expect(second.ok).toBe(false)
    expect(second.message).toMatch(/solo admite 1 héroe/)
    expect(recruit(one.slice, 'cesar', 999, { level: 3, cap: 2 }).ok).toBe(true)
  })

  it('un caído en batalla se resucita en la Estatua con la mitad de nivel y a un coste que baja con el nivel', () => {
    let s = hire(withAvailable(['cesar']), 'cesar')
    s = { ...s, recruited: s.recruited.map(r => ({ ...r, level: 9 })) }
    const fell = heroFell(s, 'cesar', -60).slice
    expect(fell.dead[0]).toMatchObject({ id: 'cesar', cause: 'battle', level: 9 })
    expect(revivable(fell, -60).map(d => d.id)).toEqual(['cesar'])
    const def = heroById.cesar
    expect(reviveCost(def, 1)).toBeGreaterThan(reviveCost(def, 6))
    expect(reviveCost(def, 1)).toBeGreaterThan(def.glory)
    expect(revive(fell, 'cesar', 0, { level: 1, cap: 1 }, -60).ok).toBe(false)
    const back = revive(fell, 'cesar', 999, { level: 1, cap: 1 }, -60)
    expect(back.ok).toBe(true)
    expect(back.spent).toBe(reviveCost(def, 1))
    expect(back.slice.recruited[0]).toMatchObject({ id: 'cesar', level: 5, talents: [] })
    expect(back.slice.dead).toHaveLength(0)
    expect(validateHeroes(back.slice)).toEqual([])
    expect(revive(fell, 'cesar', 999, { level: 0, cap: 0 }, -60).ok).toBe(false)
  })

  it('los muertos de viejo o fuera de su fecha histórica no vuelven', () => {
    const s = hire(withAvailable(['cesar']), 'cesar')
    const aged = { ...s, recruited: [], dead: [{ id: 'cesar', year: -44, cause: 'age' as const }] }
    expect(revivable(aged, -44)).toEqual([])
    const fell = heroFell(s, 'cesar', -30).slice
    expect(revivable({ ...fell, fates: { cesar: -44 } }, -30)).toEqual([])
  })
})

describe('efectos con nombre: todos tienen dueño', () => {
  it('cada efecto de cada habilidad está auditado y no hay claves sin estado', () => {
    for (const k of effectKeys) expect(effectStatus[k], k).toBeDefined()
    for (const d of heroDefs) for (const k of d.ability.effect.keys ?? []) expect(effectStatus[k.key], `${d.id}:${k.key}`).toBeDefined()
  })
  it('las habilidades con efectos de ejército aportan modificadores reales', () => {
    const active = (id: string): HeroesState => {
      const s = hire(withAvailable([id]), id)
      return useAbility(s, id).slice
    }
    expect(heroMods(active('cincinato')).recruitCost).toBe(-1)
    expect(heroMods(active('mario')).morale).toBe(5)
    expect(heroMods(active('agripa'))['attack.naval']).toBe(0.5)
    expect(heroMods(active('diocleciano')).armySize).toBe(0.2)
    expect(heroMods(active('estilicon')).armySize).toBe(0.25)
    expect(keyMods.freeArmy!(undefined)).toEqual({ recruitCost: -1 })
  })
  it('las ventajas de batalla dependen del enemigo y de si es naval', () => {
    const active = (id: string) => useAbility(hire(withAvailable([id]), id), id).slice
    expect(battleEdges(active('curio'), { faction: 'carthage' }).mods['attack.infantry']).toBeCloseTo(0.3)
    expect(battleEdges(active('curio'), { faction: 'sabines' }).mods).toEqual({})
    expect(battleEdges(active('germanico'), { faction: 'germans' }).mods['attack.cavalry']).toBeCloseTo(0.3)
    expect(battleEdges(active('aecio'), { faction: 'huns' }).mods['attack.cavalry']).toBeCloseTo(0.25)
    expect(battleEdges(active('trajano'), {}).lootFactor).toBeCloseTo(1.5)
    expect(battleEdges(active('cesar'), {}).lootFactor).toBeCloseTo(1.25)
    expect(battleEdges(active('escipionEmiliano'), {}).siegeFactor).toBeCloseTo(0.5)
    expect(battleEdges(active('fabio'), {}).enemyWeaken).toBeCloseTo(0.1)
    expect(battleEdges(active('duilio'), { naval: true }).corvus).toBeCloseTo(0.5)
    expect(battleEdges(active('duilio'), { naval: false }).corvus).toBe(0)
    expect(battleEdges(active('curio'), { faction: 'carthage' }).notes[0].text).toMatch(/elefantes/)
    expect(battleEdges(undefined, {})).toEqual(noEdges())
  })
})

describe('generales: bonos, mando y sucesión', () => {
  const army = (s: State, patch: Partial<ArmyState>) => ({ ...s, systems: { ...s.systems, army: { ...(s.systems.army as ArmyState), ...patch } } })
  const force = (id: string, general?: string) => ({ id, name: `Legión ${id}`, units: { curiaWarrior: 20 }, general, morale: 60, location: 'roma' as const, orders: 'stay' as const, campaignYears: 0 })
  const base = (heroes: HeroesState) => army({ ...startGame(1), systems: { ...startGame(1).systems, heroes } }, { armies: [force('a1')], nextId: 2 })

  it('el resumen del general muestra nivel, talentos y bonos', () => {
    let s = hire(withAvailable(['camilo']), 'camilo')
    s = { ...s, recruited: s.recruited.map(r => ({ ...r, level: 5, talents: ['m-drill'] })) }
    s = assign(s, 'camilo', 'general', 'a1').slice
    const g = generalSummary(s, 'camilo')!
    expect(g).toMatchObject({ level: 5, talents: ['Disciplina'] })
    expect(g.bonus.join(' ')).toMatch(/moral/)
    expect(g.bonus.join(' ')).toMatch(/ataque de infantería/)
    expect(modLines(roleMods(s.recruited[0], 'idle'))).toEqual([])
    expect(sumMods(roleMods(s.recruited[0], 'general')).morale).toBe(3)
  })

  it('el héroe asignado a una fuerza pasa a mandarla; si la fuerza desaparece, vuelve a la reserva', () => {
    let h = hire(withAvailable(['camilo']), 'camilo')
    h = assign(h, 'camilo', 'general', 'a1').slice
    const s = reconcileGenerals(base(h))
    expect((s.systems.army as ArmyState).armies[0].general).toBe('camilo')
    const gone = reconcileGenerals(army(s, { armies: [] }))
    expect((gone.systems.heroes as HeroesState).recruited[0]).toMatchObject({ role: 'idle' })
  })

  it('un general puesto desde el ejército se adopta sin perder el mando (partidas antiguas)', () => {
    let h = hire(withAvailable(['camilo']), 'camilo')
    h = { ...h, recruited: h.recruited.map(r => ({ ...r, role: 'general' as const })) }
    const s = reconcileGenerals(army(base(h), { armies: [force('a1', 'camilo')] }))
    expect((s.systems.army as ArmyState).armies[0].general).toBe('camilo')
    expect((s.systems.heroes as HeroesState).recruited[0].assignment).toBe('a1')
  })

  it('si el general cae, el mejor héroe en reserva toma el mando y se cuenta en las noticias', () => {
    let h = hire(hire(withAvailable(['camilo', 'cincinato']), 'camilo'), 'cincinato')
    h = assign(h, 'camilo', 'general', 'a1').slice
    let s = reconcileGenerals(base(h))
    s = { ...s, systems: { ...s.systems, heroes: heroFell(s.systems.heroes as HeroesState, 'camilo', 1).slice } }
    // la batalla ya le quitó el mando
    s = army(s, { armies: [force('a1')] })
    const out = succeedGenerals(s, ['a1'])
    expect((out.state.systems.army as ArmyState).armies[0].general).toBe('cincinato')
    expect((out.state.systems.heroes as HeroesState).recruited[0]).toMatchObject({ id: 'cincinato', role: 'general', assignment: 'a1' })
    expect(out.lines[0].text).toMatch(/Cincinato.*releva.*Legión a1/)
  })

  it('sin héroes en reserva la fuerza se queda sin general', () => {
    let h = hire(withAvailable(['camilo']), 'camilo')
    h = assign(h, 'camilo', 'general', 'a1').slice
    let s = reconcileGenerals(base(h))
    s = { ...s, systems: { ...s.systems, heroes: heroFell(s.systems.heroes as HeroesState, 'camilo', 1).slice } }
    const out = succeedGenerals(s, ['a1'])
    expect((out.state.systems.army as ArmyState).armies[0].general).toBeUndefined()
    expect(out.lines).toEqual([])
  })
})
