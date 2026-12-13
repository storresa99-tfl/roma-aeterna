import { describe, expect, it } from 'vitest'
import { allEvents, eventById, historicEvents, randomEvents } from '../data/events'
import { factionList, factions, isActive, likelyStance, rollStance } from '../data/factions'
import { curveAt, landLinks, ownerAt, regionList, regions, seaLinks, strengthAt } from '../data/regions'
import { eventText, wt } from '../data/text-world'
import { startGame } from './city'
import { factionIds, modKeys, regionIds, goodIds, type Era, type RegionId, type YearContext } from './contracts'
import { earlyDefeat, endState, epilogue, eraScore, rankIndex, totalScore, type EndFacts, type EraStats } from './ending'
import { affordable, chooseOption, describeEvent, initEvents, mergeEffects, resolveEventsYear, scaleEffects, type EventView } from './events'
import { applyWorldEffects, armiesAt, campaignUnit, claimRegion, distance, initWorld, resolveBattle, resolveWorldYear, route, strengthEstimate, validateWorld, visibleRegions, type WorldFacts, type WorldState } from './world'
import { eraOf, nextRandom } from './year'

const nextYear = (y: number) => (y === -1 ? 1 : y + 1)
const seeded = (seed: number) => { let s = seed; return () => { const n = nextRandom(s); s = n.seed; return n.roll } }
const state = startGame(1)
const ctx = (year: number, roll: () => number, mods = {}): YearContext => ({ state, era: eraOf(year) as Era, year, mods, roll })
const facts = (over: Partial<WorldFacts> = {}): WorldFacts => ({ armyPower: 60, attitude: {}, ...over })

describe('regiones y potencias', () => {
  it('cubren todos los ids del contrato, sin sobrar ninguno', () => {
    expect(Object.keys(regions).sort()).toEqual([...regionIds].sort())
    expect(Object.keys(factions).sort()).toEqual([...factionIds].sort())
    expect(regionList).toHaveLength(46)
  })

  it('los vecinos son simétricos, sin autoenlaces y con ids válidos', () => {
    for (const links of [landLinks, seaLinks]) for (const id of regionIds) for (const n of links[id]) {
      expect(regionIds).toContain(n)
      expect(n).not.toBe(id)
      expect(links[n]).toContain(id)
    }
    for (const id of regionIds) expect(regions[id].land.length + regions[id].sea.length).toBeGreaterThan(0)
  })

  it('el mapa por tierra y mar es conexo y las coordenadas caen en [0, 1]', () => {
    for (const id of regionIds) expect(route('roma', id, true), id).not.toBeNull()
    for (const r of regionList) for (const v of [r.x, r.y]) { expect(v).toBeGreaterThan(0); expect(v).toBeLessThan(1) }
  })

  it('los datos de cada región son coherentes', () => {
    for (const r of regionList) {
      expect(goodIds).toContain(r.good)
      expect(r.owners[0][0]).toBe(-753)
      expect(r.owners.map(o => o[0])).toEqual([...r.owners.map(o => o[0])].sort((a, b) => a - b))
      for (const [, o] of r.owners) expect(o === 'rome' || o === 'free' || o in factions).toBe(true)
      for (const k of Object.keys(r.passive)) expect(modKeys).toContain(k)
      expect(r.strength.length).toBeGreaterThan(0)
    }
    expect(ownerAt('roma', 300)).toBe('rome')
    expect(ownerAt('latium', -753)).toBe('latins')
    expect(ownerAt('latium', -300)).toBe('free')
    expect(ownerAt('syria', 271)).toBe('palmyra')
  })

  it('las curvas interpolan sin hueco en el año 0', () => {
    const line = [[-10, 0], [10, 20]] as const
    expect(curveAt(line, 1) - curveAt(line, -1)).toBeCloseTo(20 / 19)
    expect(curveAt(line, -10)).toBe(0)
    expect(curveAt(line, 99)).toBe(20)
    expect(strengthAt('latium', -753)).toBe(45)
    expect(strengthAt('latium', -100)).toBe(120)
    expect(strengthAt('veii', -450)).toBeGreaterThan(strengthAt('veii', -600))
  })

  it('las potencias tienen posturas que suman 1 y tendencias propias (§8.2)', () => {
    for (const f of factionList) {
      expect(f.stance.charge + f.stance.ambush + f.stance.phalanx).toBeCloseTo(1)
      expect(f.mix.infantry + f.mix.cavalry + f.mix.ranged).toBeCloseTo(1)
      expect(f.active[0]).toBeLessThan(f.active[1])
      expect(f.home.length).toBeGreaterThan(0)
    }
    expect(likelyStance('gauls')).toBe('charge')
    expect(likelyStance('macedon')).toBe('phalanx')
    expect(likelyStance('samnites')).toBe('ambush')
    expect(likelyStance('parthia')).toBe('ambush')
    expect(rollStance('gauls', 0)).toBe('charge')
    expect(rollStance('gauls', 0.99)).toBe('phalanx')
    expect(isActive('carthage', -200)).toBe(true)
    expect(isActive('carthage', -100)).toBe(false)
  })

  it('las regiones se desbloquean por época', () => {
    expect(visibleRegions(0)).toEqual(expect.arrayContaining(['roma', 'latium', 'sabina', 'veii', 'etruria']))
    expect(visibleRegions(0)).not.toContain('britannia')
    expect(visibleRegions(4)).toHaveLength(46)
  })
})

