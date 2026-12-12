import * as T from 'three'
import type { CityWeather } from './signals'

/** One instanced draw call, without textures or a second animation loop. */
export function createPrecipitation(scene: T.Scene) {
  const count = 196
  const material = new T.MeshBasicMaterial({ color: 0xe9e9dc, depthWrite: false, transparent: true, opacity: 0.6 })
  const flakes = new T.InstancedMesh(new T.PlaneGeometry(1, 1), material, count)
  flakes.visible = false
  flakes.frustumCulled = false
  scene.add(flakes)
  const handle = new T.Object3D()
  let type: CityWeather = 'clear'
  const sample = (value: number) => value - Math.floor(value)
  const set = (next: CityWeather) => {
    type = next
    material.opacity = next === 'snow' ? 0.81 : 0.38
    material.color.setHex(next === 'snow' ? 0xf6f1e8 : 0xc5d4d5)
  }
  return {
    set,
    update(time: number, camera: T.Camera, enabled: boolean) {
      flakes.visible = enabled && type !== 'clear'
      if (!flakes.visible) return
      const snow = type === 'snow'
      for (let i = 0; i < count; i++) {
        const height = sample(i * 0.75487766 - time * (snow ? .108 + .065 * sample(i*.89) : .93 + .25 * sample(i*.89)))
        handle.position.set((sample(i * 0.61803399) - 0.5) * 28 + (snow ? Math.sin(time*.82 + i) * .79 : -height*3.4),
          height * 24 - 12, -9 - sample(i * 0.56984029) * 29)
        handle.position.applyQuaternion(camera.quaternion).add(camera.position)
        handle.quaternion.copy(camera.quaternion)
        handle.rotateZ(snow ? Math.sin(i + time) : 0.14)
        const size = 0.045 + sample(i * 0.347) * 0.05
        handle.scale.set(snow ? size : size * 0.35, snow ? size : size * 6, 1)
        handle.updateMatrix()
        flakes.setMatrixAt(i, handle.matrix)
      }
      flakes.instanceMatrix.needsUpdate = true
    },
  }
}
