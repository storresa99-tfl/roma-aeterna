import { mix } from './palette'
import { dirt, ground, roofOn, shell, stakes, type Ctx } from './parts'
import * as P from './props'

const dark = 0x2c2420

/** Barracks (castra): palisade and tents in the early eras, a stone fort with gate towers later. */
export function barracks(c: Ctx) {
  const { k, p, v, tier, era } = c
  const stone = era >= 2
  const half = 1.85
  const wh = stone ? 0.78 : 0.95
  ground(c, half * 2 + 0.5, half * 2 + 0.5, dirt, 0, 0, 0.07)
  // enclosure: back and side walls, front wall with a gate gap
  const run = (x: number, z: number, len: number, ry: number) => k.at(x, 0.07, z, ry, () => {
    if (stone) {
      k.box(0, 0, 0, len, wh, 0.24, p.stoneLight, { mat: 'stone', ao: 0.25 })
      for (let i = 0; i < Math.floor(len / 0.4); i++) k.box(-len / 2 + 0.2 + i * 0.4, wh, 0, 0.22, 0.12, 0.26, p.stoneLight, { mat: 'stone', ao: 0.05 })
    } else {
      stakes(c, -len / 2, len / 2, 0, wh, 0.27)
      k.box(0, wh * 0.35, 0.06, len, 0.07, 0.07, p.timber, { ao: 0 })
    }
  })
  run(0, -half, half * 2, 0)
  run(-half, 0, half * 2, Math.PI / 2)
  run(half, 0, half * 2, Math.PI / 2)
  run(-half * 0.62 - 0.12, half, half * 0.76, 0)
  run(half * 0.62 + 0.12, half, half * 0.76, 0)
  // gate: posts or towers
  for (const sx of [-1, 1]) {
    const gx = sx * (half * 0.24 + 0.22)
    if (stone || tier) {
      const t = shell(c, 0.62, 0.62, 1.25, p.stoneLight, { x: gx, z: half, y: 0.07, plinth: 0 })
      k.cone(gx, t, half, 0.46, 0.5, p.tiles[v], { sides: 4, ao: 0.1, ry: Math.PI / 4 })
    } else k.cyl(gx, 0.07, half, 0.09, 1.4, p.timber, { sides: 5 })
  }
  k.box(0, 0.07 + 1.12, half, half * 0.48 + 0.44, 0.1, 0.16, p.timber, { ao: 0.1 })
  // quarters along the back; tents otherwise
  const kind = stone || tier ? 'tile' : p.roofKinds[v]
  const hall = (x: number, z: number, w: number, d: number, ry = 0) => k.at(x, 0.07, z, ry, () => {
    const top = shell(c, w, d, 0.62, stone ? mix(p.walls[v], 0.95) : p.plank, { plinth: 0.1 })
    roofOn(c, 0, top, 0, w, d, 0.5, kind, p.walls[v])
    P.door(k, 0, 0.1, d / 2 + 0.02, 0, 0.32, 0.5, p.door, p.timber)
  })
  if (stone) {
    hall(-0.95, -1.05, 1.5, 0.8)
    hall(0.95, -1.05, 1.5, 0.8)
    if (tier >= 1) hall(-1.2, 0.2, 0.7, 1.4, 0)
    if (tier >= 2) hall(1.2, 0.2, 0.7, 1.4, 0)
  } else {
    for (let i = 0; i < 3 + tier * 2; i++) {
      const x = -1.15 + (i % 3) * 1.15
      const z = -1.0 + Math.floor(i / 3) * 1.0
      k.prism(x, 0.07, z, 0.8, 0.6, 0.9, [0xe2d3ad, 0xd8c79b, 0xcdbb8c][i % 3], { ao: 0.2 })
      k.box(x, 0.07, z + 0.46, 0.2, 0.34, 0.02, dark, { ao: 0 })
    }
  }
  // parade ground, standards, racks
  k.box(0, 0.07, 0.55, 1.6, 0.025, 1.0, mix(dirt, 1.12), { ao: 0, jit: 0.03 })
  P.standard(k, -0.35, 0.07, 0.4, 1.5, p.accent, p.gold)
  if (era >= 2) P.standard(k, 0.35, 0.07, 0.4, 1.5, 0x3f6e8a, p.gold)
  P.weaponRack(k, half - 0.5, 0.07, 0.1, -0.5)
  if (tier >= 1) P.weaponRack(k, -half + 0.5, 0.07, 0.3, 0.5)
  P.crate(k, 1.2, 0.07, -0.2, 1, p.plank, 0.2)
  P.barrel(k, -1.3, 0.07, -0.1, 1)
  if (tier === 2) P.banner(k, 0, 0.07, half + 0.5, 2.4, p.accent, p.gold)
  c.smoke = [0.9, 0.07 + 0.2, -1.0]
}

