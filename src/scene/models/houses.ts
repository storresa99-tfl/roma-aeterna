import { mix } from './palette'
import { roofAt, roofOn, shell, type Ctx } from './parts'
import * as P from './props'

/** Dwelling: hut (tier 0), tiled house with annex (tier 1), two-storey insula (tier 2). */
export function house(c: Ctx) {
  const { k, p, v, tier, level } = c
  const wall = p.walls[v]
  const kind = tier ? 'tile' : p.roofKinds[v]
  const shutter = [p.accent, 0x4f7a6a, 0x3f6e8a][v]
  const rise = kind === 'thatch' ? 1.0 : 0.82
  const hot = level % 8 > 3
  if (tier === 0) {
    const w = v === 1 ? 2.3 : 2.0
    const d = v === 1 ? 1.9 : 2.2
    k.at(0, 0, 0, v === 1 ? Math.PI / 2 : 0, () => {
      const top = shell(c, w, d, 1.0, wall)
      roofOn(c, 0, top, 0, w, d, rise, kind, wall)
      P.door(k, 0, 0.22, d / 2 + 0.02, 0, 0.52, 0.78, p.door, p.timber)
      P.window(k, w / 2 + 0.02, 0.62, 0.2, Math.PI / 2, 0.36, 0.3, shutter)
      const sx = -w * 0.2
      const sz = -d * 0.2
      const stack = roofAt(w + 0.42, rise, sx) + 0.32
      P.chimney(k, sx, top, sz, stack, p.stone)
      c.smoke = [sx, top + stack + 0.12, sz]
    })
    P.logPile(k, -1.2, 0, v === 1 ? 0.9 : -0.1, 0, 0.8, 2, p.plank)
    P.hen(k, 1.15, 0, 1.2, 0.8)
    if (hot) P.hen(k, 0.95, 0, 1.35, -1.2)
    P.amphora(k, 0.9, 0, 0.95, 1)
    if (v === 2) P.bush(k, -1.0, 0, 1.2, 1)
    if (level % 8 > 5) P.fence(k, 1.45, -1.3, 1.45, 0.5, 0.45, p.plank)
    return
  }
  if (tier === 1) {
    const w = 2.0
    const d = 2.3
    k.at(0, 0, 0, v === 1 ? Math.PI / 2 : 0, () => {
      const top = shell(c, w, d, 1.1, wall)
      roofOn(c, 0, top, 0, w, d, 0.85, 'tile', wall)
      // porch
      for (const sx of [-1, 1]) k.cyl(sx * 0.62, 0.0, d / 2 + 0.52, 0.075, 1.0, p.timber, { sides: 6 })
      roofOn(c, 0, 1.0, d / 2 + 0.4, 1.0, 0.95, 0.3, 'tile', wall)
      k.box(0, 0, d / 2 + 0.5, 1.5, 0.08, 1.0, p.plinth, { mat: 'stone', ao: 0.2 })
      P.door(k, 0, 0.22, d / 2 + 0.02, 0, 0.55, 0.85, p.door, p.timber)
      for (const z of [-0.55, 0.55]) P.window(k, w / 2 + 0.02, 0.7, z, Math.PI / 2, 0.38, 0.36, shutter)
      P.window(k, -w / 2 - 0.02, 0.7, 0, -Math.PI / 2, 0.38, 0.36, shutter)
      // lean-to annex
      k.at(-w / 2 - 0.35, 0, -0.1, Math.PI / 2, () => {
        k.box(0, 0, 0, 1.5, 0.22, 0.8, p.plinth, { mat: 'stone', ao: 0.3 })
        k.box(0, 0.22, 0, 1.4, 0.72, 0.72, mix(wall, 0.94), { ao: 0.25 })
        k.wedge(0, 0.94, 0, 1.7, 0.4, 1.05, p.tiles[v], { ao: 0.15, jit: 0.08 })
      })
      P.chimney(k, w * 0.22, top, -d * 0.22, roofAt(w + 0.42, 0.85, w * 0.22) + 0.36, p.stone)
      c.smoke = [w * 0.22, top + roofAt(w + 0.42, 0.85, w * 0.22) + 0.5, -d * 0.22]
    })
    if (v === 1) P.laundry(k, -1.0, -1.35, 0.6, -1.35, 0, p.cloth)
    else P.laundry(k, 1.4, -1.0, 1.4, 0.5, 0, p.cloth)
    P.amphora(k, 1.0, 0, 1.45, 1.1)
    P.amphora(k, 1.25, 0, 1.3, 0.9, 0xa85a35)
    P.barrel(k, -1.2, 0, 1.2, 1)
    P.bush(k, -1.25, 0, -1.25, 1.1)
    P.hen(k, 0.4, 0, 1.45, 2)
    return
  }
  // tier 2: insula
  const w = 2.15
  const d = 2.2
  k.at(0, 0, 0, v === 1 ? Math.PI / 2 : 0, () => {
    const low = shell(c, w, d, 1.05, mix(wall, 0.96))
    // jettied upper storey on timber brackets
    for (const sx of [-1, 1]) for (const z of [-0.7, 0.7]) k.box(sx * (w / 2 + 0.02), low - 0.28, z, 0.12, 0.3, 0.14, p.timber, { rz: 0, ao: 0 })
    const top = shell(c, w + 0.3, d + 0.3, 0.95, wall, { y: low, plinth: 0 })
    k.box(0, low - 0.02, 0, w + 0.38, 0.08, d + 0.38, p.timber, { ao: 0.1 })
    roofOn(c, 0, top, 0, w + 0.3, d + 0.3, 0.9, 'tile', wall)
    P.door(k, 0, 0.22, d / 2 + 0.02, 0, 0.58, 0.88, p.door, p.timber)
    P.awning(k, 0, 1.18, d / 2 + 0.02, 0, 1.3, 0.55, p.cloth[0], p.cloth[1])
    // balcony
    k.box(0, low + 0.0, d / 2 + 0.38, 1.4, 0.07, 0.5, p.plank, { ao: 0.2 })
    for (let i = 0; i < 6; i++) k.box(-0.65 + i * 0.26, low + 0.07, d / 2 + 0.6, 0.04, 0.3, 0.04, p.timber, { ao: 0 })
    k.box(0, low + 0.36, d / 2 + 0.6, 1.4, 0.04, 0.05, p.timber, { ao: 0 })
    P.window(k, -0.75, low + 0.28, d / 2 + 0.17, 0, 0.3, 0.4, shutter)
    P.window(k, 0.75, low + 0.28, d / 2 + 0.17, 0, 0.3, 0.4, shutter)
    for (const z of [-0.5, 0.5]) {
      P.window(k, (w + 0.3) / 2 + 0.02, low + 0.3, z, Math.PI / 2, 0.34, 0.42, shutter)
      P.window(k, w / 2 + 0.02, 0.7, z, Math.PI / 2, 0.34, 0.4, shutter)
    }
    P.window(k, -(w + 0.3) / 2 - 0.02, low + 0.3, 0, -Math.PI / 2, 0.34, 0.42, shutter)
    P.chimney(k, -w * 0.25, top, -d * 0.25, roofAt(w + 0.72, 0.9, -w * 0.25) + 0.4, p.stone)
    c.smoke = [-w * 0.25, top + roofAt(w + 0.72, 0.9, -w * 0.25) + 0.55, -d * 0.25]
    P.pot(k, -0.6, 0.0, d / 2 + 0.35, 1.2, P.green.flower)
    P.pot(k, 0.62, 0.0, d / 2 + 0.35, 1.2, P.green.flower2)
    P.pot(k, w / 2 + 0.25, 0.0, 0.7, 1.0, P.green.flower)
  })
  // street wall with gate in front of the yard
  P.amphora(k, 1.3, 0, 1.3, 1.1)
  P.amphora(k, 1.2, 0, -1.2, 1)
  P.bush(k, -1.3, 0, 1.2, 1.1)
  P.bush(k, -1.3, 0, -1.2, 1)
  P.laundry(k, 1.4, -1.0, 1.4, 0.6, 0, p.cloth)
}

