// Orbit camera for the city: a target on the ground, a yaw, a pitch and a distance.
//  - Touch: one finger pans the ground (it follows the finger 1:1), two fingers pinch to zoom and twist to rotate.
//  - The limits are soft: dragging past the edge meets growing resistance and the view eases back on release.
//  - Release keeps a little inertia; `flyTo` and `peek` move the camera smoothly (and any gesture cancels them).
// It only holds numbers (no Three.js objects), so it can be tested without WebGL.

export type View = { x: number; y: number; z: number; distance: number; yaw: number; pitch: number }
export type Bounds = { minX: number; maxX: number; minZ: number; maxZ: number }

export const fov = 42
export const zoomRange = { min: 12, max: 88 }
export const pitchRange = { min: 0.53, max: 1.43 }
const tanHalf = Math.tan(fov * Math.PI / 360)
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2)
const wrap = (a: number) => { a = (a + Math.PI) % (Math.PI * 2); return (a < 0 ? a + Math.PI * 2 : a) - Math.PI }

type Tween = { from: View; to: View; t: number; duration: number; hold: number; back?: View; stage: 'in' | 'hold' | 'out' }

export class CameraRig {
  x = 0
  y = 0
  z = 0
  yaw = 1
  pitch = 0.77
  distance = 38
  bounds: Bounds = { minX: -30, maxX: 30, minZ: -22, maxZ: 28 }
  /** Height of the target above the ground it looks at: the camera aims this far under the terrain surface. */
  sink = 1.25
  /** Terrain height at a point; the target height follows it while the view moves. */
  groundAt?: (x: number, z: number) => number
  private vx = 0
  private vz = 0
  /** True while a finger or button holds the view: the soft limits do not pull it back yet. */
  holding = false
  private tween?: Tween

  view(): View { return { x: this.x, y: this.y, z: this.z, distance: this.distance, yaw: this.yaw, pitch: this.pitch } }
  set(view: Partial<View>) {
    this.x = view.x ?? this.x
    this.y = view.y ?? this.y
    this.z = view.z ?? this.z
    this.distance = view.distance ?? this.distance
    this.yaw = view.yaw ?? this.yaw
    this.pitch = view.pitch ?? this.pitch
    this.vx = this.vz = 0
  }
  /** Distance used for framing: narrow (portrait) screens pull back so the width still fits. */
  framed(aspect: number) { return this.distance * Math.max(1, 0.82 / aspect) }
  /** World units covered by one screen pixel at the target, across the screen. */
  unitsPerPixel(height: number, aspect: number) { return 2 * this.framed(aspect) * tanHalf / Math.max(1, height) }

  /** Resistance when moving further outside the limits (`value` before the move, `delta` the intended move). */
  private soft(value: number, delta: number, min: number, max: number) {
    const over = value < min ? min - value : value > max ? value - max : 0
    const outward = (value < min && delta < 0) || (value > max && delta > 0)
    if (outward) delta /= 1 + over * 2.2
    return value + delta
  }
  /** Drags the ground under the finger by (dx, dy) screen pixels. Returns the ground velocity step (for inertia). */
  panPixels(dx: number, dy: number, height: number, aspect: number) {
    this.interrupt()
    const s = this.unitsPerPixel(height, aspect)
    const fore = 1 / Math.max(0.55, Math.sin(this.pitch))
    const wx = (-dx * Math.cos(this.yaw) - dy * fore * Math.sin(this.yaw)) * s
    const wz = (dx * Math.sin(this.yaw) - dy * fore * Math.cos(this.yaw)) * s
    this.x = this.soft(this.x, wx, this.bounds.minX, this.bounds.maxX)
    this.z = this.soft(this.z, wz, this.bounds.minZ, this.bounds.maxZ)
    return { x: wx, z: wz }
  }
  /** Gives the view a push (world units per second) that fades out: used when a finger is lifted while moving. */
  fling(vx: number, vz: number) {
    const speed = Math.hypot(vx, vz)
    const cap = 70
    const k = speed > cap ? cap / speed : 1
    this.vx = vx * k
    this.vz = vz * k
  }
  zoomBy(ratio: number) {
    this.interrupt()
    const log = Math.log(this.distance)
    const lo = Math.log(zoomRange.min)
    const hi = Math.log(zoomRange.max)
    const next = this.soft(log, Math.log(ratio), lo, hi)
    this.distance = Math.exp(Math.min(hi + 0.25, Math.max(lo - 0.25, next)))
  }
  rotate(dYaw: number, dPitch = 0) {
    this.interrupt()
    this.yaw = wrap(this.yaw + dYaw)
    this.pitch = Math.min(pitchRange.max, Math.max(pitchRange.min, this.pitch + dPitch))
  }
  /** A gesture (or any manual control) takes over: stops inertia, flights and the return of a peek. */
  interrupt() {
    this.tween = undefined
    this.vx = this.vz = 0
  }
  get flying() { return !!this.tween }

