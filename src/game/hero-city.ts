import { buildingText } from '../data/text'
import { regionName } from '../data/text-world'
import { startWaitingWorks } from './city'
import type { State } from './types'
import { claimRegion, type WorldState } from './world'

/** Acción puntual de Camilo. El coste ya se abonó al encargar la obra. */
export function rebuildCity(state: State): { state: State; message: string } {
  const b = state.works.find(order => state.buildings.some(item => item.id === order.building && item.kind !== 'forum'))
  if (!b) return { state, message: 'No hay obras ordinarias que acelerar.' }
  const building = state.buildings.find(item => item.id === b.building)!
  const next = {
    ...state,
    buildings: state.buildings.map(item => item.id === b.building ? { ...item, level: b.target } : item),
    works: state.works.filter(order => order !== b).map(order => ({ ...order })),
  }
  startWaitingWorks(next)
  return {
    state: next,
    message: `${buildingText[building.kind][0]} llega al nivel ${b.target}.`,
  }
}

/** Acción puntual de Aureliano. Una región que Roma nunca ha tenido queda fuera del efecto. */
export function restoreProvince(world: WorldState): { world: WorldState; message: string } {
  const region = world.lostProvinces?.findLast(id => world.regions[id].owner !== 'rome')
  return region
    ? { world: claimRegion(world, region), message: `${regionName(region)} vuelve a Roma.` }
    : { world, message: 'No hay provincias perdidas que recuperar.' }
}
