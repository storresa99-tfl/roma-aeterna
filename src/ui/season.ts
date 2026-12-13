import {destiny} from "../game/destiny"
import { empire } from '../game/imperium'
import type {State} from '../game/types'
import { chapter,deadline,goal,price,run,scenario,scenarios,warning,warVeto } from '../game/timeline'
import {esc} from './art/ornaments'
import { btn,num } from './format'
import { t } from '../data/text'
export function chooseStart(slot:string){
 return '<p>Elige la duración. Cada escenario tiene su propia puntuación y desenlace.</p><div class="season-list">'+
 btn('<b>Partida completa</b><span>753 a. C. – 476 d. C. · 1.229 años</span>','start-era',slot+'/-753','primary')+
 scenarios.map(d=>btn('<b>'+d.title+' · '+d.years+' años</b><span>'+t.monthless(d.year)+' – '+t.monthless(deadline(d))+'</span><span>'+d.goal+(d.year===-49?' y mantén 20 territorios':'')+'</span>','start-era',slot+'/'+d.year,'quiet')).join('')+'</div>'
}
export function summarySeason(s:State){
 const r=run(s),d=scenario(s),g=goal(s),c=chapter(s.year),risk=warning(r)
 if(destiny(s).demand)return btn("<strong>Ultimátum</strong><span>Responder ahora</span>","nx-open","","objective-chip","laurel")
 if(empire(s).rivalry)return btn('<strong>Rivalidad militar</strong><span>Responde en '+empire(s).grace+' años</span>','imp-open','','objective-chip','objective')
 return btn('<strong>'+(risk||c?.[1]||d?.title||'Hito de campaña')+'</strong><span>'+
 (c?'Presión '+r.pressure+'/60 · '+(r.plan?'Respuesta en curso':'Elige una respuesta'):g.label+' · '+t.monthless(g.year))+'</span>','council-open','','objective-chip','objective')
}
export function councilSeason(s:State){
 const d=scenario(s),r=run(s),c=chapter(s.year),g=goal(s)
 const imperial=s.year>=-27,monarchy=s.year<-509
 const choice=(n:number,name:string,detail:string)=>btn('<b>'+name+'</b><span>'+detail+'</span>','council-policy',String(n),'quiet')
 const archive='<p>Perder Roma o la población acaba la partida. También pierdes tras 10 años seguidos de hambre, 12 sin denarios o 6 en revuelta o con felicidad inferior a 15.</p>'
 return `<section class="card season-list"><h3>${d?.title??'Partida completa'}</h3>
 ${d?'<p>'+d.goal+(r.cohesion?' y mantén 20 territorios':'')+' · '+t.monthless(deadline(d))+'.'+(d.year===-133&&s.journal.length?' Último cierre: '+s.journal.at(-1)!.happinessAfter+' de '+(r.happinessGoal??50)+' de felicidad.':'')+'</p><details><summary>Cómo ganar · '+r.success+' hitos superados</summary><p>Además del objetivo necesitas '+(d.years===100?'2 hitos':'1 hito')+', sin hambre ni rebelión y con legado '+(d.year===235||d.year===-49?'positivo':'no negativo')+'. Si solo mantienes la región o estabilizas Roma, empatas.</p></details>':''}
 <p><b>${g.label}</b> · ${t.monthless(g.year)} +25 de gloria si lo logras. Si fallas, pierdes hasta 5 de influencia.</p>
 <details><summary>Costes del gobierno</summary><p>Cada frente abierto cuesta el 0,4 % de la población en denarios por año, hasta cuatro frentes. Desde el cuarto territorio se paga además el 0,1 % por territorio adicional de la caja que supere los 4.000 denarios, hasta el 1,8 %. Los impuestos máximos restan otro punto de felicidad por cada 1.800 habitantes, hasta 24.</p></details>
 ${warning(r)?'<strong>'+warning(r)+'</strong>':''}
 ${c?'<h3>'+c[1]+' · '+r.pressure+'/60</h3><p>Del '+t.monthless(c[0])+' al '+t.monthless(c[0]+9)+', la movilización consume más dinero cada año. La presión sube 7 al año, más si hay hambre o malestar. Mantén la presión por debajo de 60 al cierre para ganar 1 de felicidad permanente. Si no, pierdes 1.</p>'+
 (r.plan?'<b>'+c[r.plan+1]+' · En curso</b>':choice(1,c[2],'−'+num(price(s,1))+' denarios · +8 gloria · −4 presión anual')+choice(2,c[3],'−'+num(price(s,2))+' trigo · +5 influencia · −3 presión anual')):''}
 ${r.last?'<p>'+esc(r.last)+' Legado acumulado · '+r.legacy+'</p>':''}
 <details><summary>${monarchy?'Consejo de ancianos':imperial?'Emperador y corte':'Cónsules y tribunos'} · ${r.term?'Quedan '+r.term+' años':'Elegir mandato'}</summary>
 <p>La orientación dura diez años. El grupo favorecido gana 12 de simpatía y los demás pierden 8.</p>
 ${c&&!r.plan?'<p>Decide primero cómo responder a la crisis.</p>':r.term?'<b>'+(r.votes===1?'Defensa':'Abastecimiento')+'</b>':choice(1,monarchy?'Defender la ciudad':imperial?'Apoyar al ejército':'Elegir cónsules militares','−8 influencia · +8 % defensa · −1 presión anual')+choice(2,monarchy?'Proteger a las familias':imperial?'Favorecer a la plebe':'Respaldar a los tribunos','−'+num(Math.max(15,Math.floor(s.stock.wheat*.16)))+' trigo · +3 lealtad · −3 % impuestos · veto a nuevas guerras durante el mandato republicano')}
 </details>${warVeto(s)?'<p>'+warVeto(s)+'</p>':''}<details><summary>Condiciones de derrota</summary>${archive}</details></section>`
}
export function queueNotice(s:State){
 const stops=s.journal.at(-1)?.stops??[]
 const works=stops.some(x=>x.kind==='construction'),tech=stops.some(x=>x.kind==='research')
 const vacant=!s.works.length
 const idle=s.buildings.some(b=>b.kind==='academy'&&b.level>0)&&!(s.systems.research as {queue?:unknown[]})?.queue?.length
 return '<div class="button-row">'+(works||vacant?btn((works?'Obra terminada · ':'')+(vacant?'Sin obras · ':'')+'Construir','catalog','','quiet'):'')+
 (tech||idle?btn((tech?'Estudio terminado · ':'')+(idle?'Sin estudios · ':'')+'Academia','academy','','quiet'):'')+'</div>'
}
