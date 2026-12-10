import * as T from 'three'
import type { BuildingKind } from '../../data/buildings'
import { Kit } from './kit'
import { mix, paletteFor, type EraId } from './palette'
import * as P from './props'

// Cheap per-plot variation around a building: gardens, fences, trees, firewood, terrace walls. They sit just
// outside the building's own ground slab (local +z is the façade) and change with a small `seed`, so repeated
// houses, farms and workshops do not look identical.
const seeded = (seed: number) => () => {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
  return seed / 0x100000000
}
export const yardSeeds = 6

type Ctx = { k: Kit; p: ReturnType<typeof paletteFor>; seed: number; tier: number }

function garden(c: Ctx, x: number, z: number, ry = 0) {
  const { k, p } = c
  k.at(x, 0, z, ry, () => {
    k.box(0, 0, 0, 1.5, 0.08, 0.9, mix(p.soil, 0.9), { ao: 0.1, jit: 0.06 })
    for (let i = 0; i < 4; i++) {
      const hex = [P.green.leaf, 0x8aa056, p.crops[1], P.green.dark][i % 4]
      for (let j = 0; j < 3; j++) k.ball(-0.52 + i * 0.35, 0.08, -0.25 + j * 0.25, 0.09, 0.1, 0.09, hex, { jit: 0.15, ao: 0.1 })
    }
  })
}
function olive(c: Ctx, x: number, z: number, s: number) {
  const { k, p } = c
  k.cyl(x, 0, z, 0.08 * s, 0.7 * s, p.timber, { sides: 5 })
  k.ball(x, 0.55 * s, z, 0.55 * s, 0.42 * s, 0.55 * s, 0x8c9c62, { jit: 0.2, ao: 0.1 })
}
function terraceWall(c: Ctx, x: number, z: number, len: number, ry = 0) {
  const { k, p } = c
  k.at(x, 0, z, ry, () => {
    k.box(0, -0.1, 0, len, 0.5, 0.28, p.stone, { mat: 'stone', ao: 0.3, jit: 0.05 })
    k.box(0, 0.4, 0, len + 0.04, 0.05, 0.34, p.stoneLight, { mat: 'stone', ao: 0 })
  })
}

