import { describe, expect, it } from 'vitest'
import { CameraRig, zoomRange } from './camera-rig'

const rig = () => {
  const r = new CameraRig()
  r.set({ x: 0, z: 0, y: 0, distance: 38, yaw: 0, pitch: 0.77 })
  r.bounds = { minX: -20, maxX: 20, minZ: -20, maxZ: 20 }
  return r
}
const settle = (r: CameraRig, seconds = 3) => { for (let t = 0; t < seconds; t += 1 / 60) r.step(1 / 60) }

describe('camera rig', () => {
  it('one finger drags the ground along with it (1:1 at the target)', () => {
    const r = rig()
    const per = r.unitsPerPixel(700, 0.5)
    r.panPixels(100, 0, 700, 0.5)
    // yaw 0: screen right = world +x, so dragging right moves the target left by the same ground distance
    expect(r.x).toBeCloseTo(-100 * per, 5)
    expect(r.z).toBeCloseTo(0, 5)
    r.panPixels(0, 50, 700, 0.5)
    expect(r.z).toBeLessThan(0)
  })
  it('limits are soft: dragging past an edge meets resistance and the view eases back on release', () => {
    const r = rig()
    r.holding = true
    for (let i = 0; i < 40; i++) r.panPixels(-40, 0, 700, 0.5) // keeps pulling towards +x
    expect(r.x).toBeGreaterThan(20)
    const over = r.x - 20
    expect(over).toBeLessThan(9) // resisted, not a hard wall nor unbounded
    r.holding = false
    settle(r)
    expect(r.x).toBeLessThanOrEqual(20.01)
    expect(r.x).toBeGreaterThan(19.9)
  })
  it('a fling keeps momentum that fades out and stays inside the limits', () => {
    const r = rig()
    r.fling(30, 0)
    const moving: boolean[] = []
    for (let i = 0; i < 400; i++) moving.push(r.step(1 / 60))
    expect(r.x).toBeGreaterThan(1)
    expect(r.x).toBeLessThanOrEqual(20.01)
    expect(moving[moving.length - 1]).toBe(false)
  })
  it('zoom is soft at both ends and settles back into the range', () => {
    const r = rig()
    r.holding = true
    for (let i = 0; i < 30; i++) r.zoomBy(0.8)
    expect(r.distance).toBeLessThan(zoomRange.min)
    expect(r.distance).toBeGreaterThan(zoomRange.min * 0.75)
    r.holding = false
    settle(r)
    expect(r.distance).toBeGreaterThanOrEqual(zoomRange.min - 0.05)
  })
  it('flyTo reaches its destination by the shortest way round and a gesture cancels it', () => {
    const r = rig()
    r.set({ yaw: 3 })
    r.flyTo({ x: 10, z: -5, yaw: -3, distance: 24 }, 0.5)
    expect(r.flying).toBe(true)
    settle(r, 0.7)
    expect(r.flying).toBe(false)
    expect(r.x).toBeCloseTo(10, 3)
    expect(r.z).toBeCloseTo(-5, 3)
    expect(r.distance).toBeCloseTo(24, 3)
    expect(Math.cos(r.yaw)).toBeCloseTo(Math.cos(-3), 3)
    r.flyTo({ x: -10 }, 1)
    r.panPixels(1, 1, 700, 0.5)
    expect(r.flying).toBe(false)
  })
  it('peek goes there, rests and comes back to the view it left', () => {
    const r = rig()
    r.set({ x: 4, z: 2 })
    const home = r.view()
    r.peek({ x: -12, z: 9, distance: 20 }, 0.5, 0.6)
    settle(r, 0.55)
    expect(r.x).toBeCloseTo(-12, 1)
    settle(r, 0.4) // resting
    expect(r.x).toBeCloseTo(-12, 1)
    settle(r, 1.2)
    expect(r.flying).toBe(false)
    expect(r.x).toBeCloseTo(home.x, 2)
    expect(r.z).toBeCloseTo(home.z, 2)
    expect(r.distance).toBeCloseTo(home.distance, 2)
  })
  it('the target height follows the ground while the view moves', () => {
    const r = rig()
    r.groundAt = (x: number) => 2 + x * 0.1
    r.x = 10
    settle(r)
    expect(r.y).toBeCloseTo(3 - r.sink, 2)
  })
})
