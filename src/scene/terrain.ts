import * as T from 'three'
import { districts, tileSize } from '../data/districts'

const riverZ = (z: number) => -34 + 7 * Math.sin(z / 15) + 4 * Math.cos(z / 26)
const groundSize = { width: 205, depth: 200, columns: 104, rows: 100, x: -12, z: -6 }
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

export function elevation(x: number, z: number) {
  const bank = Math.abs(x - riverZ(z))
  const land = Math.min(1, Math.max(0, (bank - 4.3) / 5))
  const hill = (cx: number, cz: number, width: number, height: number) =>
    height * Math.max(0, 1 - Math.hypot((x - cx) / width, (z - cz) / width)) ** 1.8
  const hillside = hill(-65, -16, 29, 8) + hill(-54, 17, 24, 6) +
    hill(23, -32, 23, 6) + hill(16, 25, 21, 5) + hill(-19, -51, 24, 7)
  let y = (0.25 + hillside + 0.72 * Math.sin(x / 8) * Math.cos(z / 11)) * land - (1 - land) * 1.8
  for (const d of districts) {
    const dx = Math.max(0, d.x - x, x - d.x - d.columns * tileSize)
    const dz = Math.max(0, d.z - z, z - d.z - d.rows * tileSize)
    const slope = Math.max(0, 1 - Math.hypot(dx, dz) / 8)
    if (slope > 0) y = y * (1 - slope) + d.height * slope
  }
  return y
}

function surface(x: number, z: number) {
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

function ribbon(center: (z: number) => number, width: number, mat: T.Material, height: (x: number, z: number) => number) {
  const positions: number[] = []
  const indices: number[] = []
  for (let z = -105; z <= 105; z += 1.5) {
    const x = center(z)
    positions.push(x - width / 2, height(x - width / 2, z), z, x + width / 2, height(x + width / 2, z), z)
    const i = positions.length / 3 - 2
    if (i) indices.push(i - 2, i, i - 1, i - 1, i, i + 1)
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  return new T.Mesh(geo, mat)
}

function footpath(points: [number, number][], width: number, mat: T.Material) {
  const curve = new T.SplineCurve(points.map(([x, z]) => new T.Vector2(x, z)))
  const positions: number[] = []
  const triangles: number[] = []
  const intervals = Math.ceil(curve.getLength() * 2)
  for (let i = 0; i <= intervals; i++) {
    const center = curve.getPointAt(i / intervals)
    const tangent = curve.getTangentAt(i / intervals)
    const radius = width * Math.min(1, (intervals - i) / 4) / 2
    for (const side of [-1, 1]) {
      const x = center.x - side * tangent.y * radius
      const z = center.y + side * tangent.x * radius
      positions.push(x, surface(x, z) + 0.085, z)
    }
    const index = i * 2
    if (i) triangles.push(index - 2, index - 1, index, index - 1, index + 1, index)
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geometry.setIndex(triangles)
  geometry.computeVertexNormals()
  return new T.Mesh(geometry, mat)
}

export function makeTerrain() {
  const group = new T.Group()
  const random = localRandom(531)
  const ground = new T.PlaneGeometry(groundSize.width, groundSize.depth, groundSize.columns, groundSize.rows)
  ground.rotateX(-Math.PI / 2)
  ground.translate(groundSize.x, 0, groundSize.z)
  const points = ground.attributes.position
  for (let i = 0; i < points.count; i++) points.setY(i, elevation(points.getX(i), points.getZ(i)))
  const facets = ground.toNonIndexed()
  const colors: number[] = []
  const vertices = facets.attributes.position
  const olive = new T.Color()
  for (let i = 0; i < vertices.count; i += 3) {
    const d = Math.abs(vertices.getX(i) - riverZ(vertices.getZ(i)))
    const x = vertices.getX(i)
    const z = vertices.getZ(i)
    olive.setHex(d < 7.3 ? 0xb9a775 : 0x86935b)
    const patch = Math.sin(x / 11 + z / 8) * Math.cos(z / 10)
    olive.multiplyScalar(0.88 + patch * 0.11 + random() * 0.16)
    for (let j = 0; j < 3; j++) colors.push(olive.r, olive.g, olive.b)
  }
  facets.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  facets.computeVertexNormals()
  group.add(new T.Mesh(facets, new T.MeshLambertMaterial({ vertexColors: true, flatShading: true })))
  ground.dispose()
  const water = new T.MeshBasicMaterial({ color: 0x447f86 })
  const edge = new T.MeshBasicMaterial({ color: 0x639ca1 })
  group.add(ribbon(riverZ, 12.5, edge, () => -0.62))
  group.add(ribbon(riverZ, 9.6, water, () => -0.59))
  const track = material(0xc9a677)
  group.add(ribbon(z => 8.5 + 2.8 * Math.sin(z / 9), 1.6, track, (x, z) => surface(x, z) + 0.13))
  group.add(footpath([[10.5, 7], [5, 9.5], [-2, 10.1], [-7.5, 9.5], [-13, 5.5], [-14.5, -1.5], [-13, -9], [-8, -14]], 1.4, track))

  const dummy = new T.Object3D()
  const needles = new T.InstancedMesh(new T.ConeGeometry(0.65, 3.8, 5), material(0x415c3a), 290)
  const canopy = new T.InstancedMesh(new T.IcosahedronGeometry(1.05, 0), material(0x667143), 290)
  const trunks = new T.InstancedMesh(box, material(0x594531), 290)
  let cypresses = 0
  let olives = 0
  let stems = 0
  for (let i = 0; i < 290; i++) {
    const x = random() * 155 - 91
    const z = random() * 144 - 75
    if (Math.abs(x - riverZ(z)) < 8 || Math.abs(x - 8.5 - 2.8 * Math.sin(z / 9)) < 1.6 ||
      districts.some(d => x > d.x - 1 && x < d.x + d.columns * tileSize + 1 && z > d.z - 1 && z < d.z + d.rows * tileSize + 1)) continue
    const size = 0.62 + random() * 0.78
    const y = surface(x, z)
    const conifer = random() < 0.52
    dummy.position.set(x, y + size * (conifer ? 1.8 : 1.35), z)
    dummy.scale.set(size, size, size)
    dummy.rotation.y = random() * Math.PI
    dummy.updateMatrix()
    if (conifer) needles.setMatrixAt(cypresses++, dummy.matrix)
    else canopy.setMatrixAt(olives++, dummy.matrix)
    dummy.position.y = y + size * 0.44
    dummy.scale.set(size * 0.18, size * 0.9, size * 0.18)
    dummy.updateMatrix()
    trunks.setMatrixAt(stems++, dummy.matrix)
  }
  needles.count = cypresses
  canopy.count = olives
  trunks.count = stems
  group.add(needles, canopy, trunks)
  const ripples = new T.InstancedMesh(box, new T.MeshBasicMaterial({ color: 0x85aeb0, transparent: true, opacity: 0.48 }), 85)
  for (let i = 0; i < ripples.count; i++) {
    const z = random() * 180 - 88
    dummy.position.set(riverZ(z) + (random() - 0.5) * 7.8, -0.55, z)
    dummy.rotation.y = 0.72
    dummy.scale.set(0.05, 0.01, 0.35 + random() * 2.4)
    dummy.updateMatrix()
    ripples.setMatrixAt(i, dummy.matrix)
  }
  group.add(ripples)
  return group
}
