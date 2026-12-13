import type {Effects} from '../data/events'
import {resources} from '../data/rules'

// Comparar también los efectos a plazo. Los costes de oportunidad no consumen
// dinero inexistente ni bloquean todas las respuestas en una emergencia.
export function indicators(x:Effects & {glory?:number}){
 const timed=(key:'taxes'|'production.wheat'|'defense'|'happiness')=>x.mods?.reduce((a,e)=>a+(e.mods[key]??0)*e.years,0)??0
 return [...resources.map(k=>x.stock?.[k]??0),x.influence??0,x.glory??0,x.happiness??0,x.army??0,x.people??0,
  x.conquer?.length??0,(x.dismiss?.length??0)-(x.spawn?.length??0),timed('taxes'),timed('production.wheat'),timed('defense'),timed('happiness')]
}
export function dominates(a:number[],b:number[]){
 return a.every((v,i)=>v>=b[i])&&a.some((v,i)=>v>b[i])
}
export function tradeoffs<T extends Effects>(choices:T[]):T[]{
 const scores=choices.map(indicators)
 const needs=scores.some((a,i)=>!a.some(v=>v>0)||!a.some(v=>v<0)||scores.some((b,j)=>i!==j&&(dominates(a,b)||a.every((v,k)=>v===b[k]))))
 if(!needs||choices.length<2)return choices
 // Quien más obtiene a corto plazo asume el mayor esfuerzo fiscal.
 const priority=scores.map((v,i)=>({i,score:v.reduce((a,x)=>a+Math.sign(x),0)})).sort((a,b)=>a.score-b.score)
 return choices.map((x,i)=>{
  const pos=priority.findIndex(p=>p.i===i)
  const n=choices.length
  const support=pos===0?{taxes:.04,happiness:-2}:pos===n-1?{taxes:-.04,happiness:n}:{taxes:-.01*pos,happiness:pos}
  return {...x,mods:[...x.mods??[],{mods:support,years:3}]}
 })
}
