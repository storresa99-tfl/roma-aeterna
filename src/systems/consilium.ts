import {projection} from '../game/veritas'
import {legacyTarget,scenario,elapsed,federation,run} from '../game/timeline'
import {registerPage,registerSystem,pendingDecisions} from './registry'
import {dipWorld} from './politics'
import {canRenew,renewTreaty,type DiplomacyState} from '../game/diplomacy'
import {factionIds,type Chronicle} from '../game/contracts'
import {taxBands} from '../data/rules'
import {type State} from '../game/types'
import {decide} from '../game/destiny'
import {citiesOf,empire,resistanceLeague} from '../game/imperium'
import {economy,populationForecast} from '../game/year'
import {dispatch} from '../game/city'
import {result} from '../game/timeline'
import {strategyOf} from '../game/strategy'
import type {TradeState} from '../game/trade'
import {btn,num} from '../ui/format'
import {t} from '../data/text'
import {esc} from '../ui/art/ornaments'
import {quickPause} from './quick-years'
import '../ui/consilium.css'
const choices={works:'Obras · ampliar granjas y almacenes',town:'Gobernadores · asignar especialidades',treaty:'Renovar pactos al vencer',repairs:'Conservación · reparar con desgaste de 40',flags:'Recuperar estandartes con influencia de 50'}
type Choice=keyof typeof choices
const prefs=(s:State)=>(s.systems.consilium??[]) as Choice[]
export function preview(s:State,rate:number){
 const a={...s,tax:rate},e=economy(a)
 const out=projection(a)
 if(out.count)return {money:out.state.stock.coins-s.stock.coins,food:out.state.stock.wheat-s.stock.wheat,mood:e.mood.score,people:out.state.people-s.people}
 return {money:e.netTaxes-e.upkeep,food:e.gross.wheat-e.grain,mood:e.mood.score,people:populationForecast(a,e).people-s.people}
}
registerSystem({key:'consilium',order:9,init:()=>[],validate:v=>Array.isArray(v)&&v.every(k=>typeof k==='string'&&Object.hasOwn(choices,k))&&new Set(v).size===v.length,
 year:(s,ctx)=>{
  const p=prefs(s),chronicle:Chronicle[]=[]
  if(!p.length||s.revolt)return {state:s}
  const tell=(text:string)=>chronicle.push({text:'Consejo · '+text,tone:'neutral'})
  if(p.includes('treaty')&&s.stock.coins>600){
   const slice=s.systems.diplomacy as DiplomacyState
   for(const f of factionIds){
    const tr=slice.relations[f]?.treaties.find(t=>canRenew(slice,f,t.kind,s.year))
    if(!tr)continue
    const r=renewTreaty(slice,f,tr.kind,{...ctx,coins:s.stock.coins,world:dipWorld(s,ctx.mods)})
    if(r.accepted){s={...s,stock:{...s.stock,coins:s.stock.coins-(r.cost?.coins??0)},systems:{...s.systems,diplomacy:r.slice}};tell(r.message);break}
   }
  }
  if(p.includes('town')&&s.stock.coins>=1000){
   const c=citiesOf(s).find(c=>!(s.systems.destiny as {specialties:Record<string,number>}).specialties[c.region])
   if(c){const n=decide(s,'town',(s.foodDeficit||s.stock.wheat<s.people?1:s.stock.coins<s.people*.5?2:3)+'/'+c.region);if(n){s=n;tell('Nueva especialidad provincial · −100 denarios.')}}
  }
  if(p.includes('works')&&!s.works.length&&s.stock.coins>=500){
   const report=economy(s)
   const priority=s.foodDeficit||report.wheatPotential<report.grain*1.1?'farm':s.stock.wheat>=report.caps.wheat*.95?'granary':s.people>=report.housing*.94?'house':''
   const b=s.buildings.find(b=>b.kind===priority&&b.level>0)
   if(b)try{const n=dispatch(s,{kind:'upgrade',id:b.id});if(n.stock.coins>=Math.max(300,report.upkeep*2,s.stock.coins*.75)&&n.stock.wood>=Math.max(20,s.stock.wood*.6)&&n.stock.stone>=Math.max(20,s.stock.stone*.6)){s=n;tell('Ampliación iniciada.')}}
   catch{/* La obra sigue bloqueada. */}
  }
  return {state:s,chronicle}
 }})
