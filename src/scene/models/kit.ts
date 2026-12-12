import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { surfaces, type Surface } from './materials'

export type Opts = {
  mat?: Surface
  /** Darkening at the bottom of the piece (fake ambient occlusion). */
  ao?: number
  /** Random brightness variation per piece. */
  jit?: number
  rx?: number
  ry?: number
  rz?: number
  sides?: number
  taper?: number
  open?: boolean
}
type Vec = readonly [number, number, number]
type Raw = { p: number[]; c: number[] }
export type RoofSpec = {
  w: number; d: number; h: number
  colors: readonly number[]
  gable: number
  thatch?: boolean
}

const cache = new Map<string, T.BufferGeometry>()
function unit(key: string, make: () => T.BufferGeometry) {
  let g = cache.get(key)
  if (!g) {
    const built = make()
    g = built.index ? built.toNonIndexed() : built
    if (g !== built) built.dispose()
    g.deleteAttribute('uv')
    g.deleteAttribute('normal')
    g.computeVertexNormals()
    cache.set(key, g)
  }
  return g
}
const lifted = (g: T.BufferGeometry) => g.translate(0, 0.5, 0)
const geoBox = () => unit('box', () => lifted(new T.BoxGeometry(1, 1, 1)))
const geoBall = () => unit('ball', () => lifted(new T.IcosahedronGeometry(0.5, 0)))
const geoCyl = (sides: number, taper: number, open: boolean) =>
  unit(`cyl${sides}/${taper}/${open}`, () => lifted(new T.CylinderGeometry(0.5 * taper, 0.5, 1, sides, 1, open)))
const geoCone = (sides: number, open: boolean) =>
  unit(`cone${sides}/${open}`, () => lifted(new T.ConeGeometry(0.5, 1, sides, 1, open)))
// Convex solids from faces; each face is wound to point away from the centroid.
function solid(faces: number[][][]) {
  const all = faces.flat()
  const mid = [0, 1, 2].map(k => all.reduce((sum, p) => sum + p[k], 0) / all.length)
  const out: number[] = []
  for (const face of faces) {
    const centre = [0, 1, 2].map(k => face.reduce((sum, p) => sum + p[k], 0) / face.length - mid[k])
    for (let i = 1; i < face.length - 1; i++) {
      const [a, b, c] = [face[0], face[i], face[i + 1]]
      const e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]
      const e2 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]]
      const n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]]
      const flip = n[0] * centre[0] + n[1] * centre[1] + n[2] * centre[2] < 0
      out.push(...a, ...(flip ? [...c, ...b] : [...b, ...c]))
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(out, 3))
  return g
}
const geoPrism = () => unit('prism', () => {
  const a = [-0.5, 0, -0.5], b = [0.5, 0, -0.5], c = [0, 1, -0.5], d = [-0.5, 0, 0.5], e = [0.5, 0, 0.5], f = [0, 1, 0.5]
  return solid([[a, b, c], [d, e, f], [a, d, f, c], [b, e, f, c], [a, b, e, d]])
})
// Right-angled wedge: low at -z, high at +z (lean-to roofs, ramps).
const geoWedge = () => unit('wedge', () => {
  const a = [-0.5, 0, -0.5], b = [0.5, 0, -0.5], c = [-0.5, 0, 0.5], d = [0.5, 0, 0.5], e = [-0.5, 1, 0.5], f = [0.5, 1, 0.5]
  return solid([[a, b, d, c], [c, d, f, e], [a, b, f, e], [a, c, e], [b, d, f]])
})

const colour = new T.Color()
const gray = new T.Color()
const m4 = new T.Matrix4()
const quat = new T.Quaternion()
const euler = new T.Euler()
const v3 = new T.Vector3()
const v3b = new T.Vector3()
const up = new T.Vector3(0, 1, 0)

export class Kit {
  private parts = new Map<Surface, T.BufferGeometry[]>()
  private raws = new Map<Surface, Raw>()
  private base = new T.Matrix4()

  constructor(readonly rnd: () => number, private sat = 1) {}

  /** Run `fn` in a local frame at (x, y, z) rotated by `ry` around Y (and uniformly scaled by `scale`). */
  at(x: number, y: number, z: number, ry: number, fn: () => void, scale = 1) {
    const previous = this.base
    this.base = previous.clone().multiply(scale === 1
      ? m4.makeRotationY(ry).setPosition(x, y, z)
      : m4.compose(v3.set(x, y, z), quat.setFromAxisAngle(up, ry), v3b.set(scale, scale, scale)))
    fn()
    this.base = previous
  }

