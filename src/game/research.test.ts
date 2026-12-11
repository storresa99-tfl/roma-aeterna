import { describe, expect, it } from 'vitest'
import { branches, researchRules, techIds, techs, unlockIds } from '../data/techs'
import { techText } from '../data/text-research'
import { modKeys, type YearContext } from './contracts'
import { startGame } from './city'
import {
  activeTechs, availableTechs, dequeueTech, initResearch, queueTech, researchMods, researchPoints, researchSlots,
  researchUnlocks, resolveResearchYear, techCost, techStatus, validateResearch, yearsToNextEra, type ResearchState,
} from './research'

const ctx = (): YearContext => ({ state: startGame(1), era: 0, year: -753, mods: {}, roll: () => 0.5 })
const done = (...pairs: [string, number][]): ResearchState => ({ ...initResearch(), done: Object.fromEntries(pairs) })
const run = (slice: ResearchState, points: number, slots?: number) => resolveResearchYear(ctx(), slice, points, slots)

describe('datos de tecnologías', () => {
  it('tiene unas 90 tecnologías repartidas en las 6 ramas y las 7 épocas', () => {
    expect(techIds.length).toBeGreaterThanOrEqual(85)
    for (const b of branches) expect(techIds.filter(id => techs[id].branch === b).length).toBeGreaterThanOrEqual(10)
    for (let era = 0; era < 7; era++) expect(techIds.some(id => techs[id].era === era)).toBe(true)
  })

  it('es coherente: requisitos existentes y de épocas no posteriores, niveles 1–5, mods válidos y texto completo', () => {
    for (const id of techIds) {
      const tech = techs[id]
      expect(tech.levels).toBeGreaterThanOrEqual(1)
      expect(tech.levels).toBeLessThanOrEqual(5)
      expect(tech.cost).toBeGreaterThan(0)
      for (const r of tech.requires) {
        expect(techIds, `${id} requiere ${r}`).toContain(r)
        expect(techs[r as keyof typeof techs].era).toBeLessThanOrEqual(tech.era)
      }
      for (const k of Object.keys(tech.mods)) expect(modKeys).toContain(k)
      expect(techText[id][0] && techText[id][1]).toBeTruthy()
    }
  })

  it('no tiene ciclos de requisitos', () => {
    const seen = new Set<string>()
    const visit = (id: string, path: string[]) => {
      expect(path).not.toContain(id)
      if (seen.has(id)) return
      for (const r of techs[id as keyof typeof techs].requires) visit(r, [...path, id])
      seen.add(id)
    }
    techIds.forEach(id => visit(id, []))
  })

  it('lista en unlockIds todo lo que desbloquea, y nada más', () => {
    for (const kind of ['buildings', 'units', 'tactics', 'laws'] as const) {
      const used = new Set(techIds.flatMap(id => techs[id].unlocks?.[kind] ?? []))
      expect([...used].sort()).toEqual([...unlockIds[kind]].sort())
    }
  })
})

describe('puntos y ranuras', () => {
  it('suma base, academia y biblioteca con el modificador de investigación', () => {
    expect(researchPoints({ academy: 0, library: 0 })).toBe(researchRules.baseYearly)
    const raw = researchRules.baseYearly + 4 * researchRules.perAcademyLevel + 3 * researchRules.perLibraryLevel + 1
    expect(researchPoints({ academy: 4, library: 3, bonus: 1 })).toBe(raw)
    expect(researchPoints({ academy: 4, library: 3, bonus: 1 }, { research: 0.5 })).toBeCloseTo(raw * 1.5)
  })
  it('da una segunda ranura con biblioteca de nivel 10', () => {
    expect([researchSlots(0), researchSlots(9), researchSlots(10)]).toEqual([1, 1, 2])
  })
})

