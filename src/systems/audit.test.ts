import { describe, expect, it } from 'vitest'
import './index'
import { rules } from '../data/rules'
import { builderCount, dispatch, startGame, storageCaps } from '../game/city'
import { intelligenceSeed } from '../game/combat'
import type { ArmyState } from '../game/army'
import type { YearContext } from '../game/contracts'
import { chooseOption, describeEvent, initEvents, resolveEventsYear } from '../game/events'
import { decode, encode } from '../game/save'
import type { State } from '../game/types'
import { advanceYear, economy, fastStop } from '../game/year'
import { pageById, pendingDecisions, withSlice, type UiContext } from './registry'
import { applyEventEffects, attackRequest, campaignStrength, eventsOf, festivalPrice, timedPolicyNews, worldOf } from './world'

const ui = (state: State): UiContext => ({ view: {}, era: 0, year: state.year, roll: () => 0.1 })
const action = (state: State, view: UiContext, page: string, command: string, value = '') =>
  pageById(page)!.click!(command, value, state, view, {} as HTMLElement)
const render = (state: State, view: UiContext, page: string, value = '') => pageById(page)!.render(state, value, view)
const army = (state: State) => state.systems.army as ArmyState

describe('campaña desde el mapa', () => {
  it('elige un ejército, aplica bajas y botín con la orden y conserva provincia y boletín al recargar', () => {
    const initial = startGame(17)
    let state = withSlice(initial, 'army', {
      ...army(initial), nextId: 2,
      armies: [{ id: 'a1', name: 'Ejército de prueba', units: { curiaWarrior: 120 },
        location: 'roma', orders: 'stay', morale: 80, campaignYears: 0 }],
    } satisfies ArmyState)
    state.stock.wheat = storageCaps(state).wheat
    const view = ui(state)
    expect(action(state, view, 'map', 'map-campaign', 'latium')?.open?.page).toBe('battle-force')
    expect(render(state, view, 'battle-force')).toContain('Ejército de prueba · 120 efectivos')
    expect(action(state, view, 'battle-force', 'campaign-send', 'missing')?.toast?.kind).toBe('error')
    expect(action(state, view, 'battle-force', 'campaign-send', 'a1')?.open?.page).toBe('attack-gate')
    const confirmed=action(state,view,'attack-gate','gate-confirm','latium')!
    expect(confirmed.open?.page).toBe('battle')
    state=confirmed.state!
    expect(render(state, view, 'battle')).toContain('Ejército de prueba') // informe de la fuerza asignada
    action(state, view, 'battle', 'battle-next')
    expect(render(state, view, 'battle')).toMatch(/data-action="battle-confirm" disabled/)
    expect(action(state, view, 'battle', 'battle-confirm')?.state).toBeUndefined()
    action(state, view, 'battle', 'battle-pick', 'testudo')
    const after = action(state, view, 'battle', 'battle-confirm')!.state!
    expect(after.stock.coins).toBeGreaterThan(state.stock.coins)
    expect(after.stock.wheat).toBe(state.stock.wheat)
    expect(after.warriors).toBe(state.warriors)
    expect(army(after).armies[0].units.curiaWarrior).toBeLessThan(120)
    expect(army(after).armies[0].location).toBe('latium')
    expect(worldOf(after).regions.latium.owner).not.toBe('rome') // espera la decisión del jugador
    expect(render(after, view, 'battle')).toContain('Lacio ha sido vencida')
    expect(action(after, view, 'battle', 'battle-close')).toEqual({ open: { page: 'settle', value: 'latium' } })
    expect(render(after, view, 'settle', 'latium')).toContain('necesita')
    const chosen = action(after, view, 'settle', 'settle-choose', 'latium/province')!
    expect(chosen.open).toEqual({ page: 'settle', value: 'latium' }) // paso de guarnición
    const settled = chosen.state!
    expect(worldOf(settled).regions.latium.owner).toBe('rome')
    expect(render(settled, view, 'provinces')).toContain('Lacio')
    expect(action(settled, view, 'battle', 'battle-confirm')).toBeUndefined()
    const saved = decode(encode(settled))
    expect(attackRequest(saved, 'latium')).toBeUndefined()
    const next = advanceYear(saved)
    expect(next.journal.at(-1)?.news?.some(item => item.title.includes('Botín ingresado'))).toBe(true)
    expect(worldOf(next).campaignNews).toEqual([])
  })

  it('permite retirarse, volver al mapa y reabrir el mismo informe durante el año', () => {
    const state = startGame(5)
    const view = ui(state)
    const launch = () => {
      action(state, view, 'map', 'map-campaign', 'latium')
      action(state, view, 'battle-force', 'campaign-send', 'garrison')
      return render(state, view, 'battle')
    }
    // Las ilustraciones SVG llevan ids únicos por llamada: se comparan sin ellos.
    const stable = (html: string) => html.replace(/ id="ra[^"]*"/g, '').replace(/url\(#ra[^)]*\)/g, 'url(#)').replace(/href="#ra[^"]*"/g, 'href="#"').replace(/aria-labelledby="ra[^"]*"/g, '')
    const first = stable(launch())
    expect(action(state, view, 'battle', 'battle-close')).toEqual({ open: { page: 'map', value: 'latium' } })
    expect(stable(launch())).toBe(first)
    expect(action(state, view, 'map', 'map-open', 'veii')?.open).toEqual({ page: 'map', value: 'veii' })
    expect(intelligenceSeed(state.seed, state.year, 'latium', false)).not.toBe(intelligenceSeed(state.seed, state.year + 1, 'latium', false))
    expect(campaignStrength({ ...state, year: state.year + 30 }, 'latium')).toBeGreaterThan(campaignStrength(state, 'latium'))
  })
})

