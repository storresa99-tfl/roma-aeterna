import { describe, expect, it } from 'vitest'
import { availableTactics, baseTactics, combat, navalTactics, requiredIds as tacticIds, stances, tacticFit, tacticMultiplier, tactics, type TacticId } from '../data/tactics'
import { defaultUnit, requiredIds, retrainCost, units } from '../data/units'
import {
  addUnits, applyLosses, availableUnits, armyPower, assignGeneral, countUnits, disband, dissolveForce, formArmy, formFleet, initArmy, legacyTroops, maxSize, mergeForces,
  recruit, resolveArmyYear, retrain, splitForce, upkeep, validateArmy, type ArmyState, type Caps, type Generals,
} from './army'
import { composition, forceFromStrength, pickStance, resolveBattle, scaleLosses, scoutError, scoutReport, triangleFactor, triangleMod, type BattleInput, type Side } from './combat'
import type { YearContext } from './contracts'
import { startGame } from './city'
import { armyPanel, handleArmyAction, initialArmyView, type ArmyEnv, type ArmyView } from '../ui/army-panel'
import { battlePanel, handleBattleAction, startBattle, type BattleEnv } from '../ui/battle-panel'

const fixed = (v: number) => () => v
const seq = (...values: number[]) => { let i = 0; return () => values[i++ % values.length] }
const caps: Caps = { era: 0, buildings: { barracks: 1, stables: 1, range: 1 }, techs: [] }
const generals: Generals = { cam: { id: 'cam', level: 5 }, rom: { id: 'rom', level: 0 } }
const ctxFor = (stockPatch: Partial<ReturnType<typeof startGame>['stock']> = {}, roll = fixed(0.5)): YearContext => {
  const state = startGame(1)
  return { state: { ...state, stock: { ...state.stock, ...stockPatch } }, era: 0, year: -753, mods: {}, roll }
}
const side = (u: Record<string, number>, patch: Partial<Side> = {}): Side => ({ units: u, morale: 50, general: { id: 'g', level: 0 }, ...patch })
const battle = (enemyCount: number, patch: Partial<BattleInput> = {}, roll = fixed(0.5)) =>
  resolveBattle({ player: side({ curiaWarrior: 100 }), enemy: side({ curiaWarrior: enemyCount }, { general: undefined }), tactic: 'testudo', stance: 'phalanx', terrain: 'plain', roll, ...patch })

describe('triángulo de tropas', () => {
  it('aplica ×1,30 al que contrarresta, ×0,80 al contrarrestado y ×1 en el resto', () => {
    const inf = composition({ curiaWarrior: 10 })
    const cav = composition({ celeres: 10 })
    const rng = composition({ slinger: 10 })
    expect(triangleFactor('infantry', cav)).toBeCloseTo(1.3)
    expect(triangleFactor('infantry', rng)).toBeCloseTo(0.8)
    expect(triangleFactor('infantry', inf)).toBe(1)
    expect(triangleFactor('cavalry', rng)).toBeCloseTo(1.3)
    expect(triangleFactor('cavalry', inf)).toBeCloseTo(0.8)
    expect(triangleFactor('ranged', inf)).toBeCloseTo(1.3)
    expect(triangleFactor('ranged', cav)).toBeCloseTo(0.8)
    expect(triangleFactor('siege', cav)).toBe(1)
  })

  it('mezcla las proporciones y pondera por ataque', () => {
    expect(triangleMod({ curiaWarrior: 10 }, { celeres: 5, slinger: 5 })).toBeCloseTo(1.05)
    expect(triangleMod({ curiaWarrior: 10 }, { celeres: 10 })).toBeCloseTo(1.3)
    expect(triangleMod({ celeres: 10 }, { celeres: 10 })).toBe(1)
    expect(triangleMod({}, { celeres: 10 })).toBe(1)
  })

  it('cambia el resultado de una batalla entre fuerzas iguales en ataque', () => {
    const favourable = battle(1, { player: side({ curiaWarrior: 100 }), enemy: side({ celeres: 71 }, { general: undefined }) })
    const unfavourable = battle(1, { player: side({ celeres: 71 }), enemy: side({ curiaWarrior: 100 }, { general: undefined }) })
    expect(favourable.mods.triangle).toBeCloseTo(1.3)
    expect(unfavourable.mods.triangle).toBeCloseTo(0.8)
    expect(favourable.ratio).toBeGreaterThan(unfavourable.ratio * 1.5)
  })
})

