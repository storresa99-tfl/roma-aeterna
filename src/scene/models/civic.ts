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
    const grand = c.era >= 3
    // From the late Republic a basilica flanks the temple, and from the Empire an arch and a honorific column stand in the square.
    if (grand) {
      basilica(c, -2.85, -0.4)
      // Late Empire: a second, larger basilica closes the square on the other side and the forum fills with honorific columns
      if (c.era >= 6) {
        basilica(c, 5.55, -0.4, Math.PI, 1.18, true)
        for (const [px, pz] of [[-1.5, 4.0], [1.7, 4.2], [4.3, 3.8]] as const) {
          k.box(px, 0.1, pz, 0.34, 0.26, 0.34, p.marble, { mat: 'stone', ao: 0.1 })
          k.cyl(px, 0.36, pz, 0.11, 1.25, p.marble, { sides: 6, taper: 0.9, mat: 'stone', ao: 0.12 })
          P.statue(k, px, 1.6, pz, 0.5, p.gold, 0.3)
        }
      }
      if (c.era >= 5) for (const sx of [-1, 1]) k.cyl(sx * 2.2, 0.1, 5.15, 0.12, 1.2, p.marble, { sides: 6, taper: 0.9, mat: 'stone', ao: 0.12 })
      if (c.era >= 4) {
        triumphalArch(c, -0.6, 4.55)
        k.box(3.1, 0.1, 3.9, 0.4, 0.3, 0.4, p.marble, { mat: 'stone', ao: 0.1 })
        k.cyl(3.1, 0.4, 3.9, 0.13, 1.5, p.marble, { sides: 6, taper: 0.9, mat: 'stone', ao: 0.12 })
        P.statue(k, 3.1, 1.9, 3.9, 0.6, p.gold, 0.3)
      }
    }
    k.at(grand ? 0.9 : 0, 0, 0, 0, () => {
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
    if (grand) {
      // Gilded sun disk, marble cornice and two sloping bands on the tympanum.
      k.cylZ(0, top+.68, 2.37, .255, .09, p.gold, { mat: 'glaze', sides: 12 })
      k.cylZ(0, top+.68, 2.43, .14, .06, p.accent, { sides: 8 })
      k.box(0, top+.26, 2.33, 4.26, .08, .13, p.stoneLight, { mat:'stone' })
      for (const s of [-1,1]) {
        k.box(s*1.04, top+.78, 2.35, 2.35, .074, .1, p.gold, { mat:'glaze', rz: -s*.46 })
      }
    }
    // painted frieze and acroteria
    for (let i = 0; i < 6; i++) k.box(-1.8 + i * 0.72, top + 0.02, 2.27, 0.4, 0.17, 0.03, i % 2 ? p.accent : p.gold, { ao: 0 })
    for (const sx of [-1, 0, 1]) k.cone(sx * 2.0, top + 0.28, 2.15, 0.12, 0.34, p.gold, { sides: 4, ao: 0, mat: 'glaze' })
    P.door(k, 0, y, 0.33, 0, 0.9, 1.3, p.door, p.stoneLight)
    // flanking shops and statues
    for (const sx of grand ? [] : [-1, 1]) {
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
    if (grand) for (const sx of [-1, 1]) P.banner(k, sx * 2.55, 0.1, 1.5, 2.3, sx < 0 ? p.accent : 0x3f6e8a, p.gold)
    })
    c.smoke = [grand ? -1.55 : -2.45, 0.1 + 0.9, 3.0]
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

/** Basilica (era 3+): long hall with a raised nave, a lower aisle roof and an open arcade towards the square (+x). */
function basilica(c: Ctx, x: number, z: number, rot = 0, scale = 1, lite = false) {
  const { k, p, v } = c
  const wall = mix(p.walls[v], 1.02)
  const w = 1.7
  const d = 5.0
  const marble = c.era >= 4
  k.at(x, 0, z, rot, () => {
    k.box(0, 0.1, 0, w + 0.3, 0.14, d + 0.3, p.stoneLight, { mat: 'stone', ao: 0.25 })
    // nave (taller) and a side aisle towards the square
    const top = shell(c, w * 0.75, d, 1.45, wall, { x: -0.18, y: 0.24, plinth: 0 })
    roofOn(c, -0.18, top, 0, w * 0.75, d, 0.55, 'tile', wall)
    k.box(0.52, 0.24, 0, 0.46, 0.8, d - 0.2, mix(wall, 0.95), { ao: 0.25 })
    k.wedge(0.5, 1.04, 0, d, 0.3, 0.7, p.tiles[v], { ry: -Math.PI / 2, ao: 0.1, jit: 0.08 })
    // (the second, larger basilica of the Late Empire is drawn with plain pillars to keep the forum within its budget)
    for (let i = 0; i < 5; i++) {
      const zz = -d / 2 + 0.3 + i * (d - 0.6) / 4
      if (marble && !lite) P.column(k, 0.86, 0.24, zz, 0.07, 0.9, p.marble, false)
      else k.cyl(0.86, 0.24, zz, 0.06, 0.88, marble ? p.marble : p.stoneLight, { sides: 5, mat: 'stone' })
    }
    for (const sx of [-1, 1]) {
      k.box(sx*.69-.18,top-.12,0,.1,.11,d+.1,p.accent)
      for (const sz of [-1,1]) k.box(sx*.59-.18,.24,sz*2.52,.12,top-.24,.11,p.stoneLight,{ mat:'stone' })
    }
    k.box(0.86, 1.12, 0, 0.22, 0.1, d - 0.1, p.stoneLight, { mat: 'stone', ao: 0.05 })
    for (let i = 0; i < 3; i++) k.box(-0.18, top - 0.55, -d / 2 + 0.9 + i * 1.6, 0.8, 0.28, 0.04, 0x2c2420, { ao: 0, ry: Math.PI / 2 })
    P.door(k, 0.35, 0.24, d / 2 - 0.02, 0, 0.5, 0.78, p.door, p.stoneLight)
  }, scale)
}

/** Honorific arch standing in the square (era 4+). */
function triumphalArch(c: Ctx, x: number, z: number) {
  const { k, p } = c
  k.at(x, 0.1, z, 0, () => {
    for (const sx of [-1, 1]) {
      k.box(sx * 0.62, 0, 0, 0.5, 1.45, 0.7, p.marble, { mat: 'stone', ao: 0.15 })
      k.box(sx * 0.62, 1.45, 0, 0.58, 0.07, 0.76, p.stoneLight, { mat: 'stone', ao: 0 })
    }
    k.box(0, 1.0, 0, 0.74, 0.5, 0.7, p.marble, { mat: 'stone', ao: 0.1 })
    k.box(0, 1.5, 0, 1.9, 0.3, 0.8, p.marble, { mat: 'stone', ao: 0.1 })
    k.box(0, 1.8, 0, 1.2, 0.34, 0.6, p.stoneLight, { mat: 'stone', ao: 0.1 })
    for (const sx of [-1, 1]) k.cone(sx * 0.9, 1.8, 0, 0.1, 0.26, p.gold, { sides: 4, ao: 0, mat: 'glaze' })
    k.box(0, 2.14, 0, 0.36, 0.2, 0.3, p.gold, { mat: 'glaze', ao: 0 })
  })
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
