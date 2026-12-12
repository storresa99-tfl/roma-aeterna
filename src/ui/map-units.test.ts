import { resolveArmyYear, upkeep, type ArmyState } from '../game/army'
import { describe, expect, it } from 'vitest'
import '../systems'
import { regionIds, type RegionId } from '../game/contracts'
import { borders } from '../data/geo-borders'
import { mapSize } from '../data/geo-proj'
import { regions } from '../data/regions'
import { startGame } from '../game/city'
import { initWorld, type ForeignArmy } from '../game/world'
import { withSlice } from '../systems/registry'
import { mapUnitSnapshot, sendForce, worldOf } from '../systems/world'
import { arrange, militaryColor, ordersLabel, regionShade, regionSheet, unitSheet, unitsOf, type MapData } from './map-view'

const army = (id: string, location: RegionId, orders = 'stay') => ({ id, name: `Legión ${id}`, units: { veteranManiple: 20 }, morale: 70, location, orders, campaignYears: 0 })
const foe = (id: number, at: RegionId, extra: Partial<ForeignArmy> = {}): ForeignArmy =>
  ({ id, faction: 'carthage', strength: 150, at, target: null, path: [], origin: at, since: -300, siege: 0, event: false, ...extra })
/** Mundo del año −270 con varias regiones de Roma y fuerzas propias y enemigas repartidas. */
function scenario() {
  let state = structuredClone(startGame(1))
  state.year = -270
  const world = initWorld(-270)
  for (const id of ['latium', 'sabina', 'etruria', 'campania'] as const) world.regions[id] = { ...world.regions[id], owner: 'rome', status: 'province' }
  world.armies = [foe(1, 'sicilia', { target: 'campania', path: ['campania'] }), foe(2, 'etruria', { target: 'etruria', siege: 2 })]
  state = { ...state, systems: { ...state.systems, world } }
  const slice = { version: 1 as const, garrison: {}, queue: [], nextId: 9, armies: [army('a1', 'roma'), army('a2', 'latium', 'siege')], fleets: [army('f1', 'campania')] }
  return withSlice(state, 'army', slice)
}
const dataOf = (state: ReturnType<typeof scenario>): MapData => ({
  year: state.year, era: 2, world: worldOf(state),
  armies: [{ id: 'a1', at: 'roma', strength: 100, label: 'Legión a1', orders: 'stay' }, { id: 'a2', at: 'latium', strength: 80, label: 'Legión a2', orders: 'siege' }],
  fleetForces: [{ id: 'f1', at: 'campania', strength: 40, label: 'Clasis' }],
})

describe('territorios del mapa (geo-borders)', () => {
  it('cada región tiene relleno, frontera y vector hacia el mar', () => {
    for (const id of regionIds) {
      const b = borders[id]
      expect(b, id).toBeDefined()
      expect(b.d.startsWith('M'), id).toBe(true)
      expect(b.d.endsWith('Z'), id).toBe(true)
      expect(b.area, id).toBeGreaterThan(20)
      expect(Math.hypot(b.sea[0], b.sea[1]), id).toBeGreaterThan(0.9)
    }
  })
  it('la escala es histórica: Veyes y Roma son pequeñas; Etruria, Cisalpina y la Galia, grandes', () => {
    const a = (id: RegionId) => borders[id].area
    expect(a('roma')).toBeLessThan(a('latium'))
    expect(a('veii')).toBeLessThan(a('etruria') / 2)
    expect(a('etruria')).toBeLessThan(a('cisalpina'))
    expect(a('cisalpina')).toBeLessThan(a('gallia'))
  })
  it('los trazados caben en el lienzo', () => {
    for (const id of regionIds) {
      const nums = borders[id].d.match(/-?\d*\.?\d+/g)!.map(Number)
      for (let i = 0; i < nums.length; i += 2) {
        expect(nums[i], id).toBeGreaterThan(-5)
        expect(nums[i], id).toBeLessThan(mapSize.w + 5)
        expect(nums[i + 1], id).toBeGreaterThan(-5)
        expect(nums[i + 1], id).toBeLessThan(mapSize.h + 5)
      }
    }
  })
  it('regiones vecinas (Etruria y Veyes) traen trazado de frontera común', () => {
    expect(borders.etruria.b.length).toBeGreaterThan(40)
    expect(borders.veii.b.length).toBeGreaterThan(40)
    expect(regions.veii.land).toContain('etruria')
  })
})

