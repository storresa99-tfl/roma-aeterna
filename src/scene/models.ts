import * as T from 'three'
import { buildings } from '../data/buildings'
import type { Building } from '../game/types'
import { construction, forum } from './models/civic'
import { Kit } from './models/kit'
import { shadowGeometry, shadowMaterial } from './models/materials'
import { eraAt, paletteFor, type EraId } from './models/palette'
import type { Ctx, Tier } from './models/parts'
import { farm, quarry, sawmill } from './models/works'
import { granary, house } from './models/houses'

export { eraAt, type EraId }

let currentEra: EraId = 0
/** Era used by `model()` when none is passed. The caller must rebuild the city after changing it. */
export function setModelEra(era: EraId) { currentEra = era }

const seeded = (seed: number) => () => {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
  return seed / 0x100000000
}
const kinds = Object.keys(buildings)
const spin = [0, 0.1, -0.13]
const cache = new Map<string, { group: T.Group; smoke?: [number, number, number]; triangles: number }>()

function build(b: Building, era: EraId, tier: Tier) {
  const p = paletteFor(era)
  const construct = !b.level
  const k = new Kit(seeded(kinds.indexOf(b.kind) * 97 + b.variant * 13 + tier * 5 + era * 31 + (construct ? 7 : 0)), p.sat)
  const c: Ctx = { k, p, era, tier, v: b.variant, level: b.level }
  const size = buildings[b.kind].size
  if (construct) construction(c, b.kind, size)
  else switch (b.kind) {
    case 'forum': forum(c); break
    case 'house': house(c); break
    case 'granary': granary(c); break
    case 'farm': farm(c); break
    case 'sawmill': sawmill(c); break
    case 'quarry': quarry(c); break
    case 'wall': break // the wall is a perimeter, drawn by wall-ring.ts; only its building site is a model
  }
  const group = k.build()
  const contact = new T.Mesh(shadowGeometry, shadowMaterial)
  contact.rotation.x = -Math.PI / 2
  contact.position.y = 0.018
  contact.scale.set(size === 2 ? 3.4 : 1.75, size === 2 ? 3.4 : 1.75, 1)
  group.add(contact)
  return { group, smoke: c.smoke, triangles: k.triangles() }
}

/** Triangle count of a building model (for budget checks). */
export function modelTriangles(b: Building, era: EraId = currentEra) {
  return entry(b, era).triangles
}
function entry(b: Building, era: EraId) {
  const tier: Tier = b.level > 16 ? 2 : b.level > 8 ? 1 : 0
  const key = `${b.kind}|${b.level ? tier : 'c'}|${b.variant}|${era}|${b.level % 8 > 3 ? 1 : 0}|${b.level % 8 > 5 ? 1 : 0}`
  let item = cache.get(key)
  if (!item) {
    item = build(b, era, tier)
    cache.set(key, item)
  }
  return item
}

/**
 * Builds the 3D model of a building. The geometry is cached per
 * kind / tier (levels 1-8, 9-16, 17-25) / variant / era and shared between
 * copies; each call returns a fresh Group positioned at the plot centre.
 * `userData.smoke` holds the local chimney position (if any) for smoke effects.
 */
export function model(b: Building, era: EraId = currentEra) {
  const item = entry(b, era)
  const group = new T.Group()
  for (const child of item.group.children) group.add((child as T.Mesh).clone())
  if (b.level && b.kind === 'house') group.rotation.y = spin[b.variant]
  if (item.smoke) group.userData.smoke = new T.Vector3(...item.smoke)
  return group
}
