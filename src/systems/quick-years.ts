import {destiny} from '../game/destiny'
import { empire } from '../game/imperium'
import { rules } from '../data/rules'
import type { DiplomacyState } from '../game/diplomacy'
import type { SenateState } from '../game/senate'
import { chapter, deadline, goal, result, run, scenario } from '../game/timeline'
import type { State } from '../game/types'
import { advanceYear } from '../game/year'
import { pendingDecisions } from './registry'
import type { WorldState } from '../game/world'

export const quickLimit = (state: State) => Math.min(5, state.fastLimit)

// Se comprueba también antes del primer cierre. Las ofertas de años anteriores
// pueden seguir pendientes aunque ya no se destaquen en las noticias del año.
export function quickPause(state: State): string {
  const d = scenario(state)
  if (result(state) || state.year >= (d ? deadline(d) : rules.lastYear)) return 'Último año de la partida'
  if(destiny(state).demand)return 'Ultimátum pendiente en Gobierno'
  if (empire(state).rivalry) return 'Un general exige una respuesta'
  if (state.revolt || pendingDecisions(state).length) return 'Decisión pendiente'
  if (chapter(state.year)) return 'Crisis en curso'
  if (goal(state).year === state.year) return 'Último año para cumplir el hito'
  const r = run(state)
  if (state.foodDeficit || r.debt || r.hunger || r.unrest) return 'Riesgo de derrota'
  const senate = state.systems.senate as SenateState
  if (senate.mission?.deadline === state.year || senate.threats.length || senate.ruler.crisis) return 'El Senado requiere atención'
  const dip = state.systems.diplomacy as DiplomacyState
  if (dip.demands?.length || dip.requests?.length || dip.offers?.length) return 'Hay asuntos diplomáticos pendientes'
  const world = state.systems.world as WorldState
  if (world.armies.some(a => a.target && world.regions[a.target].owner === 'rome')) return 'Hay una amenaza militar'
  return ''
}

// El lote se entrega al llamante solo cuando termina. Cada año sigue el mismo
// recorrido que un toque normal y conserva sus propios informes y su semilla.
export function advanceQuietYears(start: State, syncReports: (state: State) => State) {
  let state = start
  let count = 0
  let reason = quickPause(state)
  const limit = quickLimit(start)
  while (count < limit && !reason) {
    const term = run(state).term
    state = syncReports(advanceYear(state))
    count++
    const report = state.journal.at(-1)!
    reason = quickPause(state)
    if (reason || report.stops.length) break
    if (term === 1) reason = 'Fin del mandato'
    else if (report.news?.some(n => n.kind === 'unit' || n.kind === 'research')) reason = 'Novedades de las colas'
    else if (report.news?.some(n => n.tone === 'bad' || n.kind === 'enemy' || n.kind === 'battle')) reason = 'Revisa los avisos del año'
  }
  return { state, count, reason, stops: count ? state.journal.at(-1)!.stops : [] }
}

// El jugador elige qué noticias ordinarias interrumpen la marcha. Las urgencias nunca se omiten.
export const watches = {work:'Fin de obra',research:'Fin de estudio',economy:'Cambio económico',politics:'Política y sucesión',danger:'Amenaza o crisis',all:'Cualquier novedad importante'}
export function advanceUntil(start: State, sync: (s:State)=>State, watch:keyof typeof watches,span?:number) {
  let state=start, count=0, reason=quickPause(start)
  const limit=Math.min(25, span??start.fastLimit)
  while(count<limit&&!reason) {
    const term=run(state).term
    state=sync(advanceYear(state))
    count++
    const report=state.journal.at(-1)!
    const hit=(k:string)=>report.stops.some(s=>s.kind===k)
    const wants=(w:string)=>watch==='all'||watch===w
    reason=quickPause(state)
    if(reason)break
    if(hit('hostileArmy')||hit('subjectRevolt')||hit('choice')||hit('revolt')||hit('end')||hit('era')||hit('senate')||hit('zero')||report.news?.some(n=>n.kind==='battle'||n.kind==='enemy'))reason='Roma requiere atención'
    else if(wants('work')&&hit('construction'))reason=watches.work
    else if(wants('research')&&(hit('research')||report.news?.some(n=>n.kind==='research')))reason=watches.research
    else if(wants('politics')&&(term===1||hit('heroDied')||hit('heroAppeared')))reason=watches.politics
    else if(wants('economy')&&(hit('full')||Math.abs(report.happiness)>=8||(['wheat','coins'] as const).some(k=>Math.abs(report.delta[k])>=Math.max(30,start.stock[k]*.25))))reason=watches.economy
    else if(watch==='all'&&report.news?.some(n=>n.tone==='bad'))reason='Aviso del año'
  }
  return {state,count,reason:reason||'Límite de avance',stops:count?state.journal.at(-1)!.stops:[]}
}
