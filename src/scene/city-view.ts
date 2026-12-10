import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { buildings } from '../data/buildings'
import { districts, tileSize, type District } from '../data/districts'
import { t } from '../data/text'
import { fits } from '../game/city'
import type { Plot, State } from '../game/types'
import { model } from './models'
import { block, makeTerrain, material } from './terrain'

const normal = material(0x9b9863)
const occupied = material(0xa6a274)
const available = material(0xc8be7b)
const invalid = material(0xb28168)
const border = material(0x777e50)
const hoverMat = new T.MeshBasicMaterial({ color: 0xffe6a3, transparent: true, opacity: 0.26, depthWrite: false })
const plotGeo = new T.PlaneGeometry(tileSize - 0.1, tileSize - 0.1)
plotGeo.rotateX(-Math.PI / 2)

type Placement = { kind: keyof typeof buildings; id?: number }
type BuildingHit = { bounds: T.Box3; plot: Plot }

function batchCity(group: T.Group) {
  group.updateMatrixWorld(true)
  const batches = new Map<T.Material, T.BufferGeometry[]>()
  group.traverse(object => {
    if (!(object instanceof T.Mesh) || Array.isArray(object.material)) return
    const source = object.geometry as T.BufferGeometry
    const geometry = source.index ? source.toNonIndexed() : source.clone()
    // The Lambert materials in the city use colors, so all meshes can share
    // a batch even when their source geometries have different texture attributes.
    geometry.deleteAttribute('uv')
    geometry.applyMatrix4(object.matrixWorld)
    const batch = batches.get(object.material) ?? []
    batch.push(geometry)
    batches.set(object.material, batch)
  })
  const merged = new T.Group()
  for (const [mat, geometries] of batches) {
    const geometry = mergeGeometries(geometries)
    for (const source of geometries) source.dispose()
    if (geometry) merged.add(new T.Mesh(geometry, mat))
  }
  return merged
}

