import { factionIds,regionIds,type FactionId,type RegionId,type Chronicle,type Mods } from './contracts'
import { factions,isActive } from '../data/factions'
import { landLinks,regions } from '../data/regions'
import { hasPact,relationOf,type DiplomacyState } from './diplomacy'
import { heldRegions,type WorldState } from './world'
import { citiesOf,empire } from './imperium'
import { blockedRegions,strategyOf } from './strategy'
import { romanizationOf } from './subjects'
import { serial } from './timeline'
import type { State } from './types'
import type { SenateState } from './senate'

export type Destiny={
 ambition:number; streak:number; won:number; house:number; generations:number;generationYear?:number
 specialties:Partial<Record<RegionId,number>>; demand?:{id:FactionId;region:RegionId;year:number;cost:number}
 levy:number; fair:number; history:{year:number;text:string}[]; pressure:number
}
export const initialDestiny=():Destiny=>({ambition:0,streak:0,won:0,house:0,generations:0,specialties:{},levy:0,fair:0,history:[],pressure:1})
export const destiny=(s:State)=>(s.systems.destiny as Destiny|undefined)??initialDestiny()
const range=(v:number,n:number)=>Number.isInteger(v)&&v>=0&&v<=n
const date=(v:number)=>Number.isInteger(v)&&v!==0&&v>=-753&&v<=476
export function validDestiny(value:unknown){
 const x=value as Destiny
 return !!x&&(x.generationYear===undefined||date(x.generationYear))&&range(x.ambition,4)&&range(x.streak,12)&&(!x.won||date(x.won))&&Number.isInteger(x.won)&&range(x.house,3)&&range(x.generations,1300)&&range(x.pressure,2)&&range(x.fair,8)&&range(x.levy,1e8)
 &&!!x.specialties&&typeof x.specialties==='object'&&!Array.isArray(x.specialties)&&Object.entries(x.specialties).every(([k,n])=>regionIds.includes(k as RegionId)&&range(n,3)&&n>0)
 &&(x.demand===undefined||!!x.demand&&factionIds.includes(x.demand.id)&&regionIds.includes(x.demand.region)&&date(x.demand.year)&&range(x.demand.cost,500))
 &&Array.isArray(x.history)&&x.history.length<=36&&x.history.every(e=>e&&date(e.year)&&typeof e.text==='string'&&e.text.length<320)
}
export const ambitions=['Sin compromiso','Hegemonía militar','Prosperidad mercantil','Concordia política','Legado cultural']
export const trades=['Sin especializar','Granero','Puerto seco','Escuela']
export const houses=['Independiente','Casa mercantil','Familia senatorial','Linaje provincial']
const world=(s:State)=>s.systems.world as WorldState
const dip=(s:State)=>s.systems.diplomacy as DiplomacyState
export function progress(s:State){
 const st=strategyOf(s)
 return [
  {value:heldRegions(world(s)).length,goal:22,label:'territorios'},
  {value:s.stock.coins>=3000?new Set(st.delivered).size:0,goal:4,label:'destinos abastecidos con 3.000 denarios en caja'},
  {value:st.popularity>=65?factionIds.filter(id=>isActive(id,s.year)&&hasPact(dip(s),id)).length:0,goal:4,label:'pactos con popularidad de 65 o más'},
  {value:citiesOf(s).filter(c=>romanizationOf(c)>=80).length,goal:8,label:'ciudades con integración del 80 %'}
 ]
}
export function annualLevy(s:State){
 const excess=Math.max(0,s.stock.coins-10000)
 return Math.floor(excess*Math.min(.024,Math.max(0,citiesOf(s).length-5)*.0012)*(.5+destiny(s).pressure*.5))
}
export function destinyMods(s:State):Mods{
 const x=destiny(s)
 const count=(i:number)=>Math.min(5,Object.values(x.specialties).filter(n=>n===i).length)
 return {'production.wheat':count(1)*.04,tradeIncome:count(2)*.05+(x.house===1?.12:0)+(x.fair?.15:0),research:count(3)*.035,
 loyalty:x.house===3?2:0,taxes:x.house===3?-.05:0,happiness:x.house===2?3:0,upkeep:x.house===2?.06:0,morale:x.house===1?-3:0}
}
function note(x:Destiny,year:number,text:string){x.history=[...x.history.slice(-35),{year,text}]}
function write(s:State,x:Destiny):State{return {...s,systems:{...s.systems,destiny:x}}}
export function decide(s:State,action:string,value:string):State|undefined{
 const x={...destiny(s)},stock={...s.stock}
 const [key,place]=value.split('/'),n=Number(key),id=place as RegionId
 let text=''
 if(action==='goal'&&!x.ambition&&n>0&&range(n,4)){
  x.ambition=n;text='Objetivo elegido · '+ambitions[n]
 }else if(action==='house'&&!x.house&&n>0&&range(n,3)&&stock.coins>=150){
  stock.coins-=150;x.house=n;x.generations=1;delete x.generationYear;text='Alianza matrimonial · '+houses[n]
 }else if(action==='town'&&n>0&&range(n,3)&&citiesOf(s).some(c=>c.region===id)&&!x.specialties[id]&&stock.coins>=100){
  stock.coins-=100;x.specialties={...x.specialties,[id]:n};text=regions[id].name+' · '+trades[n]
 }else if(action==='pressure'&&range(n,2)&&key!==''){
  x.pressure=n;text='Presión exterior y fiscal · '+['Suave','Normal','Intensa'][n]
 }else if(action==='reply'&&x.demand&&(n===1||n===2)){
  const d=x.demand,old=dip(s),r=relationOf(old,d.id)
  if(n===1&&stock.coins<d.cost)return
  if(n===1)stock.coins-=d.cost
  const rel={...r,events:[...r.events,{year:s.year,kind:n===1?'compensated' as const:'defied' as const}],attitude:Math.min(100,Math.max(-100,r.attitude+(n===1?25:-30)))}
  const st=strategyOf(s)
  s={...s,systems:{...s.systems,diplomacy:{...old,relations:{...old.relations,[d.id]:rel}},strategy:n===1?st:{...st,embargo:{...st.embargo,[d.id]:s.year+8+(s.year<0&&s.year>=-8?1:0)}}}}
  text=factions[d.id].name+(n===1?' acepta la compensación.':' cierra sus mercados durante ocho años.')
  delete x.demand
 }else return
 note(x,s.year,text)
 return write({...s,stock},x)
}
export function destinyYear(s:State){
 const x={...destiny(s)},chronicle:Chronicle[]=[],year=s.year
 const say=(text:string,bad=false)=>{note(x,year,text);chronicle.push({text,tone:bad?'bad':'good'})}
 const st=strategyOf(s),w=world(s)
 x.specialties=Object.fromEntries(Object.entries(x.specialties).filter(([id])=>w.regions[id as RegionId].owner==='rome'))
 x.levy=annualLevy(s)+Object.keys(x.specialties).length*3
 s={...s,stock:{...s.stock,coins:Math.max(0,s.stock.coins-x.levy)}}
 if(x.fair)x.fair--
 if(x.ambition&&!x.won){
  const g=progress(s)[x.ambition-1]
  x.streak=g.value>=g.goal&&s.people>0&&w.regions.roma.owner==='rome'&&!empire(s).war?x.streak+1:0
  if(x.streak===12){const prize=[75,100,125][x.pressure];x.won=year;s={...s,glory:s.glory+prize};say('Victoria de objetivo · '+ambitions[x.ambition]+' · +'+prize+' gloria. La campaña continúa.')}
 }
 if(x.demand){
  const d=x.demand
  if(!isActive(d.id,year)||hasPact(dip(s),d.id)||w.regions[d.region].owner!=='rome')delete x.demand
  else if(serial(year)-serial(d.year)>=2){
   s=decide(write(s,x),'reply','2')!
   Object.assign(x,destiny(s));delete x.demand
   chronicle.push({text:x.history.at(-1)!.text,tone:'bad'})
  }
 }
 if(!x.demand&&year>-600&&serial(year)%17===0){
  const options=heldRegions(w).filter(r=>r!=='roma').flatMap(region=>landLinks[region].flatMap(to=>{
   const id=w.regions[to].owner
   if(id==='free'||id==='rome'||!isActive(id,year)||hasPact(dip(s),id))return []
   const r=relationOf(dip(s),id)
   return !r.war&&r.attitude< -10?[{id,region,year,cost:Math.min(450,60+15*citiesOf(s).length)}]:[]
  }))
  const d=options[Math.abs(s.seed+year)%options.length]
  if(d){x.demand=d;say(factions[d.id].name+' reclama compensación por '+regions[d.region].name+'. Responde en Gobierno antes de dos años.',true)}
 }
 if(serial(year)%23===0&&st.delivered.length>=2){x.fair=8;say('Feria provincial · +15 % de comercio durante ocho años.')}
 // A civil conflict can spread from a rebel stronghold to an undefended border.
 if(empire(s).war&&year%3===0){
  const sub=s.systems.subjects as import('./subjects').SubjectsState
  const locked=blockedRegions(s)
  const c=sub.cities.find(c=>c.loyalty<45&&!c.governor&&!c.town?.militia&&!locked.has(c.region)&&sub.rebels.some(r=>landLinks[r.region].includes(c.region)))
  if(c){
   const id=c.region,troops=60+sub.rebels.length*10
   s={...s,systems:{...s.systems,subjects:{...sub,cities:sub.cities.filter(v=>v!==c),rebels:[...sub.rebels,{region:id,year,troops}]},world:{...w,lostProvinces:[...new Set([...(w.lostProvinces??[]),id])],regions:{...w.regions,[id]:{owner:'free',status:'independent',strength:Math.max(troops,w.regions[id].strength)}}}}}
   delete x.specialties[id];say('Los rebeldes toman '+regions[id].name+'.',true)
  }
 }
 return {state:write(s,x),chronicle}
}
export function familySuccession(before:State,after:State){
 const x=after.systems.destiny as Destiny|undefined
 if(!x?.house||after.year< -27)return
 const prev=(before.systems.senate as SenateState).ruler,next=(after.systems.senate as SenateState).ruler
 if(next.age>prev.age)return
 if(prev.heir==='son'||prev.heir==='adopted'){if(x.generationYear&&serial(after.year)-serial(x.generationYear)<16)return;x.generationYear=after.year;x.generations++;note(x,after.year,houses[x.house]+' · generación '+x.generations)}
 else {note(x,after.year,'Ruptura de la alianza familiar por la sucesión.');x.house=0;x.generations=0}
}
