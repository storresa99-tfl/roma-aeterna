import type {Building} from './types'
import {buildingText} from '../data/text'
import { factionIds, regionIds, sumMods, type FactionId, type Mods, type RegionId, type Chronicle } from './contracts'
import { isActive } from '../data/factions'
import { regions } from '../data/regions'
import { heroById } from '../data/heroes'
import { eras } from '../data/rules'
import { tactics, tacticIds, type TacticId } from '../data/tactics'
import type { State } from './types'
import type { BattleOutcome } from '../systems/registry'
import type { DiplomacyState } from './diplomacy'
import type { ArmyState } from './army'
import type { HeroesState } from './heroes'
import type { SubjectsState } from './subjects'
import type { TradeState } from './trade'
import { heldRegions, type WorldState } from './world'
import { distanceFromRome } from './expansion'
import type { Strategy } from './strategy'
import type { SenateState } from './senate'
import { serial } from './timeline'

type RecordYear={year:number;text:string}
type Memory={year:number;tactic:TacticId;region:RegionId;wins:number}
type Footprint={year:number;land:RegionId[]}
export type Imperium={
  streak:number; fear:number; scar:number; standards:number; victories:number; defeats:number
  memory:Partial<Record<FactionId,Memory>>
  path:number; charter:number; policy:number; era:number; wear:number; debased:number
  leaders:Record<string,number>; captives:string[]; rivalry?:string; grace:number; war:number
  last:RegionId[]; peak:Footprint; frames:Footprint[]; events:RecordYear[]
}
const validId=(id:unknown)=>typeof id==='string'&&Object.hasOwn(heroById,id)
const validLand=(ids:RegionId[])=>Array.isArray(ids)&&ids.length<=regionIds.length&&ids.every(id=>regionIds.includes(id))
const date=(n:number)=>Number.isInteger(n)&&n>=-753&&n!==0&&n<=476
const validFrame=(f:Footprint)=>!!f&&date(f.year)&&validLand(f.land)
export function validEmpire(value:unknown){
  const x=value as Imperium
  return !!x&&['streak','fear','scar','standards','victories','defeats','path','charter','policy','era','wear','debased','grace','war'].every(k=>{
    const v=x[k as keyof Imperium]
    return typeof v==='number'&&Number.isSafeInteger(v)&&v>=0
  })&&x.streak<=20&&x.charter<=25&&x.debased<=10&&x.grace<=3&&x.war<=8&&x.scar<=18&&x.path<=6&&x.policy<=2&&x.era<=6&&x.wear<=100&&x.fear<=100&&validLand(x.last)&&validFrame(x.peak)
  &&Array.isArray(x.frames)&&x.frames.length>0&&x.frames.length<=128&&x.frames.every(validFrame)
  &&Array.isArray(x.events)&&x.events.length<=64&&x.events.every(e=>e&&date(e.year)&&typeof e.text==='string'&&e.text.length<500)
  &&!!x.leaders&&typeof x.leaders==='object'&&!Array.isArray(x.leaders)&&Object.entries(x.leaders).every(([k,v])=>validId(k)&&Number.isSafeInteger(v)&&v>=0)
  &&Array.isArray(x.captives)&&x.captives.every(validId)&&new Set(x.captives).size===x.captives.length&&(x.rivalry===undefined||validId(x.rivalry))
  &&!!x.memory&&typeof x.memory==='object'&&!Array.isArray(x.memory)&&Object.entries(x.memory).every(([k,m])=>factionIds.includes(k as FactionId)&&m&&date(m.year)&&tacticIds.includes(m.tactic)&&regionIds.includes(m.region)&&Number.isSafeInteger(m.wins)&&m.wins>=0)
}
export const eraOfRome=(s:State)=>Math.max(0,eras.findLastIndex(y=>y<=s.year))
function territory(s:State){return s.systems.world?heldRegions(s.systems.world as WorldState):['roma' as const]}
export function founding(s:State):Imperium{
 const land=territory(s),f={year:s.year,land}
 return {streak:0,fear:0,scar:0,standards:0,victories:0,defeats:0,memory:{},path:0,charter:0,policy:0,era:eraOfRome(s),wear:0,debased:0,leaders:{},captives:[],grace:0,war:0,last:land,peak:f,frames:[f],events:[]}
}
export const empire=(s:State)=>(s.systems.imperium as Imperium|undefined)??founding(s)
const write=(s:State,x:Imperium):State=>({...s,systems:{...s.systems,imperium:x}})
function remember(x:Imperium,year:number,text:string){
 x.events=[...x.events.slice(-63),{year,text:text.slice(0,480)}]
}
export function resistanceLeague(s:State){
 const x=empire(s),dip=s.systems.diplomacy as DiplomacyState|undefined
 const fronts=factionIds.filter(id=>isActive(id,s.year)&&dip?.relations[id]?.war)
 const members=factionIds.filter(id=>{
   const r=dip?.relations[id]
   return isActive(id,s.year)&&r&&(r.war||(!r.treaties.length&&r.attitude< -15))
 })
 return {fronts,members:(x.fear>=45||fronts.length>=3)&&members.length>=2?members:[]}
}
export function isCaptive(s:State,id:string){
 return (s.systems.imperium as Imperium|undefined)?.captives.includes(id)??false
}
export function counterPlan(s:State,id?:FactionId){
 const last=id&&empire(s).memory[id]
 return last&&last.wins>0&&serial(s.year)-serial(last.year)<12?last:undefined
}
export function counterStance(s:State,id?:FactionId){
 const m=counterPlan(s,id)
 return m?tactics[m.tactic].bad[0]:undefined
}
export function battleLegacy(s:State,b:BattleOutcome){
 const x={...empire(s)},id=b.enemy.faction,tactic=b.details?.tactic as TacticId
 const name=regions[b.region].name
 if(id&&tacticIds.includes(tactic)){
   const old=counterPlan(s,id)
   x.memory={...x.memory,[id]:{year:s.year,tactic,region:b.region,wins:b.won?Math.min(4,1+(old?.tactic===tactic?old.wins:0)):0}}
 }
 if(b.won){
   x.streak=Math.min(20,x.streak+5)
   x.victories++
   if(b.kind==='attack')x.fear=Math.min(100,x.fear+14)
 }else{
   x.streak=0
   x.defeats++
   x.scar=Math.max(x.scar,b.result==='disaster'?18:7)
   if(b.result==='disaster'&&!b.naval)x.standards++
 }
 const hero=b.general&&validId(b.general)?b.general:undefined
 if(hero){
   x.leaders={...x.leaders,[hero]:(x.leaders[hero]??0)+Number(b.won)}
   if(b.generalFate==='captured')x.captives=[...new Set([...x.captives,hero])]
   const honored=(s.systems.strategy as Strategy).honors[hero]
   if(b.won&&(honored===undefined||serial(s.year)-serial(honored)>=8)&&x.leaders[hero]>=Math.max(2,3+(eraOfRome(s)===3?(mandate(s)===1?2:mandate(s)===2?-1:0):0)-(x.path===4?1:0))&&!x.rivalry&&!x.war&&b.generalFate!=='dead'){
     x.rivalry=hero;x.grace=3
   }
 }
 if(!b.won||hero||b.result==='crushing'||!x.events.some(e=>e.year===s.year&&e.text.startsWith('Victoria en ')))
  remember(x,s.year,(b.won?'Victoria en ':'Derrota en ')+name+(hero?' · '+heroById[hero].name:'')+(b.result==='disaster'&&!b.naval?' · Estandarte perdido':''))
 return write(s,x)
}

