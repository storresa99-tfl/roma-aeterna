import { describe, expect, it } from 'vitest'
import { heroById, heroDefs, heroRules, rulerTitles, shiftYear, succession, talents } from '../data/heroes'
import { laws } from '../data/laws'
import { dipRules, eraFactions, missions, rivals } from '../data/politics'
import { chronicleNews, newsRank, normalizeNews, sortNews } from './news'
import { seededRoll } from '../systems/registry'
import { startGame } from './city'
import type { Era, YearContext } from './contracts'
import { factionList } from '../data/factions'
import type { FactionId } from './contracts'
import {
  acceptChance, answerArrear, answerDemand, answerOffer, answerRequest, betrayChance, blocsOf, kinOf, pairKey, tieOf, blocked, breakTreaty, chanceFor, clientTroops, dipAction, diplomacyMods, ensureActors, esteemOf,
  normalizeDiplomacy, registerBattle, resolveDiplomacyYear, stageOf, startDiplomacy, supportBonus, tributeBalance, traitsOf, validateDiplomacy,
  type DipCtx, type DiplomacyState, type TreatyKind, type World,
} from './diplomacy'
import {
  assign, emptyHeroes, gainXp, generalBonus, heroFell, heroMods, learnTalent, recordOf, recruit, resolveHeroesYear, startHeroes, useAbility, validateHeroes, xpFor,
  type HeroesState,
} from './heroes'
import {
  applyHeroEffect, designateHeir, goalDone, lawStatus, proposeLaw, resolveSenateYear, respondRival, spendToPass, startSenate, validateSenate, voteForecast,
  type Facts, type SenateState,
} from './senate'
import { eraOf } from './year'

const constant = (n: number) => () => n
const base = startGame(1)
const ctxAt = (year: number, roll = 0.5): YearContext => ({ state: base, era: eraOf(year) as Era, year, mods: {}, roll: constant(roll) })
const addTreatyFor = (s: DiplomacyState, f: FactionId, kind: TreatyKind, since = -600, years = 20): DiplomacyState =>
  ({ ...s, relations: { ...s.relations, [f]: { ...s.relations[f]!, treaties: [...s.relations[f]!.treaties, { kind, since, ...(kind === 'marriage' ? {} : { until: since + years }) }] } } })
const facts = (p: Partial<Facts> = {}): Facts => ({ owned: [], buildingLevels: {}, troopsSent: {}, treaties: [], ...p })
/** Avanza héroes año a año. */
const runHeroes = (s: HeroesState, from: number, to: number, roll = 0.5) => {
  let slice = s
  const events: { year: number; signals: string[] }[] = []
  for (let y = from; y <= to; y = shiftYear(y, 1)) {
    const out = resolveHeroesYear(ctxAt(y, roll), slice)
    slice = out.slice
    if (out.signals.length) events.push({ year: y, signals: out.signals })
  }
  return { slice, events }
}
const hired = (id: string, level = 1, fate = heroById[id].died): HeroesState => {
  const s = emptyHeroes()
  const withHero: HeroesState = { ...s, available: [id], fates: { [id]: fate } }
  const r = recruit(withHero, id, 999).slice
  return level > 1 ? gainXp(r, id, 100000) : r
}

describe('héroes: aparición y muerte', () => {
  it('los datos son coherentes y los reyes son legendarios', () => {
    expect(new Set(heroDefs.map(h => h.id)).size).toBe(heroDefs.length)
    for (const h of heroDefs) expect(h.died).toBeGreaterThan(h.appears)
    expect(['romulo', 'numa', 'servio'].every(id => heroById[id].legendary)).toBe(true)
    expect(heroById.apio.uncertain && heroById.teodosio.uncertain).toBe(true)
    expect(talents.length).toBe(24)
  })

  it('Rómulo está disponible al fundar Roma y los demás aparecen a los 25 años', () => {
    expect(startHeroes(-753, constant(0.5)).available).toEqual(['romulo'])
    const at = (year: number, id: string) => runHeroes(emptyHeroes(), -753, year).slice.available.includes(id)
    expect(shiftYear(-236, 25)).toBe(-211)
    expect(heroById.escipionAfricano.appears).toBe(-211)
    expect(at(-212, 'escipionAfricano')).toBe(false)
    expect(at(-211, 'escipionAfricano')).toBe(true)
    expect(heroById.germanico.appears).toBe(11)
  })

  it('emite la señal heroAppeared y una línea de crónica', () => {
    const out = resolveHeroesYear(ctxAt(-211), runHeroes(emptyHeroes(), -753, -212).slice)
    expect(out.signals).toContain('heroAppeared')
    expect(out.chronicle.some(c => c.text.includes('Escipión el Africano'))).toBe(true)
  })

  it('muere a su año histórico ±5 según la tirada y avisa con heroDied', () => {
    const serve = (roll: number) => {
      const found = runHeroes(emptyHeroes(), -753, -422, roll).slice
      return runHeroes(recruit(found, 'camilo', 999).slice, shiftYear(-422, 1), -300, roll)
    }
    const early = serve(0)
    const late = serve(0.999)
    expect(early.events.find(e => e.signals.includes('heroDied'))?.year).toBe(-370)
    expect(late.events.find(e => e.signals.includes('heroDied'))?.year).toBe(-360)
    expect(early.slice.recruited).toHaveLength(0)
    expect(early.slice.dead.find(d => d.id === 'camilo')).toMatchObject({ cause: 'age', year: -370 })
  })

  it('el destino de un héroe que aparece queda fijado al aparecer (determinista)', () => {
    const a = runHeroes(emptyHeroes(), -753, -300, 0.3).slice
    const b = runHeroes(emptyHeroes(), -753, -300, 0.3).slice
    expect(a).toEqual(b)
    expect(Math.abs(a.fates.camilo - heroById.camilo.died)).toBeLessThanOrEqual(heroRules.deathSpread)
    expect(runHeroes(emptyHeroes(), -753, -515).slice.fates.bruto).toBe(-509)
  })

  it('un héroe puede caer en batalla', () => {
    const r = heroFell(hired('cesar'), 'cesar', -49)
    expect(r.slice.recruited).toHaveLength(0)
    expect(r.slice.dead).toEqual([{ id: 'cesar', year: -49, cause: 'battle', level: 1 }])
  })
})

