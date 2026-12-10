import { describe, expect, it } from 'vitest'
import { areaDistance, districts, type District } from '../data/districts'
import { footprintOf, layout } from '../data/layout'
import { perimeter, placeTowers, segmentLength, walled } from './perimeter'
import { riverZ } from './river'

const inside = (ring: [number, number][], x: number, z: number) => {
  let in_ = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [ax, az] = ring[j]
    const [bx, bz] = ring[i]
    if ((az > z) !== (bz > z) && x < (bx - ax) * (z - az) / (bz - az) + ax) in_ = !in_
  }
  return in_
}
const stages = (): District[][] => walled.map((_, i) => walled.slice(0, i + 1))

describe('la muralla como perímetro', () => {
  it('rodea los barrios abiertos con una vuelta cerrada de piezas', () => {
    for (const open of stages()) {
      const ring = perimeter(open)!
      expect(ring.points.length).toBeGreaterThan(20)
      // Cada barrio abierto del núcleo queda dentro, y los plazos con edificios también.
      for (const d of districts.filter(d => open.includes(d.id))) {
        expect(inside(ring.points as [number, number][], d.x, d.z), `centro de ${d.id} dentro`).toBe(true)
        for (const kind of Object.keys(layout) as (keyof typeof layout)[]) for (const s of layout[kind].filter(s => s.district === d.id)) {
          expect(inside(ring.points as [number, number][], s.x, s.z), `${kind} ${s.x},${s.z} dentro`).toBe(true)
          if (kind !== 'wall') {
            const nearest = Math.min(...ring.points.map(p => Math.hypot(p[0] - s.x, p[1] - s.z)))
            expect(nearest, `${kind} ${s.x},${s.z} pegado a la muralla`).toBeGreaterThan(footprintOf(kind, s) + 1.2)
          }
        }
      }
      // Aristas de largo razonable y nunca dentro del río.
      ring.points.forEach((p, i) => {
        const q = ring.points[(i + 1) % ring.points.length]
        expect(Math.hypot(q[0] - p[0], q[1] - p[1])).toBeLessThan(segmentLength * 2.5)
        expect(p[0]).toBeGreaterThan(riverZ(p[1]) + 4)
      })
    }
  })

  it('crece al abrirse barrios y deja fuera el Campo de Marte y la otra orilla', () => {
    const lengths = stages().map(open => perimeter(open)!.length)
    lengths.forEach((n, i) => { if (i) expect(n).toBeGreaterThan(lengths[i - 1]) })
    const full = perimeter([...walled, 'field', 'trastevere', 'ostia'])!
    expect(full.length).toBeCloseTo(lengths.at(-1)!, 5)
    const field = districts.find(d => d.id === 'field')!
    expect(inside(full.points as [number, number][], field.x, field.z)).toBe(false)
    expect(perimeter(['field'])).toBeUndefined()
  })

  it('abre puertas donde los caminos cruzan el anillo y pone torres lejos de ellas', () => {
    const first = perimeter(['palatine'])!
    // La senda sur, la norte y la este salen del Palatino: tres puertas, sin repetir camino.
    expect(first.gates.map(g => g.lane).sort()).toEqual(['pal-east', 'pal-south', 'pal-west'])
    const all = perimeter(walled)!
    expect(all.gates.length).toBeGreaterThan(first.gates.length)
    for (const g of all.gates) {
      expect(areaDistance(districts[0].area, g.x, g.z)).toBeDefined()
      const a = all.points[g.edge]
      const b = all.points[(g.edge + 1) % all.points.length]
      expect(Math.hypot((a[0] + b[0]) / 2 - g.x, (a[1] + b[1]) / 2 - g.z)).toBeLessThan(0.01)
    }
    for (const spacing of [24, 40]) {
      const towers = placeTowers(all, spacing, 0)
      expect(towers.length).toBeGreaterThan(2)
      const gateVertices = new Set(all.gates.flatMap(g => [g.edge, (g.edge + 1) % all.points.length]))
      expect(towers.some(t => gateVertices.has(t))).toBe(false)
    }
    expect(placeTowers(first, 90, 1)).toContain((first.gates[0].edge + 1) % first.points.length)
  })
})