type Mandate=[name:string,effect:string,mods:Mods]
export const paths:Mandate[]=[
 ['Sin orientación','Mantiene las reglas comunes.',{}],
 ['Militar','+12 % ataque de infantería y caballería · +12 % mantenimiento',{'attack.infantry':.12,'attack.cavalry':.12,upkeep:.12}],
 ['Mercantil','+24 % comercio · −8 % trigo local',{tradeIncome:.24,'production.wheat':-.08}],
 ['Republicana','+4 felicidad · −8 % ataque de infantería',{happiness:4,'attack.infantry':-.08}],
 ['Imperial','+12 % impuestos · −2 lealtad y mayor riesgo de rivalidad',{taxes:.12,loyalty:-2}],
 ['Cultural','+18 % investigación · +1 lealtad · −10 % tamaño militar',{research:.18,loyalty:1,armySize:-.1}],
 ['Defensiva','+15 % defensa · −10 % ataque de infantería',{defense:.15,'attack.infantry':-.1}],
]
export const regimes:{name:string;question:string;options:[Mandate,Mandate]}[]=[
 {name:'Rey y curias',question:'¿Qué necesitan las primeras aldeas?',options:[
  ['Graneros comunes','+15 % trigo · −8 % madera',{'production.wheat':.15,'production.wood':-.08}],
  ['Empalizadas','+20 % defensa urbana · −8 % crecimiento',{cityDefense:.2,growth:-.08}]]},
 {name:'Patricios y plebeyos',question:'¿Quién sostiene la República?',options:[
  ['Concesión a la plebe','+6 felicidad · −8 % impuestos',{happiness:6,taxes:-.08}],
  ['Censo de propietarios','+12 % impuestos · −4 felicidad',{taxes:.12,happiness:-4}]]},
 {name:'Roma y sus aliados',question:'¿Cómo asegurar las rutas de expansión?',options:[
  ['Flota consular','+20 % ataque naval · +6 % mantenimiento',{'attack.naval':.2,upkeep:.06}],
  ['Integrar a los aliados','+2 lealtad · −8 % impuestos',{loyalty:2,taxes:-.08}]]},
 {name:'Generales y Senado',question:'¿Quién controla las legiones?',options:[
  ['Rotación de mandos','Retrasa la rivalidad dos victorias · −4 moral',{morale:-4}],
  ['Mandato prolongado','+8 moral · adelanta la rivalidad una victoria',{morale:8}]]},
 {name:'Principado',question:'¿Qué une a las provincias?',options:[
  ['Ciudadanía provincial','+2 lealtad · −10 % impuestos',{loyalty:2,taxes:-.10}],
  ['Obras imperiales','+1 constructor · +10 % mantenimiento',{builders:1,upkeep:.10}]]},
 {name:'Crisis imperial',question:'¿Cómo financiar las fronteras?',options:[
  ['Moneda estable','Reduce a la mitad la corrupción · −6 % impuestos',{taxes:-.06,corruptionCut:.5}],
  ['Paga extraordinaria','+12 moral · +15 % mantenimiento',{morale:12,upkeep:.15}]]},
 {name:'Corte y fronteras',question:'¿Dónde concentrar las reservas?',options:[
  ['Proteger la capital','+25 % defensa urbana · −1 lealtad',{cityDefense:.25,loyalty:-1}],
  ['Defensa en profundidad','+12 % defensa · −10 % impuestos',{defense:.12,taxes:-.10}]]},
]
export const mandate=(s:State)=>empire(s).era===eraOfRome(s)?empire(s).policy:0
export const citiesOf=(s:State)=>(s.systems.subjects as SubjectsState|undefined)?.cities??[]
export function treasury(s:State){
 const x=empire(s),towns=citiesOf(s)
 const estate=Math.max(0,s.buildings.reduce((a,b)=>a+b.level,0)-10)
 const materials=Math.ceil(estate/9)
 const distant=towns.reduce((a,c)=>a+Math.max(0,Math.min(10,distanceFromRome(c.region))-3),0)
 const vulnerable=towns.filter(c=>c.loyalty<45&&!c.governor).length
 const waste=Math.floor(Math.max(0,s.stock.coins-4000)*Math.min(.01,vulnerable*.001)*(eraOfRome(s)===5&&mandate(s)===1?.5:1))
 const routes=(s.systems.trade as TradeState|undefined)?.routes??[]
 const grain=routes.filter(r=>r.import==='wheat').length
 const need=Math.min(3,Math.max(0,Math.floor(s.people/18000)-1))
 const transport=Math.round(distant*.18)
 const upkeep=Math.ceil(estate*.3)
 const total=transport+upkeep+waste
 return {materials,transport,upkeep,waste,total,grain,need,short:Math.max(0,need-grain),repair:Math.ceil(x.wear/2)}
}
export function legacyMods(s:State):Mods{
 const x=empire(s),p=mandate(s)
 return sumMods(paths[x.path][2],p?regimes[eraOfRome(s)].options[p-1][2]:{},{
  morale:-(x.scar>0?4:0)-(x.war?8:0)-Math.min(4,x.standards),
  loyalty:x.war?-4:0,defense:x.war?-.1:0,
  'production.wood':-x.wear/500,'production.stone':-x.wear/500,
  taxes:x.debased?-.12:0,happiness:(x.wear>=60?-3:0)-(x.debased?2:0)
 })
}
function retire(s:State,id:string){
 const heroes=s.systems.heroes as HeroesState,army=s.systems.army as ArmyState
 const standDown=(list:ArmyState['armies'])=>list.map(f=>f.general===id?{...f,general:undefined,morale:Math.max(0,f.morale-15)}:f)
 return {...s,systems:{...s.systems,army:{...army,armies:standDown(army.armies),fleets:standDown(army.fleets)},
  heroes:{...heroes,recruited:heroes.recruited.map(h=>h.id===id?{...h,role:'idle' as const,assignment:undefined}:h)}}}
}
export function enact(s:State,action:string,value:number):State|undefined{
 const x={...empire(s)},era=eraOfRome(s),stock={...s.stock}
 let text='',influence=s.influence
 if(action==='path'&&Number.isInteger(value)&&value>=1&&value<=6&&!x.charter){
   x.path=value;x.charter=25;text='Orientación '+paths[value][0].toLowerCase()+' · 25 años'
 }else if(action==='policy'&&!mandate(s)&&(value===1||value===2)){
   x.era=era;x.policy=value;text=regimes[era].options[value-1][0]
 }else if(action==='repair'&&x.wear>0){
   const cost=treasury(s).repair
   if(stock.wood<cost||stock.stone<cost)return
   stock.wood-=cost;stock.stone-=cost;x.wear=0;text='Infraestructuras restauradas'
 }else if(action==='mint'&&era>=5&&!x.debased&&stock.coins<500){
   stock.coins+=300;x.debased=10;text='Devaluación de emergencia · 10 años'
 }else if(action==='ransom'&&Number.isInteger(value)&&x.captives[value]&&stock.coins>=100){
   stock.coins-=100;text='Rescate de '+heroById[x.captives[value]].name;x.captives=x.captives.filter((_,i)=>i!==value)
 }else if(action==='recover'&&x.standards&&influence>=8){
   influence-=8;x.standards--;text='Estandarte recuperado'
 }else if(action==='rival'&&x.rivalry&&(value===1||value===2)){
   const id=x.rivalry,name=heroById[id].name
   if(value===1){
     if(influence<12)return
     influence-=12
     const st=s.systems.strategy as Strategy
     s={...s,systems:{...s.systems,strategy:{...st,honors:{...st.honors,[id]:s.year}}}}
     text='El Senado reconoce a '+name
   }else{
     s=retire(s,id);text=name+' pierde el mando y sus tropas pierden 15 de moral'
   }
   x.leaders={...x.leaders,[id]:0};delete x.rivalry;x.grace=0
 }else return
 remember(x,s.year,text)
 return write({...s,stock,influence,systems:{...s.systems,senate:{...(s.systems.senate as object),influence}}},x)
}

