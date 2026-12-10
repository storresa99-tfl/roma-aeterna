import { describe, expect, it } from 'vitest'
import { startGame } from '../game/city'
import type { State } from '../game/types'
import { burning, finishedWorks, unrest, upgradable, workProgress } from './signals'

const rich = (state: State): State => ({
  ...state,
  stock: { wheat: 400, wood: 400, stone: 400, iron: 100, coins: 800 },
  // a taller Forum lets the other buildings go up a level
  buildings: state.buildings.map(b => (b.kind === 'forum' ? { ...b, level: 4 } : b)),
})

describe('scene signals', () => {
  it('an old save with no event slice, no journal and no works shows nothing', () => {
    const s = startGame(7)
    s.systems = {}
    expect(burning(s)).toEqual([])
    expect(unrest(s)).toBe(0)
    expect(s.works).toEqual([])
  })
  it('upgradable buildings are those that can start a work now', () => {
    const s = rich(startGame(1))
    const up = upgradable(s)
    expect(up.length).toBeGreaterThan(0)
    expect(up.every(b => b.level > 0 && b.kind !== 'wall')).toBe(true)
    // no builder free -> nothing to upgrade
    const busy = { ...s, works: s.buildings.slice(0, 2).map(b => ({ building: b.id, target: b.level + 1, years: 1 })) }
    expect(upgradable(busy).length).toBeLessThan(up.length)
    // a revolt blocks every work
    expect(upgradable({ ...s, revolt: true })).toEqual([])
  })
  it('work progress goes from 0 to 1 as the years pass', () => {
    const s = rich(startGame(1))
    const b = s.buildings[1]
    const total = 3
    const at = (years: number) => workProgress({ ...s, works: [{ building: b.id, target: b.level + 1, years }] }, b.id)
    expect(at(total)).toBeLessThanOrEqual(at(1))
    expect(at(1)).toBeGreaterThanOrEqual(0)
    expect(at(1)).toBeLessThanOrEqual(1)
    expect(workProgress(s, b.id)).toBe(0)
  })
  it('a fire event sets a few buildings alight, deterministically, for a couple of years', () => {
    const s = rich(startGame(9))
    s.year = 100
    s.systems = { ...s.systems, events: { log: [{ id: 'fire', year: 99 }], pending: [] } }
    const a = burning(s)
    expect(a.length).toBeGreaterThan(0)
    expect(a.length).toBeLessThanOrEqual(2)
    expect(burning(s)).toEqual(a)
    expect(a.every(id => s.buildings.find(b => b.id === id)!.kind !== 'forum')).toBe(true)
    expect(burning({ ...s, year: 103 })).toEqual([])
    // the Great Fire of Rome burns more; a pending decision burns too
    const great = { ...s, systems: { ...s.systems, events: { log: [], pending: [{ id: 'fire-rome', year: 100 }] } } }
    expect(burning(great).length).toBeGreaterThanOrEqual(a.length)
    // other events do not
    expect(burning({ ...s, systems: { ...s.systems, events: { log: [{ id: 'flood', year: 99 }], pending: [] } } })).toEqual([])
  })
  it('unrest: revolt is the full alarm, low happiness a mild one', () => {
    const s = startGame(3)
    expect(unrest({ ...s, revolt: true })).toBe(2)
    expect(unrest(s)).toBe(0)
    const sad = { ...s, journal: [{ year: 1, happinessAfter: 22 } as never] }
    expect(unrest(sad)).toBe(1)
    expect(unrest({ ...s, journal: [{ year: 1, happinessAfter: 60 } as never] })).toBe(0)
  })
  it('finished works are the buildings whose work ended between two states of the same game', () => {
    const s = rich(startGame(5))
    const b = s.buildings[1]
    const before: State = { ...s, works: [{ building: b.id, target: b.level + 1, years: 1 }] }
    const after: State = { ...s, year: s.year + 1, works: [], buildings: s.buildings.map(x => (x.id === b.id ? { ...x, level: x.level + 1 } : x)) }
    expect(finishedWorks(before, after)).toEqual([b.id])
    expect(finishedWorks(undefined, after)).toEqual([])
    // loading an older game (year goes back) never counts as a finished work
    expect(finishedWorks(after, before)).toEqual([])
  })
})