describe('tácticas', () => {
  it('cada táctica base es buena contra una postura, mala contra otra y neutra con la tercera', () => {
    for (const id of [...baseTactics, ...navalTactics]) {
      const fits = stances.map(s => tacticFit(id, s))
      expect([...fits].sort()).toEqual(['bad', 'good', 'neutral'])
    }
    expect(tacticFit('testudo', 'charge')).toBe('good')
    expect(tacticFit('testudo', 'ambush')).toBe('bad')
    expect(tacticFit('triplexAcies', 'ambush')).toBe('good')
    expect(tacticFit('triplexAcies', 'phalanx')).toBe('bad')
    expect(tacticFit('cavalryFlank', 'phalanx')).toBe('good')
    expect(tacticFit('cavalryFlank', 'charge')).toBe('bad')
  })

  it('multiplica ×1,35 al acertar y ×0,85 al fallar', () => {
    expect(combat.tactic).toEqual({ good: 1.35, neutral: 1, bad: 0.85 })
    expect(tacticMultiplier('testudo', 'charge')).toBe(1.35)
    expect(tacticMultiplier('testudo', 'ambush')).toBe(0.85)
    expect(tacticMultiplier('testudo', 'phalanx')).toBe(1)
    const good = battle(100, { tactic: 'testudo', stance: 'charge', terrain: 'forest' })
    const bad = battle(100, { tactic: 'testudo', stance: 'ambush', terrain: 'forest' })
    expect(good.fit).toBe('good')
    expect(bad.fit).toBe('bad')
    expect(good.mods.tactic / bad.mods.tactic).toBeCloseTo(1.35 / 0.85)
  })

  it('las avanzadas, con retirada fingida buena solo contra la carga y requisitos propios', () => {
    expect(tacticFit('feignedRetreat', 'charge')).toBe('good')
    expect(tacticFit('feignedRetreat', 'ambush')).toBe('bad')
    expect(tacticFit('feignedRetreat', 'phalanx')).toBe('neutral')
    const ctx = { era: 2, unlocked: [] as string[], playerUnits: { celeres: 100 }, enemyCavalry: 50, walls: 0, naval: false }
    const cav = (u: Record<string, number>) => Object.entries(u).reduce((s, [id, n]) => s + (units[id].category === 'cavalry' ? n : 0), 0)
    const status = (c: typeof ctx) => Object.fromEntries(availableTactics(c, cav).map(a => [a.id, a.lock ?? 'ok']))
    expect(status(ctx)).toMatchObject({ testudo: 'ok', feignedRetreat: 'unlock', starvationSiege: 'unlock', encirclement: 'unlock' })
    const open = status({ ...ctx, unlocked: ['tactics.encirclement', 'siege.circumvallation'], walls: 3, enemyCavalry: 80 })
    expect(open.encirclement).toBe('cavalry')
    expect(open.starvationSiege).toBe('ok')
    expect(status({ ...ctx, unlocked: ['tactics.encirclement'], playerUnits: { celeres: 75 } }).encirclement).toBe('ok')
    expect(status({ ...ctx, naval: true })).toEqual({ ram: 'ok', boarding: 'ok', maneuver: 'ok' })
    expect(tacticIds).toContain('tactics.encirclement')
  })
})

