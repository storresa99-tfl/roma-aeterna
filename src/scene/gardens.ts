import * as T from 'three'
import type { BuildingKind } from '../data/buildings'
import { areaDistance, districts } from '../data/districts'
import { nearestLanePoint } from '../data/lanes'
import { footprintOf, layout, slotAt } from '../data/layout'
import type { State } from '../game/types'
import { Kit } from './models/kit'
import { finish } from './models/materials'
import { type EraId, paletteFor } from './models/palette'
import { monuments } from './monuments'
import { perimeter } from './perimeter'
import { localRandom, surface } from './terrain'

type Style = 'pine' | 'cypress' | 'olive' | 'bank' | 'court'
type Site = { style: Style; x: number; z: number; scale: number; rot: number; radius: number }
type City = Pick<State, 'districts' | 'buildings'>

// Never consume simulation randomness. Keep the whole reserved plot clear, including
// secondary plots occupied in older saves and future monuments with elongated footprints.
export function gardenSites(state: City, era: EraId) {
  const reserved = (Object.keys(layout) as BuildingKind[]).map(kind => {
    const s = layout[kind][0]
    return { x: s.x, z: s.z, radius: footprintOf(kind, s) }
  })
  for (const b of state.buildings) {
    const s = slotAt(b.kind, b)
    if (s && s !== layout[b.kind][0]) reserved.push({ x: s.x, z: s.z, radius: footprintOf(b.kind, s) })
  }
  const wall = perimeter(state.districts)?.points ?? []
  const sites: Site[] = []
  function place(site: Site) {
    const { x, z, radius } = site
    const overlaps = (p: { x: number; z: number; radius: number }) => Math.hypot(x - p.x, z - p.z) < radius + p.radius + .32
    if (reserved.some(overlaps) || sites.some(overlaps) || nearestLanePoint(x, z).d < radius + 1.28) return
    if (wall.some(([a,b]) => Math.hypot(a-x, b-z) < 2.4 + radius)) return
    if (monuments.some(m => {
      const along = T.MathUtils.clamp((x-m.x)*Math.cos(m.rot) - (z-m.z)*Math.sin(m.rot), -m.half, m.half)
      return overlaps({ x: m.x + along*Math.cos(m.rot), z: m.z - along*Math.sin(m.rot), radius: m.radius + .6 })
    })) return
    if (surface(x,z) > .05) sites.push(site)
  }
  // Small blocks of dwellings are scenery only, like the landmarks. No click targets.
  if (era >= 1) {
    const plots = [...layout.house.slice(1), ...layout.granary.slice(1), ...layout.sawmill.slice(1)]
    for (const [i,s] of plots.entries()) {
      if (!state.districts.includes(s.district) || (era < 3 && i % 2)) continue
      place({ ...s, style: 'court', scale: .88 + (i % 3)*.06, radius: 1.68 })
    }
  }
  for (const [i,d] of districts.entries()) {
    if (!state.districts.includes(d.id)) continue
    const rng = localRandom(522 + 931*i)
    const start = sites.length
    const limit = i === 0 ? 64 : 27
    for (let j = 0; j < limit * 20 && sites.length-start < limit; j++) {
      const x = d.x + (rng()-.5)*(i === 0 ? 39 : 30)
      const z = d.z + (rng()-.5)*(i === 0 ? 39 : 30)
      if (areaDistance(d.area,x,z) > -1 || (Math.abs(x)<6.6 && z>-4 && z<9)) continue
      const choice = rng()
      const style = choice < .23 ? 'pine' : choice < .48 ? 'cypress' : choice < .71 ? 'olive' : 'bank'
      const scale = .68 + rng()*.53
      const radius = scale * ({ pine: 1.24, olive: .95, cypress: .68, bank: .52 })[style]
      place({ x,z,style,radius,scale,rot: rng()*Math.PI*2 })
    }
  }
  return sites
}