describe('caminos', () => {
  it('encuentra el camino más corto por tierra y solo cruza el mar si se permite', () => {
    expect(route('roma', 'roma')).toEqual([])
    expect(route('roma', 'latium')).toEqual(['latium'])
    expect(route('cisalpina', 'roma')).toEqual(['etruria', 'veii', 'roma'])
    expect(route('roma', 'sicilia')).toBeNull()
    expect(route('roma', 'sicilia', true)).toEqual(['latium', 'campania', 'sicilia'])
    expect(distance('roma', 'africa', true)).toBe(distance('africa', 'roma', true))
  })
  it('cada paso del camino es un enlace real', () => {
    const path = route('britannia', 'mesopotamia', true)!
    let at: RegionId = 'britannia'
    for (const step of path) { expect([...landLinks[at], ...seaLinks[at]]).toContain(step); at = step }
    expect(at).toBe('mesopotamia')
  })
})

describe('mundo e IA', () => {
  it('arranca en el 753 a. C. con Roma tuya y cada pueblo en su sitio, y valida', () => {
    const w = initWorld(-753)
    expect(w.regions.roma).toMatchObject({ owner: 'rome', status: 'capital' })
    expect(w.regions.etruria.owner).toBe('etruscans')
    expect(w.regions.sabina.owner).toBe('sabines')
    expect(validateWorld(w)).toEqual([])
    const late = initWorld(300)
    expect(late.regions.latium.owner).toBe('free')
    expect(late.regions.etruria.owner).toBe('free')
    expect(validateWorld(late)).toEqual([])
  })

  it('con la misma tirada fija el resultado es idéntico y los ejércitos salen, avanzan y asedian', () => {
    const hostile = facts({ attitude: { sabines: -100, etruscans: 80, latins: 80 }, garrisons: { roma: 1 } })
    const run = () => {
      let w = initWorld(-753)
      const out = []
      for (const year of [-753, -752, -751]) { const r = resolveWorldYear(ctx(year, () => 0), w, hostile); w = r.slice; out.push(r) }
      return { w, out }
    }
    const a = run()
    expect(a).toEqual(run())
    const [spawn, arrive, fall] = a.out
    expect(spawn.signals).toContain('hostileArmy')
    expect(spawn.spawned[0]).toMatchObject({ faction: 'sabines', at: 'sabina', target: 'roma' })
    expect(spawn.chronicle[0].text).toMatch(/Sabinos/)
    expect(arrive.arrived[0].at).toBe('roma')
    // Antes del 600 a. C. la primera caída de Roma es un saqueo que sobrevive (red de seguridad; ver ending.ts).
    expect(fall.lost).toEqual([])
    expect(a.w.sacked).toBe(-751)
    expect(a.w.regions.roma.owner).toBe('rome')
    expect(validateWorld(a.w)).toEqual([])
  })

  it('desiste ante una defensa desproporcionada y retira una marcha si se firma una tregua', () => {
    const world = initWorld(-753)
    const attitude = { sabines: -100, etruscans: 80, latins: 80 }
    const strong = resolveWorldYear(ctx(-753, () => 0), world, facts({ attitude, garrisons: { roma: 10000 } }))
    expect(strong.spawned).toEqual([])

    const weak = facts({ attitude, garrisons: { roma: 1 } })
    const departure = resolveWorldYear(ctx(-753, () => 0), world, weak)
    expect(departure.spawned).toHaveLength(1)
    const truce = resolveWorldYear(ctx(-752, () => 0), departure.slice, { ...weak, pacts: new Set(['sabines']) })
    expect(truce.slice.armies).toEqual([])
    expect(truce.chronicle[0].text).toContain('pacto vigente')
    expect(truce.lost).toEqual([])
  })

  it('una guarnición fuerte rechaza el asedio y los ejércitos se mueven 1–2 regiones al año', () => {
    let w = applyWorldEffects(initWorld(-390), { spawn: [{ faction: 'gauls', strength: 100, at: 'cisalpina', target: 'roma' }] }, -390)
    expect(w.armies[0].path).toEqual(['etruria', 'veii', 'roma'])
    // La fuerza de los datos se convierte en puntos de ataque (escala × crecimiento), como la de las regiones.
    expect(w.armies[0].strength).toBe(Math.round(100 * campaignUnit(-390)))
    const slow = resolveWorldYear(ctx(-390, () => 0.99), w, facts())
    expect(slow.slice.armies[0].at).toBe('etruria')
    const fast = resolveWorldYear(ctx(-390, () => 0.2), w, facts())
    expect(fast.slice.armies).toHaveLength(1)
    expect(fast.slice.armies[0].at).toBe('veii')
    w = fast.slice
    const arrived = resolveWorldYear(ctx(-389, () => 0.99), w, facts({ garrisons: { roma: 3000 } }))
    expect(arrived.arrived).toHaveLength(1)
    const repelled = resolveWorldYear(ctx(-388, () => 0.5), arrived.slice, facts({ garrisons: { roma: 3000 } }))
    expect(repelled.slice.armies.some(a => a.id === arrived.arrived[0].id)).toBe(false)
    expect(repelled.slice.regions.roma.owner).toBe('rome')
    expect(repelled.chronicle.some(line => line.tone === 'good' && line.text.includes('Roma'))).toBe(true)
  })

  it('las potencias amigas no atacan y las disueltas sueltan sus regiones', () => {
    const friendly = resolveWorldYear(ctx(-753, () => 0), initWorld(-753), facts({ attitude: { sabines: 80, latins: 80, etruscans: 80 } }))
    expect(friendly.spawned).toHaveLength(0)
    const w = initWorld(-753)
    expect(resolveWorldYear(ctx(-508, () => 0.99), w, facts()).slice.regions.latium.owner).toBe('latins')
    expect(resolveWorldYear(ctx(-337, () => 0.99), w, facts()).slice.regions.latium.owner).toBe('free')
  })

  it('avisa si tu flota molesta a una potencia marítima, y solo cada cierto tiempo', () => {
    let w = initWorld(-264)
    w.regions.sicilia.owner = 'carthage'
    const first = resolveWorldYear(ctx(-264, () => 0.99), w, facts({ fleets: ['sicilia'], armyPower: 1000 }))
    expect(first.chronicle.map(c => c.text)).toContain('Cartago ve con malos ojos tu flota en Sicilia.')
    w = first.slice
    const again = resolveWorldYear(ctx(-263, () => 0.99), w, facts({ fleets: ['sicilia'], armyPower: 1000 }))
    expect(again.chronicle.some(c => /malos ojos/.test(c.text))).toBe(false)
  })

  it('una simulación larga es determinista, siempre válida y respeta la velocidad', () => {
    const run = () => {
      let w = initWorld(-753)
      const roll = seeded(11)
      let signals = 0
      let fastest = 0
      for (let y = -753; y < -300; y = nextYear(y)) {
        const before = new Map(w.armies.map(a => [a.id, a.path.length]))
        const r = resolveWorldYear(ctx(y, roll), w, facts({ attitude: Object.fromEntries(factionIds.map(f => [f, -60])), armyPower: 80, garrisons: { roma: 200 } }))
        for (const a of r.slice.armies) if (before.has(a.id)) fastest = Math.max(fastest, before.get(a.id)! - a.path.length)
        signals += r.signals.length
        w = r.slice
        expect(validateWorld(w)).toEqual([])
      }
      return { w, signals, fastest }
    }
    const a = run()
    expect(a).toEqual(run())
    expect(a.signals).toBeGreaterThan(0)
    expect(a.fastest).toBeLessThanOrEqual(2)
  })

  it('aplica a mano conquistas, liberaciones y disoluciones, y resuelve combates', () => {
    let w = initWorld(-396)
    w = applyWorldEffects(w, { conquer: ['veii'], release: ['etruria', 'roma'], spawn: [{ faction: 'gauls', strength: 50, at: 'cisalpina' }] }, -396)
    expect(w.regions.veii).toMatchObject({ owner: 'rome', status: 'province' })
    expect(w.regions.etruria.owner).toBe('free')
    expect(w.regions.roma.owner).toBe('rome')
    expect(armiesAt(w, 'cisalpina')).toHaveLength(1)
    const id = w.armies[0].id
    expect(resolveBattle(w, id, 'won').armies).toHaveLength(0)
    expect(applyWorldEffects(w, { dismiss: ['gauls'] }, -396).armies).toHaveLength(0)
    expect(claimRegion(w, 'umbria', 'ally').regions.umbria).toMatchObject({ owner: 'rome', status: 'ally' })
    expect(validateWorld(claimRegion(w, 'umbria', 'ally'))).toEqual([])
  })

  it('valida y detecta estados rotos', () => {
    const w = initWorld(-753)
    const broken: WorldState = structuredClone(w)
    broken.regions.latium.strength = -1
    broken.armies.push({ id: 1, faction: 'gauls', strength: 10, at: 'roma', target: 'latium', path: ['britannia'], origin: 'roma', since: -753, siege: 0, event: false })
    const problems = validateWorld(broken)
    expect(problems.some(p => /fuerza inválida/.test(p))).toBe(true)
    expect(problems.some(p => /camino roto/.test(p))).toBe(true)
  })

  it('estima la fuerza con un margen y lo reduce con exploración', () => {
    const [lo, hi] = strengthEstimate(200)
    expect(lo).toBeLessThan(200)
    expect(hi).toBeGreaterThan(200)
    const [lo2, hi2] = strengthEstimate(200, 0.1)
    expect(hi2 - lo2).toBeLessThan(hi - lo)
  })
})

