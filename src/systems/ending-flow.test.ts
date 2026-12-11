import { describe, expect, it } from 'vitest'
import '../systems'
import { startGame } from '../game/city'
import { canSack, earlyDefeat, endState, safetyNet } from '../game/ending'
import { decode, encode, encodePretty } from '../game/save'
import type { State } from '../game/types'
import { applyWorldEffects, resolveWorldYear, worldRules } from '../game/world'
import { advanceYear } from '../game/year'
import { applyBattle, pageById, pendingDecisions, withSlice } from './registry'
import { eventsOf, gameEnded, worldOf, endFacts } from './world'
import { atTheGates, endButtons, gameOverDock, threatChipHtml, threats } from '../ui/ending-ui'

const withWorld = (state: State, world: ReturnType<typeof worldOf>): State => withSlice(state, 'world', world)
function besieged(state: State, strength: number, year = state.year): State {
  const world = applyWorldEffects({ ...worldOf(state), armies: [] }, { spawn: [{ faction: 'gauls', strength, at: 'roma', target: 'roma' }] }, year)
  return withWorld(state, world)
}
const withJournal = (state: State): State => advanceYear(state)
const calm = (state: State): State => withWorld(state, { ...worldOf(state), armies: [] })

describe('guardado compacto', () => {
  it('encode no lleva sangrías, es mucho menor y decode admite compacto y con sangrías (v5)', () => {
    const state = withJournal(startGame(7))
    const compact = encode(state)
    const pretty = encodePretty(state)
    expect(compact).not.toContain('\n')
    expect(compact.length).toBeLessThan(pretty.length * 0.7)
    expect(JSON.parse(compact).version).toBe(5)
    expect(decode(compact).year).toBe(state.year)
    expect(decode(pretty).year).toBe(state.year)
    expect(JSON.stringify(decode(compact))).toBe(JSON.stringify(decode(pretty)))
  })
})

describe('derrota y final', () => {
  it('perder la capital es derrota aunque queden otras regiones', () => {
    expect(earlyDefeat({ held: ['latium'], people: 100 })).toBe(true)
    expect(earlyDefeat({ held: ['roma', 'latium'], people: 100 })).toBe(false)
  })

  it('tras caer Roma la partida está terminada: solo queda el final pendiente y no reaparecen pasos de campaña', () => {
    let state = withJournal(startGame(3))
    expect(gameEnded(state)).toBe(false)
    const world = worldOf(state)
    state = withWorld(state, { ...world, regions: { ...world.regions, roma: { ...world.regions.roma, owner: 'gauls', status: 'independent' } } })
    state = withSlice(state, 'campaign', { ...(state.systems.campaign as object), pending: [{ chain: 'x', step: 'y', year: state.year }] })
    expect(endState(endFacts(state))).toBe('defeat')
    expect(gameEnded(state)).toBe(true)
    expect(pendingDecisions(state).map(d => d.page)).toEqual(['ending'])
    // Tras cerrar el epílogo, nada vuelve a abrirse.
    const closed = withSlice(state, 'events', { ...eventsOf(state), ended: true })
    expect(pendingDecisions(closed).filter(d => d.page === 'campaign-step' || d.page === 'event' || d.page === 'threat')).toEqual([])
  })

  it('la pantalla de derrota ofrece cargar, nueva partida y crónica; la de 476, nueva partida', () => {
    const defeat = endButtons(true)
    for (const a of ['ending-load', 'ending-new', 'ending-chronicle']) expect(defeat).toContain(a)
    expect(endButtons(false)).toContain('ending-new')
    expect(gameOverDock(true)).toContain('Roma ha caído')
    let state = withJournal(startGame(3))
    state = { ...state, year: 476, journal: [{ ...state.journal[0], year: 476 }] }
    const html = pageById('ending')!.render(state, '', { view: {}, year: 476, era: 6, roll: () => 0.5 })
    expect(html).toContain('ending-new')
  })
})

