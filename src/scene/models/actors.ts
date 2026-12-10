import * as T from 'three'
import { Kit } from './kit'
import { surfaces, type Surface } from './materials'

// Geometry of everything that moves (people, animals, carts, boats). Each piece is a
// small vertex-coloured mesh built with the same Kit as the buildings, so it shares
// their materials and lighting. `life.ts` instances them and animates the matrices.
// Conventions: feet / keel at y = 0 and the front is +z. Limbs hang from a pivot at the origin.

const seeded = (seed: number) => () => {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
  return seed / 0x100000000
}
type Built = Partial<Record<Surface, T.BufferGeometry>>
function make(seed: number, fn: (k: Kit) => void): Built {
  const k = new Kit(seeded(seed))
  fn(k)
  const out: Built = {}
  for (const child of k.build().children) {
    const mesh = child as T.Mesh
    const name = (Object.keys(surfaces) as Surface[]).find(s => surfaces[s] === mesh.material)
    if (name) out[name] = mesh.geometry
  }
  return out
}
const matte = (seed: number, fn: (k: Kit) => void) => make(seed, fn).matte!

export const skin = 0xd6a47c
const hair = 0x3a2a1f
const mixSkin = 0xc4906a
const wood = 0x8a5a33
const darkWood = 0x5b3e2a
const white = 0xffffff
const bronze = 0xb98a3a
const straw = 0xd8b85a
export const trianglesOf = (g: T.BufferGeometry) => g.attributes.position.count / 3

/** Straight beam between two points in the YZ plane (x fixed), for posts, oars and poles. */
function beam(k: Kit, x: number, a: [number, number], b: [number, number], r: number, hex: number) {
  const dy = b[0] - a[0]
  const dz = b[1] - a[1]
  k.cyl(x, a[0], a[1], r, Math.hypot(dy, dz), hex, { sides: 5, rx: Math.atan2(dz, dy), ao: 0.05 })
}
/** Curved post made of several beams (stern posts of ancient boats). */
function curve(k: Kit, x: number, pts: [number, number][], r: number, hex: number) {
  for (let i = 1; i < pts.length; i++) beam(k, x, pts[i - 1], pts[i], r * (1 - 0.12 * i), hex)
}

// ---------------------------------------------------------------- people

