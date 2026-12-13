import { afterEach, describe, expect, it, vi } from 'vitest'
import { areaDistance, districts } from '../data/districts'
import { buildings as buildingData, costFactor, type BuildingKind } from '../data/buildings'
import { lanes, nearestLanePoint, openLanes, walks } from '../data/lanes'
import { footprintOf, layout, slotAt } from '../data/layout'
import { initialStock, resources, rules, zeroStock } from '../data/rules'
import { riverZ } from '../scene/river'
import { buildingLevel, cost, dispatch, duration, fits, forumLevel, gate, hasBuilding, heroCap, nextSlot, plotOf, requirements, salvage, startGame, storageCaps, workError } from './city'
import { withBuildings } from './test-state'
import { buildingMods } from '../systems/city-effects'
import { buildingGroups } from '../data/buildings'
import { unlockText } from '../data/text-buildings'
import { buildingText } from '../data/text'
import { catalog } from '../ui/panels'
import { decode, encode, Saves } from './save'
import type { Plot, Signal, State } from './types'
import { advanceYear, economy, eraOf, fastStop, morale, populationForecast } from './year'

const quarryPlot = (): Plot => plotOf(layout.quarry[0])
const addQuarry = (seed = 42) =>
  dispatch(startGame(seed), { kind: 'build', building: 'quarry' })