describe('desenlaces', () => {
  it('reparte los desenlaces por bandas del cociente (≥1,8, 1,0–1,8, 0,7–1,0, <0,7), con la ventaja del defensor ×1,15', () => {
    const results = [45, 80, 110, 200].map(n => battle(n))
    expect(results.map(r => r.outcome)).toEqual(['crushing', 'victory', 'defeat', 'disaster'])
    results.forEach((r, i) => expect(r.ratio).toBeCloseTo([100 / 45, 1.25, 100 / 110, 0.5][i] / combat.defender))
    const pct = results.map(r => [r.ownLossPct, r.enemyLossPct])
    expect(pct[0][0]).toBeCloseTo(0.075)
    expect(pct[0][1]).toBeCloseTo(0.75)
    expect(pct[1]).toEqual([expect.closeTo(0.225), expect.closeTo(0.5)])
    expect(pct[2]).toEqual([expect.closeTo(0.5), expect.closeTo(0.3)])
    expect(pct[3]).toEqual([expect.closeTo(0.75), 0])
    expect(countUnits(results[3].playerLosses)).toBe(75)
    expect(results[3].loot).toEqual({})
    expect(results[0].loot.coins).toBeGreaterThan(0)
  })

  it('los límites de las bandas se respetan en los extremos del azar', () => {
    const low = battle(40, {}, fixed(0))
    const high = battle(40, {}, fixed(0.999))
    expect(low.ownLossPct).toBeCloseTo(0.05)
    expect(high.ownLossPct).toBeCloseTo(0.1, 2)
    expect(low.enemyLossPct).toBeCloseTo(0.6)
    expect(low.mods.random).toBeCloseTo(0.9)
    expect(high.mods.random).toBeCloseTo(1.1, 2)
  })

  it('en un desastre el general puede morir o ser capturado', () => {
    const run = (r: number) => battle(200, {}, seq(0.5, 0.5, 0.5, r, 0.5)).generalFate
    expect(run(0.1)).toBe('dead')
    expect(run(0.3)).toBe('captured')
    expect(run(0.9)).toBe('safe')
    expect(battle(200, { player: side({ curiaWarrior: 100 }, { general: undefined }) }, seq(0.5, 0.5, 0.5, 0.1, 0.5)).generalFate).toBe('safe')
    expect(battle(110, {}, seq(0.5, 0.5, 0.5, 0.1, 0.5)).generalFate).toBe('safe')
  })

  it('sin general el ejército rinde un 20 % menos; el general suma por nivel y bonus', () => {
    const none = battle(100, { player: side({ curiaWarrior: 100 }, { general: undefined }) })
    const lvl = battle(100, { player: side({ curiaWarrior: 100 }, { general: { id: 'g', level: 10, bonus: 0.1 } }) })
    expect(none.mods.general).toBe(0.8)
    expect(lvl.mods.general).toBeCloseTo(1.2)
  })

  it('la moral y el terreno modulan la fuerza', () => {
    expect(battle(100, { player: side({ curiaWarrior: 100 }, { morale: 100 }) }).mods.morale).toBeCloseTo(1.2)
    expect(battle(100, { player: side({ curiaWarrior: 100 }, { morale: 0 }) }).mods.morale).toBeCloseTo(0.8)
    expect(battle(100, { player: side({ celeres: 100 }), terrain: 'plain' }).mods.terrain).toBeCloseTo(1.15)
    expect(battle(100, { player: side({ celeres: 100 }), terrain: 'mountain' }).mods.terrain).toBeCloseTo(0.7)
    const ambushed = battle(100, { stance: 'ambush', terrain: 'forest' })
    const open = battle(100, { stance: 'ambush', terrain: 'plain' })
    expect(ambushed.enemyForce / open.enemyForce).toBeCloseTo(1.1)
  })

  it('asedio ×3 contra muralla y ×0,5 en campo abierto', () => {
    const rams = side({ ram: 10 })
    const walled = battle(100, { player: rams, walls: 5, terrain: 'city' })
    const open = battle(100, { player: rams, walls: 0, terrain: 'plain' })
    expect(walled.playerForce / open.playerForce).toBeCloseTo(6)
    expect(walled.mods.walls).toBeCloseTo(1.3)
    const noRams = battle(100, { walls: 5 })
    expect(noRams.playerForce / battle(100).playerForce).toBeCloseTo(combat.assaultWithoutSiege)
  })

  it('al defender, la muralla y el modificador de defensa de ciudad favorecen al jugador', () => {
    const plain = battle(100, { playerDefends: true, walls: 0 })
    const walled = battle(100, { playerDefends: true, walls: 5, player: side({ curiaWarrior: 100 }, { mods: { cityDefense: 0.2 } }) })
    expect(walled.playerForce / plain.playerForce).toBeCloseTo(1.3 + 0.2)
  })

  it('el asedio por hambre no lucha: tarda años y apenas hay bajas', () => {
    const r = battle(100, { tactic: 'starvationSiege', walls: 6, player: side({ curiaWarrior: 400 }) })
    expect(r).toMatchObject({ outcome: 'victory', years: 3, enemyLossPct: 0, enemyLosses: {} })
    expect(r.ownLossPct).toBeGreaterThanOrEqual(0.01)
    expect(r.ownLossPct).toBeLessThanOrEqual(0.03)
    expect(r.chronicle.text).toContain('3 años')
    const outnumbered = battle(2000, { tactic: 'starvationSiege', walls: 6 })
    expect(outnumbered.years).toBe(0)
  })

  it('el asalto nocturno tiene riesgo y los barcos con corvus ganan al abordar', () => {
    const ok = battle(100, { tactic: 'nightAssault' }, seq(0.5, 0.9, 0.5, 0.5, 0.5))
    const failed = battle(100, { tactic: 'nightAssault' }, seq(0.5, 0.1, 0.5, 0.5, 0.5))
    expect(ok.riskFailed).toBe(false)
    expect(failed.riskFailed).toBe(true)
    expect(ok.mods.tactic).toBeCloseTo(1.2)
    expect(failed.mods.tactic).toBeCloseTo(1.2 * 0.7)
    const ships = (id: string, tactic: TacticId) => resolveBattle({ player: side({ [id]: 10 }), enemy: side({ trireme: 10 }, { general: undefined }), tactic, stance: 'phalanx', terrain: 'plain', roll: fixed(0.5) })
    expect(ships('quinquereme', 'boarding').playerForce).toBeCloseTo(20 * 10 * combat.corvus)
    expect(ships('trireme', 'boarding').playerForce).toBeCloseTo(12 * 10)
    expect(ships('quinquereme', 'ram').playerForce).toBeCloseTo(20 * 10 * 1.35)
    expect(ships('quinquereme', 'boarding').mods.terrain).toBe(1)
  })

  it('es determinista con la misma secuencia de azar', () => {
    const run = () => battle(90, { tactic: 'cavalryFlank', stance: 'phalanx', terrain: 'hills' }, seq(0.31, 0.77, 0.12, 0.64, 0.9))
    expect(run()).toEqual(run())
    expect(battle(90, {}, fixed(0.1)).playerForce).not.toBe(battle(90, {}, fixed(0.9)).playerForce)
    expect(run().chronicle.text.length).toBeGreaterThan(20)
  })

  it('reparte las bajas por tipo con la suma exacta', () => {
    const losses = scaleLosses({ curiaWarrior: 30, celeres: 10, slinger: 7 }, 0.5)
    expect(countUnits(losses)).toBe(Math.round(47 * 0.5))
    expect(scaleLosses({ curiaWarrior: 3 }, 0)).toEqual({})
  })
})

