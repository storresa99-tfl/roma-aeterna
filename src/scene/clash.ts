import * as T from 'three'
import {density,highQuality} from '../ui/pixels'
import {powerSaver} from '../ui/settings-power'
import { humanParts } from './models/actors'

/** One short battle scene. The caller owns its lifetime and can keep the painted fallback. */
export function mountClash(host: HTMLElement, won: boolean, start: number, duration: number) {
  const width = host.clientWidth, height = host.clientHeight
  if (!width || !height || performance.now() - start > 1200) return
  const renderer = new T.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' })
  renderer.setPixelRatio(powerSaver.get()?1:density(width,height,window.devicePixelRatio,highQuality(),2))
  renderer.setSize(width, height)
  renderer.domElement.className = 'clash-diorama'
  renderer.domElement.setAttribute('aria-hidden', 'true')
  const scene = new T.Scene()
  const aspect = width / height
  const frame = Math.max(2.34, 5.08 / aspect)
  const camera = new T.OrthographicCamera(-aspect * frame, aspect * frame, frame, -frame, 0.1, 50)
  camera.position.set(1.6, 6.5, 11)
  camera.lookAt(0, 0.65, 0)
  scene.add(new T.HemisphereLight(0xfff1de, 0xaf9392, 2.08))
  const sun = new T.DirectionalLight(0xffedcd, 3.1)
  sun.position.set(-5, 6, 8)
  const rim = new T.DirectionalLight(0xffdb9c, 1.15)
  rim.position.set(3, 4, -6)
  scene.add(sun, rim)
  const people = humanParts()
  const wood = new T.MeshLambertMaterial({ color: 0x685039 })
  const pole = new T.CylinderGeometry(.026,.043,2.1,6)
  const banner = new T.PlaneGeometry(.76,.52,16,6).translate(.38,0,0)
  const clothColors = new T.BufferAttribute(new Float32Array(banner.attributes.position.count * 3),3)
  for (let i=0;i<clothColors.count;i++) {
    const u = banner.attributes.uv.getX(i), v = banner.attributes.uv.getY(i)
    const diamond = Math.abs(u-.5)*1.5 + Math.abs(v-.5)
    clothColors.setXYZ(i, u===0 || u===1 || v===0 || v===1 || diamond<.29 ? 1 : 0,0,0)
  }
  banner.setAttribute('color',clothColors)
  const shade = new T.CircleGeometry(1,12).rotateX(-Math.PI/2)
  const shadow = new T.MeshBasicMaterial({ color:0x391f2c, opacity:.3, transparent:true, depthWrite:false })
  const geometries = new Set([...Object.values(people), pole, banner, shade])
  const materials: T.Material[] = [wood,shadow]
  const parts = [people.torsoShort, people.head, people.soldier, people.leg, people.leg, people.arm, people.arm, shade]
  const armies = [0xa3262a, 0x36536a].map((color,team) => {
    const group = new T.Group()
    const tunic = new T.MeshLambertMaterial({ color, vertexColors: true })
    const figure = new T.MeshLambertMaterial({ vertexColors: true })
    const flag = new T.MeshLambertMaterial({ vertexColors:true,side:T.DoubleSide })
    const silk = banner.clone()
    const base = new T.Color(color), gold = new T.Color(0xffcd6b)
    for (let i=0;i<clothColors.count;i++) {
      const c = clothColors.getX(i) ? gold : base
      silk.attributes.color.setXYZ(i,c.r,c.g,c.b)
    }
    geometries.add(silk)
    materials.push(tunic, figure, flag)
    const meshes = parts.map((geometry, index) => {
      if (team && index===2) {
        geometry = geometry.clone()
        geometries.add(geometry)
        const tint = geometry.attributes.color
        for (let i=0;i<tint.count;i++) {
          if (tint.getX(i)>tint.getY(i)*5) tint.setXYZ(i,base.r,base.g,base.b)
        }
      }
      const mesh = new T.InstancedMesh(geometry, index === 0 ? tunic : geometry===shade ? shadow : figure, 21)
      mesh.frustumCulled = false
      group.add(mesh)
      return mesh
    })
    const mast = new T.Mesh(pole, wood)
    mast.position.set(team ? .84 : -.84,1.05,-.38)
    const cloth = new T.Mesh(silk, flag)
    cloth.position.set(mast.position.x,1.74,mast.position.z)
    group.add(mast, cloth)
    scene.add(group)
    return { group, meshes, cloth }
  })
  const dustGeometry = new T.BufferGeometry()
  const points = new Float32Array(60 * 3)
  const pointAttr = new T.BufferAttribute(points, 3)
  dustGeometry.setAttribute('position', pointAttr)
  geometries.add(dustGeometry)
  const dustInk = new T.PointsMaterial({ size: 0.085, color: 0xdab278, opacity: 0, depthWrite: false, transparent: true })
  materials.push(dustInk)
  const dust = new T.Points(dustGeometry, dustInk)
  dust.frustumCulled = false
  scene.add(dust)
  const matrix = new T.Object3D()
  let raf = 0
  let disposed = false
  const dispose = () => {
    if (disposed) return
    disposed = true
    cancelAnimationFrame(raf)
    for (const army of armies) army.meshes.forEach(mesh => mesh.dispose())
    geometries.forEach(geometry => geometry.dispose())
    materials.forEach(material => material.dispose())
    renderer.dispose()
    renderer.forceContextLoss()
    renderer.domElement.remove()
    host.classList.remove('has-diorama')
  }
  const draw = (now: number) => {
    const time = Math.min(now - start, duration)
    const charge = T.MathUtils.smoothstep(time, 720, 2050)
    const retreat = T.MathUtils.smoothstep(time, 2800, 4150)
    const melee = T.MathUtils.smoothstep(time, 1720, 2350) * (1 - retreat)
    armies.forEach(({ group, meshes, cloth }, team) => {
      const direction = team === 0 ? -1 : 1
      const loser = team === (won ? 1 : 0)
      group.position.x = direction * (2.68 - charge * 2.37 + retreat * (loser ? 2.63 : -.92))
      cloth.rotation.y = team ? 0 : Math.PI
      const wave = cloth.geometry.attributes.position
      for (let j=0;j<wave.count;j++) {
        const u = cloth.geometry.attributes.uv.getX(j)
        wave.setZ(j,u*.133*Math.sin(8*u-time/134+team))
        wave.setY(j,banner.attributes.position.getY(j)+u*(.044*Math.sin(7*u-time/151)-.083))
      }
      wave.needsUpdate = true
      cloth.geometry.computeVertexNormals()
      const facing = direction * (loser ? -1 + retreat * 2 : -1) * Math.PI / 2
      for (let i = 0; i < 21; i++) {
        const row = Math.floor(i / 7)
        const z = (i % 7 - 3) * .59 + Math.sin(i*37)*.043
        const stride = Math.sin(time / 81 + i * .64)
        const bias = Math.cos(time / 103 + i * 1.3) * melee
        const x = direction * (row*.61 + bias*.09 + Math.sin(i*22.4)*.045)
        const size = 1.17+.083*Math.cos(i*25.8)
        const bounce = .034*Math.abs(stride)
        meshes.forEach((mesh, limb) => {
          const leg = limb === 3 || limb === 4
          const arm = limb === 5 || limb === 6
          const side = limb%2 ? 1 : -1
          const offset = arm ? .128*side : leg ? .058*side : 0
          const y = arm ? .45 : leg ? .215 : 0
          matrix.position.set(x+Math.cos(facing)*offset*size, bounce+y*size, z-Math.sin(facing)*offset*size)
          const swing = leg ? side*stride*.44 : arm ? -.87+side*stride*.24 : bias*.12
          matrix.rotation.set(swing,facing,0,'YXZ')
          matrix.scale.setScalar(size)
          if (limb===7) {
            matrix.rotation.set(0,.52,0)
            matrix.position.set(x+.086,0,z-.08)
            matrix.scale.set(.32,1,.185)
          }
          matrix.updateMatrix()
          mesh.setMatrixAt(i, matrix.matrix)
        })
      }
      meshes.forEach(mesh => { mesh.instanceMatrix.needsUpdate = true })
    })
    dustInk.opacity = melee * 0.35
    for (let i = 0; i < 60; i++) {
      const rise = (time / 650 + i * 0.172) % 1
      points.set([Math.sin(i * 3.9) * (0.25 + rise), rise * 0.68, Math.cos(i * 7.3) * 1.7], i * 3)
    }
    pointAttr.needsUpdate = true
    renderer.render(scene, camera)
    if (renderer.getContext().isContextLost()) { dispose(); return }
    if (time < duration) raf = requestAnimationFrame(draw)
  }
  try {
    draw(performance.now())
    if (disposed) return
    host.append(renderer.domElement)
    host.classList.add('has-diorama')
    return dispose
  } catch {
    dispose()
    return
  }
}