describe('héroes: reclutar, experiencia y talentos', () => {
  it('reclutar cuesta gloria y se rechaza si falta', () => {
    const s = { ...emptyHeroes(), available: ['mario'], fates: { mario: -86 } }
    expect(recruit(s, 'mario', 10).ok).toBe(false)
    const ok = recruit(s, 'mario', 500)
    expect(ok).toMatchObject({ ok: true, spent: heroById.mario.glory })
    expect(ok.slice.available).toEqual([])
    expect(recordOf(ok.slice, 'mario')).toMatchObject({ level: 1, role: 'idle' })
  })

  it('la experiencia sube niveles hasta el 30', () => {
    const s = hired('mario')
    const l2 = gainXp(s, 'mario', xpFor(1))
    expect(recordOf(l2, 'mario')).toMatchObject({ level: 2, xp: 0 })
    expect(recordOf(gainXp(s, 'mario', xpFor(1) + 10), 'mario')).toMatchObject({ level: 2, xp: 10 })
    expect(recordOf(gainXp(s, 'mario', 1e6), 'mario')!.level).toBe(heroRules.maxLevel)
  })

  it('los talentos piden puntos y requisitos, y dan modificadores', () => {
    const s = hired('mario')
    expect(learnTalent(s, 'mario', 'm-drill').ok).toBe(false)
    const lv = hired('mario', 30)
    expect(learnTalent(lv, 'mario', 'm-legion').ok).toBe(false)
    const a = learnTalent(lv, 'mario', 'm-drill').slice
    const b = learnTalent(a, 'mario', 'm-legion').slice
    expect(learnTalent(b, 'mario', 'm-legion').ok).toBe(false)
    expect(generalBonus(b, 'mario')).toEqual({})
    const general = assign(b, 'mario', 'general').slice
    const bonus = generalBonus(general, 'mario')
    expect(bonus.morale).toBe(3)
    expect(bonus['attack.infantry']).toBeCloseTo(0.06 + 0.004 * 29, 5)
    expect(validateHeroes(general)).toEqual([])
  })

  it('el árbol fuera de la rama destacada rinde la mitad', () => {
    const main = assign(learnTalent(hired('mario', 30), 'mario', 'm-drill').slice, 'mario', 'general').slice
    const off = assign(learnTalent(hired('servio', 30), 'servio', 'm-drill').slice, 'servio', 'general').slice
    expect(generalBonus(off, 'servio').morale).toBe(1.5)
    expect(generalBonus(main, 'mario').morale).toBe(3)
  })

  it('el magistrado político aporta influencia y solo hay un magistrado', () => {
    let s = hired('ciceron', 30)
    s = learnTalent(s, 'ciceron', 'p-oratory').slice
    expect(heroMods(s).influence ?? 0).toBe(0)
    s = assign(s, 'ciceron', 'magistrate').slice
    expect(heroMods(s).influence).toBeCloseTo(1 + 0.05 * 29, 5)
    const two: HeroesState = { ...s, available: ['pompeyo'], fates: { ...s.fates, pompeyo: -48 } }
    let t = recruit(two, 'pompeyo', 999).slice
    t = assign(t, 'pompeyo', 'magistrate').slice
    expect(t.recruited.filter(r => r.role === 'magistrate').map(r => r.id)).toEqual(['pompeyo'])
    expect(validateHeroes(t)).toEqual([])
  })

  it('la habilidad única da modificadores durante N años y tiene recarga', () => {
    let s = hired('romulo', 1, -600)
    const used = useAbility(s, 'romulo')
    expect(used.ok).toBe(true)
    s = used.slice
    expect(heroMods(s).growth).toBe(0.15)
    expect(useAbility(s, 'romulo').ok).toBe(false)
    for (let y = 1; y <= 10; y++) s = resolveHeroesYear(ctxAt(-700 + y), s).slice
    expect(heroMods(s).growth ?? 0).toBe(0)
    expect(recordOf(s, 'romulo')!.cooldown).toBe(20)
    for (let y = 11; y <= 30; y++) s = resolveHeroesYear(ctxAt(-700 + y), s).slice
    expect(useAbility(s, 'romulo').ok).toBe(true)
  })

  it('valida estados rotos', () => {
    const s = hired('mario')
    const broken: HeroesState = { ...s, recruited: [{ ...s.recruited[0], level: 31, talents: ['m-legion'], cooldown: -1 }], available: ['mario', 'nadie'] }
    expect(validateHeroes(broken).length).toBeGreaterThanOrEqual(4)
    expect(validateHeroes(emptyHeroes())).toEqual([])
  })
})

