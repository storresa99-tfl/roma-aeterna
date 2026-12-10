import { mix } from './palette'
import { dirt, ground, roofOn, shell, type Ctx } from './parts'
import * as P from './props'

const dark = 0x2c2420

/** Port: warehouse and quay on the land side (+z), a pier into the water behind (-z) with moored ships and a treadwheel crane. */
export function port(c: Ctx) {
  const { k, p, v, tier, era } = c
  const stone = era >= 2
  const quay = stone ? p.stoneLight : p.plank
  // quay platform on piles
  ground(c, 4.2, 2.2, dirt, 0, 1.2, 0.07)
  k.box(0, 0, -0.2, 3.6, 0.32, 1.5, quay, { mat: stone ? 'stone' : 'matte', ao: 0.3 })
  for (let i = 0; i < 7; i++) k.box(-1.7 + i * 0.57, 0.31, -0.95, 0.1, 0.07, 0.1, p.timber, { ao: 0 })
  // pier running out behind the quay and stepping down towards the water, with bollards; ships lie alongside its low end
  const steps = 4
  const seg = 1.35 + tier * 0.1
  for (let i = 0; i < steps; i++) {
    const top = 0.26 - i * 0.42
    const z = -0.95 - i * seg - seg / 2
    k.box(0, top - 0.26, z, 0.8, 0.26, seg + 0.02, quay, { mat: stone ? 'stone' : 'matte', ao: 0.3 })
    for (const sx of [-1, 1]) k.cyl(sx * 0.42, top - 1.2 - 0.0, z, 0.05, 1.2, p.timber, { sides: 5, ao: 0.05 })
    if (i >= 1) for (const sx of [-1, 1]) k.cyl(sx * 0.32, top, z + seg * 0.3, 0.045, 0.14, 0x3a2c22, { sides: 5 })
  }
  const lowZ = -0.95 - steps * seg
  // ships alongside the low end of the pier
  P.ship(k, -1.05, -1.22, lowZ + 1.5, 0, 2.6, 0x8a5a33, p.cloth[1], false)
  P.ship(k, 1.05, -1.22, lowZ + 0.9, 0.06, 2.4 + tier * 0.2, 0x6f4a2c, p.cloth[0], era >= 2)
  if (tier >= 2) P.ship(k, -1.85, -1.22, lowZ - 0.4, -0.1, 2.0, 0x7a4d2c, p.cloth[2], false)
  // warehouse (horreum-like) behind the land edge
  const wall = stone ? mix(p.walls[v], 0.95) : p.plank
  const top = shell(c, 2.2, 1.2, 0.85, wall, { x: -0.9, z: 1.15, y: 0.07, plinth: 0.1 })
  roofOn(c, -0.9, top, 1.15, 2.2, 1.2, 0.5, era >= 1 || tier ? 'tile' : p.roofKinds[v], wall, Math.PI / 2 * 0)
  P.door(k, -0.9, 0.17, 1.77, 0, 0.5, 0.68, p.door, p.timber)
  // treadwheel crane (polyspastos) on the quay
  k.at(1.15, 0.3, 0.05, 0, () => {
    k.cyl(0, 0, 0, 0.07, 1.5, p.timber, { sides: 5 })
    k.cyl(0.05, 0.2, 0, 0.3, 0.04, 0x5b3e2a, { sides: 10, rz: Math.PI / 2, ao: 0.05 })
    k.box(-0.34, 1.35, 0, 0.9, 0.07, 0.07, p.timber, { rz: 0.0, ao: 0 })
    k.box(0.6, 1.08, 0, 0.07, 0.07, 1.0, p.timber, { rx: 0, ao: 0, ry: 0 })
    k.cyl(-0.78, 0.7, 0, 0.012, 0.65, 0x4b3524, { sides: 3 })
    P.crate(k, -0.78, 0.5, 0, 0.8, p.plank, 0.3)
  })
  // cargo on the quay
  for (let i = 0; i < 5 + tier * 2; i++) P.amphora(k, -1.5 + (i % 5) * 0.3, 0.32, -0.5 + Math.floor(i / 5) * 0.3, 1, i % 2 ? 0xa85a35 : 0xb9683a)
  P.sack(k, 0.5, 0.32, -0.15, 1)
  P.sack(k, 0.7, 0.32, 0.0, 1)
  P.crate(k, 0.3, 0.32, 0.35, 1.1, p.plank, 0.2)
  P.cart(k, 0.4, 0.07, 1.4, 0.3)
  P.banner(k, 1.8, 0.07, 1.6, 2.2, p.accent, p.gold)
  if (tier >= 1) P.barrel(k, 0.9, 0.32, 0.4, 1.1)
}