describe('fundación y obras', () => {
  it('parte del 753 a. C. con el inventario, población y ciudad previstos', () => {
    const state = startGame(42)
    expect(state.year).toBe(-753)
    expect(state.stock).toEqual(initialStock)
    expect(state.people).toBe(300)
    expect([state.warriors, state.cavalry]).toEqual([50, 10])
    expect(state.districts).toEqual(['palatine'])
    expect(state.buildings.map(b => b.kind)).toEqual(['forum', 'house', 'farm', 'sawmill', 'wall'])
    expect(state.buildings.every(b => fits(state, b.kind, b, b.id))).toBe(true)
  })

  it('cobra una vez, reserva el solar y permite producir en el año que se acaba la obra', () => {
    const before = startGame(42)
    const pending = addQuarry()
    const quarry = pending.buildings.at(-1)!
    expect(quarry).toMatchObject({ kind: 'quarry', level: 0, ...quarryPlot() })
    expect(pending.works).toEqual([{ ordered:before.year, building: quarry.id, target: 1, years: 1, paid: cost('quarry', 1) }])
    expect(before.stock).toEqual(initialStock)
    for (const resource of resources) expect(before.stock[resource] - pending.stock[resource]).toBe(cost('quarry', 1)[resource])
    expect(economy(pending).gross.stone).toBe(0)
    expect(fits(pending, 'quarry', quarryPlot())).toBe(false)
    const after = advanceYear(pending)
    expect(after.works).toEqual([])
    expect(after.buildings.at(-1)?.level).toBe(1)
    expect(after.journal.at(-1)?.gross.stone).toBeGreaterThan(0)
    expect(after.journal.at(-1)!.stops).toContainEqual({ kind: 'construction', building: 'quarry', level: 1 })
    expect(fastStop(after.journal.at(-1)!, 1, rules.fastYears)).toEqual([])
  })

  it('aplica huellas, un solo edificio por tipo, niveles, costes y plazas de constructor', () => {
    const state = addQuarry()
    expect(fits(state, 'house', plotOf(layout.house[2]))).toBe(true)
    expect(fits(state, 'house', { district: 'palatine', x: 1, z: 1 })).toBe(false)
    expect(fits(state, 'forum', plotOf(layout.house[2]))).toBe(false)
    expect(fits(state, 'farm', plotOf(layout.farm[2]))).toBe(false)
    expect(workError(state, 'house', 1)).toBe('built')
    expect(workError(state, 'quarry', 1)).toBe('built')
    expect(() => dispatch(state, { kind: 'build', building: 'house' })).toThrow('built')
    expect(workError(state, 'farm', 2, state.buildings.find(b => b.kind === 'farm'))).toBe('forum')
    expect(duration('house', 5)).toBe(1)
    expect(duration('house', 6)).toBe(2)
    expect(duration('house', 25)).toBe(5)
    expect(cost('wall', 2).wood).toBe(Math.round(cost('wall', 1).wood * rules.costGrowth))
    // Los tipos que escalan (cantera…) pagan además por sus copias equivalentes.
    expect(cost('quarry', 2).wood).toBe(Math.round(36 * rules.costGrowth * costFactor('quarry', 2) * 0.85))
    const higherForum = structuredClone(state)
    higherForum.buildings[0].level = 2
    const noBuilders = dispatch(higherForum, { kind: 'build', building: 'granary' })
    expect(noBuilders.works).toHaveLength(rules.builders)
    expect(workError(noBuilders, 'academy', 1)).toBeUndefined()
    expect(workError({ ...higherForum, stock: zeroStock() }, 'academy', 1)).toBe('resources')
  })

  it('protege el Foro y recupera el 50 % de lo invertido al derribar', () => {
    const state = advanceYear(addQuarry())
    const quarry = state.buildings.at(-1)!
    const moved = state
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
    expect(populationForecast(state, { ...report, wheatPotential: report.grain, gross: { ...report.gross, wheat: report.grain } }))
      .toMatchObject({ factor: 0, people: state.people })
    const starving = { ...state, stock: { ...state.stock, wheat: 0 } }
    const shortage = populationForecast(starving, { ...report, wheatPotential: 0, gross: zeroStock() })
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
    expect(fits(first, 'farm', plotOf(layout.farm[2]))).toBe(true)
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
    expect(fastStop(report, 1, 10)).toEqual([{ kind: 'zero', resource: 'wheat' }])
    expect(advanceYear(next).journal.at(-1)?.stops).toEqual([])
  })

  it.each<Signal>(['research', 'hostileArmy', 'senate', 'choice', 'subjectRevolt', 'heroAppeared', 'heroDied'])(
    'registra la señal %s una vez y pausa si requiere respuesta',
    signal => {
      const report = advanceYear(startGame(42), [signal, signal]).journal.at(-1)!
      expect(report.stops).toEqual([{ kind: signal }])
      expect(fastStop(report, 1, 10)).toEqual(['hostileArmy', 'choice', 'subjectRevolt'].includes(signal) ? [{ kind: signal }] : [])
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
    const withWork = dispatch(played, { kind: 'build', building: 'granary' })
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

describe('edificios con posiciones fijas', () => {
  const kinds = Object.keys(buildingData) as BuildingKind[]
  const rich = (state: State, level = 1): State => {
    const next = structuredClone(state)
    next.buildings[0].level = level
    next.stock = { ...next.stock, wood: 9999, stone: 9999, coins: 9999 }
    next.districts = districts.map(d => d.id)
    return next
  }
  const finish = (state: State) => ({ ...state, works: [], buildings: state.buildings.map(b => ({ ...b, level: Math.max(1, b.level) })) })

  it('el plano tiene solares suficientes, dentro de su barrio, fuera de los caminos y sin solaparse', () => {
    const state = startGame(1)
    const placed: { kind: BuildingKind; x: number; z: number; r: number }[] = []
    for (const kind of kinds) {
      state.buildings[0].level = rules.buildingLevelLimit
      expect(layout[kind].length, kind).toBeGreaterThanOrEqual(1)
      for (const slot of layout[kind]) {
        const d = districts.find(d => d.id === slot.district)!
        const r = footprintOf(kind, slot)
        expect(areaDistance(d.area, slot.x, slot.z), `${kind} ${slot.district} ${slot.x},${slot.z} fuera del barrio`).toBeLessThan(-0.4)
        expect(Number.isFinite(slot.rot), `${kind} giro`).toBe(true)
        if (kind !== 'wall') {
          expect(nearestLanePoint(slot.x, slot.z).d, `${kind} ${slot.x},${slot.z} pisa un camino`).toBeGreaterThan(r * 0.6 + 0.9)
          placed.push({ kind, x: slot.x, z: slot.z, r })
        }
      }
    }
    placed.forEach((a, i) => placed.slice(i + 1).forEach(b =>
      expect(Math.hypot(a.x - b.x, a.z - b.z), `solape ${a.kind} ${a.x},${a.z} con ${b.kind} ${b.x},${b.z}`).toBeGreaterThanOrEqual(a.r + b.r)))
    expect(layout.forum[0]).toMatchObject({ district: 'palatine', x: 0, z: 0 })
    // La muralla no ocupa un solar: solo tiene un ancla sin huella junto a la puerta principal.
    expect(layout.wall).toHaveLength(1)
    expect(footprintOf('wall', layout.wall[0])).toBe(0)
  })

  it('los caminos unen los barrios y solo se dibujan con sus barrios abiertos', () => {
    expect(new Set(lanes.map(l => l.id)).size).toBe(lanes.length)
    for (const lane of lanes) {
      expect(lane.points.length, lane.id).toBeGreaterThanOrEqual(2)
      expect(lane.needs.length, lane.id).toBeGreaterThan(0)
    }
    // Los caminos del Palatino, el primer barrio, ya existen en la fundación.
    expect(lanes.filter(l => l.needs.every(id => id === 'palatine')).length).toBeGreaterThanOrEqual(3)
    for (const d of districts.slice(1, 6)) expect(lanes.some(l => l.needs.includes(d.id)), d.id).toBe(true)
  })

  it('Trastevere y Ostia tienen solares propios, al final de cada lista, dentro del barrio, fuera de caminos y sin solaparse', () => {
    const all = (Object.keys(layout) as BuildingKind[]).filter(k => k !== 'wall')
      .flatMap(kind => layout[kind].map((slot, n) => ({ kind, slot, n, r: footprintOf(kind, slot) })))
    const far = ['trastevere', 'ostia']
    for (const id of far) {
      const kinds = new Set(all.filter(a => a.slot.district === id).map(a => a.kind))
      expect(kinds.has('house'), `${id} casas`).toBe(true)
      expect(kinds.size, `${id} variedad`).toBeGreaterThanOrEqual(2)
    }
    expect(new Set(all.filter(a => a.slot.district === 'trastevere').map(a => a.kind))).toEqual(new Set(['house', 'farm', 'sawmill']))
    expect(new Set(all.filter(a => a.slot.district === 'ostia').map(a => a.kind))).toEqual(new Set(['house', 'granary', 'port']))
    // Añadidos al final: ningún solar de un barrio antiguo viene después de uno de Trastevere u Ostia (los índices de las partidas no cambian).
    for (const kind of all.map(a => a.kind).filter((k, i, list) => list.indexOf(k) === i)) {
      const list = layout[kind]
      const first = list.findIndex(s => far.includes(s.district))
      if (first >= 0) expect(list.slice(first).every(s => far.includes(s.district)), `${kind} solares nuevos al final`).toBe(true)
    }
    expect(layout.house.slice(0, 14).every(s => !far.includes(s.district))).toBe(true)
    for (const a of all.filter(a => far.includes(a.slot.district))) {
      const d = districts.find(d => d.id === a.slot.district)!
      const where = `${a.kind} ${a.slot.district} ${a.slot.x},${a.slot.z}`
      expect(areaDistance(d.area, a.slot.x, a.slot.z), `${where} dentro`).toBeLessThan(-a.r)
      expect(nearestLanePoint(a.slot.x, a.slot.z).d, `${where} en un camino`).toBeGreaterThan(a.r * 0.6 + 0.9)
      for (const b of all) if (b !== a) expect(Math.hypot(a.slot.x - b.slot.x, a.slot.z - b.slot.z), `${where} solapa con ${b.kind} ${b.slot.x},${b.slot.z}`).toBeGreaterThanOrEqual(a.r + b.r)
    }
  })

  it('el puente sobre el Tíber solo existe con Trastevere abierto; la Vía Ostiense, con Ostia', () => {
    const ids = (open: Parameters<typeof openLanes>[0]) => openLanes(open).map(l => l.id)
    const core = ['palatine', 'forum', 'capitoline', 'aventine', 'subura', 'field'] as const
    expect(ids(core)).not.toContain('pons-sublicius')
    expect(ids([...core, 'trastevere'])).toContain('pons-sublicius')
    expect(ids([...core, 'trastevere'])).not.toContain('via-ostiensis')
    expect(ids([...core, 'trastevere', 'ostia'])).toEqual(expect.arrayContaining(['pons-sublicius', 'via-ostiensis', 'ost-main']))
    const bridge = lanes.find(l => l.bridge)!
    expect(bridge.id).toBe('pons-sublicius')
    expect(bridge.needs).toEqual(['aventine', 'trastevere'])
    // Sale del final del camino del Aventino y acaba en la otra orilla.
    const first = bridge.points[0]
    const last = bridge.points[bridge.points.length - 1]
    expect(first).toEqual(lanes.find(l => l.id === 'ave-main')!.points.at(-1))
    expect(first[0]).toBeGreaterThan(riverZ(first[1]))
    expect(last[0]).toBeLessThan(riverZ(last[1]))
    // Los recorridos de paseantes que lo cruzan solo se activan con esos barrios.
    for (const walk of walks.filter(w => w.lanes.includes('pons-sublicius'))) {
      for (const id of walk.lanes) expect(lanes.some(l => l.id === id), id).toBe(true)
      expect(walk.needs).toContain('trastevere')
    }
    // Todos los caminos que conectan barrios lejanos solo salen con sus barrios.
    for (const id of ['tra-link', 'tra-main', 'tra-quay']) expect(lanes.find(l => l.id === id)!.needs).toEqual(['trastevere'])
  })

  it('la fundación coincide con el plano', () => {
    const state = startGame(42)
    const seen: Partial<Record<BuildingKind, number>> = {}
    for (const b of state.buildings) {
      const n = seen[b.kind] ?? 0
      seen[b.kind] = n + 1
      expect(b).toMatchObject(plotOf(layout[b.kind][n]))
      expect(slotAt(b.kind, b)).toBe(layout[b.kind][n])
    }
  })

  it('cada tipo se construye una sola vez, en su primer solar reservado', () => {
    let state = rich(startGame(7), 4)
    state = finish(dispatch(state, { kind: 'build', building: 'granary' }))
    expect(state.buildings.at(-1)).toMatchObject({ kind: 'granary', ...plotOf(layout.granary[0]) })
    for (const kind of ['house', 'farm', 'sawmill', 'quarry', 'granary'] as const) {
      state = rich(finish(state), 4)
      expect(workError(state, kind, 1), kind).toBe(kind === 'quarry' ? undefined : 'built')
      if (kind !== 'quarry') expect(() => dispatch(state, { kind: 'build', building: kind })).toThrow('built')
    }
    expect(state.buildings.filter(b => b.kind === 'house')).toHaveLength(1)
  })

  it('reutiliza el solar tras derribar y se puede volver a construir', () => {
    let state = rich(startGame(7), 4)
    const first = state.buildings.find(b => b.kind === 'house')!
    state = dispatch(state, { kind: 'demolish', id: first.id })
    expect(workError(state, 'house', 1)).toBeUndefined()
    expect(nextSlot(state, 'house')).toMatchObject({ x: first.x, z: first.z })
    state = dispatch(state, { kind: 'build', building: 'house' })
    expect(state.buildings.at(-1)).toMatchObject({ x: first.x, z: first.z })
  })

  it('rechaza construir si el solar reservado está en un barrio bloqueado', () => {
    // El Mercado va en el valle del Foro (se desbloquea con 350 habitantes).
    let state = rich(startGame(7), 5)
    state.districts = ['palatine']
    expect(layout.market[0].district).toBe('forum')
    expect(workError(state, 'market', 1)).toBe('districtLocked')
    expect(() => dispatch(state, { kind: 'build', building: 'market' })).toThrow('districtLocked')
    state.districts = ['palatine', 'forum']
    state = dispatch(state, { kind: 'build', building: 'market' })
    expect(state.buildings.at(-1)).toMatchObject({ kind: 'market', ...plotOf(layout.market[0]) })
  })

  it('no existe ninguna acción para mover edificios', () => {
    const state = advanceYear(addQuarry())
    const quarry = state.buildings.at(-1)!
    const attempts = [
      { kind: 'move', id: quarry.id, plot: plotOf(layout.house[2]) },
      { kind: 'variant', id: quarry.id, variant: 2 },
      { kind: 'build', building: 'granary', plot: plotOf(layout.house[2]), variant: 1 },
    ]
    for (const action of attempts.slice(0, 2)) expect(() => dispatch(state, action as never)).toThrow('building')
    const richer = rich(state, 8)
    const built = dispatch(richer, attempts[2] as never)
    expect(built.buildings.at(-1)).toMatchObject(plotOf(layout.granary[0]))
  })

  it('migra una partida v3 recolocando los edificios en su plano, conservando ids, niveles y obras', () => {
    const base = advanceYear(addQuarry())
    const old = structuredClone(base)
    // Posiciones libres de la v3: se elegían a mano.
    old.buildings.find(b => b.kind === 'quarry')!.x = 0
    old.buildings.find(b => b.kind === 'quarry')!.z = 2
    old.buildings.find(b => b.kind === 'house')!.z = 2
    old.buildings.find(b => b.kind === 'house')!.x = 2
    old.buildings[0].level = 2
    const withWork = dispatch(old, { kind: 'upgrade', id: old.buildings.find(b => b.kind === 'farm')!.id })
    const migrated = decode(JSON.stringify({ version: 3, state: withWork }))
    expect(migrated.buildings.map(b => [b.id, b.kind, b.level, b.variant])).toEqual(withWork.buildings.map(b => [b.id, b.kind, b.level, b.variant]))
    expect(migrated.works).toEqual(withWork.works)
    expect(migrated.buildings.find(b => b.kind === 'quarry')).toMatchObject(plotOf(layout.quarry[0]))
    const houses = migrated.buildings.filter(b => b.kind === 'house')
    expect(houses).toMatchObject([plotOf(layout.house[0])])
    expect(JSON.parse(encode(migrated)).version).toBe(5)
  })

  it('migra una partida v4 llevando cada casilla de la cuadrícula al solar del mismo número', () => {
    let state = startGame(7)
    state.buildings[0].level = 5
    state.districts = ['palatine', 'forum']
    // La v4 admitía varias copias: aquí hay 3 casas, 2 granjas, 2 aserraderos y 2 graneros (las copias se funden al cargar).
    state = withBuildings(state, 'house', 'house', 'farm', 'quarry', 'granary', 'granary', 'sawmill')
    // Así guardaba la v4 cada edificio: distrito y casilla de la cuadrícula, en el orden de construcción de su tipo.
    const grid: Record<string, [string, number, number][]> = {
      forum: [['palatine', 1, 1]], wall: [['palatine', 1, 3]],
      house: [['palatine', 0, 0], ['palatine', 0, 1], ['palatine', 0, 2], ['palatine', 0, 3]],
      farm: [['palatine', 3, 0], ['palatine', 3, 3]], sawmill: [['palatine', 3, 2], ['forum', 0, 0]],
      quarry: [['palatine', 3, 1]], granary: [['palatine', 2, 3], ['forum', 2, 0]],
    }
    const seen: Record<string, number> = {}
    const v4 = structuredClone(state)
    for (const b of v4.buildings) {
      const n = seen[b.kind] = (seen[b.kind] ?? -1) + 1
      const [district, x, z] = grid[b.kind][n]
      Object.assign(b, { district, x, z })
    }
    v4.districts = ['palatine', 'forum']
    const migrated = decode(JSON.stringify({ version: 4, state: v4 }))
    // Casilla -> solar del mismo número y después una sola copia por tipo: la del primer solar, con su id.
    for (const b of migrated.buildings) expect(b, b.kind).toMatchObject(plotOf(layout[b.kind][0]))
    const firstOf = (kind: BuildingKind) => v4.buildings.find(b => b.kind === kind)!.id
    expect(migrated.buildings.map(b => [b.id, b.kind])).toEqual(v4.buildings.filter(b => b.id === firstOf(b.kind)).map(b => [b.id, b.kind]))
    // Si la copia del primer solar ya no existe (se derribó), el edificio que queda conserva su solar (aquí el segundo).
    const second = structuredClone(v4)
    second.buildings = second.buildings.filter(b => !(b.kind === 'house' && b.id !== second.buildings.filter(h => h.kind === 'house')[1].id))
    expect(decode(JSON.stringify({ version: 4, state: second })).buildings.find(b => b.kind === 'house')).toMatchObject(plotOf(layout.house[1]))
    expect(() => decode(JSON.stringify({ version: 5, state: v4 }))).toThrow('invalidSave')
  })
})

describe('edificios de la segunda ola', () => {
  const second: BuildingKind[] = ['barracks', 'stables', 'smithy', 'market', 'curia', 'academy', 'library', 'temple', 'statue', 'port', 'baths', 'aqueduct']
  const rich = (state: State, year = -753): State => ({ ...state, year, stock: { wheat: 400, wood: 800, stone: 800, iron: 500, coins: 2000 } })
  const upTo = (state: State, forum: number): State => { const n = structuredClone(state); n.buildings[0].level = forum; return n }

  it('cada tipo tiene datos, texto, solares y una línea de «qué abre»', () => {
    for (const kind of second) {
      expect(buildingData[kind], kind).toBeDefined()
      expect(buildingText[kind][0], kind).toBeTruthy()
      expect(unlockText[kind], kind).toBeTruthy()
      expect(layout[kind].length, kind).toBeGreaterThan(0)
      expect(buildingGroups).toContain(buildingData[kind].group)
    }
    // El puerto solo se puede levantar en Ostia.
    expect(layout.port.every(slot => slot.district === 'ostia')).toBe(true)
  })

  it('hasBuilding / buildingLevel solo cuentan edificios terminados', () => {
    const state = startGame(1)
    expect(hasBuilding(state, 'academy')).toBe(false)
    expect(buildingLevel(state, 'forum')).toBe(1)
    expect(hasBuilding(withBuildings(state, ['academy', 0]), 'academy')).toBe(false)
    const built = withBuildings(state, ['academy', 3])
    expect(hasBuilding(built, 'academy')).toBe(true)
    expect(hasBuilding(built, 'academy', 3)).toBe(true)
    expect(hasBuilding(built, 'academy', 4)).toBe(false)
  })

  it('las épocas, los edificios previos y el Foro bloquean la obra', () => {
    const state = upTo(rich(startGame(1)), 8)
    expect(workError(state, 'barracks', 1)).toBeUndefined()
    expect(workError(state, 'smithy', 1)).toBe('era') // época 1 (509 a. C.)
    expect(workError({ ...state, year: -500 }, 'smithy', 1)).toBe('needs') // pide Cuartel
    expect(workError({ ...withBuildings(state, 'barracks'), year: -500 }, 'smithy', 1)).toBeUndefined()
    expect(workError(state, 'stables', 1)).toBe('needs') // pide Cuartel nivel 2
    expect(workError(withBuildings(state, ['barracks', 2]), 'stables', 1)).toBeUndefined()
    expect(workError({ ...state, year: -200 }, 'library', 1)).toBe('needs') // pide Academia nivel 2
    expect(gate({ ...state, year: -200 }, 'library').needs).toEqual([{ kind: 'academy', level: 2, met: false }])
    expect(workError(upTo(rich(startGame(1), -200), 3), 'aqueduct', 1)).toBe('forum') // pide Foro 4
    expect(workError({ ...upTo(rich(startGame(1), -200), 4), districts: districts.map(d => d.id) }, 'aqueduct', 1)).toBeUndefined()
    expect(workError(upTo(rich(startGame(1), 0), 8), 'baths', 1)).toBe('needs')
    expect(workError(upTo(rich(startGame(1), -753), 8), 'baths', 1)).toBe('era')
  })

  it('el Puerto solo existe en Ostia: pide barrio abierto y Mercado', () => {
    const state = upTo(rich(startGame(1)), 8)
    expect(workError(state, 'port', 1)).toBe('era')
    state.year = -509
    expect(workError(state, 'port', 1)).toBe('needs')
    const market = withBuildings(state, 'market')
    expect(workError(market, 'port', 1)).toBe('districtLocked')
    expect(workError({ ...market, districts: districts.map(d => d.id) }, 'port', 1)).toBeUndefined()
  })

  it('construir un edificio nuevo ocupa su solar reservado', () => {
    const state = upTo(rich(startGame(1)), 4)
    const next = dispatch(state, { kind: 'build', building: 'barracks' })
    expect(next.buildings.at(-1)).toMatchObject({ kind: 'barracks', level: 0, ...plotOf(layout.barracks[0]) })
    expect(next.works).toHaveLength(1)
  })

  it('la Estatua del héroe fija cuántos héroes caben en servicio', () => {
    expect(heroCap(startGame(1))).toBe(0)
    expect(heroCap(withBuildings(startGame(1), ['statue', 1]))).toBe(1)
    expect(heroCap(withBuildings(startGame(1), ['statue', 2]))).toBe(1)
    expect(heroCap(withBuildings(startGame(1), ['statue', 3]))).toBe(2)
    expect(heroCap(withBuildings(startGame(1), ['statue', 5]))).toBe(3)
  })

  it('los efectos aumentan más despacio tras el umbral de cada tipo', () => {
    expect(buildingMods(startGame(1))).toEqual({})
    const state = withBuildings(startGame(1), ['temple', 3], ['curia', 2])
    const mods = buildingMods(state)
    expect(mods.happiness).toBeCloseTo(0.8 * 3, 5)
    expect(mods.influence).toBeCloseTo(0.4 * 2, 5)
    expect(buildingMods(withBuildings(startGame(1), ['temple', 25])).happiness).toBeCloseTo(0.8 * 20.5, 5)
    expect(buildingMods(withBuildings(startGame(1), ['curia', 25])).influence).toBeCloseTo(0.4 * 11.5, 5)
  })

  it('las partidas v5 sin edificios nuevos cargan igual y las nuevas se guardan y recuperan', () => {
    const old = startGame(9)
    expect(decode(JSON.stringify({ version: 5, state: old })).buildings).toEqual(old.buildings)
    const modern = withBuildings(old, ['barracks', 2], ['academy', 1])
    modern.districts.push('forum')
    modern.buildings.find(b => b.kind === 'forum')!.level = 2
    const back = decode(encode(modern))
    expect(back.buildings.map(b => [b.kind, b.level])).toEqual(modern.buildings.map(b => [b.kind, b.level]))
  })

  it('la lista de obras muestra todos los edificios en una lista y explica qué abre cada uno', () => {
    const html = catalog(upTo(rich(startGame(1)), 8))
    expect(html).not.toContain('data-group=')
    for (const kind of second) expect(html, kind).toContain(`data-kind="${kind}"`)
    expect(html).toContain(unlockText.statue)
    // Bloqueado por época y por requisito, con el motivo a la vista.
    expect(html).toMatch(/Época: República temprana/)
    expect(html).toMatch(/Cuartel 2/)
    expect(html).toMatch(/Falta: Cuartel, nivel 2/)
    expect(html).not.toContain('data-action="build" data-value="smithy"')
    expect(html).toContain('data-action="build" data-value="barracks"')
  })
})
