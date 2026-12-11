import { equipment, equipmentCost, equipmentIds, isEquipment, type EquipmentId } from '../data/armory'
import type { TechId } from '../data/techs'
import type { Stock } from '../data/rules'
import { sumMods, type Era, type UnitCategory } from './contracts'
import { canAfford, type ArmyState } from './army'

export type ArmoryFacts = { era: Era; smithy: number; known: readonly TechId[]; stock: Partial<Stock> }
type Status = 'built' | 'era' | 'smithy' | 'academy' | 'stock' | 'ready'
export function equipmentStatus(id: EquipmentId, owned: readonly EquipmentId[], facts: ArmoryFacts): Status {
  const item = equipment[id]
  if (owned.includes(id)) return 'built'
  if (facts.era < item.era) return 'era'
  if (facts.smithy < item.smithy) return 'smithy'
  if (!facts.known.includes(item.tech)) return 'academy'
  return canAfford(facts.stock, equipmentCost(id)) ? 'ready' : 'stock'
}

export function forge(slice: ArmyState, id: string, facts: ArmoryFacts) {
  if (!isEquipment(id) || equipmentStatus(id, slice.equipment ?? [], facts) !== 'ready') return undefined
  return { slice: { ...slice, equipment: [...(slice.equipment ?? []), id] }, cost: equipmentCost(id), title: equipment[id].title }
}

export function equipmentFor(category: UnitCategory, owned: readonly EquipmentId[]) {
  return equipmentIds.filter(id => owned.includes(id) && (equipment[id].applies as readonly UnitCategory[]).includes(category))
}

export const equipmentMods = (category: UnitCategory, owned: readonly EquipmentId[]) =>
  sumMods(...equipmentFor(category, owned).map(id => equipment[id].mods))