export function empireYear(s:State){
 const x={...empire(s)},stock={...s.stock},era=eraOfRome(s),lines:Chronicle[]=[]
 const say=(text:string,bad=false)=>{lines.push({text,tone:bad?'bad':'good'});remember(x,s.year,text)}
 if(era!==x.era){x.policy=0;x.era=era;say('Nuevo gobierno · '+regimes[era].name)}
 if(x.charter&&!--x.charter)say('Puedes renovar la orientación de Roma.')
 if(x.debased&&!--x.debased)say('Se estabiliza la moneda.')
 if(x.war&&!--x.war)say('Fin de la guerra civil.')
 if(x.scar)x.scar--
 if(x.streak)x.streak--
 x.fear=Math.max(0,x.fear-2)
 const t=treasury(s)
 const shortage=stock.wood<t.materials||stock.stone<t.materials||stock.coins<t.total
 stock.coins=Math.max(0,stock.coins-t.total)
 stock.wheat=Math.max(0,stock.wheat-t.short*Math.floor(s.people*.005))
 if(!shortage){stock.wood-=t.materials;stock.stone-=t.materials}
 const prev=x.wear
 x.wear=Math.min(100,Math.max(0,x.wear+(shortage?6:-1)))
 if(prev<60&&x.wear>=60)say('El deterioro de las obras reduce la felicidad. Repara en el Consejo.',true)
 const heroes=(s.systems.heroes as HeroesState).recruited
 x.captives=x.captives.filter(id=>heroes.some(h=>h.id===id))
 if(x.rivalry){
   const id=x.rivalry,name=heroById[id].name
   const honors=(s.systems.strategy as Strategy).honors[id]
   if((honors!==undefined&&serial(s.year)-serial(honors)<8)||!heroes.some(h=>h.id===id&&h.role==='general'&&h.assignment)){
     delete x.rivalry;x.grace=0
   }else if(--x.grace<=0){
     x.war=8;x.leaders={...x.leaders,[id]:0};delete x.rivalry
     s=retire(s,id)
     const senate=s.systems.senate as SenateState
     s={...s,systems:{...s.systems,senate:{...senate,effects:[...senate.effects,{flag:'civilWar',years:8,mods:{happiness:-6}}]}}}
     say(name+' rompe con Roma. Guerra civil durante ocho años.',true)
   }else say(name+' exige reconocimiento. Quedan '+x.grace+' años antes de la ruptura.',true)
 }
 const weak=citiesOf(s).filter(c=>c.years>=4&&c.loyalty<20&&!c.governor&&!(c.town?.militia)).sort((a,b)=>a.loyalty-b.loyalty)[0]
 if(weak&&(x.war||x.scar>10)&&!(s.systems.army as ArmyState).armies.some(f=>f.location===weak.region)){
   const id=weak.region,w=s.systems.world as WorldState,sub=s.systems.subjects as SubjectsState
   if(w.regions[id].owner==='rome'&&id!=='roma'){
     s={...s,systems:{...s.systems,world:{...w,regions:{...w.regions,[id]:{...w.regions[id],owner:'free',status:'independent'}},lostProvinces:[...new Set([...(w.lostProvinces??[]),id])]},
       subjects:{...sub,cities:sub.cities.filter(c=>c.region!==id),rebels:[...sub.rebels.filter(r=>r.region!==id),{region:id,year:s.year,troops:Math.max(30,w.regions[id].strength)}]}}}
     say('Secesión de '+regions[id].name+' por deslealtad y falta de guarnición.',true)
   }
 }
 const land=territory(s),f={year:s.year,land}
 for(const id of land)if(!x.last.includes(id))remember(x,s.year,'Incorporación de '+regions[id].name)
 if(land.length>x.peak.land.length)x.peak=f
 if(land.length!==x.last.length||land.some(id=>!x.last.includes(id))||serial(s.year)%25===0)x.frames=[x.frames[0],...x.frames.slice(1).slice(-126),f]
 x.last=land
 if(s.revolt&&!x.events.some(e=>e.year===s.year&&e.text==='Revuelta en la capital'))remember(x,s.year,'Revuelta en la capital')
 const r=s.systems.timeline as {last?:string}
 if(r?.last&&r.last!==x.events.at(-1)?.text&&!x.events.some(e=>e.text===r.last))remember(x,s.year,r.last)
 return {state:write({...s,stock},x),chronicle:lines}
}

// Called on the new year's detached state. Keep succession and foundations
// independently of the detailed annual reports trimmed by v5 serialization.
export function archiveYear(previous:State,current:State,works:readonly Pick<Building,'kind'|'level'>[]){
 const x=current.systems.imperium as Imperium|undefined
 if(!x)return
 const before=(previous.systems.senate as SenateState|undefined)?.ruler
 const after=(current.systems.senate as SenateState|undefined)?.ruler
 if(eraOfRome(current)>=4&&before&&after&&after.age<=before.age)
   remember(x,current.year,'Cambio de gobernante · '+after.age+' años'+(after.crisis?' · crisis sucesoria':' · sucesión estable'))
 for(const w of works)if(w.level===1||w.kind==='forum')remember(x,current.year,(w.level===1?'Fundación · ':'Ampliación · ')+buildingText[w.kind][0]+' · nivel '+w.level)
}
