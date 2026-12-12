// Un solo edificio por tipo (11/12/2026): reglas, equivalencia de capacidad y migración de partidas con varias copias.
import { describe, expect, it } from 'vitest'
import '../systems'
import { buildings, copiesAt, costFactor, levelUnits, type BuildingKind } from '../data/buildings'
import { layout } from '../data/layout'
import { rules } from '../data/rules'
import { buildingMaintenance, cost, dispatch, forumLevel, startGame, storageCaps, workError } from './city'
import { catalog } from '../ui/panels'
import { decode, encode } from './save'
import { mergedLevel } from './single-building'
import { withBuildings } from './test-state'
import { economy } from './year'
import type { State } from './types'

const scaled = (Object.keys(buildings) as BuildingKind[]).filter(k => buildings[k].scale)
/** Copias que permitía la regla anterior con el Foro a nivel `f` (base + f / divisor). */
const oldCopies: Partial<Record<BuildingKind, readonly [number, number]>> = { house: [3, 2], farm: [1, 3], sawmill: [1, 4], quarry: [1, 4], granary: [1, 5] }
const old = (kind: BuildingKind, f: number) => oldCopies[kind]![0] + Math.floor(f / oldCopies[kind]![1])

/** Partida con las copias que habría tenido una v5 anterior: 3 casas (niveles 1, 3, 2) y 2 granjas (niveles 1, 4). */
function legacy(): State {
  const state = withBuildings(startGame(7), ['house', 3], ['house', 2], ['farm', 4])
  state.buildings.find(b => b.kind === 'forum')!.level = 4
  state.stock = { wheat: 300, wood: 600, stone: 500, iron: 0, coins: 800 }
  return state
}

describe('un solo edificio por tipo: reglas', () => {
  it('ningún tipo tiene dos instancias al fundar la ciudad y construir otro del mismo tipo da «built»', () => {
    const state = startGame(3)
    for (const kind of Object.keys(buildings) as BuildingKind[]) expect(state.buildings.filter(b => b.kind === kind).length).toBeLessThanOrEqual(1)
    state.stock = storageCaps(state)
    for (const kind of ['house', 'farm', 'sawmill', 'wall'] as const) {
      expect(workError(state, kind, 1), kind).toBe('built')
      expect(() => dispatch(state, { kind: 'build', building: kind })).toThrow('built')
    }
  })
  it('la lista de obras y la ficha no ofrecen «Construir otro» ni cuentan edificios', () => {
    const state = startGame(3)
    state.stock = storageCaps(state)
    expect(catalog(state)).not.toMatch(/Construir otro|edificios · niveles| de 3\b/)
  })
  it('el rendimiento por nivel sube más que lineal y el nivel 1 coincide con el de antes', () => {
    expect(levelUnits('farm', 1)).toBe(1)
    expect(levelUnits('house', 1)).toBe(2) // las dos casas de la fundación
    for (const kind of scaled) for (let level = 2; level <= rules.buildingLevelLimit; level++) {
      expect(levelUnits(kind, level), `${kind} ${level}`).toBeGreaterThan(levelUnits(kind, level - 1) + 1 - 1e-9)
    }
  })
  it('a nivel máximo un solo edificio cubre lo que daban las copias con el Foro al máximo (casa: ≥ 90 %)', () => {
    const top = rules.buildingLevelLimit
    for (const kind of scaled) {
      const before = old(kind, top) * top
      const after = levelUnits(kind, top)
      expect(after / before, kind).toBeGreaterThanOrEqual(kind === 'house' ? 0.9 : 0.99)
    }
  })
  it('con el Foro a niveles intermedios rinde como las copias de entonces (±30 %), con todas a nivel del Foro', () => {
    for (const kind of scaled) for (const f of [6, 10, 14, 18, 22]) {
      const ratio = levelUnits(kind, f) / (old(kind, f) * f)
      expect(ratio, `${kind} Foro ${f}`).toBeGreaterThan(0.7)
      expect(ratio, `${kind} Foro ${f}`).toBeLessThan(1.3)
    }
  })
  it('producción, vivienda, almacén y puestos de trabajo salen de la misma curva', () => {
    const state = startGame(1)
    const house = state.buildings.find(b => b.kind === 'house')!
    expect(economy(state).housing).toBe(buildings.house.housing! * 2)
    house.level = 10
    expect(economy(state).housing).toBe(Math.round(buildings.house.housing! * levelUnits('house', 10)))
    const farm = state.buildings.find(b => b.kind === 'farm')!
    farm.level = 7
    expect(economy(state).jobs).toBeCloseTo(buildings.sawmill.output!.workers + buildings.farm.output!.workers * levelUnits('farm', 7), 6)
  })
  it('costes y mantenimiento escalan con las copias equivalentes; el coste se frena para caber en el almacén', () => {
    expect(cost('house', 1).wood).toBe(Math.round(27 * costFactor('house', 1)))
    expect(buildingMaintenance('house', 10)).toBe(Math.round(1 * 10 ** rules.maintenanceExponent * copiesAt('house', 10)))
    for (const kind of scaled) for (let level = 1; level <= rules.buildingLevelLimit; level++) {
      const state = startGame(1)
      state.buildings.find(b => b.kind === 'forum')!.level = level
      const caps = storageCaps(state)
      const price = cost(kind, level, state)
      expect(price.wood, `${kind} ${level} madera`).toBeLessThan(caps.wood * 0.9)
      expect(price.stone, `${kind} ${level} piedra`).toBeLessThan(caps.stone * 0.9)
      expect(forumLevel(state)).toBe(level)
    }
  })
  it('la partida nueva tiene vivienda para la población inicial y trigo para comer', () => {
    const state = startGame(1)
    const eco = economy(state)
    expect(eco.housing).toBeGreaterThanOrEqual(state.people)
    expect(eco.gross.wheat).toBeGreaterThan(eco.grain)
  })
})