/** Stables: long open-fronted shed with stalls, horses, hay and a trough; masonry and tiles in later eras. */
export function stables(c: Ctx) {
  const { k, p, v, tier, era } = c
  const wall = era >= 2 ? mix(p.walls[v], 0.97) : p.plank
  const w = 3.4
  const d = 1.5
  ground(c, 4.2, 4.0, dirt, 0, 0, 0.07)
  const z0 = -0.9
  k.box(0, 0.07, z0, w + 0.14, 0.12, d + 0.14, p.plinth, { mat: 'stone', ao: 0.3 })
  const h = 0.9
  k.box(0, 0.19, z0 - d / 2 + 0.06, w, h, 0.12, wall, { ao: 0.25 })
  for (const sx of [-1, 1]) k.box(sx * (w / 2 - 0.06), 0.19, z0, 0.12, h, d, wall, { ao: 0.25 })
  const kind = tier || era >= 1 ? 'tile' : p.roofKinds[v]
  // posts and stall partitions
  const stalls = 3 + (tier ? 1 : 0)
  for (let i = 0; i <= stalls; i++) {
    const x = -w / 2 + 0.06 + (w - 0.12) * i / stalls
    k.box(x, 0.19, z0 + d / 2 - 0.05, 0.1, h, 0.1, p.timber, { ao: 0.1 })
    if (i > 0 && i < stalls) k.box(x, 0.19, z0 - 0.1, 0.05, 0.5, d - 0.4, p.plank, { ao: 0.1 })
  }
  k.box(0, 0.19 + h, z0 + d / 2 - 0.05, w + 0.1, 0.1, 0.12, p.timber, { ao: 0.1 })
  k.at(0, 0.19 + h, z0, 0, () => roofOn(c, 0, 0, 0, d, w, 0.62, kind, wall, Math.PI / 2))
  for (let i = 0; i < stalls; i++) {
    const x = -w / 2 + 0.06 + (w - 0.12) * (i + 0.5) / stalls
    P.horse(k, x, 0.19, z0 + 0.05, i % 2 ? 0.15 : -0.1, [0x8a5a38, 0xc8c0b0, 0x4b3524, 0x9a6a40][(i + v) % 4])
    k.box(x, 0.19, z0 - d / 2 + 0.25, 0.4, 0.14, 0.26, 0xd3ac4f, { ao: 0.1, jit: 0.1 })
  }
  // paddock fence in front with a trough, hay and a cart
  P.fence(k, -1.9, 0.5, -1.9, 1.9, 0.5, p.plank)
  P.fence(k, 1.9, 0.5, 1.9, 1.9, 0.5, p.plank)
  P.fence(k, -1.9, 1.9, -0.3, 1.9, 0.5, p.plank)
  P.fence(k, 0.3, 1.9, 1.9, 1.9, 0.5, p.plank)
  k.box(1.0, 0.07, 0.75, 0.8, 0.2, 0.26, p.plank, { ao: 0.2 })
  k.box(1.0, 0.25, 0.75, 0.66, 0.03, 0.16, 0x6fa3b4, { mat: 'glaze', ao: 0 })
  P.haystack(k, -1.5, 0.07, 0.9, 0.4)
  if (tier >= 1) P.horse(k, 0.2, 0.07, 1.2, -0.7, 0x5a3a28)
  if (tier >= 1) P.cart(k, -0.7, 0.07, 1.05, 0.4)
  if (tier === 2) {
    P.horse(k, -0.9, 0.07, 1.5, 0.7, 0xd0c8b8)
    P.banner(k, w / 2 + 0.1, 0.07, 0.4, 2.0, p.accent, p.gold)
  }
  P.cypress(k, 1.75, 0.07, -1.7, 1)
}

