import { describe, expect, it } from 'vitest'
import '../systems'
import { keyMods } from '../data/heroes'
import { rules } from '../data/rules'
import { cost, dispatch, startGame } from './city'
import { rebuildCity, restoreProvince } from './hero-city'
import { applyWorldEffects, claimRegion, initWorld, resolveBattle } from './world'
import { advanceYear } from './year'
import { decode, encode } from './save'
import { queueTech, initResearch, type ResearchState } from './research'
import { initialTrade, quoteRoute, type TradeFacts } from './trade'

describe('efectos de héroes y rescate de partidas', () => {
  it('descuenta murallas y acueductos solo mientras están activos sus efectos', () => {
    const state = startGame(5)
    const timed = (key: 'cheapWalls' | 'cheapAqueducts') => ({
      ...state, systems: { ...state.systems, events: { ...state.systems.events as object,
        timed: [{ left: 2, mods: keyMods[key]!(undefined) }] } },
    })
    expect(cost('wall', 2, timed('cheapWalls')).stone).toBe(Math.round(cost('wall', 2).stone / 2))
    expect(cost('aqueduct', 1, timed('cheapAqueducts')).stone).toBe(Math.round(cost('aqueduct', 1).stone * 0.7))
    expect(cost('wall', 2, timed('cheapAqueducts'))).toEqual(cost('wall', 2))
  })

  it('Camilo termina una obra ordinaria ya cobrada sin repetir el coste', () => {
    const state = dispatch(startGame(5), { kind: 'build', building: 'quarry' })
    const repaired = rebuildCity(state).state
    expect(repaired.works).toHaveLength(0)
    expect(repaired.buildings.find(b => b.kind === 'quarry')?.level).toBe(1)
    expect(repaired.stock).toEqual(state.stock)
  })

  it('Aureliano recupera una provincia perdida, nunca un territorio ajeno ni la capital', () => {
    let world = claimRegion(initWorld(-753), 'latium')
    world = applyWorldEffects(world, { spawn: [{ faction: 'sabines', strength: 10, at: 'latium', target: 'latium' }] }, -753)
    world = resolveBattle(world, world.armies[0].id, 'lost')
    expect(world.regions.latium.owner).not.toBe('rome')
    const result = restoreProvince(world).world
    expect(result.regions.latium.owner).toBe('rome')
    expect(result.regions.veii.owner).toBe(world.regions.veii.owner)
    expect(restoreProvince(result).world).toBe(result)
  })

  it('la Vía Apia mejora el rendimiento terrestre y deja intactas las rutas marítimas', () => {
    const slice = initialTrade()
    const facts: TradeFacts = { regions: {}, marketLevel: 1, portLevel: 1, garrison: 0, patrol: 0 }
    const land = { to: 'latium', export: 'wheat', import: 'wine', capacity: 10, kind: 'land' } as const
    const sea = { ...land, kind: 'sea' } as const
    const bonus = keyMods.landRoutes!(undefined)
    expect(quoteRoute(slice, land, facts, bonus).importUnits).toBeGreaterThan(quoteRoute(slice, land, facts).importUnits)
    expect(quoteRoute(slice, land, facts, bonus).risk).toBeLessThan(quoteRoute(slice, land, facts).risk)
    expect(quoteRoute(slice, sea, facts, bonus)).toEqual(quoteRoute(slice, sea, facts))
  })

  it('repara una cola de la v5 y conserva la investigación tras importar y resolver el año', () => {
    const state = startGame(5)
    state.systems.research = queueTech(initResearch(), 'serviusPhalanx', 0)
    const loaded = decode(encode(state))
    expect(loaded.buildings.filter(b => b.kind === 'academy').map(b => b.level)).toEqual([1])
    expect(loaded.nextId).toBe(state.nextId + 1)
    expect(JSON.parse(encode(loaded)).version).toBe(5)
    expect((advanceYear(loaded).systems.research as ResearchState).progress.serviusPhalanx).toBeGreaterThan(0)
    expect(loaded.year).toBe(rules.firstYear)
  })
})
