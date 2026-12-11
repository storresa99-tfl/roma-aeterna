import * as T from 'three'
import { Kit } from './kit'
import { shadowGeometry, shadowMaterial } from './materials'
import { mix, paletteFor, type EraId } from './palette'
import { stakes, type Ctx, type Tier } from './parts'
import * as P from './props'

// Pieces of the city perimeter. The wall is not one building but a ring built from these: straight runs, gates
// and towers. In every piece the wall runs along local X and its outside (the ditch) is local +Z; the base is
// sunk below ground (y < 0) so pieces placed on a slope leave no gaps. Era 0 is a timber palisade; later eras
// masonry (see palette.palisade). Tier follows the wall level (1-8, 9-16, 17-25).
export const pieceLength = 3.7
export type PieceName = 'run' | 'gate' | 'tower'

const seeded = (seed: number) => () => {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
  return seed / 0x100000000
}
const dark = 0x241e1a
/** Late-empire curtain (Aurelian-style, brick-faced): taller from the crisis of the 3rd century, tallest in the Late Empire. */
const aurelian = (era: EraId) => (era >= 6 ? 1.45 : era >= 5 ? 1.2 : 1)
const facing = (c: Ctx) => (c.era >= 6 ? 0xb85a33 : c.era >= 5 ? 0xcf9467 : c.p.stone)

function palisadeRun(c: Ctx) {
  const { k, p, tier } = c
  const half = pieceLength / 2
  const h = 1.45 + tier * 0.25
  const lift = tier ? 0.35 + (tier - 1) * 0.2 : 0
  // earth bank the stakes are driven into
  k.box(0, -0.5, -0.1, pieceLength + 0.1, 0.62, 1.0, 0x7a5c3c, { ao: 0.2, jit: 0.08 })
  if (lift) k.box(0, -0.4, 0, pieceLength + 0.06, lift + 0.4, 0.7, p.stone, { mat: 'stone', ao: 0.3, jit: 0.06 })
  stakes(c, -half, half, 0.16, h, 0.36, lift)
  stakes(c, -half + 0.18, half - 0.18, -0.12, h * 0.93, 0.36, lift)
  for (const f of [0.35, 0.72]) k.box(0, lift + h * f, 0.26, pieceLength, 0.09, 0.07, p.timber, { ao: 0 })
  if (tier) {
    k.box(0, lift + 0.8, -0.5, pieceLength, 0.08, 0.6, p.plank, { ao: 0.2 })
    for (const x of [-1.4, 0, 1.4]) k.box(x, lift, -0.7, 0.08, 0.8, 0.08, p.timber, { ao: 0 })
  }
}

function stoneRun(c: Ctx) {
  const { k, p, tier } = c
  const h = (1.5 + tier * 0.35) * aurelian(c.era)
  const body = facing(c)
  k.box(0, -0.5, 0, pieceLength + 0.1, h + 0.5, 0.8, body, { mat: 'stone', ao: 0.3, jit: 0.04 })
  for (let i = 0; i < 4; i++) k.box(0, 0.1 + i * h / 4.5, 0.41, pieceLength, 0.025, 0.02, mix(body, 0.8), { mat: 'stone', ao: 0 })
  k.box(0, h, 0, pieceLength + 0.05, 0.1, 0.92, p.stoneLight, { mat: 'stone', ao: 0.1 })
  for (let i = 0; i < 7; i++) k.box(-1.5 + i * 0.5, h + 0.1, 0.34, 0.3, 0.26, 0.2, p.stoneLight, { mat: 'stone', ao: 0.2 })
  // Late Empire: a gallery of arched niches along the face and a pale string course (as in the Aurelian walls)
  if (c.era >= 6) {
    for (let i = 0; i < 5; i++) k.box(-1.48 + i * 0.74, h * 0.52, 0.41, 0.34, h * 0.3, 0.03, dark, { ao: 0 })
    k.box(0, h * 0.4, 0.42, pieceLength, 0.06, 0.03, p.stoneLight, { mat: 'stone', ao: 0 })
  }
}

