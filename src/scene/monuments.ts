import * as T from 'three'
import type { District } from '../data/districts'
import { shadowGeometry, shadowMaterial } from './models/materials'
import { Kit } from './models/kit'
import { mix, paletteFor, type EraId } from './models/palette'
import * as P from './models/props'

// Landmarks of Rome that grow with the eras. They are not buildings of the player: they simply appear in the
// city once their district is open and their time has come, and they get richer in later eras. They are cheap
// and stylised (each well under 3k triangles) and share the painterly materials of the buildings.
//  - Temple of Jupiter Optimus Maximus on the Capitoline (from the Republic, 509 BC): timber-and-terracotta, later
//    marble with a gilded roof and a quadriga on the pediment.
//  - Circus Maximus, in the hollow between the Palatine and the Aventine: wooden stands at first, stone arcades and
//    marble, then obelisks on the spina.
//  - Colosseum, in the valley east of the Forum, from 80 AD.
export type MonumentId = 'jupiter' | 'circus' | 'colosseum'
export type MonumentSpec = {
  id: MonumentId
  x: number
  z: number
  /** Turn of the model (radians about Y), like the plot slots. */
  rot: number
  /** Radius of the ground it needs (world units). */
  radius: number
  /** Half of the length of its long axis (a capsule of `radius` around it is what it covers). */
  half: number
  needs: readonly District[]
  /** First year it exists. */
  from: number
  /** Forum level required (it is a prosperity milestone as well as a date). */
  forum: number
}
export const monuments: readonly MonumentSpec[] = [
  { id: 'jupiter', x: -17.0, z: -24.5, rot: 1.8, radius: 2.5, half: 0, needs: ['capitoline'], from: -509, forum: 2 },
  { id: 'circus', x: 11.0, z: 19.0, rot: 0.4, radius: 2.3, half: 5.6, needs: ['palatine', 'aventine'], from: -600, forum: 3 },
  { id: 'colosseum', x: 17.0, z: -25.0, rot: 0.2, radius: 4.0, half: 0, needs: ['forum'], from: 80, forum: 6 },
]

/** Which landmarks stand in the city at that moment. */
export function visibleMonuments(year: number, districts: readonly District[], forumLevel: number): MonumentSpec[] {
  return monuments.filter(m => year >= m.from && forumLevel >= m.forum && m.needs.every(id => districts.includes(id)))
}

const seeded = (seed: number) => () => {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
  return seed / 0x100000000
}

