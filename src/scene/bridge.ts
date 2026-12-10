import * as T from 'three'
import { lanes } from '../data/lanes'
import { Kit } from './models/kit'
import { mix, paletteFor, type EraId } from './models/palette'
import { surface, waterLevel } from './terrain'

// The Pons Sublicius: a timber pile bridge in the first eras and a stone arch bridge from the Republic's expansion
// (era 2) on. It follows the lane flagged `bridge` in data/lanes.ts, from the end of the Aventine road to the far
// bank of the Tiber, and only exists while that lane is shown (Trastevere open). Walkers and carts on the lane take
// their height from `bridgeHeight`, because the ground under the span is the river bed.
export const bridgeLane = lanes.find(l => l.bridge)!
/** Eras from which the bridge is built of stone. */
export const stoneFrom = 2
const curve = new T.SplineCurve(bridgeLane.points.map(([x, z]) => new T.Vector2(x, z)))
const length = curve.getLength()
const steps = Math.ceil(length / 0.35)
const samples = curve.getSpacedPoints(steps)
const bankStart = () => surface(samples[0].x, samples[0].y) + 0.12
const bankEnd = () => surface(samples[steps].x, samples[steps].y) + 0.12

/** Walking surface at `t` (0 = Aventine end, 1 = far bank): rises over the water, more so in stone. */
export function deckTop(t: number, era: EraId) {
  const amount = era >= stoneFrom ? 1.7 : 0.95
  return bankStart() + (bankEnd() - bankStart()) * t + amount * Math.sin(Math.PI * t) ** 0.7
}

const lateral = 1.55
const reachBox = samples.reduce((b, q) => ({ x0: Math.min(b.x0, q.x), x1: Math.max(b.x1, q.x), z0: Math.min(b.z0, q.y), z1: Math.max(b.z1, q.y) }), { x0: Infinity, x1: -Infinity, z0: Infinity, z1: -Infinity })
/** Deck height at a world position when it is on the bridge (within its width), otherwise undefined. */
export function bridgeHeight(x: number, z: number, era: EraId) {
  if (x < reachBox.x0 - lateral || x > reachBox.x1 + lateral || z < reachBox.z0 - lateral || z > reachBox.z1 + lateral) return undefined
  let best = -1
  let nearest = lateral * lateral
  for (let i = 0; i <= steps; i += 2) {
    const dx = samples[i].x - x
    const dz = samples[i].y - z
    const d = dx * dx + dz * dz
    if (d < nearest) { nearest = d; best = i }
  }
  return best < 0 ? undefined : deckTop(best / steps, era)
}

/** Box placed by its centre (Kit boxes are placed by the bottom centre) and tilted `rz` about local Z. */
function slab(k: Kit, cx: number, cy: number, cz: number, w: number, h: number, d: number, rz: number, hex: number, stone = false) {
  k.box(cx + Math.sin(rz) * h / 2, cy - Math.cos(rz) * h / 2, cz, w, h, d, hex, { rz, ao: stone ? 0.18 : 0.12, jit: stone ? 0.05 : 0.08, mat: stone ? 'stone' : 'matte' })
}

