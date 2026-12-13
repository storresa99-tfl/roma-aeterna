import {precinct,civicLife} from './splendor'
import {detail,scaling} from '../ui/pixels'
import {empire} from '../game/imperium'
import { celebration } from './celebration'
import * as T from 'three'
import { photoRatio } from './photo'
import {density,highQuality} from '../ui/pixels'
import { adaptiveResolution } from './resolution'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { BuildingKind } from '../data/buildings'
import { districtOf, districts, type District } from '../data/districts'
import { nearestLanePoint, openLanes } from '../data/lanes'
import { footprintOf, layout, slotAt } from '../data/layout'
import { t } from '../data/text'
import type { Plot, State } from '../game/types'
import { duration, forumLevel, hasBuilding } from '../game/city'
import { eraAt, model, setModelEra, type EraId } from './models'
import { makeOutline, outlineUniforms, paint, smoothHull } from './models/materials'
import { yardProps, yardSeeds } from './models/yard'
import { createAtmosphere } from './atmosphere'
import { bridgeLane, makeBridge } from './bridge'
import { CameraRig } from './camera-rig'
import { createIndicators, type Anchor } from './indicators'
import { doorLights, gardens } from './gardens'
import { createLife } from './life'
import { monumentModel, visibleMonuments } from './monuments'
import { cityWeather, finishedWorks, upgradeHighlights } from './signals'
import { makeBackdrop, makeDriveways, makeLanes, makeTerrain, surface } from './terrain'
import { ostiaQuay } from './quay'
import { createPrecipitation } from './precipitation'
import { makeWater } from './water'
import { wallRing } from './wall-ring'

// Ambient life (birds, boats, smoke, walkers, animated water and clouds) can be switched off to save battery.
const motion = typeof window !== 'undefined' ? window.matchMedia?.('(prefers-reduced-motion: reduce)') : undefined
let ambientPreference = true
const ambientListeners = new Set<() => void>()
export function setAmbientLife(on: boolean) {
  ambientPreference = on
  for (const listener of ambientListeners) listener()
}
export const ambientLifeOn = () => ambientPreference && !motion?.matches
motion?.addEventListener?.('change', () => { for (const listener of ambientListeners) listener() })

// Modo ahorro de batería (Ajustes): sin vida ambiental, resolución ≤ 1× y 30 fps como máximo también al mover la cámara.
let lowPower = false
const powerListeners = new Set<() => void>()
export function setLowPower(on: boolean) {
  lowPower = on
  for (const listener of powerListeners) listener()
}
export const lowPowerOn = () => lowPower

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
    if (seed === 21) {
      const row = Math.floor(y / 8)
      const col = x + (row % 2) * 6
      const tile = hash(Math.floor(col / 12), row) * 21 - (y % 8 === 0 || col % 12 === 0 ? 44 : 0)
      r = 212 + tile; g = 191 + tile; b = 159 + tile
      const frame = Math.min(x, y, size - x, size - y)
      if (frame === 12 || frame === 16 || (frame < 16 && frame > 12 && (x + y) % 6 < 3)) {
        r -= 48; g -= 89; b -= 75
      }
    }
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
const padGeometry = new T.PlaneGeometry(1, 1, 8, 8)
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
const cityInk = makeOutline(0x392735, 0.62)

