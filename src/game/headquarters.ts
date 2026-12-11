// Lista de obras al estilo del edificio principal de Guerras Tribales: todos los edificios en una lista, con su nivel,
// lo que cuesta el siguiente nivel y los requisitos (qué edificio, qué nivel). Los requisitos NO se duplican: salen de
// las mismas reglas que valida `workError` (época, `needs`, `minForum`, nivel del Foro, habitantes y barrio).
import { buildingGroups, buildings, type BuildingKind } from '../data/buildings'
import { districts, type District } from '../data/districts'
import { rules } from '../data/rules'
import { buildingLevel, cost, duration, forumLevel, gate, nextSlot, requirements, workError, type ErrorCode } from './city'
import type { Building, State, Work } from './types'
import type { Stock } from '../data/rules'

/** Un requisito concreto, con lo que tiene el jugador ahora. `met` sale de las reglas reales. */
export type Req =
  | { type: 'building'; building: BuildingKind; level: number; have: number; met: boolean }
  | { type: 'era'; era: number; met: boolean }
  | { type: 'people'; need: number; have: number; met: boolean }
  | { type: 'district'; district: District; population: number; have: number; met: boolean }

export type HqStatus = 'ready' | 'poor' | 'busy' | 'locked' | 'max'
export type HqEntry = {
  kind: BuildingKind
  /** Nivel más alto ya terminado (0 si todavía no se ha construido). */
  level: number
  action: 'build' | 'upgrade' | 'none'
  /** El edificio de este tipo (solo hay uno), si ya existe y no está en obra: es el que recibiría la mejora. */
  target?: Building
  /** Nivel que se alcanzará con la obra. */
  nextLevel: number
  cost: Stock
  years: number
  reqs: Req[]
  error?: ErrorCode
  status: HqStatus
  /** Obra en curso de este tipo, si la hay. */
  work?: Work
}

/** Requisitos para empezar un edificio (`building` vacío) o para subirlo al nivel `level`. */
export function reqsFor(state: State, kind: BuildingKind, level: number, building?: Building): Req[] {
  const out: Req[] = []
  const data = buildings[kind]
  if (kind === 'forum') {
    if (level <= rules.buildingLevelLimit && level >= 2) {
      const need = requirements(state, level)
      out.push({ type: 'people', need: need.people, have: state.people, met: state.people >= need.people })
      for (const b of need.buildings) out.push({ type: 'building', building: b.kind, level: b.level, have: buildingLevel(state, b.kind), met: b.met })
    }
    return out
  }
  if (!building) {
    const g = gate(state, kind)
    if (data.era > 0) out.push({ type: 'era', era: g.era.need, met: g.era.met })
    for (const n of g.needs) out.push({ type: 'building', building: n.kind, level: n.level, have: buildingLevel(state, n.kind), met: n.met })
    if (g.forum.need > 1) out.push({ type: 'building', building: 'forum', level: g.forum.need, have: forumLevel(state), met: g.forum.met })
    const slot = nextSlot(state, kind)
    if (slot && !state.districts.includes(slot.district)) {
      const district = districts.find(d => d.id === slot.district)!
      out.push({ type: 'district', district: district.id, population: district.population, have: state.people, met: false })
    }
  } else if (level > 1) {
    out.push({ type: 'building', building: 'forum', level, have: forumLevel(state), met: forumLevel(state) >= level })
  }
  return out
}

/** Orden de la lista: el Foro primero y después por grupos (el orden del catálogo de siempre). */
export const hqOrder: readonly BuildingKind[] = [
  'forum',
  ...buildingGroups.flatMap(group => (Object.keys(buildings) as BuildingKind[]).filter(k => k !== 'forum' && buildings[k].group === group)),
]

export function hqEntry(state: State, kind: BuildingKind): HqEntry {
  const own = state.buildings.find(b => b.kind === kind)
  const work = own ? state.works.find(w => w.building === own.id) : undefined
  const target = own && !work ? own : undefined
  const action: HqEntry['action'] = !own ? 'build' : target ? 'upgrade' : 'none'
  const nextLevel = target ? target.level + 1 : 1
  const level = own?.level ?? 0
  const error = action === 'build' ? workError(state, kind, 1) : action === 'upgrade' ? workError(state, kind, nextLevel, target) : undefined
  const reqs = action === 'none' ? [] : reqsFor(state, kind, nextLevel, target)
  const unmet = reqs.some(r => !r.met)
  const status: HqStatus = action === 'none' ? 'busy'
    : !error ? 'ready'
    : error === 'level' ? 'max'
    : unmet ? 'locked'
    : error === 'resources' || error === 'builders' ? 'poor'
    : error === 'work' ? 'busy'
    : 'locked'
  return {
    kind, level, action, target, nextLevel, cost: cost(kind, nextLevel, state), years: duration(kind, nextLevel),
    reqs, error, status, work,
  }
}

export const hqEntries = (state: State): HqEntry[] => hqOrder.map(kind => hqEntry(state, kind))