describe('informe de exploradores', () => {
  it('reduce el margen de error con la tecnología y el general', () => {
    expect(scoutError({})).toBe(0.3)
    expect(scoutError({ scouting: 0.5 })).toBeCloseTo(0.15)
    expect(scoutError({ scouting: 0.5 }, { id: 'g', level: 1, scouting: 0.2 })).toBeCloseTo(0.09)
    expect(scoutError({ scouting: 5 })).toBe(combat.scoutMinError)
  })

  it('estima la fuerza dentro del margen y da composición y postura probable', () => {
    const enemy = { curiaWarrior: 60, celeres: 20, slinger: 20 }
    const truth = armyPower(enemy)
    const weights = { charge: 5, ambush: 2, phalanx: 3 }
    const mid = scoutReport(enemy, weights, {}, fixed(0.5))
    expect(mid.strength).toBe(truth)
    expect(mid.composition).toMatchObject({ infantry: 60, cavalry: 20, ranged: 20 })
    expect(mid.likely).toBe('charge')
    for (const r of [0, 0.25, 0.99]) {
      const rep = scoutReport(enemy, weights, {}, fixed(r))
      expect(Math.abs(rep.strength - truth) / truth).toBeLessThanOrEqual(0.3 + 1e-9)
      expect(rep.low).toBeLessThanOrEqual(truth)
      expect(rep.high).toBeGreaterThanOrEqual(truth - 1)
    }
    const sharp = scoutReport(enemy, weights, { scouting: 0.5 }, fixed(0.5))
    expect(sharp.stances.charge).toBeGreaterThan(mid.stances.charge)
  })

  it('elige la postura real según los pesos del pueblo', () => {
    const w = { charge: 1, ambush: 1, phalanx: 2 }
    expect([0, 0.3, 0.6, 0.99].map(r => pickStance(w, fixed(r)))).toEqual(['charge', 'ambush', 'phalanx', 'phalanx'])
    expect(countUnits(forceFromStrength(1000, { infantry: 0.5, cavalry: 0.5 }, 1))).toBeGreaterThan(0)
  })
})