describe('fichas de ejércitos y flotas', () => {
  it('reúne propias, flotas y enemigas con su claves y dueños', () => {
    const state = scenario()
    const units = unitsOf(dataOf(state))
    expect(units.map(u => u.key).sort()).toEqual(['a:a1', 'a:a2', 'f:1', 'f:2', 's:f1'])
    expect(units.find(u => u.key === 'a:a2')!.siege).toBe(true)
    expect(units.find(u => u.key === 'f:2')).toMatchObject({ kind: 'foe', siege: true, faction: 'carthage' })
  })
  it('coloca las propias a la izquierda, las enemigas a la derecha y las flotas hacia el mar; más de tres se agrupan', () => {
    const state = scenario()
    const { placed } = arrange(unitsOf(dataOf(state)))
    expect(placed.find(u => u.key === 'a:a1')!.dx).toBeLessThan(0)
    expect(placed.find(u => u.key === 'f:2')!.dx).toBeGreaterThan(0)
    const crowd = [...Array(5)].map((_, i) => ({ key: `a:x${i}`, kind: 'army' as const, id: `x${i}`, at: 'roma' as RegionId, name: 'x', strength: 1, siege: false, target: null }))
    const grouped = arrange(crowd).placed
    expect(grouped).toHaveLength(3)
    expect(grouped.at(-1)!.more).toBe(2)
  })
  it('las fichas de otra época no aparecen y la instantánea usa las mismas claves', () => {
    const state = scenario()
    expect(unitsOf({ ...dataOf(state), era: 0 }).some(u => u.at === 'sicilia')).toBe(false)
    expect(Object.keys(mapUnitSnapshot(state)).sort()).toEqual(['a:a1', 'a:a2', 'f:1', 'f:2', 's:f1'])
    expect(mapUnitSnapshot(state)['f:1']).toBe('sicilia')
  })
  it('las fichas de la ficha muestran fuerza propia, general y estimación enemiga', () => {
    const state = scenario()
    const data = dataOf(state)
    const units = unitsOf(data)
    const mine = unitSheet(data, units.find(u => u.key === 'a:a1')!)
    expect(mine).toContain('Legión a1')
    expect(mine).toContain('data-action="map-pick"')
    expect(mine).toContain('data-action="map-force"')
    const enemy = unitSheet(data, units.find(u => u.key === 'f:2')!)
    expect(enemy).toContain('Ejército enemigo')
    expect(enemy).toContain('Asedia')
    expect(enemy).toContain('data-action="map-threat"')
  })
  it('la ficha de región ofrece enviar fuerzas propias y, al elegir destino, el botón de la fuerza elegida', () => {
    const state = scenario()
    const data = dataOf(state)
    const units = unitsOf(data)
    expect(regionSheet(data, 'sabina')).toContain('data-action="map-send"')
    const moving = units.find(u => u.key === 'a:a1')!
    const sheet = regionSheet(data, 'sabina', moving)
    expect(sheet).toContain('Mover Legión a1 aquí')
    expect(sheet.match(/data-action="map-send"/g)).toHaveLength(1)
    expect(regionSheet(data, 'samnium', moving)).toContain('Atacar con Legión a1')
  })
})