function jupiter(k: Kit, era: EraId) {
  const p = paletteFor(era)
  const marble = era >= 3
  const colHex = era <= 1 ? mix(p.stoneLight, 0.95) : marble ? p.marble : p.stoneLight
  const roof = era >= 4 ? 0xd9b24a : era >= 3 ? 0xc99a3a : p.tiles[0]
  // retaining platform and a broad stair
  k.box(0, 0, 0, 5.4, 0.3, 5.2, mix(p.stone, 0.92), { mat: 'stone', ao: 0.3 })
  for (let i = 0; i < 4; i++) k.box(0, 0.3 + i * 0.12, -0.1, 4.6 - i * 0.12, 0.12, 4.4 - i * 0.12, p.stoneLight, { mat: 'stone', ao: 0.2 })
  for (let i = 0; i < 4; i++) k.box(0, 0.3 + i * 0.12, 2.1 + (3 - i) * 0.22, 1.9 - i * 0.1, 0.12, 0.24, p.stoneLight, { mat: 'stone', ao: 0.2 })
  const y = 0.78
  // three cellae side by side (Jupiter, Juno, Minerva), wider in the middle
  const wall = mix(p.walls[0], 1.04)
  k.box(0, y, -0.9, 3.7, 1.55, 1.9, wall, { ao: 0.25 })
  k.box(0, y, -0.9, 1.3, 1.62, 1.95, mix(wall, 1.05), { ao: 0.25 })
  // front colonnade: six columns wide, three deep, Tuscan proportions
  const h = 1.5
  for (let i = 0; i < 6; i++) P.column(k, -1.75 + i * 0.7, y, 1.45, 0.11, h, colHex, false)
  for (const sx of [-1, 1]) for (let i = 0; i < 2; i++) P.column(k, sx * 1.75, y, 0.55 - i * 0.8, 0.11, h, colHex, false)
  k.box(0, y + h, 0.05, 4.1, 0.2, 3.1, marble ? p.marble : p.stoneLight, { mat: 'stone', ao: 0.1 })
  // wide, low pediment and a roof that overhangs
  k.prism(0, y + h + 0.2, 1.4, 4.1, 0.78, 0.2, marble ? p.marble : p.stoneLight, { mat: 'stone', ao: 0.1 })
  k.at(0, y + h + 0.2, -0.1, 0, () => k.roof({ w: 4.1, d: 3.2, h: 0.72, colors: [roof, mix(roof, 0.9), mix(roof, 1.08), mix(roof, 0.96)], gable: marble ? p.marble : p.stoneLight }))
  // acroteria: terracotta chariot group (gilded later), antefixes along the edge
  const chariot = era >= 3 ? 0xe0b246 : 0xb9683a
  k.at(0, y + h + 0.92, 1.4, 0, () => {
    k.box(0, 0, 0, 0.5, 0.12, 0.34, chariot, { mat: 'glaze', ao: 0 })
    for (const sx of [-1, 1]) P.horse(k, sx * 0.28, 0.04, 0, 0, chariot, mix(chariot, 0.8))
    k.cyl(0, 0.12, -0.05, 0.07, 0.3, chariot, { sides: 5, mat: 'glaze', ao: 0 })
    k.ball(0, 0.42, -0.05, 0.06, 0.07, 0.06, chariot, { mat: 'glaze', ao: 0 })
  })
  P.door(k, 0, y, 0.07, 0, 0.55, 1.0, era >= 4 ? 0xb88a34 : p.door, p.stoneLight)
  // altar fire and banners
  k.box(0, 0.3, 3.45, 0.7, 0.3, 0.45, p.stoneLight, { mat: 'stone', ao: 0.2 })
  k.cone(0, 0.6, 3.45, 0.15, 0.34, 0xe8872c, { sides: 5, mat: 'glaze', ao: 0 })
  for (const sx of [-1, 1]) {
    P.banner(k, sx * 2.5, 0.3, 2.45, 2.4, sx < 0 ? p.accent : 0x3f6e8a, p.gold)
    P.statue(k, sx * 1.5, 0.3, 3.0, 1.1, p.marble, -sx * 0.4)
  }
  if (era >= 4) for (const sx of [-1, 1]) k.cyl(sx * 2.45, 0.3, 3.3, 0.12, 1.4, p.marble, { sides: 8, taper: 0.9, mat: 'stone' })
}