describe('ritmo, economía y decisiones de varios años', () => {
  it('ofrece obras desde el inicio y un tercer constructor al alcanzar el umbral', () => {
    const state = startGame(5)
    expect(dispatch(state, { kind: 'build', building: 'quarry' }).works).toHaveLength(1)
    expect(builderCount(state)).toBe(2)
    expect(builderCount({ ...state, people: rules.thirdBuilderPopulation })).toBe(3)
    const higher = structuredClone(state)
    higher.buildings[0].level = 4
    expect(economy(higher).upkeep).toBeGreaterThan(economy(state).upkeep + 12)
  })

  it('cobra la fiesta una sola vez mientras dura y la crónica recoge su caducidad', () => {
    const state = startGame(11)
    const view = ui(state)
    const next = action(state, view, 'festival', 'festival-celebrate')!.state!
    expect(next.stock.coins).toBe(state.stock.coins - festivalPrice(state))
    expect(action(next, view, 'festival', 'festival-celebrate')?.toast?.kind).toBe('error')
    expect(timedPolicyNews(next)).toEqual(expect.arrayContaining([expect.objectContaining({ title: 'Fiesta pública' })]))
    let current = next
    for (let i = 0; i < rules.festival.years; i++) current = advanceYear(current)
    expect(timedPolicyNews(current).some(line => line.title === 'Fiesta pública')).toBe(false)
    expect(current.journal.at(-1)?.chronicle?.some(line => line.text.includes('Fiesta pública: termina'))).toBe(true)
  })

  it('congela los precios según el saldo al recibir el evento y permite aplazar si falta todo', () => {
    const pending = { id: 'embassy', year: -743, adapted: false, treasury: 1700 }
    const original = { ...initEvents(), pending: [pending] }
    const option = describeEvent(pending, { coins: 101 }).options[0]
    expect(option.effects.stock?.coins).toBe(-102)
    expect(option.affordable).toBe(false)
    expect(chooseOption(original, 'embassy', 'welcome', { coins: 102 }).effects.stock?.coins).toBe(-102)
    const flood = { id: 'flood', year: -741, adapted: false }
    expect(describeEvent(flood, {}).options.at(-1)?.id).toBe('postpone-emergency')
    expect(chooseOption({ ...initEvents(), pending: [flood] }, 'flood', 'postpone-emergency', {}).effects.happiness).toBe(-2)
  })

  it('sigue la cadena de incendio durante una recarga y aplica la producción de una mina', () => {
    const state = startGame(13)
    const fire = { id: 'fire', year: -746, adapted: false, treasury: 300 }
    const outcome = chooseOption({ ...eventsOf(state), pending: [fire] }, 'fire', 'rebuild', state.stock, -746)
    const saved = decode(encode(withSlice(state, 'events', outcome.slice)))
    const facts = { stock: state.stock, held: ['roma'] as const, people: state.people }
    const ctx = (year: number): YearContext => ({ state, year, era: 0, mods: {}, roll: () => 0.5 })
    expect(resolveEventsYear(ctx(-744), eventsOf(saved), facts).pending.some(p => p.id === 'fire-watch')).toBe(false)
    const later = resolveEventsYear(ctx(-743), eventsOf(saved), facts)
    expect(later.pending.some(p => p.id === 'fire-watch')).toBe(true)
    expect(later.signals).toContain('choice')
    const mine = describeEvent({ id: 'mine', year: -745, adapted: false }).options[0]
    const developed = applyEventEffects(state, mine.effects, 'Mina')
    expect(advanceYear(developed).stock.iron).toBeGreaterThan(state.stock.iron)
  })

  it('reserva las paradas para intervenciones y activa las candidaturas que se pueden pagar', () => {
    const state = advanceYear(startGame(1))
    const entry = state.journal[0]
    expect(fastStop({ ...entry, stops: [{ kind: 'construction', building: 'house', level: 1 }] }, 1, 10)).toEqual([])
    expect(fastStop({ ...entry, stops: [{ kind: 'choice' }] }, 1, 10)).toEqual([{ kind: 'choice' }])
    const heroes = withSlice(state, 'heroes', { ...(state.systems.heroes as object), available: ['romulo'] })
    expect(pendingDecisions(heroes).some(item => item.page === 'heroes')).toBe(false)
  })
})