/** Humanoid parts. Torso, toga and palla are white so each instance can tint them. */
export function humanParts() {
  const torso = (long: boolean) => matte(long ? 11 : 12, k => {
    const y0 = long ? 0.06 : 0.19
    k.cyl(0, y0, 0, 0.12, 0.46 - y0 + 0.02, white, { sides: 6, taper: long ? 0.66 : 0.7, ao: 0.2, jit: 0.02 })
    k.ball(0, 0.42, 0, 0.125, 0.055, 0.075, white, { ao: 0.05, jit: 0.02 })
    k.cyl(0, 0.3, 0, 0.1, 0.035, 0x40301f, { sides: 6, ao: 0 })
    k.cyl(0, 0.46, 0, 0.034, 0.08, skin, { sides: 5, ao: 0 })
  })
  const head = matte(13, k => {
    k.ball(0, 0.5, 0, 0.068, 0.078, 0.07, skin, { ao: 0.05, jit: 0.02 })
    k.ball(0, 0.55, -0.014, 0.075, 0.06, 0.078, hair, { ao: 0, jit: 0.02 })
    k.box(0, 0.51, 0.068, 0.02, 0.025, 0.02, mixSkin, { ao: 0 })
  })
  const leg = matte(14, k => {
    k.box(0, -0.22, 0, 0.05, 0.22, 0.055, skin, { ao: 0.1 })
    k.box(0, -0.22, 0.012, 0.06, 0.03, 0.085, 0x6b4a2f, { ao: 0 })
  })
  const arm = matte(15, k => {
    k.box(0, -0.2, 0, 0.042, 0.2, 0.042, skin, { ao: 0.05 })
  })
  /** Toga: heavy cream drape with a purple border and a fold over the shoulder. */
  const toga = matte(16, k => {
    k.cyl(0, 0.14, 0, 0.145, 0.34, white, { sides: 7, taper: 0.88, ao: 0.2 })
    k.ball(0.03, 0.4, 0, 0.14, 0.07, 0.09, white, { ao: 0, jit: 0.02 })
    k.box(0.0, 0.3, 0.115, 0.2, 0.2, 0.03, white, { rz: -0.9, ao: 0 })
    k.box(0.02, 0.36, 0.125, 0.025, 0.2, 0.03, 0x7a2f4a, { rz: -0.9, ao: 0 })
    k.cyl(0, 0.145, 0, 0.147, 0.025, 0x7a2f4a, { sides: 7, ao: 0 })
  })
  /** Palla: cloth drawn over the head and shoulders. */
  const palla = matte(17, k => {
    k.ball(0, 0.49, -0.024, 0.088, 0.095, 0.09, white, { ao: 0.05, jit: 0.02 })
    k.cone(0, 0.18, -0.008, 0.15, 0.3, white, { sides: 6, open: true, ao: 0.1 })
    k.ball(0, 0.38, 0, 0.14, 0.055, 0.085, white, { ao: 0, jit: 0.02 })
  })
  const soldier = matte(18, k => {
    // bronze cap with a red crest, round shield, spear
    k.ball(0, 0.54, 0, 0.082, 0.07, 0.082, bronze, { ao: 0, jit: 0.02 })
    k.box(0, 0.64, -0.015, 0.025, 0.07, 0.12, 0xa43a2a, { ao: 0 })
    k.cylX(0.155, 0.32, 0.03, 0.16, 0.035, 0xa43a2a, { sides: 8, ao: 0 })
    k.cylX(0.145, 0.32, 0.03, 0.17, 0.03, bronze, { sides: 8, ao: 0 })
    k.ball(0.17, 0.29, 0.03, 0.045, 0.045, 0.045, bronze, { ao: 0 })
    k.cyl(-0.16, 0, 0.07, 0.012, 1.02, 0x9a6a3c, { sides: 4, ao: 0 })
    k.cone(-0.16, 1.0, 0.07, 0.028, 0.12, 0xc3c6c6, { sides: 4, ao: 0 })
  })
  const shepherd = matte(19, k => {
    k.cone(0, 0.58, 0, 0.085, 0.12, 0x7a5a3a, { sides: 6, ao: 0 })
    k.ball(0, 0.43, 0, 0.14, 0.07, 0.1, 0xe4dac3, { ao: 0, jit: 0.04 }) // fleece cape
    k.cyl(-0.16, 0, 0.06, 0.014, 0.95, 0x8a5a33, { sides: 4, ao: 0 })
    k.box(-0.16, 0.92, 0.085, 0.024, 0.024, 0.09, 0x8a5a33, { ao: 0 })
    k.box(-0.16, 0.82, 0.12, 0.024, 0.11, 0.024, 0x8a5a33, { ao: 0 })
  })
  const farmer = matte(20, k => {
    k.cyl(0, 0.58, 0, 0.15, 0.014, straw, { sides: 8, ao: 0 })
    k.cyl(0, 0.585, 0, 0.074, 0.055, straw, { sides: 8, taper: 0.8, ao: 0 })
    // hoe over the shoulder
    k.box(-0.15, 0.0, 0.0, 0.024, 0.78, 0.024, 0x8a5a33, { rx: -0.25, ao: 0 })
    k.box(-0.15, 0.76, -0.18, 0.05, 0.01, 0.1, 0x8a8a86, { rx: -0.25, ao: 0 })
  })
  const porter = matte(21, k => {
    k.ball(0.0, 0.42, -0.09, 0.12, 0.13, 0.1, 0xd9c9a1, { jit: 0.06, ao: 0.1 })
    k.cone(0.0, 0.62, -0.09, 0.05, 0.07, 0xcdb98a, { sides: 4, ao: 0 })
    k.cyl(0, 0.56, 0.0, 0.082, 0.04, 0xcdb98a, { sides: 6, ao: 0 }) // head cloth
  })
  return { torsoShort: torso(false), torsoLong: torso(true), head, leg, arm, toga, palla, soldier, shepherd, farmer, porter }
}

// ---------------------------------------------------------------- animals

