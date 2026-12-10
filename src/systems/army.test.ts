import { describe, expect, it } from 'vitest'
import '../systems'
import { startGame } from '../game/city'
import { withBuildings } from '../game/test-state'
import { advanceYear } from '../game/year'
import { initSystems, pageById, registerSystem, registeredSystems, seededRoll, type BattleOutcome, type BattleRequest, type PageResult, type UiContext } from './registry'
import type { State } from '../game/types'
import type { ArmyState } from '../game/army'

const ui = (): UiContext => ({ view: {}, year: -753, era: 0, roll: seededRoll(7).roll })
const slice = (s: State) => s.systems.army as ArmyState
const click = (page: string, state: State, u: UiContext, action: string, value = ''): PageResult | undefined =>
  pageById(page)!.click!(action, value, state, u, {} as HTMLElement)
const apply = (state: State, r?: PageResult) => r?.state ?? state

describe('sistema del ejército', () => {
  it('una partida nueva trae el slice vacío', () => {
    const s = startGame(1)
    expect(slice(s)).toMatchObject({ garrison: {}, armies: [], fleets: [], queue: [] })
  })

  it('las partidas antiguas reciben el slice', () => {
    const s = startGame(1)
    const old = { ...s, systems: { ...s.systems } }
    delete old.systems.army
    expect(slice(initSystems(old))).toBeDefined()
  })

  it('sin Cuartel no se recluta infantería', () => {
    const s = startGame(1)
    const u = ui()
    pageById('army')!.render(s, '', u)
    click('army', s, u, 'army-tab', 'recruit')
    const res = click('army', s, u, 'army-recruit', 'curiaWarrior')
    expect(res?.state).toBeUndefined()
    expect(res?.toast?.kind).toBe('error')
  })

  it('recluta en 753 a. C. por clics: gasta recursos y encola unidades', () => {
    let s = withBuildings(startGame(1), 'barracks')
    const u = ui()
    pageById('army')!.render(s, '', u)
    const r = click('army', s, u, 'army-tab', 'recruit')
    expect(r).toEqual({})
    const before = s.stock
    const res = click('army', s, u, 'army-recruit', 'curiaWarrior')
    s = apply(s, res)
    expect(res?.state).toBeDefined()
    expect(slice(s).queue[0]).toMatchObject({ unit: 'curiaWarrior', count: 1 })
    expect(s.stock.coins).toBeLessThan(before.coins)
  })

  it('un año con tropas cobra mantenimiento', () => {
    let s = startGame(1)
    s = { ...s, systems: { ...s.systems, army: { ...slice(s), garrison: { curiaWarrior: 40 } } } }
    const plain = advanceYear(startGame(1))
    const withTroops = advanceYear(s)
    expect(withTroops.stock.wheat).toBeLessThan(plain.stock.wheat)
    expect(withTroops.stock.coins).toBeLessThan(plain.stock.coins)
  })

  it('flujo completo de batalla por clics: produce un BattleOutcome y llama a applyBattle', () => {
    let s = startGame(1)
    const seen: BattleOutcome[] = []
    const keep = registeredSystems().find(x => x.key === 'army')!
    registerSystem({ ...keep, onBattle: (st, o) => { seen.push(o); return st } })
    const u = ui()
    const request: BattleRequest = { kind: 'defend', region: 'roma', enemy: { faction: 'sabines' as never, strength: 60, name: 'Sabinos' } }
    u.view.battleRequest = { ...request, enemy: { strength: 60, name: 'Sabinos' } }
    const html = pageById('battle')!.render(s, '', u)
    expect(html).toContain('Informe de exploradores')
    s = apply(s, click('battle', s, u, 'battle-next'))
    s = apply(s, click('battle', s, u, 'battle-pick', 'testudo'))
    s = apply(s, click('battle', s, u, 'battle-confirm'))
    const end = click('battle', s, u, 'battle-close')!
    expect(end.close).toBe(true)
    expect(seen).toHaveLength(1)
    expect(seen[0]).toMatchObject({ kind: 'defend', region: 'roma' })
    expect(['crushing', 'victory', 'defeat', 'disaster']).toContain(seen[0].result)
    expect(u.view.battle).toBeUndefined()
    registerSystem(keep)
  })
})
