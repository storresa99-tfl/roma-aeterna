import * as T from 'three'
import { describe, expect, it } from 'vitest'
import { bridgeHeight, bridgeLane, deckTop, makeBridge, stoneFrom } from './bridge'
import { waterLevel } from './river'

describe('el puente (Pons Sublicius)', () => {
  const box = (era: 0 | 3) => {
    const group = makeBridge(era)
    const bounds = new T.Box3().setFromObject(group)
    let triangles = 0
    group.traverse(o => { if (o instanceof T.Mesh) triangles += o.geometry.attributes.position.count / 3 })
    return { group, bounds, triangles }
  }

  it('se construye de madera en las primeras eras y de piedra después, siempre sobre el cauce', () => {
    const [x0, x1] = [bridgeLane.points[0][0], bridgeLane.points.at(-1)![0]]
    for (const era of [0, 3] as const) {
      const { group, bounds, triangles } = box(era)
      expect(group.children.length, `era ${era} mallas`).toBeGreaterThan(0)
      expect(triangles).toBeGreaterThan(200)
      for (const v of [bounds.min, bounds.max]) expect([v.x, v.y, v.z].every(Number.isFinite)).toBe(true)
      // Cubre el tramo entre las dos orillas y no se sale de él más que el ancho de la calzada.
      expect(bounds.min.x).toBeGreaterThan(Math.min(x0, x1) - 3)
      expect(bounds.max.x).toBeLessThan(Math.max(x0, x1) + 3)
      expect(bounds.max.y).toBeGreaterThan(waterLevel + 0.5)
      expect(bounds.min.y).toBeLessThan(waterLevel)
    }
    expect(stoneFrom).toBe(2)
    expect(box(3).bounds.max.y).toBeGreaterThan(box(0).bounds.max.y)
  })

  it('la calzada sube sobre el agua y los paseantes toman su altura solo encima del puente', () => {
    for (const era of [0, 3] as const) {
      expect(deckTop(0.5, era)).toBeGreaterThan(deckTop(0, era) + 0.5)
      expect(deckTop(0.5, era)).toBeGreaterThan(waterLevel + 1)
    }
    const mid = bridgeLane.points[2]
    expect(bridgeHeight(mid[0], mid[1], 0)).toBeGreaterThan(waterLevel + 1)
    expect(bridgeHeight(mid[0], mid[1] + 6, 0)).toBeUndefined()
    expect(bridgeHeight(0, 0, 3)).toBeUndefined()
  })
})