describe('ficha del mapa: coherencia de textos y tamaños', () => {
  it('un solo verbo por caso: mover a una región propia, atacar a una ajena (también en la lista sin fuerza elegida)', () => {
    const data = dataOf(scenario())
    const list = regionSheet(data, 'sabina')
    expect(list).toContain('Mover Legión a1 aquí')
    expect(list).not.toMatch(/Enviar|Llevar/)
    const foreign = regionSheet(data, 'samnium')
    expect(foreign).toContain('Atacar con Legión a1')
    expect(foreign).not.toMatch(/Enviar|Llevar|Mover/)
  })
  it('la ficha de región es compacta: «Detalles» va en la cabecera y no hay barra de acciones vacía', () => {
    const data = dataOf(scenario())
    const sheet = regionSheet(data, 'sabina')
    expect(sheet).toMatch(/<header class="map-card-head">[^]*data-action="map-info"[^]*<\/header>/)
    expect(sheet).toContain('data-action="map-fold"')
    expect(sheet.match(/data-action="map-send"/g)!.length).toBeLessThanOrEqual(2)
  })
  it('una fuerza quieta fuera de territorio romano está «Acampada», no «En guarnición»', () => {
    const data = dataOf(scenario())
    const inRome = unitsOf(data).find(u => u.key === 'a:a1')!
    expect(ordersLabel(data, inRome)).toBe('En guarnición')
    const outside = { ...inRome, at: 'samnium' as RegionId }
    expect(ordersLabel(data, outside)).toBe('Acampado')
    expect(ordersLabel(data, { ...outside, orders: 'march' })).toBe('En marcha')
    expect(ordersLabel(data, { ...outside, siege: true })).toBe('En asedio')
  })
  it('la fuerza de la región lleva etiqueta y unidad (no solo «1750–2350»)', () => {
    const sheet = regionSheet(dataOf(scenario()), 'samnium')
    expect(sheet).toContain('Defensa')
    expect(sheet).toMatch(/<small>puntos de fuerza<\/small>/)
    expect(regionSheet(dataOf(scenario()), 'sabina')).toContain('Estado')
  })
  it('la capa militar usa un color propio, distinto del rojo de Roma y del de guerra', () => {
    const data = { ...dataOf(scenario()), layer: 'military' as const }
    expect(regionShade(data, 'etruria')).toBe(militaryColor)
    expect(militaryColor).not.toBe('#a3262a')
    expect(militaryColor).not.toBe('#9e272c')
  })
  it('las fichas contiguas quedan a ≥ 32 px de distancia con la escala mínima (--us 1,2)', () => {
    const crowd = [...Array(3)].map((_, i) => ({ key: `a:x${i}`, kind: 'army' as const, id: `x${i}`, at: 'roma' as RegionId, name: 'x', strength: 1, siege: false, target: null }))
    const { placed } = arrange(crowd)
    for (let i = 1; i < placed.length; i++) expect(Math.abs(placed[i].dx - placed[i - 1].dx) * 1.2).toBeGreaterThanOrEqual(32)
  })
})

describe('mover fuerzas desde el mapa', () => {
  it('un ejército recibe una orden y llega después de avanzar el año', () => {
    const state = scenario()
    const sent = sendForce(state, 'a1', 'latium')
    if ('error' in sent) throw new Error(sent.error)
    const slice = sent.state.systems.army as ArmyState
    const force = slice.armies.find(a => a.id === 'a1')!
    expect(force).toMatchObject({ location: 'roma', orders: 'march', target: 'latium' })
    expect(sent.years).toBe(1)
    const result = resolveArmyYear({ state: sent.state, era: 0, year: state.year, mods: {}, roll: () => 0.5 }, slice)
    expect(result.slice.armies.find(a => a.id === 'a1')).toMatchObject({ location: 'latium', orders: 'stay' })
    expect(upkeep(slice).wheat).toBeGreaterThan(upkeep(state.systems.army as ArmyState).wheat)
  })
  it('rechaza destinos que no son tuyos, el mismo sitio, fuerzas inexistentes y caminos ajenos', () => {
    const state = scenario()
    expect(sendForce(state, 'a1', 'samnium')).toHaveProperty('error')
    expect(sendForce(state, 'a2', 'latium')).toHaveProperty('error')
    expect(sendForce(state, 'zz', 'latium')).toHaveProperty('error')
    const far = { ...state, systems: { ...state.systems, world: { ...worldOf(state), regions: { ...worldOf(state).regions, sabina: { ...worldOf(state).regions.sabina, owner: 'free' as const } } } } }
    // Roma → Etruria pasa por Veyes (ajena): el camino no es seguro
    expect(sendForce(far, 'a1', 'etruria')).toHaveProperty('error')
  })
  it('una flota solo fondea en regiones tuyas con costa', () => {
    const state = scenario()
    expect('error' in sendForce(state, 'f1', 'sabina')).toBe(true)
    const ok = sendForce(state, 'f1', 'latium')
    expect('state' in ok).toBe(true)
  })
})