type BuildingHit = { id: number; bounds: T.Box3; tall: T.Box3; plot: Plot }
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
  const resolution = adaptiveResolution()
  const pixelRatio = () => lowPower || detail()==="0" ? 1 : detail()==="2"?density(parent.clientWidth,parent.clientHeight,window.devicePixelRatio,true,2.4,true):density(parent.clientWidth,parent.clientHeight,window.devicePixelRatio,highQuality(),1.85)
  renderer.setPixelRatio(pixelRatio())
  const canvas = Object.assign(renderer.domElement, { frameCount: 0 })
  renderer.info.autoReset = false
  canvas.setAttribute('aria-label', t.ariaCity)
  canvas.setAttribute('aria-description', t.cameraKeys)
  canvas.tabIndex = 0
  canvas.style.touchAction = 'none'
  parent.append(canvas)
  const scene = new T.Scene()
  const atmosphere = createAtmosphere(scene, renderer)
  const precipitation = createPrecipitation(scene)
  const terrain = makeTerrain()
  const terrainUniforms = terrain.userData.uniforms as { uTime: { value: number } }
  const water = makeWater()
  const life = createLife(scene)
  const people=civicLife(scene)
  const ceremony=celebration(scene)
  scene.add(terrain, makeBackdrop(), water.mesh)
  const camera = new T.PerspectiveCamera(42, 1, 1, 800)
  const target = new T.Vector3()
  const ray = new T.Raycaster()
  const screen = new T.Vector2()
  const rig = new CameraRig()
  rig.groundAt = surface
  const indicators = createIndicators(scene)
  const anchors = new Map<number, Anchor>()
  let city = new T.Group()
  let finePlants: T.Object3D[] = []
  let lamps: T.Group | undefined
  let night = false
  let buildingHits: BuildingHit[] = []
  const selectedPlot = new T.Mesh(new T.RingGeometry(0.82, 1, 36).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({ color: 0xc79538, transparent: true, opacity: 0.9, depthWrite: false }))
  selectedPlot.visible = false
  selectedPlot.renderOrder = 8
  scene.add(selectedPlot)
  let selectedId: number | undefined
  function selectAnchor() {
    const spot = selectedId === undefined ? undefined : anchors.get(selectedId)
    selectedPlot.visible = !!spot
    if (spot) {
      selectedPlot.position.set(spot.x, spot.y + 0.10, spot.z)
      selectedPlot.scale.setScalar(spot.r * 1.24)
    }
  }
  let markerIds = new Set<number>()
  let currentState: State | undefined
  let pending = 0
  let signature = ''
  let indicatorKey = ''
  let viewportWidth = 0
  let viewportHeight = 0
  let hasView = false
  const narrow = () => parent.clientWidth / Math.max(1, parent.clientHeight) < 0.95
  /** The view that frames a district: its centre, the default tilt and a distance that fits it. */
  function viewOfDistrict(id: District) {
    const d = districtOf(id)
    const tall = narrow()
    if (id === 'ostia') return { x: -45.6, z: 50, y: .1, yaw: .45, pitch: .68, distance: 33 }
    if (id === 'forum') return { x: 10.4, z: -26.6, y: .55, yaw: .35, pitch: .74, distance: 38 }
    if (id === 'capitoline') return { x: -19, z: -28, y: 2.9, yaw: 1.14, pitch: .65, distance: 31 }
    // Keep the steep hillside and the river behind the plots in tall viewports.
    const offsetX = id === 'palatine' ? (tall ? -0.6 : 0.4) : 0
    const offsetZ = id === 'palatine' ? (tall ? 2.6 : 3.2) : 0
    return { x: d.x + offsetX, z: d.z + offsetZ, y: d.height - 1.25, yaw: tall ? 0.76 : 0.58, pitch: tall ? 0.69 : 0.84, distance: tall ? 38 : 34 }
  }
  /** The bridge over the Tiber (Pons Sublicius): its midpoint, seen from the Aventine side. */
  function viewOfBridge() {
    const mid = bridgeLane.points[Math.floor(bridgeLane.points.length / 2)]
    return { x: mid[0] + 1, z: mid[1] - 1.5, distance: narrow() ? 40 : 32 }
  }
  const smooth = ambientLifeOn
  const toTarget = (view: Partial<ReturnType<CameraRig['view']>>, seconds = 0.75) => {
    if (smooth()) rig.flyTo(view, seconds)
    else rig.set({ ...view, y: view.y ?? (view.x !== undefined && view.z !== undefined ? surface(view.x, view.z) - rig.sink : undefined) })
    request()
  }
  rig.set(viewOfDistrict('palatine'))
  // Render on demand; while ambient life is on and the view is visible, loop at up to 24 fps when stationary. Low-power mode caps input draws at about 30 fps.
  let animating = false
  let dirty = true
  let lastFrame = 0
  let animTime = 0
  let onScreen = true
  let obscured = false
  let lastTick = 0
  /** Seconds since the view started drawing (advances while frames are drawn, also with ambient life off). */
  let uiTime = 0
  let pendingTour = false
  let tour: { yaw: number; elapsed: number } | undefined
  const skipTour = document.createElement('button')
  skipTour.type = 'button'
  skipTour.className = 'city-tour-skip quiet'
  skipTour.textContent = 'Saltar recorrido'
  skipTour.hidden = true
  const stopTour = () => {
    pendingTour = false
    tour = undefined
    skipTour.hidden = true
  }
  skipTour.addEventListener('click', () => { stopTour(); scheduleFocus(); canvas.focus() })
  parent.append(skipTour)
  const startTour = () => {
    if (!pendingTour || obscured || !onScreen || document.visibilityState !== 'visible') return
    if (!smooth() || lowPower) { stopTour(); return }
    rig.interrupt()
    tour = { yaw: rig.yaw, elapsed: 0 }
    skipTour.hidden = false
    pendingTour = false
  }
  let contextLost=false
  const frame = (now: number) => {
    pending = 0
    if(contextLost)return
    if (lowPower && !animating && now - lastFrame < 32) { pending = requestAnimationFrame(frame); return }
    const elapsed = lastTick ? (now - lastTick) / 1000 : 1 / 60
    const dt = Math.min(0.1, elapsed)
    lastTick = now
    uiTime += dt
    // Inertia, flights and the pull back inside the limits keep the loop running until the view settles.
    startTour()
    const activeTour = tour && !obscured && onScreen && document.visibilityState === 'visible'
    if (activeTour && tour) {
      tour.elapsed = Math.min(6, tour.elapsed + Math.min(elapsed, 0.25))
      const phase = T.MathUtils.smoothstep(tour.elapsed, 0, 6)
      rig.yaw = tour.yaw + phase * Math.PI * 2
      if (tour.elapsed === 6) { rig.yaw = tour.yaw; stopTour(); scheduleFocus() }
    }
    const moving = rig.step(dt) || activeTour
    const idle = animating && !dirty && !moving && now - lastFrame < 1000 / (detail()==="3"?45:detail()==="2"?30:20)
    if (!idle) {
      if (animating) {
        const ratio = !scaling()?pixelRatio():resolution.sample(now - lastFrame, pixelRatio(), highQuality())
        if (renderer.getPixelRatio() !== ratio) renderer.setPixelRatio(ratio)
        animTime += Math.min(0.1, (now - lastFrame) / 1000)
      }
      lastFrame = now
      dirty = false
      draw()
    }
    if (animating || moving) pending = requestAnimationFrame(frame)
    else lastTick = 0
  }
  const request = () => {
    dirty = true
    if (!contextLost && !pending) pending = requestAnimationFrame(frame)
  }
  const sync = () => {
    const ambient = ambientLifeOn() && !lowPower
    const next = ambient && onScreen && !obscured && document.visibilityState === 'visible'
    if (!ambient) stopTour()
    life.setEnabled(ambient)
    atmosphere.setAmbient(ambient)
    if (next === animating) { request(); return }
    animating = next
    if (!ambient) {
      resolution.reset()
      if (renderer.getPixelRatio() !== pixelRatio()) renderer.setPixelRatio(pixelRatio())
    }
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
    target.set(rig.x, rig.y, rig.z)
    const framedDistance = rig.framed(camera.aspect)
    const horizontal = framedDistance * Math.cos(rig.pitch)
    // Ink line: a little thinner when zoomed out, a little bolder when close.
    outlineUniforms.uWidth.value = T.MathUtils.clamp(0.69 * Math.sqrt(40 / rig.distance), 0.4, 1.28)
    camera.position.set(target.x + Math.sin(rig.yaw) * horizontal, target.y + framedDistance * Math.sin(rig.pitch), target.z + Math.cos(rig.yaw) * horizontal)
    camera.lookAt(target)
    camera.updateMatrixWorld()
    terrainUniforms.uTime.value = animTime
    water.update(animTime, atmosphere.sunDir)
    atmosphere.update(animTime, target, T.MathUtils.clamp(framedDistance * 0.8, 26, 66), camera.position)
    atmosphere.followCamera(camera)
    precipitation.update(animTime, camera, animating)
    const far = framedDistance > 62
    for (const plant of finePlants) plant.visible = !far
    life.update(animTime, far)
    people.update(animating?animTime:0,far)
    ceremony.update(animating?animTime:0)
    indicators.update(animTime, camera, uiTime)
    canvas.frameCount++
    renderer.info.reset()
    atmosphere.render(camera)
    const calls = String(renderer.info.render.calls)
    if (canvas.dataset.drawCalls !== calls) canvas.dataset.drawCalls = calls
  }
  new ResizeObserver(request).observe(parent)
  new IntersectionObserver(entries => { onScreen = entries[entries.length - 1].isIntersecting; sync() }).observe(parent)
  document.addEventListener('visibilitychange', sync)
  ambientListeners.add(sync)
  powerListeners.add(() => { resolution.reset(); renderer.setPixelRatio(pixelRatio()); viewportWidth = 0; sync() })
  canvas.addEventListener('webglcontextlost', e => {e.preventDefault();contextLost=true;cancelAnimationFrame(pending);pending=0})
  canvas.addEventListener('webglcontextrestored', () => { contextLost=false;lastTick=0;atmosphere.invalidateShadows(); request() })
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
      if (!ray.ray.intersectBox(markerIds.has(hit.id) ? hit.tall : hit.bounds, intersection)) continue
      const distance = ray.ray.origin.distanceTo(intersection)
      if (distance < nearest) {
        nearest = distance
        plot = hit.plot
      }
    }
    return plot
  }

  // Touch: one finger pans the ground, two fingers pinch to zoom and twist to rotate. Mouse: drag pans; right button,
  // Shift or Ctrl + drag rotates and tilts; the wheel zooms.
  type Touch = { x: number; y: number }
  const pointers = new Map<number, Touch>()
  let origin = { x: 0, y: 0 }
  let moved = false
  let rotating = false
  let pair: { x: number; y: number; dist: number; angle: number } | undefined
  let flick = { x: 0, z: 0, at: 0 }
  const tapSlop = (type: string) => (type === 'mouse' ? 4 : 8)
  const wrapAngle = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))
  const aspect = () => Math.max(0.1, parent.clientWidth / Math.max(1, parent.clientHeight))
  function pan(dx: number, dy: number) {
    const moved = rig.panPixels(dx, dy, parent.clientHeight, aspect())
    request()
    return moved
  }
  function zoom(ratio: number) { rig.zoomBy(ratio); request() }
  canvas.addEventListener('keydown', event => {
    const arrows: Record<string, readonly [number, number]> = {
      ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1],
    }
    if (event.key === '+' || event.key === '=') zoom(0.9)
    else if (event.key === '-') zoom(1.11)
    else if (event.key in arrows) {
      const [x, y] = arrows[event.key]
      if (event.shiftKey) pan(-x * 28, -y * 28)
      else rig.rotate(-x * 0.13, y * 0.09)
    } else return
    stopTour()
    event.preventDefault()
    request()
  })
  canvas.addEventListener('pointerdown', event => {
    stopTour()
    canvas.setPointerCapture(event.pointerId)
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY })
    rig.holding = true
    rig.interrupt()
    if (pointers.size === 1) {
      origin = { x: event.clientX, y: event.clientY }
      moved = false
      pair = undefined
      flick = { x: 0, z: 0, at: 0 }
      rotating = event.pointerType === 'mouse' && (event.button === 2 || event.button === 1 || event.shiftKey || event.ctrlKey)
    } else {
      moved = true
      pair = undefined
    }
  })
  canvas.addEventListener('pointermove', event => {
    const last = pointers.get(event.pointerId)
    if (!last) return
    const next = { x: event.clientX, y: event.clientY }
    pointers.set(event.pointerId, next)
    if (pointers.size >= 2) {
      const [a, b] = [...pointers.values()]
      const now = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, dist: Math.max(1, Math.hypot(b.x - a.x, b.y - a.y)), angle: Math.atan2(b.y - a.y, b.x - a.x) }
      if (pair) {
        zoom(pair.dist / now.dist)
        rig.rotate(wrapAngle(now.angle - pair.angle))
        pan(now.x - pair.x, now.y - pair.y)
      }
      pair = now
    } else {
      const wasMoved = moved
      if (!moved && Math.hypot(next.x - origin.x, next.y - origin.y) > tapSlop(event.pointerType)) moved = true
      if (moved) {
        // the first move past the tap threshold carries the distance already travelled, so the map does not lag the finger
        const from = wasMoved ? last : origin
        const dx = next.x - from.x
        const dy = next.y - from.y
        if (rotating) { rig.rotate(-dx * 0.009, dy * 0.007); request() } else {
          const w = pan(dx, dy)
          const dt = Math.max(0.008, (event.timeStamp - (flick.at || event.timeStamp - 16)) / 1000)
          flick = { x: flick.x * 0.4 + w.x / dt * 0.6, z: flick.z * 0.4 + w.z / dt * 0.6, at: event.timeStamp }
        }
      }
    }
  })
  canvas.addEventListener('pointerup', event => {
    const had = pointers.delete(event.pointerId)
    pair = undefined
    if (!pointers.size) {
      rig.holding = false
      // a quick flick keeps a little momentum; a finger held still before lifting does not
      if (had && moved && !rotating && event.timeStamp - flick.at < 70 && Math.hypot(flick.x, flick.z) > 2.5) rig.fling(flick.x, flick.z)
      request()
    }
    if (!moved && had && !event.button) {
      const plot = pick(event.clientX, event.clientY)
      if (plot) onPlot(plot)
    }
  })
  const release = (e: PointerEvent) => {
    pointers.delete(e.pointerId)
    pair = undefined
    if (!pointers.size) { rig.holding = false; request() }
  }
  canvas.addEventListener('pointercancel', release)
  canvas.addEventListener('lostpointercapture', release)
  canvas.addEventListener('contextmenu', e => e.preventDefault())
  canvas.addEventListener('wheel', e => { stopTour(); e.preventDefault(); zoom(Math.exp(e.deltaY * 0.001)); request() }, { passive: false })

  const terraceFor = (x: number, z: number, r: number, top: number, low: number) => {
    const geo = new T.CylinderGeometry(r * 0.9, r * 1.05, top - low + 0.45, 9)
    const colors: number[] = []
    const position = geo.getAttribute('position')
    for (let i = 0; i < position.count; i++) {
      const up = position.getY(i) > 0
      const c = new T.Color(up ? 0xd6bc84 : 0x9a7a52).multiplyScalar(0.94 + hash(position.getX(i), position.getZ(i)) * 0.1)
      colors.push(c.r, c.g, c.b)
    }
    geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    geo.rotateY(hash(x, z, 11) * 3)
    geo.translate(x, top + 0.04 - (top - low + 0.45) / 2, z)
    return geo
  }
  /** Rebuilds everything that is batched: buildings, landmarks, ground patches, roads, wall and bridge. */
  function buildCity(state: State, era: EraId) {
    const working = new Set(state.works.map(work => work.building))
    setModelEra(era)
    life.setEra(era)
    life.setDistricts(state.districts)
    scene.remove(city)
    city.traverse(object => {
      if (object instanceof T.InstancedMesh) object.dispose()
      if (object instanceof T.Mesh && object.geometry !== padGeometry) object.geometry.dispose()
    })
    buildingHits = []
    const open = districts.filter(d => state.districts.includes(d.id))
    // Camera limits follow the open districts and the roads (and the bridge) that join them.
    const roads = openLanes(state.districts).flatMap(l => l.points)
    const xs = [...open.flatMap(d => d.area.map(p => p[0])), ...roads.map(p => p[0])]
    const zs = [...open.flatMap(d => d.area.map(p => p[1])), ...roads.map(p => p[1])]
    rig.bounds.minX = Math.min(...xs) - 6
    rig.bounds.maxX = Math.max(...xs) + 6
    rig.bounds.minZ = Math.min(...zs) - 6
    rig.bounds.maxZ = Math.max(...zs) + 6
    anchors.clear()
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
      if(b.kind==='forum')ceremony.root.position.copy(holder.position)
      holder.rotation.y = slot.rot
      holder.scale.setScalar(b.kind === 'forum' ? 1 : 0.95 + luck * 0.11)
      const project=state.works.find(w=>w.building===b.id&&!w.waiting)
      holder.add(model(b))
      if(project){
        const fraction=1-project.years/duration(b.kind,project.target)
        if(!b.level&&fraction>0){
          const walls=model({...b,level:project.target})
          walls.scale.y=.25+fraction*.65
          holder.add(walls)
        }
        const beams=new T.MeshStandardMaterial({color:0x9d6943})
        const beam=(x:number,y:number,z:number,w:number,h:number,d:number)=>{
          const item=new T.Mesh(new T.BoxGeometry(w,h,d),beams)
          item.position.set(x,y,z);holder.add(item)
        }
        const height=1.2+fraction*2
        for(const side of [-1,1])beam(r*.8*side,height/2,r,.075,height,.075)
        for(let i=0;i<2+Math.floor(fraction*3);i++)beam(0,.35+i*.5,r,1.8*r,.08,.2)
      }
      if(b.level>0&&['forum','temple','market'].includes(b.kind)&&era>=2){
        const stone=new T.MeshStandardMaterial({color:era>=4?0xf9e4b7:0xd9ba87})
        const top=era>=4?1.18:.97
        for(const side of [-1,1]){
          const column=new T.Mesh(new T.CylinderGeometry(.085,.12,top,8),stone)
          column.position.set(side*r*.54,top/2,r*.92);holder.add(column)
        }
        const lintel=new T.Mesh(new T.BoxGeometry(r*1.3,.16,.28),stone)
        lintel.position.set(0,top,r*.92);holder.add(lintel)
      }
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
      precinct(holder,b,r,era,empire(state).wear>65,state.people)
      holder.updateMatrixWorld(true)
      const bounds = new T.Box3().setFromObject(holder)
      const height = bounds.max.y - holder.position.y
      anchors.set(b.id, { x: slot.x, y: holder.position.y, z: slot.z, rot: slot.rot, r, height })
      // the box that also holds the «up» arrow floating over the building (tapping the arrow opens the same window)
      const tall = bounds.clone().expandByPoint(new T.Vector3(slot.x - 0.8, holder.position.y + height + 2.3, slot.z - 0.8)).expandByPoint(new T.Vector3(slot.x + 0.8, holder.position.y + height + 2.3, slot.z + 0.8))
      buildingHits.push({ id: b.id, bounds, tall, plot: { district: b.district, x: b.x, z: b.z } })
      const smoke = holder.children[0].userData.smoke as T.Vector3 | undefined
      if (smoke) {
        const world = smoke.clone().applyMatrix4(holder.children[0].matrixWorld)
        sources.push({ x: world.x, y: world.y, z: world.z, kind: 'house' })
      }
      objects.add(holder)
      if (b.kind === 'port' && b.level > 0) objects.add(ostiaQuay(slot.x, slot.z, top, surface))
      // Painted yard under the building, a small terrace where the hill falls away, and a path to its door.
      const side = Math.floor(hash(slot.x, slot.z, 5) * 3)
      yardDecals[side].push({ x: slot.x, y: top + 0.05, z: slot.z, w: r * (2.7 + luck * 0.5), d: r * (2.5 + hash(slot.x, slot.z, 7) * 0.6), ry: hash(slot.x, slot.z, 9) * Math.PI })
      if (top - low > 0.16) terraces.push(terraceFor(slot.x, slot.z, r, top, low))
      if (b.kind === 'forum' && era > 0) plazas.push({ x: slot.x + Math.sin(slot.rot) * 3.4, y: top + 0.055, z: slot.z + Math.cos(slot.rot) * 3.4, w: era >= 6 ? 19 : 15.5, d: era >= 6 ? 16.5 : 14, ry: slot.rot })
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
    // Plot of every kind not built yet (one building per kind: only its first reserved plot): a cleared patch and four survey pegs, only in open districts.
    for (const kind of Object.keys(layout) as BuildingKind[]) {
      if (kind === 'wall' || state.buildings.some(b => b.kind === kind)) continue
      for (const slot of layout[kind].slice(0, 1)) {
        if (!state.districts.includes(slot.district)) continue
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
    // Landmarks of Rome (Temple of Jupiter, Circus Maximus, Colosseum) appear with their district, era and the Forum.
    for (const m of visibleMonuments(state.year, state.districts, forumLevel(state))) {
      const { top, low } = groundUnder(m.x, m.z, m.radius + m.half * 0.6)
      const holder = new T.Group()
      holder.position.set(m.x, top + 0.075, m.z)
      holder.rotation.y = m.rot
      holder.add(monumentModel(m.id, era))
      objects.add(holder)
      plazas.push({ x: m.x, y: top + 0.05, z: m.z, w: (m.radius + 0.6 + m.half) * 2.1, d: (m.radius + 0.9) * 2.1, ry: m.rot })
      if (top - low > 0.16 && !m.half) terraces.push(terraceFor(m.x, m.z, m.radius, top, low))
    }
    // The wall: a ring around the open core, with its ditch, gates and towers (a faint ditch if nothing is built).
    // The Pons Sublicius, once Trastevere is open.
    if (bridgeLane.needs.every(id => state.districts.includes(id))) objects.add(makeBridge(era))
    const ring = wallRing(state, era)
    if (ring) {
      objects.add(ring.pieces)
      const wall = state.buildings.find(b => b.kind === 'wall')
      if (wall) for (const bounds of ring.hits) buildingHits.push({ id: wall.id, bounds, tall: bounds, plot: { district: wall.district, x: wall.x, z: wall.z } })
    }
    city = batchCity(objects)
    lamps = doorLights(state)
    lamps.visible = night
    const planting = gardens(state,era)
    finePlants = [...terrain.children, ...planting.children].filter(m => m.userData.fine)
    city.add(planting, lamps)
    const flat = new T.Group()
    const decals = (list: Decal[], material: T.Material) => {
      if (!list.length) return
      const planes = list.map(p => {
        const g = padGeometry.clone()
        g.scale(p.w, 1, p.d)
        g.rotateY(p.ry)
        g.translate(p.x, p.y, p.z)
        const pos = g.getAttribute('position')
        for (let i=0; i<pos.count; i++) {
          const ground = surface(pos.getX(i),pos.getZ(i))
          pos.setY(i, Math.min(ground+.18, Math.max(ground+.052,p.y)))
        }
        return g
      })
      const mesh = new T.Mesh(mergeGeometries(planes)!, material)
      for (const plane of planes) plane.dispose()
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
    terraces.forEach(geo => geo.dispose())
    pegs.forEach(geo => geo.dispose())
    selectAnchor()
    atmosphere.invalidateShadows()
    life.setSources(sources)
  }

  // After a work finishes (and the yearly news is closed) the camera flies briefly to that building and comes back.
  let focusId: number | undefined
  let focusTimer: ReturnType<typeof setTimeout> | undefined
  function focusNow(id: number) {
    const a = anchors.get(id)
    if (!a) return
    indicators.ping(a, uiTime)
    if (ambientLifeOn() && !lowPower) rig.peek({ x: a.x, z: a.z, distance: Math.min(rig.distance, narrow() ? 24 : 22) }, 0.85, 1.5)
    request()
  }
  function scheduleFocus() {
    if (focusId === undefined) return
    clearTimeout(focusTimer)
    focusTimer = setTimeout(() => {
      if (focusId === undefined || obscured || !onScreen || tour || pendingTour) return // waits for the news window to close
      const id = focusId
      focusId = undefined
      focusNow(id)
    }, 650)
  }

  return {
    pick,
    selectBuilding(id?: number) { selectedId = id; selectAnchor(); request() },
    capture() {
      const initial = renderer.getPixelRatio()
      const ratio = photoRatio(parent.clientWidth, parent.clientHeight, initial, renderer.capabilities.maxTextureSize, lowPower)
      try {
        if (ratio > initial) renderer.setPixelRatio(ratio)
        draw()
        // toBlob copia el fotograma al invocarse, antes de resolver el callback.
        return new Promise<Blob | null>(resolve => {
          try { canvas.toBlob(resolve, 'image/png') } catch { resolve(null) }
        })
      } finally {
        if (ratio > initial) { renderer.setPixelRatio(initial); draw() }
      }
    },
    panorama(){pendingTour=true;startTour();request()},
    setAmbientLife,
    setObscured(hidden: boolean) {
      obscured = hidden
      sync()
      if (!hidden) scheduleFocus()
    },
    setNight(on: boolean) { if(night===on)return;night = on; if (lamps) lamps.visible = on; atmosphere.setNight(on); request() },
    /** Brings the camera to a district (smoothly, unless the player asked for less motion). */
    center(id: District = 'palatine') {
      if (!hasView) { rig.set(viewOfDistrict(id)); request(); return }
      toTarget(viewOfDistrict(id))
    },
    goTo(target: District | 'bridge') { toTarget(target === 'bridge' ? viewOfBridge() : viewOfDistrict(target)) },
    /** Briefly frames a building (a ring pulses around it) and returns to the previous view. */
    focusBuilding(id: number) { focusNow(id) },
    update(state: State) {
      const era = eraAt(state.year)
      const monuments = visibleMonuments(state.year, state.districts, forumLevel(state)).map(m => m.id)
      const key = JSON.stringify([state.buildings, state.districts, state.works, era, Math.min(3,Math.floor(state.people/12000)), monuments,empire(state).wear>65])
      const before = currentState
      const yearChanged = before?.year !== state.year
      currentState = state
      ceremony.set(state)
      people.set(state,(x,z)=>groundUnder(x,z,.12).top)
      const routes = (state.systems.trade as { routes?: unknown[] } | undefined)?.routes?.length ?? 0
      life.setPopulation(state.people, hasBuilding(state, 'barracks'), hasBuilding(state, 'market') && routes > 0)
      const weather = cityWeather(state)
      if (yearChanged || weather !== (before && cityWeather(before))) {
        atmosphere.setYear(state.year, weather)
        precipitation.set(weather)
        request()
      }
      if (before && state.year === (before.year === -1 ? 1 : before.year + 1) && eraAt(before.year) !== era && smooth() && !lowPower) {
        pendingTour = true
      }
      const finished = finishedWorks(before, state)
      if (finished.length) { focusId = finished[finished.length - 1]; scheduleFocus() }
      if (key !== signature) {
        signature = key
        buildCity(state, era)
        indicatorKey = ''
      }
      // Markers and sites follow stock, works and events, which change without the city being rebuilt.
      const up = upgradeHighlights(state)
      const nextKey = JSON.stringify([up.map(b => b.id), state.works, state.revolt, state.year, state.journal.at(-1)?.happinessAfter, state.systems?.events && (state.systems.events as { log?: unknown }).log, [...anchors.keys()].length])
      if (nextKey !== indicatorKey) {
        indicatorKey = nextKey
        markerIds = new Set(up.filter(b => anchors.has(b.id)).map(b => b.id))
        indicators.set(state, anchors)
        atmosphere.invalidateShadows()
      }
      if (!hasView) {
        hasView = true
        rig.set({ ...viewOfDistrict('palatine') })
      }
      request()
    },
  }
}