/** Baths: vaulted hall with a domed caldarium, furnace chimney, palaestra colonnade and entrance portico. */
export function baths(c: Ctx) {
  const { k, p, v, tier, era } = c
  const marble = era >= 3
  const wall = mix(p.walls[v], 1.03)
  ground(c, 4.4, 4.4, p.paving, 0, 0, 0.08)
  // palaestra courtyard with colonnade at the front
  for (let i = 0; i < 7; i++) P.column(k, -1.8 + i * 0.6, 0.08, 1.9, 0.065, 0.85, marble ? p.marble : p.stoneLight)
  k.box(0, 0.93, 1.9, 3.9, 0.09, 0.26, p.stoneLight, { mat: 'stone', ao: 0.1 })
  for (const sx of [-1, 1]) for (let i = 0; i < 3; i++) P.column(k, sx * 1.8, 0.08, 1.3 - i * 0.6, 0.065, 0.85, marble ? p.marble : p.stoneLight)
  k.box(0, 0.08, 0.5, 3.0, 0.03, 1.4, 0xd9c8a0, { ao: 0, jit: 0.03 })
  k.box(0, 0.1, 0.5, 1.2, 0.04, 0.6, 0x6fa3b4, { mat: 'glaze', ao: 0 })
  // main block: frigidarium with barrel vault
  const hall = shell(c, 2.6, 1.5, 1.35, wall, { y: 0.08, z: -1.2, x: -0.6, plinth: 0.1 })
  k.cylX(-0.6, hall - 0.05, -1.2, 0.74, 2.7, p.tiles[v], { sides: 8, ao: 0.1 })
  for (let i = 0; i < 3; i++) k.box(-1.5 + i * 0.9, 0.5, -0.44, 0.28, 0.5, 0.04, dark, { ao: 0 })
  // caldarium: tall round hall with a dome
  const rt = 1.7 + tier * 0.2
  k.cyl(1.15, 0.08, -1.2, 0.78, rt, mix(wall, 1.04), { sides: 12, taper: 0.96, ao: 0.2 })
  k.ball(1.15, rt - 0.25, -1.2, 0.8, 0.55, 0.8, marble ? p.marble : p.stoneLight, { mat: 'stone', ao: 0.1 })
  k.cone(1.15, rt + 0.3, -1.2, 0.07, 0.26, p.gold, { sides: 4, ao: 0, mat: 'glaze' })
  for (let i = 0; i < 4; i++) {
    const a = 0.9 + i * 0.4
    k.box(1.15 + Math.cos(a) * 0.77, 1.0, -1.2 + Math.sin(a) * 0.77, 0.14, 0.4, 0.04, dark, { ao: 0, ry: -a + Math.PI / 2 })
  }
  // furnace and chimney behind, with its smoke
  k.box(2.0, 0.08, -2.0, 0.7, 0.7, 0.6, p.stone, { mat: 'stone', ao: 0.3 })
  P.chimney(k, 2.0, 0.78, -2.0, 0.9, p.stone)
  c.smoke = [2.0, 1.85, -2.0]
  k.box(1.6, 0.08, -1.95, 0.3, 0.25, 0.3, 0xe8872c, { mat: 'glaze', ao: 0 })
  if (tier >= 1) {
    const t2 = shell(c, 1.2, 1.2, 1.1, wall, { y: 0.08, x: -2.0, z: 0.35, plinth: 0.08 })
    roofOn(c, -2.0, t2, 0.35, 1.2, 1.2, 0.5, 'tile', wall)
  }
  if (tier >= 2) for (const sx of [-1, 1]) P.statue(k, sx * 0.55, 0.08, 1.55, 1.1, p.marble, 0)
  P.banner(k, -2.05, 0.08, 1.9, 2.2, p.accent, p.gold)
  P.banner(k, 2.05, 0.08, 1.9, 2.2, 0x3f6e8a, p.gold)
  P.pot(k, 0, 0.08, 2.1, 1.2)
}

