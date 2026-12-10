import type { BuildingKind } from '../../data/buildings'
import { mix } from './palette'
import { dirt, ground, roofOn, shell, stakes, type Ctx } from './parts'
import * as P from './props'

const fire = (c: Ctx, x: number, y: number, z: number, s = 1) => {
  c.k.cone(x, y, z, 0.13 * s, 0.34 * s, 0xe8872c, { sides: 5, ao: 0, mat: 'glaze' })
  c.k.cone(x, y, z, 0.07 * s, 0.24 * s, 0xf6d36a, { sides: 4, ao: 0, mat: 'glaze' })
}

/** Forum (2x2): royal hall of timber and thatch, growing into a columned temple-forum. */
export function forum(c: Ctx) {
  const { k, p, v, tier, level } = c
  const temple = p.colonnade || tier === 2
  const wall = p.walls[v]
  ground(c, 6.5, 6.5, p.paving, 0, 0, 0.1)
  k.box(0, 0.1, 0.5, 5.0, 0.03, 5.2, mix(p.paving, 1.1), { ao: 0, jit: 0.02 })
  for (let i = 0; i < 4; i++) k.box(-2.4 + i * 1.6, 0.1, 3.05, 0.9, 0.03, 0.3, mix(p.paving, 0.88), { ao: 0 })
  if (temple) {
    // podium, cella, colonnade and pediment
    const steps = [[5.2, 4.8, 0.16], [4.8, 4.4, 0.16], [4.4, 4.0, 0.14]]
    let y = 0.1
    for (const [w, d, h] of steps) { k.box(0, y, -0.1, w, h, d, p.stoneLight, { mat: 'stone', ao: 0.2 }); y += h }
    for (let i = 0; i < 3; i++) k.box(0, 0.1 + i * 0.15, 2.45 + (2 - i) * 0.3, 2.4 - i * 0.2, 0.16, 0.34, p.stoneLight, { mat: 'stone', ao: 0.2 })
    const colH = 1.7
    const top = y + colH
    shell(c, 3.0, 2.4, colH + 0.2, wall, { y, z: -0.9, plinth: 0 })
    for (let i = 0; i < 6; i++) P.column(k, -1.85 + i * 0.74, y, 1.8, 0.17, colH, p.marble)
    for (const sx of [-1, 1]) for (const z of [0.8, -0.2, -1.2]) P.column(k, sx * 1.85, y, z, 0.17, colH, p.marble)
    k.box(0, top, 0, 4.3, 0.24, 4.5, p.marble, { mat: 'stone', ao: 0.1 })
    k.box(0, top + 0.24, 0, 4.1, 0.05, 4.3, p.stoneLight, { mat: 'stone', ao: 0 })
    roofOn(c, 0, top + 0.29, 0, 3.9, 4.2, 1.05, 'tile', p.accent)
    // painted frieze and acroteria
    for (let i = 0; i < 6; i++) k.box(-1.8 + i * 0.72, top + 0.02, 2.27, 0.4, 0.17, 0.03, i % 2 ? p.accent : p.gold, { ao: 0 })
    for (const sx of [-1, 0, 1]) k.cone(sx * 2.0, top + 0.28, 2.15, 0.12, 0.34, p.gold, { sides: 4, ao: 0, mat: 'glaze' })
    P.door(k, 0, y, 0.33, 0, 0.9, 1.3, p.door, p.stoneLight)
    // flanking shops and statues
    for (const sx of [-1, 1]) {
      const t = shell(c, 1.2, 1.3, 0.95, mix(wall, 0.95), { x: sx * 2.6, z: -2.5, y: 0.1 })
      roofOn(c, sx * 2.6, t, -2.5, 1.2, 1.3, 0.55, 'tile', wall)
      P.statue(k, sx * 2.75, 0.1, 2.55, 1.2, p.marble, -sx * 0.6)
      P.banner(k, sx * 3.0, 0.1, 1.2, 2.1, v === 1 ? 0x3f6e8a : p.accent, p.gold)
    }
    fire(c, -2.45, 0.1 + 0.42, 3.0, 0.9)
    k.cyl(-2.45, 0.1, 3.0, 0.16, 0.42, p.stone, { sides: 6, taper: 1.2, mat: 'stone' })
    k.cyl(2.45, 0.1, 3.0, 0.16, 0.42, p.stone, { sides: 6, taper: 1.2, mat: 'stone' })
    fire(c, 2.45, 0.1 + 0.42, 3.0, 0.9)
    P.pot(k, -1.3, 0.1, 3.0, 1.3)
    P.pot(k, 1.3, 0.1, 3.0, 1.3, P.green.flower2)
    c.smoke = [-2.45, 0.1 + 0.9, 3.0]
    return
  }
  // timber-and-thatch royal hall
  const h = 1.45 + tier * 0.25
  const kind = tier ? 'tile' : p.roofKinds[v]
  const rise = kind === 'thatch' ? 1.75 : 1.35
  let y = 0.1
  if (tier) {
    k.box(0, y, -0.4, 4.6, 0.16, 4.2, p.stoneLight, { mat: 'stone', ao: 0.2 })
    y += 0.16
    k.box(0, y, 0.8, 4.0, 0.14, 1.6, p.stoneLight, { mat: 'stone', ao: 0.2 })
  }
  const top = shell(c, 3.6, 3.3, h, wall, { y, z: -0.7, plinth: tier ? 0 : 0.2 })
  roofOn(c, 0, top, -0.7, 3.6, 3.3, rise, kind, wall)
  // porch posts and lean-to porch roof
  const py = tier ? y + 0.14 : y + 0.2
  for (let i = 0; i < 4; i++) {
    const x = -1.5 + i
    if (tier) P.column(k, x, py, 1.45, 0.11, h * 0.94, p.stoneLight)
    else k.cyl(x, py, 1.45, 0.1, h * 0.94, p.timber, { sides: 6 })
  }
  k.box(0, py + h * 0.94, 1.45, 3.7, 0.16, 0.2, p.timber, { ao: 0.1 })
  k.wedge(0, py + h * 0.94 + 0.16, 1.15, 3.9, 0.36, 1.05, kind === 'thatch' ? p.thatch[v] : p.tiles[v], { jit: 0.08, ao: 0.1, ry: Math.PI })
  P.door(k, 0, y + (tier ? 0 : 0.2), 0.96, 0, 0.95, 1.1, p.door, p.timber)
  for (const z of [-0.1, -1.3]) P.window(k, 1.82, y + (tier ? 0 : 0.2) + 0.75, z, Math.PI / 2, 0.45, 0.4, [p.accent, 0x4f7a6a, 0x3f6e8a][v])
  if (tier) {
    for (let i = 0; i < 8; i++) k.box(-1.75 + i * 0.5, top - 0.35, 0.97, 0.3, 0.15, 0.03, i % 2 ? p.accent : p.gold, { ao: 0, mat: 'glaze' })
    const t2 = shell(c, 1.3, 2.4, 1.0, mix(wall, 0.94), { x: -2.55, z: -1.1, y })
    roofOn(c, -2.55, t2, -1.1, 1.3, 2.4, 0.7, 'tile', wall)
    P.well(k, 2.5, y, -1.9, p.tiles[v])
    P.pot(k, -1.3, y, 2.25, 1.3)
    P.pot(k, 1.3, y, 2.25, 1.3, P.green.flower2)
    P.statue(k, 2.55, 0.1, 1.5, 1.2, p.marble, -0.6)
  }
  P.banner(k, -2.85, 0.1, 2.2, 2.3, p.accent, p.gold)
  P.banner(k, 2.85, 0.1, 2.2, 2.3, v === 1 ? 0x3f6e8a : p.accent, p.gold)
  // sacred hearth
  k.cyl(2.0, 0.1, 2.6, 0.32, 0.38, p.stone, { sides: 7, taper: 0.85, mat: 'stone' })
  fire(c, 2.0, 0.48, 2.6)
  c.smoke = [2.0, 0.9, 2.6]
  P.ox(k, -2.2, 0.1, 2.5, 0.6)
  P.cart(k, -1.6, 0.1, 2.3, 1.2)
  P.amphora(k, 1.0, 0.1, 2.9, 1.3)
  P.amphora(k, 1.3, 0.1, 2.8, 1.1, 0xa85a35)
  stakes(c, -3.0, -1.2, -2.7, 1.1, 0.28, 0.1)
  stakes(c, 1.2, 3.0, -2.7, 1.1, 0.28, 0.1)
  if (level % 8 > 3) P.sack(k, 0.5, 0.1, 2.9, 1.1)
}