describe('Senado: facciones, votaciones y misiones', () => {
  it('cada época tiene facciones y el gobernante un título', () => {
    for (const e of [0, 1, 2, 3, 4, 5, 6] as Era[]) {
      expect(eraFactions[e].length).toBeGreaterThanOrEqual(2)
      expect(rulerTitles[e].title).toBeTruthy()
    }
    expect(startSenate(-753, 0).sympathy).toEqual({ ancianos: 10, familias: 0 })
    expect(validateSenate(startSenate(-753, 0))).toEqual([])
  })

  it('las leyes llevan las fechas verificadas', () => {
    const year = (id: string) => laws.find(l => l.id === id)!.from
    expect([year('tribunado'), year('doceTablas'), year('liciniasSextias'), year('hortensia'), year('agraria'), year('gabinia'), year('antoniniana'), year('precios'), year('milan')])
      .toEqual([-494, -450, -367, -287, -133, -67, 212, 301, 313])
  })

  it('calcula la previsión de voto con simpatía, inclinación e influencia', () => {
    const s = startSenate(-494, 1)
    const f = voteForecast(s, 'tribunado', 1)
    expect(f.base).toBeCloseTo((1.2 * 0.34 + 0.77) / 2.2, 4)
    expect(f.needed).toBe(0.5)
    expect(voteForecast(s, 'tribunado', 1, 10).bonus).toBeCloseTo(0.12, 5)
    expect(voteForecast(s, 'tribunado', 1, 1000).bonus).toBe(0.35)
    expect(voteForecast(s, 'tribunado', 5).needed).toBe(0.4)
    const liked = { ...s, sympathy: { patricios: 100, plebeyos: 100 } }
    expect(voteForecast(liked, 'tribunado', 1).base).toBeGreaterThan(voteForecast(s, 'tribunado', 1).base)
  })

  it('una ley con apoyo insuficiente falla y con influencia suficiente prospera', () => {
    const s = { ...startSenate(-133, 3), influence: 60 }
    const need = spendToPass(s, 'agraria', 3)
    expect(need).toBeGreaterThan(0)
    const lost = proposeLaw(s, 'agraria', 0, { era: 3, year: -133, roll: constant(0.5) })
    expect(lost).toMatchObject({ ok: true, passed: false })
    expect(lost.slice.influence).toBe(60 - 25)
    expect(lawStatus(lost.slice, 'agraria', -132)).toBe('retry')
    expect(lawStatus(lost.slice, 'agraria', -129)).toBe('ok')
    const won = proposeLaw(s, 'agraria', need, { era: 3, year: -133, roll: constant(0.5) })
    expect(won).toMatchObject({ ok: true, passed: true })
    expect(won.slice.influence).toBe(60 - 25 - need)
    expect(won.slice.laws).toEqual([{ id: 'agraria', year: -133 }])
    expect(won.slice.sympathy.populares).toBe(20)
    expect(won.slice.sympathy.optimates).toBe(-25)
    expect(lawStatus(won.slice, 'agraria', -120)).toBe('enacted')
  })

  it('no se propone antes de su año ni sin influencia', () => {
    const s = startSenate(-500, 1)
    expect(lawStatus(s, 'doceTablas', -460)).toBe('early')
    expect(proposeLaw(s, 'doceTablas', 0, { era: 1, year: -460, roll: constant(0.5) }).ok).toBe(false)
    expect(proposeLaw({ ...s, influence: 0 }, 'tribunado', 0, { era: 1, year: -494, roll: constant(0.5) }).ok).toBe(false)
  })

  it('el Senado encarga una misión, la da por cumplida con los hechos y premia', () => {
    let s: SenateState = { ...startSenate(-420, 1), nextMission: -420 }
    const issued = resolveSenateYear(ctxAt(-420, 0), s, facts())
    expect(issued.slice.mission).toMatchObject({ id: 'm1-veii', goal: { kind: 'conquer', region: 'veii' } })
    expect(issued.signals).toContain('senate')
    s = issued.slice
    const idle = resolveSenateYear(ctxAt(-419, 0), s, facts())
    expect(idle.slice.mission).toBeDefined()
    const done = resolveSenateYear(ctxAt(-418, 0), idle.slice, facts({ owned: ['veii'] }))
    expect(done.slice.mission).toBeUndefined()
    expect(done.slice.done).toEqual(['m1-veii'])
    expect(done).toMatchObject({ glory: 20, stock: { coins: 200 } })
    expect(done.slice.influence).toBeGreaterThanOrEqual(idle.slice.influence + 10)
    expect(done.signals).toContain('senate')
  })

  it('retira una misión imposible incluso el último día, sin registrar fracaso ni penalizar', () => {
    const s = { ...startSenate(-420, 1), nextMission: -420 }
    const issued = resolveSenateYear(ctxAt(-420, 0), s, facts()).slice
    const out = resolveSenateYear(ctxAt(issued.mission!.deadline, 0), { ...issued, influence: 50 }, { ...facts(), canContinue: () => false })
    expect(out.slice.failed).toEqual([])
    expect(out.slice.influence).toBeGreaterThanOrEqual(50)
    expect(out.slice.mission).toBeUndefined()
    expect(out.chronicle.some(c => c.tone === 'neutral')).toBe(true)
  })

  it('si vence el plazo, se pierde influencia y simpatía', () => {
    const s: SenateState = { ...startSenate(-420, 1), nextMission: -420 }
    const issued = resolveSenateYear(ctxAt(-420, 0), s, facts()).slice
    const out = resolveSenateYear(ctxAt(issued.mission!.deadline, 0), { ...issued, influence: 50 }, facts())
    expect(out.slice.mission).toBeUndefined()
    expect(out.slice.failed).toEqual(['m1-veii'])
    expect(out.slice.influence).toBeLessThan(50)
    expect(out.chronicle.some(c => c.tone === 'bad')).toBe(true)
  })

  it('comprueba cada tipo de objetivo', () => {
    const f = facts({ owned: ['veii'], buildingLevels: { wall: 3 }, troopsSent: { citerior: 2000 }, treaties: [{ faction: 'goths', kind: 'alliance' }] })
    expect(goalDone({ kind: 'conquer', region: 'veii' }, f)).toBe(true)
    expect(goalDone({ kind: 'conquer', region: 'sabina' }, f)).toBe(false)
    expect(goalDone({ kind: 'build', building: 'wall', level: 3 }, f)).toBe(true)
    expect(goalDone({ kind: 'build', building: 'wall', level: 4 }, f)).toBe(false)
    expect(goalDone({ kind: 'send', troops: 2000, region: 'citerior' }, f)).toBe(true)
    expect(goalDone({ kind: 'treaty', faction: 'goths', treaty: 'peace' }, f)).toBe(true)
    expect(goalDone({ kind: 'treaty', faction: 'huns', treaty: 'alliance' }, f)).toBe(false)
    expect(missions.every(m => m.reward.influence > 0 && m.years > 0)).toBe(true)
  })

  it('los rivales actúan y se les responde; sin respuesta surten efecto', () => {
    const year = -493
    const s0: SenateState = { ...startSenate(year, 1), influence: 80, nextMission: 999 }
    const s1 = resolveSenateYear(ctxAt(year, 0), s0, facts()).slice
    expect(s1.rivals.map(r => r.id)).toEqual(['coriolano'])
    const s2 = resolveSenateYear(ctxAt(year + 2, 0), s1, facts())
    expect(s2.slice.threats).toHaveLength(1)
    expect(s2.signals).toContain('senate')
    const answered = respondRival(s2.slice, 'coriolano', 'buy', { era: 1, year: year + 2, roll: constant(0) })
    expect(answered.passed).toBe(true)
    expect(answered.slice.threats).toHaveLength(0)
    expect(answered.slice.rivals[0].power).toBeLessThan(s2.slice.rivals[0].power)
    expect(answered.slice.influence).toBe(s2.slice.influence - 25)
    expect(respondRival(s2.slice, 'coriolano', 'eliminate', { era: 1, year: year + 2, roll: constant(0) }).ok).toBe(false)
    const ignored = resolveSenateYear(ctxAt(year + 5, 0.999), s2.slice, facts())
    expect(ignored.slice.threats).toHaveLength(0)
    expect(ignored.chronicle.length).toBeGreaterThan(0)
    expect(rivals.every(r => r.to >= r.from)).toBe(true)
  })

  it('las habilidades de héroes actúan sobre el Senado', () => {
    const s = startSenate(-100, 3)
    expect(applyHeroEffect(s, { key: 'sympathyAll', arg: 20 }).slice.sympathy).toEqual({ optimates: 20, populares: 20, caballeros: 20 })
    const agr = applyHeroEffect(s, { key: 'agrarianLaw', arg: 20 }).slice.sympathy
    expect(agr.populares).toBe(20)
    expect(agr.optimates).toBe(-20)
  })

  it('sucesión imperial: sin heredero hay interregno y con heredero se continúa', () => {
    const imperial: SenateState = { ...startSenate(100, 4), influence: 40, nextMission: 999, ruler: { age: 80, crisis: 0 } }
    const none = resolveSenateYear(ctxAt(100, 0), imperial, facts())
    expect(none.signals).toContain('choice')
    expect(none.slice.ruler.age).toBe(succession.startAge)
    expect(none.slice.effects.some(e => e.flag === 'interregnum')).toBe(true)
    const adopted = designateHeir(imperial, 'adopted', 4)
    expect(adopted.ok).toBe(true)
    expect(designateHeir(adopted.slice, 'son', 4).ok).toBe(false)
    const next = resolveSenateYear(ctxAt(100, 0), adopted.slice, facts())
    expect(next.slice.ruler).toMatchObject({ age: succession.heirAge, crisis: 0 })
    expect(next.slice.ruler.heir).toBeUndefined()
  })

  it('el golpe de los pretorianos es una crisis, no una derrota', () => {
    const angry: SenateState = { ...startSenate(100, 4), nextMission: 999, sympathy: { senado: 0, ejercito: -90, pretorianos: -90, plebe: 0 } }
    const out = resolveSenateYear(ctxAt(100, 0), angry, facts())
    expect(out.signals).toContain('choice')
    expect(out.slice.effects.length).toBeGreaterThan(0)
    const calm = resolveSenateYear(ctxAt(100, 0), angry, facts({ stability: 1 }))
    expect(calm.slice.ruler.crisis).toBe(0)
  })

  it('valida estados rotos', () => {
    const s = startSenate(-753, 0)
    const bad = { ...s, sympathy: { ancianos: 300, patricios: 0 }, laws: [{ id: 'x', year: 1 }, { id: 'x', year: 2 }] } as unknown as SenateState
    expect(validateSenate(bad).length).toBeGreaterThanOrEqual(4)
  })
})