import {enact} from '../game/imperium'
registerSystem({key:'steward',order:93,init:()=>0,validate:v=>v===0,year:s=>{
 const p=prefs(s),chronicle:Chronicle[]=[]
 if(p.includes('flags')&&s.influence>=50&&empire(s).standards){const recovery=enact(s,'recover',0);if(recovery)s=recovery;if(recovery)chronicle.push({text:'Consejo · Estandarte recuperado por 8 de influencia.'})}
 if(p.includes('repairs')&&empire(s).wear>=40&&s.stock.wood>=70&&s.stock.stone>=70){const repair=enact(s,'repair',0);if(repair)s=repair;if(repair)chronicle.push({text:'Consejo · Obras restauradas.'})}
 return {state:s,chronicle}
}})
const delta=(n:number)=>(n>0?'+':'')+num(n)
const guide=[['Fundación','overview'],['Alimentación','metric'],['Construcción','catalog'],['Economía','cc-economy'],['Amenazas','map'],['Ejército','army'],['Diplomacia','diplomacy'],['Expansión','map'],['Provincias','provinces'],['Política','senate']]
export function command(s:State){
 const q=quickPause(s),a=preview(s,s.tax),st=strategyOf(s),war=resistanceLeague(s),weak=citiesOf(s).filter(c=>c.loyalty<45)
 const reports=s.journal.slice(-12)
 const advisors=[
 ['Hacienda',a.money<0?'El gasto supera el ingreso. Compara los impuestos antes de subirlos.':'Revisa el margen antes de ampliar el ejército.','cc-economy'],
 ['Ejército',war.fronts.length+' guerras abiertas. '+(war.fronts.length>1?'Cierra un frente para reducir la presión.':'Revisa guarniciones y reservas.'),'army'],
 ['Política','Popularidad '+st.popularity+'. '+(empire(s).rivalry?'Un general exige honores. Actúa antes de la ruptura.':'Comprueba el apoyo del Senado.'),'imp-open'],
 ['Diplomacia',war.members.length?'Una coalición amenaza las fronteras. Negocia un pacto.':'Compara alianzas y acceso comercial.','diplomacy'],
 ['Urbanismo',s.works.length?s.works.length+' obras en marcha. Comprueba los plazos.':'Sin obras. Revisa la producción de alimentos.','catalog'],
 ['Provincias',weak.length?weak.length+' plazas con baja lealtad. Reduce el tributo o envía un gobernador.':'Revisa la integración antes de expandirte.','provinces']]
 const selected=guide.findIndex((_,i)=>[false,s.people<500,!s.buildings.some(b=>b.kind==='quarry'),s.journal.length<5,!!q,!empire(s).victories,!st.signed||!Object.keys(st.signed).length,!citiesOf(s).length,citiesOf(s).length<3,true][i])
 return `<section class="imp cc"><header><small>Consilium · ${t.monthless(s.year)}</small><h3>Estado de Roma</h3><div class="cc-grid">${[['Tesoro',s.stock.coins,delta(a.money)],['Trigo',s.stock.wheat,delta(a.food)],['Población',s.people,delta(a.people)],['Felicidad',a.mood,'/100']].map(([label,n,d])=>`<div>${label}<b>${Number(n).toLocaleString('es-ES')}</b>${d}</div>`).join('')}</div></header>
 <p>Atrasos municipales · ${num(run(s).arrears??0)} denarios. Se destina hasta el 15 % de la caja por encima de la reserva. Tras tres años sin liquidez, el mercado puede vender excedentes de madera y piedra por encima del 80 %. Los atrasos reducen la felicidad.</p><small>Previsión al cierre sin nuevas órdenes. Si hay una decisión pendiente se muestra el balance básico.
 </small>${q.includes('Senado')?btn('Atender al Senado','senate','state','primary'):''}
 ${btn('Proyectar hasta 25 años','cc-forecast','','quiet')}<small></small>
 <aside class="rome-advice"><b>${esc(q||'Sin urgencias')} · ${pendingDecisions(s).length} decisiones</b><p>${esc(advisors[a.food<0?4:weak.length?5:war.fronts.length?1:0][1])}</p></aside>
 <label class="control">Impuestos<select data-change="tax">${taxBands.map((b,i)=>`<option value="${i}" ${i===s.tax?'selected':''}>× ${b.rate}</option>`).join('')}</select></label>
 <div class="cc-row">${btn('Previsión fiscal','cc-economy','','primary')}${btn('Delegar','cc-auto','','quiet')}</div>
 ${btn('Fondo municipal · Barrios y regadío','fund-open','','quiet')}
 ${btn('Universalis · Mundo y sociedad','uni-open','','quiet')}
 <article><h3>${scenario(s)?.title??'Victoria de Roma'}</h3><p>${scenario(s)?.goal??legacyTarget(s).label}</p><p>${scenario(s)?federation(s).label:'Si sobrevives sin cumplir la meta, obtendrás un empate.'}</p>
 <details><summary>Delegar hasta el hito · máximo ${25-elapsed(s)%25} años</summary><p>El consejo decidirá impuestos, obras, comercio, política, conflictos y eventos. Se detiene ante riesgo grave o al final del capítulo.</p>
 ${btn('Priorizar obras','mandate-years','builder','quiet')}${btn('Gobierno equilibrado','mandate-years','balanced','quiet')}</details></article>
 <article><h3>Tiempo</h3><div class="cc-row">${[1,5,10,25].map(n=>btn(n+' a.','cc-step',String(n),'quiet')).join('')}</div><small>Los saltos se detienen ante riesgos. Los avisos se conservan en el diario.</small></article>
 <details><summary>Seis consejeros</summary>${advisors.map(([name,why,id])=>btn('<b>'+name+'</b><span>'+why+'</span>',id,'','quiet imp-option')).join('')}</details>
 <details><summary>Guía · ${guide[selected][0]}</summary>${guide.map(([name,id],i)=>btn((i===selected?'➜ ':'')+(i+1)+' · '+name,id,id==='metric'?'wheat':'','quiet')).join('')}</details>
 ${reports.length?`<article><b>Tesoro · ${reports.length} cierres</b><div class="cc-bars">${reports.map(r=>`<i title="${t.monthless(r.year)} · ${delta(r.delta.coins)}" style="height:${Math.max(3,Math.abs(r.delta.coins)*90/Math.max(1,...reports.map(v=>Math.abs(v.delta.coins))))}%;background:${r.delta.coins<0?'#ab382c':'#548574'}"></i>`).join('')}</div><small>Ingresos netos en verde, pérdidas en rojo.</small></article>`:''}</section>`
}
registerPage({id:'command',prefixes:['cc-'],title:(_,v)=>v==='forecast'?'Proyección':v==='auto'?'Delegación':v==='economy'?'Previsión fiscal':'Centro de mando',
 render:(s,v)=>(['auto','economy','forecast'].includes(v)?btn('Volver al centro de mando','cc-open','','quiet'):'')+(v==='forecast'?outlook(s):v==='economy'?`<section class="imp"><p>Saldo al cierre, ánimo actual y cambio de población. Si una decisión impide avanzar, se muestra el balance básico.</p>${taxBands.map((b,i)=>{const a=preview(s,i);return btn('<b>'+(i===s.tax?'Actual · ':'')+'Impuestos × '+b.rate+'</b><span>'+delta(a.money)+' denarios · '+a.mood+' felicidad · '+delta(a.people)+' habitantes</span>','cc-tax',String(i),'quiet imp-option')}).join('')}</section>`:v==='auto'?`<section class="imp"><p>Acciones anuales opcionales con cargo a las reservas. Como máximo una obra, una especialización y un pacto por año.</p>${Object.entries(choices).map(([k,label])=>btn((prefs(s).includes(k as Choice)?'✓ ':'○ ')+label,'cc-pref',k,'quiet')).join('')}${btn(((s.systems.trade as TradeState).autoSell?'✓ ':'○ ')+'Vender excedentes en el mercado','cc-sell','','quiet')}</section>`:command(s)),
 click:(id,v,s)=>{
  if(['cc-open','cc-auto','cc-economy','cc-forecast'].includes(id))return {open:{page:'command',value:id.slice(3)}}
  if(result(s)||s.journal.at(-1)?.year===476)return
  if(id==='cc-tax'&&/^[0-4]$/.test(v))return {state:dispatch(s,{kind:'tax',value:Number(v)})}
  if(id==='cc-sell'){const tr=s.systems.trade as TradeState;return {state:{...s,systems:{...s.systems,trade:{...tr,autoSell:!tr.autoSell}}}}}
  if(id==='cc-pref'&&Object.hasOwn(choices,v)){const p=prefs(s),k=v as Choice;return {state:{...s,systems:{...s.systems,consilium:p.includes(k)?p.filter(t=>t!==k):[...p,k]}}}}
 }})

function outlook(s:State){
 const {state,count}=projection(s,25)
 const rows=state.journal.slice(s.journal.length)
 return `<section class="imp"><article><h3>${count} de 25 años proyectados</h3><p>Sin nuevas órdenes. Se detiene ante decisiones, crisis o final de partida. No altera tu partida.</p>
 ${rows.map(r=>`<p><b>${t.monthless(r.year)}</b> · Tesoro ${delta(r.delta.coins)} · Trigo ${delta(r.delta.wheat)}</p>`).join('')}
 ${btn('Centro de mando','cc-open','','quiet')}</article></section>`
}