export function animalParts() {
  const sheep = matte(31, k => {
    k.ball(0, 0.1, 0, 0.125, 0.12, 0.185, 0xece4d2, { jit: 0.08, ao: 0.2 })
    k.ball(0, 0.18, -0.03, 0.095, 0.07, 0.11, 0xf5eedd, { jit: 0.05, ao: 0 })
    k.ball(0, 0.13, 0.19, 0.048, 0.058, 0.07, 0x4a3a30, { ao: 0 })
    for (const s of [-1, 1]) k.box(s * 0.06, 0.2, 0.18, 0.05, 0.02, 0.03, 0x4a3a30, { rz: -s * 0.5, ao: 0 })
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) k.box(sx * 0.065, 0, sz * 0.11, 0.035, 0.12, 0.035, 0x4a3a30, { ao: 0 })
  })
  const hen = matte(32, k => {
    k.ball(0, 0.04, 0, 0.07, 0.075, 0.09, 0xf0e8d6, { ao: 0.1 })
    k.ball(0, 0.1, 0.075, 0.04, 0.055, 0.04, 0xf0e8d6, { ao: 0 })
    k.box(0, 0.16, 0.075, 0.015, 0.035, 0.05, 0xc0392b, { ao: 0 })
    k.cone(0, 0.12, 0.115, 0.012, 0.035, 0xe0a030, { sides: 3, rx: Math.PI / 2, ao: 0 })
    k.cone(0, 0.08, -0.1, 0.05, 0.11, 0xb48a58, { sides: 3, rx: -0.7, ao: 0 })
    for (const s of [-1, 1]) k.box(s * 0.02, 0, 0, 0.012, 0.045, 0.012, 0xd9a43a, { ao: 0 })
  })
  const ox = matte(33, k => {
    const hide = 0x9a5f3a
    const dark = 0x7e4a2c
    k.box(0, 0.27, 0, 0.3, 0.3, 0.62, hide, { jit: 0.06, ao: 0.2 })
    k.ball(0, 0.47, 0.14, 0.13, 0.09, 0.17, dark, { ao: 0 })
    k.box(0, 0.34, 0.37, 0.17, 0.2, 0.2, dark, { rx: -0.3, ao: 0.05 })
    k.box(0, 0.36, 0.49, 0.13, 0.12, 0.1, 0xd8c3a0, { ao: 0 })
    k.box(0, 0.24, 0.3, 0.1, 0.12, 0.04, dark, { ao: 0 }) // dewlap
    for (const s of [-1, 1]) {
      k.box(s * 0.095, 0.51, 0.38, 0.035, 0.12, 0.035, 0xe8dcc0, { rz: -s * 0.8, ao: 0 })
      k.box(s * 0.1, 0.44, 0.34, 0.07, 0.025, 0.04, dark, { rz: s * 0.3, ao: 0 })
    }
    k.box(0, 0.2, -0.33, 0.035, 0.26, 0.035, dark, { ao: 0 })
    k.ball(0, 0.15, -0.33, 0.03, 0.05, 0.03, 0x3a2a1f, { ao: 0 })
    k.box(0, 0.5, 0.3, 0.38, 0.04, 0.05, 0x8a5a33, { ao: 0 }) // yoke on the neck
  })
  const oxLeg = matte(34, k => {
    k.box(0, -0.27, 0, 0.065, 0.27, 0.07, 0x7e4a2c, { ao: 0.1 })
    k.box(0, -0.27, 0, 0.07, 0.04, 0.075, 0x3a2a1f, { ao: 0 })
  })
  return { sheep, hen, ox, oxLeg }
}

// ---------------------------------------------------------------- carts