/** Juega un tramo de años eligiendo siempre la primera opción; devuelve el estado final y lo que ha pasado. */
function play(from: number, to: number, held: RegionId[] = ['roma'], pick: (e: EventView) => string = e => e.options[0].id) {
  let s = initEvents()
  const roll = seeded(7)
  const seen: { year: number; id: string; auto: boolean; option?: string }[] = []
  let maxPending = 0
  for (let y = from; y <= to; y = nextYear(y)) {
    const out = resolveEventsYear(ctx(y, roll), s, { held, people: 500, stock: { wheat: 999, wood: 999, stone: 999, iron: 999, coins: 999 } })
    s = out.slice
    maxPending = Math.max(maxPending, out.pending.length)
    for (const id of out.applied) seen.push({ year: y, id, auto: true })
    for (const p of out.pending) {
      const option = pick(describeEvent(p))
      s = chooseOption(s, p.id, option).slice
      seen.push({ year: p.year, id: p.id, auto: false, option })
    }
  }
  return { s, seen, maxPending }
}

describe('esdeveniments', () => {
  it('todo esdeveniment y opción tiene texto en castellano y efectos válidos', () => {
    expect(historicEvents.length).toBeGreaterThanOrEqual(40)
    expect(randomEvents.length).toBeGreaterThanOrEqual(12)
    expect(new Set(allEvents.map(e => e.id)).size).toBe(allEvents.length)
    for (const e of allEvents) {
      const c = eventText[e.id]
      expect(c, e.id).toBeDefined()
      expect(c.title.length).toBeGreaterThan(3)
      if (e.adapt) expect(c.adapt, `${e.id} adapt`).toBeDefined()
      for (const o of e.options) expect(c.options?.[o.id], `${e.id}/${o.id}`).toHaveLength(2)
      expect(e.options.length > 0 || e.auto || e.adapt, e.id).toBeTruthy()
      for (const o of [...e.options, { effects: e.auto ?? {} }, { effects: e.adapt?.auto ?? {} }]) {
        for (const s of o.effects.spawn ?? []) { expect(regionIds).toContain(s.at); expect(factionIds).toContain(s.faction) }
        for (const id of [...(o.effects.conquer ?? []), ...(o.effects.release ?? [])]) expect(regionIds).toContain(id)
        for (const f of o.effects.dismiss ?? []) expect(factionIds).toContain(f)
        for (const m of o.effects.mods ?? []) for (const k of Object.keys(m.mods)) expect(modKeys).toContain(k)
      }
      expect(describeEvent({ id: e.id, year: e.year || -100, adapted: false }).options).toHaveLength(e.options.length)
    }
    for (const k of Object.keys(wt.mod)) expect(modKeys).toContain(k)
  })

  it('los históricos ocurren en su año, con las fechas de DISSENY §20', () => {
    const { seen } = play(-753, 476)
    const when = (id: string) => seen.find(s => s.id === id)?.year
    expect(when('tarquin-exile')).toBe(-509)
    expect(when('plebs-secession')).toBe(-494)
    expect(when('veii')).toBe(-396)
    expect(when('gaul-sack')).toBe(-390)
    expect(when('caudine-forks')).toBe(-321)
    expect(when('punic-war-1')).toBe(-264)
    expect(when('hannibal-alps')).toBe(-218)
    expect(when('cannae')).toBe(-216)
    expect(when('zama')).toBe(-202)
    expect(when('carthage-corinth')).toBe(-146)
    expect(when('rubicon')).toBe(-49)
    expect(when('actium')).toBe(-31)
    expect(when('teutoburg')).toBe(9)
    expect(when('fire-rome')).toBe(64)
    expect(when('vesuvius')).toBe(79)
    expect(when('constantinople')).toBe(330)
    expect(when('adrianople')).toBe(378)
    expect(when('alaric')).toBe(410)
    expect(when('romulus-augustulus')).toBe(476)
  })

  it('cada histórico queda resuelto u omitido y no se piden más de dos decisiones históricas por año', () => {
    const { s, maxPending } = play(-753, 476)
    expect(historicEvents.every(e => s.done.includes(e.id))).toBe(true)
    expect(s.pending).toEqual([])
    expect(maxPending).toBeLessThanOrEqual(2)
  })

  it('los aleatorios salen cada 3–4 años y nunca repiten tipo seguido', () => {
    const { seen } = play(-753, 476)
    const randoms = seen.filter(e => randomEvents.some(def => def.id === e.id)).sort((a, b) => a.year - b.year)
    for (let i = 1; i < randoms.length; i++) {
      expect(eventById(randoms[i].id)!.tag).not.toBe(eventById(randoms[i - 1].id)!.tag)
      expect(randoms[i].year - randoms[i - 1].year).toBeGreaterThanOrEqual(3)
    }
    expect(randoms.length).toBeGreaterThan(200)
    expect(randoms.length).toBeLessThan(420)
  })

  it('es determinista con la misma semilla', () => {
    expect(play(-753, -300)).toEqual(play(-753, -300))
  })

  it('se adapta si la historia ya cambió: Veyes ya tuya se resuelve sola', () => {
    const roll = seeded(3)
    const at = (held: RegionId[]) => resolveEventsYear(ctx(-396, roll), { ...initEvents(), cooldown: 99 }, { held, people: 500, stock: { wheat: 0, wood: 0, stone: 0, iron: 0, coins: 0 } })
    expect(at(['roma']).pending.map(p => p.id)).toContain('veii')
    const adapted = at(['roma', 'veii'])
    expect(adapted.pending.find(p => p.id === 'veii')).toBeUndefined()
    expect(adapted.applied).toContain('veii')
    expect(adapted.chronicle[0].text).toMatch(/Veyes ya es romana/)
    expect(adapted.happiness).toBe(4)
    expect(adapted.signals).not.toContain('choice')
    expect(at(['roma']).signals).toContain('choice')
  })

  it('no ocurre lo que depende de algo que no pasó (el corvus sin guerra en Sicilia)', () => {
    const neutral = play(-753, -230, ['roma'], e => (e.id === 'punic-war-1' ? 'neutral' : e.options[0].id)).seen
    expect(neutral.find(s => s.id === 'mylae')).toBeUndefined()
    expect(neutral.find(s => s.id === 'punic-war-1-end')).toBeUndefined()
    const war = play(-753, -230, ['roma']).seen
    expect(war.find(s => s.id === 'mylae')?.year).toBe(-260)
    expect(war.find(s => s.id === 'punic-war-1-end')?.year).toBe(-241)
  })

  it('elegir devuelve efectos escalados por época, marca lo desbloqueado y quita la decisión', () => {
    const roll = seeded(5)
    const out = resolveEventsYear(ctx(-396, roll), { ...initEvents(), cooldown: 99 }, { held: ['roma'], people: 300, stock: { wheat: 0, wood: 0, stone: 0, iron: 0, coins: 0 } })
    const view = describeEvent(out.pending.find(p => p.id === 'veii')!, { wheat: 100, wood: 500 })
    expect(view.options[0].affordable).toBe(false)
    expect(view.options[1].affordable).toBe(true)
    const done = chooseOption(out.slice, 'veii', 'siege')
    expect(done.effects.stock).toEqual({ wheat: -160, wood: -80 })
    expect(done.effects.conquer).toEqual(['veii'])
    expect(done.slice.pending.find(p => p.id === 'veii')).toBeUndefined()
    expect(done.slice.flags).toContain('veii-taken')
    expect(done.chronicle[0].text).toMatch(/Asedio de Veyes/)
    expect(() => chooseOption(done.slice, 'veii', 'siege')).toThrow()
    expect(() => chooseOption(out.slice, 'veii', 'nope')).toThrow()
  })

  it('fusiona, escala y comprueba el coste de los efectos', () => {
    const m = mergeEffects({ stock: { wheat: -10 }, happiness: 2, unlock: ['a'] }, { stock: { wheat: -5, coins: 3 }, happiness: -1, unlock: ['b'], dismiss: ['huns'] })
    expect(m).toEqual({ stock: { wheat: -15, coins: 3 }, happiness: 1, unlock: ['a', 'b'], dismiss: ['huns'] })
    expect(scaleEffects({ stock: { coins: -100 } }, 3).stock).toEqual({ coins: -800 })
    expect(affordable({ stock: { coins: -50 } }, { coins: 40 })).toBe(false)
    expect(affordable({ stock: { coins: 50 } }, {})).toBe(true)
  })

  it('el legendario se presenta como tradición', () => {
    const v = describeEvent({ id: 'sabine-women', year: -750, adapted: false })
    expect(v.legend).toBe(true)
    expect(v.text).toMatch(/tradición/)
    expect(describeEvent({ id: 'cloaca', year: -600, adapted: false }).text).toMatch(/tradición/)
  })
})

