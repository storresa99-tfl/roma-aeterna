import {advanceYear} from './year'
import type {State} from './types'
import {result} from './timeline'
import {pendingDecisions} from '../systems/registry'
// Work on the actual rules, stopping at the first required player choice.
export function projection(start:State,years=1){
 let current=start,count=0
 while(count<Math.min(25,years)&&!result(current)&&!current.revolt){
  if(pendingDecisions(current).some(d=>['event','settle','campaign-step','threat'].includes(d.page)))break
  current=advanceYear(current)
  count++
  if(current.journal.at(-1)?.stops.some(s=>['end','hostileArmy','choice','revolt'].includes(s.kind)))break
 }
 return {state:current,count}
}
