import { mix } from './palette'
import { roofAt, roofOn, shell, type Ctx, type Tier } from './parts'
import * as P from './props'

/**
 * Dwelling by era and building level. The city grows from a hut (monarchy) through the atrium house, the domus
 * (from era 2), to the tall insula with shops on the ground floor (from era 4). Levels still add detail within each
 * stage: a level-1 house of the Empire is already an insula, a high-level hut of the Monarchy a timber house.
 */
export function houseStage(era: number, tier: number) {
  const base = era < 2 ? 0 : era < 4 ? 1 : 2
  return Math.min(era === 0 ? 1 : 2, Math.max(base, tier)) as Tier
}
export function house(c: Ctx) {
  const stage = houseStage(c.era, c.tier)
  if (stage === 1 && c.era >= 2) return domus({ ...c, tier: stage })
  if (stage === 2 && c.era >= 4) return tallInsula({ ...c, tier: stage })
  return dwelling({ ...c, tier: stage })
}

function dwelling(c: Ctx) {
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

/** Domus (era 2+): street wall, atrium with a rain pool under a tilted roof, columned garden and tablinum behind. */
function domus(c: Ctx) {
  const { k, p, v, tier, level } = c
  const wall = mix(p.walls[v], 1.02)
  const tile = p.tiles[v]
  const half = 1.75
  const wh = 0.78
  const rich = c.era >= 3 || level % 8 > 3
  // street-side and side walls on a low stone footing
  k.box(0, 0, 0, half * 2 + 0.16, 0.16, half * 2 + 0.16, p.plinth, { mat: 'stone', ao: 0.3 })
  for (const sx of [-1, 1]) k.box(sx * half, 0.16, 0, 0.18, wh, half * 2, wall, { ao: 0.25 })
  k.box(0, 0.16, -half, half * 2, wh, 0.18, wall, { ao: 0.25 })
  for (const sx of [-1, 1]) k.box(sx * (half * 0.62 + 0.15), 0.16, half, half * 0.76 - 0.3, wh, 0.18, wall, { ao: 0.25 })
  k.box(0, 0.16 + wh * 0.8, half, 1.0, wh * 0.2, 0.18, wall, { ao: 0.1 })
  // front rooms (tabernae) with a tilted roof falling to the street
  for (const sx of [-1, 1]) k.wedge(sx * 1.0, wh + 0.16, half - 0.5, 1.5, 0.42, 1.0, tile, { ry: Math.PI, ao: 0.12, jit: 0.08 })
  P.door(k, 0, 0.16, half + 0.06, 0, 0.5, 0.58, p.door, p.plinth)
  P.window(k, -1.1, 0.5, half + 0.1, 0, 0.3, 0.26, [p.accent, 0x4f7a6a, 0x3f6e8a][v])
  P.window(k, 1.1, 0.5, half + 0.1, 0, 0.3, 0.26, [p.accent, 0x4f7a6a, 0x3f6e8a][v])
  // atrium: roof slopes down towards a square opening over the impluvium
  const slopeH = 0.46
  k.wedge(0, wh + 0.16, 0.62, 1.8, slopeH, 0.62, tile, { ao: 0.1, jit: 0.08 })
  k.wedge(-0.82, wh + 0.16, -0.1, 0.9, slopeH, 0.66, tile, { ry: -Math.PI / 2, ao: 0.1, jit: 0.08 })
  k.wedge(0.82, wh + 0.16, -0.1, 0.9, slopeH, 0.66, tile, { ry: Math.PI / 2, ao: 0.1, jit: 0.08 })
  k.box(0, 0.16, -0.1, 1.0, 0.08, 0.9, p.paving, { ao: 0.1 })
  k.box(0, 0.22, -0.1, 0.62, 0.05, 0.5, 0x6fa3b4, { mat: 'glaze', ao: 0 })
  // tablinum and peristyle garden at the back
  const top = shell(c, 2.3, 1.0, 0.72, wall, { z: -1.2, y: 0.16, plinth: 0 })
  roofOn(c, 0, top, -1.2, 2.3, 1.0, 0.45, 'tile', wall, 0)
  for (const sx of [-1.15, 1.15]) for (const z of [-0.55, 0.0]) {
    if (rich) P.column(k, sx * 0.95, 0.16, z - 0.05, 0.06, 0.62, p.marble)
    else k.cyl(sx * 0.95, 0.16, z - 0.05, 0.05, 0.6, p.timber, { sides: 5 })
  }
  if (rich) {
    P.pot(k, -0.4, 0.16, -0.55, 1.1)
    P.pot(k, 0.4, 0.16, -0.55, 1.1, P.green.flower2)
    P.statue(k, 0, 0.16, 0.38, 0.8, p.marble, Math.PI)
  }
  P.awning(k, 0, 0.6, half + 0.08, 0, 0.9, 0.4, p.cloth[0], p.cloth[1])
  P.bush(k, -1.45, 0, -1.45, 1.2)
  P.bush(k, 1.45, 0, 1.5, 1)
  P.cypress(k, 1.5, 0, -1.4, 1)
  if (tier === 2 || c.era >= 4) P.banner(k, -1.2, 0, half + 0.35, 1.2, p.accent, p.gold)
  k.cyl(1.1, 0.16, -0.5, 0.1, 0.34, p.stone, { sides: 5, mat: 'stone' })
  c.smoke = [1.1, 0.16 + 0.42, -0.5]
  if (level % 8 > 5) P.amphora(k, -1.4, 0, 1.25, 1.1)
}

/** Tall insula (era 4+): shops with arches and awnings below, two storeys of balconies above, tiled roof. */
function tallInsula(c: Ctx) {
  const { k, p, v, level } = c
  const wall = mix(p.walls[v], 0.97)
  const shutter = [p.accent, 0x4f7a6a, 0x3f6e8a][v]
  const w = 2.4
  const d = 2.2
  // ground floor: stone piers and arched shop fronts
  k.box(0, 0, 0, w + 0.2, 0.18, d + 0.2, p.plinth, { mat: 'stone', ao: 0.3 })
  const g0 = 0.18
  const gh = 0.82
  k.box(0, g0, 0, w, gh, d, mix(wall, 0.92), { ao: 0.25 })
  for (const x of [-1, 0, 1]) {
    k.box(x * 0.78, g0, d / 2 + 0.01, 0.52, 0.62, 0.05, 0x2c2420, { ao: 0 })
    k.cyl(x * 0.78, g0 + 0.46, d / 2 + 0.01, 0.26, 0.05, 0x2c2420, { sides: 6, ao: 0, rx: Math.PI / 2 })
  }
  for (const x of [-1.2, -0.39, 0.39, 1.2]) k.box(x, g0, d / 2 + 0.04, 0.16, gh, 0.12, p.stoneLight, { mat: 'stone', ao: 0.15 })
  for (const x of [-0.78, 0.78]) P.awning(k, x, g0 + 0.78, d / 2 + 0.1, 0, 0.6, 0.45, p.cloth[x < 0 ? 0 : 2], p.cloth[1])
  P.door(k, 0, g0, d / 2 + 0.08, 0, 0.36, 0.55, p.door, p.timber)
  // two upper storeys, the second slightly set back, with balconies
  const f1 = g0 + gh
  k.box(0, f1, 0, w + 0.1, 0.07, d + 0.1, p.timber, { ao: 0.1 })
  const t1 = shell(c, w, d, 0.82, wall, { y: f1 + 0.07, plinth: 0 })
  const f2 = t1 + 0.04
  k.box(0, t1, 0, w + 0.08, 0.06, d + 0.08, p.timber, { ao: 0.1 })
  const t2 = shell(c, w - 0.2, d - 0.2, 0.78, mix(wall, 1.03), { y: f2 + 0.02, plinth: 0 })
  for (const [y, n] of [[f1 + 0.07, 3], [f2 + 0.02, 2]] as const) {
    for (let i = 0; i < n; i++) {
      const x = (i - (n - 1) / 2) * (n === 3 ? 0.78 : 0.95)
      P.window(k, x, y + 0.3, d / 2 + (n === 3 ? 0.01 : -0.09), 0, 0.3, 0.38, shutter)
    }
  }
  k.box(0, f1 + 0.07, d / 2 + 0.3, w - 0.3, 0.05, 0.5, p.plank, { ao: 0.2 })
  for (let i = 0; i < 7; i++) k.box(-1.0 + i * 0.33, f1 + 0.11, d / 2 + 0.52, 0.04, 0.26, 0.04, p.timber, { ao: 0 })
  for (const sx of [-1, 1]) for (let i = 0; i < 2; i++) P.window(k, sx * (w / 2 + 0.01), f1 + 0.4 + i * 0.86, -0.2 + i * 0.1, sx * Math.PI / 2, 0.3, 0.36, shutter)
  // Late Empire (era 6): the insula gains a third upper storey, so the blocks stand clearly taller than before
  let t3 = t2
  if (c.era >= 6) {
    k.box(0, t2, 0, w - 0.12, 0.06, d - 0.12, p.timber, { ao: 0.1 })
    t3 = shell(c, w - 0.4, d - 0.4, 0.74, mix(wall, 1.0), { y: t2 + 0.08, plinth: 0 })
    for (const x of [-0.45, 0.45]) P.window(k, x, t2 + 0.38, (d - 0.4) / 2 - 0.09, 0, 0.3, 0.36, shutter)
  }
  const rw = c.era >= 6 ? w - 0.4 : w - 0.2
  const rd = c.era >= 6 ? d - 0.4 : d - 0.2
  roofOn(c, 0, t3, 0, rw, rd, 0.82, 'tile', wall)
  P.chimney(k, -0.55, t3, -0.45, roofAt(w + 0.2, 0.82, -0.55) + 0.34, p.stone)
  c.smoke = [-0.55, t3 + roofAt(w + 0.2, 0.82, -0.55) + 0.5, -0.45]
  P.laundry(k, 1.3, -0.6, 1.3, 0.8, f1 + 0.05, p.cloth)
  P.amphora(k, -1.35, 0, 1.3, 1.1)
  P.crate(k, 1.35, 0, 1.3, 1.1, p.plank, 0.3)
  if (level % 8 > 3) P.banner(k, -w / 2 - 0.1, 0, d / 2 + 0.1, 2.1, p.accent, p.gold)
}

/** Granary (horreum): raised plank store, silo and loading dock. Masonry from era 2. */
export function granary(c: Ctx) {
  if (c.era >= 2) return horreum(c)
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

/** Stone horreum (era 2+): long vaulted store on a raised floor, buttresses, a columned loading dock and ventilation slits. */
function horreum(c: Ctx) {
  const { k, p, v, tier, level } = c
  const wall = mix(p.walls[v], 0.96)
  const w = 3.0 + tier * 0.4
  const d = 2.0
  const lift = 0.22
  k.box(0, 0, 0, w + 0.3, lift, d + 0.3, p.plinth, { mat: 'stone', ao: 0.35 })
  const h = 1.15 + tier * 0.12
  k.box(0, lift, 0, w, h, d, wall, { ao: 0.25 })
  // buttresses and slits along both long sides
  const bays = 3 + tier
  for (let i = 0; i <= bays; i++) {
    const x = -w / 2 + w * i / bays
    for (const sz of [-1, 1]) k.box(x, lift, sz * (d / 2 + 0.07), 0.2, h * 0.92, 0.18, p.stoneLight, { mat: 'stone', ao: 0.2 })
  }
  for (let i = 0; i < bays; i++) {
    const x = -w / 2 + w * (i + 0.5) / bays
    for (const sz of [-1, 1]) k.box(x, lift + h * 0.55, sz * (d / 2 + 0.01), 0.1, 0.34, 0.04, 0x2c2420, { ao: 0 })
  }
  k.box(0, lift + h, 0, w + 0.14, 0.08, d + 0.14, p.stoneLight, { mat: 'stone', ao: 0.05 })
  roofOn(c, 0, lift + h + 0.08, 0, d, w, 0.7, 'tile', wall, Math.PI / 2)
  // loading dock with a small colonnade
  k.box(0, 0, d / 2 + 0.62, 2.0, 0.34, 0.7, p.plinth, { mat: 'stone', ao: 0.25 })
  for (const x of [-0.8, -0.27, 0.27, 0.8]) P.column(k, x, 0.34, d / 2 + 0.86, 0.07, 0.95, p.stoneLight)
  k.box(0, 1.29, d / 2 + 0.7, 2.1, 0.1, 0.6, p.stoneLight, { mat: 'stone', ao: 0.1 })
  k.wedge(0, 1.39, d / 2 + 0.72, 2.2, 0.28, 0.7, p.tiles[v], { ry: Math.PI, ao: 0.1, jit: 0.08 })
  k.box(0, lift, d / 2 + 0.005, 0.8, 0.9, 0.05, 0x2c2420, { ao: 0 })
  P.door(k, 0, lift, d / 2 + 0.02, 0, 0.62, 0.88, p.door, p.stoneLight)
  P.banner(k, w / 2 + 0.25, 0, d / 2 + 0.3, 1.9, p.accent, p.gold)
  for (let i = 0; i < 4 + tier * 2; i++) P.sack(k, -1.1 + (i % 4) * 0.3, 0, d / 2 + 1.25 + Math.floor(i / 4) * 0.25, 1, i % 2 ? 0xd9c9a1 : 0xcdb98a)
  P.cart(k, 1.3, 0, d / 2 + 1.35, 0.4)
  if (tier >= 1) P.amphora(k, -1.5, 0, d / 2 + 1.2, 1.1)
  if (tier === 2) {
    k.cyl(-w / 2 - 0.5, 0, -0.2, 0.4, 1.0, mix(wall, 0.95), { sides: 8, taper: 0.95 })
    k.cone(-w / 2 - 0.5, 0.95, -0.2, 0.5, 0.55, p.tiles[v], { sides: 8, jit: 0.08 })
  }
  if (level % 8 > 3) P.ox(k, 1.9, 0, 0.2, 1.2)
}