export function cartParts() {
  const body = (kind: 'hay' | 'stone') => matte(kind === 'hay' ? 41 : 42, k => {
    const plank = 0x9a6a3c
    k.box(0, 0.3, -0.1, 0.72, 0.07, 1.15, plank, { ao: 0.15 })
    for (const s of [-1, 1]) {
      k.box(s * 0.35, 0.37, -0.1, 0.045, 0.2, 1.15, 0x7a4f2c, { ao: 0.2 })
      for (const z of [-0.5, 0.3]) k.box(s * 0.35, 0.3, z, 0.06, 0.28, 0.05, darkWood, { ao: 0 })
    }
    k.box(0, 0.37, -0.66, 0.72, 0.2, 0.045, 0x7a4f2c, { ao: 0.2 })
    k.cylX(0, 0.25, -0.05, 0.03, 0.95, darkWood, { sides: 5 }) // axle
    k.box(0, 0.27, 0.6, 0.06, 0.05, 1.05, darkWood, { ao: 0, rx: -0.05 }) // pole
    k.cylX(0, 0.54, 1.5, 0.028, 0.6, 0x8a5a33, { sides: 5 }) // yoke between the oxen
    k.box(0, 0.3, 1.2, 0.05, 0.25, 0.05, darkWood, { ao: 0, rx: -0.5 })
    if (kind === 'hay') {
      k.ball(0, 0.37, -0.1, 0.36, 0.3, 0.55, 0xd9b84f, { jit: 0.09, ao: 0.1 })
      k.ball(0.06, 0.55, 0.0, 0.2, 0.12, 0.3, 0xe3c565, { jit: 0.06, ao: 0 })
    } else {
      for (const [x, y, z, ry] of [[-0.15, 0.37, 0.15, 0.05], [0.17, 0.37, 0.12, -0.08], [0, 0.37, -0.35, 0.04], [0, 0.6, 0.0, 0.1]] as const) {
        k.box(x, y, z, 0.32, 0.23, 0.38, ry > 0.09 ? 0xd4cdbb : 0xc4bdab, { ry, mat: 'stone', ao: 0.25, jit: 0.07 })
      }
    }
    // driver on the bench, in a straw hat
    k.box(0, 0.4, 0.5, 0.5, 0.04, 0.16, plank, { ao: 0 })
    k.cyl(0, 0.44, 0.5, 0.075, 0.26, kind === 'hay' ? 0xa65a3a : 0x5f7a6a, { sides: 6, taper: 0.8 })
    k.ball(0, 0.69, 0.5, 0.062, 0.07, 0.062, skin, { ao: 0 })
    k.cyl(0, 0.77, 0.5, 0.12, 0.012, straw, { sides: 8, ao: 0 })
    k.cyl(0, 0.775, 0.5, 0.06, 0.04, straw, { sides: 8, ao: 0 })
  })
  /** Solid disc wheel with a plank cross so the spin shows. */
  const wheel = matte(43, k => {
    k.cylX(0, 0.26, 0, 0.26, 0.07, 0x7a5232, { sides: 10, ao: 0 })
    k.box(0, 0.0, 0, 0.09, 0.52, 0.04, 0x4f3720, { ao: 0, ry: 0 })
    k.cylX(0.045, 0.26, 0, 0.07, 0.04, 0x3a2c22, { sides: 6, ao: 0 })
    k.cylX(-0.045, 0.26, 0, 0.07, 0.04, 0x3a2c22, { sides: 6, ao: 0 })
  })
  return { hay: body('hay'), stone: body('stone'), wheel }
}

// ---------------------------------------------------------------- boats

type Sta = { z: number; b: number; top: number; keel: number }
/** Lofted plank hull: pointed at both ends, bow and stern lifted. Open on top. */
function hull(k: Kit, L: number, B: number, deep: number, lift: number, colors: { upper: number; lower: number; inner: number; rail: number }) {
  const n = 10
  const sta: Sta[] = []
  for (let i = 0; i <= n; i++) {
    const t = i / n
    const e = Math.abs(2 * t - 1)
    sta.push({
      z: -L / 2 + t * L,
      b: (B / 2) * Math.pow(Math.max(0, 1 - Math.pow(e, 2.3)), 0.62),
      top: deep + lift * Math.pow(e, 2.6),
      keel: 0.03 + lift * 0.55 * Math.pow(e, 2.2),
    })
  }
  const prof = (s: Sta, inset: number): [number, number][] => {
    const b = Math.max(0, s.b - inset)
    const chine = s.keel + (s.top - s.keel) * 0.38 + inset
    return [[-b, s.top - inset * 0.2], [-b * 0.74, chine], [0, s.keel + inset * 1.2], [b * 0.74, chine], [b, s.top - inset * 0.2]]
  }
  const hints: [number, number, number][] = [[-1, 0.2, 0], [-0.6, -1, 0], [0.6, -1, 0], [1, 0.2, 0]]
  for (let i = 0; i < n; i++) {
    const a0 = prof(sta[i], 0)
    const a1 = prof(sta[i + 1], 0)
    const c0 = prof(sta[i], 0.05)
    const c1 = prof(sta[i + 1], 0.05)
    for (let j = 0; j < 4; j++) {
      const outer = j === 0 || j === 3 ? colors.upper : colors.lower
      k.poly([[a0[j][0], a0[j][1], sta[i].z], [a0[j + 1][0], a0[j + 1][1], sta[i].z], [a1[j + 1][0], a1[j + 1][1], sta[i + 1].z], [a1[j][0], a1[j][1], sta[i + 1].z]],
        outer, hints[j], i % 2 ? 0.94 : 1)
      const h = hints[j]
      k.poly([[c0[j][0], c0[j][1], sta[i].z], [c0[j + 1][0], c0[j + 1][1], sta[i].z], [c1[j + 1][0], c1[j + 1][1], sta[i + 1].z], [c1[j][0], c1[j][1], sta[i + 1].z]],
        colors.inner, [-h[0], -h[1], -h[2]], j === 1 || j === 2 ? 0.78 : 0.95)
    }
    // gunwale rail joining outer and inner edge
    for (const [ja, hs] of [[0, -1], [4, 1]] as const) {
      k.poly([[a0[ja][0], a0[ja][1] + 0.01, sta[i].z], [c0[ja][0], c0[ja][1] + 0.01, sta[i].z], [c1[ja][0], c1[ja][1] + 0.01, sta[i + 1].z], [a1[ja][0], a1[ja][1] + 0.01, sta[i + 1].z]],
        colors.rail, [hs * 0.1, 1, 0], 1)
    }
  }
  return sta
}

