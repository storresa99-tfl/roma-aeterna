import { Kit } from './models/kit'
import { riverZ, waterLevel } from './river'

/** A small timber jetty tied to the terrain and water heights at Ostia. */
export function ostiaQuay(x: number, z: number, ground: number) {
  const shore = x + 1.45
  const end = riverZ(z) - 2
  const direction = end > shore ? 1 : -1
  const span = Math.abs(end - shore)
  const deck = waterLevel + 0.56
  const wood = 0x9b724f
  const kit = new Kit(() => 0.5)
  for (let i = 0; i < Math.ceil(span / 0.22); i++) {
    const along = i / Math.ceil(span / 0.22)
    const y = Math.max(deck, deck + (ground - deck) * (1 - along * 2))
    kit.box(shore + direction * span * along, y, z, 0.205, 0.13, 1.42, i % 3 ? wood : 0xab845d, { ao: 0.18 })
    if (i % 5 === 0) for (const side of [-1, 1]) {
      kit.cyl(shore + direction * span * along, waterLevel - 0.72, z + side * 0.58, 0.075, y - waterLevel + 1.0, 0x76513a, { sides: 5 })
    }
  }
  return kit.build()
}
