import * as T from 'three'
import { describe, expect, it } from 'vitest'
import type { BuildingKind } from '../data/buildings'
import { districts } from '../data/districts'
import { nearestLanePoint } from '../data/lanes'
import { footprintOf, layout } from '../data/layout'
import { startGame } from '../game/city'
import { createAtmosphere } from './atmosphere'
import { gardenSites, gardens } from './gardens'
import { Kit } from './models/kit'
import { finish } from './models/materials'
import { monuments } from './monuments'
import { surface } from './terrain'
import { makeWater } from './water'

describe('Renderizado de la ciudad', () => {
  const full = { ...startGame(91), districts: districts.map(d => d.id) }
  it('distribuye los jardines sin consumir la semilla ni modificar la partida', () => {
    const initial = startGame(10)
    const snapshot = structuredClone(initial)
    const sites = gardenSites(initial, 0)
    expect(sites.length).toBeGreaterThan(20)
    expect(sites.some(s => s.style === 'court')).toBe(false)
    expect(sites).toEqual(gardenSites(startGame(40), 0))
    expect(initial).toEqual(snapshot)
  })

  it('reserva las calzadas, los edificios, los monumentos y las viviendas antiguas', () => {
    const plot = layout.house[1]
    const sites = gardenSites({ ...full, buildings: [...full.buildings,
      { ...plot, kind:'house', level:1, id:999, variant:0 },
    ] }, 4)
    expect(sites.some(s => s.style === 'court')).toBe(true)
    const clear = sites.every(({ radius, x, z }) => {
      if (surface(x,z) <= 0 || nearestLanePoint(x,z).d < radius+1.28) return false
      if (Math.hypot(x-plot.x,z-plot.z) < radius+footprintOf('house', plot)) return false
      for (const kind of Object.keys(layout) as BuildingKind[]) {
        const s = layout[kind][0]
        if (Math.hypot(x-s.x,z-s.z) < radius+footprintOf(kind,s)) return false
      }
      return monuments.every(m => {
        const dx = x-m.x, dz = z-m.z
        const end = Math.max(0, Math.abs(dx*Math.cos(m.rot)-dz*Math.sin(m.rot))-m.half)
        return Math.hypot(end,dx*Math.sin(m.rot)+dz*Math.cos(m.rot)) >= m.radius+radius
      })
    })
    expect(clear).toBe(true)
  })

  it('reutiliza las mallas con todos los barrios abiertos', () => {
    const group = gardens(full,6)
    expect(group.children.length).toBeLessThanOrEqual(7)
    let triangles = 0
    for (const obj of group.children) {
      expect(obj).toBeInstanceOf(T.InstancedMesh)
      const mesh = obj as T.InstancedMesh
      triangles += mesh.count * mesh.geometry.attributes.position.count / 3
      expect(mesh.instanceMatrix.array.every(Number.isFinite)).toBe(true)
      mesh.dispose()
      mesh.geometry.dispose()
    }
    expect(triangles).toBeLessThan(100000)
    expect(triangles).toBeGreaterThan(0)
  })

  it('el recuento al combinar superficies incluye cada polígono una sola vez', () => {
    const kit = new Kit(() => .5)
    kit.box(0,0,0,1,1,1,0x444444)
    kit.roof({ w:1, d:1, h:.3, colors:[0xa64529], gable:0xfff0d7 })
    const before = kit.triangles()
    const meshes = kit.build().children as T.Mesh[]
    expect(kit.triangles()).toBe(before)
    expect(meshes.reduce((sum,m) => sum + m.geometry.attributes.position.count/3,0)).toBe(before)
    meshes.forEach(m => m.geometry.dispose())
  })

  it('reutiliza las sombras al desplazar ligeramente la cámara y las renueva al salir del margen', () => {
    const sky = createAtmosphere(new T.Scene(), { shadowMap:{} } as T.WebGLRenderer)
    const target = new T.Vector3()
    const eye = new T.Vector3(12,23,25)
    sky.update(0,target,32,eye)
    sky.sun.shadow.needsUpdate = false
    sky.update(1,target.setX(1),32,eye)
    expect(sky.sun.shadow.needsUpdate).toBe(false)
    sky.update(2,target.setX(5),32,eye)
    expect(sky.sun.shadow.needsUpdate).toBe(true)
    sky.sun.shadow.needsUpdate = false
    sky.update(3,target,40,eye)
    expect(sky.sun.shadow.needsUpdate).toBe(true)
  })

  it('sincroniza río, ciudad y clima al cambiar de época y al salir de la noche', () => {
    const sky = createAtmosphere(new T.Scene(), { shadowMap:{} } as T.WebGLRenderer)
    const water = makeWater()
    expect(water.uniforms.uNight).toBe(finish.uNight)
    expect(finish.uPaved.value).toBe(0)
    sky.setYear(120,'rain')
    expect(finish.uPaved.value).toBe(1)
    expect(water.uniforms.uWet.value).toBe(1)
    sky.setNight(true)
    expect(water.uniforms.uNight.value).toBe(1)
    sky.setYear(250,'snow')
    expect(finish.uSnow.value).toBe(1)
    expect(finish.uWet.value).toBe(0)
    sky.setNight(false)
    sky.setYear(-753,'clear')
    expect(Object.values(finish).every(u=>u.value===0)).toBe(true)
    water.mesh.geometry.dispose()
    water.mesh.material.dispose()
  })
})