export function cityView(parent: HTMLElement, onPlot: (plot: Plot) => void) {
  const renderer = new T.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.65))
  renderer.setClearColor(0xa6ac82)
  const canvas = renderer.domElement
  canvas.setAttribute('aria-label', t.ariaCity)
  canvas.setAttribute('aria-description', t.cameraKeys)
  canvas.tabIndex = 0
  canvas.style.touchAction = 'none'
  parent.append(canvas)
  const scene = new T.Scene()
  scene.fog = new T.Fog(0xa6ac82, 61, 138)
  scene.add(makeTerrain())
  const ambient = new T.HemisphereLight(0xffedcd, 0x7d8261, 2.45)
  const sun = new T.DirectionalLight(0xffdeb2, 1.75)
  sun.position.set(-23, 36, 11)
  scene.add(ambient, sun)
  const camera = new T.PerspectiveCamera(42, 1, 0.3, 205)
  const target = new T.Vector3()
  const ray = new T.Raycaster()
  const screen = new T.Vector2()
  const hover = new T.Mesh(plotGeo, hoverMat)
  hover.visible = false
  scene.add(hover)
  let yaw: number
  let pitch: number
  let distance: number
  let city = new T.Group()
  let plots: T.Mesh[] = []
  let buildingHits: BuildingHit[] = []
  let currentState: State
  let placementActive = false
  let pending = 0
  let signature = ''
  let viewportWidth = 0
  let viewportHeight = 0
  function resetCamera(id: District) {
    const d = districts.find(item => item.id === id)!
    const narrow = parent.clientWidth / Math.max(1, parent.clientHeight) < 0.95
    // Keep the steep hillside and the river behind the plots in tall viewports.
    const offsetX = id === 'palatine' ? (narrow ? -3.9 : -1.7) : 0
    const offsetZ = id === 'palatine' ? (narrow ? -1.8 : -0.9) : 0
    target.set(d.x + d.columns * tileSize / 2 + offsetX, d.height - 1.25, d.z + d.rows * tileSize / 2 + offsetZ)
    yaw = narrow ? 1.02 : 0.58
    pitch = narrow ? 0.77 : 0.91
    distance = narrow ? 40.2 : 35
  }
  resetCamera('palatine')
  const request = () => {
    if (pending) return
    pending = requestAnimationFrame(() => {
      pending = 0
      const w = Math.max(1, parent.clientWidth)
      const h = Math.max(1, parent.clientHeight)
      if (viewportWidth !== w || viewportHeight !== h) {
        viewportWidth = w
        viewportHeight = h
        renderer.setSize(w, h)
        camera.aspect = w / h
        camera.updateProjectionMatrix()
      }
      const framedDistance = distance * Math.max(1, 0.82 / camera.aspect)
      const horizontal = framedDistance * Math.cos(pitch)
      camera.position.set(target.x + Math.sin(yaw) * horizontal, target.y + framedDistance * Math.sin(pitch), target.z + Math.cos(yaw) * horizontal)
      camera.lookAt(target)
      camera.updateMatrixWorld()
      renderer.render(scene, camera)
    })
  }
  new ResizeObserver(request).observe(parent)
  canvas.addEventListener('webglcontextlost', e => e.preventDefault())
  canvas.addEventListener('webglcontextrestored', request)
  request()

  const intersection = new T.Vector3()
  function pick(x: number, y: number) {
    const rect = canvas.getBoundingClientRect()
    if (!rect.width || !rect.height || x < rect.left || y < rect.top || x > rect.right || y > rect.bottom) return
    screen.set((x - rect.left) / rect.width * 2 - 1, -(y - rect.top) / rect.height * 2 + 1)
    ray.setFromCamera(screen, camera)
    const tile = ray.intersectObjects(plots, false)[0]
    let plot = tile?.object.userData as Plot | undefined
    let nearest = tile?.distance ?? Infinity
    if (placementActive) return plot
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
    target.x = T.MathUtils.clamp(target.x + (-dx * Math.cos(yaw) - dy * Math.sin(yaw)) * scale, -65, 26)
    target.z = T.MathUtils.clamp(target.z + (dx * Math.sin(yaw) - dy * Math.cos(yaw)) * scale, -52, 48)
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
    if (!last && event.pointerType !== 'touch') {
      const plot = pick(next.x, next.y)
      hover.visible = !!plot
      if (plot) {
        const d = districts.find(item => item.id === plot.district)!
        hover.position.set(d.x + (plot.x + 0.5) * tileSize, d.height + 0.098, d.z + (plot.z + 0.5) * tileSize)
      }
      request()
      return
    }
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
  canvas.addEventListener('pointerleave', () => { hover.visible = false; request() })
  canvas.addEventListener('contextmenu', e => e.preventDefault())
  canvas.addEventListener('wheel', e => { e.preventDefault(); zoom(Math.exp(e.deltaY * 0.001)); request() }, { passive: false })

  return {
    pick,
    center(id: District = 'palatine') {
      resetCamera(id)
      request()
    },
    update(state: State, placement?: Placement) {
      const key = JSON.stringify([state.buildings, state.districts, placement])
      const yearChanged = currentState?.year !== state.year
      currentState = state
      placementActive = !!placement
      if (yearChanged) {
        sun.intensity = 1.65 + 0.13 * Math.cos(state.year * Math.PI / 4)
        request()
      }
      if (key === signature) return
      signature = key
      scene.remove(city)
      city.traverse(object => { if (object instanceof T.Mesh) object.geometry.dispose() })
      plots = []
      buildingHits = []
      hover.visible = false
      const objects = new T.Group()
      for (const district of districts) {
        if (!state.districts.includes(district.id)) continue
        const { id, x, z, height, columns, rows } = district
        block(objects, border, x + columns * tileSize / 2, height + 0.005, z + rows * tileSize / 2,
          columns * tileSize + 0.13, 0.032, rows * tileSize + 0.13)
        for (let column = 0; column < columns; column++) for (let row = 0; row < rows; row++) {
          const plot = { district: id, x: column, z: row }
          const b = state.buildings.find(b => b.district === id && column >= b.x && row >= b.z &&
            column < b.x + buildings[b.kind].size && row < b.z + buildings[b.kind].size)
          const mat = placement ? fits(state, placement.kind, plot, placement.id) ? available : invalid : b ? occupied : normal
          const tile = new T.Mesh(plotGeo, mat)
          tile.position.set(x + (column + 0.5) * tileSize, height + 0.065, z + (row + 0.5) * tileSize)
          tile.userData = plot
          plots.push(tile)
          objects.add(tile)
        }
        for (const b of state.buildings.filter(b => b.district === id)) {
          const object = model(b)
          const half = buildings[b.kind].size / 2
          object.position.set(x + (b.x + half) * tileSize, height + 0.075, z + (b.z + half) * tileSize)
          buildingHits.push({ bounds: new T.Box3().setFromObject(object), plot: { district: id, x: b.x, z: b.z } })
          objects.add(object)
        }
      }
      city = batchCity(objects)
      scene.add(city)
      request()
    },
  }
}