function circus(k: Kit, era: EraId) {
  const p = paletteFor(era)
  const stone = era >= 3
  const seats = stone ? mix(p.stoneLight, 1.0) : p.plank
  const frame = stone ? mix(p.stone, 0.92) : p.timber
  const half = 5.6
  const w = 2.2
  // sand track and the spina
  k.box(0, 0, 0, half * 2 + 1.0, 0.1, w * 2 + 0.6, 0xd9c08a, { ao: 0, jit: 0.04 })
  k.box(0, 0.1, 0, half * 1.35, 0.14, 0.34, stone ? p.stoneLight : p.plank, { mat: stone ? 'stone' : 'matte', ao: 0.15 })
  for (const sx of [-1, 1]) {
    k.cyl(sx * half * 0.72, 0.1, 0, 0.14, 0.5, p.stoneLight, { sides: 6, taper: 0.6, mat: 'stone' })
    k.cone(sx * half * 0.72, 0.6, 0, 0.14, 0.2, p.stone, { sides: 6 })
  }
  // obelisks (Augustus, later Constantius) and statues along the spina
  if (era >= 4) for (const x of [-0.8, 0.9]) {
    k.box(x, 0.24, 0, 0.2, 0.18, 0.2, p.stoneLight, { mat: 'stone', ao: 0.1 })
    k.cyl(x, 0.42, 0, 0.065, 1.3, 0xd7a08a, { sides: 4, taper: 0.55, mat: 'stone', ao: 0.1 })
    k.cone(x, 1.72, 0, 0.04, 0.12, p.gold, { sides: 4, ao: 0, mat: 'glaze' })
  }
  else for (const x of [-0.8, 0.9]) P.statue(k, x, 0.24, 0, 0.8, p.stoneLight, 0)
  // long stands on both sides, rising in steps, with an arcade or timber frame in front
  for (const sz of [-1, 1]) {
    const z0 = sz * (w + 0.3)
    for (let r = 0; r < 4; r++) {
      k.box(0, r * 0.2, z0 + sz * (0.3 + r * 0.26), half * 2 + 0.4 - r * 0.05, 0.2, 0.28, mix(seats, 0.9 + (r % 2) * 0.12), { mat: stone ? 'stone' : 'matte', ao: 0.18, jit: 0.04 })
    }
    k.box(0, 0, z0 + sz * 0.05, half * 2 + 0.5, 0.45, 0.16, frame, { mat: stone ? 'stone' : 'matte', ao: 0.3 })
    if (stone) for (let i = 0; i < 13; i++) k.box(-half + 0.1 + i * (half * 2 - 0.2) / 12, 0.05, z0 + sz * 0.14, 0.22, 0.34, 0.03, 0x2c2420, { ao: 0 })
    else for (let i = 0; i <= 12; i++) k.box(-half - 0.1 + i * (half * 2 + 0.2) / 12, 0, z0 + sz * (1.2 + 0.2), 0.08, 0.95, 0.08, p.timber, { ao: 0.1 })
    if (era >= 3) k.box(0, 0.8, z0 + sz * 1.35, half * 2, 0.07, 0.16, p.marble, { mat: 'stone', ao: 0 })
  }
  // curved end (east) and the starting gates (west)
  const n = 7
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + Math.PI * (i + 0.5) / n
    for (let r = 0; r < 3; r++) {
      const rr = w + 0.35 + r * 0.26
      k.at(half + Math.cos(a) * rr, r * 0.2, Math.sin(a) * rr, -a + Math.PI / 2, () => k.box(0, 0, 0, 1.5, 0.2, 0.3, mix(seats, 0.92 + (r % 2) * 0.1), { mat: stone ? 'stone' : 'matte', ao: 0.15 }))
    }
  }
  for (let i = 0; i < 6; i++) {
    const z = (i - 2.5) * 0.7
    k.box(-half - 0.15, 0.1, z, 0.55, 0.62, 0.5, stone ? p.stoneLight : p.plank, { mat: stone ? 'stone' : 'matte', ao: 0.2 })
    k.box(-half + 0.14, 0.1, z, 0.04, 0.4, 0.34, 0x2c2420, { ao: 0 })
  }
  k.box(-half - 0.2, 0.74, 0, 0.7, 0.14, 4.4, stone ? p.marble : p.timber, { mat: stone ? 'stone' : 'matte', ao: 0.1 })
  if (era >= 4) {
    // imperial box and awnings
    k.box(0, 0.8, -w - 0.3 - 1.0, 1.3, 0.34, 0.9, p.marble, { mat: 'stone', ao: 0.1 })
    for (let i = 0; i < 4; i++) k.box(-0.45 + i * 0.3, 1.2, -w - 0.3 - 1.0, 0.3, 0.04, 1.0, i % 2 ? p.cloth[1] : p.cloth[0], { mat: 'cloth', ao: 0, rx: 0.1 })
  }
  for (const [x, z] of [[-half + 0.6, w + 2.2], [half - 1.2, -w - 1.9], [2.3, w + 2.1]] as const) P.banner(k, x, 0, z, 1.9, p.accent, p.gold)
  P.cypress(k, 0, 0, w + 2.4, 1)
}

