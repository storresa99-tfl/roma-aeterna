import type { Kit } from './kit'

// Small reusable parts. Every helper draws in the current Kit frame
// (use `k.at(x, y, z, rotationY, ...)` to place a whole prop).
export const green = { leaf: 0x6f8548, dark: 0x4a6a3f, olive: 0x7d8b52, flower: 0xc4572f, flower2: 0xe0b542 }
const dark = 0x2c2420

/** Column with base, tapered shaft and square capital. */
export function column(k: Kit, x: number, y: number, z: number, r: number, h: number, hex: number, fluted = true) {
  k.box(x, y, z, r * 2.7, h * 0.07, r * 2.7, hex, { mat: 'stone', ao: 0.1 })
  k.cyl(x, y + h * 0.07, z, r, h * 0.8, hex, { sides: fluted ? 8 : 6, taper: 0.84, mat: 'stone', ao: 0.12, open: true })
  k.box(x, y + h * 0.87, z, r * 2.9, h * 0.04, r * 2.9, hex, { mat: 'stone', ao: 0.05 })
  k.box(x, y + h * 0.91, z, r * 3.4, h * 0.09, r * 3.4, hex, { mat: 'stone', ao: 0.05 })
}
/** Window on a wall whose outward face looks along +z of the current frame. */
export function window(k: Kit, x: number, y: number, z: number, ry: number, w: number, h: number, shutter: number) {
  k.at(x, y, z, ry, () => {
    k.box(0, 0, 0.01, w, h, 0.05, dark, { ao: 0, mat: 'window' })
    k.box(0, -0.03, 0.04, w + 0.14, 0.05, 0.1, 0xb9b09c, { mat: 'stone', ao: 0 })
    for (const s of [-1, 1]) k.at(s * w / 2, 0, 0.05, s * 0.85, () => k.box(-s * w * 0.24, 0, 0, w * 0.48, h, 0.035, shutter, { ao: 0.05 }))
  })
}
export function door(k: Kit, x: number, y: number, z: number, ry: number, w: number, h: number, leaf: number, frame: number) {
  k.at(x, y, z, ry, () => {
    k.box(0, 0, 0.0, w, h, 0.06, dark, { ao: 0 })
    k.box(0, 0, 0.04, w * 0.84, h * 0.94, 0.04, leaf, { ao: 0.1 })
    k.box(-w * 0.58, 0, 0.03, w * 0.17, h * 1.04, 0.1, frame, { ao: 0.1 })
    k.box(w * 0.58, 0, 0.03, w * 0.17, h * 1.04, 0.1, frame, { ao: 0.1 })
    k.box(0, h, 0.03, w * 1.5, h * 0.1, 0.12, frame, { ao: 0.1 })
  })
}
/** Striped cloth awning sloping away from a wall at z = 0 towards +z. */
export function awning(k: Kit, x: number, y: number, z: number, ry: number, w: number, d: number, a: number, b: number) {
  k.at(x, y, z, ry, () => {
    const n = 4
    for (let i = 0; i < n; i++) {
      k.box(-w / 2 + (i + 0.5) * w / n, 0, d / 2, w / n, 0.035, d, i % 2 ? b : a, { mat: 'cloth', rx: 0.38, ao: 0, jit: 0.02 })
    }
    for (const s of [-1, 1]) k.box(s * w * 0.46, -d * 0.62, d * 0.9, 0.06, d * 0.62, 0.06, 0x5b3e2a, { ao: 0.1 })
  })
}
export function amphora(k: Kit, x: number, y: number, z: number, s: number, hex = 0xb9683a) {
  k.ball(x, y, z, 0.15 * s, 0.17 * s, 0.15 * s, hex, { jit: 0.1 })
  k.cyl(x, y + 0.27 * s, z, 0.07 * s, 0.16 * s, hex, { sides: 6, taper: 1.35 })
}
export function sack(k: Kit, x: number, y: number, z: number, s: number, hex = 0xd9c9a1) {
  k.ball(x, y, z, 0.2 * s, 0.2 * s, 0.17 * s, hex, { jit: 0.08, ry: x * 7 })
  k.cone(x, y + 0.3 * s, z, 0.07 * s, 0.1 * s, hex, { sides: 4, ao: 0 })
}
export function barrel(k: Kit, x: number, y: number, z: number, s: number, hex = 0x8a5a33) {
  k.cyl(x, y, z, 0.15 * s, 0.34 * s, hex, { sides: 8, taper: 0.9 })
  k.cyl(x, y + 0.07 * s, z, 0.165 * s, 0.03 * s, dark, { sides: 8, ao: 0 })
  k.cyl(x, y + 0.24 * s, z, 0.16 * s, 0.03 * s, dark, { sides: 8, ao: 0 })
}
export function crate(k: Kit, x: number, y: number, z: number, s: number, hex = 0xa87a4a, ry = 0) {
  k.box(x, y, z, 0.3 * s, 0.26 * s, 0.3 * s, hex, { ry })
  k.box(x, y + 0.25 * s, z, 0.33 * s, 0.03 * s, 0.33 * s, 0x6f4c2f, { ry, ao: 0 })
}
export function wheel(k: Kit, x: number, y: number, z: number, r: number) {
  k.cylX(x, y, z, r, 0.07, 0x5b3e2a, { sides: 8 })
  k.cylX(x + Math.sign(x) * 0.04, y, z, r * 0.3, 0.07, 0x3a2c22, { sides: 5 })
}
export function cart(k: Kit, x: number, y: number, z: number, ry: number, load = 0xd9c9a1) {
  k.at(x, y, z, ry, () => {
    k.box(0, 0.22, 0, 0.62, 0.1, 0.95, 0x8a5a33)
    for (const s of [-1, 1]) {
      k.box(s * 0.3, 0.3, 0, 0.05, 0.16, 0.95, 0x6f4c2f)
      wheel(k, s * 0.38, 0.22, 0.12, 0.22)
      k.box(s * 0.16, 0.2, 0.9, 0.05, 0.05, 0.9, 0x5b3e2a, { rx: 0.15 })
    }
    for (let i = 0; i < 3; i++) sack(k, (i - 1) * 0.2, 0.3, -0.12 + (i % 2) * 0.28, 0.9, load)
  })
}
export function fence(k: Kit, x1: number, z1: number, x2: number, z2: number, h: number, hex = 0x7a5538, y = 0) {
  const len = Math.hypot(x2 - x1, z2 - z1)
  const posts = Math.max(1, Math.round(len / 0.55))
  const ry = Math.atan2(x2 - x1, z2 - z1)
  k.at(x1, y, z1, ry, () => {
    for (let i = 0; i <= posts; i++) k.box(0, 0, len * i / posts, 0.07, h, 0.07, hex, { ao: 0.1 })
    for (const f of [0.45, 0.8]) k.box(0, h * f - 0.03, len / 2, 0.04, 0.06, len, hex, { ao: 0 })
  })
}
export function banner(k: Kit, x: number, y: number, z: number, h: number, hex: number, trim = 0xd9a93e, ry = 0) {
  k.at(x, y, z, ry, () => {
    k.cyl(0, 0, 0, 0.035, h, 0x4a3425, { sides: 5 })
    k.ball(0, h, 0, 0.05, 0.05, 0.05, trim, { ao: 0 })
    const w = h * 0.3
    const top = h * 0.93
    const bottom = h * 0.58
    k.poly([[0.02, top, 0], [w, top, 0], [w, bottom + 0.1, 0], [w * 0.55, bottom, 0], [0.02, bottom + 0.1, 0]], hex, [0, 0, 1], 1, 'cloth')
    k.box(w * 0.5, top - 0.03, 0, w, 0.04, 0.02, trim, { mat: 'cloth', ao: 0 })
  })
}
/** Stack of horizontal logs, ends facing +z. */
export function logPile(k: Kit, x: number, y: number, z: number, ry: number, len: number, base: number, hex = 0x8a5a33) {
  k.at(x, y, z, ry, () => {
    for (let row = 0; row < base; row++) {
      const n = base - row
      for (let i = 0; i < n; i++) {
        const c = (row + i) % 3
        k.cylZ((i - (n - 1) / 2) * 0.27, 0.13 + row * 0.23, 0, 0.125, len, [hex, 0x75492a, 0x9a6a3c][c], { sides: 6 })
      }
    }
  })
}
export function stoneBlock(k: Kit, x: number, y: number, z: number, w: number, h: number, d: number, hex: number, ry = 0) {
  k.box(x, y, z, w, h, d, hex, { ry, mat: 'stone', ao: 0.25, jit: 0.07 })
}
export function statue(k: Kit, x: number, y: number, z: number, s: number, marble: number, ry = 0) {
  k.at(x, y, z, ry, () => {
    k.box(0, 0, 0, 0.42 * s, 0.34 * s, 0.42 * s, marble, { mat: 'stone' })
    k.cyl(0, 0.34 * s, 0, 0.12 * s, 0.5 * s, marble, { sides: 6, taper: 0.6, mat: 'stone' })
    k.ball(0, 0.82 * s, 0, 0.09 * s, 0.1 * s, 0.09 * s, marble, { mat: 'stone', ao: 0 })
    k.box(0.13 * s, 0.6 * s, 0, 0.05 * s, 0.22 * s, 0.05 * s, marble, { mat: 'stone', rz: -0.5, ao: 0 })
  })
}
export function pot(k: Kit, x: number, y: number, z: number, s: number, bloom = green.flower) {
  k.cyl(x, y, z, 0.1 * s, 0.16 * s, 0xb9683a, { sides: 6, taper: 1.25 })
  k.ball(x, y + 0.13 * s, z, 0.13 * s, 0.1 * s, 0.13 * s, green.leaf, { jit: 0.1 })
  k.ball(x + 0.03 * s, y + 0.2 * s, z, 0.045 * s, 0.04 * s, 0.045 * s, bloom, { ao: 0 })
}
export function bush(k: Kit, x: number, y: number, z: number, s: number, hex = green.leaf) {
  k.ball(x, y, z, 0.26 * s, 0.2 * s, 0.26 * s, hex, { jit: 0.1, ry: x * 5 })
}
export function cypress(k: Kit, x: number, y: number, z: number, s: number) {
  k.cyl(x, y, z, 0.05 * s, 0.2 * s, 0x5b3e2a, { sides: 5 })
  k.cone(x, y + 0.15 * s, z, 0.2 * s, 1.0 * s, green.dark, { sides: 6, jit: 0.1 })
}
export function hen(k: Kit, x: number, y: number, z: number, ry: number) {
  k.at(x, y, z, ry, () => {
    k.ball(0, 0.04, 0, 0.07, 0.07, 0.09, 0xf0e8d6, { ao: 0.1 })
    k.ball(0, 0.1, 0.08, 0.04, 0.05, 0.04, 0xf0e8d6, { ao: 0 })
    k.box(0, 0.15, 0.08, 0.02, 0.03, 0.04, 0xc0392b, { ao: 0 })
    k.cone(0, 0.07, -0.1, 0.04, 0.08, 0xd8d0be, { sides: 3, rx: -0.9, ao: 0 })
  })
}
export function sheep(k: Kit, x: number, y: number, z: number, ry: number) {
  k.at(x, y, z, ry, () => {
    k.ball(0, 0.07, 0, 0.14, 0.12, 0.2, 0xece4d2, { jit: 0.08 })
    k.ball(0, 0.15, 0.2, 0.06, 0.06, 0.07, 0x4a3a30, { ao: 0 })
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) k.box(sx * 0.07, 0, sz * 0.12, 0.04, 0.09, 0.04, 0x4a3a30, { ao: 0 })
  })
}
export function ox(k: Kit, x: number, y: number, z: number, ry: number) {
  k.at(x, y, z, ry, () => {
    k.box(0, 0.16, 0, 0.26, 0.24, 0.5, 0x9a6a42, { jit: 0.08 })
    k.box(0, 0.24, 0.32, 0.17, 0.17, 0.2, 0x8a5a38, { ao: 0.05 })
    for (const s of [-1, 1]) {
      k.box(s * 0.1, 0.4, 0.38, 0.03, 0.08, 0.03, 0xe8dcc0, { rz: -s * 0.5, ao: 0 })
      for (const z2 of [-0.18, 0.18]) k.box(s * 0.09, 0, z2, 0.06, 0.18, 0.06, 0x6f4c2f, { ao: 0 })
    }
  })
}
export function haystack(k: Kit, x: number, y: number, z: number, r: number, hex = 0xd3ac4f) {
  k.cyl(x, y, z, r, r * 0.6, hex, { sides: 7, taper: 0.9, jit: 0.08 })
  k.cone(x, y + r * 0.58, z, r * 0.95, r * 0.9, hex, { sides: 7, jit: 0.08 })
}
export function chimney(k: Kit, x: number, y: number, z: number, h: number, hex: number) {
  k.box(x, y, z, 0.3, h, 0.3, hex, { mat: 'stone', ao: 0.25 })
  k.box(x, y + h, z, 0.38, 0.07, 0.38, 0x8c8678, { mat: 'stone', ao: 0 })
  k.box(x, y + h + 0.07, z, 0.2, 0.01, 0.2, 0x1e1a17, { ao: 0 })
}
export function well(k: Kit, x: number, y: number, z: number, roofHex: number) {
  k.at(x, y, z, 0, () => {
    k.cyl(0, 0, 0, 0.3, 0.3, 0xa39d90, { sides: 8, mat: 'stone' })
    k.cyl(0, 0.28, 0, 0.2, 0.02, 0x2f5560, { sides: 8, ao: 0 })
    for (const s of [-1, 1]) k.box(s * 0.28, 0.3, 0, 0.05, 0.6, 0.05, 0x5b3e2a)
    k.prism(0, 0.88, 0, 0.8, 0.22, 0.6, roofHex, { ry: Math.PI / 2 })
  })
}
export function laundry(k: Kit, x1: number, z1: number, x2: number, z2: number, y: number, colors: readonly number[]) {
  const len = Math.hypot(x2 - x1, z2 - z1)
  k.at(x1, y, z1, Math.atan2(x2 - x1, z2 - z1), () => {
    for (const z of [0, len]) k.cyl(0, 0, z, 0.03, 0.75, 0x5b3e2a, { sides: 4 })
    k.box(0, 0.7, len / 2, 0.015, 0.015, len, 0xd8cdb4, { ao: 0 })
    const n = colors.length
    for (let i = 0; i < n; i++) {
      const z = len * (i + 0.7) / (n + 0.4)
      k.poly([[0.0, 0.7, z - 0.11], [0.0, 0.7, z + 0.11], [0.0, 0.5, z + 0.09], [0.0, 0.5, z - 0.09]], colors[i], [1, 0, 0], 1, 'cloth')
    }
  })
}
export function ladder(k: Kit, x: number, y: number, z: number, ry: number, h: number) {
  k.at(x, y, z, ry, () => {
    for (const s of [-1, 1]) k.box(s * 0.1, 0, 0, 0.04, h, 0.04, 0x8a5a33, { rx: -0.18, ao: 0.05 })
    for (let i = 1; i < h / 0.22; i++) k.box(0, i * 0.2, -i * 0.2 * 0.18, 0.2, 0.03, 0.04, 0x8a5a33, { ao: 0 })
  })
}

