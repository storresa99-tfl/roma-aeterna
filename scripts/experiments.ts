// Simulación SSR. Mutaciones de ganchos solo dentro del proceso aislado y restauradas en finally.
import {Sim} from '../src/sim/harness'
import {playTurn,policies} from '../src/sim/policies'
import {startScenario} from '../src/systems/timeline'
import {result,scenarios,run} from '../src/game/timeline'
import {endFacts} from '../src/systems/world'
import {registeredSystems} from '../src/systems/registry'
import {writeFileSync} from 'node:fs'
import {baseTactics,stances} from '../src/data/tactics'
import {resolveBattle,forceFromStrength} from '../src/game/combat'
import {legacyTroops} from '../src/game/army'
import {playRound,roundModifiers} from '../src/game/battle-rounds'
export function duel(){
 const rows=[]
 for(const stance of stances)for(const tactic of baseTactics)for(const terrain of ['plain','forest','hills','mountain','river'])
 for(const level of [0,5])for(const order of ['hold','charge','flank','reserve'])for(const roll of [.1,.3,.5,.7,.9]){
  const rounds=roundModifiers([0,1,2].map(n=>playRound(stance,n,order,false,terrain,'clear')),false)
  const d=resolveBattle({tactic,stance,terrain,rounds,roll:()=>roll,player:{units:legacyTroops(50,10,0),morale:60,general:level?{id:'test',level}:undefined},enemy:{units:forceFromStrength(530,{infantry:.7,cavalry:.2,ranged:.1},0),morale:60}})
  rows.push({stance,tactic,terrain,level,order,roll,r:d.ratio})
 }
 const keys=['tactic','terrain','level','order','roll']
 const ranges=keys.map(k=>{
  const groups=Object.groupBy(rows,x=>[x.stance,...keys.filter(t=>t!==k).map(t=>x[t])].join('/'))
  const spans=Object.values(groups).map(g=>Math.max(...g.map(x=>x.r))-Math.min(...g.map(x=>x.r)))
  return [k,+((spans.reduce((a,b)=>a+b)/spans.length).toFixed(4))]
 })
 console.log(rows.length,ranges)
 return ranges
}
const controls={espionatge:'region-spy',annona:'trade-annona',collegia:'trade-found',pobles:'civic-build',lleves:'civic-levy',contractes:'trade-contract',rutes:'trade-route-create',consell:'council-accept',cessions:'diplo-clause',festes:'festival-celebrate',diplomacia:'diplo-negotiate-send'}
export function experiment(args){
 const audit=args.includes('audit')
 const rows=[]
 const trials=audit?['control',...Object.keys(controls),'strategy','heroes','senate','subjects','trade','research','campaign','timeline','cityBuildings','sieges','reports','army','events','world','diplomacy']:['distret','impulsiu','austera','negligent']
 for(const name of trials)for(const {year,years} of (audit?scenarios.filter(x=>[-264,235].includes(x.year)):scenarios)){
 const sim=new Sim(1);sim.state=startScenario(1,year)
 sim.disableCessions=name==='cessions'
 const hook=registeredSystems().find(h=>h.key===name)
 const saved={...hook}
 const counts={}
 const visits={}
 if(hook)for(const k of ['mods','year','onBattle'])hook[k]=undefined
 const click=sim.click.bind(sim)
 sim.click=(p,a,v)=>{
  
  if(name!=='cessions'&&controls[name]&&a.startsWith(controls[name]))return
  const out=click(p,a,v)
  if(out?.state)visits[p]=(visits[p]||0)+1
  if(out?.state)for(const [id,prefix] of Object.entries(controls))if(a.startsWith(prefix))counts[id]=(counts[id]||0)+1
  return out
 }
 try{
 let n=0
 while(n<years&&!sim.ended){
 sim.turnActions=0
 const skip=name==='negligent'||name==='distret'&&n%3===0
 if(skip){sim.resolveRevolt();sim.resolveEvents(()=>0)}
 else playTurn(sim,name==='impulsiu'?{...policies.warmonger,attackRatio:.65,reserveYears:0}:name==='austera'?policies.builder:policies.balanced,name==='austera')
 if(name==='negligent'||name==='impulsiu'&&n%4===0)sim.setTax(4)
 sim.step();n++
 }
 const f=endFacts(sim.state)
 const row={name,year,n,score:f.score,regions:f.held.length,people:f.people,coins:sim.state.stock.coins,finish:result(sim.state),cause:run(sim.state).failed,visits,counts:{...counts,cessions:sim.claims,...sim.counters},hooks:registeredSystems().filter(h=>h.year).map(h=>h.key)}
 rows.push(row);console.log(name,year,n,f.score,row.finish)
 }finally{if(hook)Object.assign(hook,saved)}
 }
 writeFileSync('docs/'+(audit?'sistemes':'perfils')+'.json',JSON.stringify(rows,null,1))
}
