import * as T from 'three'
import { buildings } from '../data/buildings'
import type { Building } from '../game/types'
import { block, material } from './terrain'

const plaster = [0xc79a61, 0xaf8052, 0xb46a48].map(material)
const roofs = [0xb98945, 0x9d703c, 0xca9a55].map(material)
const ridge = [0x89612f, 0x785531, 0x9d7140].map(material)
const timber = material(0x60432f)
const ochre = material(0x9c6a37)
const ivory = material(0xcbb78c)
const rock = material(0x9c9890)
const door = material(0x302a22)
const furrow = material(0x755137)
const crops = [0xb99a4e, 0xd3aa53, 0x9c9b52].map(material)
const banner = material(0x8e3025)
const thatchTrim = [0xa97539, 0x865930, 0xb18546].map(material)
const stoneGeo = new T.IcosahedronGeometry(0.57, 0)
const post = new T.ConeGeometry(0.18, 0.32, 5)
const roofGeo = new T.BufferGeometry()
roofGeo.setAttribute('position', new T.Float32BufferAttribute([
  -0.5, 0, -0.5, 0, 1, -0.5, 0.5, 0, -0.5,
  -0.5, 0, 0.5, 0, 1, 0.5, 0.5, 0, 0.5,
], 3))
roofGeo.setIndex([0, 1, 2, 3, 5, 4, 0, 3, 4, 0, 4, 1, 1, 4, 5, 1, 5, 2])
roofGeo.computeVertexNormals()
const shadow = new T.MeshBasicMaterial({ color: 0x272d18, opacity: 0.2, transparent: true, depthWrite: false })
const circle = new T.CircleGeometry(1, 12)

function cabin(group: T.Group, w: number, d: number, h: number, v: number, tier: number, porch = false) {
  block(group, ivory, 0, 0.15, 0, w + 0.14, 0.3, d + 0.2)
  block(group, plaster[v], 0, h / 2 + 0.18, 0, w, h, d)
  block(group, timber, 0, h + 0.17, 0, w + 0.11, 0.14, d + 0.13)
  const roof = new T.Mesh(roofGeo, roofs[v])
  roof.scale.set(w + 0.48, w * (0.35 + v * 0.06), d + 0.58)
  roof.position.y = h + 0.23
  group.add(roof)
  block(group, ridge[v], 0, roof.position.y + roof.scale.y * 0.96, 0, 0.12, 0.1, d + 0.64)
  for (const sign of [-1, 1]) {
    const slope = Math.atan2(roof.scale.y, roof.scale.x / 2)
    const slantLength = Math.hypot(roof.scale.y, roof.scale.x / 2)
    for (const z of [-d * 0.37, 0, d * 0.37]) {
      const strip = block(group, thatchTrim[v], sign * roof.scale.x / 4, roof.position.y + roof.scale.y / 2, z,
        slantLength, 0.047, 0.067)
      strip.rotation.z = -sign * slope
    }
    block(group, thatchTrim[v], sign * roof.scale.x * 0.48, roof.position.y + 0.05, 0, 0.11, 0.1, d + 0.6)
  }
  block(group, door, 0.04, h * 0.4 + 0.17, d / 2 + 0.025, w * 0.25, h * 0.8, 0.06)
  for (const x of [-w * 0.46, w * 0.46]) block(group, timber, x, h / 2 + 0.16, d / 2, 0.13, h, 0.14)
  if (porch || tier) {
    for (const x of [-w * 0.38, w * 0.38]) block(group, timber, x, h / 2 + 0.16, d / 2 + 0.45, 0.15, h, 0.16)
    block(group, roofs[v], 0, h + 0.08, d / 2 + 0.37, w, 0.15, 0.95)
  }
  if (tier === 2) block(group, rock, w * 0.32, h + 0.43, -d * 0.12, 0.34, 0.94, 0.35)
}

