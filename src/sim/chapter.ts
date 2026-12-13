import {Sim} from './harness'
import {policies,playTurn} from './policies'
import type {State} from '../game/types'
import {elapsed,run} from '../game/timeline'
import {syncReports} from '../systems/reports'

// Explicit opt-in. The original state is untouched if a decision fails.
export function mandateYears(start:State,policy:'builder'|'balanced'){
 const sim=new Sim(start.seed)
 sim.state=structuredClone(start)
 const limit=25-elapsed(start)%25
 let count=0
 while(count<limit&&!sim.ended){
  sim.turnActions=0
  playTurn(sim,policies[policy])
  sim.step(true)
  sim.state=syncReports(sim.state)
  count++
  const r=run(sim.state)
  if(r.hunger>=5||r.debt>=6||r.unrest>=3)break
 }
 return {state:sim.state,count}
}