describe('diplomacia', () => {
  const world: World = { ourPower: 60 }
  const dctx = (over: Partial<DipCtx> = {}): DipCtx => ({ year: -600, era: 0, coins: 1000, world, roll: constant(0.5), ...over })
  const withRel = (s: DiplomacyState, f: FactionId, patch: Partial<DiplomacyState['relations'][FactionId] & object>): DiplomacyState =>
    ({ ...s, relations: { ...s.relations, [f]: { ...s.relations[f]!, ...patch } } })
  const run = (s: DiplomacyState, from: number, to: number, roll: () => number, w: World = world, era: Era = 0) => {
    let slice = s
    const lines: string[] = []
    for (let y = from; y <= to; y++) {
      const out = resolveDiplomacyYear({ ...ctxAt(y, 0.5), era, roll }, slice, w)
      slice = out.slice
      lines.push(...out.chronicle.map(c => c.text))
    }
    return { slice, lines }
  }

  it('los 31 pueblos tienen lealtad y temperamento de 1 a 5', () => {
    for (const f of factionList) { expect(f.loyalty).toBeGreaterThanOrEqual(1); expect(f.loyalty).toBeLessThanOrEqual(5); expect(f.temper).toBeGreaterThanOrEqual(1); expect(f.temper).toBeLessThanOrEqual(5) }
    expect(factionList.length).toBe(31)
  })

  it('la probabilidad de aceptación es determinista y depende de estima, fuerza y carácter', () => {
    const calm = { loyalty: 3, temper: 2 } as const, wild = { loyalty: 3, temper: 5 } as const
    expect(acceptChance('alliance', 60, 1, calm)).toBe(acceptChance('alliance', 60, 1, calm))
    expect(acceptChance('alliance', 80, 1, calm)).toBeGreaterThan(acceptChance('alliance', 50, 1, calm))
    expect(acceptChance('alliance', 60, 1, calm)).toBeGreaterThan(acceptChance('alliance', 60, 1, wild))
    expect(acceptChance('peace', 0, 2, wild)).toBeGreaterThan(acceptChance('peace', 0, 0.5, wild))
    expect(acceptChance('peace', 0, 1, wild, { condition: 'theyTribute' })).toBeLessThan(acceptChance('peace', 0, 1, wild, { condition: 'weTribute' }))
    expect(acceptChance('alliance', 60, 1, calm, { fides: 90 })).toBeGreaterThan(acceptChance('alliance', 60, 1, calm, { fides: 20 }))
    expect(acceptChance('embassy', -90, 0.5, wild)).toBe(1)
  })

  it('la estima es una suma de motivos con lista, y cada motivo cuenta', () => {
    const s = startDiplomacy(0)
    const e = esteemOf(s, 'sabines', -600, world)
    expect(e.total).toBe(e.reasons.reduce((n, r) => n + r.value, 0))
    expect(e.reasons.find(r => r.key === 'character')!.value).toBe(-5) // temperamento 4
    expect(esteemOf(addTreatyFor(s, 'latins', 'alliance'), 'latins', -600, world).reasons.find(r => r.key === 'pact')!.value).toBe(15)
    expect(esteemOf(s, 'latins', -600, { ...world, border: { latins: true } }).reasons.find(r => r.key === 'border')!.value).toBe(-10)
    expect(esteemOf({ ...s, fides: 100 }, 'latins', -600, world).reasons.find(r => r.key === 'fides')!.value).toBe(10)
    expect(esteemOf({ ...s, fides: 0 }, 'latins', -600, world).reasons.find(r => r.key === 'fides')!.value).toBe(-10)
    expect(esteemOf(s, 'latins', -600, { ourPower: 400 }).reasons.find(r => r.key === 'power')!.value).toBe(10)
    const after = dipAction(s, 'latins', 'embassy', dctx()).slice
    expect(esteemOf(after, 'latins', -600, world).reasons.find(r => r.key === 'embassy')!.value).toBe(3)
    expect(esteemOf(after, 'latins', -590, world).reasons.find(r => r.key === 'embassy')).toBeUndefined()
    expect(stageOf(-70)).toBe('hostile'); expect(stageOf(0)).toBe('neutral'); expect(stageOf(70)).toBe('allied')
  })

  it('la embajada cuesta denarios, mejora la estima y se limita a una al año', () => {
    const s = startDiplomacy(0)
    expect(Object.keys(s.relations).sort()).toEqual(['etruscans', 'latins', 'sabines'])
    const a = dipAction(s, 'etruscans', 'embassy', dctx())
    expect(a).toEqual(dipAction(s, 'etruscans', 'embassy', dctx()))
    expect(a.cost).toEqual({ coins: 40 })
    expect(esteemOf(a.slice, 'etruscans', -600, world).total).toBeGreaterThan(esteemOf(s, 'etruscans', -600, world).total)
    expect(dipAction(a.slice, 'etruscans', 'embassy', dctx()).ok).toBe(false)
    expect(dipAction(a.slice, 'etruscans', 'embassy', dctx({ year: -599 })).ok).toBe(true)
    expect(dipAction(s, 'etruscans', 'embassy', dctx({ coins: 5 })).message).toContain('40')
  })

  it('la alianza exige estima 40, dura 20 años y se acepta según la tirada', () => {
    let s = startDiplomacy(0)
    expect(blocked(s, 'latins', 'alliance', dctx())).not.toBe('')
    s = withRel(s, 'latins', { events: [{ kind: 'helped', year: -600 }, { kind: 'helped', year: -600 }, { kind: 'signed', year: -600 }] })
    expect(blocked(s, 'latins', 'alliance', dctx())).toBe('')
    const p = chanceFor(s, 'latins', 'alliance', world, 'none', -600)
    const yes = dipAction(s, 'latins', 'alliance', dctx({ roll: constant(p - 0.01) }))
    const no = dipAction(s, 'latins', 'alliance', dctx({ roll: constant(Math.min(0.999, p + 0.01)) }))
    expect(yes.accepted).toBe(true)
    expect(yes.slice.relations.latins!.treaties.map(t => t.kind)).toEqual(['alliance'])
    expect(yes.slice.relations.latins!.treaties[0].until).toBe(-580)
    expect(yes.cost).toEqual({ coins: 100 })
    expect(no.accepted).toBe(false)
    expect(no.cost).toBeUndefined()
    expect(diplomacyMods(yes.slice).diplomacy).toBeGreaterThan(0)
    expect(supportBonus(yes.slice)).toBeGreaterThan(0)
  })

  it('el pacto de no agresión pide estima 0; los comerciantes dan comercio con la alianza', () => {
    let s = startDiplomacy(0)
    expect(blocked(withRel(s, 'sabines', { events: [{ kind: 'attack', year: -600 }, { kind: 'broke', year: -600 }] }), 'sabines', 'nap', dctx())).not.toBe('')
    const n = dipAction(s, 'latins', 'nap', dctx({ roll: constant(0) }))
    expect(n.slice.relations.latins!.treaties[0]).toMatchObject({ kind: 'nap', until: -590 })
    s = addTreatyFor(s, 'etruscans', 'alliance')
    expect(diplomacyMods(s).tradeIncome).toBeGreaterThan(0)
    expect(diplomacyMods(addTreatyFor(startDiplomacy(0), 'latins', 'alliance')).tradeIncome).toBeUndefined()
  })

  it('guerra y paz con condiciones, con tributo', () => {
    let s = startDiplomacy(1)
    s = dipAction(s, 'samnites', 'declareWar', dctx({ era: 1 })).slice
    expect(s.relations.samnites!.war).toBe(true)
    expect(blocked(s, 'samnites', 'embassy', dctx({ era: 1 }))).not.toBe('')
    const peace = dipAction(s, 'samnites', 'peace', dctx({ era: 1, roll: constant(0) }), 'theyTribute')
    expect(peace.accepted).toBe(true)
    expect(peace.slice.relations.samnites!.war).toBe(false)
    expect(peace.slice.relations.samnites!.treaties.map(t => t.kind).sort()).toEqual(['peace', 'tributeIn'])
    expect(tributeBalance(peace.slice)).toBeGreaterThan(0)
    expect(validateDiplomacy(peace.slice)).toEqual([])
    const hostages = dipAction(s, 'samnites', 'peace', dctx({ era: 1, roll: constant(0) }), 'hostages')
    expect(hostages.cost).toEqual({ coins: 30 })
    expect(hostages.slice.relations.samnites!.treaties[0].hostages).toBe(true)
  })

  it('Fides: romper un pacto cuesta 15 (25 si llevaba menos de 10 años) y más con pueblos leales', () => {
    const s0 = startDiplomacy(0)
    const old = addTreatyFor(s0, 'etruscans', 'nap', -700)
    const brk = breakTreaty(old, 'etruscans', 'nap', { year: -600, world })
    expect(brk.slice.fides).toBe(60 - 15)
    expect(brk.slice.relations.etruscans!.treaties).toEqual([])
    expect(brk.slice.relations.etruscans!.events.map(e => e.kind)).toContain('broke')
    const young = addTreatyFor(s0, 'etruscans', 'nap', -603)
    expect(breakTreaty(young, 'etruscans', 'nap', { year: -600, world }).slice.fides).toBe(60 - 25)
    const loyal = addTreatyFor(s0, 'latins', 'nap', -700) // lealtad 4: ×1,5
    expect(breakTreaty(loyal, 'latins', 'nap', { year: -600, world }).slice.fides).toBe(60 - 23)
    // atacar a un pueblo con pacto también rompe y cuesta Fides
    expect(dipAction(old, 'etruscans', 'declareWar', dctx()).slice.fides).toBeLessThan(60)
    expect(dipAction(s0, 'sabines', 'declareWar', dctx()).slice.fides).toBe(60)
  })

  it('Fides: sube cumpliendo pactos, se recupera sin ellos y ayudar a un aliado suma', () => {
    const none = run(startDiplomacy(0), -600, -599, constant(0.99))
    expect(none.slice.fides).toBe(62)
    const pact = run(addTreatyFor(startDiplomacy(0), 'latins', 'alliance', -600, 40), -600, -599, constant(0.99))
    expect(pact.slice.fides).toBe(64)
    const s = { ...startDiplomacy(0), requests: [{ id: 5, from: 'latins' as const, year: -600, deadline: -597 }] }
    const helped = answerRequest(s, 5, true, { year: -600, era: 0, roll: constant(0.5), coins: 500 })
    expect(helped.slice.fides).toBe(65)
    expect(helped.cost!.coins).toBeGreaterThan(0)
    const ignored = answerRequest(addTreatyFor(s, 'latins', 'alliance'), 5, false, { year: -600, era: 0, roll: constant(0.9) })
    expect(ignored.slice.fides).toBe(50)
  })

  it('traición: la probabilidad crece con la deslealtad y la debilidad, y es 0 con Roma fuerte', () => {
    const strong: World = { ourPower: 500 }, weak: World = { ourPower: 10 }
    const mk = (f: FactionId) => addTreatyFor(startDiplomacy(0), f, 'nap', -600, 40)
    expect(betrayChance(mk('etruscans'), 'etruscans', -595, strong)).toBe(0)
    const l3 = betrayChance(mk('etruscans'), 'etruscans', -595, weak)
    expect(l3).toBeCloseTo(0.015 * 2)
    expect(betrayChance(mk('latins'), 'latins', -595, weak)).toBeLessThan(l3) // lealtad 4
    const traitor = addTreatyFor(startDiplomacy(1), 'volsci', 'nap', -600, 40) // lealtad 2
    expect(betrayChance(traitor, 'volsci', -595, weak)).toBeGreaterThan(l3)
    expect(betrayChance({ ...mk('etruscans'), fides: 10 }, 'etruscans', -595, weak)).toBeCloseTo(0.04 * 2 * 1.5) // lealtad 2 por Fides baja
    expect(betrayChance(addTreatyFor(mk('etruscans'), 'etruscans', 'marriage', -596), 'etruscans', -595, weak)).toBe(0)
    const hostages = withRel(mk('etruscans'), 'etruscans', { treaties: [{ kind: 'peace', since: -600, until: -590, hostages: true }] })
    expect(betrayChance(hostages, 'etruscans', -595, weak)).toBe(0)
  })

  it('traición: primero un aviso («Rumores…») y un año después la guerra; una embajada la evita', () => {
    const weak: World = { ourPower: 10 }
    const s = addTreatyFor(startDiplomacy(0), 'etruscans', 'nap', -600, 40)
    const y1 = resolveDiplomacyYear({ ...ctxAt(-595, 0), era: 0, roll: constant(0) }, s, weak)
    expect(y1.chronicle.some(c => c.text.startsWith('Rumores'))).toBe(true)
    expect(y1.slice.warnings.etruscans).toBe(-595)
    expect(y1.slice.relations.etruscans!.war).toBe(false)
    const y2 = resolveDiplomacyYear({ ...ctxAt(-594, 0), era: 0, roll: constant(0) }, y1.slice, weak)
    expect(y2.slice.relations.etruscans!.war).toBe(true)
    expect(y2.slice.relations.etruscans!.treaties).toEqual([])
    expect(y2.signals).toContain('hostileArmy')
    expect(y2.chronicle[0].text).toContain('traiciona')
    // una embajada tras el aviso retira el aviso y reduce el riesgo a la mitad
    const calm = dipAction(y1.slice, 'etruscans', 'embassy', dctx({ year: -595, world: weak })).slice
    expect(calm.warnings.etruscans).toBeUndefined()
    expect(betrayChance(calm, 'etruscans', -595, weak)).toBeCloseTo(betrayChance(y1.slice, 'etruscans', -595, weak) / 2)
    const y2b = resolveDiplomacyYear({ ...ctxAt(-594, 0.99), era: 0, roll: constant(0.99) }, calm, weak)
    expect(y2b.slice.relations.etruscans!.war).toBe(false)
  })

  it('guerra por temperamento: los feroces declaran más que los pacíficos', () => {
    const hostile = (f: FactionId, era: Era) => withRel(startDiplomacy(era), f, { attitude: -90, events: [{ kind: 'attack', year: -300 }, { kind: 'broke', year: -300 }, { kind: 'attack', year: -300 }] })
    const w: World = { ourPower: 100 }
    const t5 = run(hostile('samnites', 1), -299, -299, constant(0.05), w, 1) // temperamento 5: 10 %
    expect(t5.slice.relations.samnites!.war).toBe(true)
    const t2 = run(hostile('etruscans', 1), -299, -299, constant(0.05), w, 1) // temperamento 2: 1 %
    expect(t2.slice.relations.etruscans!.war).toBe(false)
    const t5weak = run(startDiplomacy(1), -299, -299, constant(0.15), { ourPower: 20 }, 1) // débil ×2 = 20 %
    expect(t5weak.slice.relations.samnites!.war).toBe(true)
  })

  it('el año diplomático cobra tributos, caduca tratados, avisa de la caducidad y la IA exige tributo (señal choice)', () => {
    let s = startDiplomacy(1)
    const peace = dipAction(dipAction(s, 'samnites', 'declareWar', dctx({ era: 1 })).slice, 'samnites', 'peace', dctx({ era: 1, year: -400, roll: constant(0) }), 'theyTribute')
    const out = resolveDiplomacyYear(ctxAt(-399, 0.99), peace.slice, { ourPower: 100 })
    expect(out.stock?.coins).toBe(tributeBalance(peace.slice))
    const warn = resolveDiplomacyYear(ctxAt(-391, 0.99), out.slice, { ourPower: 100 })
    expect(warn.chronicle.some(c => c.text.includes('caduca en 1 año'))).toBe(true)
    const expired = resolveDiplomacyYear(ctxAt(-390, 0.99), warn.slice, { ourPower: 100 })
    expect(expired.slice.relations.samnites!.treaties.some(t => t.kind === 'peace')).toBe(false)
    s = startDiplomacy(1)
    const e2 = withRel(startDiplomacy(2), 'seleucids', { events: [{ kind: 'demanded', year: -300 }] })
    const demanded = resolveDiplomacyYear({ ...ctxAt(-300, 0.05), era: 2, roll: constant(0.05) }, e2, { ourPower: 20 })
    expect(demanded.slice.demands.some(d => d.from === 'seleucids')).toBe(true)
    expect(demanded.signals).toContain('choice')
    const id = demanded.slice.demands.find(d => d.from === 'seleucids')!.id
    const paid = answerDemand(demanded.slice, id, true, ctxAt(-300))
    expect(paid.slice.demands.some(d => d.id === id)).toBe(false)
    expect(paid.slice.fides).toBeGreaterThan(demanded.slice.fides)
    expect(tributeBalance(paid.slice)).toBeLessThan(0)
    expect(answerDemand(demanded.slice, id, false, ctxAt(-300, 0.99)).accepted).toBe(false)
  })

  it('cliente: exige fuerza 1,5×, paga tributo y la lealtad se mueve; <25 es revuelta', () => {
    const s = startDiplomacy(1)
    expect(blocked(s, 'etruscans', 'client', dctx({ era: 1 }))).not.toBe('')
    const strong: World = { ourPower: 500 }
    const c = dipAction(s, 'volsci', 'client', dctx({ era: 1, world: strong, roll: constant(0) }))
    expect(c.accepted).toBe(true)
    const t = c.slice.relations.volsci!.treaties.find(x => x.kind === 'client')!
    expect(t.loyalty).toBe(60)
    expect(tributeBalance(c.slice)).toBeGreaterThan(0)
    expect(clientTroops(c.slice)).toBe(400)
    const up = run(c.slice, -500, -497, constant(0.99), strong, 1)
    expect(up.slice.relations.volsci!.treaties.find(x => x.kind === 'client')!.loyalty).toBeGreaterThan(60)
    const down = run(c.slice, -500, -478, constant(0.99), { ourPower: 5 }, 1)
    expect(down.slice.relations.volsci!.war).toBe(true)
    expect(down.lines.some(l => l.includes('se rebela'))).toBe(true)
    const ripe = withRel(c.slice, 'volsci', { treaties: [{ ...t, loyalty: 95 }] })
    expect(blocked(ripe, 'volsci', 'annex', dctx())).toBe('')
    expect(dipAction(ripe, 'volsci', 'annex', dctx()).annexed).toBe('volsci')
  })

  it('matrimonio: época 4, estima 30; da inmunidad contra la traición 15 años', () => {
    expect(blocked(startDiplomacy(3), 'parthia', 'marriage', dctx({ era: 3 }))).not.toBe('')
    expect(blocked(startDiplomacy(4), 'parthia', 'marriage', dctx({ era: 4 }))).toContain('estima')
  })

  it('los piratas solo aceptan paz o rescate', () => {
    const s = startDiplomacy(3)
    for (const a of ['nap', 'alliance', 'client', 'marriage'] as const) expect(blocked(s, 'pirates', a, dctx({ era: 3, world: { ourPower: 1000 } }))).not.toBe('')
    expect(blocked(s, 'pirates', 'payTribute', dctx({ era: 3 }))).toBe('')
  })

  it('el carácter vivo cambia ±1 con batallas y cabecillas, sin pasar de ±1 de la base', () => {
    let s = startDiplomacy(1)
    s = registerBattle(s, 'samnites', 'defend', true, -300) // gana Roma: menos temperamento
    expect(traitsOf(s, 'samnites').temper).toBe(4)
    s = registerBattle(s, 'samnites', 'defend', true, -299)
    expect(traitsOf(s, 'samnites').temper).toBe(4) // tope ±1
    s = registerBattle(s, 'volsci', 'defend', false, -300)
    expect(traitsOf(s, 'volsci').temper).toBe(5)
    expect(s.notes.length).toBe(2)
    const out = resolveDiplomacyYear(ctxAt(-298, 0.99), s, world)
    expect(out.chronicle.some(c => c.text.includes('escarmentado'))).toBe(true)
    expect(out.slice.notes).toEqual([])
    // Fides baja: un punto menos de lealtad hacia ti
    expect(traitsOf({ ...s, fides: 10 }, 'volsci').loyalty).toBe(1)
    // un ataque romano en el mapa rompe pactos
    const pact = addTreatyFor(startDiplomacy(0), 'latins', 'nap', -700)
    const hit = registerBattle(pact, 'latins', 'attack', true, -600)
    expect(hit.relations.latins!.war).toBe(true)
    expect(hit.fides).toBeLessThan(60)
  })

  it('hay un máximo de 6 noticias de diplomacia al año; el resto se agrupa', () => {
    const many = { ...startDiplomacy(0), notes: Array.from({ length: 9 }, (_, i) => ({ text: `n${i}`, tone: 'bad' as const })) }
    const out = resolveDiplomacyYear(ctxAt(-600, 0.99), many, world)
    expect(out.chronicle.length).toBe(7)
    expect(out.chronicle.at(-1)!.text).toContain('+3')
  })

  it('un guardado antiguo (tratados y campos de antes) se lee con valores por defecto', () => {
    const old = {
      relations: {
        latins: { attitude: 30, war: false, lastEmbassy: -700, treaties: [{ kind: 'allianceMilitary', since: -710, until: -690 }, { kind: 'allianceCommercial', since: -710 }, { kind: 'hostages', since: -710 }] },
        etruscans: { attitude: -5, war: false, lastEmbassy: null, treaties: [{ kind: 'foederati', since: -700, amount: 400 }] },
      },
      demands: [], nextDemand: 4,
    } as unknown as DiplomacyState
    expect(validateDiplomacy(old)).toEqual([])
    const n = normalizeDiplomacy(old)
    expect(n.fides).toBe(60)
    expect(n.traits).toEqual({}); expect(n.warnings).toEqual({}); expect(n.requests).toEqual([])
    expect(n.relations.latins!.events).toEqual([])
    expect(n.relations.latins!.treaties.map(t => t.kind).sort()).toEqual(['alliance', 'peace'])
    expect(n.relations.latins!.treaties.find(t => t.kind === 'peace')!.hostages).toBe(true)
    expect(n.relations.etruscans!.treaties[0]).toMatchObject({ kind: 'client', loyalty: 60 })
    expect(validateDiplomacy(n)).toEqual([])
    expect(normalizeDiplomacy(n)).toEqual(n)
    expect(normalizeDiplomacy(undefined).fides).toBe(60)
    // y la IA anual funciona con él
    expect(() => resolveDiplomacyYear(ctxAt(-600, 0.99), ensureActors(old, 0), world)).not.toThrow()
  })

  it('valida estados rotos', () => {
    const s = startDiplomacy(2)
    const bad = { ...s, fides: 400, relations: { ...s.relations, carthage: { attitude: 400, war: true, lastEmbassy: 0, events: [], treaties: [{ kind: 'peace' as const, since: 5 }, { kind: 'peace' as const, since: 5 }] } } }
    expect(validateDiplomacy(bad).length).toBeGreaterThanOrEqual(4)
    expect(validateDiplomacy({ ...s, traits: { gauls: { loyalty: 9, temper: 1 } } as never }).length).toBe(1)
    expect(validateDiplomacy(s)).toEqual([])
  })
})

