import { describe, expect, it } from 'vitest'
import './index'
import { startGame } from '../game/city'
import { normalizeDiplomacy, relationOf, type DiplomacyState } from '../game/diplomacy'
import type { State } from '../game/types'
import { attackGate, declareAttack } from './attack-gate'
import { diplomaticTarget, missionIsRealistic } from './politics'
import { applyBattle, initSystems, pageById, pageForAction, sliceOf, withSlice, type UiContext } from './registry'

const ui = (): UiContext => ({ view: {}, year: -300, era: 1, roll: () => 0.5 })
const node = null as unknown as HTMLElement
const at = (year: number): State => initSystems({ ...startGame(1), year, systems: {} })
const withTreaty = (state: State, faction: 'etruscans' | 'samnites', kind: 'nap' | 'alliance' | 'peace'): State => {
  const d = normalizeDiplomacy(sliceOf<DiplomacyState>(state, 'diplomacy'))
  const rel = relationOf(d, faction)
  return withSlice(state, 'diplomacy', { ...d, relations: { ...d.relations, [faction]: { ...rel, treaties: [{ kind, since: -310, until: -290 }] } } })
}

describe('puerta de ataque a pueblos con tratos', () => {
  it('atacar a un pueblo con no agresión avisa: pacto roto, Fides y voto del Senado en la República', () => {
    const s = withTreaty({ ...at(-300), influence: 30 }, 'etruscans', 'nap')
    const gate = attackGate(s, 'etruria')!
    expect(gate.faction).toBe('etruscans')
    expect(gate.broken).toEqual(['nap'])
    expect(gate.fides).toBeGreaterThan(0)
    expect(gate.mandate.influence).toBeGreaterThan(0)
    const html = pageById('attack-gate')!.render(s, 'etruria', (() => { const u = ui(); u.view.attackGate = { region: 'etruria', next: { page: 'battle' } }; return u })())
    expect(html).toMatch(/Fides de Roma −\d+/)
    expect(html).toContain('no agresión')
    expect(html).toMatch(/El Senado vota la guerra/)
    expect(html).toContain('data-action="gate-confirm"')
  })

  it('confirmar rompe el pacto, declara la guerra, resta Fides e influencia', () => {
    const s = withTreaty({ ...at(-300), influence: 30 }, 'etruscans', 'nap')
    const gate = attackGate(s, 'etruria')!
    const before = sliceOf<DiplomacyState>(s, 'diplomacy')
    const out = declareAttack(s, gate)
    expect(out.ok).toBe(true)
    const after = sliceOf<DiplomacyState>(out.state, 'diplomacy')
    expect(relationOf(after, 'etruscans').war).toBe(true)
    expect(relationOf(after, 'etruscans').treaties).toEqual([])
    expect(after.fides).toBeLessThan(before.fides)
    expect(out.state.influence).toBe(30 - gate.mandate.influence)
    // ya en guerra y sin pactos: no hay nada más que avisar
    expect(attackGate(out.state, 'etruria')).toBeUndefined()
  })

  it('sin influencia el Senado no autoriza y no se declara la guerra', () => {
    const s = withTreaty({ ...at(-300), influence: 0 }, 'etruscans', 'nap')
    const gate = attackGate(s, 'etruria')!
    expect(gate.denied).toBe(true)
    expect(declareAttack(s, gate).ok).toBe(false)
    expect(pageById('attack-gate')!.render(s, 'etruria', (() => { const u = ui(); u.view.attackGate = { region: 'etruria' }; return u })())).not.toContain('gate-confirm')
  })

  it('el botón de la página confirma y continúa hacia la batalla; cancelar vuelve al mapa', () => {
    const s = withTreaty({ ...at(-300), influence: 30 }, 'etruscans', 'nap')
    const u = ui()
    u.view.attackGate = { region: 'etruria', next: { page: 'battle' } }
    const page = pageForAction('gate-confirm')!
    const out = page.click!('gate-confirm', 'etruria', s, u, node)!
    expect(out.open).toEqual({ page: 'battle' })
    expect(out.state).toBeDefined()
    const u2 = ui(); u2.view.attackGate = { region: 'etruria' }
    expect(page.click!('gate-cancel', 'etruria', s, u2, node)!.open?.page).toBe('map')
  })

  it('región libre de un pueblo con pacto: se trata como ese pueblo', () => {
    // Samnio es «libre» en -300 y sus pueblos (samnitas) tienen pacto con Roma
    const s = withTreaty({ ...at(-250), influence: 30 }, 'samnites', 'nap')
    expect(diplomaticTarget(s, 'samnium')).toBe('samnites')
    expect(attackGate(s, 'samnium')?.broken).toEqual(['nap'])
    // sin pacto, una región libre sigue sin pueblo
    expect(diplomaticTarget(at(-250), 'samnium')).toBeUndefined()
  })

  it('una batalla en una región libre con pacto rompe el pacto igualmente (coherencia)', () => {
    const s = withTreaty(at(-250), 'samnites', 'nap')
    const out = applyBattle(s, { kind: 'attack', region: 'samnium', enemy: { strength: 90 }, result: 'victory', won: true })
    const rel = relationOf(sliceOf<DiplomacyState>(out, 'diplomacy'), 'samnites')
    expect(rel.war).toBe(true)
    expect(rel.treaties).toEqual([])
  })

  it('en la Monarquía sin pactos también hay que confirmar la pérdida de Fides', () => {
    expect(attackGate(at(-700), 'latium')).toMatchObject({broken:[],denied:false,fides:8,mandate:{influence:0}})
  })
})

describe('misiones realistas con el estado real', () => {
  it('no se encarga conquistar a un pueblo aliado', () => {
    const s = withTreaty(at(-300), 'etruscans', 'alliance')
    expect(missionIsRealistic(s, { kind: 'conquer', region: 'etruria' })).toBe(false)
  })
  it('no se encarga enviar 2.000 hombres sin ejército', () => {
    expect(missionIsRealistic(at(-300), { kind: 'send', troops: 2000, region: 'citerior' })).toBe(false)
  })
  it('un tratado de paz solo se encarga si hay guerra', () => {
    expect(missionIsRealistic(at(-300), { kind: 'treaty', faction: 'latins', treaty: 'peace' })).toBe(false)
  })
})
