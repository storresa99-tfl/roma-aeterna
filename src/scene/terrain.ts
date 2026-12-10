import * as T from 'three'
import { districts, tileSize } from '../data/districts'

// River centre line (x as a function of z). Exported for water, life and reeds.
export const riverZ = (z: number) => -34 + 7 * Math.sin(z / 15) + 4 * Math.cos(z / 26)
export const waterLevel = -0.6
const trackX = (z: number) => 8.5 + 2.8 * Math.sin(z / 9)
const groundSize = { width: 205, depth: 200, columns: 104, rows: 100, x: -12, z: -6 }
const worldCenter = { x: -12, z: -6 }

export const material = (color: number) => new T.MeshLambertMaterial({ color, flatShading: true })
export const box = new T.BoxGeometry(1, 1, 1)
export function block(parent: T.Object3D, mat: T.Material, x: number, y: number, z: number, w: number, h: number, d: number) {
  const mesh = new T.Mesh(box, mat)
  mesh.scale.set(w, h, d)
  mesh.position.set(x, y, z)
  parent.add(mesh)
  return mesh
}
export function localRandom(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 0x100000000
  }
}

const hash = (x: number, z: number) => {
  let h = Math.imul(x | 0, 374761393) + Math.imul(z | 0, 668265263)
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}
/** Smooth value noise in [0, 1]. */
export function noise(x: number, z: number) {
  const xi = Math.floor(x)
  const zi = Math.floor(z)
  const fx = x - xi
  const fz = z - zi
  const u = fx * fx * (3 - 2 * fx)
  const v = fz * fz * (3 - 2 * fz)
  const a = hash(xi, zi)
  const b = hash(xi + 1, zi)
  const c = hash(xi, zi + 1)
  const d = hash(xi + 1, zi + 1)
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v
}
const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

export function elevation(x: number, z: number) {
  const bank = Math.abs(x - riverZ(z))
  const land = Math.min(1, Math.max(0, (bank - 4.3) / 5))
  const hill = (cx: number, cz: number, width: number, height: number) =>
    height * Math.max(0, 1 - Math.hypot((x - cx) / width, (z - cz) / width)) ** 1.8
  const hillside = hill(-65, -16, 29, 9) + hill(-54, 17, 24, 6.5) +
    hill(23, -32, 23, 6.5) + hill(16, 25, 21, 5.5) + hill(-19, -51, 24, 7.5) +
    hill(48, -4, 18, 4.5) + hill(-86, 40, 20, 6) + hill(-10, 62, 22, 4.5)
  // Gentle rolling plus a rim of taller ridges far from the city.
  const rolling = 0.72 * Math.sin(x / 8) * Math.cos(z / 11) + 0.35 * (noise(x / 9 + 4, z / 9) - 0.5)
  const rim = smooth(46, 100, Math.hypot(x - worldCenter.x, z - worldCenter.z)) * (2 + 7 * noise(x / 24 + 7, z / 24))
  let y = (0.25 + hillside + rolling + rim) * land - (1 - land) * 1.8
  for (const d of districts) {
    const dx = Math.max(0, d.x - x, x - d.x - d.columns * tileSize)
    const dz = Math.max(0, d.z - z, z - d.z - d.rows * tileSize)
    const slope = Math.max(0, 1 - Math.hypot(dx, dz) / 8)
    if (slope > 0) y = y * (1 - slope) + d.height * slope
  }
  return y
}

export function surface(x: number, z: number) {
  const { width, depth, columns, rows, x: cx, z: cz } = groundSize
  const stepX = width / columns
  const stepZ = depth / rows
  const left = cx - width / 2
  const top = cz - depth / 2
  const column = (x - left) / stepX
  const row = (z - top) / stepZ
  const u = column - Math.floor(column)
  const v = row - Math.floor(row)
  const ax = left + Math.floor(column) * stepX
  const az = top + Math.floor(row) * stepZ
  const b = elevation(ax, az + stepZ)
  const d = elevation(ax + stepX, az)
  return u + v <= 1
    ? elevation(ax, az) * (1 - u - v) + b * v + d * u
    : elevation(ax + stepX, az + stepZ) * (u + v - 1) + b * (1 - u) + d * (1 - v)
}

const inDistrict = (x: number, z: number, margin: number) =>
  districts.some(d => x > d.x - margin && x < d.x + d.columns * tileSize + margin && z > d.z - margin && z < d.z + d.rows * tileSize + margin)

// Walkable routes, shared with the ambient life module.
const footCurve = new T.SplineCurve([[10.5, 7], [5, 9.5], [-2, 10.1], [-7.5, 9.5], [-13, 5.5], [-14.5, -1.5], [-13, -9], [-8, -14]]
  .map(([x, z]) => new T.Vector2(x, z)))
