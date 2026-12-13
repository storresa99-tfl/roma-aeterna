import {storageCaps} from './city'
import {allies} from './hostes'
import type { Chronicle, RegionId, FactionId } from './contracts'
import type { State } from './types'
import { heldRegions, type WorldState } from './world'
import type { SenateState } from './senate'
import { t } from '../data/text'
import { isActive } from '../data/factions'
import type {DiplomacyState} from './diplomacy'
import { regions } from '../data/regions'

// [VALIDAR] Los territorios y las condiciones son escenarios jugables. Los plazos son reglas de diseño.
type Scenario={year:number;years:number;title:string;goal:string;land:RegionId[];enemy:FactionId;front:RegionId;partner:FactionId;target:RegionId;unit:string}
const italy:RegionId[]=['latium','sabina','veii','etruria','umbria','picenum','samnium','campania','apulia','lucania','bruttium','tarentum']
const republic:RegionId[]=[...italy,'cisalpina','sicilia','sardinia','citerior','ulterior','africa','macedonia','achaea']
const empire:RegionId[]=[...republic,'liguria','illyria','narbonensis','gallia','asia','syria','aegyptus','britannia','raetia','pannonia','thracia','judaea','lusitania','numidia','cyrenaica','arabia','cilicia','cappadocia','epirus','pontus','mauretania']
export const scenarios:Scenario[]=[
 {year:-509,years:50,title:'La República',goal:'Integra el Lacio y conserva Roma',land:[],enemy:'etruscans',front:'veii',partner:'carthage',target:'latium',unit:'phalanxServian'},
 {year:-264,years:75,title:'Frente a Cartago',goal:'Controla Sicilia y conserva Roma',land:italy,enemy:'carthage',front:'sicilia',partner:'macedon',target:'sicilia',unit:'hastati'},
 {year:-133,years:50,title:'Los Gracos',goal:'Conserva Sicilia y termina con 65 de felicidad',land:republic,enemy:'iberians',front:'lusitania',partner:'ptolemies',target:'sicilia',unit:'principes'},
 {year:-49,years:50,title:'César y la República',goal:'Retén la Galia y supera la guerra civil',land:[...republic,'asia','liguria','gallia','narbonensis','syria','illyria'],enemy:'parthia',front:'mesopotamia',partner:'ptolemies',target:'gallia',unit:'cohortLegionary'},
 {year:235,years:50,title:'El Imperio en crisis',goal:'Defiende Siria y estabiliza el Imperio',land:[...empire,'dacia'],enemy:'sassanids',front:'mesopotamia',partner:'goths',target:'syria',unit:'imperialLegionary'},
 {year:376,years:100,title:'Las invasiones',goal:'Defiende Italia y conserva la Galia Cisalpina',land:empire,enemy:'goths',front:'dacia',partner:'sassanids',target:'cisalpina',unit:'comitatensis'},
]
export const serial=(year:number)=>year>0?year-1:year
export const plus=(year:number,n:number)=>{const a=serial(year)+n;return a<0?a:a+1}
// Anclajes históricos en docs/FONTS-JUGABILITAT.md. La duración representa la ventana de decisión.
export const chapters=[
 [-390,'Los galos ante Roma','Refuerza las murallas','Evacúa los graneros'],
 [-343,'Las guerras samnitas','Moviliza a los aliados','Protege las cosechas'],
 [-280,'Pirro en Italia','Fortifica los pasos','Asegura las reservas'],
 [-218,'Aníbal','Reúne nuevas legiones','Evita la batalla campal'],
 [-133,'Los Gracos','Financia tierras públicas','Reparte trigo'],
 [-88,'Mario y Sila','Paga al ejército','Abastece los barrios'],
 [-49,'La guerra civil de César','Negocia con el Senado','Socorre a los desplazados'],
 [235,'La crisis del siglo III','Paga a las fronteras','Sostén la anona'],
 [406,'Las invasiones del siglo V','Refuerza el Rin','Acoge a los refugiados'],
] as const
export type Run={busyUntil?:number;arrears?:number;start:number;cohesion?:20;happinessGoal?:65;hunger:number;debt:number;unrest:number;success:number;legacy:number;pressure:number;plan:number;votes:number;term:number;failed?:string;last?:string}
export const initialRun=():Run=>({start:-753,hunger:0,debt:0,unrest:0,success:0,legacy:0,pressure:0,plan:0,votes:0,term:0})
export const run=(s:State)=>(s.systems.timeline??initialRun()) as Run
export function scenario(s:State){
 const r=run(s),d=scenarios.find(x=>x.year===r.start)
 // Las partidas anteriores conservan la meta que se anunció al iniciarlas.
 return d?.year===-133 && !r.happinessGoal ? {...d,goal:'Mantén Sicilia y 50 de felicidad'} : d
}
export const deadline=(d:Scenario)=>plus(d.year,d.years-1)
export const chapter=(y:number)=>chapters.find(([a])=>y>=a-4&&y<=a+9)
export const elapsed=(s:State)=>serial(s.year)-serial(run(s).start)
export const threats=(r:Run)=>[['Hambruna',r.hunger,10],['Bancarrota',r.debt,12],['Rebelión general',r.unrest,6]] as const
export const warning=(r:Run)=>threats(r).filter(([,n])=>n>=2).map(([name,n,end])=>name+' · '+n+'/'+end+' años').join(' · ')
export const countLand=(s:State)=>heldRegions(s.systems.world as WorldState).length
export function goal(s:State){
 const k=Math.floor(elapsed(s)/25)%3
 const d=scenario(s)
 const y=plus(s.year,24-elapsed(s)%25)
 const target:RegionId=d?.target??'latium'
 const home=(s.systems.world as WorldState).regions[target].owner==='rome'
 const conditions=[
  {label:'Controla '+regions[target].name,ok:home},
  {label:'Mantén trigo para medio año y evita la escasez',ok:!s.foodDeficit&&s.stock.wheat>=s.people*.275},
  {label:'Conserva 35 de influencia y 500 denarios',ok:s.influence>=35&&s.stock.coins>=500}]
 return {...conditions[k],year:y}
}
// La ficha de cierre y el veredicto comparten las mismas condiciones.
export function campaignGoals(s: State, d: Scenario) {
  const r = run(s)
  const owned = (s.systems.world as WorldState).regions[d.target].owner === 'rome'
  const required = Math.max(1, Math.floor(d.years / 50))
  const missing: string[] = []
  if(r.cohesion&&countLand(s)<r.cohesion)missing.push('territorios conservados: '+countLand(s)+' de '+r.cohesion)
  if (r.success < required) missing.push('hitos cumplidos: ' + r.success + ' de ' + required)
  if (s.foodDeficit) missing.push('escasez de trigo')
  if (r.legacy < 0) missing.push('legado negativo')
  if (r.unrest !== 0) missing.push('malestar sin resolver')
  const minimum = r.happinessGoal ?? 50
  const special = d.year === -133 && (s.journal.at(-1)?.happinessAfter ?? 0) < minimum
    ? 'felicidad inferior a ' + minimum
    : (d.year === -49 || d.year === 235) && r.legacy === 0 ? 'falta un legado positivo' : ''
  return { owned, missing, special }
}

