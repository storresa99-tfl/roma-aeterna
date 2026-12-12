import { modelGrowth } from './models'
import * as T from 'three'
import type { State } from '../game/types'
import { paint } from './models/materials'
import { paletteFor, type EraId } from './models/palette'
import { pieceLength, rampartPiece, type PieceName } from './models/rampart'
import { perimeter, placeTowers, type Perimeter } from './perimeter'
import { surface } from './terrain'

// The wall as a perimeter: the ring from perimeter.ts turned into a ditch and a chain of pieces (runs, gates,
// towers). Palisade with a ditch in the first era, masonry with towers later; the ring grows as districts open.
export type WallRing = {
  /** Wall pieces (batched with the buildings, so they get the same ink line). */
  pieces: T.Group
  /** Painted ditch outside the wall (a faint line when no wall is built yet). */
  ditch: T.Mesh
  /** Pick volumes: tapping any stretch of the wall opens the wall's window. */
  hits: T.Box3[]
  ring: Perimeter
  built: boolean
}

const ditchMaterial = paint(new T.MeshLambertMaterial({ vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), { strength: 0.5, key: 'ditch' })
const across = [0.7, 0.95, 1.25, 1.7, 2.3, 2.75, 3.05, 3.3]
const lift = [0.03, 0.1, 0.04, 0, 0, 0.04, 0.1, 0.03]
const tone = [0xc9b27a, 0xc9b27a, 0x9a7a4e, 0x5f4733, 0x5f4733, 0x9a7a4e, 0xc9b27a, 0xc9b27a].map(h => new T.Color(h))
const alpha = [0, 0.95, 1, 1, 1, 1, 0.95, 0]

function makeDitch(ring: Perimeter, faint: boolean) {
  const n = ring.points.length
  const skip = new Set(ring.gates.map(g => g.edge))
  const positions: number[] = []
  const colors: number[] = []
  const indices: number[] = []
  const normalAt = (i: number) => {
    const a = ring.points[(i + n - 1) % n]
    const b = ring.points[(i + 1) % n]
    const tx = b[0] - a[0]
    const tz = b[1] - a[1]
    const l = Math.hypot(tx, tz) || 1
    return [-tz / l, tx / l]
  }
  const emit = (arc: number[]) => {
    // arc = consecutive vertex indices; each edge is cut into three
    const samples: { x: number; z: number; nx: number; nz: number; end: number }[] = []
    for (let a = 0; a < arc.length - 1; a++) {
      const i = arc[a]
      const j = arc[a + 1]
      const [n1x, n1z] = normalAt(i)
      const [n2x, n2z] = normalAt(j)
      for (let s = 0; s < 3; s++) {
        const t = s / 3
        samples.push({ x: ring.points[i][0] + (ring.points[j][0] - ring.points[i][0]) * t, z: ring.points[i][1] + (ring.points[j][1] - ring.points[i][1]) * t, nx: n1x + (n2x - n1x) * t, nz: n1z + (n2z - n1z) * t, end: 1 })
      }
    }
    const last = arc[arc.length - 1]
    const [lx, lz] = normalAt(last)
    samples.push({ x: ring.points[last][0], z: ring.points[last][1], nx: lx, nz: lz, end: 1 })
    samples.forEach((sm, s) => {
      const taper = Math.min(1, s / 3, (samples.length - 1 - s) / 3)
      const base = positions.length / 3
      across.forEach((d, k) => {
        const dd = 2 + (d - 2) * (0.35 + 0.65 * taper) // pinch the ends: the causeway at the gate
        const l = Math.hypot(sm.nx, sm.nz) || 1
        const x = sm.x + sm.nx / l * dd
        const z = sm.z + sm.nz / l * dd
        positions.push(x, surface(x, z) + 0.08 + lift[k], z)
        const c = tone[k]
        colors.push(c.r, c.g, c.b, alpha[k] * (faint ? 0.4 : 0.95) * (0.4 + 0.6 * taper))
        if (s && k < across.length - 1) {
          const prev = base - across.length + k
          indices.push(prev, prev + 1, base + k, prev + 1, base + k + 1, base + k)
        }
      })
    })
  }
  // Arcs between the gates (the gate edge itself is the causeway across the ditch).
  let arc: number[] = []
  const first = ring.gates.length ? (ring.gates[0].edge + 1) % n : 0
  for (let c = 0; c < n; c++) {
    const e = (first + c) % n
    if (skip.has(e)) {
      if (arc.length > 1) emit(arc)
      arc = []
      continue
    }
    if (!arc.length) arc.push(e)
    arc.push((e + 1) % n)
  }
  if (arc.length > 1) emit(arc)
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 4))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  const mesh = new T.Mesh(geometry, ditchMaterial)
  mesh.receiveShadow = true
  mesh.renderOrder = 1
  return mesh
}