export const routes: { name: string; points: T.Vector2[] }[] = [
  { name: 'track', points: Array.from({ length: 61 }, (_, i) => new T.Vector2(trackX(-90 + i * 3), -90 + i * 3)) },
  { name: 'foot', points: footCurve.getPoints(40) },
]
const nearRoute = (x: number, z: number, radius: number) =>
  routes.some(r => r.points.some(p => Math.abs(p.x - x) < radius && Math.abs(p.y - z) < radius && Math.hypot(p.x - x, p.y - z) < radius))

const fields = [
  { x: 40, z: 2, w: 24, d: 28, r: 0.3 }, { x: -14, z: 56, w: 34, d: 16, r: -0.12 },
  { x: -80, z: 4, w: 22, d: 24, r: 0.5 }, { x: 46, z: -42, w: 20, d: 22, r: -0.4 },
  { x: -90, z: 62, w: 24, d: 18, r: 0.2 },
]
const fieldColors = [0xcdb05d, 0x9db35e, 0xa98a58, 0xd8bd6a].map(c => new T.Color(c))
function fieldAt(x: number, z: number) {
  for (const f of fields) {
    const dx = x - f.x
    const dz = z - f.z
    const lx = dx * Math.cos(f.r) + dz * Math.sin(f.r)
    const lz = -dx * Math.sin(f.r) + dz * Math.cos(f.r)
    if (Math.abs(lx) < f.w / 2 && Math.abs(lz) < f.d / 2 && !inDistrict(x, z, 3)) return fieldColors[(Math.floor(lz / 3.8) + 9) % fieldColors.length]
  }
}

