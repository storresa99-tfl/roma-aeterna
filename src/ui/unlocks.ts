import type { State } from '../game/types'
import type { HeroesState } from '../game/heroes'
import type { SubjectsState } from '../game/subjects'
import { strategyOf } from '../game/strategy'
import { hasBuilding, forumLevel } from '../game/city'

export function unlocks(s:State) {
  const strategy = strategyOf(s)
  const cities = (s.systems.subjects as SubjectsState | undefined)?.cities ?? []
  const generals = (s.systems.heroes as HeroesState | undefined)?.recruited ?? []
  return {
    'Espionaje en el mapa':forumLevel(s)>=2 || Object.keys(strategy.surveys).length>0,
    'Lealtad del mando':generals.some(h=>h.role==='general' && strategy.victories[h.id]>0),
    'Audiencias del Senado':hasBuilding(s,'curia') || strategy.lastVote!==undefined,
    'Gobierno local':cities.length>0,
    'Legados de Roma':s.year>=-509 || strategy.milestones.length>0,
    'Dificultad del Consejo':s.journal.length>=1 || strategy.difficulty!==1,
  }
}
export const notices = (prev:ReturnType<typeof unlocks>, next:ReturnType<typeof unlocks>) =>
  (Object.keys(next) as (keyof typeof next)[]).filter(k=>next[k] && !prev[k])

