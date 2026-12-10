import { mix } from './palette'
import { ground, roofOn, shell, type Ctx } from './parts'
import * as P from './props'

/** Farm: ploughed plot with crop rows, a shed or barn and the odd animal. */
export function farm(c: Ctx) {
  const { k, p, v, tier, level } = c
  const soil = p.soil
  ground(c, 3.1, 3.0, mix(soil, 0.95), 0, 0, 0.1)
  // field occupies the front, buildings sit at the back (-x, -z)
  const rows = 5 + tier
  for (let i = 0; i < rows; i++) {
    const x = -0.45 + (i + 0.5) * (1.95 / rows) + (tier ? 0.15 : 0.0)
    const len = 2.5
    k.prism(x, 0.1, 0.1, 0.34, 0.15, len, mix(soil, 1.1), { ao: 0.1, jit: 0.08 })
    const hex = p.crops[(i + v) % 3]
    for (let j = 0; j < 9; j++) {
      const z = -1.0 + j * (len - 0.3) / 8
      const hh = 0.32 + 0.14 * (((i * 5 + j * 3) % 4) / 3)
      if (tier === 2 && i % 2) {
        // vine rows: stakes and leafy blobs
        k.cyl(x, 0.2, z, 0.025, 0.4, p.timber, { sides: 4, ao: 0 })
        if (j % 2 === 0) k.ball(x, 0.2, z, 0.11, 0.1, 0.11, P.green.leaf, { jit: 0.12 })
      } else k.cone(x, 0.22, z, 0.1, hh, hex, { sides: 4, open: true, ao: 0.3, jit: 0.1 })
    }
  }
  // barn / shed at the back-left corner
  if (tier === 0) {
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) k.cyl(-1.0 + sx * 0.5, 0, -1.0 + sz * 0.4, 0.07, 0.8, p.timber, { sides: 5 })
    k.at(-1.0, 0.8, -1.0, Math.PI / 2, () => k.wedge(0, 0, 0, 1.1, 0.35, 1.4, p.thatch[v], { jit: 0.08, ao: 0.1 }))
    k.box(-1.0, 0.0, -1.0, 0.9, 0.12, 0.7, mix(p.plank, 0.8))
    P.haystack(k, -1.0, 0.1, -1.0, 0.3)
    P.haystack(k, -0.2, 0, -1.2, 0.38)
  } else {
    const w = 1.2 + tier * 0.15
    const d = 1.4 + tier * 0.15
    k.at(-1.0, 0, -0.95, 0, () => {
      const top = shell(c, w, d, 0.82 + tier * 0.1, p.walls[v])
      roofOn(c, 0, top, 0, w, d, 0.7, 'tile', mix(p.walls[v], 0.9))
      // big barn doors and hayloft hatch
      k.box(0.0, 0.22, d / 2 + 0.02, 0.62, 0.66, 0.05, p.door, { ao: 0.1 })
      k.box(-0.15, 0.22, d / 2 + 0.05, 0.28, 0.6, 0.03, mix(p.plank, 0.9), { ao: 0.1 })
      k.box(0.15, 0.22, d / 2 + 0.05, 0.28, 0.6, 0.03, mix(p.plank, 1.05), { ao: 0.1 })
      k.box(0, top - 0.22, d / 2 + 0.02, 0.26, 0.2, 0.05, p.door, { ao: 0 })
    })
    P.haystack(k, -0.15, 0, -1.25, 0.38)
    if (tier === 2) {
      P.haystack(k, 0.6, 0, -1.3, 0.34)
      k.at(1.25, 0, -1.15, 0, () => {
        k.cyl(0, 0, 0, 0.34, 1.0, p.plank, { sides: 8, taper: 0.95 })
        k.cone(0, 0.98, 0, 0.42, 0.45, p.tiles[v], { sides: 8, jit: 0.08 })
      })
    }
    P.well(k, 1.2, 0, 0.9 - tier * 0.1, p.tiles[v])
  }
  P.fence(k, -1.5, 1.5, 1.5, 1.5, 0.42, p.plank)
  P.fence(k, 1.5, 1.5, 1.5, -1.5, 0.42, p.plank)
  if (tier === 0 || level % 8 > 3) P.sheep(k, 0.9, 0.1, 1.2, 0.8)
  if (tier >= 1) {
    P.cart(k, -1.15, 0, 0.4, 0.2)
    // scarecrow
    k.cyl(0.3, 0.1, 0.9, 0.03, 0.7, p.timber, { sides: 4, ao: 0 })
    k.box(0.3, 0.55, 0.9, 0.5, 0.04, 0.04, p.timber, { ao: 0 })
    k.ball(0.3, 0.72, 0.9, 0.07, 0.07, 0.07, 0xd9c9a1, { ao: 0 })
    k.cone(0.3, 0.78, 0.9, 0.1, 0.1, p.thatch[v], { sides: 5, ao: 0 })
  }
  if (tier === 2) P.hen(k, 0.9, 0.1, -0.4, 1.4)
}

