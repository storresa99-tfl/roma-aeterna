import { afterEach, describe, expect, it, vi } from 'vitest'
import { districts } from '../data/districts'
import { initialStock, resources, rules, zeroStock } from '../data/rules'
import { copyLimit, cost, dispatch, duration, fits, forumLevel, requirements, salvage, startGame, storageCaps, workError } from './city'
import { decode, encode, Saves } from './save'
import type { Plot, Signal } from './types'
import { advanceYear, economy, eraOf, fastStop, morale, populationForecast } from './year'

const palatine = (x: number, z: number): Plot => ({ district: 'palatine', x, z })
const addQuarry = (seed = 42) =>
  dispatch(startGame(seed), { kind: 'build', building: 'quarry', plot: palatine(0, 2), variant: 1 })

describe('fundación y obras', () => {
  it('parte del 753 a. C. con el inventario, población y ciudad previstos', () => {
    const state = startGame(42)
    expect(state.year).toBe(-753)
    expect(state.stock).toEqual(initialStock)
    expect(state.people).toBe(300)
    expect([state.warriors, state.cavalry]).toEqual([50, 10])
    expect(state.districts).toEqual(['palatine'])
    expect(state.buildings.map(b => b.kind)).toEqual(['forum', 'house', 'house', 'farm', 'sawmill', 'wall'])
    expect(state.buildings.every(b => fits(state, b.kind, b, b.id))).toBe(true)
  })

  it('cobra una vez, reserva el solar y permite producir en el año que se acaba la obra', () => {
    const before = startGame(42)
    const pending = addQuarry()
    const quarry = pending.buildings.at(-1)!
    expect(quarry).toMatchObject({ kind: 'quarry', level: 0, variant: 1 })
    expect(pending.works).toEqual([{ building: quarry.id, target: 1, years: 1 }])
    expect(before.stock).toEqual(initialStock)
    for (const resource of resources) expect(before.stock[resource] - pending.stock[resource]).toBe(cost('quarry', 1)[resource])
    expect(economy(pending).gross.stone).toBe(0)
    expect(fits(pending, 'quarry', palatine(0, 2))).toBe(false)
    expect(() => dispatch(pending, { kind: 'move', id: quarry.id, plot: palatine(0, 3) })).toThrow('work')
    const after = advanceYear(pending)
    expect(after.works).toEqual([])
    expect(after.buildings.at(-1)?.level).toBe(1)
    expect(after.journal.at(-1)?.gross.stone).toBeGreaterThan(0)
    expect(fastStop(after.journal.at(-1)!, 1, rules.fastYears)).toContainEqual({ kind: 'construction', building: 'quarry', level: 1 })
  })

  it('aplica huellas, límites de copias, niveles, costes y plazas de constructor', () => {
    const state = addQuarry()
    expect(fits(state, 'house', palatine(2, 2))).toBe(false)
    expect(fits(state, 'forum', palatine(3, 3))).toBe(false)
    expect(fits(state, 'house', { district: 'forum', x: 0, z: 0 })).toBe(false)
    expect(copyLimit(state, 'house')).toBe(2)
    expect(workError(state, 'house', 1)).toBe('copies')
    expect(workError(state, 'farm', 2, state.buildings.find(b => b.kind === 'farm'))).toBe('forum')
    expect(duration('house', 5)).toBe(1)
    expect(duration('house', 6)).toBe(2)
    expect(duration('house', 25)).toBe(5)
    expect(cost('quarry', 2).wood).toBe(Math.round(cost('quarry', 1).wood * rules.costGrowth))
    const higherForum = structuredClone(state)
    higherForum.buildings[0].level = 2
    const noBuilders = dispatch(higherForum, { kind: 'build', building: 'granary', plot: palatine(2, 3), variant: 2 })
    expect(noBuilders.works).toHaveLength(rules.builders)
    expect(workError(noBuilders, 'house', 1)).toBe('builders')
    expect(workError({ ...higherForum, stock: zeroStock() }, 'house', 1)).toBe('resources')
  })

  it('mueve gratis, protege el Foro y recupera el 50 % de lo invertido al derribar', () => {
    const state = advanceYear(addQuarry())
    const quarry = state.buildings.at(-1)!
    const moved = dispatch(state, { kind: 'move', id: quarry.id, plot: palatine(0, 3) })
    expect(moved.buildings.at(-1)).toMatchObject(palatine(0, 3))
    expect(moved.stock).toEqual(state.stock)
    expect(() => dispatch(moved, { kind: 'demolish', id: moved.buildings[0].id })).toThrow('protected')
    const demolished = dispatch(moved, { kind: 'demolish', id: quarry.id })
    expect(demolished.buildings.some(b => b.id === quarry.id)).toBe(false)
    const returns = salvage(quarry)
    expect(returns.wood).toBe(Math.floor(cost('quarry', 1).wood / 2))
    for (const resource of resources) expect(demolished.stock[resource]).toBe(moved.stock[resource] + returns[resource])
  })

  it('permite jugar 30 años y subir el Foro desde una fundación nueva', () => {
    let state = addQuarry()
    expect(workError(state, 'forum', 2, state.buildings[0])).toBe('prerequisites')
    for (let turn = 0; turn < 30; turn++) {
      if (forumLevel(state) === 1 && state.works.length === 0 && !workError(state, 'forum', 2, state.buildings[0])) {
        state = dispatch(state, { kind: 'upgrade', id: state.buildings[0].id })
      }
      state = advanceYear(state)
    }
    expect(state.year).toBe(-723)
    expect(state.journal).toHaveLength(30)
    expect(state.people).toBeGreaterThanOrEqual(requirements(state, 2).people)
    expect(forumLevel(state)).toBe(2)
    expect(state.districts).toContain('forum')
    expect(decode(encode(state))).toEqual(state)
  })
})

