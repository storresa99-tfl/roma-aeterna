import * as T from 'three'
import type { Building, State } from '../game/types'
import { Kit } from './models/kit'
import { paint } from './models/materials'
import { burning, unrest, upgradeHighlights, workProgress } from './signals'

// Live markers drawn over the (batched, static) city: building sites with a scaffold, a small treadwheel crane and
// workers; the «up» arrow over buildings that can be upgraded; fire and smoke after a fire event; and unrest
// flags and a restless crowd on the forum plaza when the people rise. Everything here is rebuilt in `set()`
// when the game state changes and animated in `update()` (the scene only calls it while it is drawing).

/** Where a building stands in the world (filled by the city view). */
export type Anchor = {
  x: number; y: number; z: number
  /** Turn of the plot (the front of the model looks to (sin rot, cos rot)). */
  rot: number
  /** Footprint radius. */
  r: number
  /** Height of the model above its ground. */
  height: number
}

const seeded = (seed: number) => () => {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
  return seed / 0x100000000
}
const lambert = (hex: number) => paint(new T.MeshLambertMaterial({ color: hex, flatShading: true }), { strength: 0.6, key: 'ind' })
const basic = (hex: number, opacity = 1) => new T.MeshBasicMaterial({ color: hex, transparent: opacity < 1, opacity, depthWrite: opacity >= 1, fog: true })

const timber = 0x6b4a33
const plank = 0xc29a60
const rope = lambert(0x8a6e45)
const blockMat = lambert(0xa89878)
const toga = lambert(0xe9ddc2)
const tunic = lambert(0xb8683a)
const skin = lambert(0xd6a47c)
const people = [toga, tunic, lambert(0x7a8a60), lambert(0x4f6f8a)]

// ── Marker texture: a red disc with a white arrow and a thin gold ring ──────────────────────────
let arrowTexture: T.CanvasTexture | undefined
function arrow() {
  if (arrowTexture) return arrowTexture
  const size = 128
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const g = canvas.getContext('2d')!
  g.shadowColor = 'rgba(40,24,12,.45)'
  g.shadowBlur = 8
  g.shadowOffsetY = 3
  g.beginPath()
  g.arc(64, 62, 46, 0, Math.PI * 2)
  g.fillStyle = '#a3262a'
  g.fill()
  g.shadowColor = 'transparent'
  g.lineWidth = 2
  g.strokeStyle = '#d9b25a'
  g.beginPath()
  g.arc(64, 62, 42, 0, Math.PI * 2)
  g.stroke()
  g.fillStyle = '#fff'
  g.beginPath()
  g.moveTo(64, 30)
  g.lineTo(90, 62)
  g.lineTo(74, 62)
  g.lineTo(74, 90)
  g.lineTo(54, 90)
  g.lineTo(54, 62)
  g.lineTo(38, 62)
  g.closePath()
  g.fill()
  arrowTexture = new T.CanvasTexture(canvas)
  arrowTexture.colorSpace = T.SRGBColorSpace
  return arrowTexture
}

// ── Shared small geometries ─────────────────────────────────────────────────────────────────────
const worker = (() => {
  const body = new T.ConeGeometry(0.1, 0.34, 6)
  body.translate(0, 0.17, 0)
  return body
})()
const head = new T.SphereGeometry(0.058, 6, 5)
head.translate(0, 0.4, 0)
const flameGeo = new T.ConeGeometry(0.5, 1, 5)
flameGeo.translate(0, 0.5, 0)
const puffGeo = new T.IcosahedronGeometry(1, 0)
const poleGeo = new T.CylinderGeometry(0.03, 0.04, 1, 5)
poleGeo.translate(0, 0.5, 0)
const clothGeo = new T.PlaneGeometry(1, 0.62)
clothGeo.translate(0.5, 0, 0)
const shared = new Set<T.BufferGeometry>([worker, head, flameGeo, puffGeo, poleGeo, clothGeo])
const dummy = new T.Object3D()
const colour = new T.Color()