  private tint(hex: number, k: number) {
    colour.setHex(hex)
    if (this.sat !== 1) {
      const l = colour.r * 0.3 + colour.g * 0.59 + colour.b * 0.11
      gray.setRGB(l, l, l)
      colour.lerp(gray, 1 - this.sat)
    }
    return colour.multiplyScalar(k)
  }

  private put(src: T.BufferGeometry, hex: number, o: Opts, x: number, y: number, z: number, sx: number, sy: number, sz: number) {
    const g = src.clone()
    const pos = g.attributes.position
    const ao = o.ao ?? 0.22
    const jitter = 1 + (this.rnd() - 0.5) * 2 * (o.jit ?? 0.05)
    const colors = new Float32Array(pos.count * 3)
    for (let i = 0; i < pos.count; i++) {
      const c = this.tint(hex, (1 - ao * (1 - Math.min(1, Math.max(0, pos.getY(i))))) * jitter)
      colors.set([c.r, c.g, c.b], i * 3)
    }
    g.setAttribute('color', new T.BufferAttribute(colors, 3))
    quat.setFromEuler(euler.set(o.rx ?? 0, o.ry ?? 0, o.rz ?? 0, 'YXZ'))
    g.applyMatrix4(m4.compose(v3.set(x, y, z), quat, v3b.set(sx, sy, sz)).premultiply(this.base))
    const key = o.mat ?? 'matte'
    const list = this.parts.get(key) ?? []
    list.push(g)
    this.parts.set(key, list)
  }

  /** Box with its bottom centre at (x, y, z). */
  box(x: number, y: number, z: number, w: number, h: number, d: number, hex: number, o: Opts = {}) {
    this.put(geoBox(), hex, o, x, y, z, w, h, d)
  }
  /** Cylinder (bottom centre), diameter 2r. `taper` is top/bottom radius. */
  cyl(x: number, y: number, z: number, r: number, h: number, hex: number, o: Opts = {}) {
    this.put(geoCyl(o.sides ?? 7, o.taper ?? 1, o.open ?? false), hex, o, x, y, z, 2 * r, h, 2 * r)
  }
  /** Horizontal cylinder along X (centre at x, y, z). */
  cylX(x: number, y: number, z: number, r: number, len: number, hex: number, o: Opts = {}) {
    this.at(x, y, z, 0, () => this.put(geoCyl(o.sides ?? 7, o.taper ?? 1, o.open ?? false), hex,
      { ao: 0.06, ...o, rz: Math.PI / 2 }, len / 2, 0, 0, 2 * r, len, 2 * r))
  }
  /** Horizontal cylinder along Z (centre at x, y, z). */
  cylZ(x: number, y: number, z: number, r: number, len: number, hex: number, o: Opts = {}) {
    this.at(x, y, z, 0, () => this.put(geoCyl(o.sides ?? 7, o.taper ?? 1, o.open ?? false), hex,
      { ao: 0.06, ...o, rx: Math.PI / 2 }, 0, 0, -len / 2, 2 * r, len, 2 * r))
  }
  cone(x: number, y: number, z: number, r: number, h: number, hex: number, o: Opts = {}) {
    this.put(geoCone(o.sides ?? 6, o.open ?? false), hex, o, x, y, z, 2 * r, h, 2 * r)
  }
  /** Squashed low-poly blob; (x, y) is the bottom centre. */
  ball(x: number, y: number, z: number, rx: number, ry: number, rz: number, hex: number, o: Opts = {}) {
    this.put(geoBall(), hex, o, x, y, z, 2 * rx, 2 * ry, 2 * rz)
  }
  /** Gable block: ridge along local Z. */
  prism(x: number, y: number, z: number, w: number, h: number, d: number, hex: number, o: Opts = {}) {
    this.put(geoPrism(), hex, o, x, y, z, w, h, d)
  }
  wedge(x: number, y: number, z: number, w: number, h: number, d: number, hex: number, o: Opts = {}) {
    this.put(geoWedge(), hex, o, x, y, z, w, h, d)
  }

