import * as T from 'three'
import { animalParts, boatParts, cartParts, humanParts } from './models/actors'
import { surfaces } from './models/materials'
import type { District } from '../data/districts'
import type { EraId } from './models/palette'
import { bridgeHeight } from './bridge'
import { localRandom, riverZ, surface, walkRoutes, waterLevel } from './terrain'

type Source = { x: number; y: number; z: number; phase: number }
export type SmokeSource = { x: number; y: number; z: number; kind: string }
type Path = { points: T.Vector2[]; lengths: number[]; length: number }

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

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

/** Look of the birds: pale colour and a small scale range (wingspan 1.9 × scale ≈ 0.4–0.65 units). */
export const birdLook = { color: 0xefe9dc, minScale: 0.2, spread: 0.14 }

export function createLife(scene: T.Scene) {
  const group = new T.Group()
  scene.add(group)
  const random = localRandom(9001)
  const dummy = new T.Object3D()
  const color = new T.Color()
  const birdTime = { value: 0 }

  // Birds: two wing triangles that flap in the vertex shader, circling over the city and the hills. Small and pale
  // (wingspan ~0.4-0.65 units) so that from the top camera or in photo mode they read as distant specks, not as dark wedges.
  const wings = new T.BufferGeometry()
  wings.setAttribute('position', new T.Float32BufferAttribute([
    0, 0, 0.28, -0.95, 0, -0.05, 0, 0, -0.3,
    0, 0, 0.28, 0, 0, -0.3, 0.95, 0, -0.05,
  ], 3))
  const birdMaterial = new T.MeshBasicMaterial({ color: birdLook.color, side: T.DoubleSide })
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
    height: 15 + random() * 7, scale: birdLook.minScale + random() * birdLook.spread, wobble: random() * 6,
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

  // Boats on the Tiber: rowing skiffs, a sail punt and (from the Republic on) a merchant ship.
  const bp = boatParts()
  const hullMat = surfaces.matte
  type Vessel = { group: T.Group; z0: number; speed: number; offset: number; seed: number; oars: number; ship?: boolean; sail?: boolean; scale: number }
  const vessels: Vessel[] = []
  const wakeMat = new T.MeshBasicMaterial({ color: 0xf2efe2, transparent: true, opacity: 0.38, depthWrite: false, side: T.DoubleSide })
  const addVessel = (hullGeo: T.BufferGeometry, sailGeo: T.BufferGeometry | null, v: Omit<Vessel, 'group'>) => {
    const g = new T.Group()
    g.add(new T.Mesh(hullGeo, hullMat))
    if (sailGeo) g.add(new T.Mesh(sailGeo, surfaces.cloth))
    const wake = new T.Mesh(bp.wake, wakeMat)
    wake.position.set(0, -0.12, v.ship ? -2.2 : -0.5)
    wake.scale.set(v.ship ? 1.6 : 1, 1, v.ship ? 1.5 : 1)
    g.add(wake)
    group.add(g)
    vessels.push({ ...v, group: g })
  }
  addVessel(bp.skiff, null, { z0: -80, speed: 1.1, offset: -1.4, seed: 0.6, oars: 2, scale: 1.25 })
  addVessel(bp.punt, bp.puntSail, { z0: -30, speed: -0.9, offset: 1.6, seed: 2.1, oars: 0, sail: true, scale: 1.25 })
  addVessel(bp.skiff, null, { z0: 20, speed: 1.3, offset: 0.8, seed: 4.3, oars: 2, scale: 1.25 })
  addVessel(bp.ship, bp.shipSail, { z0: 55, speed: -0.75, offset: -0.4, seed: 5.2, oars: 0, ship: true, sail: true, scale: 1.0 })
  const oarCount = vessels.filter(v => v.oars).length * 4
  const oarMesh = new T.InstancedMesh(bp.oar, hullMat, oarCount)
  oarMesh.frustumCulled = false
  group.add(oarMesh)
  let era = 0
  /** Ground height under walkers and carts: the deck on the bridge, the terrain elsewhere. */
  const ground = (x: number, z: number) => {
    const land = surface(x, z)
    const deck = bridgeHeight(x, z, era as EraId)
    return deck === undefined ? land : Math.max(land, deck)
  }

  // People: walkers on the lanes, a shepherd with his flock, oxcarts. Each route is only active once its districts are open.
  const routeIds = ['palatine-ns', 'palatine-east', 'forum-way', 'subura-way', 'aventine-way', 'trastevere-way', 'ostia-way']
  const paths = routeIds.map(id => makePath(walkRoutes.find(r => r.id === id)!.points))
  const active = routeIds.map(() => true)
  const zero = new T.Matrix4().makeScale(0, 0, 0)
  type Role = 'farmer' | 'toga' | 'woman' | 'soldier' | 'shepherd' | 'porter'
  const earth = [0xc2a06a, 0x8f6b45, 0xb9906a, 0x6f7a4a, 0xa65a3a, 0x7c8a9a, 0xd1b98a]
  const wool = [0xe8dcc0, 0xd9c9a3, 0xc9b790, 0xe3d2b0]
  const pallas = [0xa9372b, 0x3f6e8a, 0xd29a36, 0x8a5a7a, 0x5f7a4a]
  const people: { role: Role; path: number; s: number; speed: number; seed: number; lane: number; tunic: number }[] = []
  const person = (role: Role, path: number, tunic: number, lane = 1) => {
    const i = people.length
    people.push({ role, path, s: random() * 200, speed: (role === 'soldier' ? 0.62 : role === 'shepherd' ? 0.42 : 0.5 + random() * 0.35), seed: random() * 6.28, lane: lane * (0.3 + (i % 3) * 0.08), tunic })
  }
  person('shepherd', 0, 0xcbb487)
  person('toga', 0, wool[0])
  person('woman', 0, wool[1])
  person('farmer', 0, earth[0])
  for (const lane of [-1, 1]) person('soldier', 0, 0xb23a2a, lane)
  person('porter', 1, earth[2])
  person('woman', 1, wool[3])
  person('farmer', 1, earth[3])
  person('toga', 1, wool[2])
  person('toga', 2, wool[1])
  person('porter', 2, earth[1])
  person('woman', 3, wool[0])
  person('farmer', 3, earth[4])
  person('porter', 3, earth[5])
  for (const lane of [-1, 1]) person('soldier', 3, 0xb23a2a, lane)
  person('woman', 4, wool[2])
  person('farmer', 4, earth[0])
  // across the bridge, in Trastevere and on the Ostian way
  person('porter', 5, earth[2])
  person('woman', 5, wool[1])
  person('farmer', 5, earth[5])
  person('toga', 5, wool[3])
  person('porter', 6, earth[4])
  person('woman', 6, wool[0])
  person('farmer', 6, earth[1])
  // soldiers walk in pairs: share the start and the pace
  const soldiers = people.filter(p => p.role === 'soldier')
  for (let i = 0; i < soldiers.length; i += 2) { soldiers[i + 1].s = soldiers[i].s; soldiers[i + 1].speed = soldiers[i].speed; soldiers[i + 1].seed = soldiers[i].seed }
  const hp = humanParts()
  const ap = animalParts()
  const cp = cartParts()
  const longClothes = (p: { role: Role }) => p.role === 'woman'
  const shortPeople = people.map((p, i) => ({ p, i })).filter(({ p }) => !longClothes(p))
  const longPeople = people.map((p, i) => ({ p, i })).filter(({ p }) => longClothes(p))
  const make = (geo: T.BufferGeometry, count: number) => {
    const mesh = new T.InstancedMesh(geo, hullMat, Math.max(1, count))
    mesh.frustumCulled = false
    mesh.count = count
    group.add(mesh)
    return mesh
  }
  const torsoShort = make(hp.torsoShort, shortPeople.length)
  const torsoLong = make(hp.torsoLong, longPeople.length)
  const heads = make(hp.head, people.length)
  const legs = make(hp.leg, people.length * 2)
  const arms = make(hp.arm, people.length * 2)
  const withRole = (role: Role) => people.map((p, i) => ({ p, i })).filter(({ p }) => p.role === role)
  const gear = {
    toga: { list: withRole('toga'), mesh: make(hp.toga, withRole('toga').length) },
    palla: { list: withRole('woman'), mesh: make(hp.palla, withRole('woman').length) },
    soldier: { list: withRole('soldier'), mesh: make(hp.soldier, withRole('soldier').length) },
    shepherd: { list: withRole('shepherd'), mesh: make(hp.shepherd, withRole('shepherd').length) },
    farmer: { list: withRole('farmer'), mesh: make(hp.farmer, withRole('farmer').length) },
    porter: { list: withRole('porter'), mesh: make(hp.porter, withRole('porter').length) },
  }
  shortPeople.forEach(({ p }, n) => torsoShort.setColorAt(n, color.setHex(p.tunic)))
  longPeople.forEach(({ p }, n) => torsoLong.setColorAt(n, color.setHex(p.tunic)))
  gear.toga.list.forEach((_, n) => gear.toga.mesh.setColorAt(n, color.setHex(0xf3ecdc)))
  gear.palla.list.forEach((_, n) => gear.palla.mesh.setColorAt(n, color.setHex(pallas[n % pallas.length])))

  // Flock behind the shepherd
  const flock = Array.from({ length: 7 }, (_, i) => ({ back: 0.8 + i * 0.42 + random() * 0.2, side: (random() - 0.5) * 1.2, seed: random() * 6.28, scale: 0.9 + random() * 0.25 }))
  const sheep = make(ap.sheep, flock.length)

  // Oxcarts
  const carts = [{ path: 1, s: 5, speed: 0.8, geo: cp.hay }, { path: 3, s: 20, speed: 0.7, geo: cp.stone }, { path: 5, s: 12, speed: 0.75, geo: cp.hay }, { path: 6, s: 4, speed: 0.7, geo: cp.stone }]
  const cartBodies = [make(cp.hay, 1), make(cp.stone, 1), make(cp.hay, 1), make(cp.stone, 1)]
  const cartWheels = make(cp.wheel, carts.length * 2)
  const oxen = make(ap.ox, carts.length * 2)
  const oxLegs = make(ap.oxLeg, carts.length * 8)

  const boatMatrix = new T.Matrix4()
  const local = new T.Matrix4()
  const frame = new T.Matrix4()
  /** mesh[i] = parent × translate(x, y, z) × rotateX(rx) × rotateY(ry) */
  const put = (mesh: T.InstancedMesh, i: number, parent: T.Matrix4, x: number, y: number, z: number, rx = 0, ry = 0) => {
    local.makeRotationX(rx)
    if (ry) local.premultiply(frame.makeRotationY(ry))
    local.setPosition(x, y, z)
    mesh.setMatrixAt(i, frame.multiplyMatrices(parent, local))
  }

  let on = true
  let population = 80
  let hasBarracks = false
  let hasTrade = false
  function personActive(index: number) {
    const person = people[index]
    if (!active[person.path]) return false
    if (person.role === 'soldier') return hasBarracks
    if (person.role === 'shepherd') return era <= 1
    return (index * 47) % people.length < Math.min(people.length, 6 + Math.floor(Math.sqrt(population)))
  }
  const api = {
    group,
    setPopulation(value: number, barracks: boolean, trade: boolean) { population = value; hasBarracks = barracks; hasTrade = trade },
    /** Era 0-6: the merchant ship sails the Tiber from the Republic (era 2) on. */
    setEra(value: number) { era = value },
    setEnabled(value: boolean) { on = value; group.visible = value },
    /** Only the routes whose districts are all open carry people and carts. */
    setDistricts(open: readonly District[]) {
      routeIds.forEach((id, i) => { active[i] = walkRoutes.find(r => r.id === id)!.needs.every(d => open.includes(d)) })
    },
    /** Places chimney smoke at every source the caller passes (models that expose userData.smoke). */
    setSources(list: SmokeSource[]) {
      sources = list.slice(0, maxSources).map(s => ({ x: s.x, y: s.y, z: s.z, phase: random() }))
      smokeMesh.count = sources.length * puffsPerSource
    },
    update(time: number, far = false) {
      if (!on) return
      birdMesh.count = far ? Math.ceil(birds.length / 2) : birds.length
      birdTime.value = time
      birds.forEach((b, i) => {
        if (i >= birdMesh.count) return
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
        for (let k = 0; k < puffsPerSource; k += far ? 2 : 1) {
          const t = (time * 0.16 + k / puffsPerSource + s.phase) % 1
          dummy.position.set(s.x + t * 1.8 + Math.sin(t * 6 + s.phase * 9) * 0.1, s.y + t * 3.4, s.z - t * 0.6)
          dummy.rotation.set(0, 0, 0)
          dummy.scale.setScalar((0.16 + t * 0.5) * (1 - smooth(0.72, 1, t)))
          dummy.updateMatrix()
          smokeMesh.setMatrixAt(n++, dummy.matrix)
        }
      }
      smokeMesh.count = n
      smokeMesh.instanceMatrix.needsUpdate = true

      const t = time
      let oarIndex = 0
      for (const v of vessels) {
        const visible = !v.ship || era >= 2
        v.group.visible = visible
        if (!visible) { for (let k = 0; k < v.oars * 2; k++) oarMesh.setMatrixAt(oarIndex++, dummy.matrix.makeScale(0, 0, 0)); continue }
        const span = 170
        const z = ((v.z0 + t * v.speed + 85) % span + span) % span - 85
        const x = riverZ(z) + v.offset
        const dir = Math.sign(v.speed)
        const slope = (riverZ(z + 1) - riverZ(z - 1)) / 2
        const yaw = Math.atan2(slope * dir, dir)
        dummy.position.set(x, waterLevel + 0.1 + Math.sin(t * 1.6 + v.seed) * 0.03, z)
        dummy.rotation.set(Math.sin(t * 1.1 + v.seed) * 0.03, yaw, Math.sin(t * 1.3 + v.seed) * 0.05)
        dummy.scale.setScalar(v.scale)
        dummy.updateMatrix()
        v.group.position.copy(dummy.position)
        v.group.rotation.copy(dummy.rotation)
        v.group.scale.copy(dummy.scale)
        boatMatrix.copy(dummy.matrix)
        // rowing: two oars per side, sweeping in unison with a dip
        for (let k = 0; k < v.oars * 2; k++) {
          const side = k % 2 ? -1 : 1
          const lock = k < 2 ? -0.2 : 0.45
          const stroke = Math.sin(t * 2.2 + v.seed)
          const sweep = stroke * 0.42
          local.makeRotationZ(-0.28 + Math.max(0, Math.cos(t * 2.2 + v.seed)) * 0.12)
          frame.makeRotationY(side > 0 ? sweep : Math.PI - sweep)
          local.premultiply(frame)
          local.setPosition(side * 0.43, 0.31, lock)
          oarMesh.setMatrixAt(oarIndex++, frame.multiplyMatrices(boatMatrix, local))
        }
      }
      oarMesh.instanceMatrix.needsUpdate = true

      // People
      const phaseOf = (w: { s: number; speed: number }) => (w.s + time * w.speed) * 9.5
      let nShort = 0
      let nLong = 0
      people.forEach((w, i) => {
        const p = along(paths[w.path], w.s + time * w.speed)
        const ph = phaseOf(w)
        const swing = Math.sin(ph)
        const lx = Math.cos(Math.atan2(p.dx, p.dz)) * w.lane
        const lz = -Math.sin(Math.atan2(p.dx, p.dz)) * w.lane
        const px = p.x + lx
        const pz = p.z + lz
        dummy.position.set(px, ground(px, pz) + 0.1 + Math.abs(swing) * 0.018, pz)
        dummy.rotation.set(0, Math.atan2(p.dx, p.dz), Math.sin(ph * 0.5) * 0.04)
        dummy.scale.setScalar(w.role === 'woman' ? 1.12 : 1.22)
        dummy.updateMatrix()
        boatMatrix.copy(personActive(i) ? dummy.matrix : zero)
        if (w.role === 'woman') torsoLong.setMatrixAt(nLong++, boatMatrix)
        else torsoShort.setMatrixAt(nShort++, boatMatrix)
        heads.setMatrixAt(i, boatMatrix)
        const carry = w.role === 'soldier' || w.role === 'shepherd' || w.role === 'farmer'
        put(legs, i * 2, boatMatrix, -0.045, 0.23, 0, swing * 0.62)
        put(legs, i * 2 + 1, boatMatrix, 0.045, 0.23, 0, -swing * 0.62)
        put(arms, i * 2, boatMatrix, -0.145, 0.46, 0, carry ? 0.15 : -swing * 0.5)
        put(arms, i * 2 + 1, boatMatrix, 0.145, 0.46, 0, w.role === 'porter' ? -2.4 : swing * 0.5)
      })
      for (const g of Object.values(gear)) {
        g.list.forEach(({ i }, n) => {
          const w = people[i]
          const p = along(paths[w.path], w.s + time * w.speed)
          const ph = phaseOf(w)
          const swing = Math.sin(ph)
          const lx = Math.cos(Math.atan2(p.dx, p.dz)) * w.lane
          const lz = -Math.sin(Math.atan2(p.dx, p.dz)) * w.lane
          dummy.position.set(p.x + lx, ground(p.x + lx, p.z + lz) + 0.1 + Math.abs(swing) * 0.018, p.z + lz)
          dummy.rotation.set(0, Math.atan2(p.dx, p.dz), Math.sin(ph * 0.5) * 0.04)
          dummy.scale.setScalar(w.role === 'woman' ? 1.12 : 1.22)
          dummy.updateMatrix()
          g.mesh.setMatrixAt(n, personActive(i) ? dummy.matrix : zero)
        })
        g.mesh.instanceMatrix.needsUpdate = true
      }
      for (const mesh of [torsoShort, torsoLong, heads, legs, arms]) mesh.instanceMatrix.needsUpdate = true
      for (const mesh of [torsoShort, torsoLong, gear.toga.mesh, gear.palla.mesh]) if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true

      // Flock following the shepherd
      const lead = people[0]
      flock.forEach((f, i) => {
        const p = along(paths[lead.path], lead.s + time * lead.speed - f.back)
        const ang = Math.atan2(p.dx, p.dz)
        const x = p.x + Math.cos(ang) * f.side
        const z = p.z - Math.sin(ang) * f.side
        const hop = Math.abs(Math.sin(time * 5 + f.seed)) * 0.025
        dummy.position.set(x, ground(x, z) + 0.1 + hop, z)
        dummy.rotation.set(Math.sin(time * 2 + f.seed) * 0.05, ang + Math.sin(time * 0.7 + f.seed) * 0.15, 0)
        dummy.scale.setScalar(f.scale * 1.15)
        dummy.updateMatrix()
        sheep.setMatrixAt(i, personActive(0) ? dummy.matrix : zero)
      })
      sheep.instanceMatrix.needsUpdate = true

      // Oxcarts: the whole convoy turns with the road, wheels spin with the distance
      carts.forEach((c, i) => {
        const walked = c.s + time * c.speed
        const p = along(paths[c.path], walked)
        dummy.position.set(p.x, ground(p.x, p.z) + 0.1, p.z)
        dummy.rotation.set(0, Math.atan2(p.dx, p.dz), 0)
        dummy.scale.setScalar(1.15)
        dummy.updateMatrix()
        boatMatrix.copy(hasTrade && active[c.path] ? dummy.matrix : zero)
        cartBodies[i].setMatrixAt(0, boatMatrix)
        const spin = walked / 0.26 / 1.15
        put(cartWheels, i * 2, boatMatrix, -0.4, 0, -0.05, spin)
        put(cartWheels, i * 2 + 1, boatMatrix, 0.4, 0, -0.05, spin)
        const gait = walked * 8
        for (const [o, ox] of [[0, -0.17], [1, 0.17]] as const) {
          const bob = Math.abs(Math.sin(gait + o)) * 0.012
          put(oxen, i * 2 + o, boatMatrix, ox, bob, 1.55)
          for (let l = 0; l < 4; l++) {
            const sx = l % 2 ? 1 : -1
            const sz = l < 2 ? 0.22 : -0.22
            const dir = (l === 0 || l === 3) ? 1 : -1
            put(oxLegs, i * 8 + o * 4 + l, boatMatrix, ox + sx * 0.09, 0.27 + bob, 1.55 + sz, dir * Math.sin(gait + o * 0.6) * 0.45)
          }
        }
      })
      for (const mesh of [...cartBodies, cartWheels, oxen, oxLegs]) mesh.instanceMatrix.needsUpdate = true
    },
  }
  return api
}