function palisadeTower(c: Ctx) {
  const { k, p, v, tier } = c
  const base = tier ? 0.5 : 0
  if (base) k.box(0, -0.5, 0, 1.7, 0.5 + base, 1.7, p.stone, { mat: 'stone', ao: 0.3, jit: 0.05 })
  k.box(0, -0.5, 0, 1.5, 0.6, 1.5, 0x7a5c3c, { ao: 0.2, jit: 0.08 })
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    k.box(sx * 0.46, base, sz * 0.46, 0.13, 2.45, 0.13, p.timber)
    k.box(sx * 0.46, base + 0.5, sz * 0.46, 0.06, 1.2, 0.06, p.timber, { rz: sx * 0.35, ao: 0 })
  }
  const floor = base + 1.55
  k.box(0, floor, 0, 1.25, 0.09, 1.25, p.plank, { ao: 0.2 })
  for (const s of [-1, 1]) {
    k.box(0, floor + 0.09, s * 0.58, 1.25, 0.42, 0.06, p.plank, { ao: 0.3 })
    k.box(s * 0.58, floor + 0.09, 0, 0.06, 0.42, 1.15, p.plank, { ao: 0.3 })
  }
  k.cone(0, floor + 0.62, 0, 0.92, 0.75, tier === 2 ? p.tiles[v] : p.thatch[v], { sides: 4, ry: Math.PI / 4, jit: 0.06 })
  P.ladder(k, 0.3, base, 0.56, 0, 1.5)
  P.banner(k, 0.62, floor + 0.62, -0.2, 0.7, p.accent, p.gold)
}

function stoneTower(c: Ctx) {
  const { k, p, v, tier } = c
  const th = (2.3 + tier * 0.55) * aurelian(c.era)
  const body = facing(c)
  k.box(0, -0.5, 0, 2.1, th + 0.5, 2.1, mix(body, 1.04), { mat: 'stone', ao: 0.3, jit: 0.03 })
  for (const sx of [-1, 1]) k.box(sx * 1.06, -0.5, 0, 0.1, th + 0.2, 2.2, p.stoneLight, { mat: 'stone', ao: 0.2, jit: 0.02 })
  k.box(0, th * 0.62, 1.07, 0.14, 0.52, 0.03, dark, { ao: 0 })
  if (c.era >= 5) for (const s of [-1, 1]) k.box(s * 0.5, th * 0.3, 1.07, 0.12, 0.4, 0.03, dark, { ao: 0 })
  k.box(0, th, 0, 2.35, 0.12, 2.35, p.stoneLight, { mat: 'stone', ao: 0.1 })
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) {
    const x = -0.85 + i * 0.57
    k.box(x, th + 0.12, s * 1.06, 0.34, 0.28, 0.2, p.stoneLight, { mat: 'stone', ao: 0.2 })
    k.box(s * 1.06, th + 0.12, x, 0.2, 0.28, 0.34, p.stoneLight, { mat: 'stone', ao: 0.2 })
  }
  if (tier === 2 || c.era >= 6) k.cone(0, th + 0.12, 0, 1.18, 1.05, p.tiles[v], { sides: 8, jit: 0.08 })
  else P.banner(k, 0, th + 0.12, 0, 1.1, p.accent, p.gold)
}

function palisadeGate(c: Ctx) {
  const { k, p, tier } = c
  const half = pieceLength / 2
  const h = 1.45 + tier * 0.25
  const lift = tier ? 0.35 + (tier - 1) * 0.2 : 0
  k.box(0, -0.5, -0.1, pieceLength + 0.1, 0.62, 1.0, 0x7a5c3c, { ao: 0.2, jit: 0.08 })
  for (const [a, b] of [[-half, -1.4], [1.4, half]]) {
    if (lift) k.box((a + b) / 2, -0.4, 0, b - a, lift + 0.4, 0.7, p.stone, { mat: 'stone', ao: 0.3, jit: 0.06 })
    stakes(c, a, b, 0.16, h, 0.36, lift)
    stakes(c, a + 0.1, b - 0.1, -0.12, h * 0.93, 0.36, lift)
    k.box((a + b) / 2, lift + h * 0.45, 0.26, b - a, 0.09, 0.07, p.timber, { ao: 0 })
  }
  // great posts, lintel and the two open leaves
  for (const sx of [-1, 1]) {
    k.box(sx * 1.28, -0.4, 0, 0.28, 2.95, 0.28, p.timber)
    k.ball(sx * 1.28, 2.55, 0, 0.1, 0.1, 0.1, p.gold, { ao: 0 })
  }
  k.box(0, 2.18, 0, 3.1, 0.22, 0.3, p.timber, { ao: 0.1 })
  k.box(0, 1.9, 0, 2.5, 0.1, 0.18, p.timber, { ao: 0.1 })
  P.banner(k, 0, 1.78, 0.18, 0.62, p.accent, p.gold)
  for (const s of [-1, 1]) {
    k.at(s * 1.15, 0, 0, s * 1.2, () => {
      k.box(-s * 0.5, 0, 0, 1.0, 1.65, 0.1, mix(p.plank, 0.9), { ao: 0.2 })
      for (const f of [0.3, 0.7]) k.box(-s * 0.5, f * 1.6, 0.06, 1.0, 0.08, 0.04, p.timber, { ao: 0 })
    })
  }
  if (!tier) {
    // hedgehog of crossed stakes beside the causeway
    for (const s of [-1, 1]) {
      k.at(s * 2.2, 0, 1.9, s * 0.5, () => {
        for (const r of [-0.6, 0.6]) k.box(0, 0.05, 0, 0.09, 0.95, 0.09, p.plank, { rz: r, ao: 0 })
        k.box(0, 0.05, 0, 0.09, 0.95, 0.09, p.plank, { rx: 0.7, ao: 0 })
      })
    }
  }
}