describe('población, economía y felicidad', () => {
  it('distingue comida abundante, consumo justo y hambruna', () => {
    const state = startGame(42)
    const forecast = populationForecast(state)
    const report = economy(state)
    expect(forecast).toMatchObject({ deficit: false, factor: 1 })
    expect(forecast.people).toBeGreaterThan(state.people)
    expect(populationForecast(state, { ...report, gross: { ...report.gross, wheat: report.grain } })).toMatchObject({ factor: 0, people: state.people })
    const starving = { ...state, stock: { ...state.stock, wheat: 0 } }
    const shortage = populationForecast(starving, { ...report, gross: zeroStock() })
    expect(shortage).toMatchObject({ deficit: true, factor: -1 })
    expect(shortage.people).toBeLessThan(state.people)
  })

  it('cuenta a soldados y guarniciones al repartir los puestos de trabajo', () => {
    const state = startGame(42)
    const normal = economy(state)
    const busy = economy({ ...state, garrison: 180 })
    expect(busy.soldiers).toBe(240)
    expect(busy.workers).toBe(60)
    expect(busy.cover).toBe(busy.workers / busy.jobs)
    expect(busy.gross.wheat).toBeLessThan(normal.gross.wheat)
    expect(busy.grain).toBeGreaterThan(normal.grain)
  })

  it('aplica la corrupción de los impuestos abusivos y baja la felicidad y la producción', () => {
    const normal = economy(startGame(42))
    const state = dispatch(startGame(42), { kind: 'tax', value: 4 })
    const abusive = economy(state)
    expect(abusive.taxes).toBeGreaterThan(normal.taxes)
    expect(abusive.netTaxes).toBe(abusive.taxes - abusive.corruption)
    expect(abusive.corruption).toBeGreaterThan(0)
    expect(abusive.mood.plebs).toBeLessThan(abusive.mood.patricians)
    expect(abusive.mood.score).toBeLessThan(normal.mood.score)
    expect(abusive.gross.wheat).toBeLessThan(normal.gross.wheat)
  })

  it('limita el crecimiento a la vivienda y desbloquea el barrio una sola vez', () => {
    const threshold = districts.find(d => d.id === 'forum')!.population
    const state = startGame(42)
    state.people = threshold - 1
    const first = advanceYear(state)
    expect(first.journal.at(-1)?.unlocked).toEqual(['forum'])
    expect(fits(first, 'house', { district: 'forum', x: 0, z: 0 })).toBe(true)
    const second = advanceYear(first)
    expect(second.people).toBeLessThanOrEqual(economy(second).housing)
    expect(second.journal.at(-1)?.unlocked).toEqual([])
    expect(second.districts.filter(d => d === 'forum')).toHaveLength(1)
  })

  it('repite una revuelta con la semilla guardada y exige resolverla para avanzar', () => {
    const state = startGame(1972)
    const crisis = { ...state, people: 340, tax: 4, foodDeficit: true, stock: { ...state.stock, wheat: 0 } }
    const outcome = advanceYear(crisis)
    expect(outcome).toEqual(advanceYear(decode(encode(crisis))))
    expect(outcome.revolt).toBe(true)
    expect(outcome.journal.at(-1)?.gross).toEqual(zeroStock())
    expect(outcome.journal.at(-1)?.stops).toContainEqual({ kind: 'revolt' })
    expect(() => advanceYear(outcome)).toThrow('decision')
    const negotiated = dispatch(outcome, { kind: 'resolve', choice: 'negotiate' })
    expect(negotiated.revolt).toBe(false)
    expect(negotiated.stock.coins).toBe(outcome.stock.coins - rules.negotiateCost)
    expect(morale(negotiated).plebs).toBeGreaterThan(morale(outcome).plebs)
    const repressed = dispatch(outcome, { kind: 'resolve', choice: 'repress' })
    expect(repressed.warriors).toBe(outcome.warriors - rules.repressionLoss)
    expect(repressed.relief.value).toBe(-rules.repressionPenalty)
    expect(() => dispatch(outcome, { kind: 'resolve', choice: 'concede' })).toThrow('noInfluence')
    const conceded = dispatch({ ...outcome, influence: rules.concessionCost }, { kind: 'resolve', choice: 'concede' })
    expect(conceded.revolt).toBe(false)
    expect(conceded.influence).toBe(0)
  })

  it('permite negociar con un tesoro vacío cuando faltan las demás salidas', () => {
    const state = startGame(42)
    const noMoney = { ...state, revolt: true, stock: { ...state.stock, coins: 0 } }
    expect(() => dispatch(noMoney, { kind: 'resolve', choice: 'negotiate' })).toThrow('resources')
    const depleted = { ...noMoney, warriors: 0 }
    expect(() => dispatch(depleted, { kind: 'resolve', choice: 'repress' })).toThrow('noMilitia')
    expect(() => dispatch(depleted, { kind: 'resolve', choice: 'concede' })).toThrow('noInfluence')
    const compromise = dispatch(depleted, { kind: 'resolve', choice: 'negotiate' })
    expect(compromise.revolt).toBe(false)
    expect(compromise.stock.coins).toBe(0)
    expect(() => advanceYear(compromise)).not.toThrow()
  })
})

