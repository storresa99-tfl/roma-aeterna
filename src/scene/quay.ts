import { Kit } from './models/kit'
import { riverZ, waterLevel } from './river'

/**
 * A small timber jetty from the shore of Ostia out over the water. It rides just above the ground and ends
 * a little past the waterline (`surfaceAt` gives the terrain height; without it the old fixed-length jetty is used).
 */
export function ostiaQuay(x: number, z: number, ground: number, surfaceAt?: (x: number, z: number) => number) {
  const shore = x + 1.45
  const direction = riverZ(z) > shore ? 1 : -1
  let end = riverZ(z) - 2
  if (surfaceAt) {
    // First point towards the river where the ground is under water, plus a few planks over it.
    let wet = shore
    while (Math.abs(wet - shore) < 14 && surfaceAt(wet, z) > waterLevel - 0.12) wet += direction * 0.25
    end = wet + direction * 1.1
  }
  const span = Math.abs(end - shore)
  const deck = waterLevel + 0.56
  const wood = 0x9b724f
  const kit = new Kit(() => 0.5)
  const planks = Math.ceil(span / 0.22)
  for (let i = 0; i < planks; i++) {
    const along = i / planks
    const px = shore + direction * span * along
    const land = surfaceAt ? surfaceAt(px, z) : ground + (deck - ground) * Math.min(1, along * 2)
    const y = Math.max(deck, land + 0.1)
    kit.box(px, y, z, 0.205, 0.13, 1.42, i % 3 ? wood : 0xab845d, { ao: 0.18 })
    if (i % 5 === 0) for (const side of [-1, 1]) {
      kit.cyl(px, waterLevel - 0.72, z + side * 0.58, 0.075, y - waterLevel + 1.0, 0x76513a, { sides: 5 })
    }
  }
  return kit.build()
}