describe('diplomacia: bloques, ofertas de paz e impagos', () => {
  const E5 = 5 as Era
  const Y = 270
  const w: World = { ourPower: 1000, power: {} }
  const noMoney = (roll: () => number, year = Y, coins = 0): YearContext =>
    ({ ...ctxAt(year, 0.5), era: eraOf(year) as Era, year, roll, state: { ...base, stock: { ...base.stock, coins } } })
  const withRel = (s: DiplomacyState, f: FactionId, patch: Partial<DiplomacyState['relations'][FactionId] & object>): DiplomacyState =>
    ({ ...s, relations: { ...s.relations, [f]: { ...s.relations[f]!, ...patch } } })
  const ally = (s: DiplomacyState, a: FactionId, b: FactionId, since = 250): DiplomacyState => ({ ...s, ties: { ...s.ties, [pairKey(a, b)]: { kind: 'ally', since } } })
  const enemy = (s: DiplomacyState, a: FactionId, b: FactionId, since = 260): DiplomacyState => ({ ...s, ties: { ...s.ties, [pairKey(a, b)]: { kind: 'enemy', since } } })

  it('bloques: un bloque nuevo al año como mucho, con noticia, y con tope de miembros y de bloques', () => {
    const out = resolveDiplomacyYear(noMoney(constant(0)), startDiplomacy(E5), w)
    const ties = Object.values(out.slice.ties)
    expect(ties.filter(t => t.kind === 'ally').length).toBe(1)
    expect(out.chronicle.some(c => c.text.startsWith('Nuevo bloque'))).toBe(true)
    // muchos años con tirada sembrada: nunca más de 3 miembros ni de 3 bloques, y es determinista
    const play = () => {
      const rng = seededRoll(7)
      let slice = startDiplomacy(E5)
      for (let y = 240; y < 280; y++) {
        slice = resolveDiplomacyYear(noMoney(rng.roll, y), slice, w).slice
        const blocs = blocsOf(slice)
        expect(blocs.length).toBeLessThanOrEqual(dipRules.blocs.maxBlocs)
        for (const b of blocs) expect(b.members.length).toBeLessThanOrEqual(dipRules.blocs.maxMembers)
      }
      return slice
    }
    expect(play()).toEqual(play())
  })

  it('bloques: una alianza entre pueblos se rompe con noticia y un bloque se lee como grupo con cabeza', () => {
    const s = ally(startDiplomacy(E5), 'goths', 'alamanni')
    expect(blocsOf(s).map(b => [...b.members].sort())).toEqual([['alamanni', 'goths']])
    expect(blocsOf(s)[0].head).toBeDefined()
    expect(kinOf(s, 'goths').allies).toEqual(['alamanni'])
    const out = resolveDiplomacyYear(noMoney(constant(0)), s, w)
        expect(tieOf(out.slice, 'goths', 'alamanni')).toBeUndefined()
    expect(out.chronicle.some(c => c.text.startsWith('Se rompe el bloque'))).toBe(true)
    const kept = resolveDiplomacyYear(noMoney(constant(0.99)), s, w)
    expect(tieOf(kept.slice, 'goths', 'alamanni')).toBeDefined()
  })

  it('enemigo común: +10 de estima si el pueblo es enemigo de alguien con quien Roma está en guerra', () => {
    let s = startDiplomacy(E5)
    const before = esteemOf(s, 'goths', Y, w).total
    s = enemy(s, 'goths', 'huns')
    expect(esteemOf(s, 'goths', Y, w).total).toBe(before) // Roma no está en guerra con los hunos
    s = withRel(s, 'huns', { war: true })
    const e = esteemOf(s, 'goths', Y, w)
    expect(e.total).toBe(before + 10)
    expect(e.reasons.find(r => r.key === 'commonEnemy')!.value).toBe(10)
  })

  it('un aliado en guerra con Roma arrastra a los pueblos sin pacto con ella; los que tienen pacto, no', () => {
    let s = withRel(ally(ally(startDiplomacy(E5), 'goths', 'alamanni'), 'goths', 'sassanids'), 'goths', { war: true })
    const out = resolveDiplomacyYear(noMoney(constant(0.2)), s, w)
    expect(out.slice.relations.alamanni!.war).toBe(true)
    expect(out.slice.relations.sassanids!.war).toBe(true)
    expect(out.chronicle.some(c => c.text.includes('se une a la guerra de'))).toBe(true)
    expect(out.signals).toContain('hostileArmy')
    s = addTreatyFor(s, 'sassanids', 'nap', 265, 10)
    const bound = resolveDiplomacyYear(noMoney(constant(0.2)), s, w)
    expect(bound.slice.relations.sassanids!.war).toBe(false)
    expect(bound.slice.relations.alamanni!.war).toBe(true)
    expect(resolveDiplomacyYear(noMoney(constant(0.99)), s, w).slice.relations.alamanni!.war).toBe(false)
  })

  it('ofertas de paz: tras victorias romanas el pueblo pide la paz (decisión pendiente) y se acepta con su tributo', () => {
    let s = withRel(startDiplomacy(E5), 'alamanni', { war: true })
    s = registerBattle(registerBattle(s, 'alamanni', 'defend', true, 268), 'alamanni', 'defend', true, 269)
    const out = resolveDiplomacyYear(noMoney(constant(0.01)), s, { ourPower: 2000, power: { alamanni: 700 } })
    const offer = out.slice.offers.find(o => o.from === 'alamanni')!
    expect(offer).toBeDefined()
    expect(offer.hostages).toBe(true)
    expect(offer.tribute).toBeGreaterThan(0) // el poder se ha hundido (≥1,6×)
    expect(out.signals).toContain('choice')
    expect(out.chronicle[0].text).toMatch(/pid(e|en) la paz/)
    // no se repite mientras corre la espera
    expect(resolveDiplomacyYear(noMoney(constant(0.01), Y + 1), out.slice, { ourPower: 2000, power: { alamanni: 700 } }).slice.offers.length).toBe(1)
    const yes = answerOffer(out.slice, offer.id, true, { year: Y, era: E5 })
    const r = yes.slice.relations.alamanni!
    expect(r.war).toBe(false)
    expect(r.treaties.find(t => t.kind === 'peace')!.hostages).toBe(true)
    expect(r.treaties.find(t => t.kind === 'tributeIn')!.amount).toBe(offer.tribute)
    expect(yes.slice.offers).toEqual([])
    expect(validateDiplomacy(yes.slice)).toEqual([])
    const no = answerOffer(out.slice, offer.id, false, { year: Y, era: E5 })
    expect(no.slice.relations.alamanni!.war).toBe(true)
    expect(no.slice.offers).toEqual([])
    expect(answerOffer(no.slice, offer.id, true, { year: Y, era: E5 }).ok).toBe(false)
  })

  it('ofertas de paz: sin victorias ni hundimiento no hay oferta; un pacífico con una victoria pide paz simple; una derrota borra las victorias', () => {
    const war = withRel(startDiplomacy(E5), 'alamanni', { war: true })
    const even: World = { ourPower: 700, power: { alamanni: 700, gallicEmpire: 700 } }
    expect(resolveDiplomacyYear(noMoney(constant(0.01)), war, even).slice.offers).toEqual([])
    const peaceful = withRel(startDiplomacy(E5), 'gallicEmpire', { war: true }) // temperamento 2
    const one = registerBattle(peaceful, 'gallicEmpire', 'defend', true, 269)
    const o = resolveDiplomacyYear(noMoney(constant(0.01)), one, even).slice.offers[0]
    expect(o).toMatchObject({ from: 'gallicEmpire', tribute: 0, hostages: false })
    const lost = registerBattle(one, 'gallicEmpire', 'defend', false, 269)
    expect(lost.wins.gallicEmpire).toEqual([])
    expect(resolveDiplomacyYear(noMoney(constant(0.01)), lost, even).slice.offers).toEqual([])
    // con una tirada alta no ofrece
    expect(resolveDiplomacyYear(noMoney(constant(0.99)), one, even).slice.offers).toEqual([])
    // la oferta caduca sin respuesta
    const exp = resolveDiplomacyYear(noMoney(constant(0.99), Y + dipRules.offer.years), { ...one, offers: [{ id: 1, from: 'gallicEmpire', year: Y, deadline: Y + dipRules.offer.years, tribute: 0, hostages: false }] }, even)
    expect(exp.slice.offers).toEqual([])
    expect(exp.chronicle.some(c => c.text.includes('caduca sin respuesta'))).toBe(true)
  })

  it('tributo que Roma no puede pagar: Fides −8 y, a la segunda vez, guerra', () => {
    let s = addTreatyFor(startDiplomacy(E5), 'goths', 'tributeOut', 265, 10)
    s = { ...s, relations: { ...s.relations, goths: { ...s.relations.goths!, treaties: [{ kind: 'tributeOut', since: 265, until: 275, amount: 100 }] } } }
    const f0 = s.fides
    const y1 = resolveDiplomacyYear(noMoney(constant(0.99), Y, 50), s, w)
    expect(y1.slice.fides).toBe(f0 - 8 + dipRules.fides.recoverPerYear + 0)
    expect(y1.stock?.coins ?? 0).toBe(0) // no se cobra nada
    expect(y1.slice.missed.goths).toBe(1)
    expect(y1.chronicle[0].text).toContain('No puedes pagar el tributo')
    expect(y1.slice.relations.goths!.war).toBe(false)
    const y2 = resolveDiplomacyYear(noMoney(constant(0.99), Y + 1, 50), y1.slice, w)
    expect(y2.slice.relations.goths!.war).toBe(true)
    expect(y2.slice.relations.goths!.treaties.some(t => t.kind === 'tributeOut')).toBe(false)
    expect(y2.signals).toContain('hostileArmy')
    // con denarios suficientes paga y se borra el contador
    const ok = resolveDiplomacyYear(noMoney(constant(0.99), Y + 1, 500), y1.slice, w)
    expect(ok.stock?.coins).toBe(-100)
    expect(ok.slice.missed.goths).toBeUndefined()
    expect(ok.slice.relations.goths!.war).toBe(false)
  })

  it('tributo que la IA no paga: Roma decide entre reclamar, guerra o perdonar', () => {
    const base0 = withRel(startDiplomacy(E5), 'goths', { treaties: [{ kind: 'tributeIn', since: 265, until: 275, amount: 80 }] })
    const out = resolveDiplomacyYear(noMoney(constant(0.001)), base0, w)
    expect(out.slice.arrears).toHaveLength(1)
    expect(out.stock?.coins ?? 0).toBe(0) // este año no paga
    expect(out.signals).toContain('choice')
    expect(out.chronicle.some(c => /no pag(a|an) su tributo/.test(c.text))).toBe(true)
    const id = out.slice.arrears[0].id
    // sin impago con tirada alta: cobra
    expect(resolveDiplomacyYear(noMoney(constant(0.99)), base0, w).stock?.coins).toBe(80)
    // no se duplica mientras Roma decide
    expect(resolveDiplomacyYear(noMoney(constant(0.001), Y + 1), out.slice, w).slice.arrears).toHaveLength(1)
    const demand = answerArrear(out.slice, id, 'demand', { year: Y, era: E5, roll: constant(0.01), world: w })
    expect(demand.gain?.coins).toBe(80)
    expect(demand.slice.arrears).toEqual([])
    const refused = answerArrear(out.slice, id, 'demand', { year: Y, era: E5, roll: constant(0.99), world: w })
    expect(refused.accepted).toBe(false)
    expect(refused.slice.relations.goths!.treaties.some(t => t.kind === 'tributeIn')).toBe(false)
    const war = answerArrear(out.slice, id, 'war', { year: Y, era: E5, roll: constant(0.5) })
    expect(war.slice.relations.goths!.war).toBe(true)
    expect(war.slice.fides).toBe(out.slice.fides) // el pueblo faltó: sin coste de Fides
    const forgive = answerArrear(out.slice, id, 'forgive', { year: Y, era: E5, roll: constant(0.5) })
    expect(forgive.slice.relations.goths!.treaties.some(t => t.kind === 'tributeIn')).toBe(true)
    expect(esteemOf(forgive.slice, 'goths', Y, w).total).toBeGreaterThan(esteemOf(out.slice, 'goths', Y, w).total)
    expect(validateDiplomacy(forgive.slice)).toEqual([])
    // sin respuesta caduca
    const lapsed = resolveDiplomacyYear(noMoney(constant(0.99), Y + dipRules.arrears.years), out.slice, w)
    expect(lapsed.slice.arrears).toEqual([])
  })

  it('orden de las noticias (§7): peligro, aviso, decisión, éxito, mundo, información; y llega a las novedades', () => {
    const s = {
      ...withRel(ally(startDiplomacy(E5), 'goths', 'alamanni'), 'goths', { treaties: [{ kind: 'peace' as const, since: 260, until: Y + 1 }] }),
      notes: [{ text: 'éxito', tone: 'good' as const }, { text: 'peligro', tone: 'bad' as const }],
    }
    const out = resolveDiplomacyYear(noMoney(constant(0.99)), s, w)
    const ranks = out.chronicle.map(c => (c as { rank?: number }).rank!)
    expect(ranks).toEqual([...ranks].sort((a, b) => a - b))
    expect(out.chronicle[0].text).toBe('peligro')
    expect(out.chronicle.at(-1)!.text).toContain('caduca en 1 año')
    const items = out.chronicle.map(c => chronicleNews('diplomacy', c))
    expect(items.map(i => i.rank)).toEqual(ranks)
    expect(normalizeNews(items)[0].rank).toBe(0)
    // mezcla con otras noticias: un peligro diplomático va junto al enemigo y la decisión antes que la obra
    const mixed = sortNews([
      { kind: 'construction', icon: 'build', tone: 'good', title: 'obra' },
      { kind: 'diplomacy', icon: 'diplomacy', tone: 'neutral', title: 'info', rank: 5 },
      { kind: 'diplomacy', icon: 'diplomacy', tone: 'neutral', title: 'decisión', rank: 2 },
      { kind: 'diplomacy', icon: 'diplomacy', tone: 'bad', title: 'peligro', rank: 0 },
      { kind: 'hunger', icon: 'wheat', tone: 'bad', title: 'hambre' },
      { kind: 'diplomacy', icon: 'diplomacy', tone: 'good', title: 'éxito', rank: 3 },
    ]).map(n => n.title)
    expect(mixed).toEqual(['peligro', 'decisión', 'hambre', 'éxito', 'obra', 'info'])
    expect(newsRank({ kind: 'diplomacy', icon: 'diplomacy', tone: 'neutral', title: 'x' })).toBe(2) // sin rango: como antes
  })

  it('un guardado antiguo no trae bloques, ofertas ni impagos y se lee con valores por defecto', () => {
    const n = normalizeDiplomacy({ relations: {}, demands: [], nextDemand: 1 } as unknown as DiplomacyState)
    expect(n.ties).toEqual({}); expect(n.offers).toEqual([]); expect(n.arrears).toEqual([]); expect(n.wins).toEqual({}); expect(n.missed).toEqual({}); expect(n.offered).toEqual({})
    expect(validateDiplomacy(n)).toEqual([])
    expect(normalizeDiplomacy(n)).toEqual(n)
    const bad = { ...startDiplomacy(E5), ties: { 'goths|goths': { kind: 'ally' as const, since: 1 } }, offers: [{ id: 1, from: 'carthage' as FactionId, year: 1, deadline: 2, tribute: 0, hostages: false }] }
    expect(validateDiplomacy(bad).length).toBe(2)
  })
})
