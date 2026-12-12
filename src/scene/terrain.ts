import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { areaDistance, districts, type District } from '../data/districts'
import { lanes, walks } from '../data/lanes'
import { perimeter, walled } from './perimeter'
import { harbourCove, riverZ, waterLevel } from './river'
import { makeOutline, paint, smoothHull } from './models/materials'

export { riverZ, waterLevel }
const groundSize = { width: 205, depth: 200, columns: 104, rows: 100, x: -12, z: -6 }
const worldCenter = { x: -12, z: -6 }

export const material = (color: number, flat = true) => paint(new T.MeshLambertMaterial({ color, flatShading: flat }))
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
  // Each district is a soft irregular terrace: the ground eases towards its height inside the area and
  // blends back into the natural relief over a few units outside it, with a slight undulation so it is not a table.
  for (const d of districts) {
    const out = areaDistance(d.area, x, z)
    const slope = Math.max(0, 1 - Math.max(0, out) / 8)
    if (slope > 0) {
      const target = d.height + 0.16 * Math.sin(x / 4.1 + d.x * 0.7) * Math.cos(z / 3.6 + d.z * 0.5)
      y = y * (1 - slope) + target * slope
    }
  }
  // Ostia: the cove at the end of the port pier is dug down to the water.
  const cove = 1 - smooth(harbourCove.inner, harbourCove.outer, Math.hypot(x - harbourCove.x, z - harbourCove.z))
  if (cove > 0 && y > harbourCove.floor) y = y * (1 - cove) + harbourCove.floor * cove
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

const inDistrict = (x: number, z: number, margin: number) => districts.some(d => areaDistance(d.area, x, z) < margin)

// Lane geometry shared by the painted paths, the walkers and the vegetation. Lanes are smoothed with a
// Catmull-Rom spline so the drawn path and the people on it agree.
const smoothLane = (points: readonly (readonly [number, number])[]) => new T.SplineCurve(points.map(([x, z]) => new T.Vector2(x, z)))
const laneCurves = lanes.map(lane => ({ lane, curve: smoothLane(lane.points) }))
export type WalkRoute = { id: string; needs: readonly District[]; points: T.Vector2[] }
/** Walkable routes: chained lanes, sampled every ~0.7 units. Shared with the ambient life module. */
export const walkRoutes: WalkRoute[] = walks.map(walk => {
  const points: T.Vector2[] = []
  for (const id of walk.lanes) {
    const found = laneCurves.find(c => c.lane.id === id)!
    let part = found.curve.getSpacedPoints(Math.ceil(found.curve.getLength() / 0.7))
    if (points.length && part[0].distanceTo(points[points.length - 1]) > part[part.length - 1].distanceTo(points[points.length - 1])) part = part.reverse()
    points.push(...(points.length ? part.slice(1) : part))
  }
  return { id: walk.id, needs: walk.needs, points }
})
// Wherever the wall can ever run (one ring per stage of the city) stays clear of trees and rocks.
const ringPoints = walled.flatMap((_, i) => perimeter(walled.slice(0, i + 1))?.points ?? [])
const nearRing = (x: number, z: number, radius: number) =>
  ringPoints.some(p => Math.abs(p[0] - x) < radius && Math.abs(p[1] - z) < radius && Math.hypot(p[0] - x, p[1] - z) < radius)
const lanePoints = laneCurves.flatMap(({ curve }) => curve.getSpacedPoints(Math.ceil(curve.getLength() / 1.5)))
const nearRoute = (x: number, z: number, radius: number) =>
  lanePoints.some(p => Math.abs(p.x - x) < radius && Math.abs(p.y - z) < radius && Math.hypot(p.x - x, p.y - z) < radius)