/** Granary (horreum): raised plank store, silo and loading dock. */
export function granary(c: Ctx) {
  const { k, p, v, tier, level } = c
  const wall = mix(p.plank, 1.0)
  const kind = tier ? 'tile' : p.roofKinds[v]
  const w = 2.2
  const d = 2.1 + tier * 0.35
  // raised floor on stone piers
  const lift = 0.5
  const piers = (w: number, d: number) => {
    for (const sx of [-1, 1]) for (const z of [-d / 2 + 0.2, 0, d / 2 - 0.2]) k.box(sx * (w / 2 - 0.2), 0, z, 0.3, lift, 0.3, p.plinth, { mat: 'stone', ao: 0.3 })
  }
  k.at(0, 0, tier === 2 ? -0.2 : 0, 0, () => {
    piers(w, d)
    k.box(0, lift, 0, w + 0.14, 0.12, d + 0.14, mix(p.plank, 0.8), { ao: 0.2 })
    const h = 1.05 + tier * 0.12
    const top = lift + 0.12 + h
    k.box(0, lift + 0.12, 0, w, h, d, wall, { ao: 0.25 })
    for (let i = 0; i < 6; i++) k.box(-w / 2 + (i + 0.5) * w / 6, lift + 0.12, d / 2 + 0.01, 0.05, h, 0.03, mix(p.plank, 0.82), { ao: 0 })
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) k.box(sx * w / 2, lift + 0.12, sz * d / 2, 0.16, h, 0.16, p.timber, { ao: 0.1 })
    for (const sz of [-1, 1]) k.box(0, top - 0.1, sz * d / 2, w + 0.1, 0.12, 0.12, p.timber, { ao: 0.1 })
    for (const sx of [-1, 1]) k.box(sx * w / 2, top - 0.1, 0, 0.12, 0.12, d + 0.1, p.timber, { ao: 0.1 })
    roofOn(c, 0, top, 0, w, d, 1.05, kind, wall)
    // vents and door
    for (const x of [-0.6, 0.6]) k.box(x, lift + 0.55, d / 2 + 0.02, 0.22, 0.3, 0.04, 0x2c2420, { ao: 0 })
    P.door(k, 0, lift + 0.12, d / 2 + 0.02, 0, 0.6, 0.82, p.door, p.timber)
    k.box(w / 2 + 0.02, lift + 0.5, 0.2, 0.04, 0.3, 0.3, 0x2c2420, { ao: 0 })
    // ramp
    k.wedge(0, 0, d / 2 + 0.55, 0.9, lift + 0.12, 1.1, mix(p.plank, 0.9), { ao: 0.2, ry: Math.PI })
    if (tier >= 1) P.awning(k, 0, lift + 1.0, d / 2 + 0.02, 0, 1.2, 0.5, p.cloth[3], p.cloth[1])
    if (tier === 2) {
      for (const sx of [-1, 1]) for (const z of [-d * 0.3, d * 0.3]) k.box(sx * (w / 2 + 0.1), 0, z, 0.2, lift + 0.12 + h * 0.8, 0.3, p.plinth, { mat: 'stone', ao: 0.25 })
      P.banner(k, w / 2 + 0.3, top - 0.1, d / 2, 0.9, p.accent, p.gold)
    }
  })
  // sacks and amphorae around the ramp
  for (let i = 0; i < 3 + tier * 2; i++) P.sack(k, 0.75 + (i % 3) * 0.26, 0, 1.2 + Math.floor(i / 3) * 0.2 - (tier === 2 ? 0.2 : 0), 1, i % 2 ? 0xd9c9a1 : 0xcdb98a)
  P.crate(k, -0.85, 0, 1.35, 1, p.plank, 0.3)
  if (tier >= 1) {
    // round silo with a conical roof
    k.cyl(1.15, 0, -1.05, 0.45, 1.05, mix(p.walls[v], 0.95), { sides: 8, taper: 0.95 })
    k.cyl(1.15, 0.5, -1.05, 0.47, 0.05, p.timber, { sides: 8, ao: 0 })
    k.cone(1.15, 1.0, -1.05, 0.56, 0.6, p.tiles[v], { sides: 8, jit: 0.08 })
  }
  if (tier === 2) {
    k.cyl(-1.2, 0, 1.15, 0.4, 0.9, mix(p.walls[v], 0.95), { sides: 8, taper: 0.95 })
    k.cone(-1.2, 0.85, 1.15, 0.5, 0.55, p.tiles[v], { sides: 8, jit: 0.08 })
    P.cart(k, 1.3, 0, 0.9, 0.5)
    P.amphora(k, -1.3, 0, 0.2, 1.2)
  }
  if (level % 8 > 3) P.hen(k, -0.3, 0, 1.45, 0.5)
}