function stoneGate(c: Ctx) {
  const { k, p, tier } = c
  const th = (2.3 + tier * 0.55) * aurelian(c.era)
  const h = (1.5 + tier * 0.35) * aurelian(c.era)
  const body = facing(c)
  // curtain on both sides, two towers and the lintel over the passage
  for (const s of [-1, 1]) {
    k.box(s * 1.45, -0.5, 0, 1.4, h + 0.5, 0.8, body, { mat: 'stone', ao: 0.3, jit: 0.04 })
    k.box(s * 1.45, h, 0, 1.4, 0.1, 0.92, p.stoneLight, { mat: 'stone', ao: 0.1 })
    k.box(s * 1.35, -0.5, 0.1, 1.6, th + 0.5, 1.5, mix(body, 1.04), { mat: 'stone', ao: 0.3, jit: 0.03 })
    k.box(s * 1.35, th, 0.1, 1.8, 0.12, 1.7, p.stoneLight, { mat: 'stone', ao: 0.1 })
    for (let i = 0; i < 3; i++) k.box(s * 1.35 - 0.6 + i * 0.6, th + 0.12, 0.88, 0.34, 0.28, 0.2, p.stoneLight, { mat: 'stone', ao: 0.2 })
    k.box(s * 1.35, th * 0.6, 0.86, 0.14, 0.5, 0.03, dark, { ao: 0 })
  }
  k.box(0, 1.75, 0.05, 2.3, th - 1.75 + 0.12, 1.2, mix(body, 0.98), { mat: 'stone', ao: 0.25 })
  k.box(0, 1.55, 0.58, 2.3, 0.18, 0.12, p.stoneLight, { mat: 'stone', ao: 0.1 })
  k.box(0, th + 0.12, 0.05, 2.3, 0.1, 1.3, p.stoneLight, { mat: 'stone', ao: 0.1 })
  P.banner(k, 0, 1.66, 0.62, 0.8, p.accent, p.gold)
  if (tier === 2 || c.era >= 6) for (const s of [-1, 1]) k.cone(s * 1.35, th + 0.12, 0.1, 0.8, 0.9, p.tiles[c.v], { sides: 8, jit: 0.08 })
}

const cache = new Map<string, { group: T.Group; triangles: number }>()
/** Cached geometry of a perimeter piece; callers clone the meshes into a placed Group. */
export function rampartPiece(name: PieceName, era: EraId, tier: Tier) {
  const key = `${name}|${era}|${tier}`
  let item = cache.get(key)
  if (!item) {
    const p = paletteFor(era)
    const k = new Kit(seeded(name.length * 131 + era * 31 + tier * 7), p.sat)
    const c: Ctx = { k, p, era, tier, v: era % 3 as 0 | 1 | 2, level: 1 }
    if (name === 'run') (p.palisade ? palisadeRun : stoneRun)(c)
    else if (name === 'tower') (p.palisade ? palisadeTower : stoneTower)(c)
    else (p.palisade ? palisadeGate : stoneGate)(c)
    item = { group: k.build(), triangles: k.triangles() }
    cache.set(key, item)
  }
  return item
}

/** Soft contact shadow under a placed piece. */
export function pieceShadow(width: number, depth: number) {
  const contact = new T.Mesh(shadowGeometry, shadowMaterial)
  contact.rotation.x = -Math.PI / 2
  contact.position.y = 0.02
  contact.scale.set(width, depth, 1)
  return contact
}
