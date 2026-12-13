import {isCaptive} from './imperium'
// Sincroniza los héroes con el rol de general y los ejércitos/flotas que mandan.
// Fuente de verdad: `HeroRecord.assignment` (id de la fuerza). `Force.general` se deriva de ahí; las partidas antiguas
// (general puesto desde la pantalla del ejército sin destino en el héroe) se adoptan sin perder el mando.
import { heroById } from '../data/heroes'
import { heroUi } from '../data/heroes-text'
import { assign, recordOf, successorFor, type HeroesState } from './heroes'
import type { ArmyState, Force } from './army'
import type { Chronicle } from './contracts'
import type { State } from './types'

type Slices = { heroes: HeroesState; army: ArmyState }
const slices = (state: State): Slices | undefined => {
  const heroes = state.systems.heroes as HeroesState | undefined
  const army = state.systems.army as ArmyState | undefined
  return heroes && army && Array.isArray(army.armies) ? { heroes, army } : undefined
}
const forcesOf = (a: ArmyState) => [...a.armies, ...a.fleets]

/** Asegura que cada fuerza lleve al héroe general que tiene asignado, y que ningún héroe mande una fuerza que no existe. */
export function reconcileGenerals(state: State): State {
  const s = slices(state)
  if (!s) return state
  let { heroes } = s
  const forces = forcesOf(s.army)
  const ids = new Set(forces.map(f => f.id))
  const generals = () => heroes.recruited.filter(r => r.role === 'general')
  const want = new Map<string, string>() // forceId → heroId
  // 1. Adopta generales ya puestos en la fuerza (partidas antiguas) cuyo héroe es general sin destino.
  for (const f of forces) {
    const g = f.general && generals().find(r => r.id === f.general && !r.assignment)
    if (g) heroes = { ...heroes, recruited: heroes.recruited.map(r => r.id === g.id ? { ...r, assignment: f.id } : r) }
  }
  // 2. Destino explícito del héroe.
  for (const r of generals()) if (r.assignment && ids.has(r.assignment) && !want.has(r.assignment)) want.set(r.assignment, r.id)
  // 2b. Un héroe con el papel de general y sin destino toma el mando de la fuerza sin general (ejércitos primero, los mayores antes):
  //     la pantalla del ejército y el consejo de guerra lo ven igual que la de Héroes.
  const bySize = [...forces].sort((a, b) => Number(a.id.startsWith('f')) - Number(b.id.startsWith('f')) || Object.values(b.units).reduce((s, n) => s + n, 0) - Object.values(a.units).reduce((s, n) => s + n, 0))
  for (const r of generals()) {
    if (r.assignment && ids.has(r.assignment)) continue
    if (r.assignment && /^[af]\d+$/.test(r.assignment)) continue // se devuelve a la reserva en el paso 3
    const free = bySize.find(f => !want.has(f.id) && !f.general)
    if (!free) break
    want.set(free.id, r.id)
    heroes = { ...heroes, recruited: heroes.recruited.map(x => x.id === r.id ? { ...x, assignment: free.id } : x) }
  }
  // 3. Héroes con destino que ya no existe vuelven a la reserva.
  for (const r of generals()) if (r.assignment && /^[af]\d+$/.test(r.assignment) && !ids.has(r.assignment)) heroes = assign(heroes, r.id, 'idle').slice
  const patch = (f: Force): Force => {
    const hero = want.get(f.id)
    return f.general === hero ? f : { ...f, general: hero }
  }
  const army: ArmyState = { ...s.army, armies: s.army.armies.map(patch), fleets: s.army.fleets.map(patch) }
  const changed = army.armies.some((f, i) => f !== s.army.armies[i]) || army.fleets.some((f, i) => f !== s.army.fleets[i])
  if (!changed && heroes === s.heroes) return state
  return { ...state, systems: { ...state.systems, heroes, army: changed ? army : s.army } }
}

/**
 * Releva a los generales que han caído o muerto: la fuerza que mandaban pasa al mejor héroe en reserva.
 * `fallenIn` = fuerzas cuyo general acaba de caer en batalla (la batalla ya le quitó el mando); además actúa
 * sobre las fuerzas cuyo general ha muerto de viejo. No toca los cambios que haga el jugador.
 */
export function succeedGenerals(state: State, fallenIn: readonly string[] = []): { state: State; lines: Chronicle[] } {
  const s = slices(state)
  if (!s) return { state, lines: [] }
  const lines: Chronicle[] = []
  let heroes = s.heroes
  let army = s.army
  for (const f of forcesOf(s.army)) {
    const diedOfAge = !!f.general && !!heroById[f.general] && !recordOf(heroes, f.general) && heroes.dead.some(d => d.id === f.general)
    if (!diedOfAge && !fallenIn.includes(f.id)) continue
    if (heroes.recruited.some(r => r.role === 'general' && r.assignment === f.id && r.id !== f.general)) continue
    const next = successorFor({...heroes,recruited:heroes.recruited.filter(h=>!isCaptive(state,h.id))})
    const key = f.id.startsWith('f') ? 'fleets' : 'armies'
    army = { ...army, [key]: army[key].map(x => x.id === f.id ? { ...x, general: next } : x) }
    if (next) {
      heroes = assign(heroes, next, 'general', f.id).slice
      lines.push({ text: heroUi.successor(heroById[next].name, f.name), tone: 'neutral' })
    }
  }
  if (heroes === s.heroes && army === s.army) return { state, lines }
  return { state: { ...state, systems: { ...state.systems, heroes, army } }, lines }
}
