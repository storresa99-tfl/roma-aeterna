import * as T from 'three'
import { describe, expect, it } from 'vitest'
import { buildings, type BuildingKind } from '../data/buildings'
import type { Building } from '../game/types'
import { model, modelGrowth, modelTriangles } from './models'
import type { EraId } from './models/palette'
import { monumentTriangles, monuments } from './monuments'
import { rampartPiece } from './models/rampart'

const kinds = Object.keys(buildings) as BuildingKind[]
const eras: EraId[] = [0, 1, 2, 3, 4, 5, 6]
const site = (kind: BuildingKind, level: number, variant: 0 | 1 | 2 = 0): Building => ({ id: 1, kind, level, variant, district: 'palatine', x: 0, z: 0 })

describe('building models by era', () => {
  // The Forum is the one two-by-two landmark and already needed ~3.2k before the eras (basilica and arch add little).
  // In the Late Empire (era 6) it gains a second basilica and honorific columns (~4.3k): a single building, so the cap is raised for it only.
  it('stay within the triangle budget for every kind, era and level', () => {
    const over: string[] = []
    for (const kind of kinds) for (const era of eras) for (const level of [0, 1, 5, 6, 10, 11, 15, 16, 20, 21, 25]) for (const variant of [0, 1, 2] as const) {
      if (kind === 'wall' && level > 0) continue // the wall is drawn by wall-ring.ts
      const n = modelTriangles(site(kind, level, variant), era)
      if (n > (kind === 'forum' ? (era >= 6 ? 4500 : 3400) : 3000)) over.push(`${kind} era ${era} level ${level} v${variant}: ${n}`)
      if (kind !== 'wall' || level === 0) expect(n, `${kind} ${era} ${level}`).toBeGreaterThan(50)
    }
    expect(over).toEqual([])
  }, 60_000)
  it('grow with the eras: houses, forum and granary change shape from era to era', () => {
    const shape = (kind: BuildingKind, level: number, era: EraId) => modelTriangles(site(kind, level), era)
    // hut -> domus -> insula: different models, so different triangle counts at the same level
    expect(new Set([0, 2, 4].map(e => shape('house', 1, e as EraId))).size).toBe(3)
    // basilica and arch only from the late Republic / Empire
    expect(shape('forum', 10, 3)).toBeGreaterThan(shape('forum', 10, 2))
    expect(shape('forum', 10, 4)).toBeGreaterThan(shape('forum', 10, 3))
    // wooden granary -> masonry horreum
    expect(shape('granary', 1, 2)).not.toBe(shape('granary', 1, 1))
  })
  it('the Late Empire (era 6) differs from the 3rd-century crisis (era 5): taller insulae, a second basilica, a taller brick wall', () => {
    const shape = (kind: BuildingKind, level: number, era: EraId) => modelTriangles(site(kind, level), era)
    expect(shape('house', 1, 6)).toBeGreaterThan(shape('house', 1, 5))
    expect(shape('forum', 10, 6)).toBeGreaterThan(shape('forum', 10, 5))
    expect(shape('forum', 10, 5)).toBeGreaterThan(shape('forum', 10, 4))
    for (const name of ['run', 'tower', 'gate'] as const) {
      const height = (era: EraId) => new T.Box3().setFromObject(rampartPiece(name, era, 1).group).max.y
      expect(height(5), name).toBeGreaterThan(height(4))
      expect(height(6), name).toBeGreaterThan(height(5))
    }
  })
  it('encadena 25 alturas distintas y mantiene la huella dentro del crecimiento previsto', () => {
    const heights = Array.from({ length: 25 }, (_, i) => modelGrowth(i + 1)[1])
    expect(heights.every((height, i) => i === 0 || height > heights[i - 1])).toBe(true)
    for (const kind of kinds.filter(kind => kind !== 'wall')) {
      const current = model(site(kind, 25), 6)
      const [width, height] = modelGrowth(25)
      expect(current.scale).toMatchObject({ x: width, y: height, z: width })
      expect(width).toBeLessThan(1.09)
    }
  })
  it('every landmark stays within the budget', () => {
    for (const m of monuments) for (const era of eras) expect(monumentTriangles(m.id, era), `${m.id} ${era}`).toBeLessThanOrEqual(3000)
  })
})