function colosseum(k: Kit, era: EraId) {
  const p = paletteFor(era)
  const travertine = mix(p.stoneLight, era >= 5 ? 0.86 : 1.0)
  const rx = 3.6
  const rz = 2.8
  const bays = 18
  const tiers = [{ y: 0.0, h: 0.95, arch: 0.55 }, { y: 0.95, h: 0.85, arch: 0.5 }, { y: 1.8, h: 0.8, arch: 0.46 }]
  // arena floor and the ring of the seating bowl inside
  k.box(0, 0, 0, rx * 1.6, 0.1, rz * 1.6, 0xd9c08a, { ao: 0, jit: 0.03 })
  for (let r = 0; r < 3; r++) {
    const f = 0.92 - r * 0.09
    for (let i = 0; i < 14; i++) {
      const a = i / 14 * Math.PI * 2
      k.at(Math.cos(a) * rx * f * 0.88, 0.1 + r * 0.32, Math.sin(a) * rz * f * 0.88, -a + Math.PI / 2, () => k.box(0, 0, 0, rx * f * 0.46, 0.34, 0.3, mix(p.stone, 0.95 + (r % 2) * 0.06), { mat: 'stone', ao: 0.2 }))
    }
  }
  // outer wall: three tiers of arches around the ellipse, then an attic with small windows
  for (const t of tiers) {
    for (let i = 0; i < bays; i++) {
      const a = (i + 0.5) / bays * Math.PI * 2
      const nx = Math.cos(a) / rx
      const nz = Math.sin(a) / rz
      const ry = Math.atan2(nx, nz)
      const px = Math.cos(a) * rx
      const pz = Math.sin(a) * rz
      const len = Math.PI * 2 * Math.hypot(rx * Math.sin(a), rz * Math.cos(a)) / bays
      k.at(px, t.y, pz, ry, () => {
        k.box(0, 0, 0, len * 1.04, t.h, 0.36, i % 2 ? mix(travertine, 0.94) : travertine, { mat: 'stone', ao: 0.2, jit: 0.04 })
        k.box(0, 0.1, 0.18, len * 0.5, t.h * t.arch + 0.2, 0.03, 0x2c2420, { ao: 0, jit: 0 })
      })
    }
  }
  for (let i = 0; i < bays; i++) {
    const a = (i + 0.5) / bays * Math.PI * 2
    const ry = Math.atan2(Math.cos(a) / rx, Math.sin(a) / rz)
    const len = Math.PI * 2 * Math.hypot(rx * Math.sin(a), rz * Math.cos(a)) / bays
    k.at(Math.cos(a) * rx, 2.6, Math.sin(a) * rz, ry, () => {
      k.box(0, 0, 0, len * 1.05, 0.7, 0.34, mix(travertine, 0.9), { mat: 'stone', ao: 0.15 })
      if (era >= 4 && i % 2 === 0) k.cyl(len * 0.52, 0.55, 0.02, 0.025, 0.6, p.timber, { sides: 4 })
    })
  }
  // velarium: coloured awning cloth around the top edge
  for (let i = 0; i < 12; i++) {
    const a = i / 12 * Math.PI * 2
    k.at(Math.cos(a) * rx * 0.72, 3.35, Math.sin(a) * rz * 0.72, -a + Math.PI / 2, () => k.box(0, 0, 0, 0.62, 0.03, 1.2, i % 2 ? p.cloth[1] : p.cloth[0], { mat: 'cloth', ao: 0, rx: -0.35 }))
  }
  P.statue(k, 0, 0, rz + 0.8, 1.1, p.stoneLight, 0)
  for (const [x, z] of [[-rx - 0.9, 0.2], [rx + 0.9, -0.3]] as const) P.banner(k, x, 0, z, 2.6, p.accent, p.gold)
}

const makers: Record<MonumentId, (k: Kit, era: EraId) => void> = { jupiter, circus, colosseum }
const cache = new Map<string, { group: T.Group; triangles: number }>()

/** The landmark model, centred on its spot (cached by id and era; each call returns a fresh group). */
export function monumentModel(id: MonumentId, era: EraId) {
  const key = `${id}|${era}`
  let item = cache.get(key)
  if (!item) {
    const k = new Kit(seeded(id.length * 131 + era * 17), paletteFor(era).sat)
    makers[id](k, era)
    const group = k.build()
    const spec = monuments.find(m => m.id === id)!
    const contact = new T.Mesh(shadowGeometry, shadowMaterial)
    contact.rotation.x = -Math.PI / 2
    contact.position.y = 0.02
    contact.scale.set(spec.radius * 1.4 + spec.half * 0.6, spec.radius * 1.3, 1)
    group.add(contact)
    item = { group, triangles: k.triangles() }
    cache.set(key, item)
  }
  const group = new T.Group()
  for (const child of item.group.children) group.add((child as T.Mesh).clone())
  return group
}
export const monumentTriangles = (id: MonumentId, era: EraId) => { monumentModel(id, era); return cache.get(`${id}|${era}`)!.triangles }