describe('ejército, mantenimiento y reclutamiento', () => {
  it('convierte los números heredados en unidades', () => {
    expect(legacyTroops(50, 10, 5)).toEqual({ curiaWarrior: 55, celeres: 10 })
    expect(legacyTroops(0, 0, 0)).toEqual({})
    expect(initArmy().garrison).toEqual({ curiaWarrior: 50, celeres: 10 })
  })

  it('calcula el mantenimiento anual y lo reduce con los modificadores', () => {
    const a = initArmy()
    expect(upkeep(a)).toMatchObject({ wheat: 26, coins: 10 })
    expect(upkeep(a, { upkeep: -0.5 })).toMatchObject({ wheat: 13, coins: 5 })
    expect(upkeep({ ...a, queue: [{ unit: 'slinger', count: 10, years: 1 }] })).toMatchObject({ wheat: 30, coins: 12 })
    expect(armyPower({ curiaWarrior: 50, celeres: 10 }, { 'attack.cavalry': 0.5 })).toBe(500 + 140 * 1.5)
  })

  it('el reclutamiento tarda un año, cobra y exige edificios, época, tecnología y recursos', () => {
    const a = initArmy()
    const stock = { wheat: 0, wood: 100, stone: 0, iron: 0, coins: 100 }
    const r = recruit(a, 'slinger', 10, caps, stock)
    if (!r.ok) throw new Error(r.error)
    expect(r.cost).toEqual({ wood: 40, coins: 60 })
    expect(r.slice.queue).toEqual([{ unit: 'slinger', count: 10, years: 1, site: 'barracks', paid: r.cost }])
    expect(r.slice.garrison).toEqual(a.garrison)
    const out = resolveArmyYear(ctxFor(), r.slice)
    expect(out.slice.queue).toEqual([])
    expect(out.slice.garrison.slinger).toBe(10)
    expect(out.chronicle.some(c => c.text.includes('Honderos'))).toBe(true)
    expect(recruit(a, 'slinger', 10, { ...caps, buildings: {} }, stock)).toEqual({ ok: false, error: 'building' })
    expect(recruit(a, 'veteranManiple', 1, caps, stock)).toEqual({ ok: false, error: 'era' })
    expect(recruit(a, 'manipularLegion', 1, { ...caps, era: 1, buildings: { barracks: 3 } }, stock)).toEqual({ ok: false, error: 'tech' })
    expect(recruit(a, 'slinger', 100, caps, stock)).toEqual({ ok: false, error: 'stock' })
    expect(recruit(a, 'slinger', 10, { ...caps, freePeople: 5 }, stock)).toEqual({ ok: false, error: 'people' })
    expect(recruit(a, 'slinger', 0, caps, stock)).toEqual({ ok: false, error: 'count' })
    expect(recruit(a, 'nada', 1, caps, stock)).toEqual({ ok: false, error: 'unknown' })
    const cheap = recruit(a, 'slinger', 10, caps, stock, { recruitCost: -0.5 })
    expect(cheap.ok && cheap.cost).toEqual({ wood: 20, coins: 30 })
  })

  it('reentrena a la mitad del coste de la unidad nueva y tarda un año', () => {
    const a = initArmy()
    const era1: Caps = { ...caps, era: 1, buildings: { barracks: 2, stables: 2, range: 2 } }
    expect(retrainCost('curiaWarrior', 10)).toEqual({ wood: 40, iron: 15, coins: 70 })
    const stock = { wheat: 0, wood: 500, stone: 0, iron: 50, coins: 500 }
    const r = retrain(a, 'curiaWarrior', 10, era1, stock)
    if (!r.ok) throw new Error(r.error)
    expect(r.to).toBe('phalanxServian')
    expect(r.slice.garrison.curiaWarrior).toBe(40)
    expect(r.slice.queue).toEqual([{ unit: 'phalanxServian', count: 10, years: 1, site: 'smithy', paid: r.cost }])
    expect(resolveArmyYear(ctxFor(), r.slice).slice.garrison.phalanxServian).toBe(10)
    expect(retrain(a, 'curiaWarrior', 10, caps, stock)).toEqual({ ok: false, error: 'era' })
    expect(retrain(a, 'curiaWarrior', 99, era1, stock)).toEqual({ ok: false, error: 'units' })
    expect(retrain(a, 'foederati', 1, era1, stock)).toEqual({ ok: false, error: 'noUpgrade' })
  })

  it('oculta las unidades superadas por su mejora y lista los ids de otros sistemas', () => {
    const ids = (c: Caps) => availableUnits(c).map(u => u.id)
    expect(ids(caps)).toEqual(['curiaWarrior', 'celeres', 'slinger'])
    expect(ids({ era: 1, buildings: { barracks: 3, stables: 2, range: 2 }, techs: ['military.maniple'] })).toEqual(['slinger', 'manipularLegion', 'equites', 'servianLevy'])
    expect(requiredIds.buildings).toEqual(['barracks', 'range', 'shipyard', 'siegeWorkshop', 'stables'])
    expect(requiredIds.techs).toContain('naval.shipbuilding')
    expect(Object.values(units).filter(u => u.category === 'naval').map(u => u.id)).toEqual(['bireme', 'trireme', 'quinquereme', 'liburna'])
    expect(defaultUnit('infantry', 3)?.id).toBe('cohortLegionary')
    for (let era = 0; era <= 6; era++) for (const c of ['infantry', 'cavalry', 'ranged'] as const) expect(defaultUnit(c, era as 0)).toBeDefined()
  })

  it('licencia unidades de la guarnición', () => {
    const a = initArmy()
    const r = disband(a, { curiaWarrior: 20 })
    expect(r.ok && r.slice.garrison.curiaWarrior).toBe(30)
    expect(r.ok && r.released).toBe(20)
    expect(disband(a, { curiaWarrior: 99 })).toEqual({ ok: false, error: 'units' })
  })

  it('forma, divide, fusiona y disuelve ejércitos respetando el mando', () => {
    let s: ArmyState = initArmy(450, 10)
    expect(maxSize('army', undefined)).toBe(400)
    expect(maxSize('army', 5, { armySize: 0.5 })).toBe(Math.round(1000 * 1.5))
    expect(formArmy(s, 'Grande', { curiaWarrior: 410 })).toEqual({ ok: false, error: 'size' })
    const formed = formArmy(s, 'Legión I', { curiaWarrior: 410 }, 'cam', generals)
    if (!formed.ok) throw new Error(formed.error)
    s = formed.slice
    expect(s.garrison).toEqual({ curiaWarrior: 40, celeres: 10 })
    expect(s.armies[0]).toMatchObject({ id: 'a1', location: 'roma', morale: 60, general: 'cam' })
    expect(formArmy(s, 'Otra', { celeres: 5 }, 'cam', generals)).toEqual({ ok: false, error: 'general' })
    expect(formArmy(s, 'Naves', { curiaWarrior: 5 }, undefined, generals).ok).toBe(true)
    expect(formFleet(s, 'Armada', { curiaWarrior: 5 })).toEqual({ ok: false, error: 'naval' })
    expect(formArmy(s, 'Barcos', { trireme: 1 })).toEqual({ ok: false, error: 'land' })
    const split = splitForce(s, 'a1', { curiaWarrior: 10 }, 'Destacamento')
    if (!split.ok) throw new Error(split.error)
    expect(split.slice.armies.map(a => countUnits(a.units))).toEqual([400, 10])
    expect(split.slice.armies[1].general).toBeUndefined()
    expect(splitForce(s, 'a1', { curiaWarrior: 410 }, 'x')).toEqual({ ok: false, error: 'units' })
    const merged = mergeForces(split.slice, 'a1', split.id, generals)
    expect(merged.ok && merged.slice.armies.map(a => countUnits(a.units))).toEqual([410])
    const noGeneral = assignGeneral(s, 'a1', undefined, generals)
    expect(noGeneral).toEqual({ ok: false, error: 'size' })
    const lowLevel = assignGeneral(s, 'a1', 'rom', generals)
    expect(lowLevel).toEqual({ ok: false, error: 'size' })
    const back = dissolveForce(s, 'a1')
    expect(back.ok && back.slice.garrison).toEqual({ curiaWarrior: 450, celeres: 10 })
    expect(back.ok && back.slice.armies).toEqual([])
    const away = { ...s, armies: [{ ...s.armies[0], location: 'latium' as const }] }
    expect(dissolveForce(away, 'a1')).toEqual({ ok: false, error: 'location' })
    expect(addUnits({ a1: 0 }, {})).toEqual({})
  })

  it('forma flotas solo con naves', () => {
    const s: ArmyState = { ...initArmy(), garrison: { trireme: 4, quinquereme: 2, curiaWarrior: 5 } }
    const r = formFleet(s, 'Armada', { trireme: 3, quinquereme: 2 })
    if (!r.ok) throw new Error(r.error)
    expect(r.slice.fleets[0].id).toBe('f1')
    expect(r.slice.garrison).toEqual({ trireme: 1, curiaWarrior: 5 })
  })

  it('aplica bajas, moral y pérdida del general', () => {
    const base = formArmy(initArmy(), 'Legión', { curiaWarrior: 30 }, 'cam', generals)
    if (!base.ok) throw new Error(base.error)
    const s = applyLosses(base.slice, 'a1', { curiaWarrior: 10 }, -25, 'captured')
    expect(s.armies[0]).toMatchObject({ units: { curiaWarrior: 20 }, morale: 35, general: undefined })
    expect(applyLosses(base.slice, 'a1', { curiaWarrior: 30 }).armies).toEqual([])
  })
})

