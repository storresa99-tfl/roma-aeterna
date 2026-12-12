import { regions } from '../data/regions'
import type { Subject } from './subjects'
import type { RegionId } from './contracts'

export const projects = {
  granary: ['Silos', 'Aumentan la cosecha y permiten crecer a la ciudad.'],
  market: ['Mercado', 'Aumenta el tributo y la producción del recurso local.'],
  barracks: ['Cuartel', 'Permite reclutar milicias para defender la ciudad.'],
  temple: ['Templo', 'Favorece el culto local, la lealtad y la integración.'],
} as const
export type Project = keyof typeof projects
export const projectIds = Object.keys(projects) as Project[]
export type Town = {
  population: number
  militia: number
  buildings: Record<Project, number>
  work?: { kind: Project; turns: number }
  cult: 'local' | 'roman'
  lastLevy?: number
}
export function initialTown(id: RegionId): Town {
  return { population: 600 + regions[id].yield * 14 + (regions[id].terrain === 'city' ? 800 : 0),
    militia: 0, buildings: { granary: 0, market: 0, barracks: 0, temple: 0 }, cult: 'local' }
}
export const townOf = (city: Subject) => city.town ?? initialTown(city.region)
export const projectPrice = (town: Town, kind: Project) => 120 * (town.buildings[kind] + 1) ** 2
export function localBudget(city: Subject) {
  const town = townOf(city)
  const { granary, market, temple, barracks } = town.buildings
  const upkeep = (granary + market + temple + barracks) * 2 + Math.ceil(town.militia / 5)
  const levy = Math.floor(town.population / 400) + 10 * market
  const extra = Math.round(regions[city.region].yield * (market * 0.18 + granary * 0.06))
  return { upkeep, levy, extra, wheat: granary * 32 }
}
/** Plan explícito de hasta tres obras. Se recalcula al confirmar para no cobrar una ciudad perdida. */
export function jointWorks(cities: Subject[], kind: Project, treasury: number) {
  const planned: { region: RegionId; price: number }[] = []
  let price = 0
  for (const city of [...cities].sort((a,b) => a.loyalty - b.loyalty)) {
    const town = townOf(city)
    const cost = projectPrice(town, kind)
    if (town.work || town.buildings[kind] >= 3 || price + cost > treasury) continue
    price += cost
    planned.push({ region: city.region, price: cost })
    if (planned.length === 3) break
  }
  return { planned, price }
}
export function growTown(city: Subject, short: boolean) {
  const base = townOf(city)
  const town = base.work ? { ...base, buildings: { ...base.buildings }, work: { ...base.work } } : { ...base }
  if (town.work && --town.work.turns === 0) {
    town.buildings[town.work.kind]++
    delete town.work
  }
  const cap = initialTown(city.region).population * (2 + town.buildings.granary)
  const rate = (short ? -0.02 : 0.007) + (city.loyalty - 50) * 0.00015 + (1 - city.tribute) * 0.004
  town.population = Math.max(100, Math.min(cap, Math.round(town.population * (1 + rate))))
  if (short || city.loyalty < 25) town.militia = Math.floor(town.militia * 0.95)
  return town
}
export function localCult(city: Subject, integration: number) {
  const t = townOf(city)
  return t.cult === 'roman' ? { integration: 0.35 + t.buildings.temple * 0.1, unrest: integration < 50 ? 1 : 0 }
    : { integration: 0, unrest: 0 }
}
export function validTown(t: Town) {
  return !!t && Number.isSafeInteger(t.population) && t.population >= 100 && Number.isSafeInteger(t.militia) &&
    t.militia >= 0 && t.militia <= 150 && t.militia <= (t.buildings?.barracks ?? 0) * 50 && ['roman','local'].includes(t.cult) && !!t.buildings &&
    (t.lastLevy === undefined || Number.isSafeInteger(t.lastLevy)) &&
    projectIds.every(k => Number.isInteger(t.buildings[k]) && t.buildings[k] >= 0 && t.buildings[k] <= 3) &&
    (t.work === undefined || (!!t.work && projectIds.includes(t.work.kind) && t.buildings[t.work.kind] < 3 &&
      Number.isInteger(t.work.turns) && t.work.turns >= 1 && t.work.turns <= 4))
}
