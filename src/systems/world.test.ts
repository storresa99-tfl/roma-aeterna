import { describe, expect, it, vi } from 'vitest'
import '../systems'
import { startGame, dispatch } from '../game/city'
import type { RegionId } from '../game/contracts'
import type { State } from '../game/types'
import { describeEvent } from '../game/events'
import { applyWorldEffects, validateWorld } from '../game/world'
import { advanceYear } from '../game/year'
import {
  applyBattle, globalMods, initSystems, pageById, pageForAction, pendingDecisions, registerPage, validateSystems,
  type BattleRequest, type UiContext,
} from './registry'
import type { MapAction } from '../ui/map-lazy'
import { activePrices, applyEventEffects, attackRequest, endFacts, eventsOf, gameEnded, worldOf } from './world'

let mapActions: ((action: MapAction, region: RegionId) => void) | undefined
vi.mock('../ui/map-lazy', async original => ({
  ...(await original<typeof import('../ui/map-lazy')>()),
  mountMap: (_root: unknown, _data: unknown, onAction: typeof mapActions) => {
    mapActions = onAction
    return { update() {}, select() {}, focus() {}, destroy() {} }
  },
}))

const ui = (): UiContext => ({ view: {}, year: -753, era: 0, roll: () => 0.5 })
const click = (state: State, action: string, value: string, context = ui()) =>
  pageForAction(action)!.click!(action, value, state, context, {} as HTMLElement)

/** Avanza `years` años seguros: resuelve las revueltas con una concesión y deja las decisiones pendientes sin contestar. */
function run(initial: State, years: number, check?: (s: State) => void) {
  let state = initial
  for (let i = 0; i < years; i++) {
    if (state.revolt) state = dispatch(state, { kind: 'resolve', choice: 'repress' })
    state = advanceYear(state)
    check?.(state)
  }
  return state
}

