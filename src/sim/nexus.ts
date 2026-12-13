import {playCampaign} from './campaign'
import {result,scenarios} from '../game/timeline'
import {encode,decode} from '../game/save'
export function main(part:number,count:number){
 if(!Number.isInteger(count)||!Number.isInteger(part)||count<1||part<0||part>=count)throw Error("Bloque de simulación no válido")
 let i=0
 for(const year of [0,...scenarios.map(x=>x.year)])for(let seed=1;seed<=(year?12:2);seed++)for(const p of ['builder','balanced','warmonger'] as const){
  if(i++%count!==part)continue
  const r=playCampaign(p,seed,year?{scenario:year}:{})
  if(r.error)throw Error(r.error)
  const state=decode(encode(r.state))
  console.log([year||-753,p,seed,r.finalYear,result(state)??(r.romeFell?'Derrota':'Final'),r.rows.at(-1)?.territories,r.battles.filter(b=>b.won).length,r.battles.filter(b=>!b.won).length].join(','))
 }
}