export function wallRing(state: State, era: EraId): WallRing | undefined {
  const ring = perimeter(state.districts)
  if (!ring) return
  const wall = state.buildings.find(b => b.kind === 'wall')
  const built = !!wall && wall.level > 0
  const tier = wall && built ? (wall.level > 16 ? 2 : wall.level > 8 ? 1 : 0) : 0
  const pieces = new T.Group()
  const hits: T.Box3[] = []
  const ditch = makeDitch(ring, !wall)
  if (!wall) return { pieces, ditch, hits, ring, built }
  const height = modelGrowth(wall.level)[1]
  const palisade = paletteFor(era).palisade
  const n = ring.points.length
  const place = (name: PieceName, x: number, z: number, tx: number, tz: number, stretch = 1) => {
    const item = rampartPiece(name, era, tier)
    const holder = new T.Group()
    holder.position.set(x, surface(x, z), z)
    holder.rotation.y = Math.atan2(-tz, tx)
    holder.scale.x = stretch
    holder.scale.y = height
    for (const child of item.group.children) holder.add((child as T.Mesh).clone())
    pieces.add(holder)
  }
  const pad = (x0: number, z0: number, x1: number, z1: number, y: number) => {
    hits.push(new T.Box3(new T.Vector3(Math.min(x0, x1) - 1.2, y - 0.6, Math.min(z0, z1) - 1.2), new T.Vector3(Math.max(x0, x1) + 1.2, y + 3.3 * height, Math.max(z0, z1) + 1.2)))
  }
  for (let i = 0; i < n; i++) {
    const p = ring.points[i]
    const q = ring.points[(i + 1) % n]
    const gate = ring.gates.some(g => g.edge === i)
    // A wall still being built only has some stretches of palisade standing.
    if (!built && !gate && i % 3 !== 0) continue
    const len = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1
    const mx = (p[0] + q[0]) / 2
    const mz = (p[1] + q[1]) / 2
    place(gate ? 'gate' : 'run', mx, mz, (q[0] - p[0]) / len, (q[1] - p[1]) / len, gate ? 1 : T.MathUtils.clamp(len / pieceLength, 0.75, 1.5))
    pad(p[0], p[1], q[0], q[1], surface(mx, mz))
  }
  if (built) {
    const towers = palisade
      ? placeTowers(ring, tier === 0 ? 90 : tier === 1 ? 44 : 36, tier === 0 ? 1 : Infinity)
      : placeTowers(ring, era >= 6 ? 15 : era >= 5 ? 21 : tier === 2 ? 24 : 30, 0)
    for (const v of towers) {
      const a = ring.points[(v + n - 1) % n]
      const b = ring.points[(v + 1) % n]
      const tx = b[0] - a[0]
      const tz = b[1] - a[1]
      const l = Math.hypot(tx, tz) || 1
      const [x, z] = ring.points[v]
      place('tower', x, z, tx / l, tz / l)
      pad(x, z, x, z, surface(x, z))
    }
    ring.towers = towers
  }
  return { pieces, ditch, hits, ring, built }
}
