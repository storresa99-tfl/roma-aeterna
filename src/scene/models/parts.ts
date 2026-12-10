import type { Kit } from './kit'
import { mix, type EraId, type Palette, type RoofKind } from './palette'

export type Tier = 0 | 1 | 2
export type Ctx = {
  k: Kit
  p: Palette
  era: EraId
  tier: Tier
  v: 0 | 1 | 2
  level: number
  /** Plot width in tiles (1 or 2). */
  size?: number
  /** Where chimney smoke should rise (local coordinates), if any. */
  smoke?: [number, number, number]
}
export const dirt = 0x8a6a45
export const darkWood = 0x3d2b1e

/** Plinth, walls and (era-dependent) timber frame or masonry trim. Returns the top y of the walls. */
export function shell(c: Ctx, w: number, d: number, h: number, wall: number, o: { x?: number; y?: number; z?: number; plinth?: number } = {}) {
  const { k, p } = c
  const base = o.plinth ?? 0.22
  k.at(o.x ?? 0, o.y ?? 0, o.z ?? 0, 0, () => {
    if (base) k.box(0, 0, 0, w + 0.14, base, d + 0.14, p.plinth, { mat: 'stone', ao: 0.35 })
    k.box(0, base, 0, w, h, d, wall, { ao: 0.25 })
    if (p.frame) {
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) k.box(sx * w / 2, base, sz * d / 2, 0.16, h + 0.03, 0.16, p.timber, { ao: 0.15 })
      for (const sz of [-1, 1]) for (const x of [-w * 0.3, w * 0.3]) k.box(x, base, sz * d / 2, 0.1, h, 0.09, p.timber, { ao: 0.1 })
      for (const sx of [-1, 1]) for (const z of [-d * 0.25, d * 0.25]) k.box(sx * w / 2, base, z, 0.09, h, 0.1, p.timber, { ao: 0.1 })
      for (const [y, t] of [[h - 0.09, 0.13], [h * 0.45, 0.08]]) {
        for (const sz of [-1, 1]) k.box(0, base + y, sz * d / 2, w + 0.1, t, 0.12, p.timber, { ao: 0.1 })
        for (const sx of [-1, 1]) k.box(sx * w / 2, base + y, 0, 0.12, t, d + 0.1, p.timber, { ao: 0.1 })
      }
    } else {
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) k.box(sx * w / 2, base, sz * d / 2, 0.2, h, 0.2, p.stoneLight, { mat: 'stone', ao: 0.15 })
      for (const sz of [-1, 1]) k.box(0, base + h - 0.12, sz * d / 2, w + 0.1, 0.12, 0.14, p.stoneLight, { mat: 'stone', ao: 0 })
      for (const sx of [-1, 1]) k.box(sx * w / 2, base + h - 0.12, 0, 0.14, 0.12, d + 0.1, p.stoneLight, { mat: 'stone', ao: 0 })
    }
  })
  return (o.y ?? 0) + base + h
}

export function roofColors(c: Ctx, kind: RoofKind) {
  const base = kind === 'thatch' ? c.p.thatch[c.v] : c.p.tiles[c.v]
  return [base, mix(base, 0.88), mix(base, 1.1), mix(base, 0.95)]
}
/** Gabled roof (ridge along Z) with ridge cap; `w`/`d` are the wall dimensions, the overhang is added. */
export function roofOn(c: Ctx, x: number, y: number, z: number, w: number, d: number, h: number, kind: RoofKind, gable: number, ry = 0) {
  const { k } = c
  const thatch = kind === 'thatch'
  const base = thatch ? c.p.thatch[c.v] : c.p.tiles[c.v]
  const rw = w + (thatch ? 0.55 : 0.42)
  const rd = d + (thatch ? 0.6 : 0.5)
  k.at(x, y, z, ry, () => {
    k.roof({ w: rw, d: rd, h, colors: roofColors(c, kind), gable, thatch })
    if (thatch) {
      k.cylZ(0, h + 0.01, 0, 0.11, rd + 0.08, mix(base, 0.78), { sides: 6, ao: 0 })
      for (const sz of [-1, 1]) for (const sx of [-1, 1]) {
        k.box(sx * 0.05, h - 0.08, sz * (rd / 2 + 0.02), 0.05, 0.46, 0.05, c.p.timber, { rz: -sx * 0.6, ao: 0 })
      }
    } else {
      k.cylZ(0, h, 0, 0.075, rd + 0.06, mix(base, 0.74), { sides: 5, ao: 0 })
      for (const sz of [-1, 1]) k.box(0, h - 0.08, sz * (rd / 2 + 0.02), 0.13, 0.15, 0.04, c.p.accent, { ao: 0 })
    }
  })
}
/** Roof height of the slope `x` away from the ridge (for chimneys poking through). */
export const roofAt = (w: number, h: number, x: number) => h * Math.max(0, 1 - Math.abs(x) / (w / 2 + 0.25))

/** Row of sharpened stakes along X from x1 to x2 at depth z. */
export function stakes(c: Ctx, x1: number, x2: number, z: number, h: number, gap = 0.27, y = 0) {
  const { k, p } = c
  const n = Math.max(1, Math.round(Math.abs(x2 - x1) / gap))
  for (let i = 0; i <= n; i++) {
    const x = x1 + (x2 - x1) * i / n
    const hh = h * (0.92 + 0.16 * ((i * 7) % 5) / 4)
    k.cyl(x, y, z, 0.075, hh, p.plank, { sides: 5, open: true, jit: 0.1 })
    k.cone(x, y + hh, z, 0.075, 0.2, mix(p.plank, 0.92), { sides: 5, open: true, ao: 0 })
  }
}
export const ground = (c: Ctx, w: number, d: number, hex: number, x = 0, z = 0, h = 0.08) =>
  c.k.box(x, 0, z, w, h, d, hex, { ao: 0.1, jit: 0.04 })
