import { describe, expect, it } from 'vitest'
import { heroById, heroDefs, heroRules, rulerTitles, shiftYear, succession, talents } from '../data/heroes'
import { laws } from '../data/laws'
import { eraFactions, missions, rivals } from '../data/politics'
import { startGame } from './city'
import type { Era, YearContext } from './contracts'
import { acceptChance, answerDemand, blocked, chanceFor, dipAction, diplomacyMods, resolveDiplomacyYear, startDiplomacy, tributeBalance, validateDiplomacy, type DipCtx, type World } from './diplomacy'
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
    expect(r.slice.dead).toEqual([{ id: 'cesar', year: -49, cause: 'battle' }])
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

  it('la probabilidad de aceptación es determinista y depende de actitud y fuerza', () => {
    expect(acceptChance('allyMilitary', 50, 1, 'defensive')).toBe(acceptChance('allyMilitary', 50, 1, 'defensive'))
    expect(acceptChance('allyMilitary', 80, 1, 'defensive')).toBeGreaterThan(acceptChance('allyMilitary', 30, 1, 'defensive'))
    expect(acceptChance('peace', 0, 2, 'aggressive')).toBeGreaterThan(acceptChance('peace', 0, 0.5, 'aggressive'))
    expect(acceptChance('peace', 0, 1, 'aggressive', 'theyTribute')).toBeLessThan(acceptChance('peace', 0, 1, 'aggressive', 'weTribute'))
    expect(acceptChance('embassy', -90, 0.5, 'aggressive')).toBe(1)
  })

  it('la embajada cuesta denarios y mejora la actitud; el resultado depende solo de la tirada', () => {
    const s = startDiplomacy(0)
    expect(Object.keys(s.relations).sort()).toEqual(['etruscans', 'latins', 'sabines'])
    const a = dipAction(s, 'etruscans', 'embassy', dctx())
    const b = dipAction(s, 'etruscans', 'embassy', dctx())
    expect(a).toEqual(b)
    expect(a.cost).toEqual({ coins: 40 })
    expect(a.slice.relations.etruscans!.attitude).toBeGreaterThan(s.relations.etruscans!.attitude)
    expect(dipAction(a.slice, 'etruscans', 'embassy', dctx({ year: -599 })).ok).toBe(false)
    expect(dipAction(s, 'etruscans', 'embassy', dctx({ coins: 5 })).message).toContain('40')
  })

  it('la alianza exige actitud y se acepta o rechaza según la tirada', () => {
    let s = startDiplomacy(0)
    expect(blocked(s, 'latins', 'allyMilitary', dctx())).not.toBe('')
    s = { ...s, relations: { ...s.relations, latins: { ...s.relations.latins!, attitude: 60 } } }
    const p = chanceFor(s, 'latins', 'allyMilitary', world)
    const yes = dipAction(s, 'latins', 'allyMilitary', dctx({ roll: constant(p - 0.01) }))
    const no = dipAction(s, 'latins', 'allyMilitary', dctx({ roll: constant(Math.min(0.999, p + 0.01)) }))
    expect(yes.accepted).toBe(true)
    expect(yes.slice.relations.latins!.treaties.map(t => t.kind)).toEqual(['allianceMilitary'])
    expect(yes.cost).toEqual({ coins: 100 })
    expect(no.accepted).toBe(false)
    expect(no.cost).toBeUndefined()
    expect(diplomacyMods(yes.slice).diplomacy).toBeGreaterThan(0)
  })

  it('guerra y paz con condiciones, con tributo', () => {
    let s = startDiplomacy(1)
    s = dipAction(s, 'samnites', 'declareWar', dctx({ era: 1 })).slice
    expect(s.relations.samnites!.war).toBe(true)
    expect(blocked(s, 'samnites', 'embassy', dctx({ era: 1 }))).not.toBe('')
    const peace = dipAction(s, 'samnites', 'peace', dctx({ era: 1, roll: constant(0) }), 'theyTribute')
    expect(peace.accepted).toBe(true)
    expect(peace.slice.relations.samnites!.war).toBe(false)
    const kinds = peace.slice.relations.samnites!.treaties.map(t => t.kind).sort()
    expect(kinds).toEqual(['peace', 'tributeIn'])
    expect(tributeBalance(peace.slice)).toBeGreaterThan(0)
    expect(validateDiplomacy(peace.slice)).toEqual([])
  })

  it('el año diplomático cobra tributos, caduca tratados y la IA exige tributo (señal choice)', () => {
    let s = startDiplomacy(1)
    const peace = dipAction(dipAction(s, 'samnites', 'declareWar', dctx({ era: 1 })).slice, 'samnites', 'peace', dctx({ era: 1, year: -400, roll: constant(0) }), 'theyTribute')
    const out = resolveDiplomacyYear(ctxAt(-399, 0.99), peace.slice, { ourPower: 100 })
    expect(out.stock?.coins).toBe(tributeBalance(peace.slice))
    const expired = resolveDiplomacyYear(ctxAt(-390, 0.99), out.slice, { ourPower: 100 })
    expect(expired.slice.relations.samnites!.treaties.some(t => t.kind === 'peace')).toBe(false)
    expect(expired.chronicle.length).toBeGreaterThan(0)
    s = startDiplomacy(1)
    const weak = resolveDiplomacyYear(ctxAt(-300, 0), s, { ourPower: 20 })
    expect(weak.signals).toContain('choice')
    expect(weak.slice.demands.length).toBeGreaterThan(0)
    const id = weak.slice.demands[0].id
    const paid = answerDemand(weak.slice, id, true, ctxAt(-300))
    expect(paid.slice.demands.some(d => d.id === id)).toBe(false)
    expect(tributeBalance(paid.slice)).toBeLessThan(0)
    expect(answerDemand(weak.slice, id, false, ctxAt(-300, 0.99)).accepted).toBe(false)
  })

  it('el matrimonio político llega con la República tardía y los federados solo en la época 7', () => {
    const s = startDiplomacy(3)
    expect(blocked(s, 'parthia', 'marriage', dctx({ era: 2 }))).not.toBe('')
    const late = startDiplomacy(6)
    expect(blocked(late, 'goths', 'federate', dctx({ era: 6 }))).toContain('actitud')
    expect(blocked(startDiplomacy(5), 'goths', 'federate', dctx({ era: 5 }))).not.toBe('')
  })

  it('valida estados rotos', () => {
    const s = startDiplomacy(2)
    const bad = { ...s, relations: { ...s.relations, carthage: { attitude: 400, war: true, lastEmbassy: 0, treaties: [{ kind: 'peace' as const, since: 5 }, { kind: 'peace' as const, since: 5 }] } } }
    expect(validateDiplomacy(bad).length).toBeGreaterThanOrEqual(3)
    expect(validateDiplomacy(s)).toEqual([])
  })
})
