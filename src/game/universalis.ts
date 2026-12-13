import {housing} from './year'
import {factionIds,regionIds,type FactionId,type RegionId,type Chronicle,type Mods} from './contracts'
import {factions,isActive} from '../data/factions'
import {landLinks,seaLinks,regions} from '../data/regions'
import {blockedRegions,strategyOf} from './strategy'
import type {WorldState} from './world'
import type {State} from './types'
import {serial} from './timeline'
import {citiesOf,empire} from './imperium'
import {destiny} from './destiny'
import {storageCaps} from './city'
import {hasPact,type DiplomacyState} from './diplomacy'
type Nation={gold:number;craft:number;unity:number;peak:number}
export type Expedition={councils?:number;seed?:number;id:FactionId;land:RegionId[];turn:number;fund:number;last:string}
type Frame={year:number;owners:string}
type Society={trust?:number;arrears?:number;mode:number;house:string[];nations:Partial<Record<FactionId,Nation>>;faith:number;labor:number;debt:number;frames:Frame[];migration:number;awards:string[];expedition?:Expedition}
export const modes=['Histórica','Historia alternativa','Libre']
export const faiths=['Costumbres locales','Culto cívico','Pluralidad religiosa','Patronazgo cristiano']
export const policies=['Equilibrio','Reparto de tierras','Talleres urbanos','Manumisión']
const w=(s:State)=>s.systems.world as WorldState
const frame=(s:State)=>({year:s.year,owners:regionIds.map(id=>{const o=w(s).regions[id].owner;return o==='rome'?'R':o==='free'?'-':String.fromCharCode(97+factionIds.indexOf(o))}).join('')})
export const foundingSociety=(s:State):Society=>({mode:0,house:[],nations:{},faith:0,labor:0,debt:0,frames:s.systems.world?[frame(s)]:[],migration:0,awards:[]})
export const society=(s:State)=>(s.systems.universalis as Society|undefined)??foundingSociety(s)
const nat=(n:number,max=1e7)=>Number.isInteger(n)&&n>=0&&n<=max
export function acceptable(v:unknown){
 const x=v as Society
 if(!x||!nat(x.trust??50,100)||!nat(x.arrears??0,12)||!nat(x.mode,2)||!nat(x.faith,3)||!nat(x.labor,3)||!nat(x.debt)||!Number.isInteger(x.migration)||Math.abs(x.migration)>250)return false
 if(![x.awards,x.house].every(a=>Array.isArray(a)&&a.length<=48&&a.every(k=>typeof k==='string'&&k.length<160)))return false
 if(!Array.isArray(x.frames)||x.frames.length>84||!x.frames.every(f=>f&&Number.isInteger(f.year)&&f.year>=-753&&f.year<=476&&f.year!==0&&typeof f.owners==='string'&&f.owners.length===regionIds.length))return false
 const e=x.expedition
 if(e!==undefined&&(!e||!['carthage','gauls','macedon'].includes(e.id)||!nat(e.councils??0,30)||!nat(e.seed??0,4294967295)||!nat(e.turn,30)||!nat(e.fund)||typeof e.last!=='string'||e.last.length>250||!Array.isArray(e.land)||!e.land.length||!e.land.every(r=>regionIds.includes(r))||new Set(e.land).size!==e.land.length))return false
 return x.nations!==null&&typeof x.nations==='object'&&!Array.isArray(x.nations)&&Object.entries(x.nations).every(([k,n])=>factionIds.includes(k as FactionId)&&n&&nat(n.gold)&&nat(n.craft,6)&&nat(n.unity,100)&&nat(n.peak,regionIds.length))
}
export function effects(s:State):Mods{
 const x=society(s)
 const trust=x.trust??50
 const bond=trust>=70?3:trust<30?-5:0
 const shortage=s.foodDeficit&&x.labor===1?.10:0
 return {happiness:bond+(x.labor===3?4:0)+(x.faith===2?2:0),'production.wheat':x.labor===1?.12+shortage:x.labor===2?-.08:0,'production.iron':x.labor===2?.18:0,taxes:(x.labor===3?-.08:x.labor===1?-.05:0)+(x.faith===2?-.04:0),loyalty:x.faith===1?1:x.faith===3?2:x.faith===2&&trust>=60?2:0,upkeep:x.faith===1?.04:x.faith===3?.08:0}
}
const write=(s:State,x:Society):State=>({...s,systems:{...s.systems,universalis:x}})
export function horizon(e:Expedition){
 return [...new Set(e.land.flatMap(id=>[...landLinks[id],...(factions[e.id].navy?seaLinks[id]:[])]))].filter(id=>!e.land.includes(id))
}
export function nation(e:Expedition){
 const ports=e.land.filter(r=>regions[r].coast).length
 const home=factions[e.id].home.filter(r=>e.land.includes(r)).length
 const councils=e.councils??0
 const car=e.id==='carthage',gall=e.id==='gauls'
 const tide=((e.seed??0)%13+e.turn*7)%13
 const income=(car?24+ports*2:gall?19:22)+tide
 const pressure=(((e.seed??0)>>>0)%7+Math.floor(e.turn/5)*3)%7
 const due=pressure*5+(gall?20:30)+Math.max(0,e.land.length-6)*3
 const cost=(r:RegionId)=>Math.min(75,(gall?36:car?42:48)+(regions[r].coast&&car?-9:0)+((regionIds.indexOf(r)+tide)%11)+e.land.length)
 const goal=car?'Liga marítima · 5 costas y 220 denarios':gall?'Confederación · 3 tierras de origen y 2 asambleas':'Liga helénica · 2 tierras de origen y 3 asambleas'
 const met=car?ports>=5&&e.fund>=220:gall?home>=3&&councils>=2:home>=2&&councils>=3
 return {pressure,ports,home,councils,income,due,cost,goal,won:met&&e.land.length>=8}
}
export function credit(s:State){
 const principal=Math.max(300,Math.min(15000,Math.floor(s.people/500)*150))
 return {principal,total:Math.round(principal*1.2),instalment:Math.ceil(principal/10)}
}
export function choose(s:State,id:string,value:string){
 const x=structuredClone(society(s)),n=Number(value),stock={...s.stock},e=x.expedition
 if(id==='forum'&&stock.wheat>=250&&stock.coins>=100&&(x.trust??50)<90){
  stock.wheat-=250;stock.coins-=100;x.trust=Math.min(100,(x.trust??50)+10)
 }
 else if(id==='repay'&&x.debt>0&&stock.coins>=x.debt){stock.coins-=x.debt;x.debt=0;x.arrears=0}
 else if(id==='mode'&&nat(n,2)&&x.mode!==2)x.mode=n
 else if(id==='faith'&&nat(n,3)&&(n!==3||s.year>=313)&&stock.coins>=100&&x.faith!==n){stock.coins-=100;x.faith=n}
 else if(id==='labor'&&nat(n,3)&&stock.coins>=100&&x.labor!==n){stock.coins-=100;x.labor=n}
 else if(id==='loan'&&!x.debt&&storageCaps(s).coins-stock.coins>=credit(s).principal&&(x.trust??50)>=30){stock.coins+=credit(s).principal;x.debt=credit(s).total}
 else if(id==='fill'&&x.mode===2){Object.assign(stock,storageCaps(s))}
 else if(id==='start'&&['carthage','gauls','macedon'].includes(value)){
  const f=value as FactionId
  x.expedition={id:f,seed:s.seed,councils:0,land:[factions[f].home[0]],fund:f==='macedon'?135:100,turn:0,last:'Conserva ocho territorios y cumple el objetivo nacional.'}
 }else if(e&&e.turn<30&&(id==='take'||id==='save'||id==='council')){
  const model=nation(e)
  if(id==='council'){
   if(e.fund<35)return
   e.councils=model.councils+1;e.fund-=35;e.last='Asamblea regional · +2 de renta permanente'
  }else if(id==='take'){
   if(!horizon(e).includes(value as RegionId)||e.fund<model.cost(value as RegionId))return
   e.fund-=model.cost(value as RegionId);e.land.push(value as RegionId);e.last='Incorporación de '+regions[value as RegionId].name
  }else{e.last='Ingresos comerciales';e.fund+=model.income}
  e.turn++;e.fund+=5+e.land.length+2*(e.councils??0)
  if(e.turn%5===0&&e.land.length>1){
   const due=nation({...e,turn:e.turn-1}).due
   if(e.fund>=due){e.fund-=due;e.last+=' · Frontera −'+due}
   else e.last+=' · Pierdes '+regions[e.land.pop()!].name
  }
  if(e.turn===30)e.last=nation(e).won?'Victoria regional':'Objetivo regional incompleto'
 }else return
 return write({...s,stock},x)
}
export function worldYear(s:State){
 const old=society(s),x={...old,nations:{...old.nations}},year=s.year
 const lines:Chronicle[]=[],world=w(s),regionsNext={...world.regions},locked=blockedRegions(s)
 const dip=s.systems.diplomacy as DiplomacyState
 const st=strategyOf(s)
 const report=(text:string)=>lines.push({text,tone:'neutral'})
 for(const id of factionIds){
  if(!isActive(id,year))continue
  const land=regionIds.filter(r=>regionsNext[r].owner===id)
  if(!land.length){
   if(factions[id].nomad&&x.nations[id]){
    const n=x.nations[id]!
    x.nations[id]={...n,gold:Math.min(800,n.gold+3)}
   }
   continue
  }
  const n={...(x.nations[id]??{gold:50,unity:75,craft:0,peak:0})}
  const exports=st.delivered.filter(r=>land.includes(r)).length
  const upkeep=world.armies.filter(a=>a.faction===id).length*6
  n.gold=Math.max(0,Math.min(800,n.gold+Math.min(7,land.length*2)+exports*6+(hasPact(dip,id)?4:0)-upkeep))
  n.peak=Math.max(n.peak,land.length)
  n.unity=Math.max(0,Math.min(100,n.unity+(n.gold?1:-3)-(land.length>6?2:0)))
  if(n.gold>=130&&n.craft<6&&year%10===0){n.gold-=100;n.craft++}
  if(n.gold>=125&&year%4===0){
   const r=land.find(r=>!locked.has(r)&&landLinks[r].some(to=>world.regions[to].owner!==id))
   if(r){n.gold-=30;regionsNext[r]={...regionsNext[r],strength:Math.round(regionsNext[r].strength*(1.025+n.craft*.009))}}
  }
  if(x.mode!==0&&year%7===0&&n.gold>=90&&n.unity>=35){
   const to=land.flatMap(r=>landLinks[r]).find(r=>regionsNext[r].owner==='free'&&!locked.has(r)&&!st.plans.some(p=>p.to===r||p.from===r))
   if(to){n.gold-=75;regionsNext[to]={...regionsNext[to],owner:id};n.unity-=12;report(factions[id].name+' integra '+regions[to].name+'.')}
  }
  if(x.mode!==0&&year%13===0&&land.length>=2&&n.gold>=160&&n.unity>=60){
   const frontier=land.flatMap(r=>landLinks[r]).find(r=>{
    const other=regionsNext[r].owner
    if(other==='free'||other==='rome'||other===id||locked.has(r)||factions[other].home.includes(r))return false
    if(st.plans.some(p=>p.to===r||p.from===r)||world.armies.some(a=>a.at===r))return false
    const rival=x.nations[other]
    return rival&&rival.unity<n.unity-10&&rival.gold<n.gold&&regionIds.filter(k=>regionsNext[k].owner===other).length>1
   })
   if(frontier){
    n.gold-=140;n.unity-=25
    regionsNext[frontier]={...regionsNext[frontier],owner:id}
    report(factions[id].name+' desplaza a su rival en '+regions[frontier].name+'.')
   }
  }
  if(n.unity<15&&land.length>4&&year%5===0){
   const lost=land.find(r=>!locked.has(r)&&!factions[id].home.includes(r))
   if(lost){regionsNext[lost]={...regionsNext[lost],owner:'free'};n.unity=50;report('Ruptura interna en '+factions[id].name+' · '+regions[lost].name)}
  }
  x.nations[id]=n
 }
 const stock={...s.stock},payment=Math.min(x.debt,stock.coins,credit(s).instalment)
 if(payment){stock.coins-=payment;x.debt-=payment}
 x.migration=0
 if(s.people>0&&x.labor&&year%5===0){
  const count=citiesOf(s).length
  x.migration=s.foodDeficit?-Math.min(100,Math.floor(s.people*.01)):Math.max(0,Math.min(housing(s)-s.people,200,count*7,Math.floor((stock.wheat-500)/4)))
  if(x.migration>0)stock.wheat-=2*x.migration
 }
 const house=destiny(s)
 if(x.debt||payment){
  x.arrears=x.debt&&payment<credit(s).instalment?Math.min(12,(x.arrears??0)+1):0
  if(x.arrears===2)report('Los acreedores exigen garantías. Dos cuotas incompletas reducen la confianza.')
  if(!x.debt)report('Deuda liquidada. El crédito vuelve a estar disponible.')
 }
 if(x.labor||x.faith||x.debt||x.trust!==undefined){
  const before=x.trust??50
  const cost=(s.foodDeficit?4:s.tax===4?2:0)+(x.labor===0&&citiesOf(s).length>5&&year%3===0?1:0)
  const reform=x.labor===3?2:x.labor===1&&stock.wheat>s.people?1:x.labor===2&&stock.iron>500?1:0
  const cult=x.faith===2&&citiesOf(s).length>=3?2:x.faith===1&&s.influence>=35?1:x.faith===3&&s.stock.coins>=500?1:0
  const houseSupport=house.house===2&&house.generations>=2?1:0
  x.trust=Math.max(0,Math.min(100,before+(year%3===0?reform+cult+houseSupport:0)-cost-((x.arrears??0)>=2?3:0)))
  if(before>=30&&x.trust<30)report('Protestas en el Foro · −5 de felicidad. Reparte trigo o alivia la presión fiscal.')
  if(before<70&&x.trust>=70)report('Apoyo popular · +3 de felicidad.')
  if(house.house&&house.generations&&x.house.length&&x.house.at(-1)?.split(' · ')[1]!==house.house+' / '+house.generations){
   x.trust=Math.max(0,x.trust-5)
   report('Sucesión familiar · El nuevo heredero debe ganarse al pueblo. Confianza −5.')
  }
 }
 if(house.house&&house.generations&&x.house.at(-1)?.split(' · ')[1]!==house.house+' / '+house.generations)
  x.house=[...x.house.slice(-47),year+' · '+house.house+' / '+house.generations]
 if(x.mode!==2){
  for(const [label,ok] of [['Diez victorias',empire(s).victories>=10],['Unión de provincias',citiesOf(s).length>=12],['Relevo familiar',house.generations>=2],['Objetivo cumplido',!!house.won]] as const)
   if(ok&&!x.awards.includes(label)){x.awards=[...x.awards,label];report('Logro · '+label)}
 }
 const next={...s,people:s.people+x.migration,stock,systems:{...s.systems,world:{...world,regions:regionsNext}}}
 const f=frame(next)
 if(x.frames.at(-1)?.owners!==f.owners||serial(year)%25===0)x.frames=[...x.frames.slice(-83),f]
 return {state:write(next,x),chronicle:lines}
}