export type Boats = ReturnType<typeof boatParts>
export function boatParts() {
  const rail = 0x6f4a2c
  const upper = 0x7d5230
  const lower = 0x9a6a3c
  const inner = 0xb48a55

  // --- rowing skiff (like the lembus of the Tiber): oars, thwarts and a few amphorae
  const skiff = make(51, k => {
    const L = 3.3
    const B = 0.95
    hull(k, L, B, 0.3, 0.3, { upper, lower, inner, rail })
    for (const z of [-0.85, -0.2, 0.45]) k.box(0, 0.2, z, 0.8 - Math.abs(z) * 0.1, 0.045, 0.17, 0xb98a55, { ao: 0.1 })
    // swan-neck stern post and a plain, leaning stem
    curve(k, 0, [[0.3, -L / 2], [0.55, -L / 2 - 0.12], [0.82, -L / 2 - 0.05], [1.0, -L / 2 + 0.18]], 0.045, rail)
    k.ball(0, 0.96, -L / 2 + 0.16, 0.06, 0.06, 0.06, 0xb9683a, { ao: 0 })
    curve(k, 0, [[0.3, L / 2], [0.52, L / 2 + 0.12], [0.68, L / 2 + 0.3]], 0.04, rail)
    k.box(0, 0.3, L / 2 - 0.02, 0.4, 0.03, 0.04, 0xa43a2a, { ao: 0 })
    // oarlocks
    for (const s of [-1, 1]) for (const z of [-0.2, 0.45]) k.box(s * 0.43, 0.27, z, 0.04, 0.1, 0.04, darkWood, { ao: 0 })
    // cargo: amphorae and sacks
    for (const [x, z, hex] of [[-0.12, 0.95, 0xb9683a], [0.14, 1.05, 0xa85a35], [0.0, 0.8, 0xb9683a]] as const) {
      k.ball(x, 0.1, z, 0.13, 0.15, 0.13, hex, { jit: 0.08 })
      k.cyl(x, 0.38, z, 0.06, 0.14, hex, { sides: 6, taper: 1.35 })
    }
    k.ball(0.15, 0.1, -0.55, 0.17, 0.12, 0.14, 0xd9c9a1, { jit: 0.08 })
    // boatman standing aft with the steering oar
    k.cyl(0, 0.2, -1.05, 0.1, 0.3, 0xb7452f, { sides: 6, taper: 0.7 })
    k.ball(0, 0.5, -1.05, 0.065, 0.075, 0.065, skin, { ao: 0 })
    k.cone(0, 0.62, -1.05, 0.08, 0.1, 0x7a5a3a, { sides: 6, ao: 0 })
    beam(k, 0.2, [-0.1, -1.7], [0.9, -0.95], 0.02, wood)
    k.box(0.2, -0.22, -1.78, 0.02, 0.34, 0.14, 0xa87a4a, { rx: 0.05, ao: 0 })
  })
  // oar: shaft with a flat blade, pivot at the oarlock, blade towards +x
  const oar = matte(52, k => {
    k.cylX(0.45, 0, 0, 0.018, 1.5, 0x9a6a3c, { sides: 4, ao: 0 })
    k.box(1.0, -0.02, 0, 0.3, 0.015, 0.1, 0xb98a55, { ao: 0 })
    k.box(-0.3, -0.03, 0, 0.05, 0.05, 0.05, 0x5b3e2a, { ao: 0 })
  })

  // --- punt with a small square sail (river trader)
  const punt = make(53, k => {
    const L = 2.9
    const B = 0.85
    hull(k, L, B, 0.26, 0.24, { upper: 0x8a4a30, lower, inner, rail })
    curve(k, 0, [[0.26, -L / 2], [0.46, -L / 2 - 0.1], [0.68, -L / 2 - 0.04], [0.8, -L / 2 + 0.14]], 0.04, rail)
    curve(k, 0, [[0.26, L / 2], [0.42, L / 2 + 0.1], [0.58, L / 2 + 0.24]], 0.04, rail)
    k.box(0, 0.2, 0.1, 0.7, 0.04, 0.15, 0xb98a55, { ao: 0.1 })
    k.cyl(0, 0.05, 0.45, 0.035, 1.9, wood, { sides: 5 }) // mast
    k.cylX(0, 1.62, 0.45, 0.022, 1.15, wood, { sides: 5 }) // yard
    // jars and a net at the bow
    for (const [x, z] of [[-0.12, 0.95], [0.12, 1.05]] as const) {
      k.ball(x, 0.08, z, 0.12, 0.14, 0.12, 0xb9683a, { jit: 0.08 })
      k.cyl(x, 0.34, z, 0.055, 0.12, 0xb9683a, { sides: 6, taper: 1.35 })
    }
    k.ball(0, 0.08, -0.5, 0.22, 0.1, 0.2, 0xc7b484, { jit: 0.08, ao: 0.1 })
    // pole man
    k.cyl(0.0, 0.2, -0.85, 0.1, 0.3, 0xd8c9a3, { sides: 6, taper: 0.7 })
    k.ball(0.0, 0.5, -0.85, 0.065, 0.075, 0.065, skin, { ao: 0 })
    k.ball(0.0, 0.58, -0.86, 0.07, 0.04, 0.07, hair, { ao: 0 })
    beam(k, 0.22, [-0.1, -1.4], [1.6, -0.55], 0.017, 0x9a6a3c)
  })
  const puntSail = make(54, k => {
    const cols = 4
    const rows = 3
    const x0 = -0.55
    const w = 1.1
    const y0 = 0.7
    const h = 0.9
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const pt = (cc: number, rr: number): [number, number, number] => {
        const u = cc / cols
        const v = rr / rows
        return [x0 + w * u, y0 + h * v, 0.45 + 0.16 * Math.sin(Math.PI * u) * (0.45 + 0.55 * Math.sin(Math.PI * v))]
      }
      const band = r === 0
      k.poly([pt(c, r), pt(c + 1, r), pt(c + 1, r + 1), pt(c, r + 1)], band ? 0xb0402e : 0xeadfc3, [0, 0, 1], 0.96 + 0.05 * (c % 2), 'cloth')
    }
  }).cloth!

  // --- merchant ship (corbita): swan-neck stern, deckhouse, big square sail, steering oars
  const ship = make(55, k => {
    const L = 6.6
    const B = 2.1
    hull(k, L, B, 0.55, 0.45, { upper: 0xa43a2a, lower: 0x9a6a3c, inner: 0xb48a55, rail: 0x5b3e2a })
    for (const s of [-1, 1]) k.box(s * (B / 2 - 0.12), 0.6, 0, 0.05, 0.05, L * 0.72, 0xe8dcc0, { ao: 0 })
    // stern: tall swan neck curling forward over the deck, ending in a goose head
    curve(k, 0, [[0.95, -L / 2], [1.32, -L / 2 - 0.15], [1.78, -L / 2 - 0.1], [2.12, -L / 2 + 0.12], [2.2, -L / 2 + 0.45]], 0.075, rail)
    k.ball(0, 2.16, -L / 2 + 0.42, 0.1, 0.1, 0.12, 0xe8dcc0, { ao: 0 })
    k.cone(0, 2.2, -L / 2 + 0.62, 0.035, 0.18, 0xd9a93e, { sides: 4, rx: Math.PI / 2, ao: 0 })
    // bow: lifted stem and the small foresail mast
    curve(k, 0, [[0.95, L / 2], [1.2, L / 2 + 0.2], [1.42, L / 2 + 0.55]], 0.07, rail)
    beam(k, 0, [0.7, L / 2 - 0.2], [1.5, L / 2 + 1.1], 0.045, wood)
    for (const s of [-1, 1]) k.cylX(s * 0.3, 0.98, L / 2 - 0.1, 0.1, 0.04, 0xe8dcc0, { sides: 8, ao: 0 }) // painted eyes
    // main mast, yard and stays
    k.cyl(0, 0.1, 0.5, 0.075, 3.4, wood, { sides: 6, taper: 0.7 })
    k.cylX(0, 3.2, 0.5, 0.04, 2.7, wood, { sides: 5 })
    beam(k, 0, [3.3, 0.5], [1.0, -L / 2 + 0.3], 0.012, 0xcdb98a)
    beam(k, 0, [3.3, 0.5], [0.9, L / 2 - 0.1], 0.012, 0xcdb98a)
    // deckhouse aft: planks, tiled lean-to roof
    k.box(0, 0.6, -2.15, 1.2, 0.62, 0.95, 0xa87a4a, { ao: 0.2 })
    k.prism(0, 1.22, -2.15, 1.45, 0.34, 1.1, 0xbb5a36, { jit: 0.08, ao: 0.1 })
    k.box(0, 0.62, -1.66, 0.3, 0.48, 0.03, 0x2c2420, { ao: 0 })
    // cargo: rows of amphorae and sacks in the waist
    for (let i = 0; i < 6; i++) {
      const x = (i % 3 - 1) * 0.42
      const z = 1.3 - Math.floor(i / 3) * 0.55
      k.ball(x, 0.56, z, 0.17, 0.2, 0.17, i % 2 ? 0xb9683a : 0xa85a35, { jit: 0.08 })
      k.cyl(x, 0.9, z, 0.075, 0.16, 0xb9683a, { sides: 6, taper: 1.3 })
    }
    for (let i = 0; i < 3; i++) k.ball(-0.4 + i * 0.4, 0.55, -0.6, 0.2, 0.15, 0.17, 0xd9c9a1, { jit: 0.07 })
    // steering oars on both quarters
    for (const s of [-1, 1]) {
      beam(k, s * 0.95, [1.0, -2.4], [-0.5, -3.55], 0.03, wood)
      k.box(s * 0.95, -0.7, -3.72, 0.03, 0.55, 0.2, 0xb98a55, { rx: -0.45, ao: 0 })
    }
    // helmsman and a lookout
    k.cyl(0.0, 0.58, -2.9, 0.1, 0.3, 0xd8c9a3, { sides: 6, taper: 0.7 })
    k.ball(0.0, 0.88, -2.9, 0.065, 0.075, 0.065, skin, { ao: 0 })
    k.cyl(0.35, 0.56, 2.4, 0.1, 0.3, 0xb7452f, { sides: 6, taper: 0.7 })
    k.ball(0.35, 0.86, 2.4, 0.065, 0.075, 0.065, skin, { ao: 0 })
  })
  const shipSail = make(56, k => {
    const cols = 6
    const rows = 4
    const x0 = -1.25
    const w = 2.5
    const y0 = 1.05
    const h = 2.1
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const pt = (cc: number, rr: number): [number, number, number] => {
        const u = cc / cols
        const v = rr / rows
        return [x0 + w * u, y0 + h * v, 0.5 + 0.34 * Math.sin(Math.PI * u) * (0.35 + 0.65 * Math.sin(Math.PI * v))]
      }
      const stripe = c === 1 || c === 4
      k.poly([pt(c, r), pt(c + 1, r), pt(c + 1, r + 1), pt(c, r + 1)], stripe ? 0xa9372b : 0xeadfc3, [0, 0, 1], 0.95 + 0.05 * (r % 2), 'cloth')
    }
    // small foresail
    k.poly([[0, 1.7, 3.6], [0, 1.3, 3.5], [0, 1.4, 4.3]], 0xeadfc3, [1, 0, 0], 1, 'cloth')
  }).cloth!

  // --- foam trail behind a hull
  const wake = new T.BufferGeometry()
  wake.setAttribute('position', new T.Float32BufferAttribute([
    -0.1, 0, 0, -0.7, 0, -2.6, -0.4, 0, -2.6,
    0.1, 0, 0, 0.4, 0, -2.6, 0.7, 0, -2.6,
  ], 3))
  wake.computeVertexNormals()
  return { skiff: skiff.matte!, oar, punt: punt.matte!, puntSail, ship: ship.matte!, shipSail, wake }
}
