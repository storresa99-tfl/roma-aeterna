import { mix } from './palette'
import { ground, roofOn, shell, type Ctx } from './parts'
import * as P from './props'

const dark = 0x2c2420

/** Market (macellum): stalls with striped awnings and wares in the early eras; from era 3 a colonnaded square with a round pavilion. */
export function market(c: Ctx) {
  const { k, p, v, tier, era } = c
  ground(c, 4.3, 4.3, p.paving, 0, 0, 0.08)
  k.box(0, 0.08, 0, 3.6, 0.02, 3.6, mix(p.paving, 1.08), { ao: 0, jit: 0.03 })
  const stall = (x: number, z: number, ry: number, a: number, b: number, ware: number) => k.at(x, 0.08, z, ry, () => {
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) k.cyl(sx * 0.46, 0, sz * 0.3, 0.035, 0.78, p.timber, { sides: 4 })
    k.box(0, 0.32, 0.05, 1.0, 0.07, 0.5, p.plank, { ao: 0.2 })
    k.box(0, 0.38, 0.05, 0.9, 0.12, 0.4, ware, { ao: 0.05, jit: 0.15 })
    for (let i = 0; i < 4; i++) k.box(-0.42 + i * 0.28, 0.78, 0.0, 0.28, 0.035, 0.84, i % 2 ? b : a, { mat: 'cloth', rx: -0.18, ao: 0, jit: 0.02 })
  })
  const wares = [0xd9a23c, 0xa6402f, 0x7d8b52, 0xe2d3ad]
  if (era >= 3) {
    // colonnaded square with a central tholos
    for (const sx of [-1, 1]) for (let i = 0; i < 5; i++) P.column(k, sx * 1.95, 0.08, -1.7 + i * 0.85, 0.07, 0.9, p.marble)
    for (const sx of [-1, 1]) k.box(sx * 1.95, 0.98, 0, 0.26, 0.1, 3.8, p.stoneLight, { mat: 'stone', ao: 0.1 })
    for (const sx of [-1, 1]) k.wedge(sx * 2.1, 1.08, 0, 3.9, 0.26, 0.6, p.tiles[v], { ry: sx > 0 ? Math.PI / 2 : -Math.PI / 2, ao: 0.1, jit: 0.08 })
    k.cyl(0, 0.08, -0.1, 0.62, 0.14, p.stoneLight, { sides: 10, mat: 'stone', ao: 0.2 })
    for (let i = 0; i < 6; i++) {
      const a = i / 6 * Math.PI * 2
      P.column(k, Math.cos(a) * 0.5, 0.22, -0.1 + Math.sin(a) * 0.5, 0.05, 0.72, p.marble)
    }
    k.cone(0, 0.96, -0.1, 0.66, 0.4, p.tiles[v], { sides: 10, ao: 0.1, jit: 0.08 })
    k.ball(0, 1.32, -0.1, 0.06, 0.06, 0.06, p.gold, { ao: 0, mat: 'glaze' })
    stall(-1.05, 1.1, 0.05, p.cloth[0], p.cloth[1], wares[0])
    stall(1.05, 1.1, -0.05, p.cloth[2], p.cloth[1], wares[1])
    if (tier >= 1) stall(-0.85, -1.5, Math.PI, p.cloth[3], p.cloth[1], wares[2])
    if (tier === 2) stall(0.85, -1.5, Math.PI, p.cloth[0], p.cloth[3], wares[3])
  } else {
    stall(-1.15, 0.9, 0.1, p.cloth[0], p.cloth[1], wares[0])
    stall(1.15, 0.9, -0.1, p.cloth[2], p.cloth[1], wares[1])
    stall(-1.15, -0.5, Math.PI / 2 + 0.1, p.cloth[3], p.cloth[1], wares[2])
    stall(1.15, -0.5, -Math.PI / 2 - 0.1, p.cloth[0], p.cloth[3], wares[3])
    if (tier >= 1) stall(0, -1.5, Math.PI, p.cloth[1], p.cloth[0], wares[1])
    if (tier === 2) stall(0, 1.7, 0, p.cloth[2], p.cloth[3], wares[0])
    P.well(k, 0, 0.08, 0, p.tiles[v])
  }
  for (let i = 0; i < 3; i++) P.sack(k, -0.3 + i * 0.3, 0.08, 1.7, 1, [0xd9c9a1, 0xcdb98a, 0xd9b27a][i])
  P.amphora(k, 1.5, 0.08, 1.6, 1.1)
  P.amphora(k, 1.7, 0.08, 1.4, 1, 0xa85a35)
  P.crate(k, -1.6, 0.08, 1.7, 1, p.plank, 0.4)
  P.barrel(k, 1.7, 0.08, -1.5, 1)
  P.banner(k, -1.9, 0.08, 1.9, 2.1, p.accent, p.gold)
  if (tier >= 1) P.ox(k, 1.0, 0.08, -1.3, 1.9)
}

