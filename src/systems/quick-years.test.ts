import { describe, expect, it } from 'vitest'
import './index'
import { dispatch, startGame } from '../game/city'
import { advanceYear } from '../game/year'
import { initialRun } from '../game/timeline'
import { applyWorldEffects } from '../game/world'
import { advanceQuietYears as advance, quickLimit, quickPause } from './quick-years'
import { syncReports } from './reports'
import { worldOf } from './world'
import { withSlice } from './registry'
import { newsPanel } from '../ui/news'

const advanceQuietYears = (state: ReturnType<typeof startGame>) => advance(state, syncReports)

describe('Avance prudente desde el resumen', () => {
  it('conserva los informes, el azar y el resultado del avance manual', () => {
    const state = startGame(7)
    const batch = advanceQuietYears(state)
    expect(quickLimit(state)).toBe(5)
    expect(batch.count).toBeGreaterThan(1)
    expect(batch.count).toBeLessThanOrEqual(5)
    let manual = state
    for (let i = 0; i < batch.count; i++) manual = syncReports(advanceYear(manual))
    expect(batch.state).toEqual(manual)
    expect(state.journal).toHaveLength(0)
  })
  it('respeta el límite menor de partidas antiguas', () => {
    expect(advanceQuietYears({ ...startGame(1), fastLimit: 1 }).count).toBe(1)
  })
  it('no pasa por encima de una obra completada', () => {
    const state = dispatch(startGame(5), { kind: 'build', building: 'quarry' })
    state.works[0].years = 1
    const batch = advanceQuietYears(state)
    expect(batch.count).toBe(1)
    expect(batch.stops).toContainEqual(expect.objectContaining({ kind: 'construction' }))
  })
  it('no automatiza una decisión ni una defensa', () => {
    const s = startGame(6)
    const attack = applyWorldEffects(worldOf(s), { spawn: [{ faction: 'gauls', strength: 700, at: 'roma', target: 'roma' }] }, s.year)
    for (const state of [withSlice(s, 'world', attack), { ...s, revolt: true }]) {
      expect(advanceQuietYears(state).count).toBe(0)
      expect(newsPanel(state, { count: 1, stops: [] })).not.toContain('data-action="advance-quiet"')
    }
  })
  it('reserva al jugador las crisis, los hitos, la escasez y el último turno', () => {
    const state = startGame(5)
    for (const year of [-394, -390, -729, 476]) expect(advanceQuietYears({ ...state, year }).count).toBe(0)
    expect(quickPause(withSlice(state, 'timeline', { ...initialRun(), debt: 1 }))).toContain('derrota')
  })
})