export function model(b: Building) {
  const group = new T.Group()
  if (!b.level) {
    const width = buildings[b.kind].size * 1.32
    for (const x of [-width, width]) for (const z of [-width, width]) {
      block(group, timber, x, 0.31, z, 0.11, 0.62, 0.11)
      block(group, banner, x, 0.48, z, 0.36, 0.22, 0.047)
    }
    block(group, ochre, 0, 0.15, 0, 0.9, 0.3, 0.52)
    return group
  }
  const v = b.variant
  const tier = b.level > 16 ? 2 : b.level > 8 ? 1 : 0
  const contact = new T.Mesh(circle, shadow)
  contact.rotation.x = -Math.PI / 2
  contact.position.y = 0.018
  contact.scale.setScalar(b.kind === 'forum' ? 3.25 : 1.56)
  group.add(contact)
  switch (b.kind) {
    case 'forum':
      for (let i = 0; i < 3; i++) block(group, ivory, 0, 0.12 + i * 0.14, 1.25, 4.5 - i * 0.32, 0.24, 4.6 - i * 0.38)
      cabin(group, 3.3, 3.7, 1.78 + tier * 0.24, v, tier, true)
      block(group, timber, -1.65, 1.45, 2.5, 0.09, 2.9, 0.09)
      block(group, banner, -1.42, 2.28, 2.5, 0.49, 0.62, 0.06)
      block(group, ivory, -1.42, 2.22, 2.54, 0.22, 0.07, 0.025)
      block(group, ivory, 1.55, 0.45, 2.18, 0.55, 0.5, 0.55)
      block(group, ochre, 1.55, 0.71, 2.18, 0.37, 0.12, 0.38)
      break
    case 'house':
      cabin(group, 1.94 + tier * 0.25, 1.95, 1 + tier * 0.22, v, tier)
      group.rotation.y = [0, 0.14, -0.18][v]
      break
    case 'granary':
      cabin(group, 2.2, 1.62 + tier * 0.32, 1.18 + tier * 0.2, v, tier, true)
      block(group, ivory, 0, 0.21, 0.3, 2.48, 0.42, 2.34)
      break
    case 'farm':
      block(group, furrow, 0, 0.06, 0, 2.95, 0.1, 2.76)
      for (let i = 0; i < 6 + tier; i++) {
        const row = block(group, crops[(i + v) % 3], (i - 2.5 - tier / 2) * 0.34, 0.16, 0, 0.17, 0.14 + (i % 3) * 0.07, 2.38)
        row.rotation.y = v * 0.06
      }
      for (const x of [-1.4, 1.4]) {
        block(group, ochre, x, 0.14, 0, 0.08, 0.2, 2.85)
        for (const z of [-1.37, 0, 1.37]) block(group, timber, x, 0.2, z, 0.09, 0.4, 0.09)
      }
      break
    case 'sawmill':
      block(group, roofs[v], 0.43, 1.62 + tier * 0.17, -0.55, 1.72, 0.2, 1.3).rotation.z = 0.16
      for (const x of [-0.27, 1.13]) for (const z of [-1.03, 0.03])
        block(group, timber, x, 0.76 + tier * 0.085, z, 0.12, 1.52 + tier * 0.17, 0.12)
      for (let i = 0; i < 5 + tier; i++) {
        const log = block(group, i % 2 ? timber : ochre, -0.89 + (i % 3) * 0.29, 0.18 + Math.floor(i / 3) * 0.24, 0.4, 0.24, 0.24, 1.93)
        log.rotation.y = (v - 1) * 0.14
      }
      break
    case 'quarry':
      block(group, ivory, 0, 0.06, 0, 2.92, 0.11, 2.87)
      for (let i = 0; i < 9 + tier; i++) {
        const stone = new T.Mesh(stoneGeo, i % 3 ? rock : ivory)
        stone.position.set((-1 + i % 4 * 0.65) * 0.98, 0.26 + (i % 3) * 0.17, -0.81 + Math.floor(i / 4) * 0.77)
        stone.rotation.y = i + v
        group.add(stone)
      }
      break
    case 'wall':
      for (let i = 0; i < 9; i++) {
        const x = (i - 4) * 0.32
        const h = 1.14 + tier * 0.21 + (i % 3) * 0.1
        block(group, (i + v) % 3 ? timber : ochre, x, h / 2, 0, 0.28, h, 0.35)
        const tip = new T.Mesh(post, timber)
        tip.position.set(x, h + 0.1, 0)
        group.add(tip)
      }
      block(group, ochre, 0, 0.55, 0.13, 2.93, 0.16, 0.14)
      break
  }
  return group
}