const makers: Partial<Record<BuildingKind, (c: Ctx) => void>> = {
  house(c) {
    const { k, p } = c
    switch (c.seed) {
      case 0: garden(c, 0.1, -2.1); P.fence(k, -1.7, -1.6, 1.7, -1.6, 0.4, p.plank); break
      case 1: P.fence(k, -1.8, -1.4, -1.8, 1.5, 0.42, p.plank); P.hen(k, -1.4, 0, 1.2, 2.2); olive(c, -1.7, -2.0, 1); break
      case 2: P.logPile(k, 1.55, 0, -1.5, 0.3, 0.9, 2, p.plank); P.barrel(k, 1.9, 0, -0.7, 1); P.bush(k, -1.6, 0, -1.6, 1.1); break
      case 3: P.laundry(k, -1.9, -1.3, -0.5, -1.9, 0, p.cloth); P.cypress(k, 1.9, 0, -1.4, 1); break
      case 4: terraceWall(c, 0, -2.05, 2.8); P.pot(k, -0.9, 0, 1.9, 1.1); P.pot(k, 0.9, 0, 1.9, 1.1, P.green.flower2); break
      default: P.cypress(k, -1.9, 0, -1.3, 1); P.cypress(k, 1.9, 0, -1.5, 0.85); P.bush(k, 1.5, 0, 1.7, 0.9)
    }
  },
  farm(c) {
    const { k, p } = c
    switch (c.seed) {
      case 0: olive(c, -2.1, -1.9, 1); olive(c, 2.2, -1.7, 0.85); break
      case 1: P.haystack(k, 2.1, 0, -1.9, 0.4); P.haystack(k, 2.7, 0, -1.0, 0.32); P.fence(k, -2.0, -2.1, 1.6, -2.1, 0.4, p.plank); break
      case 2: P.cypress(k, -2.2, 0, -1.2, 1.1); P.cypress(k, -2.2, 0, 0.1, 0.9); P.bush(k, 2.1, 0, -1.9, 1.2); break
      case 3: garden(c, -2.4, 0.4, Math.PI / 2); P.sheep(k, 2.3, 0, 1.2, 0.5); P.sheep(k, 2.8, 0, 0.5, -0.8); break
      case 4: olive(c, 2.2, 1.0, 1); olive(c, 2.4, -0.8, 0.9); P.barrel(k, -2.0, 0, -1.8, 1); break
      default: P.fence(k, 2.0, -2.0, 2.0, 1.8, 0.42, p.plank); P.hen(k, 2.5, 0, 0.4, 1.8); P.hen(k, 2.35, 0, -0.5, 4)
    }
  },
  sawmill(c) {
    const { k, p } = c
    switch (c.seed) {
      case 0: P.logPile(k, 2.0, 0, -1.2, 1.2, 1.2, 3, 0x8a5a33); break
      case 1: P.cart(k, 2.1, 0, 0.3, 0.9, 0xc9a266); P.barrel(k, -2.0, 0, -1.5, 1); break
      case 2: for (let i = 0; i < 4; i++) k.box(-2.1, i * 0.1, -0.4, 0.9, 0.08, 0.5, [0xd9b27a, 0xc9a266][i % 2], { ao: 0.1 }); break
      case 3: P.cypress(k, 2.2, 0, -1.4, 1.1); P.logPile(k, -2.0, 0, 0.9, 0.2, 1.0, 2, 0x9a6a3c); break
      case 4: P.fence(k, -2.1, -2.0, 2.1, -2.0, 0.4, p.plank); break
      default: P.logPile(k, 2.0, 0, 0.8, 0.5, 1.2, 2, 0x8a5a33); P.bush(k, -2.0, 0, -1.7, 1)
    }
  },
  quarry(c) {
    const { k } = c
    switch (c.seed) {
      case 0: for (let i = 0; i < 5; i++) P.stoneBlock(k, 2.0 + (i % 2) * 0.5, 0.0 + Math.floor(i / 2) * 0.22, -1.6 + (i % 3) * 0.2, 0.5, 0.22, 0.36, i % 2 ? 0xcfc8b6 : 0xbcb6a4, i * 0.4); break
      case 1: k.ball(-2.1, 0, -1.2, 0.7, 0.5, 0.6, 0xa59d8c, { mat: 'stone', jit: 0.1 }); k.ball(-1.7, 0, -1.9, 0.5, 0.35, 0.45, 0x9f9a8e, { mat: 'stone' }); break
      case 2: P.cart(k, 2.1, 0, 0.2, 0.2, 0xcfc8b6); break
      case 3: P.barrel(k, -2.0, 0, 1.3, 1, 0x7a5a3a); P.stoneBlock(k, 2.1, 0, 1.4, 0.45, 0.25, 0.35, 0xbcb6a4, 0.5); break
      case 4: for (let i = 0; i < 3; i++) k.ball(2.0 + i * 0.4, 0, -1.7 + (i % 2) * 0.4, 0.3, 0.18, 0.28, 0xa59d8c, { mat: 'stone', jit: 0.12 }); break
      default: P.cypress(k, -2.1, 0, -1.3, 1)
    }
  },
  granary(c) {
    const { k, p } = c
    switch (c.seed) {
      case 0: P.cart(k, -2.1, 0, 0.9, 0.5); break
      case 1: for (let i = 0; i < 4; i++) P.sack(k, 2.0 + (i % 2) * 0.3, 0, -0.6 + i * 0.3, 1); break
      case 2: P.fence(k, -2.0, -1.8, -2.0, 1.6, 0.42, p.plank); P.hen(k, -1.6, 0, 1.4, 0.4); break
      case 3: olive(c, 2.1, -1.5, 1); P.amphora(k, -2.0, 0, 0.8, 1.2); break
      case 4: P.haystack(k, -2.1, 0, -1.2, 0.4); break
      default: P.bush(k, -2.0, 0, 1.3, 1); P.amphora(k, 2.0, 0, 1.1, 1)
    }
  },
  forum(c) {
    const { k, p } = c
    // open square in front: market stalls and a well; the paved ground itself is a decal drawn by the city view
    for (const s of [-1, 1]) {
      k.at(s * 4.3, 0, 3.6, -s * 0.5, () => {
        k.box(0, 0.1, 0, 1.3, 0.5, 0.65, mix(p.plank, 0.9), { ao: 0.2 })
        for (const sx of [-1, 1]) k.box(sx * 0.6, 0, -0.3, 0.07, 1.3, 0.07, p.timber, { ao: 0.1 })
        P.awning(k, 0, 1.2, 0.0, 0, 1.5, 0.9, c.seed % 2 ? p.cloth[0] : p.cloth[2], p.cloth[1])
        P.amphora(k, -0.35, 0.6, 0, 0.8)
        P.sack(k, 0.35, 0.6, 0, 0.8)
      })
    }
    P.well(k, 0.4, 0, 6.0, p.tiles[1])
    P.pot(k, -2.2, 0, 4.4, 1.2)
    P.pot(k, 2.2, 0, 4.4, 1.2, P.green.flower2)
  },
}

const cache = new Map<string, T.Group>()
/** Cached prop set for a kind; `seed` picks one of `yardSeeds` variants. */
export function yardProps(kind: BuildingKind, era: EraId, seed: number, tier: number) {
  const make = makers[kind]
  if (!make) return
  const key = `${kind}|${era}|${seed % yardSeeds}|${tier}`
  let group = cache.get(key)
  if (!group) {
    const p = paletteFor(era)
    const k = new Kit(seeded(seed * 53 + kind.length * 7 + era), p.sat)
    make({ k, p, seed: seed % yardSeeds, tier })
    group = k.build()
    cache.set(key, group)
  }
  const out = new T.Group()
  for (const child of group.children) out.add((child as T.Mesh).clone())
  return out
}