describe('sistema world + events', () => {
  it('una partida nueva tiene los dos slices y valida', () => {
    const state = startGame(1)
    expect(worldOf(state).regions.roma.owner).toBe('rome')
    expect(eventsOf(state).pending).toEqual([])
    expect(validateSystems(state)).toBe(true)
    expect(pageById('map')).toBeDefined()
    expect(pageById('event')).toBeDefined()
    expect(pageById('threat')).toBeDefined()
    expect(pageById('ending')).toBeDefined()
  })

  it('las partidas antiguas reciben los slices con initSystems', () => {
    const old = { ...startGame(1), systems: {} }
    const state = initSystems(old)
    expect(worldOf(state)).toBeDefined()
    expect(eventsOf(state).cooldown).toBeGreaterThan(0)
    expect(state.systems.events).toBeDefined()
    expect(validateSystems(state)).toBe(true)
  })

  it('30 años acelerados no fallan y el mundo sigue siendo coherente', () => {
    const state = run(startGame(7), 30, s => {
      expect(validateWorld(worldOf(s))).toEqual([])
      expect(validateSystems(s)).toBe(true)
    })
    expect(state.journal).toHaveLength(30)
    expect(state.journal.some(e => e.chronicle?.length)).toBe(true)
  })

  it('una decisión pendiente se resuelve desde la página y abre la siguiente o cierra', () => {
    let state = startGame(7)
    for (let i = 0; i < 60 && !eventsOf(state).pending.length; i++) state = run(state, 1)
    const pending = eventsOf(state).pending[0]
    expect(pending).toBeDefined()
    expect(pendingDecisions(state).some(p => p.page === 'event' && p.value === pending.id)).toBe(true)
    expect(pageById('event')!.render(state, pending.id, ui())).toContain('data-action="event-choose"')
    const option = describeEvent(pending, state.stock).options.find(o => o.affordable)!
    const result = click(state, 'event-choose', `${pending.id}/${option.id}`)!
    expect(eventsOf(result.state!).pending.find(p => p.id === pending.id)).toBeUndefined()
    expect(eventsOf(result.state!).log.at(-1)).toMatchObject({ id: pending.id, option: option.id })
    expect(result.state!.journal.at(-1)!.chronicle!.length).toBeGreaterThan(0)
    expect(result.toast?.kind).toBe('ok')
    expect(result.state!.stock.coins).toBeGreaterThanOrEqual(0)
  })

  it('los efectos con duración alimentan los modificadores y caducan', () => {
    const base = startGame(3)
    const next = applyEventEffects(base, { happiness: 4, mods: [{ mods: { taxes: 0.1 }, years: 2 }], prices: { wine: { pct: 0.5, years: 2 } } })
    expect(globalMods(next).happiness).toBe(4)
    expect(globalMods(next).taxes).toBeCloseTo(0.1)
    expect(activePrices(next)).toEqual([{ good: 'wine', pct: 0.5 }])
    const later = run(next, 3)
    expect(globalMods(later).taxes ?? 0).toBe(0)
    expect(globalMods(later).happiness ?? 0).toBe(0)
    expect(activePrices(later)).toEqual([])
  })

  it('un ataque desde el mapa crea una petición y abre la elección de fuerza', () => {
    const state = startGame(1)
    const request = attackRequest(state, 'latium')!
    expect(request).toMatchObject({ kind: 'attack', region: 'latium' })
    expect(request.enemy.strength).toBeGreaterThan(0)
    expect(attackRequest(state, 'roma')).toBeUndefined()
    expect(attackRequest(state, 'britannia')).toBeUndefined() // aún no aparece en la época 0

    registerPage({ id: 'battle', title: () => 'Batalla', render: () => '' })
    const root = { style: {} } as HTMLElement
    const context = ui()
    const done: unknown[] = []
    const cleanup = pageById('map')!.mount!(root, state, '', context, r => done.push(r))
    mapActions!('map-attack', 'latium')
    expect(done).toEqual([{ open: { page: 'battle-force' } }])
    expect(context.view.battleRequest).toMatchObject({ kind: 'attack', region: 'latium' } satisfies Partial<BattleRequest>)
    mapActions!('map-info', 'latium')
    expect(done.at(-1)).toEqual({ open: { page: 'region', value: 'latium' } })
    expect(pageById('region')!.render(state, 'latium', ui())).toContain('Lacio')
    if (cleanup) cleanup()
  })

  it('ganar un ataque conquista la región; perder una defensa la entrega', () => {
    const state = startGame(1)
    const won = applyBattle(state, { kind: 'attack', region: 'latium', enemy: { strength: 20 }, result: 'victory', won: true })
    // Vencer no basta: la plaza espera que el jugador elija su destino (y si no elige, pasa a provincia al acabar el año).
    expect(worldOf(won).regions.latium.owner).not.toBe('rome')
    expect(worldOf(won).settling).toEqual([{ region: 'latium', year: state.year, via: 'battle' }])
    expect(pendingDecisions(won)).toContainEqual(expect.objectContaining({ page: 'settle', value: 'latium' }))
    const settled = pageById('settle')!.click!('settle-choose', 'latium/province', won, ui(), {} as HTMLElement)!.state!
    expect(worldOf(settled).regions.latium).toMatchObject({ owner: 'rome', status: 'province' })
    expect(worldOf(settled).settling).toEqual([])
    const lost = applyBattle(state, { kind: 'attack', region: 'latium', enemy: { strength: 20 }, result: 'defeat', won: false })
    expect(worldOf(lost).regions.latium.owner).not.toBe('rome')

    // Un ejército extranjero ya delante de Roma: amenaza pendiente y defensa desde la página.
    const world = applyWorldEffects(worldOf(state), { spawn: [{ faction: 'gauls', strength: 900, at: 'roma', target: 'roma' }] }, state.year)
    const siege = { ...state, year: -500, systems: { ...state.systems, world } }
    const army = world.armies[0]
    const threat = pendingDecisions(siege).find(p => p.page === 'threat')
    expect(threat).toMatchObject({ value: String(army.id) })
    const context = ui()
    const opened = click(siege, 'threat-defend', String(army.id), context)
    expect(opened?.open?.page).toBe('battle')
    expect(context.view.battleRequest).toMatchObject({ kind: 'defend', region: 'roma', foreignArmy: army.id })
    const defended = applyBattle(siege, { ...(context.view.battleRequest as BattleRequest), result: 'victory', won: true })
    expect(worldOf(defended).armies).toHaveLength(0)
    const fallen = applyBattle(siege, { ...(context.view.battleRequest as BattleRequest), result: 'defeat', won: false })
    expect(worldOf(fallen).regions.roma.owner).toBe('gauls')
  })

  it('el epílogo aparece al jugar el 476 y tras cerrarlo no vuelve', () => {
    let state = run(startGame(2), 1)
    expect(gameEnded(state)).toBe(false)
    state = { ...state, year: 476, journal: [{ ...state.journal[0], year: 476 }] }
    expect(gameEnded(state)).toBe(true)
    expect(endFacts(state).score).toBeGreaterThan(0)
    expect(pendingDecisions(state)[0]).toMatchObject({ page: 'ending' })
    expect(pageById('ending')!.render(state, '', ui())).toContain('Roma sigue en pie')
    const closed = click(state, 'ending-close', '')!
    // Tras el epílogo se abre la puntuación de la campaña (src/systems/campaign.ts).
    expect(closed.close || closed.open?.page === 'campaign').toBe(true)
    expect(pendingDecisions(closed.state!).some(p => p.page === 'ending')).toBe(false)
  })
})
