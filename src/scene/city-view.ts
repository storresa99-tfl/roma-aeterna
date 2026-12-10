import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { BuildingKind } from '../data/buildings'
import { districtOf, districts, type District } from '../data/districts'
import { nearestLanePoint, openLanes } from '../data/lanes'
import { footprintOf, layout, slotAt } from '../data/layout'
import { t } from '../data/text'
import type { Plot, State } from '../game/types'
import { eraAt, model, setModelEra } from './models'
import { makeOutline, outlineUniforms, paint, smoothHull } from './models/materials'
import { yardProps, yardSeeds } from './models/yard'
import { createAtmosphere } from './atmosphere'
import { bridgeLane, makeBridge } from './bridge'
import { createLife } from './life'
import { makeBackdrop, makeDriveways, makeLanes, makeTerrain, surface } from './terrain'
import { makeWater } from './water'
import { wallRing } from './wall-ring'

// Ambient life (birds, boats, smoke, walkers, animated water and clouds) can be switched off to save battery.
let ambientPreference = typeof window === 'undefined' || !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
const ambientListeners = new Set<() => void>()
export function setAmbientLife(on: boolean) {
  ambientPreference = on
  for (const listener of ambientListeners) listener()
}
export const ambientLifeOn = () => ambientPreference

// Painted ground: a feathered patch of ochre earth drawn on a canvas (courtyards under the buildings and
// the subtle pads that mark reserved, still empty slots).
function patchTexture(seed: number, feather: number, rim: boolean) {
  const size = 128
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const ctx = canvas.getContext('2d')!
  const img = ctx.createImageData(size, size)
  const hash = (x: number, y: number) => {
    let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + seed * 977
    h = Math.imul(h ^ (h >>> 13), 1274126177)
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296
  }
  const noise = (x: number, y: number) => {
    const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi
    const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy)
    const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1)
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v
  }
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const u = (x + 0.5) / size, v = (y + 0.5) / size
    const edge = Math.min(u, v, 1 - u, 1 - v) + (noise(x / 9, y / 9) - 0.5) * 0.11
    const k = Math.min(1, Math.max(0, (edge - 0.02) / feather))
    const alpha = k * k * (3 - 2 * k)
    const m = noise(x / 6, y / 6) * 0.6 + noise(x / 2, y / 2) * 0.4
    let r = 214 + m * 26, g = 188 + m * 24, b = 132 + m * 22
    if (rim) { // a thin darker, hand-pressed edge
      const line = Math.max(0, 1 - Math.abs(edge - 0.06) / 0.018)
      r -= line * 70; g -= line * 78; b -= line * 62
    }
    const i = (y * size + x) * 4
    img.data[i] = r; img.data[i + 1] = g; img.data[i + 2] = b; img.data[i + 3] = alpha * 255
  }
  ctx.putImageData(img, 0, 0)
  const texture = new T.CanvasTexture(canvas)
  texture.colorSpace = T.SRGBColorSpace
  texture.anisotropy = 4
  return texture
}
const decal = (map: T.Texture, opacity: number) => {
  const mat = paint(new T.MeshLambertMaterial({ map, transparent: true, opacity, depthWrite: false }), { strength: 0.5, key: 'decal' })
  mat.polygonOffset = true
  mat.polygonOffsetFactor = -2
  return mat
}
const yardMaterials = [decal(patchTexture(3, 0.16, false), 0.95), decal(patchTexture(5, 0.2, false), 0.95), decal(patchTexture(8, 0.14, false), 0.95)]
const padMaterial = decal(patchTexture(11, 0.1, true), 0.6)
const plazaMaterial = decal(patchTexture(21, 0.12, true), 0.97)
const pegMaterial = paint(new T.MeshLambertMaterial({ color: 0xc09a60, flatShading: true }), { strength: 0.6, key: 'peg' })
const terraceMaterial = paint(new T.MeshLambertMaterial({ vertexColors: true, flatShading: true }), { strength: 0.6, key: 'terrace' })
const padGeometry = new T.PlaneGeometry(1, 1)
padGeometry.rotateX(-Math.PI / 2)
const hash = (x: number, z: number, salt = 0) => {
  let h = Math.imul(Math.round(x * 10) + salt * 977, 374761393) + Math.imul(Math.round(z * 10), 668265263)
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}
/** Highest and lowest ground under a round footprint. */
function groundUnder(x: number, z: number, r: number) {
  let top = -Infinity
  let low = Infinity
  for (const [dx, dz] of [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r], [r * 0.7, r * 0.7], [-r * 0.7, -r * 0.7]]) {
    const y = surface(x + dx, z + dz)
    top = Math.max(top, y)
    low = Math.min(low, y)
  }
  return { top, low }
}
const cityInk = makeOutline(0x4a3524, 0.92)