const roadMid = new T.Color(0xd3b57f)
const roadEdge = new T.Color(0xa89b66)
// Soft dirt ribbon: centre line lighter, edges blend into the grass.
function ribbon(centre: (z: number) => number, width: number, height: (x: number, z: number) => number, z0: number, z1: number) {
  const positions: number[] = []
  const colors: number[] = []
  const indices: number[] = []
  for (let z = z0; z <= z1; z += 1.5) {
    const x = centre(z)
    positions.push(x - width / 2, height(x - width / 2, z), z, x, height(x, z) + 0.01, z, x + width / 2, height(x + width / 2, z), z)
    colors.push(roadEdge.r, roadEdge.g, roadEdge.b, roadMid.r, roadMid.g, roadMid.b, roadEdge.r, roadEdge.g, roadEdge.b)
    const i = positions.length / 3 - 3
    if (i) indices.push(i - 3, i, i - 2, i - 2, i, i + 1, i - 2, i + 1, i - 1, i - 1, i + 1, i + 2)
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  return geo
}

function footpath(curve: T.SplineCurve, width: number) {
  const positions: number[] = []
  const colors: number[] = []
  const triangles: number[] = []
  const intervals = Math.ceil(curve.getLength() * 2)
  for (let i = 0; i <= intervals; i++) {
    const c = curve.getPointAt(i / intervals)
    const tangent = curve.getTangentAt(i / intervals)
    const radius = width * Math.min(1, (intervals - i) / 4) / 2
    for (const side of [-1, 0, 1]) {
      const x = c.x - side * tangent.y * radius
      const z = c.y + side * tangent.x * radius
      positions.push(x, surface(x, z) + 0.085 + (side ? 0 : 0.01), z)
      const col = side ? roadEdge : roadMid
      colors.push(col.r, col.g, col.b)
    }
    const index = i * 3
    if (i) triangles.push(index - 3, index - 2, index, index - 2, index + 1, index, index - 2, index - 1, index + 1, index - 1, index + 2, index + 1)
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geometry.setIndex(triangles)
  geometry.computeVertexNormals()
  return geometry
}

const sand = new T.Color(0xd6c08a)
const mud = new T.Color(0x8d7b52)
const grassDark = new T.Color(0x619140)
const grassLight = new T.Color(0x9ec457)
const dryGrass = new T.Color(0xc2b46d)
const rockColor = new T.Color(0x948c7a)
const hilltop = new T.Color(0xa9a468)
const skirtColor = 0x8c9a60

type Instances = { mesh: T.InstancedMesh; add: (x: number, y: number, z: number, sx: number, sy: number, sz: number, ry: number, color?: number) => void; done: () => T.InstancedMesh }
export function instances(geo: T.BufferGeometry, mat: T.Material, max: number, cast = false): Instances {
  const mesh = new T.InstancedMesh(geo, mat, max)
  const dummy = new T.Object3D()
  const color = new T.Color()
  let n = 0
  mesh.castShadow = cast
  return {
    mesh,
    add(x, y, z, sx, sy, sz, ry, c) {
      if (n >= max) return
      dummy.position.set(x, y, z)
      dummy.scale.set(sx, sy, sz)
      dummy.rotation.set(0, ry, 0)
      dummy.updateMatrix()
      mesh.setMatrixAt(n, dummy.matrix)
      if (c !== undefined) mesh.setColorAt(n, color.setHex(c))
      n++
    },
    done() {
      mesh.count = n
      mesh.instanceMatrix.needsUpdate = true
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
      mesh.computeBoundingSphere()
      return mesh
    },
  }
}
const tint = (base: number, random: () => number, amount = 0.14) =>
  new T.Color(base).multiplyScalar(1 - amount / 2 + random() * amount).getHex()

export function makeTerrain() {
  const group = new T.Group()
  const random = localRandom(531)
  const uniforms = { uTime: { value: 0 } }
  group.userData.uniforms = uniforms

  // Ground: flat-shaded facets with per-facet colour (grass, dry, rock, sand, fields).
  const ground = new T.PlaneGeometry(groundSize.width, groundSize.depth, groundSize.columns, groundSize.rows)
  ground.rotateX(-Math.PI / 2)
  ground.translate(groundSize.x, 0, groundSize.z)
  const points = ground.attributes.position
  const halfW = groundSize.width / 2
  const halfD = groundSize.depth / 2
  const edgeFade = (x: number, z: number) =>
    smooth(0, 16, Math.min(halfW - Math.abs(x - groundSize.x), halfD - Math.abs(z - groundSize.z)))
  for (let i = 0; i < points.count; i++) {
    const x = points.getX(i)
    const z = points.getZ(i)
    // Fade towards the flat skirt at the edge of the world.
    const edge = edgeFade(x, z)
    points.setY(i, elevation(x, z) * edge + 0.1 * (1 - edge))
  }
  const facets = ground.toNonIndexed()
  facets.computeVertexNormals()
  const colors: number[] = []
  const vertices = facets.attributes.position
  const normals = facets.attributes.normal
  const color = new T.Color()
  const skirt = new T.Color(skirtColor)
  for (let i = 0; i < vertices.count; i += 3) {
    const x = (vertices.getX(i) + vertices.getX(i + 1) + vertices.getX(i + 2)) / 3
    const z = (vertices.getZ(i) + vertices.getZ(i + 1) + vertices.getZ(i + 2)) / 3
    const y = (vertices.getY(i) + vertices.getY(i + 1) + vertices.getY(i + 2)) / 3
    const slope = 1 - normals.getY(i)
    const d = Math.abs(x - riverZ(z))
    color.copy(grassDark).lerp(grassLight, noise(x / 6, z / 6) * 0.7 + noise(x / 2.3 + 11, z / 2.3) * 0.3)
    color.lerp(dryGrass, smooth(0.5, 0.85, noise(x / 17 + 3, z / 17)) * 0.6)
    color.lerp(hilltop, smooth(2.5, 7, y) * 0.5)
    color.lerp(rockColor, smooth(0.18, 0.36, slope) * 0.85)
    const field = fieldAt(x, z)
    if (field && slope < 0.15) color.lerp(field, 0.9)
    color.lerp(sand, smooth(9.4, 6.6, d) * 0.9)
    color.lerp(mud, smooth(-0.1, -0.7, y) * 0.9)
    color.multiplyScalar(0.93 + noise(x / 1.7, z / 1.7) * 0.12 + random() * 0.05)
    color.lerp(skirt, 1 - edgeFade(x, z))
    for (let j = 0; j < 3; j++) colors.push(color.r, color.g, color.b)
  }
  facets.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  const groundMaterial = new T.MeshLambertMaterial({ vertexColors: true, flatShading: true })
  groundMaterial.onBeforeCompile = shader => {
    shader.uniforms.uTime = uniforms.uTime
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vCloudPos;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvCloudPos = (modelMatrix * vec4(transformed, 1.0)).xz;')
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vCloudPos;\nuniform float uTime;')
      .replace('#include <opaque_fragment>', `
        float cloudN = sin(vCloudPos.x * 0.045 + uTime * 0.05) * sin(vCloudPos.y * 0.05 + vCloudPos.x * 0.01 - uTime * 0.03)
          + 0.5 * sin(vCloudPos.x * 0.11 - uTime * 0.04 + vCloudPos.y * 0.07);
        outgoingLight *= 1.0 - 0.16 * smoothstep(0.35, 0.95, cloudN);
        #include <opaque_fragment>`)
  }
  const terrain = new T.Mesh(facets, groundMaterial)
  terrain.receiveShadow = true
  group.add(terrain)
  ground.dispose()

  // Roads: pale dirt with soft edges.
  const roadMaterial = new T.MeshLambertMaterial({ vertexColors: true, flatShading: true })
  const track = new T.Mesh(ribbon(trackX, 2.1, (x, z) => surface(x, z) + 0.13, -100, 92), roadMaterial)
  const foot = new T.Mesh(footpath(footCurve, 1.7), roadMaterial)
  track.receiveShadow = true
  foot.receiveShadow = true
  group.add(track, foot)

  // Vegetation and props, all instanced.
  const free = (x: number, z: number, margin = 0) => elevation(x, z) > -0.25 && Math.abs(x - riverZ(z)) > 7 &&
    !inDistrict(x, z, 2.5 + margin) && !nearRoute(x, z, 2 + margin)
  const spread = (count: number, fn: (x: number, z: number, y: number) => void, margin = 0) => {
    for (let i = 0; i < count; i++) {
      const x = random() * 190 - 105
      const z = random() * 184 - 98
      if (free(x, z, margin)) fn(x, surface(x, z), z)
    }
  }
  const cyp = new T.ConeGeometry(0.5, 3.6, 6)
  cyp.translate(0, 1.8, 0)
  const cypress = instances(cyp, material(0xffffff), 420, true)
  const trunkGeo = new T.CylinderGeometry(0.1, 0.16, 1, 5)
  trunkGeo.translate(0, 0.5, 0)
  const trunk = instances(trunkGeo, material(0xffffff), 520, true)
  const crownGeo = new T.IcosahedronGeometry(1, 0)
  const crowns = instances(crownGeo, material(0xffffff), 520, true)
  const pines = instances(crownGeo, material(0xffffff), 200, true)
  const bushes = instances(crownGeo, material(0xffffff), 320, true)
  const rocks = instances(new T.DodecahedronGeometry(0.4, 0), material(0xffffff), 260, true)
  const tufts = instances(new T.ConeGeometry(0.1, 0.5, 4), material(0xffffff), 1300)
  const petals = instances(new T.OctahedronGeometry(0.1, 0), material(0xffffff), 520)
  spread(900, (x, y, z) => {
    if (fieldAt(x, z)) return
    const r = random()
    const s = 0.7 + random() * 0.8
    if (r < 0.42) cypress.add(x, y - 0.05, z, s * 0.85, s * (0.9 + random() * 0.6), s * 0.85, random() * 3, tint(0x3f5e3a, random, 0.3))
    else if (r < 0.7) { // olive: short trunk and grey-green crown
      trunk.add(x, y, z, s * 0.9, s * 0.9, s * 0.9, 0, 0x5b4631)
      crowns.add(x, y + s * 1.05, z, s * 1.05, s * 0.75, s * 1.05, random() * 3, tint(0x7d9058, random, 0.25))
    } else if (r < 0.82) { // umbrella pine
      trunk.add(x, y, z, s * 0.85, s * 2.6, s * 0.85, 0, 0x5b4631)
      pines.add(x, y + s * 2.7, z, s * 1.7, s * 0.55, s * 1.7, random() * 3, tint(0x587a3c, random, 0.2))
    } else bushes.add(x, y + 0.12, z, s * 0.55, s * 0.4, s * 0.55, random() * 3, tint(0x6f8e47, random, 0.3))
  })
  spread(1500, (x, y, z) => {
    if (fieldAt(x, z)) return
    tufts.add(x, y + 0.2, z, 0.8 + random() * 0.8, 0.6 + random() * 0.8, 0.8 + random() * 0.8, random() * 3, tint(random() < 0.5 ? 0x7c9a4c : 0xa4b25c, random, 0.25))
  }, -1)
  const flowerColors = [0xf2ecd8, 0xe8c24a, 0xd2523a, 0x9a79b8]
  for (let p = 0; p < 40; p++) {
    const px = random() * 150 - 100
    const pz = random() * 150 - 70
    const pc = flowerColors[Math.floor(random() * flowerColors.length)]
    if (!free(px, pz, 1) || fieldAt(px, pz)) continue
    for (let k = 0; k < 11; k++) {
      const x = px + (random() - 0.5) * 3.4
      const z = pz + (random() - 0.5) * 3.4
      petals.add(x, surface(x, z) + 0.16, z, 1, 1 + random() * 0.4, 1, random() * 3, random() < 0.8 ? pc : 0xf2ecd8)
    }
  }
  spread(260, (x, y, z) => {
    const steep = Math.abs(surface(x + 1, z) - surface(x - 1, z)) > 0.5 || noise(x / 5, z / 5) > 0.72
    if (steep || random() < 0.2) rocks.add(x, y + 0.1, z, 1 + random() * 1.5, 0.7 + random() * 0.9, 1 + random() * 1.5, random() * 3, tint(0x8e8a80, random, 0.35))
  })

  // Reeds and rocks along the riverbanks.
  const reedGeo = new T.ConeGeometry(0.06, 1.3, 3)
  reedGeo.translate(0, 0.65, 0)
  const reeds = instances(reedGeo, material(0xffffff), 1000)
  for (let z = -100; z < 92; z += 1.1) {
    for (const side of [-1, 1]) {
      if (random() < 0.4) continue
      const c = riverZ(z)
      let off = 3
      while (off < 12 && elevation(c + side * off, z) < waterLevel + 0.12) off += 0.3
      if (off >= 12) continue
      const bx = c + side * (off - 0.1 - random() * 0.5)
      const by = Math.max(surface(bx, z), waterLevel - 0.05)
      for (let k = 0; k < 4; k++) {
        const rx = bx + (random() - 0.5) * 0.7
        const rz = z + (random() - 0.5) * 0.7
        const h = 0.7 + random() * 0.9
        reeds.add(rx, by - 0.05, rz, 1, h, 1, random() * 3, tint(random() < 0.6 ? 0x8a9a4a : 0xb0a65c, random, 0.25))
      }
      if (random() < 0.12) rocks.add(bx + side * 0.4, by + 0.05, z, 1.2, 0.8, 1.2, random() * 3, tint(0x8e8a80, random, 0.3))
    }
  }
  const reedMaterial = reeds.mesh.material as T.MeshLambertMaterial
  reedMaterial.onBeforeCompile = shader => {
    shader.uniforms.uTime = uniforms.uTime
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uTime;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        float ph = instanceMatrix[3].x * 1.7 + instanceMatrix[3].z * 0.9;
        transformed.x += sin(uTime * 1.6 + ph) * 0.07 * position.y;
        transformed.z += cos(uTime * 1.3 + ph) * 0.05 * position.y;`)
  }
  for (const set of [cypress, trunk, crowns, pines, bushes, rocks, tufts, petals, reeds]) group.add(set.done())
  return group
}

/** Ring of hazy low-poly hills on the horizon and a flat skirt below the world edge. */
export function makeBackdrop() {
  const group = new T.Group()
  const random = localRandom(77)
  // Flat land around the world edge: a large plane with a hole where the terrain sits.
  const shape = new T.Shape()
  shape.moveTo(-700, -700)
  shape.lineTo(700, -700)
  shape.lineTo(700, 700)
  shape.lineTo(-700, 700)
  const hole = new T.Path()
  const hw = groundSize.width / 2 - 0.4
  const hd = groundSize.depth / 2 - 0.4
  hole.moveTo(groundSize.x - hw, -(groundSize.z - hd))
  hole.lineTo(groundSize.x + hw, -(groundSize.z - hd))
  hole.lineTo(groundSize.x + hw, -(groundSize.z + hd))
  hole.lineTo(groundSize.x - hw, -(groundSize.z + hd))
  shape.holes.push(hole)
  const skirt = new T.Mesh(new T.ShapeGeometry(shape), new T.MeshLambertMaterial({ color: skirtColor, flatShading: true }))
  skirt.rotation.x = -Math.PI / 2
  skirt.position.y = 0.1
  group.add(skirt)
  const hills = instances(new T.IcosahedronGeometry(1, 1), new T.MeshLambertMaterial({ flatShading: true }), 80)
  const near = new T.Color(0x86a070)
  const far = new T.Color(0xb0c0aa)
  const c = new T.Color()
  for (let tier = 0; tier < 2; tier++) {
    const count = tier ? 26 : 22
    for (let i = 0; i < count; i++) {
      const a = (i + random() * 0.8) / count * Math.PI * 2
      const radius = tier ? 250 + random() * 70 : 142 + random() * 36
      const w = (tier ? 60 : 38) + random() * 30
      const h = (tier ? 36 : 22) + random() * 20
      c.copy(near).lerp(far, tier * 0.55 + random() * 0.25)
      hills.add(worldCenter.x + Math.cos(a) * radius, -h * 0.28, worldCenter.z + Math.sin(a) * radius, w, h, w * (0.7 + random() * 0.5), random() * 3, c.getHex())
    }
  }
  group.add(hills.done())
  return group
}