/** City wall segment. It runs along Z so the default camera sees it broadside. */
export function wall(c: Ctx) {
  c.k.at(0, 0, 0, Math.PI / 2, () => wallRun(c))
}
function wallRun(c: Ctx) {
  const { k, p, v, tier } = c
  const half = 1.78
  if (p.palisade) {
    const h = 1.3 + tier * 0.2
    const lift = tier ? 0.35 + (tier - 1) * 0.2 : 0
    if (lift) k.box(0, 0, 0.0, half * 2, lift, 0.6, p.stone, { mat: 'stone', ao: 0.3, jit: 0.06 })
    k.at(0, 0, 0, Math.PI / 2, () => k.prism(0, 0, 0, 1.15, 0.3 + lift * 0.4, half * 2, 0x8e7048, { ao: 0.2, jit: 0.06 }))
    const runs = tier ? [[-half, half]] : [[-half, -0.5], [0.5, half]]
    for (const [a, b] of runs) {
      stakes(c, a, b, 0.14, h, 0.26, lift)
      stakes(c, a + 0.13, b - 0.13, -0.1, h * 0.94, 0.26, lift)
      stakes(c, a, b, -0.32, h * 0.86, 0.3, lift)
    }
    if (!tier) {
      for (const sx of [-1, 1]) k.box(sx * 0.5, 0, 0, 0.17, 2.0, 0.17, p.timber, { ao: 0.15 })
      k.box(0, 1.85, 0, 1.3, 0.14, 0.2, p.timber, { ao: 0.1 })
      k.poly([[-0.4, 1.85, 0.12], [0.4, 1.85, 0.12], [0.4, 1.2, 0.12], [0, 1.0, 0.12], [-0.4, 1.2, 0.12]], p.accent, [0, 0, 1], 1, 'cloth')
      for (const sx of [-1, 1]) k.ball(sx * 0.5, 2.0, 0, 0.07, 0.07, 0.07, p.gold, { ao: 0 })
    }
    for (const [a, b] of runs) for (const f of [0.35, 0.72]) k.box((a + b) / 2, lift + h * f, 0.26, b - a, 0.09, 0.07, p.timber, { ao: 0 })
    if (tier) {
      k.box(0, lift + 0.8, -0.5, half * 2, 0.08, 0.6, p.plank, { ao: 0.2 })
      for (const x of [-1.2, -0.4, 0.4, 1.2]) k.box(x, lift, -0.7, 0.08, 0.8, 0.08, p.timber, { ao: 0 })
    }
    if (tier >= 1) {
      // watchtower
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) k.box(sx * 0.42, lift, sz * 0.42 - 0.1, 0.12, 2.1, 0.12, p.timber)
      k.box(0, lift + 1.45, -0.1, 1.1, 0.09, 1.1, p.plank, { ao: 0.2 })
      for (const s of [-1, 1]) {
        k.box(0, lift + 1.54, s * 0.52 - 0.1, 1.1, 0.4, 0.06, p.plank, { ao: 0.3 })
        k.box(s * 0.52, lift + 1.54, -0.1, 0.06, 0.4, 1.0, p.plank, { ao: 0.3 })
      }
      k.cone(0, lift + 2.15, -0.1, 0.85, 0.7, tier === 2 ? p.tiles[v] : p.thatch[v], { sides: 4, ry: Math.PI / 4, jit: 0.06 })
      P.ladder(k, 0.3, lift, 0.5, 0, 1.5)
      P.banner(k, 0.5, lift + 2.15, -0.45, 0.8, p.accent, p.gold)
    }
    return
  }
  // masonry wall
  const h = 1.35 + tier * 0.3
  k.box(0, 0, 0, half * 2, h, 0.78, p.stone, { mat: 'stone', ao: 0.3, jit: 0.04 })
  for (let i = 0; i < 4; i++) k.box(0, 0.1 + i * h / 4.5, 0.4, half * 2, 0.025, 0.02, mix(p.stone, 0.8), { mat: 'stone', ao: 0 })
  k.box(0, h, 0, half * 2 + 0.04, 0.1, 0.9, p.stoneLight, { mat: 'stone', ao: 0.1 })
  for (let i = 0; i < 7; i++) k.box(-1.5 + i * 0.5, h + 0.1, 0.34, 0.3, 0.26, 0.2, p.stoneLight, { mat: 'stone', ao: 0.2 })
  if (tier >= 1) {
    const th = h + 0.9 + tier * 0.2
    k.box(0, 0, 0.05, 1.3, th, 1.1, mix(p.stone, 1.04), { mat: 'stone', ao: 0.3, jit: 0.03 })
    k.box(0, 0.0, 0.62, 0.62, 0.95, 0.06, 0x241e1a, { ao: 0 })
    k.cylZ(0, 0.95, 0.62, 0.31, 0.06, 0x241e1a, { sides: 8, ao: 0 })
    k.box(0, th, 0.05, 1.5, 0.12, 1.3, p.stoneLight, { mat: 'stone', ao: 0.1 })
    for (const sx of [-1, 0, 1]) for (const sz of [-1, 1]) k.box(sx * 0.6, th + 0.12, sz * 0.55 + 0.05, 0.3, 0.26, 0.2, p.stoneLight, { mat: 'stone', ao: 0.2 })
    P.banner(k, 0.0, th + 0.12, 0.05, 1.1, p.accent, p.gold)
  }
}