/** Horse standing on its feet at (x, y, z), nose towards local +z rotated by `ry`. */
export function horse(k: Kit, x: number, y: number, z: number, ry: number, hex = 0x8a5a38, mane = 0x3a2a1e) {
  k.at(x, y, z, ry, () => {
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) k.box(sx * 0.1, 0, sz * 0.26, 0.07, 0.34, 0.07, mix2(hex, 0.8), { ao: 0.05 })
    k.box(0, 0.32, 0, 0.3, 0.26, 0.7, hex, { ao: 0.15, jit: 0.04 })
    k.box(0, 0.48, 0.38, 0.14, 0.34, 0.18, hex, { rx: -0.45, ao: 0.1 })
    k.box(0, 0.74, 0.5, 0.13, 0.15, 0.3, hex, { rx: 0.35, ao: 0.05 })
    k.box(0, 0.8, 0.33, 0.04, 0.16, 0.2, mane, { ao: 0, rx: -0.45 })
    k.box(0, 0.5, -0.38, 0.05, 0.3, 0.07, mane, { rx: 0.25, ao: 0 })
  })
}
function mix2(hex: number, f: number) {
  const ch = (shift: number) => Math.min(255, Math.round(((hex >> shift) & 255) * f))
  return (ch(16) << 16) | (ch(8) << 8) | ch(0)
}
/** Anvil on a stump. */
export function anvil(k: Kit, x: number, y: number, z: number, s = 1) {
  k.cyl(x, y, z, 0.13 * s, 0.22 * s, 0x6f4c2f, { sides: 6 })
  k.box(x, y + 0.22 * s, z, 0.1 * s, 0.07 * s, 0.34 * s, 0x4b4f55, { ao: 0.05 })
  k.box(x, y + 0.29 * s, z, 0.14 * s, 0.07 * s, 0.22 * s, 0x5b6066, { ao: 0 })
}
/** Rack of spears and a shield. */
export function weaponRack(k: Kit, x: number, y: number, z: number, ry: number, s = 1) {
  k.at(x, y, z, ry, () => {
    k.box(0, 0.45 * s, 0, 0.7 * s, 0.05 * s, 0.05 * s, 0x6f4c2f, { ao: 0 })
    for (const sx of [-1, 1]) k.cyl(sx * 0.33 * s, 0, 0, 0.03 * s, 0.9 * s, 0x6f4c2f, { sides: 4 })
    for (let i = 0; i < 4; i++) {
      k.cyl((i - 1.5) * 0.15 * s, 0.05 * s, 0.02, 0.014 * s, 1.15 * s, 0x8a6a42, { sides: 4 })
      k.cone((i - 1.5) * 0.15 * s, 1.18 * s, 0.02, 0.03 * s, 0.1 * s, 0xb7bcc2, { sides: 4, ao: 0 })
    }
    k.cyl(0, 0.2 * s, 0.1, 0.18 * s, 0.05 * s, 0xa03a2c, { sides: 8, rx: Math.PI / 2, ao: 0.05 })
  })
}
/** Legion standard: pole, crossbar, gilded eagle and cloth. */
export function standard(k: Kit, x: number, y: number, z: number, h: number, cloth = 0xa6402f, gold = 0xe0b246) {
  k.cyl(x, y, z, 0.025, h, 0x5b3e2a, { sides: 4 })
  k.box(x, y + h * 0.78, z, 0.3, 0.025, 0.025, 0x5b3e2a, { ao: 0 })
  k.box(x, y + h * 0.5, z + 0.01, 0.22, 0.26, 0.015, cloth, { mat: 'cloth', ao: 0 })
  k.ball(x, y + h, z, 0.07, 0.06, 0.04, gold, { ao: 0, mat: 'glaze' })
  k.box(x, y + h + 0.05, z, 0.2, 0.025, 0.02, gold, { ao: 0, mat: 'glaze' })
}
/** Semicircular arch of voussoirs, opening `span` wide, springing at `y`, centred on x. */
export function archway(k: Kit, x: number, y: number, z: number, span: number, depth: number, thick: number, hex: number, segments = 7) {
  const r = span / 2
  const chunk = (Math.PI * (r + thick / 2)) / segments * 1.04
  for (let i = 0; i < segments; i++) {
    const a = Math.PI * (i + 0.5) / segments
    k.box(x + Math.cos(a) * r, y + Math.sin(a) * r, z, chunk, thick, depth, hex, { rz: a - Math.PI / 2, mat: 'stone', ao: 0.12, jit: 0.06 })
  }
}
/** Small galley or merchant ship moored with its bow towards +z. */
export function ship(k: Kit, x: number, y: number, z: number, ry: number, len: number, hull = 0x8a5a33, sail = 0xe9ddc2, war = false) {
  k.at(x, y, z, ry, () => {
    const w = len * 0.2
    k.box(0, 0.06, 0, w * 0.78, 0.14, len * 0.86, mix2(hull, 0.75), { ao: 0.2 })
    k.box(0, 0.16, 0, w, 0.18, len * 0.7, hull, { ao: 0.12 })
    k.wedge(0, 0.16, len * 0.35 + len * 0.1, w, 0.18, len * 0.22, hull, { ry: Math.PI, ao: 0.1 })
    k.wedge(0, 0.16, -len * 0.35 - len * 0.1, w, 0.18, len * 0.22, hull, { ao: 0.1 })
    k.box(0, 0.3, len * 0.5, 0.05, 0.38, 0.06, hull, { rx: -0.5, ao: 0 })
    k.box(0, 0.32, -len * 0.48, 0.06, 0.34, 0.06, hull, { rx: 0.4, ao: 0 })
    k.box(0, 0.33, 0, w * 0.86, 0.025, len * 0.6, mix2(hull, 1.12), { ao: 0 })
    k.cyl(0, 0.33, len * 0.05, 0.03, len * 0.7, 0x5b3e2a, { sides: 4 })
    if (war) {
      for (let i = 0; i < 5; i++) for (const sx of [-1, 1]) k.box(sx * (w / 2 + 0.12), 0.26, (i - 2) * len * 0.12, 0.2, 0.015, 0.02, 0x3d2b1e, { ao: 0, rz: sx * 0.3 })
      k.box(0, 0.62, len * 0.05 + 0.02, w * 0.9, 0.25, 0.025, sail, { mat: 'cloth', ao: 0 })
    } else {
      k.box(0, 0.45, len * 0.05 + 0.02, w * 1.5, len * 0.4, 0.025, sail, { mat: 'cloth', ao: 0.05 })
      k.box(0, 0.33 + len * 0.4 + 0.1, len * 0.05, w * 1.6, 0.03, 0.03, 0x5b3e2a, { ao: 0 })
      for (let i = 0; i < 3; i++) k.cyl(-w * 0.2 + i * w * 0.2, 0.34, -len * 0.18, 0.07, 0.14, 0xb9683a, { sides: 5 })
    }
  })
}