const fields = [
  { x: 58, z: 8, w: 24, d: 28, r: 0.3 }, { x: -14, z: 56, w: 34, d: 16, r: -0.12 },
  { x: -80, z: 4, w: 22, d: 24, r: 0.5 }, { x: 46, z: -42, w: 20, d: 22, r: -0.4 },
  { x: -90, z: 62, w: 24, d: 18, r: 0.2 },
]
const fieldColors = [0xd9b862, 0xa9b865, 0xb89862, 0xe3c675].map(c => new T.Color(c))
function fieldAt(x: number, z: number) {
  for (const f of fields) {
    const dx = x - f.x
    const dz = z - f.z
    const lx = dx * Math.cos(f.r) + dz * Math.sin(f.r)
    const lz = -dx * Math.sin(f.r) + dz * Math.cos(f.r)
    if (Math.abs(lx) < f.w / 2 && Math.abs(lz) < f.d / 2 && !inDistrict(x, z, 3)) return fieldColors[(Math.floor(lz / 3.8) + 9) % fieldColors.length]
  }
}

const grainGLSL = /* glsl */ `
  float speck(vec2 p) {
    vec3 q = fract(p.xyx * vec3(.1031,.1211,.0973));
    q += dot(q,q.yzx+33.33);
    return fract((q.x+q.y)*q.z);
  }
  float dab(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f*f*(3.-2.*f);
    return mix(mix(speck(i),speck(i+vec2(1,0)),f.x),
               mix(speck(i+vec2(0,1)),speck(i+1.),f.x),f.y);
  }
`
const roadMid = new T.Color(0xe0c48f)
const roadEdge = new T.Color(0xb7a572)
/** Painted dirt path: lighter centre, a darker worn edge and a feathered rim that fades into the grass. */
function footpath(curve: T.SplineCurve, width: number, taper: [boolean, boolean]) {
  const positions: number[] = []
  const colors: number[] = []
  const triangles: number[] = []
  const uv: number[] = []
  const intervals = Math.max(2, Math.ceil(curve.getLength() * 2))
  const across = [[-1.45, 0], [-1, 1], [0, 1], [1, 1], [1.45, 0]] as const
  for (let i = 0; i <= intervals; i++) {
    const c = curve.getPointAt(i / intervals)
    const tangent = curve.getTangentAt(i / intervals)
    const wobble = 1 + 0.046 * Math.sin(i * 0.37 + width * 5)
    const ends = Math.min(taper[0] ? Math.min(1, i / 4) : 1, taper[1] ? Math.min(1, (intervals - i) / 4) : 1)
    const radius = width * (.72 + .28*ends) * wobble / 2
    across.forEach(([side, alpha], n) => {
      const x = c.x - side * tangent.y * radius
      const z = c.y + side * tangent.x * radius
      positions.push(x, surface(x, z) + 0.1 + (Math.abs(side) < 0.5 ? 0.012 : 0), z)
      uv.push(side, i * .5)
      const col = Math.abs(side) < 0.5 ? roadMid : roadEdge
      colors.push(col.r, col.g, col.b, alpha * .95 * (.12 + .88*ends))
      if (i && n < across.length - 1) {
        const index = i * across.length + n
        const prev = index - across.length
        triangles.push(prev, prev + 1, index, prev + 1, index + 1, index)
      }
    })
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 4))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geometry.setIndex(triangles)
  geometry.computeVertexNormals()
  return geometry
}
/** Short lanes from the doors of buildings to the nearest lane, merged into one mesh. */
export function makeDriveways(paths: readonly (readonly [number, number][])[]) {
  const geometries = paths.map(points => footpath(smoothLane(points), 1.05, [true, false]))
  if (!geometries.length) return undefined
  const mesh = new T.Mesh(mergeGeometries(geometries), laneMaterial)
  for (const g of geometries) g.dispose()
  mesh.receiveShadow = true
  mesh.renderOrder = 1
  return mesh
}
const laneMaterial = paint(new T.MeshLambertMaterial({ vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), { strength: 0.5, key: 'lane',
  extend(shader) {
    shader.vertexShader = 'varying vec2 vRoad;\n' + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvRoad=uv;')
    shader.fragmentShader = grainGLSL + 'varying vec2 vRoad;\n' + shader.fragmentShader.replace('#include <opaque_fragment>', `
      vec2 p = vRoad;
      float wear = dab(p*vec2(21.,10.));
      float rut = 1.-smoothstep(.025,.11,abs(abs(p.x)-.51+.035*wear));
      vec2 blocks = vec2(p.x*2.5,p.y*2.9);
      vec2 aa = fwidth(blocks);
      blocks.x += mod(floor(blocks.y),2.)*.5;
      float slab = speck(floor(blocks));
      vec2 bevel = smoothstep(vec2(.01),.05+aa*.39,abs(fract(blocks+.5)-.5));
      float mortar = (1.-bevel.x*bevel.y)*(1.-smoothstep(.35,1.1,aa.y));
      float edge = smoothstep(.77,.83,abs(p.x))*(1.-smoothstep(.96,1.,abs(p.x)));
      vec3 paving = vec3(.89,.99,1.23)*(.92 + slab*.21 - .38*mortar + .18*edge);
      outgoingLight *= mix(vec3(1.-rut*.17),paving,uPaved)*(.89+.22*wear);
      #include <opaque_fragment>`)
  },
})
/** Painted lanes of the unlocked districts (a lane shows when every district it needs is open). */
export function makeLanes(unlocked: readonly District[]) {
  const group = new T.Group()
  const shown = laneCurves.filter(({ lane }) => !lane.bridge && lane.needs.every(id => unlocked.includes(id)))
  const ends = shown.flatMap(({ lane }) => [lane.points[0], lane.points[lane.points.length - 1]])
  const joined = (p: readonly [number, number]) => ends.filter(e => Math.hypot(e[0] - p[0], e[1] - p[1]) < 0.5).length > 1 ||
    shown.some(({ curve }) => curve.getSpacedPoints(80).some(q => Math.hypot(q.x - p[0], q.y - p[1]) < 0.5 && q.distanceTo(curve.getPoint(0)) > 1 && q.distanceTo(curve.getPoint(1)) > 1))
  for (const { lane, curve } of shown) {
    const first = lane.points[0]
    const last = lane.points[lane.points.length - 1]
    const mesh = new T.Mesh(footpath(curve, lane.width, [!joined(first), !joined(last)]), laneMaterial)
    mesh.receiveShadow = true
    mesh.renderOrder = 1
    group.add(mesh)
  }
  return group
}

const sand = new T.Color(0xe2cf9a)
const mud = new T.Color(0x9a8559)
const grassDark = new T.Color(0x54855c)
const grassLight = new T.Color(0xb6c973)
const dryGrass = new T.Color(0xd3ab67)
const rockColor = new T.Color(0xa89a80)
const hilltop = new T.Color(0xc4af6c)
const skirtColor = 0xa0a766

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

  // Ground: interpolated colour (grass, dry, rock, sand, fields).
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
  // Smooth normals (computed on the indexed grid) keep the hills round.
  ground.computeVertexNormals()
  const colors: number[] = []
  const vertices = ground.attributes.position
  const normals = ground.attributes.normal
  const color = new T.Color()
  const skirt = new T.Color(skirtColor)
  for (let i = 0; i < vertices.count; i++) {
    const x = vertices.getX(i)
    const z = vertices.getZ(i)
    const y = vertices.getY(i)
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
    color.multiplyScalar(0.91 + noise(x / 1.7, z / 1.7) * 0.17)
    color.lerp(skirt, 1 - edgeFade(x, z))
    colors.push(color.r, color.g, color.b)
  }
  ground.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  const groundMaterial = paint(new T.MeshLambertMaterial({ vertexColors: true }), {
    strength: 0.55,
    key: 'ground',
    extend: shader => {
      shader.uniforms.uTime = uniforms.uTime
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec2 vCloudPos;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvCloudPos = (modelMatrix * vec4(transformed, 1.0)).xz;')
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', grainGLSL + '#include <common>\nvarying vec2 vCloudPos;\nuniform float uTime;')
        .replace('#include <opaque_fragment>', `
          vec2 uvLand = mat2(.8,.6,-.6,.8) * vCloudPos;
          float patchTone = dab(uvLand*.63) + .58*dab(uvLand*vec2(1.7,3.8));
          float leaf = dab(uvLand*vec2(7.,13.));
          outgoingLight *= .76 + .25*patchTone + .16*(leaf-.28);
          outgoingLight *= mix(vec3(.78,.93,.91),vec3(1.13,1.03,.96),smoothstep(.32,1.21,patchTone));
          float cloudN = sin(vCloudPos.x * 0.045 + uTime * 0.05) * sin(vCloudPos.y * 0.05 + vCloudPos.x * 0.01 - uTime * 0.03)
            + 0.5 * sin(vCloudPos.x * 0.11 - uTime * 0.04 + vCloudPos.y * 0.07);
          outgoingLight *= 1.0 - 0.14 * smoothstep(0.35, 0.95, cloudN);
          #include <opaque_fragment>`)
    },
  })
  const terrain = new T.Mesh(ground, groundMaterial)
  terrain.receiveShadow = true
  group.add(terrain)


  // Vegetation and props, all instanced.
  const free = (x: number, z: number, margin = 0) => elevation(x, z) > -0.25 && Math.abs(x - riverZ(z)) > 7 &&
    !inDistrict(x, z, 2.5 + margin) && !nearRoute(x, z, 2 + margin) && !nearRing(x, z, 7 + margin)
  const spread = (count: number, fn: (x: number, z: number, y: number) => void, margin = 0) => {
    for (let i = 0; i < count; i++) {
      const x = random() * 190 - 105
      const z = random() * 184 - 98
      if (free(x, z, margin)) fn(x, surface(x, z), z)
    }
  }
  const cyp = new T.ConeGeometry(0.5, 3.6, 8)
  cyp.translate(0, 1.8, 0)
  const cypress = instances(cyp, material(0xffffff, false), 420, true)
  const trunkGeo = new T.CylinderGeometry(0.1, 0.16, 1, 5)
  trunkGeo.translate(0, 0.5, 0)
  const trunk = instances(trunkGeo, material(0xffffff), 520, true)
  const crownGeo = new T.IcosahedronGeometry(1, 1)
  const crowns = instances(crownGeo, material(0xffffff), 520, true)
  const pines = instances(crownGeo, material(0xffffff), 330, true)
  const bushes = instances(crownGeo, material(0xffffff, false), 320, true)
  const rocks = instances(new T.DodecahedronGeometry(0.4, 0), material(0xffffff), 260, true)
  const tufts = instances(new T.ConeGeometry(0.1, 0.5, 4), material(0xffffff), 1300)
  const petals = instances(new T.OctahedronGeometry(0.1, 0), material(0xffffff), 520)
  spread(900, (x, y, z) => {
    if (fieldAt(x, z)) return
    const r = random()
    const s = 0.7 + random() * 0.8
    if (r < 0.42) cypress.add(x, y - 0.05, z, s * 0.85, s * (0.9 + random() * 0.6), s * 0.85, random() * 3, tint(0x356344, random, 0.3))
    else if (r < 0.7) { // olive: short trunk and grey-green crown
      trunk.add(x, y, z, s * 0.9, s * 0.9, s * 0.9, 0, 0x6b5238)
      crowns.add(x, y + s * 1.05, z, s * 1.05, s * 0.75, s * 1.05, random() * 3, tint(0x8c9c62, random, 0.25))
    } else if (r < 0.82) { // umbrella pine
      trunk.add(x, y, z, s * 0.85, s * 2.6, s * 0.85, 0, 0x6b5238)
      pines.add(x, y + s * 2.7, z, s * 1.7, s * 0.55, s * 1.7, random() * 3, tint(0x3e713e, random, 0.2))
      pines.add(x+.38*s, y+3.06*s, z-.12*s, s*1.11, s*.6, s*1.24, x, 0x72933e)
      pines.add(x-.84*s, y+2.86*s, z+.32*s, s*.78, s*.5, s*.88, z, 0x65893b)
    } else bushes.add(x, y + 0.12, z, s * 0.55, s * 0.4, s * 0.55, random() * 3, tint(0x80964f, random, 0.3))
  })
  spread(1500, (x, y, z) => {
    if (fieldAt(x, z)) return
    tufts.add(x, y + 0.2, z, 0.8 + random() * 0.8, 0.6 + random() * 0.8, 0.8 + random() * 0.8, random() * 3, tint(random() < 0.5 ? 0x8aa056 : 0xb5b862, random, 0.25))
  }, -1)
  const flowerColors = [0xf5eedb, 0xeccb55, 0xd8604a, 0xa98ac0]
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
    if (steep || random() < 0.2) rocks.add(x, y + 0.1, z, 1 + random() * 1.5, 0.7 + random() * 0.9, 1 + random() * 1.5, random() * 3, tint(0xa59d8c, random, 0.35))
  })

  // Reeds and rocks along the riverbanks.
  const reedGeo = new T.ConeGeometry(0.06, 1.3, 3)
  reedGeo.translate(0, 0.65, 0)
  const reedMaterial = paint(new T.MeshLambertMaterial({ flatShading: true }), {
    key: 'reed',
    extend: shader => {
      shader.uniforms.uTime = uniforms.uTime
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nuniform float uTime;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          float ph = instanceMatrix[3].x * 1.7 + instanceMatrix[3].z * 0.9;
          transformed.x += sin(uTime * 1.6 + ph) * 0.07 * position.y;
          transformed.z += cos(uTime * 1.3 + ph) * 0.05 * position.y;`)
    },
  })
  const reeds = instances(reedGeo, reedMaterial, 1000)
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
        reeds.add(rx, by - 0.05, rz, 1, h, 1, random() * 3, tint(random() < 0.6 ? 0x97a653 : 0xc0b268, random, 0.25))
      }
      if (random() < 0.32 && !nearRoute(bx,z,2)) {
        const rx = bx+side*.65
        bushes.add(rx,surface(rx,z),z,.54,.35,.47,z,0x688948)
      }
      if (random() < 0.24) rocks.add(bx + side * 0.4, by + 0.05, z, 1.2, 0.8, 1.2, random() * 3, tint(0xa59d8c, random, 0.3))
    }
  }
  for (const set of [tufts, petals]) set.mesh.userData.fine = true
  for (const set of [cypress, trunk, crowns, pines, bushes, rocks, tufts, petals, reeds]) group.add(set.done())
  // Ink line around the trees (same instances, welded smooth hull, shared instance matrices).
  const treeInk = makeOutline(0x4a4a2c, 0.7)
  for (const [set, geo] of [[cypress, cyp], [crowns, crownGeo], [pines, crownGeo]] as const) {
    const hull = new T.InstancedMesh(smoothHull(geo), treeInk, set.mesh.count)
    hull.instanceMatrix = set.mesh.instanceMatrix
    hull.computeBoundingSphere()
    group.add(hull)
  }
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
  const skirt = new T.Mesh(new T.ShapeGeometry(shape), material(skirtColor, false))
  skirt.rotation.x = -Math.PI / 2
  skirt.position.y = 0.1
  group.add(skirt)
  const hills = instances(new T.IcosahedronGeometry(1, 1), paint(new T.MeshLambertMaterial({}), { strength: 0.4 }), 80)
  const near = new T.Color(0x9aa874)
  const far = new T.Color(0xb9bfb4)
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