describe('migración: varias copias de una partida antigua se funden en una', () => {
  it('fórmula: nivel más bajo cuya capacidad iguala la suma de niveles de las copias', () => {
    expect(mergedLevel('house', [5])).toBe(5)
    for (const kind of scaled) for (const levels of [[1, 1], [1, 3, 2], [4, 4, 4, 4], [10, 9, 12, 8, 11], [25, 25, 25]]) {
      const level = mergedLevel(kind, levels)
      const need = levels.reduce((n, l) => n + l, 0)
      if (level < rules.buildingLevelLimit) {
        expect(levelUnits(kind, level), `${kind} ${levels}`).toBeGreaterThanOrEqual(need)
        if (level > 1) expect(levelUnits(kind, level - 1), `${kind} ${levels} (mínimo)`).toBeLessThan(need)
      }
    }
    // Efecto por nivel (templo): dos copias de nivel 10 y 6 dan 16 niveles de efecto -> un templo de nivel 16.
    expect(mergedLevel('temple', [10, 6])).toBe(16)
    expect(mergedLevel('temple', [10, 10])).toBe(20)
    expect(mergedLevel('temple', [3, 2])).toBe(5)
  })

  it('3 casas y 2 granjas (v5) cargan como 1 casa y 1 granja con capacidad igual o mayor y en su solar fijo', () => {
    const before = legacy()
    expect(before.buildings.filter(b => b.kind === 'house')).toHaveLength(3)
    expect(before.buildings.filter(b => b.kind === 'farm')).toHaveLength(2)
    const oldHousing = 180 * (1 + 3 + 2)
    const oldWheat = 235 * (1 + 4)
    const first = (kind: BuildingKind) => before.buildings.filter(b => b.kind === kind).sort((a, b) => layout[kind].findIndex(s => s.x === a.x && s.z === a.z) - layout[kind].findIndex(s => s.x === b.x && s.z === b.z))[0]
    const houseKeeper = first('house')
    const farmKeeper = first('farm')
    const after = decode(encode(before))
    const houses = after.buildings.filter(b => b.kind === 'house')
    const farms = after.buildings.filter(b => b.kind === 'farm')
    expect(houses).toHaveLength(1)
    expect(farms).toHaveLength(1)
    // Conserva id, posición y variante del edificio del primer solar.
    expect(houses[0]).toMatchObject({ id: houseKeeper.id, district: houseKeeper.district, x: houseKeeper.x, z: houseKeeper.z, variant: houseKeeper.variant })
    expect(farms[0]).toMatchObject({ id: farmKeeper.id, x: farmKeeper.x, z: farmKeeper.z })
    expect(houses[0].level).toBe(mergedLevel('house', [1, 3, 2]))
    expect(farms[0].level).toBe(mergedLevel('farm', [1, 4]))
    expect(Math.round(buildings.house.housing! * levelUnits('house', houses[0].level))).toBeGreaterThanOrEqual(oldHousing)
    expect(Math.round(buildings.farm.output!.amount * levelUnits('farm', farms[0].level))).toBeGreaterThanOrEqual(oldWheat)
    expect(economy(after).housing).toBeGreaterThanOrEqual(oldHousing)
    // El resto de la ciudad no cambia.
    expect(after.buildings.map(b => b.kind).sort()).toEqual(['farm', 'forum', 'house', 'sawmill', 'wall'])
    expect(after.stock).toEqual(before.stock)
  })

  it('es idempotente: volver a guardar y cargar no cambia nada', () => {
    const once = decode(encode(legacy()))
    expect(decode(encode(once)).buildings).toEqual(once.buildings)
  })

  it('una partida de un solo edificio por tipo (la fundación) se carga tal cual', () => {
    const state = startGame(11)
    expect(decode(encode(state)).buildings).toEqual(state.buildings)
  })

  it('las obras de un tipo fundido se cancelan y se devuelven enteras; las de otros tipos siguen', () => {
    let state = legacy()
    state.buildings.find(b => b.kind === 'forum')!.level = 6
    state.stock = storageCaps(state)
    const farm = state.buildings.find(b => b.kind === 'farm' && b.level === 4)!
    const wall = state.buildings.find(b => b.kind === 'wall')!
    state = dispatch(state, { kind: 'upgrade', id: farm.id })
    state = dispatch(state, { kind: 'upgrade', id: wall.id })
    expect(state.works).toHaveLength(2)
    const refund = state.works.find(w => w.building === farm.id)!.paid!
    const stockBefore = { ...state.stock }
    state.stock = { ...state.stock, wheat: 100, wood: 100, stone: 100, coins: 100 }
    const after = decode(encode(state))
    expect(after.works.map(w => w.building)).toEqual([wall.id])
    expect(after.buildings.filter(b => b.kind === 'farm')).toHaveLength(1)
    expect(after.stock.wood).toBe(100 + refund.wood)
    expect(after.stock.stone).toBe(100 + refund.stone)
    expect(after.stock.coins).toBe(100 + refund.coins)
    expect(stockBefore.wood).toBeGreaterThan(0)
  })

  it('una copia en construcción (nivel 0) se retira y se devuelve lo pagado', () => {
    const state = withBuildings(startGame(2), ['quarry', 2], ['quarry', 0])
    const building = state.buildings.at(-1)!
    const paid = cost('quarry', 1)
    state.works.push({ building: building.id, target: 1, years: 1, paid })
    state.stock = { wheat: 100, wood: 100, stone: 100, iron: 0, coins: 100 }
    const after = decode(encode(state))
    expect(after.buildings.filter(b => b.kind === 'quarry').map(b => b.level)).toEqual([2])
    expect(after.works).toEqual([])
    expect(after.stock.wood).toBe(100 + paid.wood)
    expect(after.stock.coins).toBe(100 + paid.coins)
  })

  it('tras fundir, el edificio vuelve a poder mejorarse con las reglas normales', () => {
    const after = decode(encode(legacy()))
    after.stock = storageCaps(after)
    after.buildings.find(b => b.kind === 'forum')!.level = rules.buildingLevelLimit
    const house = after.buildings.find(b => b.kind === 'house')!
    expect(workError(after, 'house', house.level + 1, house)).toBeUndefined()
    expect(workError(after, 'house', 1)).toBe('built')
  })
})