export function makeBridge(era: EraId) {
  const p = paletteFor(era)
  const stone = era >= stoneFrom
  const k = new Kit(() => 0.5, p.sat)
  const width = stone ? 3.0 : 2.6
  const at = (s: number) => {
    const u = Math.min(1, Math.max(0, s / length))
    const c = curve.getPointAt(u)
    const tg = curve.getTangentAt(u)
    return { x: c.x, z: c.y, tx: tg.x, tz: tg.y, ry: Math.atan2(-tg.y, tg.x), t: u, top: deckTop(u, era) }
  }
  const slopeAt = (s: number) => {
    const a = at(s - 0.3)
    const b = at(s + 0.3)
    return Math.atan2(b.top - a.top, 0.6)
  }
  const step = 0.8
  const count = Math.ceil(length / step)
  const seg = length / count

  // Deck and parapets / rails, one piece per step following the rise of the deck.
  for (let i = 0; i < count; i++) {
    const s = (i + 0.5) * seg
    const c = at(s)
    const slope = slopeAt(s)
    k.at(c.x, 0, c.z, c.ry, () => {
      if (stone) {
        slab(k, 0, c.top - 0.2, 0, seg + 0.12, 0.4, width, slope, p.stoneLight, true)
        for (const side of [-1, 1]) {
          slab(k, 0, c.top + 0.22, side * (width / 2 - 0.15), seg + 0.1, 0.44, 0.3, slope, p.stone, true)
          slab(k, 0, c.top + 0.47, side * (width / 2 - 0.15), seg + 0.1, 0.1, 0.4, slope, p.stoneLight, true)
        }
      } else {
        slab(k, 0, c.top - 0.07, 0, seg + 0.05, 0.14, width, slope, p.plank)
        slab(k, 0, c.top - 0.2, 0, seg + 0.05, 0.12, 0.2, slope, p.timber)
        for (const side of [-1, 1]) {
          slab(k, 0, c.top - 0.2, side * (width / 2 - 0.12), seg + 0.05, 0.14, 0.16, slope, p.timber)
          slab(k, 0, c.top + 0.62, side * (width / 2 - 0.08), seg + 0.05, 0.08, 0.1, slope, p.timber)
          slab(k, 0, c.top + 0.36, side * (width / 2 - 0.08), seg + 0.05, 0.06, 0.08, slope, p.timber)
          if (i % 2 === 0) k.box(0, c.top - 0.1, side * (width / 2 - 0.08), 0.12, 0.8, 0.12, p.timber, { ao: 0.1, jit: 0.1 })
        }
      }
    })
  }

  // Where the river actually is (the span needs support only there).
  const wet: number[] = []
  for (let s = 0; s <= length; s += 0.4) {
    const c = at(s)
    if (surface(c.x, c.z) < waterLevel + 0.25) wet.push(s)
  }
  const wetFrom = wet.length ? wet[0] - 0.5 : length * 0.2
  const wetTo = wet.length ? wet[wet.length - 1] + 0.5 : length * 0.8

  if (!stone) {
    // Pile bents: pairs of driven posts under a cap beam, braced with a diagonal.
    const bents = Math.max(2, Math.round(length / 2.6))
    for (let b = 0; b <= bents; b++) {
      const c = at(b / bents * length)
      k.at(c.x, 0, c.z, c.ry, () => {
        for (const side of [-1, 1]) {
          const px = side * (width / 2 - 0.35)
          const bottom = surface(c.x - c.tz * px, c.z + c.tx * px) - 0.3
          const top = c.top - 0.25
          const h = top - bottom
          if (h < 0.2) continue
          for (const dx of [-0.2, 0.2]) k.cyl(dx, bottom, px, 0.1, h, p.timber, { sides: 6, jit: 0.12, ao: 0.1 })
          if (h > 0.9) k.box(0.0, bottom + 0.55, px, 0.1, h * 0.8, 0.1, mix(p.timber, 1.1), { rz: 0.55, ao: 0 })
        }
        k.box(0, c.top - 0.32, 0, 0.26, 0.14, width + 0.1, p.timber, { ao: 0.1 })
      })
    }
  } else {
    // Stone piers with cutwaters and elliptical arches between them; solid causeway where the deck meets the banks.
    const reach = wetTo - wetFrom
    const spans = Math.max(2, Math.round(reach / 4.2))
    const pier = 0.9
    const spring = waterLevel + 0.1
    const fill = (from: number, to: number) => {
      for (let s = from; s < to; s += 0.5) {
        const c = at(s + 0.25)
        const foot = Math.min(surface(c.x, c.z), surface(c.x - c.tz * width / 2, c.z + c.tx * width / 2)) - 0.4
        k.at(c.x, 0, c.z, c.ry, () => k.box(0, foot, 0, 0.62, c.top - 0.38 - foot, width - 0.1, mix(p.stone, 0.96), { mat: 'stone', ao: 0.25, jit: 0.05 }))
      }
    }
    fill(0, wetFrom)
    fill(wetTo, length)
    for (let i = 0; i <= spans; i++) {
      const c = at(wetFrom + reach * i / spans)
      const bed = surface(c.x, c.z) - 0.5
      k.at(c.x, 0, c.z, c.ry, () => {
        k.box(0, bed, 0, pier, c.top - 0.4 - bed, width - 0.1, p.stone, { mat: 'stone', ao: 0.3, jit: 0.04 })
        if (i > 0 && i < spans) for (const dir of [-1, 1]) {
          k.box(dir * (pier / 2 + 0.2), bed, 0, 0.5, spring + 0.9 - bed, width - 0.5, p.stone, { mat: 'stone', ao: 0.3 })
        }
      })
    }
    for (let i = 0; i < spans; i++) {
      const mid = wetFrom + reach * (i + 0.5) / spans
      const c = at(mid)
      const a = (reach / spans - pier) / 2
      const rise = Math.min(a, Math.max(0.5, c.top - 0.75 - spring))
      const ring = 0.34
      k.at(c.x, 0, c.z, c.ry, () => {
        const n = 9
        for (let v = 0; v < n; v++) {
          const f0 = Math.PI * v / n
          const f1 = Math.PI * (v + 1) / n
          const fm = (f0 + f1) / 2
          const mx = Math.cos(fm) * (a + ring / 2)
          const my = spring + Math.sin(fm) * (rise + ring / 2)
          const chord = Math.hypot(Math.cos(f1) - Math.cos(f0), Math.sin(f1) * 0.9 - Math.sin(f0) * 0.9) * (a + rise) / 2 + 0.06
          const nx = Math.cos(fm) / a
          const ny = Math.sin(fm) / rise
          slab(k, mx, my, 0, chord, ring, width + 0.02, Math.atan2(-nx, ny), v % 2 ? p.stoneLight : mix(p.stoneLight, 0.9), true)
        }
        // spandrel wall from the top of the ring up to the underside of the deck
        for (let x = -a - ring / 2 + 0.25; x < a + ring / 2; x += 0.5) {
          const ext = (a + ring) > Math.abs(x) ? spring + (rise + ring) * Math.sqrt(1 - (x / (a + ring)) ** 2) : spring
          const top = at(mid + x).top - 0.38
          if (top - ext > 0.05) k.box(x, ext - 0.05, 0, 0.52, top - ext + 0.05, width - 0.1, mix(p.stone, 1.02), { mat: 'stone', ao: 0.25, jit: 0.05 })
        }
      })
    }
  }
  // Stone abutments / timber landing at both ends so the deck sits on the bank.
  for (const s of [0.2, length - 0.2]) {
    const c = at(s)
    k.at(c.x, 0, c.z, c.ry, () => {
      const foot = surface(c.x, c.z) - 0.3
      if (c.top - 0.3 > foot) k.box(0, foot, 0, stone ? 0.9 : 0.5, c.top - 0.3 - foot, width + 0.2, stone ? p.stone : p.timber, { mat: stone ? 'stone' : 'matte', ao: 0.3 })
    })
  }
  return k.build()
}
