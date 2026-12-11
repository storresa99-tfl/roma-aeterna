import { describe, expect, it } from 'vitest'
import { resources } from '../data/rules'
import { activeWorkCount, dispatch, startGame, storageCaps, workEta, workRefund } from './city'
import type { ArmyState } from './army'
import { emptyArmy, resolveArmyYear, trainingSchedule } from './army'
import { decode, encode } from './save'
import { advanceYear } from './year'

describe('colas de obras y reclutamiento', () => {
  it('reserva, reordena, reembolsa lo pagado y retoma las obras tras cargar', () => {
    let state = startGame(121)
    state.buildings[0].level = 2
    state.stock = storageCaps(state)
    state = dispatch(state, { kind: 'build', building: 'quarry' })
    state = dispatch(state, { kind: 'build', building: 'granary' })
    state = dispatch(state, { kind: 'build', building: 'academy' })
    state = dispatch(state, { kind: 'upgrade', id: state.buildings[1].id })
    const [active, , first, second] = state.works
    expect(activeWorkCount(state)).toBe(2)
    expect(first.waiting).toBe(true)
    expect(workEta(state, first)).toBeGreaterThan(first.years)
    const reordered = dispatch(state, { kind: 'reorder-work', id: second.building, direction: -1 })
    expect(reordered.works.filter(w => w.waiting).map(w => w.building)).toEqual([second.building, first.building])
    const refund = workRefund(reordered, active)
    const cancelled = dispatch(reordered, { kind: 'cancel-work', id: active.building })
    expect(cancelled.buildings.some(b => b.id === active.building)).toBe(false)
    expect(activeWorkCount(cancelled)).toBe(2)
    for (const resource of resources) expect(cancelled.stock[resource] - reordered.stock[resource]).toBe(refund[resource])
    const restored = decode(encode(cancelled))
    expect(restored?.works).toEqual(cancelled.works)
    expect(advanceYear(restored!).works.some(w => w.waiting)).toBe(false)
  })

  it('conserva una obra de v5 con el formato anterior', () => {
    const state = dispatch(startGame(121), { kind: 'build', building: 'quarry' })
    state.works = state.works.map(({ building, target, years }) => ({ building, target, years }))
    expect(decode(encode(state))?.works).toEqual(state.works)
  })

  it('forma un lote por edificio en paralelo y calcula los plazos acumulados', () => {
    const state = startGame(121)
    const army: ArmyState = emptyArmy()
    const queue = [
      { unit: 'slinger', count: 4, years: 1 },
      { unit: 'slinger', count: 5, years: 1 },
      { unit: 'celeres', count: 4, years: 1 },
      { unit: 'bireme', count: 1, years: 2 },
    ]
    expect(trainingSchedule(queue).map(q => q.eta)).toEqual([1, 2, 1, 2])
    const result = resolveArmyYear({ state, year: state.year, era: 0, mods: {}, roll: () => 0.5 }, { ...army, queue })
    expect(result.slice.garrison.slinger).toBe(4)
    expect(result.slice.garrison.celeres).toBe((army.garrison.celeres ?? 0) + 4)
    expect(result.slice.queue.map(q => q.years)).toEqual([1, 1])
  })
})