describe('puertas de época y requisitos', () => {
  it('bloquea épocas futuras salvo a 25 años o menos de que empiecen', () => {
    const slice = initResearch()
    expect(techStatus(slice, 'stoneWall', 0)).toEqual({ ok: false, reason: 'era', era: 1 })
    expect(techStatus(slice, 'stoneWall', 0, 26)).toMatchObject({ ok: false, reason: 'era' })
    expect(techStatus(slice, 'stoneWall', 0, 25)).toMatchObject({ ok: false, reason: 'requires' })
    expect(techStatus(done(['palisade', 1]), 'stoneWall', 0, 25)).toEqual({ ok: true })
    expect(techStatus(done(['palisade', 1]), 'romanConcrete', 0, 25)).toMatchObject({ reason: 'era', era: 2 })
  })
  it('calcula los años hasta la época siguiente, sin año 0', () => {
    expect(yearsToNextEra(-510)).toBe(1)
    expect(yearsToNextEra(-753)).toBe(244)
    expect(yearsToNextEra(476)).toBe(Infinity)
    expect(yearsToNextEra(100)).toBe(135)
  })
  it('exige los requisitos y oculta lo ya en cola o al máximo de availableTechs', () => {
    const base = availableTechs(initResearch(), 0).map(t => t.id)
    expect(base).toContain('ploughing')
    expect(base).not.toContain('cropRotation')
    expect(base.every(id => techs[id as keyof typeof techs].era === 0)).toBe(true)
    const next = availableTechs(done(['ploughing', 3]), 1).map(t => t.id)
    expect(next).toContain('cropRotation')
    expect(next).not.toContain('ploughing')
    expect(availableTechs(queueTech(initResearch(), 'ploughing', 0), 0).map(t => t.id)).not.toContain('ploughing')
  })
  it('los niveles siguientes siguen la misma puerta de época y cuestan más', () => {
    expect(techCost('ploughing', 2)).toBeGreaterThan(techCost('ploughing', 1))
    expect(techStatus(done(['ploughing', 3]), 'ploughing', 6)).toEqual({ ok: false, reason: 'maxed' })
  })
})

describe('cola', () => {
  it('rechaza desconocidas, repetidas, de otra época, sin requisitos y por encima de 5', () => {
    const q = (slice: ResearchState, id: string) => () => queueTech(slice, id, 0)
    expect(q(initResearch(), 'nope')).toThrow('desconocida')
    expect(q(initResearch(), 'stoneWall')).toThrow('época')
    expect(q(initResearch(), 'serviusPhalanx')).not.toThrow()
    expect(q(queueTech(initResearch(), 'ploughing', 0), 'ploughing')).toThrow('cola')
    expect(q(initResearch(), 'vesta')).toThrow('previas')
    let slice = initResearch()
    for (const id of ['ploughing', 'timberFelling', 'granaries', 'celeres', 'palisade']) slice = queueTech(slice, id, 0)
    expect(slice.queue).toHaveLength(researchRules.queueMax)
    expect(q(slice, 'servianCensus')).toThrow('llena')
  })
  it('acepta encadenar un requisito que ya está en la cola y lo quita en cascada', () => {
    let slice = queueTech(initResearch(), 'collegeOfPontiffs', 0)
    slice = queueTech(slice, 'vesta', 0)
    expect(slice.queue).toEqual(['collegeOfPontiffs', 'vesta'])
    expect(activeTechs(slice, 2)).toEqual(['collegeOfPontiffs'])
    expect(dequeueTech(slice, 'collegeOfPontiffs').queue).toEqual([])
    expect(dequeueTech(slice, 'vesta').queue).toEqual(['collegeOfPontiffs'])
    expect(dequeueTech(slice, 'nope')).toBe(slice)
  })
  it('conserva el progreso parcial al quitar de la cola y no muta el estado original', () => {
    const slice = queueTech(initResearch(), 'ploughing', 0)
    const partial = run(slice, 3).slice
    expect(partial.progress.ploughing).toBe(3)
    const removed = dequeueTech(partial, 'ploughing')
    expect(removed.progress.ploughing).toBe(3)
    expect(slice.progress).toEqual({})
  })
})