it('restaura el nivel del Foro en una v5 ya fusionada y reembolsa su obra sustituida', () => {
  const state = startGame(7)
  const forum = state.buildings.find(b => b.kind === 'forum')!
  state.buildings.find(b => b.kind === 'house')!.level = 4
  const paid = cost('forum', 2)
  state.works.push({ building: forum.id, target: 2, paid, years: 1 })
  const restored = decode(encode(state))
  expect(forumLevel(restored)).toBe(4)
  expect(restored.stock.coins).toBe(state.stock.coins + paid.coins)
  expect(restored.works).toEqual([])
  expect(decode(encode(restored)).buildings).toEqual(restored.buildings)
})

it('una casa fusionada por encima del Foro conserva su capacidad y permite continuar las obras', () => {
  const old = legacy()
  old.buildings.find(b => b.kind === 'forum')!.level = 1
  const s = decode(encode(old))
  const house = s.buildings.find(b => b.kind === 'house')!
  expect(house.level).toBe(forumLevel(s))
  expect(workError(s,'house',house.level+1,house)).toBe('forum')
  const built = dispatch(s,{ kind:'build',building:'quarry' })
  expect(decode(encode(built)).works).toHaveLength(1)
  expect(economy(built).housing).toBeGreaterThan(economy(startGame(7)).housing)
})