/** Curia: the senate house. Plain timber hall at first, then a high brick-and-plaster hall on a podium with bronze doors, later marble with a portico. */
export function curia(c: Ctx) {
  const { k, p, v, tier, era } = c
  const grand = era >= 3
  const wall = grand ? mix(p.walls[v], 1.04) : mix(p.walls[v], 0.96)
  ground(c, 4.4, 4.4, p.paving, 0, 0, 0.08)
  // podium and steps
  const steps = era >= 1 ? 3 : 1
  for (let i = 0; i < steps; i++) k.box(0, 0.08 + i * 0.12, -0.2, 3.1 - i * 0.2, 0.12, 3.0 - i * 0.2, p.stoneLight, { mat: 'stone', ao: 0.2 })
  const base = 0.08 + steps * 0.12
  for (let i = 0; i < 3; i++) k.box(0, 0.08 + i * 0.12, 1.55 + (2 - i) * 0.2, 1.3 - i * 0.1, 0.12, 0.22, p.stoneLight, { mat: 'stone', ao: 0.2 })
  const h = 1.55 + tier * 0.2
  const top = shell(c, 2.5, 2.7, h, wall, { y: base, z: -0.2, plinth: 0 })
  // tall façade with a pediment, bronze doors and (later) a portico
  const kind = era >= 1 || tier ? 'tile' : p.roofKinds[v]
  roofOn(c, 0, top, -0.2, 2.5, 2.7, 0.78, kind, wall)
  P.door(k, 0, base, 1.17, 0, 0.7, 1.1, 0x8a6a3a, p.stoneLight)
  for (const sx of [-1, 1]) P.window(k, sx * 0.9, base + h * 0.55, 1.17, 0, 0.26, 0.4, [p.accent, 0x4f7a6a, 0x3f6e8a][v])
  if (grand) {
    const cols = tier === 2 ? 6 : 4
    for (let i = 0; i < cols; i++) P.column(k, (i - (cols - 1) / 2) * 0.5, base, 1.6, 0.085, h * 0.92, p.marble)
    k.box(0, base + h * 0.92, 1.5, cols * 0.5 + 0.35, 0.16, 0.7, p.marble, { mat: 'stone', ao: 0.1 })
    k.prism(0, base + h * 0.92 + 0.16, 1.5, cols * 0.5 + 0.3, 0.38, 0.7, p.stoneLight, { mat: 'stone', ao: 0.1 })
    for (const sx of [-1, 1]) k.cone(sx * (cols * 0.25 + 0.1), base + h * 0.92 + 0.16, 1.85, 0.07, 0.24, p.gold, { sides: 4, ao: 0, mat: 'glaze' })
  } else {
    for (const sx of [-1, 1]) k.cyl(sx * 0.7, base, 1.35, 0.08, h * 0.85, p.timber, { sides: 6 })
    k.box(0, base + h * 0.85, 1.35, 1.7, 0.12, 0.3, p.timber, { ao: 0.1 })
  }
  // inscriptions frieze, fasces and banners
  for (let i = 0; i < 6; i++) k.box(-1.0 + i * 0.4, top - 0.3, 1.16, 0.25, 0.14, 0.03, i % 2 ? p.accent : p.gold, { ao: 0, mat: 'glaze' })
  for (const sx of [-1, 1]) {
    k.cyl(sx * 1.55, 0.08, 1.6, 0.05, 0.5, p.timber, { sides: 5 })
    k.box(sx * 1.55, 0.35, 1.6, 0.11, 0.05, 0.11, p.accent, { ao: 0 })
    P.banner(k, sx * 1.75, 0.08, 1.9, 2.0, sx < 0 ? p.accent : 0x3f6e8a, p.gold)
  }
  if (tier >= 1) P.statue(k, -1.45, 0.08, 0.6, 1.1, p.marble, 0.6)
  if (tier >= 2) P.statue(k, 1.45, 0.08, 0.6, 1.1, p.marble, -0.6)
  P.pot(k, -0.55, 0.08, 2.05, 1.2)
  P.pot(k, 0.55, 0.08, 2.05, 1.2, P.green.flower2)
}