/** Smithy: a work shed with an open forge in front (glowing fire, hood and chimney), anvil, quench barrel and weapons; masonry from the Republic on. */
export function smithy(c: Ctx) {
  const { k, p, v, tier, era } = c
  const wall = era >= 2 ? mix(p.walls[v], 0.9) : p.stone
  const w = 2.7 + tier * 0.3
  const d = 1.4
  ground(c, 3.7, 3.7, dirt, 0, 0, 0.07)
  const z0 = -1.15
  k.box(0, 0.07, z0, w + 0.18, 0.14, d + 0.18, p.plinth, { mat: 'stone', ao: 0.35 })
  const top = shell(c, w, d, 1.05, wall, { y: 0.21, z: z0, plinth: 0 })
  k.at(0, top, z0, 0, () => roofOn(c, 0, 0, 0, w, d, 0.55, era >= 1 || tier ? 'tile' : p.roofKinds[v], wall))
  P.door(k, 0.75, 0.21, z0 + d / 2 + 0.02, 0, 0.5, 0.78, p.door, p.timber)
  // forge in front of the shed: stone hearth, glowing coals, hood and tall chimney
  const fx = -0.75
  const fz = 0.3
  k.box(fx, 0.07, fz, 1.0, 0.5, 0.7, p.stone, { mat: 'stone', ao: 0.3 })
  k.box(fx, 0.57, fz, 0.84, 0.05, 0.54, 0x3a2c22, { ao: 0 })
  k.box(fx, 0.62, fz + 0.04, 0.6, 0.04, 0.36, 0xe8872c, { mat: 'glaze', ao: 0 })
  k.cone(fx - 0.1, 0.64, fz + 0.04, 0.14, 0.3, 0xe8872c, { sides: 5, mat: 'glaze', ao: 0 })
  k.cone(fx + 0.1, 0.64, fz + 0.04, 0.1, 0.22, 0xf6d36a, { sides: 4, mat: 'glaze', ao: 0 })
  k.box(fx, 0.62, fz - 0.28, 0.8, 0.8, 0.14, p.stone, { mat: 'stone', ao: 0.2 })
  k.wedge(fx, 1.42, fz - 0.1, 0.8, 0.3, 0.46, p.stone, { mat: 'stone', ry: Math.PI, ao: 0.1 })
  P.chimney(k, fx, 1.72, fz - 0.28, 0.45, p.stone)
  c.smoke = [fx, 2.35, fz - 0.28]
  k.box(fx - 0.7, 0.07, fz - 0.05, 0.18, 0.3, 0.4, 0x6f4c2f, { ao: 0.1 })
  P.anvil(k, 0.45, 0.07, 0.35)
  P.weaponRack(k, 0.4, 0.21, z0 + d / 2 + 0.2, 0, 0.8)
  P.barrel(k, 1.15, 0.07, 0.5, 1.2, 0x5a4636)
  k.box(1.15, 0.43, 0.5, 0.18, 0.02, 0.18, 0x6fa3b4, { mat: 'glaze', ao: 0 })
  k.ball(-1.5, 0.07, -0.1, 0.4, 0.28, 0.36, 0x2d2a28, { jit: 0.1 })
  P.crate(k, 0.1, 0.07, 1.25, 1.1, p.plank, 0.3)
  P.crate(k, 0.45, 0.07, 1.3, 0.9, p.plank, -0.2)
  if (tier >= 1) {
    k.box(1.2, 0.07, -0.1, 0.5, 0.4, 0.5, p.stone, { mat: 'stone', ao: 0.3 })
    k.box(1.2, 0.47, -0.1, 0.4, 0.04, 0.4, 0xe8872c, { mat: 'glaze', ao: 0 })
    P.anvil(k, -0.1, 0.07, 0.95, 0.9)
  }
  if (tier === 2) {
    k.box(0.2, 0.07, 1.8, 1.5, 0.35, 0.4, p.plank, { ao: 0.15 })
    for (let i = 0; i < 4; i++) k.box(-0.3 + i * 0.33, 0.42, 1.8, 0.05, 0.4, 0.03, 0xb7bcc2, { ao: 0, rz: 0.1 })
    P.banner(k, -w / 2 - 0.2, 0.07, 0.6, 1.9, p.accent, p.gold)
  }
}
