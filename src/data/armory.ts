import type { Era, Mods, UnitCategory } from '../game/contracts'
import type { Resource, Stock } from './rules'
import type { TechId } from './techs'

type Upgrade = {
  title: string; era: Era; smithy: number; tech: TechId; applies: readonly UnitCategory[]
  cost: Partial<Record<Resource, number>>; mods: Mods
}
const melee = ['infantry', 'cavalry'] as const
// Asignación por épocas y equipo [VALIDAR]. Los valores representan costes del juego.
export const equipment = {
  heavyPilum: { title: 'Pilum pesado', era: 1, smithy: 1, tech: 'pilum', applies: ['infantry'], cost: { iron: 35, coins: 90 }, mods: { 'attack.infantry': 0.06 } },
  hispanicGladius: { title: 'Gladio hispano', era: 2, smithy: 2, tech: 'gladiusHispaniensis', applies: ['infantry'], cost: { iron: 60, coins: 190 }, mods: { 'attack.infantry': 0.08 } },
  chainmail: { title: 'Cota de malla', era: 2, smithy: 3, tech: 'manipularLegion', applies: melee, cost: { iron: 90, coins: 270 }, mods: { defense: 0.06 } },
  segmentedArmor: { title: 'Loriga segmentada', era: 4, smithy: 5, tech: 'castraPermanentia', applies: ['infantry'], cost: { iron: 180, coins: 650 }, mods: { defense: 0.09 } },
  reinforcedScutum: { title: 'Escudo reforzado', era: 2, smithy: 2, tech: 'manipularLegion', applies: ['infantry'], cost: { wood: 70, iron: 42, coins: 210 }, mods: { defense: 0.05 } },
  evocati: { title: 'Instrucción de evocatos', era: 3, smithy: 4, tech: 'cohorts', applies: melee, cost: { wheat: 160, coins: 400 }, mods: { morale: 4 } },
  legionEagle: { title: 'Águila de la legión', era: 3, smithy: 3, tech: 'marianReforms', applies: melee, cost: { iron: 42, coins: 420 }, mods: { morale: 3 } },
} satisfies Record<string, Upgrade>
export type EquipmentId = keyof typeof equipment
export const equipmentIds = Object.keys(equipment) as EquipmentId[]
export const isEquipment = (id: string): id is EquipmentId => Object.hasOwn(equipment, id)
export const equipmentCost = (id: EquipmentId): Partial<Stock> => equipment[id].cost
