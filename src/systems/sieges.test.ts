import { describe, expect, it } from 'vitest'
import './index'
import { addRecruits, emptyArmy, formArmy, type ArmyState } from '../game/army'
import { startGame } from '../game/city'
import { decode, encode } from '../game/save'
import { advanceSieges, siegeOf, type SiegeState } from '../game/sieges'
import { reportsOf } from './reports'
import { pageById, pageForAction, withSlice, type UiContext } from './registry'
import { campaignSieges } from './sieges'
import { syncSubjects } from './trade'
import { worldOf } from './world'

const ui: UiContext = { year: -753, era: 0, view: {}, roll: () => 0 }
const click = (action: string, value: string, state: ReturnType<typeof startGame>) =>
  pageForAction(action)!.click!(action, value, state, ui, {} as HTMLElement)

describe('asedios en campaña', () => {
  it('mantiene el cerco en v5 y la rendición se registra como alianza', () => {
    const troops = formArmy(addRecruits(emptyArmy(), { curiaWarrior: 32 }), 'Primera', { curiaWarrior: 32 })
    if (!troops.ok) throw new Error(troops.error)
    let state = withSlice(startGame(5), 'army', troops.slice)
    expect(click('siege-start',`latium:${troops.id}`,state)?.open?.page).toBe('attack-gate')
    state=click('gate-confirm','latium',state)!.state!
    const result = click('siege-start', `latium:${troops.id}`, state)
    expect(result?.state).toBeDefined()
    state = decode(encode(result!.state!))
    expect(click('siege-surrender', 'latium', state)?.state).toBeUndefined()
    const active = campaignSieges(state)
    const army = state.systems.army as ArmyState
    const next = advanceSieges({ state, year: state.year, era: 0, mods: {}, roll: () => 0 },
      active, army, worldOf(state))
    expect(next.stock.wheat).toBeLessThan(state.stock.wheat)
    expect(next.lines.some(line => line.text.includes('bajas'))).toBe(true)
    expect(next.slice.active[0].supplies).toBeLessThan(100)

    const ripe: SiegeState = { active: [{ ...siegeOf(next.slice, 'latium')!, supplies: 0, breach: 76 }] }
    state = withSlice(withSlice(state, 'sieges', ripe), 'army', next.army)
    expect(click('siege-assault', 'latium', state)?.open?.page).toBe('battle')
    expect(ui.view.battleRequest).toMatchObject({ force: troops.id, walls: 1 })
    const surrender = click('siege-surrender', 'latium', state)!
    expect(surrender.open).toEqual({ page: 'settle', value: 'latium' }) // la rendición ofrece las mismas salidas que una victoria
    expect(worldOf(surrender.state!).regions.latium.owner).not.toBe('rome')
    expect(worldOf(surrender.state!).settling?.[0]).toMatchObject({ region: 'latium', via: 'siege' })
    const after = pageById('settle')!.click!('settle-choose', 'latium/ally', surrender.state!, ui, {} as HTMLElement)!.state!
    expect(worldOf(after).regions.latium).toMatchObject({ owner: 'rome', status: 'ally' })
    expect(syncSubjects(after).cities.find(city => city.region === 'latium')?.status).toBe('ally')
    expect(campaignSieges(after).active).toEqual([])
    expect((after.systems.army as ArmyState).armies[0]).toMatchObject({ location: 'latium', orders: 'stay' })
    expect(reportsOf(after).items.some(report => report.detail?.includes('se rinde'))).toBe(true)
  })
})