/** Academy: a Greek-style college. Courtyard with a peristyle, a domed round hall and a sundial. */
export function academy(c: Ctx) {
  const { k, p, v, tier, era } = c
  ground(c, 4.4, 4.4, p.paving, 0, 0, 0.08)
  const wall = mix(p.walls[v], 1.02)
  const marble = era >= 3
  const colHex = marble ? p.marble : p.stoneLight
  // U-shaped range of rooms around a garden courtyard
  const top = shell(c, 3.6, 0.9, 0.95, wall, { y: 0.08, z: -1.55, plinth: 0.08 })
  roofOn(c, 0, top, -1.55, 3.6, 0.9, 0.5, 'tile', wall)
  for (const sx of [-1, 1]) {
    const t = shell(c, 0.9, 2.4, 0.95, wall, { y: 0.08, x: sx * 1.35, z: 0.2, plinth: 0.08 })
    roofOn(c, sx * 1.35, t, 0.2, 0.9, 2.4, 0.5, 'tile', wall)
  }
  // peristyle columns in front of the wings and a central entrance portico
  for (let i = 0; i < 5; i++) P.column(k, -1.2 + i * 0.6, 0.08, 1.75, 0.07, 1.0, colHex)
  k.box(0, 1.08, 1.75, 3.0, 0.1, 0.3, p.stoneLight, { mat: 'stone', ao: 0.1 })
  k.wedge(0, 1.18, 1.62, 3.1, 0.32, 0.55, p.tiles[v], { ry: Math.PI, ao: 0.1, jit: 0.08 })
  k.prism(0, 1.18, 1.78, 1.2, 0.34, 0.26, colHex, { mat: 'stone', ao: 0.1 })
  // garden with a sundial and bench
  k.box(0, 0.08, 0.1, 1.2, 0.03, 1.4, 0x8aa056, { ao: 0, jit: 0.05 })
  k.cyl(0, 0.1, 0.1, 0.1, 0.4, p.stoneLight, { sides: 6, mat: 'stone', taper: 0.8 })
  k.box(0, 0.5, 0.1, 0.3, 0.025, 0.24, p.gold, { mat: 'glaze', ao: 0, rx: -0.3 })
  P.bush(k, -0.4, 0.08, -0.3, 1)
  P.bush(k, 0.45, 0.08, 0.6, 0.9)
  k.box(-0.4, 0.08, 0.95, 0.5, 0.12, 0.16, p.stoneLight, { mat: 'stone', ao: 0.2 })
  // domed round hall behind
  k.cyl(0, 0.08, -1.65, 0.62, 0.95 + tier * 0.12, mix(wall, 1.05), { sides: 10, taper: 0.97, ao: 0.2 })
  const dome = 1.03 + tier * 0.12
  k.ball(0, 0.08 + dome - 0.28, -1.65, 0.64, 0.5, 0.64, marble ? p.marble : p.stoneLight, { mat: 'stone', ao: 0.1 })
  k.cone(0, 0.08 + dome + 0.2, -1.65, 0.06, 0.26, p.gold, { sides: 4, ao: 0, mat: 'glaze' })
  if (tier >= 1) for (const sx of [-1, 1]) {
    k.cyl(sx * 1.35, 0.08, -1.7, 0.3, 1.3, mix(wall, 1.05), { sides: 8, taper: 0.97, ao: 0.2 })
    k.cone(sx * 1.35, 1.35, -1.7, 0.36, 0.4, p.tiles[v], { sides: 8, ao: 0.1, jit: 0.08 })
  }
  // scrolls and statues of philosophers
  P.statue(k, -1.9, 0.08, 1.9, 1.1, colHex, 0.5)
  P.statue(k, 1.9, 0.08, 1.9, 1.1, colHex, -0.5)
  if (tier === 2) P.statue(k, 0, 0.08, 2.15, 1.1, colHex, 0)
  P.banner(k, -1.95, 0.08, 0.7, 2.1, 0x3f6e8a, p.gold)
  P.pot(k, 1.6, 0.08, 0.7, 1.2)
}

