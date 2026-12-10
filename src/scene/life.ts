import * as T from 'three'
import { localRandom, riverZ, routes, surface, waterLevel } from './terrain'

type Source = { x: number; y: number; z: number; phase: number }
export type SmokeSource = { x: number; y: number; z: number; kind: string }
type Path = { points: T.Vector2[]; lengths: number[]; length: number }

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
const smokes = /^(house|sawmill)$|forge|smith|bak|kiln|oven|bath|pottery|furnace/

function makePath(points: T.Vector2[]): Path {
  const lengths = [0]
  for (let i = 1; i < points.length; i++) lengths.push(lengths[i - 1] + points[i].distanceTo(points[i - 1]))
  return { points, lengths, length: lengths[lengths.length - 1] }
}
const out = { x: 0, z: 0, dx: 0, dz: 0 }
// Position on a path after walking `s` units, bouncing back and forth.
function along(path: Path, s: number) {
  const cycle = path.length * 2
  let u = ((s % cycle) + cycle) % cycle
  const back = u > path.length
  if (back) u = cycle - u
  let i = 1
  while (i < path.points.length - 1 && path.lengths[i] < u) i++
  const a = path.points[i - 1]
  const b = path.points[i]
  const t = (u - path.lengths[i - 1]) / Math.max(1e-6, path.lengths[i] - path.lengths[i - 1])
  out.x = a.x + (b.x - a.x) * t
  out.z = a.y + (b.y - a.y) * t
  out.dx = (back ? -1 : 1) * (b.x - a.x)
  out.dz = (back ? -1 : 1) * (b.y - a.y)
  return out
}

