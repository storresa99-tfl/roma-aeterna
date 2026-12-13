import {registerSystem,registerPage} from './registry'
import {program,civicYear,type Works} from '../game/aerarium'
import {btn} from '../ui/format'
import {result} from '../game/timeline'
registerSystem({key:'aerarium',order:94,init:()=>({level:0,focus:0}),validate:v=>{
 const x=v as Works
 return !!x&&Number.isInteger(x.level)&&x.level>=0&&x.level<=12&&[0,1,2].includes(x.focus)
},year:civicYear,mods:s=>{
 const w=program(s)
 return {'production.wheat':w.focus===1?w.level*.025:0,happiness:w.focus===0?Math.floor(w.level/3):0}
}})
registerPage({id:'municipium',prefixes:['fund-'],title:()=> 'Obras públicas',render:s=>{
 const w=program(s)
 return `<section class="imp"><article><h3>Fondo municipal · ${w.level}/12</h3>
 <p>Cada cinco años a partir de 2.000 habitantes se usa el 60 % del excedente común de madera y piedra sobre el 55 % de capacidad. Mínimo 250 de cada material. Cada 100 pares cuestan 9 denarios. Se protegen 1.500 denarios o el 16 % de la población, lo que sea mayor.</p>
 <p>Obra realizada · +12 gloria y +1 nivel. Sin fondos pierdes un nivel. Al suspender, se conservan los niveles sin efectos.</p>
 ${['Barrios · +450 plazas por nivel y +1 ánimo cada tres niveles','Regadío · +2,5 % trigo por nivel','Suspender'].map((a,i)=>btn((w.focus===i?'✓ ':'')+a,'fund-plan',String(i),'quiet')).join('')}</article></section>`
},click:(action,v,s)=>{if(action==='fund-open')return {open:{page:'municipium'}};if(!result(s)&&['0','1','2'].includes(v))return {state:{...s,systems:{...s.systems,aerarium:{...program(s),focus:Number(v)}}}}}})
