import {duel,experiment} from './experiments'
import {policies} from '../src/sim/policies'
import {playCampaign} from '../src/sim/campaign'
import {startScenario} from '../src/systems/timeline'
import {result,scenarios,run} from '../src/game/timeline'
import {decode,encode} from '../src/game/save'
import {registeredSystems} from '../src/systems/registry'
import {writeFileSync} from 'node:fs'
export function main(args){
if(args.includes('duel'))return duel()
if(args.includes('audit')||args.includes('profiles'))return experiment(args)
if(args.includes('check')){
 const lines=['inici,politica,llavor,fi,resultat,causa,fites,legat,objectiu,felicitat']
 for(const {year,target} of scenarios.filter(x=>[-264,-133,235].includes(x.year)))for(let seed=2;seed<=6;seed++)for(const p of Object.keys(policies)){
   const r=playCampaign(p,seed,{scenario:year})
   if(r.error)throw Error(r.error)
   const a=[year,p,seed,r.finalYear,result(r.state),run(r.state).failed??'-',run(r.state).success,run(r.state).legacy,r.state.systems.world.regions[target].owner,r.state.journal.at(-1)?.happinessAfter].join(',')
   lines.push(a);console.log(a)
 }
 writeFileSync('docs/contrast.csv',lines.join('\n')+'\n')
 return
}
const rows=[]
for(const d of scenarios){
 const s=startScenario(1,d.year)
 try{decode(encode(s))}catch(e){console.log('Invalid',d.year,registeredSystems().filter(h=>!h.validate(s.systems[h.key],s)).map(h=>h.key));throw e}
 for(const policy of Object.keys(policies)){
 const r=playCampaign(policy,1,{scenario:d.year})
 const a=[d.year,policy,r.finalYear,r.finished,result(r.state),run(r.state).failed??'-',r.rows.at(-1)?.score,r.rows.at(-1)?.territories,r.rows.at(-1)?.people,run(r.state).success]
 console.log(a.join(','),r.error??'')
 rows.push(a)
 if(r.error)throw Error(r.error)
 decode(encode(r.state))
 }
}
writeFileSync('docs/curtes.csv','inici,politica,fi,completa,resultat,causa,punts,territoris,poblacio,fites\n'+rows.map(a=>a.join(',')).join('\n')+'\n')
}
