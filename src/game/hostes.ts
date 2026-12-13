import {factionIds,type FactionId} from './contracts'
import {isActive} from '../data/factions'
import {hasPact,type DiplomacyState} from './diplomacy'
import {ord} from '../data/regions'
import type {State} from './types'
import type {WorldState} from './world'
import {society} from './universalis'

export const levyCost=65
export function budgets(s:State){
 const nations=society(s).nations
 return Object.fromEntries(factionIds.map(id=>[id,nations[id]?.gold??levyCost]))
}
export function payLevies(s:State,ids:FactionId[]){
 if(!ids.length)return s
 const x=society(s),nations={...x.nations}
 for(const id of ids){
  const n=nations[id]??{gold:levyCost,unity:75,craft:0,peak:0}
  nations[id]={...n,gold:Math.max(0,n.gold-levyCost)}
 }
 return {...s,systems:{...s.systems,universalis:{...x,nations}}}
}
export function standDown(before:WorldState,after:WorldState,year:number){
 const truce={...after.truce}
 for(const a of before.armies)if(!a.event&&!after.armies.some(b=>b.id===a.id)){
  truce[a.faction]=Math.max(truce[a.faction]??-Infinity,ord(year)+12)
 }
 return {...after,truce}
}
export function allies(s:State){
 const dip=s.systems.diplomacy as DiplomacyState
 return factionIds.filter(f=>isActive(f,s.year)&&dip?.relations?.[f]&&!dip.relations[f]?.war&&hasPact(dip,f))
}