describe('año del ejército', () => {
  const withArmy = (morale = 60, extra: Partial<ArmyState['armies'][0]> = {}): ArmyState => {
    const r = formArmy(initArmy(), 'Legión', { curiaWarrior: 40 }, 'cam', generals)
    if (!r.ok) throw new Error(r.error)
    return { ...r.slice, armies: [{ ...r.slice.armies[0], morale, ...extra }] }
  }

  it('cobra el mantenimiento y sube la moral hacia el objetivo si hay paga', () => {
    const out = resolveArmyYear(ctxFor(), withArmy(60), generals)
    expect(out.stock).toEqual({ wheat: -26, coins: -10 })
    expect(out.slice.armies[0].morale).toBe(64)
    expect(resolveArmyYear(ctxFor(), withArmy(69), generals).slice.armies[0].morale).toBe(70)
    expect(resolveArmyYear(ctxFor(), withArmy(95), generals).slice.armies[0].morale).toBe(92)
    expect(resolveArmyYear({ ...ctxFor(), mods: { morale: 10 } }, withArmy(60), generals).slice.armies[0].morale).toBe(64)
  })

  it('sin paga baja la moral en proporción y solo cobra lo que hay', () => {
    const out = resolveArmyYear(ctxFor({ coins: 5 }), withArmy(60), generals)
    expect(out.stock).toEqual({ wheat: -13, coins: -5 })
    expect(out.slice.armies[0].morale).toBe(60 - Math.round(0.5 * 25))
    expect(out.chronicle[0]).toMatchObject({ tone: 'bad' })
    expect(out.chronicle[0].text).toContain('50 %')
  })

  it('con la moral por los suelos hay riesgo de motín y deserción', () => {
    const mutiny = resolveArmyYear(ctxFor({ coins: 0 }, fixed(0)), withArmy(30), generals)
    const a = mutiny.slice.armies[0]
    expect(countUnits(a.units)).toBeLessThan(40)
    expect(countUnits(a.units)).toBeGreaterThanOrEqual(24)
    expect(mutiny.chronicle.some(c => c.text.includes('Motín'))).toBe(true)
    const calm = resolveArmyYear(ctxFor({ coins: 0 }, fixed(0.99)), withArmy(30), generals)
    expect(countUnits(calm.slice.armies[0].units)).toBe(40)
    expect(resolveArmyYear(ctxFor({}, fixed(0)), withArmy(60), generals).slice.armies[0].units).toEqual({ curiaWarrior: 40 })
  })

  it('la campaña larga fatiga y un ejército sobredimensionado pierde moral', () => {
    const out = resolveArmyYear(ctxFor(), withArmy(70, { location: 'sabina', campaignYears: 2 }), generals)
    expect(out.slice.armies[0]).toMatchObject({ campaignYears: 3, morale: 69 })
    const big = withArmy(70)
    big.armies[0] = { ...big.armies[0], units: { curiaWarrior: 40 } }
    const tiny: Generals = { cam: { id: 'cam', level: 0 } }
    const small = resolveArmyYear(ctxFor(), { ...big, armies: [{ ...big.armies[0], units: { curiaWarrior: 401 } }] }, tiny)
    expect(small.slice.armies[0].morale).toBe(65)
  })

  it('es determinista y no muta la entrada', () => {
    const s = withArmy(20)
    const copy = structuredClone(s)
    const run = () => resolveArmyYear(ctxFor({ coins: 0 }, seq(0.1, 0.4, 0.8)), s, generals)
    expect(run()).toEqual(run())
    expect(s).toEqual(copy)
  })
})