/** Library: a hall with tall arched windows, a domed reading room and scroll stores; steps and columns at the front. */
export function library(c: Ctx) {
  const { k, p, v, tier, era } = c
  ground(c, 4.3, 4.3, p.paving, 0, 0, 0.08)
  const wall = mix(p.walls[v], 1.0)
  const marble = era >= 3
  // steps and a hall flanked by wings
  for (let i = 0; i < 3; i++) k.box(0, 0.08 + i * 0.1, 1.6 + (2 - i) * 0.18, 1.9 - i * 0.14, 0.1, 0.22, p.stoneLight, { mat: 'stone', ao: 0.2 })
  const base = 0.4
  k.box(0, 0.08, -0.1, 3.4, 0.32, 3.1, p.plinth, { mat: 'stone', ao: 0.25 })
  const h = 1.25 + tier * 0.15
  const top = shell(c, 3.0, 2.7, h, wall, { y: base, z: -0.1, plinth: 0 })
  roofOn(c, 0, top, -0.1, 3.0, 2.7, 0.7, 'tile', wall, Math.PI / 2)
  // tall arched windows on the long sides, pairs of columns on the front
  for (const sx of [-1, 1]) for (let i = 0; i < 3; i++) {
    const z = -0.9 + i * 0.8
    k.box(sx * 1.52, base + 0.35, z, 0.05, 0.5, 0.28, dark, { ao: 0 })
    k.cyl(sx * 1.52, base + 0.85, z, 0.14, 0.05, dark, { sides: 6, ao: 0, rz: Math.PI / 2 })
  }
  for (const sx of [-1, 1]) for (const z of [0.0, 0.8]) P.column(k, sx * 0.8, base, 1.55 + z * 0, 0.085, h * 0.95, marble ? p.marble : p.stoneLight)
  k.box(0, base + h * 0.95, 1.5, 2.2, 0.14, 0.5, p.stoneLight, { mat: 'stone', ao: 0.1 })
  k.prism(0, base + h * 0.95 + 0.14, 1.5, 2.1, 0.38, 0.5, p.stoneLight, { mat: 'stone', ao: 0.1 })
  P.door(k, 0, base, 1.26, 0, 0.7, 0.95, p.door, p.stoneLight)
  for (const sx of [-1, 1]) P.window(k, sx * 1.1, base + 0.55, 1.26, 0, 0.26, 0.42, 0x3f6e8a)
  // central reading dome
  k.cyl(0, top, -0.5, 0.7, 0.35, mix(wall, 1.04), { sides: 10, taper: 0.95 })
  k.ball(0, top + 0.12, -0.5, 0.72, 0.5, 0.72, marble ? p.marble : p.stoneLight, { mat: 'stone', ao: 0.1 })
  k.cone(0, top + 0.5, -0.5, 0.06, 0.26, p.gold, { sides: 4, ao: 0, mat: 'glaze' })
  // scrolls on display, statues and banners
  for (const sx of [-1, 1]) for (let i = 0; i < 3; i++) k.cylX(sx * 1.9, 0.2 + i * 0.1, 0.4 - i * 0.04, 0.05, 0.3, 0xe9ddc2, { sides: 6, ao: 0.1 })
  P.statue(k, -1.85, 0.08, 1.8, 1.1, p.marble, 0.5)
  if (tier >= 1) P.statue(k, 1.85, 0.08, 1.8, 1.1, p.marble, -0.5)
  P.banner(k, 1.9, 0.08, 0.5, 2.2, p.accent, p.gold)
  if (tier >= 2) P.banner(k, -1.9, 0.08, 0.5, 2.2, 0x3f6e8a, p.gold)
  P.pot(k, 0.7, 0.08, 2.1, 1.2)
}

