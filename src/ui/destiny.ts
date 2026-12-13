import {ambitions,annualLevy,destiny,houses,progress,trades} from '../game/destiny'
import {citiesOf,empire} from '../game/imperium'
import {regions} from '../data/regions'
import {factions} from '../data/factions'
import {t} from '../data/text'
import {serial} from '../game/timeline'
import type {State} from '../game/types'
import {btn} from './format'
import {powerSaver} from './settings-power'
import {musicOn} from './music'
const option=(a:string,v:string,label:string,detail:string,disabled=false)=>
 `<button type="button" class="quiet imp-option" data-action="nx-${a}" data-value="${v}" ${disabled?'disabled':''}><strong>${label}</strong><span>${detail}</span></button>`
export function achievement(s:State){
 const x=destiny(s)
 return x.won?`<p>Victoria de objetivo · ${ambitions[x.ambition]} · ${t.monthless(x.won)}</p>`:''
}
export function destinyPage(s:State){
 const x=destiny(s),g=progress(s),d=x.demand,cs=citiesOf(s)
 const tutorial=!x.ambition?['Elige un objetivo','Conserva sus requisitos durante doce cierres consecutivos.','']:!empire(s).path?['Escoge una orientación','Ajusta los beneficios a tu objetivo.','imp-open']:!cs.length?['Explora las fronteras','Localiza una ciudad que puedas administrar.','map']:['Revisa el progreso','Comprueba tus cifras antes de cerrar el año.',['','map','trade','diplomacy','provinces'][x.ambition]]
 return `<section class="imp nx"><header><small>${t.monthless(s.year)} · ${cs.length} ciudades</small><h3>${ambitions[x.ambition]}</h3>
 <p>${x.won?'Victoria de objetivo en '+t.monthless(x.won):x.ambition?x.streak+' de 12 años consecutivos':'Cuatro caminos para Roma'}</p></header>
 ${d?`<article class="imp-risk"><h3>Ultimátum · ${factions[d.id].name}</h3><p>Reclaman una compensación por ${regions[d.region].name}. Quedan ${Math.max(1,3-serial(s.year)+serial(d.year))} cierres. El silencio equivale a rechazar.</p>${option('reply','1','Compensar','−'+d.cost+' denarios · +25 relación este turno',s.stock.coins<d.cost)}${option('reply','2','Rechazar','−30 relación este turno y ocho años de embargo')}</article>`:''}
 <aside class="rome-advice"><b>${tutorial[0]}</b><p>${tutorial[1]}</p>${tutorial[2]?btn('Ir al siguiente paso',tutorial[2],'','quiet'):''}</aside>
 <article><h3>Objetivo de la partida</h3><p>La elección es permanente. Mantén la meta doce años sin guerra civil para ganar 100 de gloria. La partida y las condiciones del escenario siguen vigentes.</p>
 ${g.map((o,i)=>{const label=o.value+' / '+o.goal+' '+o.label
 return !x.ambition?option('goal',String(i+1),ambitions[i+1],label):i+1===x.ambition?`<p>${label}</p><progress value="${Math.min(o.goal,o.value)}" max="${o.goal}" aria-label="Progreso"></progress>`:''}).join('')}</article>
 <details><summary>Casa y sucesión · ${houses[x.house]}</summary><p>Una alianza matrimonial cuesta 150 denarios. Un hijo o heredero adoptivo conserva el pacto. Un general o una sucesión sin heredero lo rompe.</p>
 ${houses.slice(1).map((name,i)=>{const detail=['+12 % comercio · −3 moral','+3 felicidad · +6 % mantenimiento','+2 lealtad · −5 % impuestos'][i]
 return x.house?x.house===i+1?'<p>Generación '+x.generations+' · '+detail+'</p>':'':option('house',String(i+1),name,detail,s.stock.coins<150)}).join('')}</details>
 <details><summary>Especialización provincial · ${Object.keys(x.specialties).length}</summary>
 <p>100 denarios al fundar y 3 por año. Una elección por ciudad mientras siga en Roma. Cada oficio suma hasta cinco veces. El recargo por grandes reservas ahora sería de ${annualLevy(s)} denarios al año.</p>
 ${cs.map(c=>{const n=x.specialties[c.region];return `<details><summary>${regions[c.region].name} · ${trades[n??0]}</summary>${trades.slice(1).map((name,i)=>{const bonus=['+4 % trigo','+5 % comercio','+3,5 % investigación'][i];return n?n===i+1?bonus:'':option('town',(i+1)+'/'+c.region,name,bonus,s.stock.coins<100)}).join('')}</details>`}).join('')||'Necesitas una ciudad sujeta.'}</details>
 <details><summary>Presión exterior y fiscal · ${['Suave','Normal','Intensa'][x.pressure]}</summary><p>La victoria de objetivo otorga 75, 100 o 125 de gloria según la presión. Ajusta los refuerzos rivales y el recargo del tesoro a partir de seis ciudades y 10.000 denarios.</p>
 ${['Suave','Normal','Intensa'].map((n,i)=>option('pressure',String(i),n,['−16 % refuerzos · mitad del recargo','Valores habituales','+16 % refuerzos · +50 % recargo'][i],x.pressure===i)).join('')}</details>
 ${btn(musicOn()?'Silenciar música':'Activar música ambiental','nx-music','','quiet')}
 ${btn(powerSaver.get()?'Desactivar ahorro de batería':'Activar ahorro de batería','nx-power','','quiet')}
 ${btn('Crónica de Roma','imp-history','','quiet')}</section>`
}