export function createLife(scene: T.Scene) {
  const group = new T.Group()
  scene.add(group)
  const random = localRandom(9001)
  const dummy = new T.Object3D()
  const color = new T.Color()
  const birdTime = { value: 0 }

  // Birds: two wing triangles that flap in the vertex shader, circling over the city and the hills.
  const wings = new T.BufferGeometry()
  wings.setAttribute('position', new T.Float32BufferAttribute([
    0, 0, 0.28, -0.95, 0, -0.05, 0, 0, -0.3,
    0, 0, 0.28, 0, 0, -0.3, 0.95, 0, -0.05,
  ], 3))
  const birdMaterial = new T.MeshBasicMaterial({ color: 0x3b3329, side: T.DoubleSide })
  birdMaterial.onBeforeCompile = shader => {
    shader.uniforms.uBirdTime = birdTime
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uBirdTime;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        float flap = instanceMatrix[3].x * 1.3 + instanceMatrix[3].z;
        transformed.y += sin(uBirdTime * 8.0 + flap) * abs(position.x) * 0.55;`)
  }
  const flocks = [{ x: -14, z: -4, r: 26 }, { x: -48, z: -14, r: 20 }, { x: 22, z: 16, r: 18 }]
  const birds = Array.from({ length: 15 }, (_, i) => ({
    flock: flocks[i % flocks.length], angle: random() * 6.28, speed: (0.12 + random() * 0.1) * (i % 2 ? 1 : -1), radius: 0.55 + random() * 0.5,
    height: 15 + random() * 7, scale: 0.55 + random() * 0.4, wobble: random() * 6,
  }))
  const birdMesh = new T.InstancedMesh(wings, birdMaterial, birds.length)
  birdMesh.frustumCulled = false
  group.add(birdMesh)

  // Chimney smoke.
  const puffsPerSource = 5
  const maxSources = 30
  const smokeMesh = new T.InstancedMesh(new T.IcosahedronGeometry(1, 0),
    new T.MeshBasicMaterial({ color: 0xe0d9cb, transparent: true, opacity: 0.55, depthWrite: false }), maxSources * puffsPerSource)
  smokeMesh.frustumCulled = false
  smokeMesh.count = 0
  group.add(smokeMesh)
  let sources: Source[] = []

  // Boats on the Tiber.
  const hullGeo = new T.BoxGeometry(0.9, 0.34, 2.8)
  const hp = hullGeo.attributes.position
  for (let i = 0; i < hp.count; i++) {
    if (hp.getZ(i) > 0) hp.setX(i, hp.getX(i) * 0.15)
    if (hp.getY(i) > 0) hp.setX(i, hp.getX(i) * 1.18)
  }
  hullGeo.computeVertexNormals()
  const boatCount = 3
  const hulls = new T.InstancedMesh(hullGeo, new T.MeshLambertMaterial({ color: 0x8a5c33, flatShading: true }), boatCount)
  const masts = new T.InstancedMesh(new T.CylinderGeometry(0.035, 0.045, 2.1, 5), new T.MeshLambertMaterial({ color: 0x5b4126 }), boatCount)
  const sailGeo = new T.BufferGeometry()
  sailGeo.setAttribute('position', new T.Float32BufferAttribute([0, 0.2, 0.05, 0, 2.0, 0.05, 0, 0.2, 1.05, 0, 0.2, 0.05, 0, 0.2, -0.9, 0, 1.9, 0.05], 3))
  sailGeo.computeVertexNormals()
  const sails = new T.InstancedMesh(sailGeo, new T.MeshLambertMaterial({ color: 0xefe3c6, emissive: 0x7a705c, side: T.DoubleSide, flatShading: true }), boatCount)
  for (const mesh of [hulls, masts, sails]) { mesh.frustumCulled = false; group.add(mesh) }
  const boats = Array.from({ length: boatCount }, (_, i) => ({
    z0: -80 + i * 50, speed: (1.1 + random() * 0.5) * (i === 1 ? -1 : 1), offset: (random() - 0.5) * 3, seed: random() * 6,
  }))

  // Walkers and carts along the dirt roads (kept clear of the building plots).
  const slice = (name: string, z0: number, z1: number) =>
    makePath(routes.find(r => r.name === name)!.points.filter(p => p.y >= z0 && p.y <= z1))
  const paths = [makePath(routes.find(r => r.name === 'foot')!.points), slice('track', 12, 88), slice('track', -88, -26)]
  const walkers = Array.from({ length: 14 }, (_, i) => ({
    path: paths[i < 6 ? 0 : 1 + (i % 2)], s: random() * 200, speed: 0.5 + random() * 0.4, seed: random() * 6,
  }))
  const tunics = [0xb7452f, 0xd8c9a3, 0x4f6f8a, 0xc79a45, 0x7f5a3a, 0x8f3e4a]
  const bodyGeo = new T.ConeGeometry(0.16, 0.55, 5)
  bodyGeo.translate(0, 0.28, 0)
  const bodies = new T.InstancedMesh(bodyGeo, new T.MeshLambertMaterial({ flatShading: true }), walkers.length)
  const headGeo = new T.IcosahedronGeometry(0.09, 0)
  headGeo.translate(0, 0.62, 0)
  const heads = new T.InstancedMesh(headGeo, new T.MeshLambertMaterial({ color: 0xd2a27a, flatShading: true }), walkers.length)
  for (let i = 0; i < walkers.length; i++) bodies.setColorAt(i, color.setHex(tunics[i % tunics.length]))
  const carts = [{ path: paths[1], s: 5, speed: 1.0 }, { path: paths[2], s: 20, speed: 0.9 }]
  const cartBodies = new T.InstancedMesh(new T.BoxGeometry(0.62, 0.22, 1.0), new T.MeshLambertMaterial({ color: 0x7e5733, flatShading: true }), carts.length)
  const cartLoads = new T.InstancedMesh(new T.BoxGeometry(0.5, 0.26, 0.8), new T.MeshLambertMaterial({ color: 0xd2ae5b, flatShading: true }), carts.length)
  const wheelGeo = new T.CylinderGeometry(0.2, 0.2, 0.06, 8)
  wheelGeo.rotateZ(Math.PI / 2)
  const wheels = new T.InstancedMesh(wheelGeo, new T.MeshLambertMaterial({ color: 0x4a3524, flatShading: true }), carts.length * 2)
  for (const mesh of [bodies, heads, cartBodies, cartLoads, wheels]) { mesh.frustumCulled = false; group.add(mesh) }

  const boatMatrix = new T.Matrix4()
  const local = new T.Matrix4()
  const place = (mesh: T.InstancedMesh, i: number, parent: T.Matrix4, x: number, y: number, z: number) => {
    mesh.setMatrixAt(i, local.makeTranslation(x, y, z).premultiply(parent))
  }
  let on = true
  const api = {
    group,
    setEnabled(value: boolean) { on = value; group.visible = value },
    /** Places chimney smoke over the buildings that burn something. */
    setSources(list: SmokeSource[]) {
      sources = list.filter(s => smokes.test(s.kind)).slice(0, maxSources).map(s => ({ x: s.x, y: s.y, z: s.z, phase: random() }))
      smokeMesh.count = sources.length * puffsPerSource
    },
    update(time: number) {
      if (!on) return
      birdTime.value = time
      birds.forEach((b, i) => {
        const a = b.angle + time * b.speed
        const x = b.flock.x + Math.cos(a) * b.flock.r * b.radius
        const z = b.flock.z + Math.sin(a) * b.flock.r * b.radius
        dummy.position.set(x, b.height + Math.sin(time * 0.6 + b.wobble) * 0.8, z)
        dummy.rotation.set(0, -a + (b.speed > 0 ? 0 : Math.PI), Math.sin(time * 0.9 + b.wobble) * 0.15)
        dummy.scale.setScalar(b.scale)
        dummy.updateMatrix()
        birdMesh.setMatrixAt(i, dummy.matrix)
      })
      birdMesh.instanceMatrix.needsUpdate = true

      let n = 0
      for (const s of sources) {
        for (let k = 0; k < puffsPerSource; k++) {
          const t = (time * 0.16 + k / puffsPerSource + s.phase) % 1
          dummy.position.set(s.x + t * 1.8 + Math.sin(t * 6 + s.phase * 9) * 0.1, s.y + t * 3.4, s.z - t * 0.6)
          dummy.rotation.set(0, 0, 0)
          dummy.scale.setScalar((0.16 + t * 0.5) * (1 - smooth(0.72, 1, t)))
          dummy.updateMatrix()
          smokeMesh.setMatrixAt(n++, dummy.matrix)
        }
      }
      smokeMesh.instanceMatrix.needsUpdate = true

      boats.forEach((b, i) => {
        const span = 150
        const z = ((b.z0 + time * b.speed + 80) % span + span) % span - 80
        const x = riverZ(z) + b.offset
        const slope = (riverZ(z + 1) - riverZ(z - 1)) / 2
        const yaw = Math.atan2(slope * Math.sign(b.speed), Math.sign(b.speed))
        dummy.position.set(x, waterLevel + 0.1 + Math.sin(time * 1.6 + b.seed) * 0.03, z)
        dummy.rotation.set(Math.sin(time * 1.1 + b.seed) * 0.03, yaw, Math.sin(time * 1.3 + b.seed) * 0.05)
        dummy.scale.setScalar(1.5)
        dummy.updateMatrix()
        boatMatrix.copy(dummy.matrix)
        place(hulls, i, boatMatrix, 0, 0, 0)
        place(masts, i, boatMatrix, 0, 1.1, 0.1)
        place(sails, i, boatMatrix, 0, 0.1, 0)
        hulls.setColorAt(i, color.setHex(i === 1 ? 0x6f4a2c : 0x8a5c33))
      })
      for (const mesh of [hulls, masts, sails]) mesh.instanceMatrix.needsUpdate = true
      if (hulls.instanceColor) hulls.instanceColor.needsUpdate = true

      walkers.forEach((w, i) => {
        const p = along(w.path, w.s + time * w.speed)
        const y = surface(p.x, p.z) + 0.1 + Math.abs(Math.sin(time * w.speed * 7 + w.seed)) * 0.05
        dummy.position.set(p.x + Math.cos(w.seed) * 0.35, y, p.z + Math.sin(w.seed) * 0.35)
        dummy.rotation.set(0, Math.atan2(p.dx, p.dz), Math.sin(time * w.speed * 7 + w.seed) * 0.08)
        dummy.scale.setScalar(1)
        dummy.updateMatrix()
        bodies.setMatrixAt(i, dummy.matrix)
        heads.setMatrixAt(i, dummy.matrix)
      })
      bodies.instanceMatrix.needsUpdate = true
      heads.instanceMatrix.needsUpdate = true
      if (bodies.instanceColor) bodies.instanceColor.needsUpdate = true

      carts.forEach((c, i) => {
        const p = along(c.path, c.s + time * c.speed)
        const y = surface(p.x, p.z) + 0.15
        dummy.position.set(p.x, y, p.z)
        dummy.rotation.set(0, Math.atan2(p.dx, p.dz), 0)
        dummy.updateMatrix()
        boatMatrix.copy(dummy.matrix)
        place(cartBodies, i, boatMatrix, 0, 0.22, 0)
        place(cartLoads, i, boatMatrix, 0, 0.45, 0)
        place(wheels, i * 2, boatMatrix, -0.34, 0.12, -0.05)
        place(wheels, i * 2 + 1, boatMatrix, 0.34, 0.12, -0.05)
      })
      for (const mesh of [cartBodies, cartLoads, wheels]) mesh.instanceMatrix.needsUpdate = true
    },
  }
  return api
}
