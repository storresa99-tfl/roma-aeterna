import { describe, expect, it } from 'vitest'
import { addSubject, initialSubjects, resolveSubjectsYear, type SubjectsFacts } from './subjects'
import { adminCost, distanceFromRome, expansionRules, offensivesLeft, recordOffensive, resistance, restYear, seasonLimit, wearinessHappiness, wearinessOf } from './expansion'
import { initWorld, validateWorld } from './world'

describe('resistencia de las regiones (ritmo de la conquista)', () => {
  it('crece con la distancia a Roma y las vecinas no la notan', () => {
    expect(distanceFromRome('roma')).toBe(0)
    expect(distanceFromRome('latium')).toBe(1)
    expect(distanceFromRome('aegyptus')).toBeGreaterThan(distanceFromRome('campania'))
    const near = resistance('latium', -200, undefined, 1)
    const far = resistance('aegyptus', -200, undefined, 1)
    expect(near.distance).toBe(1)
    expect(far.distance).toBeGreaterThan(near.distance)
    expect(far.distance).toBeLessThanOrEqual(1 + expansionRules.resistance.maxDistance)
  })

  it('las grandes potencias ponen más tropas que un pueblo corriente', () => {
    expect(resistance('africa', -200, 'carthage', 1).power).toBe(1.5)
    expect(resistance('africa', -200, 'carthage', 1).total).toBeGreaterThan(resistance('africa', -200, undefined, 1).total)
    expect(resistance('macedonia', -200, 'macedon', 1).power).toBeGreaterThan(1)
    expect(resistance('mesopotamia', 100, 'parthia', 1).power).toBeGreaterThan(1)
    expect(resistance('latium', -200, 'latins', 1).power).toBe(1)
  })

  it('la época pesa más en Italia hacia el 500 a. C. y se relaja después', () => {
    const early = resistance('umbria', -509, undefined, 1).era
    expect(early).toBeGreaterThan(resistance('umbria', -753, undefined, 1).era)
    expect(early).toBeGreaterThan(resistance('umbria', -133, undefined, 1).era)
    expect(resistance('umbria', 100, undefined, 1).era).toBe(1)
  })

  it('coalición: cuantas más regiones tiene Roma, más resisten los vecinos, con tope', () => {
    const { free, cap } = expansionRules.resistance.coalition
    expect(resistance('sicilia', -200, undefined, free).coalition).toBe(1)
    const a = resistance('sicilia', -200, undefined, free + 5).coalition
    const b = resistance('sicilia', -200, undefined, free + 10).coalition
    expect(a).toBeGreaterThan(1)
    expect(b).toBeGreaterThan(a)
    expect(resistance('sicilia', -200, undefined, 500).coalition).toBeCloseTo(1 + cap, 6)
  })

  it('el total es el producto de las partes', () => {
    const r = resistance('numidia', -150, 'numidians', 12)
    expect(r.total).toBeCloseTo(r.distance * r.power * r.era * r.coalition, 9)
  })
})

describe('administración de provincias', () => {
  it('cuesta más cuanto más lejos y cuantas más provincias hay', () => {
    expect(adminCost('aegyptus', 1)).toBeGreaterThan(adminCost('latium', 1))
    expect(adminCost('aegyptus', 20)).toBeGreaterThan(adminCost('aegyptus', 1))
    expect(adminCost('latium', 1)).toBeGreaterThan(0)
  })

  it('el tributo anual se paga neto de la administración; si la sobrepasa, la caja baja', () => {
    const facts = (admin: number): SubjectsFacts => ({
      culture: 500, regions: { sicilia: { admin, tribute: 40 } }, garrisons: { sicilia: { required: 10, present: 10 } }, integration: {},
    })
    const slice = addSubject(initialSubjects(), 'sicilia', 'conquest', facts(0))
    const ctx = { state: {} as never, year: -200, era: 2 as const, mods: {}, roll: () => 0.99 }
    const free = resolveSubjectsYear(ctx, slice, facts(0))
    const costly = resolveSubjectsYear(ctx, slice, facts(25))
    expect(costly.admin).toBe(25)
    expect(costly.tribute).toBe(free.tribute - 25)
    expect(costly.stock?.coins).toBe((free.stock?.coins ?? 0) - 25)
    const ruinous = resolveSubjectsYear(ctx, slice, facts(500))
    expect(ruinous.tribute).toBeLessThan(0)
    expect(ruinous.chronicle.some(c => c.tone === 'bad' && /Administrar/.test(c.text))).toBe(true)
  })
})

describe('cansancio de guerra y estación de campaña', () => {
  it('cada ofensiva suma cansancio (más si se pierde), con tope, y cada año baja', () => {
    const w = expansionRules.weariness
    let world = initWorld(-300)
    expect(wearinessOf(world)).toBe(0)
    const won = recordOffensive(world, -300, true)
    const lost = recordOffensive(world, -300, false)
    expect(wearinessOf(won)).toBe(w.perOffensive)
    expect(wearinessOf(lost)).toBe(w.perOffensive + w.perDefeat)
    for (let i = 0; i < 40; i++) world = recordOffensive(world, -300 + i, true)
    expect(wearinessOf(world)).toBe(w.max)
    expect(wearinessOf(restYear(won))).toBe(w.perOffensive - w.decay)
    let rested = won
    for (let i = 0; i < 20; i++) rested = restYear(rested)
    expect(wearinessOf(rested)).toBe(0)
    expect(restYear(initWorld(-300)).weariness).toBeUndefined()
  })

  it('el cansancio resta felicidad por tramos', () => {
    expect(wearinessHappiness(0)).toBe(0)
    expect(wearinessHappiness(expansionRules.weariness.happinessEvery - 1)).toBe(0)
    expect(wearinessHappiness(expansionRules.weariness.happinessEvery)).toBe(-1)
    expect(wearinessHappiness(100)).toBeLessThan(wearinessHappiness(50))
  })

  it('solo caben tantas ofensivas al año como permite la época; al año siguiente se reabre', () => {
    expect(seasonLimit(0)).toBe(1)
    expect(seasonLimit(6)).toBeGreaterThan(seasonLimit(0))
    let world = initWorld(-500)
    expect(offensivesLeft(world, -500, 1)).toBe(1)
    world = recordOffensive(world, -500, true)
    expect(offensivesLeft(world, -500, 1)).toBe(0)
    expect(offensivesLeft(world, -499, 1)).toBe(1)
    expect(offensivesLeft(world, -500, 3)).toBe(1)
  })

  it('las partidas antiguas (sin los campos nuevos) siguen siendo válidas y los datos rotos se rechazan', () => {
    const old = initWorld(-753)
    expect(old.weariness).toBeUndefined()
    expect(validateWorld(old)).toEqual([])
    expect(validateWorld(recordOffensive(old, -700, true))).toEqual([])
    expect(validateWorld({ ...old, weariness: 400 })).not.toEqual([])
    expect(validateWorld({ ...old, offensives: { year: -700, n: -1 } })).not.toEqual([])
  })
})
