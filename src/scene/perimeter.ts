import * as T from 'three'
import { districts, type District, type Point } from '../data/districts'
import { lanes } from '../data/lanes'
import { footprintOf, layout } from '../data/layout'
import { riverZ } from './river'

// La muralla es un perímetro, no un edificio en un solar: un anillo irregular que rodea los barrios abiertos del
// núcleo (el Campo de Marte y la otra orilla quedan fuera). Crece con cada barrio que se desbloquea y se abre
// en puertas donde lo cruzan los caminos.
export const walled: readonly District[] = ['palatine', 'forum', 'capitoline', 'aventine', 'subura']
/** Largo nominal de cada pieza de muralla (las aristas del anillo se ajustan a él). */
export const segmentLength = 3.6
const margin = 4.2

export type Gate = { /** Arista (i -> i+1) que ocupa la puerta. */ edge: number; x: number; z: number; lane: string }
export type Perimeter = {
  /** Vértices del anillo cerrado (sentido tal que la normal exterior de cada arista es (-tz, tx)). */
  points: Point[]
  gates: Gate[]
  /** Vértices con torre. */
  towers: number[]
  length: number
}

const cross = (o: Point, a: Point, b: Point) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])
function hull(points: Point[]) {
  const sorted = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1])
  const half = (list: Point[]) => {
    const out: Point[] = []
    for (const p of list) {
      while (out.length >= 2 && cross(out[out.length - 2], out[out.length - 1], p) <= 0) out.pop()
      out.push(p)
    }
    out.pop()
    return out
  }
  return [...half(sorted), ...half([...sorted].reverse())]
}
const chaikin = (ring: Point[]) => ring.flatMap((p, i) => {
  const q = ring[(i + 1) % ring.length]
  return [[p[0] * 0.75 + q[0] * 0.25, p[1] * 0.75 + q[1] * 0.25], [p[0] * 0.25 + q[0] * 0.75, p[1] * 0.25 + q[1] * 0.75]] as Point[]
})
function resample(ring: Point[], step: number) {
  const lengths = [0]
  for (let i = 1; i <= ring.length; i++) lengths.push(lengths[i - 1] + Math.hypot(ring[i % ring.length][0] - ring[i - 1][0], ring[i % ring.length][1] - ring[i - 1][1]))
  const total = lengths[ring.length]
  const count = Math.max(8, Math.round(total / step))
  const out: Point[] = []
  let j = 0
  for (let n = 0; n < count; n++) {
    const s = total * n / count
    while (lengths[j + 1] < s) j++
    const a = ring[j]
    const b = ring[(j + 1) % ring.length]
    const t = (s - lengths[j]) / Math.max(1e-6, lengths[j + 1] - lengths[j])
    out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t])
  }
  return out
}