/** Sawmill: back-walled timber shed, pit-saw trestle in the yard, log piles and plank stacks. */
export function sawmill(c: Ctx) {
  const { k, p, v, tier } = c
  const kind = tier ? 'tile' : p.roofKinds[v]
  const w = 1.5 + tier * 0.25
  const d = 1.75 + tier * 0.1
  ground(c, 3.1, 3.0, 0xa58a5c, 0, 0, 0.07)
  k.at(-0.75, 0.07, -0.5, 0, () => {
    const hp = 1.2 + tier * 0.1
    k.box(0, 0, 0, w + 0.2, 0.12, d + 0.2, mix(p.plank, 0.75), { ao: 0.2 })
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) k.box(sx * w / 2, 0.12, sz * d / 2, 0.15, hp, 0.15, p.timber, { ao: 0.12 })
    if (tier) k.box(w / 2, 0.12, 0, 0.14, hp, 0.14, p.timber, { ao: 0.12 })
    k.box(-w / 2 + 0.06, 0.12, 0, 0.09, hp - 0.1, d, mix(p.plank, 0.9), { ao: 0.3 })
    for (const sz of [-1, 1]) k.box(0, 0.12 + hp - 0.1, sz * d / 2, w + 0.15, 0.13, 0.13, p.timber, { ao: 0.1 })
    k.box(w / 2, 0.12 + hp - 0.1, 0, 0.13, 0.13, d + 0.15, p.timber, { ao: 0.1 })
    roofOn(c, 0, 0.12 + hp, 0, w, d, 0.62, kind, p.timber)
    // stored boards and barrels under the roof
    for (let i = 0; i < 4 + tier; i++) k.box(-0.3, 0.12 + i * 0.09, -0.2, 0.5, 0.07, 1.1, [0xd9b27a, 0xc9a266, 0xe2c08a][i % 3], { ao: 0.1 })
    P.barrel(k, 0.25, 0.12, 0.5, 1)
    if (tier === 2) {
      // crane arm over the log yard
      k.box(w / 2 + 0.2, 0, 0.6, 0.14, 2.0, 0.14, p.timber)
      k.box(w / 2 + 0.2, 1.95, 0.9, 0.1, 0.1, 1.3, p.timber)
      k.box(w / 2 + 0.2, 1.1, 0.55, 0.08, 1.2, 0.08, p.timber, { rx: -0.65, ao: 0 })
      k.box(w / 2 + 0.2, 1.1, 1.5, 0.02, 0.85, 0.02, 0xcdb98a, { ao: 0 })
      k.cylZ(w / 2 + 0.2, 1.0, 1.5, 0.11, 0.6, 0x8a5a33, { sides: 6 })
    }
  })
  // pit-saw trestle with a log, out in the open
  k.at(0.55, 0.07, -0.2, 0.0, () => {
    for (const z of [-0.5, 0.5]) for (const s of [-1, 1]) k.box(0, 0, z, 0.09, 0.62, 0.09, p.timber, { rz: s * 0.45, ao: 0 })
    k.cylZ(0, 0.66, 0, 0.15, 1.7, 0x8a5a33, { sides: 7 })
    k.cylZ(0, 0.66, 0.86, 0.15, 0.02, 0xd8b27a, { sides: 7, ao: 0 })
    for (const s of [-1, 1]) k.box(s * 0.26, 0.5, 0.1, 0.05, 0.95, 0.05, p.timber, { ao: 0 })
    k.box(0, 1.4, 0.1, 0.57, 0.05, 0.05, p.timber, { ao: 0 })
    k.box(0, 0.68, 0.1, 0.02, 0.7, 0.01, 0xc9c3b6, { mat: 'stone', ao: 0 })
  })
  P.logPile(k, -0.9, 0.07, 0.95, 0, 1.3, tier ? 4 : 3, 0x8a5a33)
  P.logPile(k, 0.55, 0.07, 1.2, 0.0, 0.8, 2, 0x9a6a3c)
  for (let i = 0; i < 3 + tier; i++) k.box(1.15 + (i % 2) * 0.03, 0.07 + i * 0.1, -0.9, 0.55, 0.07, 1.0, [0xd9b27a, 0xc9a266, 0xe2c08a][i % 3], { ry: 0.08 * i, ao: 0.1 })
  k.cyl(1.2, 0.07, 0.75, 0.2, 0.28, 0x9a6a3c, { sides: 7 })
  k.box(1.2, 0.35, 0.75, 0.04, 0.32, 0.04, p.timber, { rz: 0.5, ao: 0 })
  k.ball(0.55, 0.07, 0.25, 0.45, 0.06, 0.55, 0xe2c796, { ao: 0, jit: 0.06 })
  if (tier >= 1) P.cart(k, 1.05, 0.07, 0.15, 0.4, 0x9a6a3c)
  if (tier === 2) P.banner(k, -1.4, 0.07, 1.4, 1.5, p.accent, p.gold)
}