describe('validación', () => {
  it('acepta estados válidos y sobrevive a JSON', () => {
    const s = initArmy()
    expect(validateArmy(s)).toBe(true)
    expect(validateArmy(JSON.parse(JSON.stringify(s)))).toBe(true)
    const r = formArmy(s, 'Legión', { curiaWarrior: 10 }, 'cam', generals)
    expect(r.ok && validateArmy(r.slice)).toBe(true)
  })

  it('rechaza estructuras rotas', () => {
    const s = initArmy()
    const bad: unknown[] = [
      null, 1, [], {}, { ...s, version: 2 }, { ...s, garrison: { nadie: 3 } }, { ...s, garrison: { curiaWarrior: -1 } }, { ...s, garrison: { curiaWarrior: 1.5 } },
      { ...s, queue: [{ unit: 'slinger', count: 1, years: 0 }] }, { ...s, armies: [{}] }, { ...s, nextId: 0 }, { ...s, fleets: 'x' },
    ]
    for (const v of bad) expect(validateArmy(v)).toBe(false)
    const r = formArmy(s, 'Legión', { curiaWarrior: 10 })
    if (!r.ok) throw new Error(r.error)
    const f = r.slice.armies[0]
    expect(validateArmy({ ...r.slice, armies: [{ ...f, morale: 101 }] })).toBe(false)
    expect(validateArmy({ ...r.slice, armies: [{ ...f, location: 'atlantis' }] })).toBe(false)
    expect(validateArmy({ ...r.slice, armies: [{ ...f, orders: 'volar' }] })).toBe(false)
    expect(validateArmy({ ...r.slice, armies: [f, f] })).toBe(false)
    expect(validateArmy({ ...r.slice, armies: [{ ...f, units: { curiaWarrior: 0 } }] })).toBe(false)
  })

  it('todas las unidades tienen datos coherentes y tácticas con id', () => {
    for (const u of Object.values(units)) {
      expect(u.attack).toBeGreaterThan(0)
      expect(u.hp).toBeGreaterThan(0)
      if (u.upgradesTo) expect(units[u.upgradesTo]).toBeDefined()
    }
    expect(Object.keys(tactics)).toHaveLength(10)
  })
})

