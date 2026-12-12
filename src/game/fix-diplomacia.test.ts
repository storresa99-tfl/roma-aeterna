// Pruebas de la ronda de correcciones de diplomacia, Senado, misiones y Academia.
import { describe, expect, it } from 'vitest'
import { agree, isPluralName } from '../data/agree'
import { dipText } from '../data/text-politics'
import { techFromYear, techIds, techs } from '../data/techs'
import { startGame } from './city'
import type { Era, YearContext } from './contracts'
import { blocked, startDiplomacy } from './diplomacy'
import { availableTechs, initResearch, queueError, queueTech, techStatus } from './research'
import { resolveSenateYear, startSenate, type Facts } from './senate'
import { eraOf } from './year'

const base = startGame(1)
const ctxAt = (year: number): YearContext => ({ state: base, era: eraOf(year) as Era, year, mods: {}, roll: () => 0 })
const facts = (p: Partial<Facts> = {}): Facts => ({ owned: [], buildingLevels: {}, troopsSent: {}, treaties: [], ...p })

describe('concordancia de número (pueblos sujeto)', () => {
  it('«Etruscos piden», «Cartago pide»', () => {
    expect(isPluralName('Etruscos')).toBe(true)
    expect(isPluralName('Griegos del sur')).toBe(true)
    expect(isPluralName('Cartago')).toBe(false)
    expect(agree('Etruscos', 'pide', 'piden')).toBe('piden')
    expect(agree('Cartago', 'pide', 'piden')).toBe('pide')
  })
  it('todos los pueblos en plural cuadran en las frases principales', () => {
    const t = dipText as unknown as Record<string, (...a: unknown[]) => string>
    expect(t.offer(dipText.actor.etruscans, 0, false)).toBe('Etruscos piden la paz.')
    expect(t.offer(dipText.actor.italiots, 10, true)).toMatch(/^Griegos del sur piden la paz: ofrecen/)
    expect(t.offer(dipText.actor.carthage, 0, false)).toBe('Cartago pide la paz.')
    expect(t.betrayal(dipText.actor.goths)).toMatch(/Godos traicionan el pacto y te declaran la guerra/)
    expect(t.aiWar(dipText.actor.macedon)).toBe('Macedonia te declara la guerra.')
    expect(t.temperShift(dipText.actor.gauls, 1)).toContain('Galos salen envalentonados: más belicosos')
  })
})

describe('acciones no disponibles: motivo en texto', () => {
  it('alianza con quien ya la tiene o embajada duplicada devuelven un motivo legible', () => {
    const s = startDiplomacy(1)
    const why = blocked(s, 'latins', 'alliance', { year: -300, era: 1, coins: 1000 })
    expect(typeof why).toBe('string')
    // sin dinero siempre hay motivo
    expect(blocked(s, 'latins', 'embassy', { year: -300, era: 1, coins: 0 })).toMatch(/denarios/)
  })
})

describe('misiones del Senado realistas', () => {
  it('no encarga una misión que canDo rechaza y avisa un año antes del plazo', () => {
    const s0 = { ...startSenate(-420, 1), nextMission: -420 }
    // todo imposible: no hay misión y se retrasa la siguiente
    const none = resolveSenateYear(ctxAt(-420), s0, facts({ canDo: () => false }))
    expect(none.slice.mission).toBeUndefined()
    // solo se permite construir: la misión elegida es de construcción
    const some = resolveSenateYear(ctxAt(-420), s0, facts({ canDo: g => g.kind === 'build' }))
    expect(some.slice.mission?.goal.kind).toBe('build')
    expect(some.chronicle[0].text).toMatch(/Si fallas: −\d+ de influencia/)
    // un año antes del plazo, aviso
    const m = some.slice.mission!
    const warn = resolveSenateYear(ctxAt(m.deadline - 1), some.slice, facts())
    expect(warn.chronicle.some(c => /Queda un año/.test(c.text) && c.tone === 'bad')).toBe(true)
    expect(warn.slice.mission).toBeDefined()
  })
  it('retira una misión inviable sin perder influencia ni registrar un fracaso', () => {
    const initial = { ...startSenate(-420, 1), nextMission: -420 }
    const offered = resolveSenateYear(ctxAt(-420), initial, facts({ canDo: goal => goal.kind === 'build' }))
    const withdrawn = resolveSenateYear(ctxAt(-419), offered.slice, facts({ canContinue: () => false }))
    expect(withdrawn.slice.mission).toBeUndefined()
    const ordinary = resolveSenateYear(ctxAt(-419), offered.slice, facts())
    expect(withdrawn.slice.influence).toBe(ordinary.slice.influence)
    expect(withdrawn.slice.failed).toEqual(offered.slice.failed)
    expect(withdrawn.chronicle.some(c => c.text.includes('Sin penalización'))).toBe(true)
  })
})

describe('Academia: investigación por fecha', () => {
  it('las tecnologías tardías no son investigables en la época anterior ni antes de su fecha', () => {
    // 21 a. C. = época 4: ni la reforma de Aureliano ni las vexilaciones
    const slice = initResearch()
    expect(techStatus(slice, 'aurelianReform', 4, 255, -21).ok).toBe(false)
    expect(techStatus(slice, 'vexillations', 4, 255, -21).ok).toBe(false)
    expect(availableTechs(slice, 4, 255, -21).map(t => t.id)).not.toContain('aurelianReform')
    // dentro de su época pero antes de la fecha: bloqueada por fecha
    const early = techStatus(slice, 'aurelianReform', 5, Infinity, 240)
    expect(early).toEqual({ ok: false, reason: 'date', from: 274 })
    expect(queueError(slice, 'priceEdict', 6, Infinity, 290)).toBe('date')
    expect(() => queueTech(slice, 'christianity', 6, Infinity, 300)).toThrow()
  })
  it('ninguna tecnología se puede investigar antes del inicio de su época y las fechas son coherentes', () => {
    for (const id of techIds) {
      const from = techFromYear(id)
      expect(from, id).toBeGreaterThanOrEqual([-753, -509, -264, -133, -27, 235, 284][techs[id].era])
    }
    // desde su fecha, las sin requisitos ya se pueden investigar
    expect(techStatus(initResearch(), 'ploughing', 0, Infinity, -753).ok).toBe(true)
  })
})