describe('final y puntuación', () => {
  const stats = (over: Partial<EraStats> = {}): EraStats => ({ era: 0, regions: 5, people: 5000, culture: 10, glory: 100, happiness: 60, objectives: 1, ...over })
  const end = (over: Partial<EndFacts> = {}): EndFacts => ({ year: 100, held: ['roma', 'latium'], people: 4000, happinessAvg: 65, culture: 12, glory: 300, faith: 50, senate: 50, flags: [], score: 2000, ...over })

  it('puntúa territorio, población, cultura, gloria, felicidad y objetivos', () => {
    expect(eraScore(stats())).toEqual({ territory: 100, population: 250, culture: 40, glory: 7, happiness: 120, objectives: 150, total: 667 })
    expect(totalScore([stats(), stats({ era: 1, regions: 10 })]).total).toBe(667 + 667 + 100)
    expect(eraScore(stats({ regions: 8 })).total).toBeGreaterThan(eraScore(stats()).total)
  })

  it('asigna rango por puntuación', () => {
    expect(rankIndex(0)).toBe(0)
    expect(rankIndex(1600)).toBe(2)
    expect(rankIndex(99999)).toBe(6)
  })

  it('termina en el 476 y la derrota anticipada solo llega sin regiones o sin gente', () => {
    expect(endState(end({ year: 475 }))).toBe('playing')
    expect(endState(end({ year: 476 }))).toBe('victory')
    expect(earlyDefeat({ held: [], people: 100 })).toBe(true)
    expect(earlyDefeat({ held: ['latium'], people: 0 })).toBe(true)
    expect(earlyDefeat({ held: ['roma'], people: 100 })).toBe(false)
    expect(endState(end({ held: [] }))).toBe('defeat')
  })

  it('escribe el epílogo con los hechos de la partida', () => {
    const win = epilogue(end({ year: 476, held: ['roma', 'latium', 'sicilia', 'britannia'], flags: ['empire-holds', 'razed'], score: 4000, happinessAvg: 85 }))
    expect(win.state).toBe('victory')
    expect(win.paragraphs.join(' ')).toMatch(/4 de septiembre de este año se depone a Rómulo Augústulo/)
    expect(win.paragraphs.join(' ')).toMatch(/4 regiones.*Britania/)
    expect(win.paragraphs.join(' ')).toMatch(/Cartago fue arrasada/)
    expect(win.rank).toBe('Triunviro')
    const lost = epilogue(end({ year: 120, held: [], people: 0 }))
    expect(lost.state).toBe('defeat')
    expect(lost.paragraphs[0]).toMatch(/120 d\. C\./)
    expect(lost.paragraphs.join(' ')).not.toMatch(/Rómulo Augústulo/)
  })
})