  private goal(from: View, to: Partial<View>): View {
    const x = to.x ?? from.x
    const z = to.z ?? from.z
    const y = to.y ?? (this.groundAt ? this.groundAt(x, z) - this.sink : from.y)
    return { ...from, ...to, x, y, z, yaw: from.yaw + wrap((to.yaw ?? from.yaw) - from.yaw) }
  }
  flyTo(to: Partial<View>, duration = 0.7) {
    const from = this.view()
    const goal = this.goal(from, to)
    this.vx = this.vz = 0
    this.tween = { from, to: goal, t: 0, duration, hold: 0, stage: 'out' }
  }
  /** Flies to `to`, rests there for `hold` seconds and returns to the view it left (unless a gesture interrupts). */
  peek(to: Partial<View>, duration = 0.8, hold = 1.3) {
    const from = this.view()
    const goal = this.goal(from, to)
    this.vx = this.vz = 0
    this.tween = { from, to: goal, t: 0, duration, hold, back: from, stage: 'in' }
  }

  /** Advances inertia, flights and the pull back inside the limits. Returns true while the view is still changing. */
  step(dt: number) {
    dt = Math.min(0.1, Math.max(0, dt))
    let moving = false
    const tw = this.tween
    if (tw) {
      moving = true
      tw.t += dt
      if (tw.stage === 'hold') {
        if (tw.t >= tw.hold) {
          tw.stage = 'out'
          tw.t = 0
          tw.from = this.view()
          tw.to = tw.back!
          tw.back = undefined
        }
      } else {
        const k = ease(Math.min(1, tw.t / tw.duration))
        const mix = (a: number, b: number) => a + (b - a) * k
        this.x = mix(tw.from.x, tw.to.x)
        this.y = mix(tw.from.y, tw.to.y)
        this.z = mix(tw.from.z, tw.to.z)
        this.distance = mix(tw.from.distance, tw.to.distance)
        this.yaw = mix(tw.from.yaw, tw.to.yaw)
        this.pitch = mix(tw.from.pitch, tw.to.pitch)
        if (tw.t >= tw.duration) {
          if (tw.stage === 'in' && tw.hold > 0) { tw.stage = 'hold'; tw.t = 0 } else this.tween = undefined
        }
      }
      return moving
    }
    if (this.groundAt) {
      const goal = this.groundAt(this.x, this.z) - this.sink
      if (Math.abs(goal - this.y) > 0.005) {
        this.y += (goal - this.y) * (1 - Math.exp(-dt * 5))
        moving = true
      }
    }
    if (!this.holding) {
      if (Math.abs(this.vx) > 0.05 || Math.abs(this.vz) > 0.05) {
        moving = true
        this.x = this.soft(this.x, this.vx * dt, this.bounds.minX, this.bounds.maxX)
        this.z = this.soft(this.z, this.vz * dt, this.bounds.minZ, this.bounds.maxZ)
        const decay = Math.exp(-dt * 4.2)
        this.vx *= decay
        this.vz *= decay
      } else this.vx = this.vz = 0
      // ease back inside the limits
      const b = this.bounds
      const cx = Math.min(b.maxX, Math.max(b.minX, this.x))
      const cz = Math.min(b.maxZ, Math.max(b.minZ, this.z))
      const pull = 1 - Math.exp(-dt * 9)
      if (Math.abs(cx - this.x) > 0.004 || Math.abs(cz - this.z) > 0.004) {
        this.x += (cx - this.x) * pull
        this.z += (cz - this.z) * pull
        this.vx = this.vz = 0
        moving = true
      }
      const d = Math.min(zoomRange.max, Math.max(zoomRange.min, this.distance))
      if (Math.abs(Math.log(d / this.distance)) > 0.002) {
        this.distance = Math.exp(Math.log(this.distance) + (Math.log(d) - Math.log(this.distance)) * pull)
        moving = true
      }
    }
    return moving
  }
}

/** Camera target and distance that frame a world position with this much air around it. */
export const viewOf = (x: number, z: number, distance: number): Partial<View> => ({ x, z, distance })