type Site = {
  group: T.Group
  jib: T.Group
  hook: T.Group
  ropeMesh: T.Mesh
  block: T.Mesh
  wheel: T.Mesh
  workers: { mesh: T.Mesh; x0: number; x1: number; y: number; z: number; phase: number }[]
  height: number
  phase: number
  reach: number
}

/** Treadwheel crane: mast with a wheel at the foot, a swinging jib and a hoist that goes up and down. */
function buildCrane(height: number, reach: number, seed: number) {
  const k = new Kit(seeded(seed), 1)
  k.box(0, 0, 0, 0.5, 0.12, 0.5, 0x8a7d66, { mat: 'stone', ao: 0.2 })
  for (const s of [-1, 1]) k.box(s * 0.1, 0.05, 0, 0.06, height + 0.5, 0.07, timber, { rz: -s * 0.05, ao: 0.1 })
  k.box(0, 0.4, 0, 0.5, 0.06, 0.06, timber, { ao: 0 })
  k.box(0, 0.9, 0, 0.4, 0.05, 0.05, timber, { ao: 0 })
  const mast = k.build()
  const jibKit = new Kit(seeded(seed + 1), 1)
  jibKit.box(reach / 2 - 0.15, 0, 0, reach + 0.7, 0.07, 0.09, timber, { ao: 0 })
  jibKit.box(-0.4, -0.2, 0, 0.35, 0.2, 0.16, 0x8a7d66, { mat: 'stone', ao: 0.1 })
  jibKit.box(0.1, 0.07, 0, reach * 0.7, 0.04, 0.04, plank, { rz: -0.17, ao: 0 })
  jibKit.cyl(reach, -0.04, 0, 0.06, 0.1, 0x3a2c22, { sides: 6 })
  const jib = new T.Group()
  jib.add(jibKit.build())
  jib.position.y = height + 0.45
  const hook = new T.Group()
  const ropeMesh = new T.Mesh(new T.BoxGeometry(0.02, 1, 0.02).translate(0, -0.5, 0), rope)
  const block = new T.Mesh(new T.BoxGeometry(0.28, 0.2, 0.28), blockMat)
  block.position.y = -0.1
  hook.add(ropeMesh, block)
  hook.position.set(reach, 0, 0)
  jib.add(hook)
  const wheel = new T.Mesh(new T.CylinderGeometry(0.34, 0.34, 0.1, 10), lambert(0x5b3e2a))
  wheel.rotation.z = Math.PI / 2
  wheel.position.set(0.2, 0.36, 0)
  const group = new T.Group()
  group.add(mast, jib, wheel)
  return { group, jib, hook, ropeMesh, block, wheel }
}

/** Scaffold around a building being upgraded: poles, two plank levels (the upper one rises with the work), braces. */
function buildScaffold(half: number, height: number, progress: number) {
  const k = new Kit(seeded(11), 1)
  const top = height * (0.45 + 0.5 * progress)
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) k.cyl(sx * half, 0, sz * half, 0.045, height + 0.2, timber, { sides: 5, ao: 0.1 })
  for (const y of [height * 0.32, top]) {
    for (const sz of [-1, 1]) k.box(0, y, sz * half, half * 2 + 0.1, 0.05, 0.06, timber, { ao: 0 })
    for (const sx of [-1, 1]) k.box(sx * half, y, 0, 0.06, 0.05, half * 2 + 0.1, timber, { ao: 0 })
    for (const sz of [-1, 1]) k.box(0, y + 0.05, sz * (half + 0.12), half * 2 + 0.1, 0.04, 0.26, plank, { ao: 0.1 })
  }
  k.at(0, 0, half, 0, () => {
    for (const s of [-1, 1]) k.box(0, 0, 0, 0.05, Math.hypot(half * 2, height * 0.6), 0.05, timber, { rz: s * Math.atan2(half * 2, height * 0.6), ao: 0 })
  })
  return { group: k.build(), top }
}