describe('resolución anual', () => {
  const cost = techCost('ploughing', 1)

  it('acumula puntos sin terminar y no emite señal', () => {
    const out = run(queueTech(initResearch(), 'ploughing', 0), cost - 1)
    expect(out.slice.done).toEqual({})
    expect(out.slice.progress.ploughing).toBe(cost - 1)
    expect(out.signals).toEqual([])
    expect(out.chronicle).toEqual([])
  })
  it('completa la tecnología, sube su nivel, emite la señal «research» y escribe la crónica', () => {
    const out = run(queueTech(initResearch(), 'ploughing', 0), cost)
    expect(out.slice.done).toEqual({ ploughing: 1 })
    expect(out.slice.queue).toEqual([])
    expect(out.slice.progress).toEqual({})
    expect(out.signals).toEqual(['research'])
    expect(out.chronicle).toHaveLength(1)
    expect(out.chronicle[0].text).toContain('Arado de hierro')
  })
  it('traspasa el sobrante a la siguiente de la cola', () => {
    let slice = queueTech(initResearch(), 'ploughing', 0)
    slice = queueTech(slice, 'timberFelling', 0)
    const out = run(slice, cost + 5)
    expect(out.slice.done.ploughing).toBe(1)
    expect(out.slice.progress.timberFelling).toBe(5)
    expect(out.signals).toEqual(['research'])
  })
  it('reparte los puntos entre dos ranuras activas', () => {
    let slice = queueTech(initResearch(), 'ploughing', 0)
    slice = queueTech(slice, 'timberFelling', 0)
    const out = run(slice, 10, 2)
    expect(out.slice.progress).toEqual({ ploughing: 5, timberFelling: 5 })
  })
  it('no avanza una tecnología cuyo requisito aún no está hecho', () => {
    let slice = queueTech(initResearch(), 'collegeOfPontiffs', 0)
    slice = queueTech(slice, 'vesta', 0)
    const out = run(slice, 5, 2)
    expect(out.slice.progress.vesta).toBeUndefined()
    expect(out.slice.progress.collegeOfPontiffs).toBe(5)
  })
  it('completa varios niveles de una tecnología repitiéndola en la cola', () => {
    let slice = run(queueTech(initResearch(), 'ploughing', 0), cost).slice
    slice = queueTech(slice, 'ploughing', 0)
    const out = run(slice, techCost('ploughing', 2))
    expect(out.slice.done.ploughing).toBe(2)
    expect(out.chronicle[0].text).toContain('nivel 2 de 3')
  })
  it('sin cola no gasta nada ni emite señal', () => {
    const out = run(initResearch(), 50)
    expect(out.slice).toEqual(initResearch())
    expect(out.signals).toEqual([])
  })
})

describe('efectos', () => {
  it('suma los modificadores multiplicados por nivel', () => {
    expect(researchMods(initResearch())).toEqual({})
    const mods = researchMods(done(['ploughing', 2], ['cropRotation', 3], ['granaries', 1]))
    expect(mods['production.wheat']).toBeCloseTo(0.04 * 2 + 0.06 * 3)
    expect(mods.storage).toBeCloseTo(0.05)
  })
  it('reúne los desbloqueos sin duplicados', () => {
    expect(researchUnlocks(initResearch())).toEqual({ buildings: [], units: [], tactics: [], laws: [] })
    const unlocks = researchUnlocks(done(['collegeOfPontiffs', 2], ['serviusPhalanx', 1], ['manipularLegion', 1]))
    expect(unlocks.buildings).toEqual(['temple'])
    expect(unlocks.units).toEqual(['phalanx', 'hastatus', 'princeps', 'triarius'])
    expect(unlocks.tactics).toEqual([]) // las tácticas base ya se tienen: la Academia no las anuncia
    expect(researchUnlocks(done(['exploratores', 1])).tactics).toEqual(['nightAssault'])
  })
})

describe('validación de partidas', () => {
  const good = { done: { ploughing: 2, cropRotation: 1 }, queue: ['timberFelling'], progress: { timberFelling: 3.5, ploughing: 4 } }
  it('acepta estados válidos', () => {
    expect(validateResearch(initResearch())).toBe(true)
    expect(validateResearch(good)).toBe(true)
    expect(validateResearch(run(queueTech(initResearch(), 'ploughing', 0), 7).slice)).toBe(true)
  })
  it.each([
    ['null', null], ['array', []], ['faltan campos', { done: {}, queue: [] }], ['campo extra', { ...good, extra: 1 }],
    ['id desconocido en done', { ...good, done: { nope: 1 } }],
    ['nivel por encima del máximo', { ...good, done: { ploughing: 4 } }],
    ['nivel no entero', { ...good, done: { ploughing: 1.5, cropRotation: 1 } }],
    ['nivel cero', { ...good, done: { ploughing: 0 } }],
    ['sin requisito hecho', { ...good, done: { cropRotation: 1 } }],
    ['cola desconocida', { ...good, queue: ['nope'] }],
    ['cola repetida', { ...good, queue: ['timberFelling', 'timberFelling'] }],
    ['cola de más de 5', { ...good, queue: ['timberFelling', 'granaries', 'celeres', 'palisade', 'nundinae', 'auguries'] }],
    ['cola con tecnología al máximo', { ...good, done: { ploughing: 3 }, queue: ['ploughing'] }],
    ['cola no es array', { ...good, queue: 'x' }],
    ['progreso negativo', { ...good, progress: { ploughing: -1 } }],
    ['progreso NaN', { ...good, progress: { ploughing: NaN } }],
    ['progreso ya cumplido', { ...good, progress: { ploughing: 1e6 } }],
    ['progreso de id desconocido', { ...good, progress: { nope: 1 } }],
    ['progreso no numérico', { ...good, progress: { ploughing: '3' } }],
  ])('rechaza: %s', (_name, value) => {
    expect(validateResearch(value)).toBe(false)
  })
})
