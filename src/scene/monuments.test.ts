import * as T from 'three'
import { describe, expect, it } from 'vitest'
import { districts } from '../data/districts'
import { lanes } from '../data/lanes'
import { footprintOf, layout } from '../data/layout'
import { monuments, visibleMonuments } from './monuments'

const slots = Object.entries(layout).flatMap(([kind, list]) => list.map(s => ({ kind, x: s.x, z: s.z, r: footprintOf(kind as never, s) })))
const lanePoints = lanes.flatMap(l => new T.SplineCurve(l.points.map(([x, z]) => new T.Vector2(x, z))).getSpacedPoints(60).map(p => ({ id: l.id, x: p.x, z: p.y, half: l.width / 2 })))

describe('landmarks', () => {
  it('do not overlap any building slot or road', () => {
    for (const m of monuments) {
      const ca = Math.cos(-m.rot)
      const sa = Math.sin(-m.rot)
      for (let i = -4; i <= 4; i++) {
        // the long axis of the circus runs along the model's x, turned by `rot`
        const px = m.x + ca * m.half * i / 4
        const pz = m.z + sa * m.half * i / 4
        for (const s of slots) expect(Math.hypot(px - s.x, pz - s.z) - s.r - m.radius, `${m.id} vs ${s.kind} at ${s.x},${s.z}`).toBeGreaterThan(-0.25)
        for (const p of lanePoints) expect(Math.hypot(px - p.x, pz - p.z) - p.half - m.radius, `${m.id} vs lane ${p.id}`).toBeGreaterThan(-0.25)
      }
    }
  })
  it('appear with their district, their date and the Forum', () => {
    const all = districts.map(d => d.id)
    expect(visibleMonuments(-700, all, 20)).toEqual([])
    expect(visibleMonuments(-400, all, 6).map(m => m.id)).toEqual(['jupiter', 'circus'])
    expect(visibleMonuments(-400, ['palatine', 'aventine'], 6).map(m => m.id)).toEqual(['circus'])
    expect(visibleMonuments(100, all, 3).map(m => m.id)).toEqual(['jupiter', 'circus'])
    expect(visibleMonuments(100, all, 6).map(m => m.id)).toContain('colosseum')
    expect(visibleMonuments(70, all, 12).map(m => m.id)).not.toContain('colosseum')
  })
})