/** Temple on a high podium: prostyle front, pediment and altar. Timber and thatch at first, then Tuscan tile, then marble and gold. */
export function temple(c: Ctx) {
  const { k, p, v, tier, era } = c
  ground(c, 4.4, 4.4, p.paving, 0, 0, 0.08)
  const marble = era >= 3
  const colHex = marble ? p.marble : era >= 1 ? p.stoneLight : p.plank
  const wallHex = marble ? p.marble : mix(p.walls[v], 1.0)
  // podium
  const steps = 3 + tier
  let y = 0.08
  for (let i = 0; i < steps; i++) {
    k.box(0, y, -0.2, 3.1 - i * 0.1, 0.14, 3.4 - i * 0.1, p.stoneLight, { mat: 'stone', ao: 0.2 })
    y += 0.14
  }
  for (let i = 0; i < steps; i++) k.box(0, 0.08 + i * 0.14, 1.55 + (steps - 1 - i) * 0.2, 1.4 - i * 0.08, 0.14, 0.24, p.stoneLight, { mat: 'stone', ao: 0.2 })
  // cella and front colonnade (peripteral with the highest level)
  const h = 1.5
  shell(c, 1.9, 2.2, h, wallHex, { y, z: -0.55, plinth: 0, x: 0 })
  const front = 0.7
  const nf = tier >= 1 ? 6 : 4
  for (let i = 0; i < nf; i++) {
    const x = (i - (nf - 1) / 2) * (2.3 / (nf - 1))
    if (era === 0) k.cyl(x, y, front + 0.55, 0.08, h * 0.95, p.timber, { sides: 6 })
    else P.column(k, x, y, front + 0.55, 0.095, h * 0.95, colHex)
  }
  if (tier >= 2) for (const sx of [-1, 1]) for (let i = 0; i < 3; i++) P.column(k, sx * 1.15, y, -0.1 - i * 0.75, 0.095, h * 0.95, colHex)
  const archY = y + h * 0.95
  k.box(0, archY, 0.1, 2.55, 0.16, 2.1 + (tier >= 2 ? 0.7 : 0), colHex === p.plank ? p.timber : p.stoneLight, { mat: era ? 'stone' : 'matte', ao: 0.1 })
  // pediment, tiled roof, acroteria
  const kind = era >= 1 || tier ? 'tile' : p.roofKinds[v]
  roofOn(c, 0, archY + 0.16, 0.0, 2.3, 3.4, 0.82, kind, marble ? p.marble : wallHex, 0)
  k.prism(0, archY + 0.16, front + 0.8, 2.5, 0.72, 0.18, marble ? p.marble : p.stoneLight, { mat: era ? 'stone' : 'matte', ao: 0.1 })
  if (era >= 2) for (const sx of [-1, 0, 1]) k.cone(sx * 1.1, archY + 0.16 + (sx ? 0 : 0.7), front + 0.8, 0.09, 0.28, p.gold, { sides: 4, ao: 0, mat: 'glaze' })
  P.door(k, 0, y, -0.58 + 1.1 + 0.0, 0, 0.6, 1.05, p.door, p.stoneLight)
  // altar with a fire in front, banners and statues
  k.box(0, 0.08, 2.35, 0.5, 0.3, 0.34, p.stoneLight, { mat: 'stone', ao: 0.2 })
  k.cone(0, 0.38, 2.35, 0.13, 0.3, 0xe8872c, { sides: 5, ao: 0, mat: 'glaze' })
  k.cone(0, 0.38, 2.35, 0.07, 0.22, 0xf6d36a, { sides: 4, ao: 0, mat: 'glaze' })
  c.smoke = [0, 0.8, 2.35]
  for (const sx of [-1, 1]) P.banner(k, sx * 1.8, 0.08, 1.3, 2.2, sx < 0 ? p.accent : 0x3f6e8a, p.gold)
  if (tier >= 1) for (const sx of [-1, 1]) P.statue(k, sx * 1.1, 0.08, 2.2, 1.1, p.marble, -sx * 0.5)
  if (tier === 0) P.cypress(k, 1.7, 0.08, -1.5, 1.1)
  P.cypress(k, -1.7, 0.08, -1.5, 1.1)
}