describe('amenaza y guarnición', () => {
  it('detecta el ejército a las puertas, avisa de guarnición insuficiente y muestra el chip', () => {
    const state = besieged(withJournal(startGame(5)), 5000)
    const list = threats(state)
    expect(list[0]).toMatchObject({ siege: true, region: 'roma', weak: true })
    expect(atTheGates(state)).toHaveLength(1)
    const chip = threatChipHtml(state)
    expect(chip).toContain('alert-threat')
    expect(chip).toContain('Guarnición insuficiente')
    const card = pageById('threat')!.render(state, String(list[0].army.id), { view: {}, year: state.year, era: 0, roll: () => 0.5 })
    expect(card).toContain('Guarnición insuficiente')
    const confirm = pageById('year-confirm')!.render(state, 'end', { view: {}, year: state.year, era: 0, roll: () => 0.5 })
    expect(confirm).toContain('Defender')
    expect(confirm).toContain('Pasar el año')
    expect(confirm).toContain('data-value="end"')
  })

  it('sin amenaza no hay chip ni confirmación', () => {
    const state = calm(withJournal(startGame(5)))
    expect(atTheGates(state)).toHaveLength(0)
    expect(threatChipHtml(state)).toBe('')
  })

  it('con una guarnición fuerte no avisa', () => {
    const state = besieged(withJournal(startGame(5)), 20)
    expect(threats(state)[0].weak).toBe(false)
    expect(threatChipHtml(state)).not.toContain('Guarnición insuficiente')
  })
})

describe('red de seguridad de las primeras eras', () => {
  it('canSack solo antes del límite y una vez', () => {
    expect(canSack(safetyNet.untilYear - 1, false)).toBe(true)
    expect(canSack(safetyNet.untilYear - 1, true)).toBe(false)
    expect(canSack(safetyNet.untilYear, false)).toBe(false)
  })

  const siegeWorld = (year: number, sacked?: number) => {
    const base = worldOf(startGame(1))
    const world = applyWorldEffects({ ...base, sacked }, { spawn: [{ faction: 'gauls', strength: 99999, at: 'roma', target: 'roma' }] }, year)
    world.armies[0].siege = worldRules.siegeYears - 1
    return world
  }
  const ctx = (year: number) => ({ year, roll: () => 0.5, mods: {} }) as never
  const facts = { armyPower: 1, attitude: {}, garrisons: {} }

  it('la primera caída antes del 600 a. C. deja Roma saqueada pero en pie', () => {
    const out = resolveWorldYear(ctx(-700), siegeWorld(-700), facts)
    expect(out.slice.regions.roma.owner).toBe('rome')
    expect(out.slice.sacked).toBe(-700)
    expect(out.lost).toEqual([])
    expect(out.slice.armies).toHaveLength(0)
  })
  it('la segunda caída, o una posterior al límite, entrega Roma', () => {
    expect(resolveWorldYear(ctx(-700), siegeWorld(-700, -710), facts).slice.regions.roma.owner).toBe('gauls')
    expect(resolveWorldYear(ctx(-500), siegeWorld(-500), facts).slice.regions.roma.owner).toBe('gauls')
  })
  it('el saqueo en un año real cuesta población y tropas y no acaba la partida', () => {
    let state = withJournal(startGame(9))
    state = { ...state, people: 1000, year: -700 }
    state = withWorld(state, siegeWorld(-700))
    const before = state.people
    const next = advanceYear(state)
    expect(worldOf(next).sacked).toBe(-700)
    expect(worldOf(next).regions.roma.owner).toBe('rome')
    expect(next.people).toBeLessThan(before * 0.8)
    expect(gameEnded(next)).toBe(false)
  })
  it('perder la defensa a mano también se salva la primera vez', () => {
    let state = withJournal(startGame(9))
    state = { ...state, year: -700 }
    state = withWorld(state, siegeWorld(-700))
    const army = worldOf(state).armies[0]
    const lost = applyBattle(state, { kind: 'defend', region: 'roma', enemy: { strength: 10 }, foreignArmy: army.id, result: 'defeat', won: false })
    expect(worldOf(lost).regions.roma.owner).toBe('rome')
    expect(worldOf(lost).sacked).toBe(-700)
    expect(lost.people).toBeLessThan(state.people)
  })
})
