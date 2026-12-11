import * as T from 'three'
import { describe, expect, it } from 'vitest'
import { layout } from '../data/layout'
import { ostiaQuay } from './quay'
import { harbourCove, riverZ, waterLevel } from './river'
import { surface } from './terrain'

const port = layout.port[0]
/** Point on the port's pier axis (the model's pier runs towards its local -z), `d` units from the plot centre. */
const pier = (d: number): [number, number] => [port.x - Math.sin(port.rot) * d, port.z - Math.cos(port.rot) * d]

describe('puerto de Ostia', () => {
  it('el final del muelle y los barcos amarrados están en el agua, no en la arena', () => {
    // El modelo del puerto baja en escalones hasta ~6,4 u del centro; los barcos quedan entre 5 y 7 u, a ±2 u de ancho.
    for (const d of [6, 7, 8]) {
      const [x, z] = pier(d)
      expect(surface(x, z), `muelle a ${d} u`).toBeLessThan(waterLevel - 0.15)
    }
    const [bx, bz] = pier(6.2)
    for (const side of [-1, 1]) {
      const x = bx + Math.cos(port.rot) * 1.6 * side
      const z = bz - Math.sin(port.rot) * 1.6 * side
      expect(surface(x, z), `barco a un lado (${side})`).toBeLessThan(waterLevel - 0.1)
    }
  })
  it('la ensenada es local: el suelo de las casas y graneros de Ostia no cambia', () => {
    for (const kind of ['house', 'granary'] as const) for (const s of layout[kind].filter(s => s.district === 'ostia')) {
      expect(Math.hypot(s.x - harbourCove.x, s.z - harbourCove.z), `${kind} ${s.x},${s.z}`).toBeGreaterThan(harbourCove.outer + 1.5)
      expect(surface(s.x, s.z)).toBeGreaterThan(waterLevel + 0.2)
    }
    expect(surface(port.x, port.z)).toBeGreaterThan(waterLevel + 0.9) // el almacén sigue en tierra
  })
  it('el muelle de tablas sigue el terreno y acaba pasado el agua', () => {
    const top = surface(port.x, port.z)
    const box = new T.Box3().setFromObject(ostiaQuay(port.x, port.z, top, surface))
    const shore = port.x + 1.45
    const direction = riverZ(port.z) > shore ? 1 : -1
    const tip = direction > 0 ? box.max.x : box.min.x
    expect(surface(tip, port.z)).toBeLessThan(waterLevel - 0.1)
    // nunca queda enterrado: cada tablón va por encima del terreno que pisa
    const plank = new T.Box3().setFromObject(ostiaQuay(port.x, port.z, top, surface))
    expect(plank.max.y).toBeGreaterThan(waterLevel)
  })
})