/** Aqueduct: a line of arches (the run is along local X) with the water channel on top; one tier at first, two from the Republic, three at the top level in the Empire. */
export function aqueduct(c: Ctx) {
  const { k, p, tier, era } = c
  const tiers = 1 + (era >= 2 || tier >= 1 ? 1 : 0) + (era >= 4 && tier >= 2 ? 1 : 0)
  const stone = era >= 2 ? p.stoneLight : mix(p.stoneLight, 0.92)
  const stoneDark = mix(stone, 0.86)
  const bays = 4
  const len = 5.3
  const depth = 0.7
  ground(c, len + 0.4, 1.6, dirt, 0, 0, 0.06)
  let y = 0.05
  for (let t = 0; t < tiers; t++) {
    const h = t === 0 ? 1.0 : 0.78
    const n = t === 0 ? bays : bays + 1
    const pierW = t === 0 ? 0.5 : 0.4
    const gap = len / n - pierW
    for (let i = 0; i <= n; i++) {
      const x = -len / 2 + len * i / n
      k.box(x, y, 0, pierW, h, depth, i % 2 ? stoneDark : stone, { mat: 'stone', ao: 0.2, jit: 0.06 })
    }
    const spring = y + h - gap / 2 - 0.2
    for (let i = 0; i < n; i++) {
      const cx = -len / 2 + len * (i + 0.5) / n
      k.box(cx, y, 0, gap, spring - y, depth * 0.3, 0x3a3128, { ao: 0, jit: 0 })
      k.cylZ(cx, spring, 0, gap / 2, depth * 0.3, 0x3a3128, { sides: 8, ao: 0, jit: 0 })
      P.archway(k, cx, spring, 0, gap, depth, 0.18, stone, 7)
      // keystone
      k.box(cx, spring + gap / 2 + 0.01, 0, 0.12, 0.26, depth + 0.04, stoneDark, { mat: 'stone', ao: 0, jit: 0 })
    }
    k.box(0, y + h, 0, len + 0.5, 0.14, depth + 0.1, stone, { mat: 'stone', ao: 0.1 })
    y += h + 0.14
  }
  // the channel (specus) with water, raised at both ends
  k.box(0, y, 0, len + 0.5, 0.1, 0.74, stoneDark, { mat: 'stone', ao: 0.15 })
  for (const sz of [-1, 1]) k.box(0, y + 0.1, sz * 0.3, len + 0.5, 0.16, 0.14, stone, { mat: 'stone', ao: 0.1 })
  k.box(0, y + 0.1, 0, len + 0.4, 0.07, 0.46, 0x6fa3b4, { mat: 'glaze', ao: 0 })
  for (const sx of [-1, 1]) k.box(sx * (len / 2 + 0.05), y + 0.1, 0, 0.6, 0.32, 0.74, stone, { mat: 'stone', ao: 0.1 })
  P.banner(k, len / 2 + 0.2, 0.05, 0.85, 2.1 + tiers * 0.3, p.accent, p.gold)
  P.cypress(k, -len / 2 - 0.1, 0.05, 0.9, 1)
  P.bush(k, len / 2 - 0.9, 0.05, 0.85, 1)
}