describe('condiciones de parada', () => {
  it('detecta el cruce al almacén lleno y a cero, y registra los excedentes y la escasez', () => {
    const state = startGame(42)
    const cap = storageCaps(state).wood
    state.stock.wood = cap - 1
    state.stock.wheat = 1
    state.buildings = state.buildings.filter(b => b.kind !== 'farm')
    const next = advanceYear(state)
    const report = next.journal.at(-1)!
    expect(report.stops).toEqual([{ kind: 'zero', resource: 'wheat' }, { kind: 'full', resource: 'wood' }])
    expect(report.wasted.wood).toBeGreaterThan(0)
    expect(report.unmet.wheat).toBeGreaterThan(0)
    expect(fastStop(report, 1, 10)).toEqual(report.stops)
    expect(advanceYear(next).journal.at(-1)?.stops).toEqual([])
  })

  it.each<Signal>(['research', 'hostileArmy', 'senate', 'choice', 'subjectRevolt', 'heroAppeared', 'heroDied'])(
    'se detiene ante la señal %s y muestra un solo aviso por señal',
    signal => {
      const report = advanceYear(startGame(42), [signal, signal]).journal.at(-1)!
      expect(fastStop(report, 1, 10)).toEqual([{ kind: signal }])
    },
  )

  it('acepta un límite configurable, cambia de época y salta el año cero', () => {
    const original = startGame(42)
    const short = dispatch(original, { kind: 'limit', value: 3 })
    const report = advanceYear(short).journal.at(-1)!
    expect(fastStop(report, 2, short.fastLimit)).toEqual([])
    expect(fastStop(report, 3, short.fastLimit)).toEqual([{ kind: 'limit' }])
    const republic = advanceYear({ ...original, year: -510 })
    expect(republic.year).toBe(-509)
    expect(eraOf(republic.year)).toBe(1)
    expect(republic.journal.at(-1)?.stops).toContainEqual({ kind: 'era' })
    expect(advanceYear({ ...original, year: -1 }).year).toBe(1)
    const terminal = advanceYear({ ...original, year: rules.lastYear })
    expect(terminal.journal.at(-1)?.stops).toContainEqual({ kind: 'end' })
    expect(() => advanceYear(terminal)).toThrow('end')
  })
})

describe('guardado e importación', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('conserva semilla, variantes, obras, recursos y diario tras exportar', () => {
    const played = advanceYear(addQuarry())
    const withWork = dispatch(played, { kind: 'build', building: 'granary', plot: palatine(2, 3), variant: 2 })
    expect(decode(encode(withWork))).toEqual(withWork)
  })

  it('migra la versión anterior y rechaza formatos malformados o incompatibles', () => {
    const state = startGame(42)
    const old = { ...state, fastLimit: undefined, garrison: undefined }
    expect(decode(JSON.stringify({ version: 1, state: old }))).toEqual(state)
    expect(() => decode(JSON.stringify({ version: 999, state }))).toThrow('newerSave')
    expect(() => decode('{')).toThrow('invalidSave')
    expect(() => decode(encode({ ...state, buildings: [...state.buildings, state.buildings[0]] }))).toThrow('invalidSave')
    expect(() => decode(encode({ ...state, stock: { ...state.stock, wheat: -1 } }))).toThrow('invalidSave')
  })

  it('recupera las tres ranuras separadas cuando IndexedDB falla y recarga el selector', async () => {
    const values = new Map<string, string>()
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => values.get(key),
      setItem: (key: string, value: string) => values.set(key, value),
    })
    vi.stubGlobal('indexedDB', undefined)
    const saves = new Saves()
    for (const slot of rules.slots) expect(await saves.write(slot, startGame(slot))).toBe('fallback')
    saves.select(2)
    const reloaded = new Saves()
    expect(reloaded.selected).toBe(2)
    for (const slot of rules.slots) expect(await reloaded.read(slot)).toEqual(startGame(slot))
  })
})