/** Quarry: stepped stone cliff, cut blocks, derrick crane and tool shed. */
export function quarry(c: Ctx) {
  const { k, p, v, tier } = c
  const rock = [0x9f9a8e, 0xaaa597, 0x8f8c82, 0xb3ad9f]
  ground(c, 3.1, 3.0, 0xbfb49a, 0, 0, 0.07)
  // rocky crags at the back, with cut terraces stepping down towards the camera
  const crags: [number, number, number, number][] = [[-1.3, -1.2, 0.7, 1.8], [-1.35, -0.35, 0.62, 1.5], [-0.45, -1.35, 0.62, 1.45], [-1.25, 0.5, 0.5, 1.0], [0.35, -1.35, 0.5, 1.05], [-0.8, -0.75, 0.6, 1.25]]
  crags.forEach(([x, z, r, h], i) => {
    k.cyl(x, 0.07, z, r, h * 0.75 + tier * 0.15, rock[(i + v) % 4], { sides: 5 + (i % 2), taper: 0.55 + 0.1 * (i % 3), mat: 'stone', ao: 0.35, jit: 0.08, ry: i * 0.9, rx: 0.04 * (i % 3 - 1) })
    k.ball(x + 0.15, 0.07, z + 0.2, r * 0.65, h * 0.28, r * 0.6, rock[(i + 2) % 4], { mat: 'stone', ao: 0.3, jit: 0.1, ry: i })
  })
  const steps = 2 + tier
  for (let i = 0; i < steps; i++) {
    const h = 0.28 + (steps - 1 - i) * 0.3
    k.box(-0.85 + i * 0.4, 0.07, -0.2 - i * 0.1, 0.42, h, 1.5 - i * 0.2, rock[(i + v + 1) % 4], { mat: 'stone', ao: 0.35, jit: 0.07, ry: 0.05 * i })
    for (let g = 0; g < 3; g++) k.box(-0.85 + i * 0.4 + 0.22, 0.07 + h * 0.1, -0.8 - i * 0.1 + g * 0.5, 0.02, h * 0.8, 0.02, mix(rock[0], 0.55), { mat: 'stone', ao: 0 })
  }
  // cut blocks: neat stacks and loose pieces
  for (let l = 0; l < 2 + tier; l++) for (let i = 0; i < 2; i++) {
    if (l && i && l > 2) continue
    P.stoneBlock(k, 0.35 + i * 0.58, 0.07 + l * 0.26, -1.0 + (l % 2) * 0.04, 0.54, 0.25, 0.4, i ? 0xc9c2b0 : 0xd4cdbb, 0.03 * l)
  }
  for (let i = 0; i < 3 + tier * 2; i++) P.stoneBlock(k, 0.95 + (i % 3) * 0.42, 0.07 + Math.floor(i / 3) * 0.23, 0.55 + (i % 2) * 0.08 + Math.floor(i / 3) * 0.25, 0.4, 0.22, 0.32, i % 2 ? 0xcfc8b6 : 0xbcb6a4, i * 0.3)
  // derrick crane with a block on the rope
  k.at(0.0, 0.07, 0.1, 0.5, () => {
    k.box(0, 0, 0, 0.5, 0.1, 0.5, p.timber, { ao: 0.1 })
    k.box(0, 0.1, 0, 0.12, 1.7, 0.12, p.timber)
    k.box(0, 1.55, 0.55, 0.09, 0.09, 1.2, p.timber, { ao: 0 })
    k.box(0, 0.9, 0.1, 0.07, 1.0, 0.07, p.timber, { rx: 0.62, ao: 0 })
    k.box(0, 0.78, 1.05, 0.02, 0.77, 0.02, 0xcdb98a, { ao: 0 })
    P.stoneBlock(k, 0, 0.5, 1.05, 0.34, 0.28, 0.3, p.stoneLight)
  })
  // wheelbarrow, pickaxe and water barrel
  k.at(1.15, 0.07, 1.2, -0.6, () => {
    k.box(0, 0.2, 0, 0.28, 0.14, 0.42, p.plank)
    k.cylX(0, 0.14, 0.27, 0.14, 0.05, p.timber, { sides: 7 })
    for (const sx of [-1, 1]) k.box(sx * 0.1, 0.2, -0.2, 0.03, 0.03, 0.4, p.timber, { rx: 0.15, ao: 0 })
  })
  k.box(-0.3, 0.07, 1.25, 0.04, 0.5, 0.04, p.timber, { rz: 1.2, ao: 0 })
  k.box(-0.15, 0.1, 1.25, 0.2, 0.04, 0.04, 0x8a8a86, { rz: 0, ao: 0, mat: 'stone' })
  P.barrel(k, -0.7, 0.07, 1.2, 1, 0x7a5a3a)
  if (tier >= 1) {
    k.at(-0.55, 0.07, 0.75, 0, () => {
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) k.box(sx * 0.4, 0, sz * 0.35, 0.09, 0.75, 0.09, p.timber)
      k.box(-0.4, 0.05, 0, 0.06, 0.65, 0.7, mix(p.plank, 0.8), { ao: 0.2 })
      roofOn(c, 0, 0.75, 0, 0.8, 0.7, 0.35, 'tile', p.timber)
    })
  }
  if (tier === 2) {
    for (const z of [0.15, 0.55]) k.box(0.95 + z, 0.07, 0.3, 0.05, 0.04, 2.2, p.timber, { ao: 0 })
    for (let i = 0; i < 6; i++) k.box(1.15, 0.07, -0.7 + i * 0.4, 0.8, 0.03, 0.06, p.timber, { ao: 0 })
    P.cart(k, 1.2, 0.1, 0.2, 0, p.stoneLight)
    P.banner(k, 1.4, 0.07, -1.35, 1.7, p.accent, p.gold)
  }
}
