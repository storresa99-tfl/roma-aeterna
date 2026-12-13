import { parallels } from './legacy'
import './imperium.css'
import { empire, eraOfRome, mandate, paths, regimes, resistanceLeague, treasury, citiesOf } from '../game/imperium'
import { goal, run, chapter } from '../game/timeline'
import { heroById } from '../data/heroes'
import { factions } from '../data/factions'
import { regions } from '../data/regions'
import { t } from '../data/text'
import { esc } from './art/ornaments'
import { btn, num } from './format'
import type { State } from '../game/types'
import type { WorldState } from '../game/world'
import type { HeroesState } from '../game/heroes'
import { heldRegions } from '../game/world'

export function advice(s:State):[string,string,string,string]{
 const x=empire(s),w=s.systems.world as WorldState
 const a=w.armies.find(a=>a.target&&w.regions[a.target].owner==='rome')
 const weak=citiesOf(s).find(c=>c.loyalty<25)
 if(x.rivalry)return [heroById[x.rivalry].name+' exige honores','Sus victorias le han dado influencia en el ejército. Quedan '+x.grace+' años.','Reconocer o relevar','imp-open']
 if(s.foodDeficit||run(s).hunger)return ['Falta trigo','La cosecha y las reservas no cubren el consumo. Importa trigo o amplía la producción.','Revisar el comercio','trade']
 if(a?.target)return ['Amenaza en '+regions[a.target].name,'El enemigo avanza hacia una plaza romana. Reúne tropas o prepara la defensa.','Ver el frente','map']
 if(chapter(s.year)&&!run(s).plan)return ['Crisis sin respuesta','La presión aumenta cada año. Elige cómo reducirla antes del desenlace.','Responder al Consejo','council-open']
 if(s.stock.coins<50&&s.journal.length)return ['Tesoro bajo','Revisa mantenimiento e ingresos antes de abrir otro frente.','Revisar impuestos','taxes']
 if(weak)return ['Malestar en '+regions[weak.region].name,'La lealtad ha bajado de 25. Revisa tributos, gobernador y tropas.','Ver provincias','provinces']
 if(x.wear>=35)return ['Desgaste de las obras','Faltan materiales o fondos. Repáralas antes de que afecten a la felicidad.','Ver conservación','imp-open']
 if(!s.works.length&&s.journal.length<5)return ['Roma necesita un plan','No hay obras en curso. Una cantera proporciona piedra para ampliar la ciudad.','Elegir obra','catalog']
 if(!mandate(s)||!x.path)return ['Define el rumbo de Roma','Tu gobierno puede elegir una prioridad y una medida propia de esta época.','Decidir ahora','imp-open']
 return [goal(s).label,'La próxima evaluación será en '+t.monthless(goal(s).year)+'. Puedes preparar la reserva y revisar las fronteras.','Consultar el mapa','map']
}
const action=(a:string,v:number,label:string,detail:string,disabled=false)=>
 '<button type="button" class="quiet imp-option" data-action="imp-'+a+'" data-value="'+v+'" '+(disabled?'disabled':'')+'><strong>'+esc(label)+'</strong><span>'+esc(detail)+'</span></button>'