/** Anillo de la muralla para los barrios abiertos, o undefined si no hay ninguno que amurallar. */
export function perimeter(open: readonly District[]): Perimeter | undefined {
  const core = districts.filter(d => walled.includes(d.id) && open.includes(d.id))
  if (!core.length) return
  let ring = hull(core.flatMap(d => d.area as Point[]))
  // Push the hull outwards along the bisector of each corner.
  const centre: Point = [ring.reduce((n, p) => n + p[0], 0) / ring.length, ring.reduce((n, p) => n + p[1], 0) / ring.length]
  const normal = (a: Point, b: Point): Point => {
    const dx = b[0] - a[0]
    const dz = b[1] - a[1]
    const l = Math.hypot(dx, dz) || 1
    const away = (dz / l) * ((a[0] + b[0]) / 2 - centre[0]) - (dx / l) * ((a[1] + b[1]) / 2 - centre[1]) >= 0 ? 1 : -1
    return [dz / l * away, -dx / l * away]
  }
  ring = ring.map((p, i) => {
    const n1 = normal(ring[(i + ring.length - 1) % ring.length], p)
    const n2 = normal(p, ring[(i + 1) % ring.length])
    const bl = Math.hypot(n1[0] + n2[0], n1[1] + n2[1]) || 1
    const bx = (n1[0] + n2[0]) / bl
    const bz = (n1[1] + n2[1]) / bl
    const k = margin / Math.max(0.55, n1[0] * bx + n1[1] * bz)
    return [p[0] + bx * k, p[1] + bz * k] as Point
  })
  ring = chaikin(chaikin(ring))
  let points = resample(ring, segmentLength)
  // Keep to the dry land: the wall never goes into the Tiber, and wobbles a little like a real earthwork.
  const circles = Object.entries(layout).flatMap(([kind, list]) => list
    .filter(s => core.some(d => d.id === s.district) && kind !== 'wall')
    .map(s => ({ x: s.x, z: s.z, r: footprintOf(kind as keyof typeof layout, s) })))
  points = points.map(([x, z], i) => {
    const wobble = 1.5 * Math.sin(i * 0.55 + core.length) + 0.9 * Math.sin(i * 1.3 + 2) + 0.5 * Math.sin(i * 2.9)
    const dx = x - centre[0]
    const dz = z - centre[1]
    const d = Math.hypot(dx, dz) || 1
    let wx = x + dx / d * wobble
    let wz = z + dz / d * wobble
    // never closer than 2.2 units to the edge of a plot circle
    for (const c of circles) {
      const gap = Math.hypot(wx - c.x, wz - c.z)
      if (gap < c.r + 2.2) { wx = c.x + (wx - c.x) / gap * (c.r + 2.2); wz = c.z + (wz - c.z) / gap * (c.r + 2.2) }
    }
    return [Math.max(wx, riverZ(wz) + 5.8), wz] as Point
  })
  // Two relaxation passes so the river clamp leaves no sharp kinks.
  for (let pass = 0; pass < 2; pass++) {
    points = points.map((p, i) => {
      const a = points[(i + points.length - 1) % points.length]
      const b = points[(i + 1) % points.length]
      return [p[0] * 0.5 + (a[0] + b[0]) * 0.25, p[1] * 0.5 + (a[1] + b[1]) * 0.25] as Point
    })
  }
  // Orientation: the outward normal of an edge is (-tz, tx); flip the ring if it points inwards.
  const signed = points.reduce((n, p, i) => { const q = points[(i + 1) % points.length]; return n + (p[0] * q[1] - q[0] * p[1]) }, 0)
  if (signed > 0) points.reverse()
  const outwards = points.reduce((n, p, i) => {
    const q = points[(i + 1) % points.length]
    const tx = q[0] - p[0]
    const tz = q[1] - p[1]
    return n + (-tz * (p[0] - centre[0]) + tx * (p[1] - centre[1]))
  }, 0)
  if (outwards < 0) points.reverse()

  // Gates where the open lanes cross the ring.
  const gates: Gate[] = []
  const visible = lanes.filter(l => l.needs.every(id => open.includes(id)))
  for (const lane of visible) {
    const curve = new T.SplineCurve(lane.points.map(([x, z]) => new T.Vector2(x, z)))
    const samples = curve.getSpacedPoints(Math.ceil(curve.getLength()))
    for (let s = 1; s < samples.length; s++) {
      const a = samples[s - 1]
      const b = samples[s]
      for (let i = 0; i < points.length; i++) {
        const p = points[i]
        const q = points[(i + 1) % points.length]
        const rx = b.x - a.x
        const rz = b.y - a.y
        const sx = q[0] - p[0]
        const sz = q[1] - p[1]
        const det = rx * sz - rz * sx
        if (Math.abs(det) < 1e-6) continue
        const t = ((p[0] - a.x) * sz - (p[1] - a.y) * sx) / det
        const u = ((p[0] - a.x) * rz - (p[1] - a.y) * rx) / det
        if (t < 0 || t > 1 || u < 0 || u > 1) continue
        const x = a.x + rx * t
        const z = a.y + rz * t
        if (gates.every(g => Math.hypot(g.x - x, g.z - z) > 9)) gates.push({ edge: i, x, z, lane: lane.id })
      }
    }
  }
  // Re-seat each gate: its edge is centred on the crossing and keeps the nominal length.
  for (const g of gates) {
    const p = points[g.edge]
    const q = points[(g.edge + 1) % points.length]
    const tx = q[0] - p[0]
    const tz = q[1] - p[1]
    const len = Math.hypot(tx, tz) || 1
    points[g.edge] = [g.x - tx / len * segmentLength / 2, g.z - tz / len * segmentLength / 2]
    points[(g.edge + 1) % points.length] = [g.x + tx / len * segmentLength / 2, g.z + tz / len * segmentLength / 2]
  }
  const edgeLength = (i: number) => {
    const p = points[i]
    const q = points[(i + 1) % points.length]
    return Math.hypot(q[0] - p[0], q[1] - p[1])
  }
  const length = points.reduce((n, _, i) => n + edgeLength(i), 0)
  return { points, gates, towers: [], length }
}

/** Torres: una junto a cada una de las `beside` primeras puertas y un vértice cada `spacing` unidades de muralla, lejos de las puertas. */
export function placeTowers(ring: Perimeter, spacing: number, beside = 0) {
  const n = ring.points.length
  const gateVertex = new Set(ring.gates.flatMap(g => [g.edge, (g.edge + 1) % n]))
  const towers: number[] = []
  for (const g of ring.gates.slice(0, beside)) towers.push((g.edge + 1) % n)
  let travelled = spacing * 0.5
  for (let i = 0; i < n; i++) {
    const p = ring.points[i]
    const q = ring.points[(i + 1) % n]
    travelled += Math.hypot(q[0] - p[0], q[1] - p[1])
    if (travelled >= spacing && !gateVertex.has((i + 1) % n) && !towers.some(t => Math.min((t - i - 1 + n) % n, (i + 1 - t + n) % n) < 3)) {
      towers.push((i + 1) % n)
      travelled = 0
    }
  }
  return towers
}