/** Under construction: foundation, scaffold, stacked materials. `size` is the plot width in tiles. */
export function construction(c: Ctx, kind: BuildingKind, size: number) {
  const { k, p } = c
  const half = size === 2 ? 2.85 : 1.35
  const hp = size === 2 ? 2.9 : 1.75
  ground(c, half * 2 + 0.3, half * 2 + 0.3, dirt, 0, 0, 0.07)
  const stoneJob = kind === 'wall' || kind === 'quarry' || kind === 'forum'
  // foundation and the first courses
  k.box(0, 0.07, 0, half * 1.3, 0.22, half * 1.2, p.plinth, { mat: 'stone', ao: 0.3 })
  const wallHex = stoneJob ? p.stoneLight : mix(p.walls[c.v], 0.9)
  k.box(-half * 0.2, 0.29, -half * 0.15, half * 0.9, 0.5, half * 0.35, wallHex, { ao: 0.3, mat: stoneJob ? 'stone' : 'matte' })
  k.box(half * 0.28, 0.29, -half * 0.15, half * 0.28, 0.32, half * 0.65, wallHex, { ao: 0.3, mat: stoneJob ? 'stone' : 'matte' })
  // scaffold
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    k.cyl(sx * half * 0.88, 0.07, sz * half * 0.78, 0.055, hp, p.timber, { sides: 5 })
    k.box(sx * half * 0.88, 0.07 + hp * 0.5, sz * half * 0.78, 0.09, 0.07, 0.09, 0x2c2420, { ao: 0 })
  }
  for (const sz of [-1, 1]) {
    const z = sz * half * 0.78
    for (const f of [0.38, 0.72]) k.box(0, 0.07 + hp * f, z, half * 1.78, 0.07, 0.07, p.plank, { ao: 0 })
    k.box(0, 0.07 + hp * 0.38, z, half * 1.78, 0.04, 0.3, mix(p.plank, 0.9), { ao: 0.1 })
  }
  for (const sx of [-1, 1]) {
    const x = sx * half * 0.88
    k.box(x, 0.07 + hp * 0.38, 0, 0.07, 0.07, half * 1.56, p.plank, { ao: 0 })
    k.box(x, 0.07 + hp * 0.38, -half * 0.2, 0.28, 0.05, half * 1.1, mix(p.plank, 1.05), { ao: 0.1 })
  }
  // diagonal braces on the camera-facing side
  k.at(0, 0.07, half * 0.78, 0, () => {
    for (const s of [-1, 1]) k.box(0, 0, 0, 0.06, Math.hypot(half * 1.76, hp * 0.7), 0.06, p.plank, { rz: s * Math.atan2(half * 1.76, hp * 0.7), ao: 0 })
  })
  P.ladder(k, half * 0.3, 0.07, half * 0.9, 0, hp * 0.75)
  // stacked materials
  const n = size === 2 ? 2 : 1
  for (let i = 0; i < 3 * n; i++) k.box(half * 0.55 + (i % 2) * 0.05, 0.07 + Math.floor(i / 2) * 0.11, half * 0.35 + 0.0, 0.7, 0.1, 0.34, [0xd9b27a, 0xc9a266, 0xe2c08a][i % 3], { ao: 0.1 })
  for (let i = 0; i < 4 * n; i++) P.stoneBlock(k, -half * 0.75 + (i % 2) * 0.42, 0.07 + Math.floor(i / 2) * 0.22, half * 0.4 + 0.0, 0.4, 0.2, 0.3, i % 2 ? 0xcfc8b6 : 0xbcb6a4, 0.1 * i)
  P.barrel(k, -half * 0.35, 0.07, half * 0.95, 1)
  P.sack(k, half * 0.1, 0.07, half * 0.95, 1)
  P.sack(k, half * 0.3, 0.07, half * 0.88, 0.9)
  P.logPile(k, half * 0.7, 0.07, -half * 0.45, 0.2, 0.8, 2, p.plank)
  P.banner(k, -half * 0.95, 0.07, half * 0.95, size === 2 ? 2.6 : 1.9, p.accent, p.gold)
}