type BuildingHit = { bounds: T.Box3; plot: Plot }
type Decal = { x: number; y: number; z: number; w: number; d: number; ry: number }

function batchCity(group: T.Group) {
  group.updateMatrixWorld(true)
  const batches = new Map<T.Material, Map<number, T.BufferGeometry[]>>()
  const hullParts: T.BufferGeometry[] = []
  group.traverse(object => {
    if (!(object instanceof T.Mesh) || Array.isArray(object.material)) return
    const source = object.geometry as T.BufferGeometry
    const geometry = source.index ? source.toNonIndexed() : source.clone()
    // The materials in the city use vertex colours, so all meshes can share
    // a batch even when their source geometries have different texture attributes.
    geometry.deleteAttribute('uv')
    geometry.applyMatrix4(object.matrixWorld)
    const flags = (object.castShadow ? 1 : 0) | (object.receiveShadow ? 2 : 0)
    const byFlags = batches.get(object.material) ?? new Map<number, T.BufferGeometry[]>()
    const list = byFlags.get(flags) ?? []
    list.push(geometry)
    byFlags.set(flags, list)
    batches.set(object.material, byFlags)
    const mat = object.material
    if (!mat.transparent && !(mat instanceof T.MeshBasicMaterial) && mat.side !== T.DoubleSide) hullParts.push(geometry)
  })
  const merged = new T.Group()
  const hullSources: T.BufferGeometry[] = []
  for (const [mat, byFlags] of batches) for (const [flags, geometries] of byFlags) {
    const geometry = mergeGeometries(geometries)
    if (!geometry) continue
    if (hullParts.includes(geometries[0])) hullSources.push(geometry)
    const mesh = new T.Mesh(geometry, mat)
    mesh.castShadow = !!(flags & 1)
    mesh.receiveShadow = !!(flags & 2)
    merged.add(mesh)
  }
  if (hullSources.length) {
    // One ink hull for the whole city: a single extra draw call.
    const all = mergeGeometries(hullSources.map(g => { const c = new T.BufferGeometry(); c.setAttribute('position', g.getAttribute('position')); return c }))
    if (all) {
      const hull = smoothHull(all)
      all.dispose()
      const mesh = new T.Mesh(hull, cityInk)
      mesh.renderOrder = 2
      merged.add(mesh)
    }
  }
  for (const list of [...batches.values()].flatMap(m => [...m.values()])) for (const g of list) g.dispose()
  return merged
}

