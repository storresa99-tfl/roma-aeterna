import type { State } from '../game/types'
import { eraIndex,initSystems,registerSystem } from './registry'
import { startGame,storageCaps,plotOf } from '../game/city'
import { morale } from '../game/year'
import { initialRun,run,scenarios,timelineYear,threats,type Run } from '../game/timeline'
import { templates } from '../data/starts'
import { slotFor } from '../data/layout'
import { districts } from '../data/districts'
import { resources } from '../data/rules'
import type { BuildingKind } from '../data/buildings'
import { type ArmyState } from '../game/army'
import { type DiplomacyState,relationOf } from '../game/diplomacy'
import { applyWorldEffects,initWorld,heldRegions } from '../game/world'
import { techFromYear,techIds,techs } from '../data/techs'
import { cultureCost } from '../game/subjects'

registerSystem({
 key:'timeline',order:96,init:initialRun,
 validate:value=>{
  const r=value as Run
  return !!r&&(r.busyUntil===undefined||(Number.isInteger(r.busyUntil)&&r.busyUntil!==0&&r.busyUntil>=-753&&r.busyUntil<600))&&Number.isSafeInteger(r.arrears??0)&&(r.arrears??0)>=0&&(r.arrears??0)<=100000000&&(r.start===-753||scenarios.some(c=>c.year===r.start))&&
   Object.keys(initialRun()).every(k=>Number.isSafeInteger(r[k as keyof Run]))&&
   (r.cohesion===undefined||(r.start===-49&&r.cohesion===20))&&
   (r.happinessGoal===undefined||(r.start===-133&&r.happinessGoal===65))&&
   r.plan>=0&&r.plan<=2&&r.votes>=0&&r.votes<=2&&r.term>=0&&r.term<=10&&
   (!r.failed||threats(r).some(([name])=>name===r.failed))&&(!r.last||typeof r.last==='string')
 },
 mods:s=>{
  const r=run(s)
  return {happiness:r.legacy-Math.min(5,Math.floor((r.arrears??0)/Math.max(50,s.people*.3)))-Math.floor(r.pressure/10)-(s.tax===4?Math.min(24,Math.floor(s.people/1800)):0),loyalty:r.votes===2?3:0,
   defense:r.votes===1?.08:0,taxes:r.votes===2?-.03:0}
 },
 year:s=>timelineYear(s,morale(s).score),
})

export function startScenario(seed:number,year:number):State{
 const s=startGame(seed),d=scenarios.find(x=>x.year===year)
 if(!d)return s
 const model=templates[year]
 s.year=year;s.tax=model.tax;s.people=model.people;s.influence=50;s.glory=50
 s.districts=districts.map(x=>x.id)
 s.buildings=Object.entries(model.levels).map(([id,level],i)=>{
  const kind=id as BuildingKind
  return {...plotOf(slotFor(kind,0)!),kind,id:i+1,variant:0,level}
 })
 s.nextId=s.buildings.length+1
 const w=initWorld(year)
 for(const id of d.land){
  Object.assign(w.regions[id],{owner:'rome',status:'province',loyalty:82})
 }
 w.regions[d.front].owner=d.enemy
 const world=applyWorldEffects(w,{spawn:[{at:d.front,faction:d.enemy,strength:220}]},year)
 // El frente de Sicilia comienza con una guarnición dividida.
 if(year===-264)world.regions.sicilia.strength=Math.max(1,Math.round(world.regions.sicilia.strength*.65))
 const done:Record<string,number>={}
 for(const id of techIds)if(model.tech[id]&&techFromYear(id)<=year&&techs[id].era<=eraIndex(year))done[id]=model.tech[id]
 for(let i=0;i<techIds.length;i++)for(const id of techIds)if(done[id]&&techs[id].requires.some(k=>!done[k]))delete done[id]
 s.systems={world,timeline:{...initialRun(),start:year,...(year===-49?{cohesion:20}:{}),...(year===-133?{happinessGoal:65}:{})},research:{done,queue:[],progress:{}}}
 const state=initSystems(s)
 const dip=state.systems.diplomacy as DiplomacyState
 dip.relations[d.enemy]={...relationOf(dip,d.enemy),war:true,attitude:-50}
 dip.relations[d.partner]={...relationOf(dip,d.partner),attitude:30,treaties:[{kind:'nap',since:year,until:year+10}]}
 const army=state.systems.army as ArmyState
 army.armies=[{id:'a1',name:'Legión I',location:year===-133||year===235?d.target:'roma',orders:'stay',campaignYears:0,morale:82,units:{[d.unit]:100}}]
 army.garrison={[d.unit]:Math.round(model.people*.04)}
 if(year===376)army.armies[0].location=d.target
 if(year>=-264)army.fleets=[{id:'s2',name:'Flota I',location:year===-133?'sicilia':'roma',orders:'stay',campaignYears:0,morale:80,units:{trireme:d.target==='sicilia'?24:12}}]
 army.nextId=3
 const subjects=state.systems.subjects as {culture:number}
 subjects.culture=Array.from({length:heldRegions(world).length-1},(_,i)=>cultureCost(i+1)).reduce((a,b)=>a+b,0)
 const caps=storageCaps(state)
 for(const k of resources)state.stock[k]=Math.min(caps[k],Math.max(model.stock[k],Math.round(caps[k]*.5)))
 if(year>=235||year===-133)state.stock.wheat=caps.wheat
 if(year===-264)state.stock.coins=caps.coins
 return state
}