export function legacyTarget(s:State){
 const r=run(s)
 const won=!!(s.systems.destiny as {won?:number}|undefined)?.won
 const victory=(r.success>=30||won)&&r.legacy>=0&&!s.foodDeficit
 const label='476 d. C. · '+r.success+'/30 hitos o una ambición cumplida'+(won?' ✓':'')+' · Legado '+r.legacy+' (mín. 0) · Sin escasez final'
 return {victory,label}
}
export function federation(s:State){
 const n=allies(s).length
 const happy=s.journal.at(-1)?.happinessAfter??0
 const ready=n>=2&&happy>=60&&!s.foodDeficit&&run(s).unrest===0&&run(s).legacy>=0&&s.stock.coins>=500
 return {ready,label:'Vía diplomática · Pactos '+n+'/2 · Ánimo '+happy+'/60 · 500 denarios · Sin hambre ni malestar y legado no negativo.'}
}
export function result(s: State) {
  const r = run(s), d = scenario(s)
  if (r.failed || s.people <= 0 || (s.systems.world as WorldState)?.regions.roma.owner !== 'rome') return 'Derrota'
  if (!d) return s.journal.at(-1)?.year===476 ? legacyTarget(s).victory ? 'Victoria' : 'Empate' : undefined
  if (!s.journal.length || s.journal.at(-1)!.year < deadline(d)) return undefined
  const { owned, missing, special } = campaignGoals(s, d)
  if(federation(s).ready)return 'Victoria'
  const stable = !missing.length
  return owned && stable && !special ? 'Victoria' : owned || stable ? 'Empate' : 'Derrota'
}