describe('paneles', () => {
  const env: ArmyEnv = { era: 0, caps, stock: { wheat: 100, wood: 100, stone: 0, iron: 0, coins: 200 }, mods: {}, generals: { cam: { id: 'cam', name: 'Camilo', level: 5 } } }
  const act = (slice: ArmyState, view: ArmyView, action: string, value: string) => {
    const r = handleArmyAction(slice, view, action, value, env)
    if (!r) throw new Error('no manejada')
    return r
  }

  it('dibuja las pestañas con acciones army- y sin desbordes de texto', () => {
    const html = (tab: ArmyView['tab']) => armyPanel(initArmy(), { ...initialArmyView(), tab }, env)
    for (const tab of ['garrison', 'recruit', 'armies', 'fleets'] as const) {
      const actions = [...html(tab).matchAll(/data-action="([^"]+)"/g)].map(m => m[1])
      expect(actions.length).toBeGreaterThan(3)
      expect(actions.every(a => a.startsWith('army-'))).toBe(true)
    }
    expect(html('recruit')).toContain('Honderos')
    expect(html('garrison')).toContain('Guerreros de las curias')
    expect(handleArmyAction(initArmy(), initialArmyView(), 'build', '', env)).toBeUndefined()
  })

  it('recluta con selector, forma un ejército, asigna general y reporta errores en castellano', () => {
    let slice = initArmy()
    let view = initialArmyView()
    view = act(slice, view, 'army-step', 'r:slinger:9').view
    const recruited = act(slice, view, 'army-recruit', 'slinger')
    expect(recruited.spend).toEqual({ wood: 40, coins: 60 })
    expect(recruited.slice.queue[0]).toMatchObject({ unit: 'slinger', count: 10 })
    expect(act(slice, initialArmyView(), 'army-disband', 'curiaWarrior').error).toBe('Cantidad no válida')
    view = act(slice, view, 'army-step', 'g:curiaWarrior:10').view
    view = act(slice, view, 'army-step', 'g:curiaWarrior:100').view
    expect(view.steps['g:curiaWarrior']).toBe(50)
    const formed = act(slice, view, 'army-form', 'army')
    slice = formed.slice
    expect(slice.armies[0].units).toEqual({ curiaWarrior: 50 })
    expect(formed.view).toMatchObject({ tab: 'armies', selected: 'a1' })
    slice = act(slice, formed.view, 'army-general', 'a1:cam').slice
    expect(slice.armies[0].general).toBe('cam')
    const html = armyPanel(slice, formed.view, env)
    expect(html).toContain('Camilo')
    expect(html).toContain('army-split')
  })

  it('recorre el flujo de batalla: informe, táctica, resultado y cierre', () => {
    const benv: BattleEnv = { era: 1, unlocked: [], roll: fixed(0.5) }
    const setup = {
      armyId: 'a1', enemyName: 'Sabinos', enemy: side({ curiaWarrior: 60 }, { general: undefined }), stanceWeights: { charge: 3, ambush: 1, phalanx: 1 },
      terrain: 'hills' as const, walls: 0, playerDefends: false, naval: false,
    }
    let flow = startBattle(setup, side({ curiaWarrior: 100 }), benv)
    expect(flow.stance).toBe('charge')
    expect(flow.report.likely).toBe('charge')
    expect(battlePanel(flow, benv)).toContain('Informe de exploradores')
    flow = handleBattleAction(flow, 'battle-next', '', benv)!.flow
    const picker = battlePanel(flow, benv)
    expect(picker).toContain('Testudo')
    expect(picker).toContain('Requiere tecnología o talento')
    expect(picker).not.toContain('Embestida (')
    expect(handleBattleAction(flow, 'battle-confirm', '', benv)!.flow.step).toBe('tactic')
    flow = handleBattleAction(flow, 'battle-pick', 'testudo', benv)!.flow
    flow = handleBattleAction(flow, 'battle-confirm', '', benv)!.flow
    expect(flow.result).toMatchObject({ fit: 'good', outcome: 'crushing' })
    const html = battlePanel(flow, benv)
    expect(html).toContain('Victoria aplastante')
    expect(html).toMatch(/<svg|class="art painted"/)
    expect([...html.matchAll(/data-action="([^"]+)"/g)].every(m => m[1].startsWith('battle-'))).toBe(true)
    expect(handleBattleAction(flow, 'battle-close', '', benv)).toMatchObject({ done: true })
    expect(handleBattleAction(flow, 'army-tab', '', benv)).toBeUndefined()
  })
})

it('recluta honderos hasta el año de entrada de los vélites', () => {
  const caps: Caps = { era: 2, year: -212, buildings: { range: 2 }, techs: [] }
  expect(availableUnits(caps).map(unit => unit.id)).toContain('slinger')
  expect(availableUnits(caps).map(unit => unit.id)).not.toContain('velites')
  expect(availableUnits({ ...caps, year: -211 }).map(unit => unit.id)).toContain('velites')
})
