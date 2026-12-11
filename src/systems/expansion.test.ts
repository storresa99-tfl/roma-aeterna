import { describe, expect, it } from 'vitest'
import './index'
import { startGame } from '../game/city'
import { expansionRules, wearinessOf } from '../game/expansion'
import type { RegionId } from '../game/contracts'
import { claimRegion } from '../game/world'
import { advanceYear } from '../game/year'
import type { State } from '../game/types'
import { applyBattle, globalMods, pageById, withSlice, type BattleRequest, type UiContext } from './registry'
import { paceNotes, seasonBlock } from './conquest'
import { attackRequest, campaignStrength, worldOf } from './world'

const ui = (): UiContext => ({ view: {}, year: -753, era: 0, roll: () => 0.5 })
const hold = (s: State, ...ids: RegionId[]) => {
  let world = worldOf(s)
  for (const id of ids) world = claimRegion(world, id, 'province')
  return withSlice(s, 'world', world)
}
const attack = (s: State, region: RegionId, won: boolean): State =>
  applyBattle(s, { ...(attackRequest(s, region) as BattleRequest), result: won ? 'victory' : 'defeat', won })

describe('ritmo de la conquista en el juego', () => {
  it('la fuerza de campaña sube con las regiones que Roma ya tiene (coalición)', () => {
    const start = startGame(1)
    const alone = campaignStrength(start, 'latium')
    const big = hold(start, 'sabina', 'veii', 'etruria', 'umbria', 'picenum', 'samnium', 'campania', 'apulia', 'lucania', 'bruttium')
    expect(campaignStrength(big, 'latium')).toBeGreaterThan(alone)
  })

  it('una ofensiva sube el cansancio, anota la campaña y avisa al cruzar el umbral', () => {
    let s = startGame(1)
    expect(wearinessOf(worldOf(s))).toBe(0)
    s = attack(s, 'latium', false)
    expect(wearinessOf(worldOf(s))).toBe(expansionRules.weariness.perOffensive + expansionRules.weariness.perDefeat)
    expect(worldOf(s).offensives).toEqual({ year: s.year, n: 1 })
    for (let i = 0; i < 3; i++) s = attack(s, 'latium', true)
    expect(wearinessOf(worldOf(s))).toBeGreaterThan(expansionRules.weariness.warnAt)
    expect((worldOf(s).campaignNews ?? []).some(l => /cansado/.test(l.text))).toBe(true)
  })

  it('una defensa no cansa', () => {
    const s = startGame(1)
    const t = applyBattle(s, { ...(attackRequest(s, 'latium') as BattleRequest), kind: 'defend', result: 'victory', won: true })
    expect(wearinessOf(worldOf(t))).toBe(0)
  })

  it('el cansancio resta felicidad (mods del mundo) y baja al pasar los años', () => {
    let s = startGame(1)
    const base = globalMods(s).happiness ?? 0
    for (let i = 0; i < 6; i++) s = attack(s, 'latium', true)
    const tired = wearinessOf(worldOf(s))
    expect(tired).toBeGreaterThan(30)
    expect(globalMods(s).happiness ?? 0).toBeLessThan(base)
    s = advanceYear(s)
    expect(wearinessOf(worldOf(s))).toBeLessThan(tired)
  })

  it('con mucho cansancio el Senado se enfría cada año', () => {
    let s = startGame(1)
    s = { ...s, influence: 20 }
    s = withSlice(s, 'world', { ...worldOf(s), weariness: 80 })
    const before = s.influence
    const next = advanceYear(s)
    expect(next.influence).toBeLessThanOrEqual(before)
    expect(wearinessOf(worldOf(next))).toBe(80 - expansionRules.weariness.decay)
  })

  it('estación de campaña: no se abre otra ofensiva el mismo año y el aviso sale en la hoja de ataque', () => {
    let s = startGame(1)
    expect(seasonBlock(s)).toBeUndefined()
    s = attack(s, 'latium', true)
    expect(seasonBlock(s)).toMatch(/ofensiva/)
    const request = attackRequest(s, 'sabina') as BattleRequest
    expect(paceNotes(s, request)).toContain('espera al siguiente')
    expect(pageById('battle-force')!.render(s, '', { ...ui(), view: { battleRequest: request } })).toContain('espera al siguiente')
    // Confirmar la batalla desde la página también se rechaza.
    const view = ui()
    view.view.battleRequest = request
    pageById('battle')!.click!('battle-next', '', s, view, {} as HTMLElement)
    const rejected = pageById('battle')!.click!('battle-confirm', '', s, view, {} as HTMLElement)
    expect(rejected?.toast?.kind).toBe('error')
    expect(rejected?.state).toBeUndefined()
  })

  it('los avisos de resistencia y cansancio caben en la hoja y solo salen cuando importan', () => {
    const s = startGame(1)
    const request = attackRequest(s, 'latium') as BattleRequest
    expect(paceNotes(s, request)).not.toContain('Cansancio')
    const tired = withSlice(s, 'world', { ...worldOf(s), weariness: 55 })
    expect(paceNotes(tired, request)).toContain('Cansancio de guerra 55/100')
  })
})
