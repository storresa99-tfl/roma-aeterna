import { duration, workError } from '../game/city'
import type { Building, State } from '../game/types'

// What the 3D scene reads from the game state, as pure functions (so they can be tested without WebGL).
// Everything is lenient: old saves lack most of these slices.

/** Buildings that can be upgraded right now (a builder is free, the stock covers it, no decision is pending). */
export function upgradable(state: State): Building[] {
  return state.buildings.filter(b => b.level > 0 && b.kind !== 'wall' && !state.works.some(w => w.building === b.id)
    && workError(state, b.kind, b.level + 1, b) === undefined)
}

/** Mantiene visibles las mejoras más útiles, con orden estable entre edificios iguales. */
export function upgradeHighlights(state: State) {
  const essential = ['forum', 'farm', 'house', 'granary', 'sawmill', 'quarry', 'barracks', 'market', 'academy']
  const priority = (building: Building) => essential.includes(building.kind) ? essential.indexOf(building.kind) : essential.length
  return upgradable(state).sort((a, b) => priority(a) - priority(b) || a.level - b.level || a.id - b.id).slice(0, 3)
}

/** 0..1 progress of a work (the building site grows with it). */
export function workProgress(state: State, building: number) {
  const work = state.works.find(w => w.building === building)
  const b = state.buildings.find(x => x.id === building)
  if (!work || !b) return 0
  const total = Math.max(1, duration(b.kind, work.target))
  return Math.min(1, Math.max(0, 1 - work.years / total))
}

type LoggedEvent = { id?: unknown; year?: unknown }
const eventsSlice = (state: State) => (state.systems?.events ?? {}) as { log?: LoggedEvent[]; pending?: LoggedEvent[] }
const fireEvents = new Set(['fire', 'fire-rome'])
const hashOf = (...n: number[]) => {
  let h = 2166136261
  for (const v of n) h = Math.imul(h ^ (v | 0), 16777619)
  h = Math.imul(h ^ (h >>> 15), 2246822519)
  return (h ^ (h >>> 13)) >>> 0
}

/** Years a fire keeps burning after it breaks out (decision pending or resolved less than this many years ago). */
export const fireYears = 2
/**
 * Buildings on fire. A fire event (random `fire`, historic Great Fire of 64 AD) that is pending or happened in the
 * last two years sets alight a few buildings, chosen deterministically from the seed so a reload shows the same ones.
 */
export function burning(state: State): number[] {
  const slice = eventsSlice(state)
  const list = [...(slice.pending ?? []), ...(slice.log ?? [])] as LoggedEvent[]
  const fires = list.filter(e => typeof e.id === 'string' && fireEvents.has(e.id)
    && (typeof e.year !== 'number' || (state.year - e.year >= 0 && state.year - e.year <= fireYears)))
  if (!fires.length) return []
  const candidates = state.buildings.filter(b => b.level > 0 && b.kind !== 'wall' && b.kind !== 'forum')
  const out = new Set<number>()
  for (const f of fires) {
    const great = f.id === 'fire-rome'
    const count = Math.min(candidates.length, great ? 5 : 2)
    for (let i = 0; i < count && candidates.length; i++) {
      const h = hashOf(state.seed, typeof f.year === 'number' ? f.year : state.year, i)
      out.add(candidates[h % candidates.length].id)
    }
  }
  return [...out]
}

/** 0 = calm, 1 = grumbling (a few flags), 2 = revolt. */
export function unrest(state: State): 0 | 1 | 2 {
  if (state.revolt) return 2
  const last = state.journal.at(-1)
  return last && typeof last.happinessAfter === 'number' && last.happinessAfter > 0 && last.happinessAfter < 30 ? 1 : 0
}

/** Works that finished between two states of the same game: the buildings to look at, last finished first. */
export function finishedWorks(before: State | undefined, after: State): number[] {
  if (!before || after.year <= before.year || after.nextId < before.nextId) return []
  const out: number[] = []
  for (const w of before.works) {
    if (after.works.some(x => x.building === w.building)) continue
    const was = before.buildings.find(b => b.id === w.building)
    const now = after.buildings.find(b => b.id === w.building)
    if (now && (!was || now.level > was.level)) out.push(now.id)
  }
  // buildings that appeared with no work in `before` (queued and finished within the same turn batch)
  for (const b of after.buildings) if (!before.buildings.some(x => x.id === b.id) && !out.includes(b.id)) out.push(b.id)
  return out
}

export type CityWeather = 'clear' | 'rain' | 'snow'
export function cityWeather(state: State): CityWeather {
  const events = eventsSlice(state)
  const current = [...(events.pending ?? []), ...(events.log ?? [])].filter(event => {
    const year = event.year
    const age = typeof year === 'number' ? (state.year > 0 && year < 0 ? state.year - year - 1 : state.year - year) : 0
    return age === 0 || age === 1
  })
  if (current.some(event => event.id === 'winter-danube')) return 'snow'
  if (current.some(event => event.id === 'flood' || event.id === 'seed-flood')) return 'rain'
  // Variación ambiental reproducible, independiente de las tiradas económicas.
  const season=Math.abs(state.year*7+(state.seed%17))%17
  return season===0?'snow':season===3||season===9?'rain':'clear'
}