  /** Flat-coloured convex polygon, wound so its normal faces `hint`. */
  poly(points: readonly Vec[], hex: number, hint: Vec, shade = 1, mat: Surface = 'matte') {
    const raw = this.raws.get(mat) ?? { p: [], c: [] }
    this.raws.set(mat, raw)
    const world = points.map(p => v3.set(...p).applyMatrix4(this.base).toArray() as [number, number, number])
    const e1 = [world[1][0] - world[0][0], world[1][1] - world[0][1], world[1][2] - world[0][2]]
    const e2 = [world[2][0] - world[0][0], world[2][1] - world[0][1], world[2][2] - world[0][2]]
    const nx = e1[1] * e2[2] - e1[2] * e2[1]
    const ny = e1[2] * e2[0] - e1[0] * e2[2]
    const nz = e1[0] * e2[1] - e1[1] * e2[0]
    const h = v3.set(...hint).transformDirection(this.base)
    const flip = nx * h.x + ny * h.y + nz * h.z < 0
    const c = this.tint(hex, shade * (1 + (this.rnd() - 0.5) * 0.1))
    for (let i = 1; i < world.length - 1; i++) {
      const tri = flip ? [world[0], world[i + 1], world[i]] : [world[0], world[i], world[i + 1]]
      for (const p of tri) {
        raw.p.push(...p)
        raw.c.push(c.r, c.g, c.b)
      }
    }
  }

  /**
   * Gabled roof with ridge along Z, eaves at y = 0, centred on x = z = 0.
   * Courses are drawn as slightly lifted rows so the silhouette reads as
   * tiles or thatch from the game camera instead of a smooth plane.
   */
  roof(spec: RoofSpec) {
    const { w, d, h, colors, gable, thatch } = spec
    const rows = thatch ? 4 : Math.max(4, Math.round(h / 0.17))
    const lift = thatch ? 0.075 : 0.045
    const cols = Math.max(2, Math.round(d / (thatch ? 0.7 : 0.45)))
    const slope = Math.hypot(w / 2, h)
    for (const s of [-1, 1]) {
      const n: Vec = [s * h / slope, w / 2 / slope, 0]
      const down: Vec = [s * (w / 2) / slope, -h / slope, 0]
      for (let r = 0; r < rows; r++) {
        const t0 = r / rows
        const t1 = (r + 1) / rows
        const lo = (t: number, e: number): Vec => [s * (w / 2) * (1 - t) + n[0] * e, h * t + n[1] * e, 0]
        const a = lo(t0, lift * (thatch ? 1 + (r === 0 ? 0.7 : 0) : 1))
        const b = lo(t1, 0)
        const shade = 0.84 + 0.2 * (r / rows)
        for (let c = 0; c < cols; c++) {
          const z0 = -d / 2 + d * c / cols
          const z1 = -d / 2 + d * (c + 1) / cols
          const hex = colors[(r + c * 2) % colors.length]
          this.poly([[a[0], a[1], z0], [b[0], b[1], z0], [b[0], b[1], z1], [a[0], a[1], z1]], hex, n, shade * (.95 + ((r * 7 + c * 3) % 5) * .029), thatch ? 'straw' : 'tile')
        }
        const p: Vec = lo(t0, 0)
        this.poly([[p[0], p[1], -d / 2], [p[0], p[1], d / 2], [a[0], a[1], d / 2], [a[0], a[1], -d / 2]],
          colors[0], down, 0.58)
      }
    }
    for (const z of [-d / 2 + 0.03, d / 2 - 0.03]) {
      this.poly([[-w / 2, 0, z], [w / 2, 0, z], [0, h, z]], gable, [0, 0, Math.sign(z)], 0.95)
    }
    // underside keeps the eaves from looking hollow
    this.poly([[-w / 2, 0, -d / 2], [w / 2, 0, -d / 2], [w / 2, 0, d / 2], [-w / 2, 0, d / 2]], colors[0], [0, -1, 0], 0.45)
  }

  triangles() {
    let total = 0
    for (const list of this.parts.values()) for (const g of list) total += g.attributes.position.count / 3
    for (const r of this.raws.values()) total += r.p.length / 9
    return total
  }

  build() {
    const group = new T.Group()
    const keys = new Set<Surface>([...this.parts.keys(), ...this.raws.keys()])
    for (const key of keys) {
      // Keep raw polygons out of the source list so triangles() counts them once.
      const list = [...(this.parts.get(key) ?? [])]
      const raw = this.raws.get(key)
      if (raw?.p.length) {
        const g = new T.BufferGeometry()
        g.setAttribute('position', new T.Float32BufferAttribute(raw.p, 3))
        g.setAttribute('color', new T.Float32BufferAttribute(raw.c, 3))
        g.computeVertexNormals()
        list.push(g)
      }
      const geometry = mergeGeometries(list)
      for (const g of list) g.dispose()
      if (!geometry) continue
      const mesh = new T.Mesh(geometry, surfaces[key])
      mesh.castShadow = key !== 'cloth'
      mesh.receiveShadow = true
      group.add(mesh)
    }
    return group
  }
}