export function closingReason(s: State) {
  const d = scenario(s)
  if ((s.systems.world as WorldState).regions.roma.owner !== 'rome') return 'Roma ha caído.'
  if (s.people <= 0) return 'Roma se ha quedado sin habitantes.'
  const failed = run(s).failed
  if (failed) return failed + ' · Se ha agotado el plazo para recuperarte.'
  if (!d) return ''
  if(federation(s).ready)return 'Victoria de la federación · '+federation(s).label
  const { owned, missing, special } = campaignGoals(s, d)
  const control = (owned ? 'Roma controla ' : 'Roma no controla ') + regions[d.target].name + '.'
  if (special) missing.push(special)
  return control + (missing.length ? ' Objetivos pendientes: ' + missing.join(', ') + '.' : ' Se cumplen las condiciones de estabilidad.')
}
export function govern(s:State,mode:number){
 const r=run(s),c=chapter(s.year),senate=s.systems.senate as SenateState
 if(mode!==1&&mode!==2)return
 const stock={...s.stock},next={...r}
 let influence=s.influence,glory=s.glory,sen=senate
 if(c&&!r.plan){
  const key=mode===1?'coins':'wheat'
  const cost=price(s,mode)
  if(stock[key]<cost)return
  stock[key]-=cost;next.plan=mode
  if(mode===1)glory+=8
  else influence+=5
 }else{
  if(r.term>0)return
  if(mode===1){
   if(influence<8)return
   influence-=8
  }else{
   const cost=Math.max(15,Math.floor(stock.wheat*.16))
   if(stock.wheat<cost)return
   stock.wheat-=cost
  }
  next.votes=mode;next.term=10
  const sympathy={...senate.sympathy}
  for(const key of Object.keys(sympathy) as (keyof typeof sympathy)[]){
   const civil=['populares','plebeyos','plebe','familias'].includes(key)
   sympathy[key]=Math.max(-100,Math.min(100,(sympathy[key]??0)+(civil===(mode===2)?12:-8)))
  }
  sen={...senate,sympathy}
 }
 return {...s,stock,influence,glory,systems:{...s.systems,senate:{...sen,influence},timeline:next}}
}
export const price=(s:State,n:number)=>Math.max(25,Math.round((n===1?s.stock.coins:s.stock.wheat)*(n===1?.12:.25)))
export function timelineYear(s:State,mood:number){
 const r={...run(s)},lines:Chronicle[]=[],c=chapter(s.year)
 let glory=s.glory,influence=s.influence
 const stock={...s.stock}
 const say=(text:string,good=false)=>lines.push({text,tone:good?'good':'bad'})
 const dip=s.systems.diplomacy as DiplomacyState|undefined
 const wars=dip?Object.entries(dip.relations).filter(([id,v])=>v?.war&&isActive(id as FactionId,s.year)).length:0
 const land=countLand(s)
 // Sicilia: los contratos mercantiles permiten convertir reservas en liquidez.
 if(r.start===-264&&stock.coins<s.people*.28&&stock.wood>=1600&&stock.stone>=1600){
  const lot=Math.min(7000,Math.floor(Math.min(stock.wood,stock.stone)*.25))
  const income=Math.min(Math.round(lot*.75),Math.max(0,Math.min(storageCaps(s).coins,Math.floor(s.people*.28))-stock.coins))
  if(income>0){
   const units=Math.ceil(income/.75)
   stock.wood-=units;stock.stone-=units;stock.coins+=income
   say('Contratos de Sicilia · −'+units+' madera y piedra, +'+income+' denarios.',true)
  }
 }
 const payment=Math.min(r.arrears??0,Math.floor(Math.max(0,stock.coins-s.people*.075)*.15))
 if(payment){
  r.arrears=(r.arrears??0)-payment
  stock.coins-=payment
  if(!r.arrears||s.year%5===0)say('Pagos atrasados · −'+payment+' denarios. Pendiente '+r.arrears+'.',!r.arrears)
 }
 // La leva se contrae cuando el tesoro no puede sostener el ritmo ordinario.
 const campaign=Math.round(Math.min(wars,4)*s.people*(stock.coins<s.people*.25?.005:.012))
 const overhead=Math.round(Math.max(0,stock.coins-Math.max(4000,s.people*.75))*Math.min(.06,Math.max(0,land-3)*.003))
 if(campaign+overhead){
   const cost=Math.min(stock.coins,campaign+overhead)
   stock.coins-=cost
   if(cost>0&&s.year%5===0)say('Frentes abiertos ('+wars+') y administración provincial · −'+cost+' denarios.')
 }
 if(c){
  const [a,name]=c
  if(s.year===a-4)say(name+' · Alerta. Prepara la respuesta antes de '+t.monthless(a)+'.')
  if(s.year>=a){
   const cost=Math.max(1,Math.ceil(s.people*(s.year-a+1)*.00055))
   r.pressure+=Math.max(1,7+(s.foodDeficit?4:0)+(mood<35?3:0)-(r.plan===1?4:r.plan===2?3:0)-(r.votes===1?1:0))
   stock.coins=Math.max(0,stock.coins-cost)
   say(name+' · Presión '+r.pressure+'/60. Movilización −'+Math.min(Math.max(0,s.stock.coins-campaign-overhead),cost)+' denarios.')
   if(s.year===a+9){
    const good=r.pressure<60
    r.legacy+=good?1:-1
    r.last=name+(good?' superada. +1 de felicidad permanente.':' sin resolver. −1 de felicidad permanente.')
    say(r.last,good);r.plan=0;r.pressure=0
   }
  }
 }else{r.plan=0;r.pressure=0}
 if(r.term>0&&!--r.term){r.votes=0;lines.push({text:'Fin del mandato. Puedes renovar el gobierno.'})}
 const g=goal(s)
 if(g.year===s.year){
  if(g.ok){glory+=25;r.success++}else influence=Math.max(0,influence-5)
  say(g.label+(g.ok?' · Logrado. +25 de gloria.':' · Incumplido. Hasta −5 de influencia.'),g.ok)
 }
 r.hunger=s.foodDeficit?r.hunger+1:0
 if(r.debt>=3&&stock.coins===0&&s.buildings.some(b=>b.kind==='market'&&b.level>0)){
  const caps=storageCaps(s)
  const lot=Math.min(1800,Math.floor(stock.wood-caps.wood*.8),Math.floor(stock.stone-caps.stone*.8))
  if(lot>=100){
   const cash=Math.min(caps.coins,Math.floor(lot*.35))
   stock.wood-=lot;stock.stone-=lot;stock.coins+=cash
   say('Venta extraordinaria del mercado · −'+lot+' madera y piedra, +'+cash+' denarios. Se conserva el 80 % de capacidad.',true)
  }
 }
 r.debt=stock.coins===0?r.debt+1:0
 r.unrest=s.revolt||mood<15?r.unrest+1:0
 const loss=threats(r).find(([,n,end])=>n>=end)
 if(loss)r.failed=loss[0]
 if(warning(r))say(warning(r)+'. Evita otro año en estas condiciones.')
 return {state:{...s,stock,influence,glory,systems:{...s.systems,timeline:r}},chronicle:lines}
}

export function warVeto(s:State){
 const senate=s.systems.senate as SenateState|undefined
 if(!senate)return ''
 if(s.year>=-509&&s.year<-27){
  if(senate.vetoUntil>s.year)return 'El Senado ha vetado las nuevas guerras.'
  if(run(s).votes===2&&run(s).term>0)return 'Los tribunos vetan nuevas guerras durante el mandato civil.'
  if((senate.sympathy.populares??0)<-45||(senate.sympathy.optimates??0)<-45)return 'El Senado exige recuperar el apoyo de populares y optimates.'
 }
 if(s.year>=-27&&senate.ruler.crisis>0&&!senate.ruler.heir)return 'La corte bloquea nuevas guerras hasta resolver la sucesión.'
 return ''
}