/** Hero statue on a plinth: stepped base, relief, a figure with spear and shield, laurels; equestrian at the highest level. */
export function statue(c: Ctx) {
  const { k, p, tier, era } = c
  ground(c, 3.2, 3.2, p.paving, 0, 0, 0.08)
  const stone = era >= 3 ? p.marble : p.stoneLight
  // stepped base and plinth
  for (let i = 0; i < 3; i++) k.box(0, 0.08 + i * 0.1, 0, 2.0 - i * 0.28, 0.1, 2.0 - i * 0.28, stone, { mat: 'stone', ao: 0.2 })
  const plinthH = 0.85 + tier * 0.25
  k.box(0, 0.38, 0, 0.95, plinthH, 0.95, stone, { mat: 'stone', ao: 0.15 })
  k.box(0, 0.38 + plinthH, 0, 1.1, 0.1, 1.1, stone, { mat: 'stone', ao: 0.05 })
  k.box(0, 0.38 + plinthH - 0.1, 0, 0.99, 0.08, 0.99, p.gold, { ao: 0, mat: 'glaze' })
  // relief panels with painted frieze on the four faces
  for (const [x, z, ry] of [[0, 0.48, 0], [0, -0.48, Math.PI], [0.48, 0, Math.PI / 2], [-0.48, 0, -Math.PI / 2]] as const)
    k.at(x, 0.38 + plinthH * 0.5, z, ry, () => {
      k.box(0, -0.2, 0.01, 0.6, 0.45, 0.03, mix(stone, 0.86), { ao: 0 })
      k.box(0, -0.1, 0.03, 0.3, 0.1, 0.02, p.accent, { ao: 0 })
    })
  const top = 0.38 + plinthH + 0.1
  const metal = era >= 3 ? 0xd9b24a : 0xa8733d
  if (tier >= 2) {
    // equestrian
    P.horse(k, 0, top, 0, 0, 0xb8864a, 0x3a2a1e)
    k.cyl(0, top + 0.52, -0.02, 0.07, 0.3, metal, { sides: 5, mat: 'glaze' })
    k.ball(0, top + 0.84, -0.02, 0.07, 0.08, 0.07, metal, { mat: 'glaze', ao: 0 })
    k.cyl(0.16, top + 0.5, 0.06, 0.012, 0.7, 0x8a6a42, { sides: 4 })
  } else {
    k.at(0, top, 0, 0, () => {
      k.cyl(0, 0, 0, 0.2, 0.7, metal, { sides: 6, taper: 0.7, mat: 'glaze' })
      k.ball(0, 0.68, 0, 0.16, 0.2, 0.15, metal, { mat: 'glaze', ao: 0.05 })
      k.ball(0, 0.94, 0, 0.1, 0.11, 0.1, metal, { mat: 'glaze', ao: 0 })
      k.cone(0, 1.0, 0, 0.09, 0.1, 0xc9b850, { sides: 6, ao: 0, mat: 'glaze' })
      k.cyl(0.26, 0, 0.05, 0.015, 1.25, 0x8a6a42, { sides: 4 })
      k.cone(0.26, 1.24, 0.05, 0.035, 0.12, 0xb7bcc2, { sides: 4, ao: 0 })
      k.cyl(-0.26, 0.2, 0.1, 0.17, 0.05, p.accent, { sides: 8, rx: Math.PI / 2, ao: 0.1 })
      k.box(0, 0.3, -0.16, 0.34, 0.45, 0.04, p.accent, { mat: 'cloth', ao: 0 })
    })
  }
  // laurels and offerings around it
  for (const [x, z] of [[-1.15, 1.0], [1.15, 1.0]] as const) { k.cyl(x, 0.08, z, 0.1, 0.3, p.stone, { sides: 6, taper: 1.2, mat: 'stone' }); P.bush(k, x, 0.36, z, 0.5, 0x5d7a3e) }
  P.pot(k, -0.6, 0.08, 1.3, 1.1)
  P.pot(k, 0.6, 0.08, 1.3, 1.1, P.green.flower2)
  if (tier >= 1) for (const sx of [-1, 1]) P.cypress(k, sx * 1.45, 0.08, -0.4, 1)
}