export const adviceCard=(s:State)=>{
 const [what,why,label,id]=advice(s)
 return '<aside class="rome-advice"><strong>'+esc(what)+'</strong><p>'+esc(why)+'</p>'+btn(label,id,'','quiet')+'</aside>'
}
export function government(s:State){
 const x=empire(s),era=eraOfRome(s),d=regimes[era],p=mandate(s),z=treasury(s),league=resistanceLeague(s)
 const risk=x.rivalry
 return `<section class="imp">
 <header><small>${t.monthless(s.year)} · ${num(x.last.length)} territorios</small><h3>${d.name}</h3>
 <p>${paths[x.path][0]} · ${x.charter?'Revisión en '+x.charter+' años':'Orientación disponible'}</p></header>
 ${risk?`<article class="imp-risk"><h3>${heroById[risk].name} exige poder</h3><p>Sus tropas pierden 12 de moral en batalla. En ${x.grace} años sin respuesta comenzará una guerra civil de ocho años.</p>
 ${action('rival',1,'Conceder honores','−12 de influencia · conserva el mando',s.influence<12)}
 ${action('rival',2,'Relevar del mando','La fuerza pierde 15 de moral')}</article>`:''}
 ${x.captives.map((id,i)=>action('ransom',i,'Rescatar a '+heroById[id].name,'−100 denarios · vuelve a la reserva',s.stock.coins<100)).join('')}
 ${x.war?'<p role="alert">Guerra civil · '+x.war+' años. Menos lealtad, defensa y moral. Protege las ciudades con lealtad inferior a 20.</p>':''}
 <article><h3>${d.question}</h3><details><summary>Contexto histórico</summary><p>${parallels[era]}</p></details>
 ${p?'<b>'+d.options[p-1][0]+'</b><p>'+d.options[p-1][1]+'</p>':'<p>Elige una medida hasta el cambio de época.</p>'+d.options.map(([name,detail],i)=>action('policy',i+1,name,detail)).join('')}</article>
 <details ${!x.path?'open':''}><summary>Orientación · ${paths[x.path][0]}</summary><p>${paths[x.path][1]}</p>
 ${x.charter?'El compromiso dura 25 años. Después puedes cambiarlo.':'<p>Elige una orientación exclusiva para los próximos 25 años.</p>'+paths.slice(1).map(([name,detail],i)=>action('path',i+1,name,detail)).join('')}</details>
 ${btn("Objetivos, familia y provincias","nx-open","","quiet")}
 <details><summary>Hacienda · ${num(z.total)} denarios al año</summary>
 <p>Conservación ${z.upkeep} · Transporte ${z.transport} · Corrupción ${z.waste}. El coste depende de los niveles construidos, la distancia y las provincias poco leales sin gobernador.</p>
 <p>Materiales por año · ${z.materials} de madera y ${z.materials} de piedra. Desgaste ${x.wear}/100. Reduce la producción de ambos materiales hasta un 20 % y resta 3 de felicidad a partir de 60.</p>
 ${x.wear?action('repair',0,'Reparar ahora','−'+z.repair+' de madera y piedra',s.stock.wood<z.repair||s.stock.stone<z.repair):''}
 <p>Rutas de trigo · ${z.grain} de ${z.need}. Coste extra de abasto local · ${num(z.short*Math.floor(s.people*.005))} de trigo por año.</p>
 ${btn('Comercio','trade','','quiet')}
 ${x.debased?'<p>Moneda devaluada · '+x.debased+' años. −12 % impuestos y −2 felicidad.</p>':era>=5?action('mint',0,'Devaluar la moneda','Con menos de 500 denarios · +300 ahora, −12 % impuestos y −2 felicidad por 10 años',s.stock.coins>=500):''}</details>
 <details><summary>Fronteras · ${league.fronts.length} guerras</summary>
 <p>Movilización · ${x.streak}/20. Con más de cinco territorios, las victorias seguidas atraen fuerzas mayores. Cada año resta un punto y una derrota reinicia la cuenta. No se aplica en dificultad inicial.</p>
 <p>Alarma exterior · ${x.fear}/100. Cada victoria ofensiva suma 14 y cada año resta 2. A partir de 45 o con tres guerras, dos o más potencias hostiles pueden coordinarse.</p>
 <p>${league.members.length?'Coalición · '+league.members.map(id=>factions[id].name).join(', '):'Sin coalición activa.'}</p>
 <p>${x.scar?'Secuelas · −4 moral durante '+x.scar+' años. ':''}Estandartes perdidos · ${x.standards}. Cada uno resta 1 de moral hasta un máximo de 4.</p>
 ${x.standards?action('recover',0,'Recuperar un estandarte','−8 de influencia',s.influence<8):''}
 ${btn('Ver fronteras','map','','quiet')}</details>
 ${btn('Crónica de Roma','imp-history','','primary','journal')}${btn('Consejo de Roma','council-open','','quiet')}
 </section>`
}
export function progressive(s:State,id:string){
 const years=s.journal.length
 if(run(s).start!==-753||years>=10)return true
 if(id==='provinces')return heldRegions(s.systems.world as WorldState).length>1
 if(id==='heroes')return years>=5||(s.systems.heroes as HeroesState).available.length>0
 if(id==='trade'||id==='diplomacy')return years>=5||heldRegions(s.systems.world as WorldState).length>1
 if(id==='senate')return years>=3
 return true
}