function prototypeFor(style: Style, era: EraId) {
  const k = new Kit(localRandom(481))
  if (style === 'court') {
    const p = paletteFor(era)
    for (const side of [-1,1]) {
      const h = side === 1 ? 1.18 : era >= 3 ? 1.92 : 1.48
      k.at(side*.64, -.12, side*.16, 0, () => {
        k.box(0,0,0,1.26,h,1.74,side === 1 ? 0xe7bd87 : p.walls[0])
        k.box(0,0,0,1.3,.34,1.8,p.plinth)
        k.box(0,h-.09,0,1.37,.1,1.88,p.timber)
        k.at(0,h,0,0,() => k.roof({ w:1.46, h:.38, d:1.96, colors:p.tiles, gable:p.walls[0] }))
        k.box(0,h-.13,0,1.34,.075,1.83,p.accent)
        k.box(-.25,.84,.9,.42,.056,.1,p.timber)
        k.box(.29,h-.54,.91,.32,.04,.12,p.stoneLight)
        k.cylZ(0,h+.38,0,.045,2,p.tiles[0],{ sides:5 })
        k.box(-.25,.1,.88,.34,.72,.05,p.door)
        for (const z of [-.47,.38]) {
          k.box(side*.64,h-.54,z,.04,.27,.25,0x42322a,{ mat:'window' })
          k.box(side*.65,h-.58,z,.09,.05,.38,p.stoneLight)
        }
        k.box(.29,h-.5,.88,.22,.21,.05,0x42322a,{ mat:'window' })
        k.box(.11,h-.5,.891,.13,.21,.04,0x546c5c)
        k.box(.47,h-.5,.891,.13,.21,.04,0x546c5c)
        k.box(.28,h-.54,-.88,.27,.25,.05,0x42322a,{ mat:'window' })
        k.ball(.39,.075,1.04,.28,.19,.26,0x769347)
      })
    }
  } else if (style === 'pine' || style === 'olive') {
    const pine = style === 'pine'
    const h = pine ? 2.4 : 1.05
    k.cyl(0,-.12,0,.125,h,0x75513b,{ sides: 6, taper:.53 })
    for (let j=0; j<4; j++) k.at(0,h*.56,0,j*1.63,() => {
      const r = pine ? .71 : .56
      k.cyl(0,0,0,.066,h*.38+.21,0x83573d,{ rz: -.57, taper:.56, sides: 4 })
      k.ball(r*.78,h*.34+j*.06-.24,0,r,.36,r*.89,pine ? 0x346342 : 0x617747,{ao:.38})
      k.ball(r*.83,h*.34+j*.06+.05,0,r*.86,.31,r*.81,pine ? 0x639246 : 0x97ac67)
    })
    k.ball(0,h+.29,0,.68,.34,.63,pine ? 0x80a445 : 0xafba73)
  } else if (style === 'cypress') {
    for (const side of [-1,1]) {
      const h = side === 1 ? 2.1 : 3.28
      k.cyl(side*.34,-.1,0,.078,.86,0x77583e,{ sides: 5 })
      k.ball(side*.34,.32,0,.36,h*.34,.34,0x24503e)
      k.cone(side*.34,h*.37,0,.359,h*.66,0x396b40,{ sides: 8 })
    }
  }
  if (style !== 'court') {
    k.ball(-.19,-.08,0,.42,.26,.38,0x618040)
    k.ball(.25,-.08,.14,.38,.2,.29,0x89a43e)
    if (style === 'bank') for (let j=0;j<4;j++) k.ball(.19*j-.34,.28+.06*Math.sin(j*3),.15,.075,.08,.08,j%2 ? 0xe5b33f : 0xffecb4)
  }
  return k.build()
}

export function gardens(state: City, era: EraId) {
  const group = new T.Group()
  const sites = gardenSites(state, era)
  const pose = new T.Object3D()
  for (const style of new Set(sites.map(p=>p.style))) {
    const subset = sites.filter(p=>p.style===style)
    for (const part of prototypeFor(style,era).children) {
      if (!(part instanceof T.Mesh)) continue
      const mesh = new T.InstancedMesh(part.geometry,part.material,subset.length)
      mesh.castShadow = mesh.receiveShadow = true
      subset.forEach(({x,z,scale,rot},i) => {
        pose.position.set(x,surface(x,z),z)
        pose.rotation.y = rot
        pose.scale.set(scale,style === 'court' ? scale*(1+(i%3)*.14) : scale,scale)
        pose.updateMatrix()
        mesh.setMatrixAt(i,pose.matrix)
        mesh.setColorAt(i,new T.Color().setRGB(.83+.06*(i%6),.86+.044*(i%6),.87+.03*(i%5)))
      })
      mesh.userData.fine = style === 'bank'
      group.add(mesh)
    }
  }
  return group
}

// Soft pools of oil-lamp light on the ground, one draw for all doorsteps.
const lamp = new T.ShaderMaterial({
  uniforms: { uNight: finish.uNight }, transparent:true, depthWrite:false, blending:T.AdditiveBlending,
  vertexShader: `
    varying vec2 vOffset;
    void main() {
      vOffset = uv*2.-1.;
      gl_Position = projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
    }`,
  fragmentShader: `
    varying vec2 vOffset;
    uniform float uNight;
    void main() {
      float r = max(0.,1.-length(vOffset));
      gl_FragColor = vec4(1.,.51,.115,(r*r*.6 + pow(r,15.)*.42)*uNight);
    }`,
})
export function doorLights(state: City) {
  const doors = state.buildings.filter(b=>b.level>0 && b.kind!=='wall')
  const group = new T.Group()
  const mesh = new T.InstancedMesh(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),lamp,doors.length)
  const k = new Kit(localRandom(825))
  k.cyl(0,-.08,0,.17,.35,0x806044,{ taper:.69, sides:6 })
  k.cyl(0,.27,0,.118,.15,0xc68036,{ taper:1.55, sides:8 })
  k.cone(0,.42,0,.124,.34,0xfc923e,{ mat:'window' })
  const braziers = (k.build().children as T.Mesh[]).map(part =>
    new T.InstancedMesh(part.geometry,part.material,doors.length))
  group.add(mesh,...braziers)
  const pose = new T.Object3D()
  doors.forEach((b,i)=>{
    const s = slotAt(b.kind,b) ?? {...b,rot:0}
    const r = footprintOf(b.kind,s)
    const x = s.x+Math.sin(s.rot)*r*.94+Math.cos(s.rot)*.55
    const z = s.z+Math.cos(s.rot)*r*.94-Math.sin(s.rot)*.55
    pose.position.set(x,surface(x,z)+.22,z)
    pose.scale.setScalar(r*2.15)
    pose.updateMatrix()
    mesh.setMatrixAt(i,pose.matrix)
    pose.position.y -= .06
    pose.scale.setScalar(1)
    pose.updateMatrix()
    for (const brazier of braziers) brazier.setMatrixAt(i,pose.matrix)
  })
  mesh.renderOrder = 3
  return group
}
