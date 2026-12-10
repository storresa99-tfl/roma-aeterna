// Ayudante de las pruebas: añade edificios ya terminados (en su primer solar libre) a un estado.
import type { BuildingKind } from '../data/buildings'
import { nextSlot, plotOf } from './city'
import type { State, Variant } from './types'

export function withBuildings(state: State, ...wanted: (BuildingKind | readonly [BuildingKind, number])[]): State {
  const next = structuredClone(state)
  for (const item of wanted) {
    const [kind, level] = typeof item === 'string' ? [item, 1] as const : item
    const slot = nextSlot(next, kind)
    if (!slot) throw new Error(`sin solar para ${kind}`)
    if (!next.districts.includes(slot.district)) next.districts.push(slot.district)
    next.buildings.push({ ...plotOf(slot), id: next.nextId++, kind, level, variant: (next.nextId % 3) as Variant })
  }
  return next
}