/** Tapping a building reports its plot through `onPlot`; empty ground is not tappable. */
export function cityView(parent: HTMLElement, onPlot: (plot: Plot) => void) {
  const renderer = new T.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.65))
  const canvas = renderer.domElement
  canvas.setAttribute('aria-label', t.ariaCity)
  canvas.setAttribute('aria-description', t.cameraKeys)
  canvas.tabIndex = 0
  canvas.style.touchAction = 'none'
  parent.append(canvas)
  const scene = new T.Scene()
  const atmosphere = createAtmosphere(scene, renderer)
  const terrain = makeTerrain()
  const terrainUniforms = terrain.userData.uniforms as { uTime: { value: number } }
  const water = makeWater()
  const life = createLife(scene)
  scene.add(terrain, makeBackdrop(), water.mesh)
  const camera = new T.PerspectiveCamera(42, 1, 1, 800)
  const target = new T.Vector3()
  const ray = new T.Raycaster()
  const screen = new T.Vector2()
  let yaw: number
  let pitch: number
  let distance: number
  let city = new T.Group()
  let buildingHits: BuildingHit[] = []
  let currentState: State | undefined
  let pending = 0
  let signature = ''
  let viewportWidth = 0
  let viewportHeight = 0
  // Pan limits: the open districts plus some air around them.
  const bounds = { minX: -30, maxX: 30, minZ: -22, maxZ: 28 }
  function resetCamera(id: District) {
    const d = districtOf(id)
    const narrow = parent.clientWidth / Math.max(1, parent.clientHeight) < 0.95
    // Keep the steep hillside and the river behind the plots in tall viewports.
    const offsetX = id === 'palatine' ? (narrow ? -0.6 : 0.4) : 0
    const offsetZ = id === 'palatine' ? (narrow ? 2.6 : 3.2) : 0
    target.set(d.x + offsetX, d.height - 1.25, d.z + offsetZ)
    yaw = narrow ? 1.02 : 0.58
    pitch = narrow ? 0.77 : 0.91
    distance = narrow ? 38 : 34
  }
  resetCamera('palatine')
  // Render on demand; while ambient life is on and the view is visible, loop at a capped ~30 fps.
  let animating = false
  let dirty = true
  let lastFrame = 0
  let animTime = 0
  let onScreen = true
  let obscured = false
  const frame = (now: number) => {
    pending = 0
    const idle = animating && !dirty && now - lastFrame < 31
    if (!idle) {
      if (animating) animTime += Math.min(0.1, (now - lastFrame) / 1000)
      lastFrame = now
      dirty = false
      draw()
    }
    if (animating) pending = requestAnimationFrame(frame)
  }
  const request = () => {
    dirty = true
    if (!pending) pending = requestAnimationFrame(frame)
  }
  const sync = () => {
    const next = ambientPreference && onScreen && !obscured && document.visibilityState === 'visible'
    life.setEnabled(ambientPreference)
    atmosphere.setAmbient(ambientPreference)
    if (next === animating) { request(); return }
    animating = next
    lastFrame = performance.now()
    request()
  }
  function draw() {
    const w = Math.max(1, parent.clientWidth)
    const h = Math.max(1, parent.clientHeight)
    if (viewportWidth !== w || viewportHeight !== h) {
      viewportWidth = w
      viewportHeight = h
      renderer.setSize(w, h)
      camera.aspect = w / h
      camera.updateProjectionMatrix()
      outlineUniforms.uRes.value.set(w, h)
    }
    const framedDistance = distance * Math.max(1, 0.82 / camera.aspect)
    const horizontal = framedDistance * Math.cos(pitch)
    // Ink line: a little thinner when zoomed out, a little bolder when close.
    outlineUniforms.uWidth.value = T.MathUtils.clamp(2.1 * Math.sqrt(40 / distance), 1.2, 3.0)
    camera.position.set(target.x + Math.sin(yaw) * horizontal, target.y + framedDistance * Math.sin(pitch), target.z + Math.cos(yaw) * horizontal)
    camera.lookAt(target)
    camera.updateMatrixWorld()
    terrainUniforms.uTime.value = animTime
    water.update(animTime, atmosphere.sunDir)
    atmosphere.update(animTime, target, T.MathUtils.clamp(framedDistance * 0.8, 26, 66), camera.position)
    atmosphere.followCamera(camera)
    life.update(animTime)
    atmosphere.render(camera)
  }
  new ResizeObserver(request).observe(parent)
  new IntersectionObserver(entries => { onScreen = entries[entries.length - 1].isIntersecting; sync() }).observe(parent)
  document.addEventListener('visibilitychange', sync)
  ambientListeners.add(sync)
  canvas.addEventListener('webglcontextlost', e => e.preventDefault())
  canvas.addEventListener('webglcontextrestored', request)
  sync()

  const intersection = new T.Vector3()
  function pick(x: number, y: number) {
    const rect = canvas.getBoundingClientRect()
    if (!rect.width || !rect.height || x < rect.left || y < rect.top || x > rect.right || y > rect.bottom) return
    screen.set((x - rect.left) / rect.width * 2 - 1, -(y - rect.top) / rect.height * 2 + 1)
    ray.setFromCamera(screen, camera)
    let plot: Plot | undefined
    let nearest = Infinity
    for (const hit of buildingHits) {
      if (!ray.ray.intersectBox(hit.bounds, intersection)) continue
      const distance = ray.ray.origin.distanceTo(intersection)
      if (distance < nearest) {
        nearest = distance
        plot = hit.plot
      }
    }
    return plot
  }

  const pointers = new Map<number, { x: number; y: number }>()
  let origin = { x: 0, y: 0 }
  let moved = false
  function pan(dx: number, dy: number) {
    const scale = distance / Math.max(1, parent.clientHeight)
    target.x = T.MathUtils.clamp(target.x + (-dx * Math.cos(yaw) - dy * Math.sin(yaw)) * scale, bounds.minX, bounds.maxX)
    target.z = T.MathUtils.clamp(target.z + (dx * Math.sin(yaw) - dy * Math.cos(yaw)) * scale, bounds.minZ, bounds.maxZ)
  }
  function zoom(ratio: number) { distance = T.MathUtils.clamp(distance * ratio, 12, 88) }
  canvas.addEventListener('keydown', event => {
    const arrows: Record<string, readonly [number, number]> = {
      ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1],
    }
    if (event.key === '+' || event.key === '=') zoom(0.9)
    else if (event.key === '-') zoom(1.11)
    else if (event.key in arrows) {
      const [x, y] = arrows[event.key]
      if (event.shiftKey) pan(-x * 28, -y * 28)
      else {
        yaw -= x * 0.13
        pitch = T.MathUtils.clamp(pitch + y * 0.09, 0.53, 1.43)
      }
    } else return
    event.preventDefault()
    request()
  })
  canvas.addEventListener('pointerdown', event => {
    canvas.setPointerCapture(event.pointerId)
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY })
    if (pointers.size === 1) {
      origin = { x: event.clientX, y: event.clientY }
      moved = false
    } else moved = true
  })
  canvas.addEventListener('pointermove', event => {
    const last = pointers.get(event.pointerId)
    const next = { x: event.clientX, y: event.clientY }
    if (!last) return
    const dx = next.x - last.x
    const dy = next.y - last.y
    if (Math.hypot(next.x - origin.x, next.y - origin.y) > 5) moved = true
    if (pointers.size > 1) {
      const other = [...pointers].find(([id]) => id !== event.pointerId)![1]
      zoom(Math.hypot(last.x - other.x, last.y - other.y) / Math.max(1, Math.hypot(next.x - other.x, next.y - other.y)))
      pan(dx / 2, dy / 2)
    } else if (moved) {
      if ((event.buttons & 2) || event.shiftKey) pan(dx, dy)
      else {
        yaw -= dx * 0.009
        pitch = T.MathUtils.clamp(pitch + dy * 0.007, 0.53, 1.43)
      }
    }
    pointers.set(event.pointerId, next)
    request()
  })
  canvas.addEventListener('pointerup', event => {
    pointers.delete(event.pointerId)
    if (!moved && !event.button) {
      const plot = pick(event.clientX, event.clientY)
      if (plot) onPlot(plot)
    }
  })
  canvas.addEventListener('pointercancel', e => pointers.delete(e.pointerId))
  canvas.addEventListener('lostpointercapture', e => pointers.delete(e.pointerId))
  canvas.addEventListener('contextmenu', e => e.preventDefault())
  canvas.addEventListener('wheel', e => { e.preventDefault(); zoom(Math.exp(e.deltaY * 0.001)); request() }, { passive: false })

  return {
    pick,
    setAmbientLife,
    setObscured(hidden: boolean) { obscured = hidden; sync() },
    setNight(on: boolean) { atmosphere.setNight(on); request() },
    center(id: District = 'palatine') {
      resetCamera(id)
      request()
    },
    update(state: State) {
      const era = eraAt(state.year)
      const working = new Set(state.works.map(work => work.building))
      const key = JSON.stringify([state.buildings, state.districts, [...working], era])
      const yearChanged = currentState?.year !== state.year
      currentState = state
      if (yearChanged) {
        atmosphere.setYear(state.year)
        request()
      }
      if (key === signature) return
      signature = key
      setModelEra(era)
      life.setEra(era)
      life.setDistricts(state.districts)
      scene.remove(city)
      city.traverse(object => { if (object instanceof T.Mesh && object.geometry !== padGeometry) object.geometry.dispose() })
      buildingHits = []
      const open = districts.filter(d => state.districts.includes(d.id))
      // Camera limits follow the open districts and the roads (and the bridge) that join them.
      const roads = openLanes(state.districts).flatMap(l => l.points)
      const xs = [...open.flatMap(d => d.area.map(p => p[0])), ...roads.map(p => p[0])]
      const zs = [...open.flatMap(d => d.area.map(p => p[1])), ...roads.map(p => p[1])]
      bounds.minX = Math.min(...xs) - 6
      bounds.maxX = Math.max(...xs) + 6
      bounds.minZ = Math.min(...zs) - 6
      bounds.maxZ = Math.max(...zs) + 6
      const objects = new T.Group()
      const sources: { x: number; y: number; z: number; kind: string }[] = []
      const yardDecals: Decal[][] = [[], [], []]
      const hintDecals: Decal[] = []
      const plazas: Decal[] = []
      const terraces: T.BufferGeometry[] = []
      const pegs: T.BufferGeometry[] = []
      const driveways: [number, number][][] = []
      const shownLanes = openLanes(state.districts).filter(l => !l.bridge)
      for (const b of state.buildings) {
        // The wall is a perimeter, drawn below; only its building site is placed (at the main gate).
        if (b.kind === 'wall' && b.level > 0) continue
        const slot = slotAt(b.kind, b)
        if (!slot) continue
        const r = b.kind === 'wall' ? 1.9 : footprintOf(b.kind, slot)
        const { top, low } = groundUnder(slot.x, slot.z, r * 0.8)
        const luck = hash(slot.x, slot.z)
        const holder = new T.Group()
        holder.position.set(slot.x, top + 0.075, slot.z)
        holder.rotation.y = slot.rot
        holder.scale.setScalar(b.kind === 'forum' ? 1 : 0.95 + luck * 0.11)
        holder.add(model(b))
        if (b.level > 0 && working.has(b.id)) {
          const materialSite = model({ ...b, level: 0 })
          materialSite.scale.setScalar(0.52)
          materialSite.position.set(0, 0, r * 0.9)
          holder.add(materialSite)
        }
        if (b.level) {
          const props = yardProps(b.kind, era, Math.floor(hash(slot.x, slot.z, 3) * yardSeeds), b.level > 16 ? 2 : b.level > 8 ? 1 : 0)
          if (props) holder.add(props)
        }
        holder.updateMatrixWorld(true)
        buildingHits.push({ bounds: new T.Box3().setFromObject(holder), plot: { district: b.district, x: b.x, z: b.z } })
        const smoke = holder.children[0].userData.smoke as T.Vector3 | undefined
        if (smoke) {
          const world = smoke.clone().applyMatrix4(holder.children[0].matrixWorld)
          sources.push({ x: world.x, y: world.y, z: world.z, kind: 'house' })
        }
        objects.add(holder)
        // Painted yard under the building, a small terrace where the hill falls away, and a path to its door.
        const side = Math.floor(hash(slot.x, slot.z, 5) * 3)
        yardDecals[side].push({ x: slot.x, y: top + 0.05, z: slot.z, w: r * (2.7 + luck * 0.5), d: r * (2.5 + hash(slot.x, slot.z, 7) * 0.6), ry: hash(slot.x, slot.z, 9) * Math.PI })
        if (top - low > 0.16) {
          const geo = new T.CylinderGeometry(r * 0.9, r * 1.05, top - low + 0.45, 9)
          const colors: number[] = []
          const position = geo.getAttribute('position')
          for (let i = 0; i < position.count; i++) {
            const up = position.getY(i) > 0
            const c = new T.Color(up ? 0xd6bc84 : 0x9a7a52).multiplyScalar(0.94 + hash(position.getX(i), position.getZ(i)) * 0.1)
            colors.push(c.r, c.g, c.b)
          }
          geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
          geo.rotateY(hash(slot.x, slot.z, 11) * 3)
          geo.translate(slot.x, top + 0.04 - (top - low + 0.45) / 2, slot.z)
          terraces.push(geo)
        }
        if (b.kind === 'forum') plazas.push({ x: slot.x + Math.sin(slot.rot) * 3.4, y: top + 0.055, z: slot.z + Math.cos(slot.rot) * 3.4, w: 15.5, d: 14, ry: slot.rot })
        if (b.kind !== 'wall') {
          const door: [number, number] = [slot.x + Math.sin(slot.rot) * r * 0.85, slot.z + Math.cos(slot.rot) * r * 0.85]
          const lane = nearestLanePoint(door[0], door[1], shownLanes)
          if (lane.d > 0.9 && lane.d < 10) {
            const bend = (hash(slot.x, slot.z, 13) - 0.5) * Math.min(1.6, lane.d * 0.3)
            const mx = (door[0] + lane.x) / 2 - (lane.z - door[1]) / lane.d * bend
            const mz = (door[1] + lane.z) / 2 + (lane.x - door[0]) / lane.d * bend
            driveways.push([door, [mx, mz], [lane.x, lane.z]])
          }
        }
      }
      // Reserved plots still empty: a cleared patch and four survey pegs, only in open districts.
      for (const kind of Object.keys(layout) as BuildingKind[]) {
        if (kind === 'wall') continue
        for (const slot of layout[kind]) {
          if (!state.districts.includes(slot.district) || state.buildings.some(b => b.kind === kind && b.x === slot.x && b.z === slot.z)) continue
          const r = footprintOf(kind, slot)
          const { top } = groundUnder(slot.x, slot.z, r * 0.8)
          hintDecals.push({ x: slot.x, y: top + 0.065, z: slot.z, w: r * 2, d: r * 2, ry: slot.rot })
          for (const [dx, dz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
            const px = slot.x + (dx * Math.cos(slot.rot) + dz * Math.sin(slot.rot)) * r * 0.8
            const pz = slot.z + (-dx * Math.sin(slot.rot) + dz * Math.cos(slot.rot)) * r * 0.8
            const peg = new T.CylinderGeometry(0.045, 0.075, 0.55, 5)
            peg.translate(px, surface(px, pz) + 0.2, pz)
            pegs.push(peg)
          }
        }
      }
      // The wall: a ring around the open core, with its ditch, gates and towers (a faint ditch if nothing is built).
      // The Pons Sublicius, once Trastevere is open.
      if (bridgeLane.needs.every(id => state.districts.includes(id))) objects.add(makeBridge(era))
      const ring = wallRing(state, era)
      if (ring) {
        objects.add(ring.pieces)
        const wall = state.buildings.find(b => b.kind === 'wall')
        if (wall) for (const bounds of ring.hits) buildingHits.push({ bounds, plot: { district: wall.district, x: wall.x, z: wall.z } })
      }
      city = batchCity(objects)
      const flat = new T.Group()
      const decals = (list: Decal[], material: T.Material) => {
        if (!list.length) return
        const planes = list.map(p => {
          const g = padGeometry.clone()
          g.rotateY(p.ry)
          g.scale(p.w, 1, p.d)
          return g.translate(p.x, p.y, p.z)
        })
        const mesh = new T.Mesh(mergeGeometries(planes)!, material)
        mesh.receiveShadow = true
        flat.add(mesh)
      }
      yardDecals.forEach((list, i) => decals(list, yardMaterials[i]))
      decals(plazas, plazaMaterial)
      decals(hintDecals, padMaterial)
      if (terraces.length) {
        const mesh = new T.Mesh(mergeGeometries(terraces)!, terraceMaterial)
        mesh.receiveShadow = true
        flat.add(mesh)
      }
      if (pegs.length) flat.add(new T.Mesh(mergeGeometries(pegs)!, pegMaterial))
      const paths = makeDriveways(driveways)
      if (paths) flat.add(paths)
      flat.add(makeLanes(state.districts))
      if (ring) flat.add(ring.ditch)
      city.add(flat)
      scene.add(city)
      life.setSources(sources)
      request()
    },
  }
}