export function createIndicators(scene: T.Scene) {
  const root = new T.Group()
  root.name = 'indicators'
  scene.add(root)

  let sites: Site[] = []
  let sprites: { sprite: T.Sprite; base: number; phase: number; spot: Anchor }[] = []
  let fireSites: { a: Anchor; glow: T.Mesh; phase: number }[] = []
  let crowd: { x: number; z: number; y: number; r: number; speed: number; phase: number; kind: number }[] = []
  let flags: { x: number; y: number; z: number; h: number; phase: number; dark: boolean }[] = []
  const owned: T.Object3D[] = []
  let flames: T.InstancedMesh | undefined
  let smoke: T.InstancedMesh | undefined
  let poles: T.InstancedMesh | undefined
  let cloths: T.InstancedMesh | undefined
  let crowdBody: T.InstancedMesh | undefined
  let crowdHead: T.InstancedMesh | undefined
  let pulse: { mesh: T.Mesh; start: number; duration: number } | undefined
  const glowMaterial = basic(0xff8a2c, 0.35)
  const ringMaterial = new T.MeshBasicMaterial({ color: 0xd9b25a, transparent: true, opacity: 0.9, depthWrite: false, side: T.DoubleSide, fog: false })
  const flamePalette = [0xe8872c, 0xf6b13a, 0xd9501f, 0xf6d36a].map(hex => new T.Color(hex))

  function clear() {
    for (const o of owned) {
      root.remove(o)
      o.traverse(child => {
        if (child instanceof T.InstancedMesh) child.dispose()
        else if (child instanceof T.Mesh && !shared.has(child.geometry)) child.geometry.dispose()
      })
    }
    owned.length = 0
    sites = []
    sprites = []
    fireSites = []
    crowd = []
    flags = []
    flames = smoke = poles = cloths = crowdBody = crowdHead = undefined
  }
  const own = <O extends T.Object3D>(o: O) => { owned.push(o); root.add(o); return o }

  function set(state: State, anchors: ReadonlyMap<number, Anchor>) {
    clear()
    const byId = new Map<number, Building>(state.buildings.map(b => [b.id, b]))

    // ── building sites ──
    for (const work of state.works) {
      const b = byId.get(work.building)
      const a = anchors.get(work.building)
      if (!b || !a) continue
      const group = own(new T.Group())
      group.position.set(a.x, a.y, a.z)
      group.rotation.y = a.rot
      const progress = workProgress(state, b.id)
      const half = Math.min(2.6, Math.max(1.1, a.r * 0.62))
      const height = Math.min(3.8, Math.max(1.9, a.height * 0.92))
      let platformY = height * 0.5
      if (b.level > 0) {
        const s = buildScaffold(half, height, progress)
        group.add(s.group)
        platformY = s.top + 0.05
      } else platformY = height * 0.38 + 0.05
      const reach = Math.max(1.5, a.r * 0.85)
      const crane = buildCrane(height + 0.2, reach, b.id * 7 + 3)
      crane.group.position.set(-(half + 0.35), 0, -half * 0.5)
      crane.group.scale.setScalar(1.25)
      group.add(crane.group)
      const workers: Site['workers'] = []
      for (let i = 0; i < 2; i++) {
        const mesh = new T.Mesh(worker, people[(b.id + i) % people.length])
        const h = new T.Mesh(head, skin)
        mesh.add(h)
        group.add(mesh)
        workers.push({ mesh, x0: -half * 0.7, x1: half * 0.7, y: platformY, z: half + 0.12 - i * 0.12, phase: i * 2.1 + b.id })
      }
      sites.push({ group, jib: crane.jib, hook: crane.hook, ropeMesh: crane.ropeMesh, block: crane.block, wheel: crane.wheel, workers, height: height + 0.2, phase: b.id * 1.7, reach })
    }

    // ── "up" markers ──
    for (const b of upgradeHighlights(state)) {
      const a = anchors.get(b.id)
      if (!a) continue
      const material = new T.SpriteMaterial({ map: arrow(), transparent: true, depthTest: false, depthWrite: false, fog: false })
      const sprite = own(new T.Sprite(material))
      sprite.renderOrder = 8
      sprite.position.set(a.x, a.y + a.height + 0.9, a.z)
      sprites.push({ sprite, base: a.y + a.height + 0.9, phase: b.id * 0.9, spot: a })
    }

    // ── fire ──
    const burningIds = burning(state).filter(id => anchors.has(id))
    if (burningIds.length) {
      flames = own(new T.InstancedMesh(flameGeo, basic(0xffffff), burningIds.length * 6))
      flames.frustumCulled = false
      smoke = own(new T.InstancedMesh(puffGeo, basic(0x4a443e, 0.62), burningIds.length * 9))
      smoke.frustumCulled = false
      for (const id of burningIds) {
        const a = anchors.get(id)!
        const glow = own(new T.Mesh(new T.CircleGeometry(a.r * 1.05, 16).rotateX(-Math.PI / 2), glowMaterial))
        glow.position.set(a.x, a.y + 0.07, a.z)
        glow.renderOrder = 3
        fireSites.push({ a, glow, phase: id * 1.3 })
      }
    }

    // ── unrest ──
    const level = unrest(state)
    if (level) {
      const forum = state.buildings.find(b => b.kind === 'forum')
      const fa = forum && anchors.get(forum.id)
      const rnd = seeded(state.seed + state.year)
      const spots: { x: number; y: number; z: number }[] = []
      if (fa) {
        const n = level === 2 ? 6 : 2
        const cx = fa.x + Math.sin(fa.rot) * 3.4
        const cz = fa.z + Math.cos(fa.rot) * 3.4
        for (let i = 0; i < n; i++) {
          const ang = (i / n) * Math.PI * 2 + 0.4
          spots.push({ x: cx + Math.cos(ang) * 5.6, y: fa.y, z: cz + Math.sin(ang) * 4.8 })
        }
        const count = level === 2 ? 16 : 5
        for (let i = 0; i < count; i++) crowd.push({ x: cx, z: cz, y: fa.y, r: 1.2 + rnd() * 3.2, speed: (0.25 + rnd() * 0.35) * (rnd() < 0.5 ? -1 : 1), phase: rnd() * 6.28, kind: i % people.length })
      }
      const houses = state.buildings.filter(b => b.kind === 'house' && b.level > 0 && anchors.has(b.id))
      const extra = level === 2 ? Math.min(4, houses.length) : Math.min(1, houses.length)
      for (let i = 0; i < extra; i++) {
        const a = anchors.get(houses[Math.floor(rnd() * houses.length)].id)!
        spots.push({ x: a.x + Math.sin(a.rot + 0.9) * a.r, y: a.y, z: a.z + Math.cos(a.rot + 0.9) * a.r })
      }
      spots.forEach((s, i) => flags.push({ ...s, h: 1.9 + (i % 3) * 0.2, phase: i * 1.7, dark: i % 3 === 2 }))
      if (flags.length) {
        poles = own(new T.InstancedMesh(poleGeo, lambert(0x4a3425), flags.length))
        cloths = own(new T.InstancedMesh(clothGeo, new T.MeshLambertMaterial({ color: 0xffffff, side: T.DoubleSide, flatShading: true }), flags.length))
        poles.frustumCulled = cloths.frustumCulled = false
        flags.forEach((f, i) => cloths!.setColorAt(i, colour.set(f.dark ? 0x3b2f2a : 0xa3262a)))
      }
      if (crowd.length) {
        crowdBody = own(new T.InstancedMesh(worker, new T.MeshLambertMaterial({ color: 0xffffff, flatShading: true }), crowd.length))
        crowdHead = own(new T.InstancedMesh(head, skin, crowd.length))
        crowdBody.frustumCulled = crowdHead.frustumCulled = false
        crowd.forEach((c, i) => crowdBody!.setColorAt(i, colour.set([0xe9ddc2, 0xb8683a, 0x7a8a60, 0x4f6f8a][c.kind])))
      }
    }
    update(lastTime, undefined)
  }

  let lastTime = 0
  const eye = new T.Vector3()
  /** `time` drives the animation (frozen when ambient life is off); `clock` always advances and times one-off effects. */
  function update(time: number, camera?: T.Camera, clock = time) {
    lastTime = time
    for (const s of sites) {
      const swing = Math.sin(time * 0.42 + s.phase)
      s.jib.rotation.y = -0.3 + swing * 0.6
      const cycle = 0.5 + 0.5 * Math.sin(time * 1.1 + s.phase * 1.3)
      const drop = 0.4 + cycle * (s.height - 0.6)
      s.ropeMesh.scale.y = drop
      s.block.position.y = -drop - 0.1
      s.wheel.rotation.x = time * 1.6
      for (const w of s.workers) {
        const t = 0.5 + 0.5 * Math.sin(time * 0.5 + w.phase)
        w.mesh.position.set(w.x0 + (w.x1 - w.x0) * t, w.y + Math.abs(Math.sin(time * 6 + w.phase)) * 0.025, w.z)
        w.mesh.rotation.y = (Math.cos(time * 0.5 + w.phase) > 0 ? 1 : -1) * Math.PI / 2
        w.mesh.rotation.z = Math.sin(time * 6 + w.phase) * 0.08
      }
    }
    if (camera) {
      camera.getWorldPosition(eye)
      for (const m of sprites) {
        const d = eye.distanceTo(m.sprite.position)
        const size = T.MathUtils.clamp(d * 0.052, 0.9, 3.3)
        m.sprite.scale.set(size, size, 1)
        m.sprite.position.y = m.base + Math.sin(time * 2.2 + m.phase) * 0.12 * size
      }
    }
    if (flames && smoke) {
      let f = 0
      let p = 0
      for (const site of fireSites) {
        const { a } = site
        glowMaterial.opacity = 0.3 + 0.08 * Math.sin(time * 5)
        for (let i = 0; i < 6; i++) {
          const ang = i * 1.9 + site.phase
          const rr = a.r * (0.1 + (i % 3) * 0.14)
          const flick = 0.75 + 0.35 * Math.sin(time * (7 + i) + i * 2 + site.phase)
          dummy.position.set(a.x + Math.cos(ang) * rr, a.y + a.height * (0.72 + 0.1 * (i % 3)), a.z + Math.sin(ang) * rr)
          dummy.rotation.set(0, ang, Math.sin(time * 4 + i) * 0.12)
          dummy.scale.set(0.85 + 0.15 * (i % 2), (1.4 + 0.5 * (i % 3)) * flick, 0.85 + 0.15 * (i % 2))
          dummy.updateMatrix()
          flames.setMatrixAt(f, dummy.matrix)
          flames.setColorAt(f, flamePalette[i % flamePalette.length])
          f++
        }
        for (let i = 0; i < 9; i++) {
          const life = ((time * 0.22 + i / 9 + site.phase * 0.07) % 1 + 1) % 1
          const sway = Math.sin(time * 0.6 + i) * 0.3
          dummy.position.set(a.x + sway * life * 2 + 0.5 * life, a.y + a.height * 0.7 + life * 4.4, a.z + Math.cos(i * 2.1) * 0.35 * (1 + life))
          dummy.rotation.set(life, i, 0)
          const sc = (0.4 + life * 1.1) * (1 - Math.max(0, life - 0.75) * 3)
          dummy.scale.setScalar(Math.max(0.01, sc))
          dummy.updateMatrix()
          smoke.setMatrixAt(p++, dummy.matrix)
        }
      }
      flames.instanceMatrix.needsUpdate = true
      if (flames.instanceColor) flames.instanceColor.needsUpdate = true
      smoke.instanceMatrix.needsUpdate = true
    }
    if (poles && cloths) {
      flags.forEach((fl, i) => {
        dummy.position.set(fl.x, fl.y, fl.z)
        dummy.rotation.set(0, 0, 0)
        dummy.scale.set(1, fl.h, 1)
        dummy.updateMatrix()
        poles!.setMatrixAt(i, dummy.matrix)
        const wave = Math.sin(time * 3.4 + fl.phase)
        dummy.position.set(fl.x, fl.y + fl.h * 0.88, fl.z)
        dummy.rotation.set(0, 0.6 + wave * 0.3 + fl.phase, wave * 0.07)
        dummy.scale.set(0.8 + 0.12 * Math.sin(time * 5 + fl.phase), 1, 1)
        dummy.updateMatrix()
        cloths!.setMatrixAt(i, dummy.matrix)
      })
      poles.instanceMatrix.needsUpdate = true
      cloths.instanceMatrix.needsUpdate = true
      if (cloths.instanceColor) cloths.instanceColor.needsUpdate = true
    }
    if (crowdBody && crowdHead) {
      crowd.forEach((c, i) => {
        const ang = time * c.speed * 0.5 + c.phase
        const jump = Math.abs(Math.sin(time * 4.5 + c.phase * 3)) * 0.08
        dummy.position.set(c.x + Math.cos(ang) * c.r, c.y + 0.07 + jump, c.z + Math.sin(ang) * c.r * 0.85)
        dummy.rotation.set(0, -ang, Math.sin(time * 3 + c.phase) * 0.08)
        dummy.scale.set(1.1, 1.1, 1.1)
        dummy.updateMatrix()
        crowdBody!.setMatrixAt(i, dummy.matrix)
        crowdHead!.setMatrixAt(i, dummy.matrix)
      })
      crowdBody.instanceMatrix.needsUpdate = true
      crowdHead.instanceMatrix.needsUpdate = true
      if (crowdBody.instanceColor) crowdBody.instanceColor.needsUpdate = true
    }
    if (pulse) {
      const t = (clock - pulse.start) / pulse.duration
      if (t >= 1) {
        root.remove(pulse.mesh)
        pulse.mesh.geometry.dispose()
        pulse = undefined
      } else {
        const grow = 0.6 + t * 0.9
        pulse.mesh.scale.set(grow, grow, 1)
        ringMaterial.opacity = 0.9 * (1 - t) ** 1.3
      }
    }
  }

  /** A gold ring that expands once around a building (used when the camera flies to a finished work). */
  function ping(a: Anchor, clock: number) {
    if (pulse) { root.remove(pulse.mesh); pulse.mesh.geometry.dispose() }
    const mesh = new T.Mesh(new T.RingGeometry(a.r * 0.8, a.r * 0.8 + 0.18, 40).rotateX(-Math.PI / 2), ringMaterial)
    mesh.position.set(a.x, a.y + 0.12, a.z)
    mesh.renderOrder = 6
    root.add(mesh)
    pulse = { mesh, start: clock, duration: 1.8 }
  }

  return {
    set,
    update,
    ping,
    /** Whether anything needs frames to keep moving. */
    get active() { return sites.length > 0 || sprites.length > 0 || fireSites.length > 0 || flags.length > 0 || crowd.length > 0 || !!pulse },
    /** Buildings that show an upgrade arrow in this state (their hit boxes grow to include it). */
    markers: (): Anchor[] => sprites.map(s => s.spot),
    dispose() { clear(); scene.remove(root) },
  }
}
