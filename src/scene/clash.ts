import * as T from 'three'
import { humanParts } from './models/actors'

/** One short battle scene. The caller owns its lifetime and can keep the painted fallback. */
export function mountClash(host: HTMLElement, won: boolean, start: number, duration: number) {
  const width = host.clientWidth, height = host.clientHeight
  if (!width || !height || performance.now() - start > 1200) return
  const renderer = new T.WebGLRenderer({ alpha: true, antialias: false, powerPreference: 'low-power' })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.4))
  renderer.setSize(width, height)
  renderer.domElement.className = 'clash-diorama'
  renderer.domElement.setAttribute('aria-hidden', 'true')
  const scene = new T.Scene()
  const aspect = width / height
  const frame = Math.max(4.4, 4.7 / aspect)
  const camera = new T.OrthographicCamera(-aspect * frame, aspect * frame, frame, -frame, 0.1, 50)
  camera.position.set(1, 7, 11)
  camera.lookAt(0, 0.5, 0)
  scene.add(new T.HemisphereLight(0xffeed0, 0x806848, 2.3))
  const sun = new T.DirectionalLight(0xffe6c6, 2.1)
  sun.position.set(-5, 6, 8)
  scene.add(sun)
  const people = humanParts()
  const wood = new T.MeshLambertMaterial({ color: 0x685039 })
  const pole = new T.CylinderGeometry(0.026, 0.035, 1.8, 5)
  const banner = new T.PlaneGeometry(0.56, 0.43)
  const geometries = new Set([...Object.values(people), pole, banner])
  const materials: T.Material[] = [wood]
  const parts = [people.torsoShort, people.head, people.soldier, people.leg]
  const armies = [0xa64a3b, 0x546c5c].map(color => {
    const group = new T.Group()
    const tunic = new T.MeshLambertMaterial({ color, vertexColors: true })
    const figure = new T.MeshLambertMaterial({ vertexColors: true })
    const flag = new T.MeshLambertMaterial({ color, side: T.DoubleSide })
    materials.push(tunic, figure, flag)
    const meshes = [...parts, people.leg].map((geometry, index) => {
      const mesh = new T.InstancedMesh(geometry, index === 0 ? tunic : figure, 21)
      mesh.frustumCulled = false
      group.add(mesh)
      return mesh
    })
    const mast = new T.Mesh(pole, wood)
    mast.position.y = 0.9
    const cloth = new T.Mesh(banner, flag)
    cloth.position.set(-0.3, 1.55, 0)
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
      group.position.x = direction * (3.15 - charge * 2.72 + retreat * (loser ? 2.9 : -0.75))
      cloth.rotation.y = Math.sin(time / 170) * 0.35
      for (let i = 0; i < 21; i++) {
        const row = Math.floor(i / 7)
        const z = (i % 7 - 3) * 0.48
        const stride = Math.sin(time / 69 + i * 0.64)
        const bias = Math.cos(time / 86 + i * 1.3) * melee
        meshes.forEach((mesh, limb) => {
          matrix.position.set(direction * (row * 0.61 + bias * 0.11) + (limb > 2 ? (limb === 3 ? 1 : -1) * stride * 0.075 : 0),
            limb > 2 ? 0.21 + Math.max(0, stride * 0.02) : Math.max(0, stride * 0.04), z + (limb > 2 ? (limb === 3 ? 0.062 : -0.062) : 0))
          matrix.rotation.set(limb > 2 ? stride * (limb === 3 ? 0.38 : -0.38) : bias * 0.1, direction * (loser ? -1 + retreat * 2 : -1) * Math.PI / 2, 0)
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
