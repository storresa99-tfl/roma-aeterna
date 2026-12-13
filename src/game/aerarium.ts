import type {State} from './types'
import {storageCaps} from './city'
import type {Chronicle} from './contracts'
export type Works={level:number;focus:number}
export const program=(s:State):Works=>(s.systems.aerarium as Works)??{level:0,focus:0}
export function civicYear(s:State){
 const w=program(s),stock={...s.stock},caps=storageCaps(s),chronicle:Chronicle[]=[]
 let level=w.level
 const report=(text:string)=>chronicle.push({text,tone:'neutral'})
 if(w.focus!==2&&s.year%5===0&&s.people>=2000){
  const lot=Math.min(...(['wood','stone'] as const).map(k=>Math.floor((stock[k]-.55*caps[k])*.6)))
  const price=Math.round(lot*.09)
  if(lot>=250&&stock.coins-price>=Math.max(1500,s.people*.16)){
   stock.wood-=lot;stock.stone-=lot;stock.coins-=price
   level=Math.min(12,level+1)
   report('Obras públicas · '+(w.focus?'Regadío':'Barrios')+' · −'+lot+' madera y piedra, −'+price+' denarios · +12 gloria.')
   s={...s,glory:s.glory+12}
  }else if(level>0){level--;report('Sin mantenimiento para las obras públicas · −1 nivel.')}
 }
 if(s.tax===0&&s.stock.coins<Math.max(100,s.people*.2)&&s.year%3===0)report('Recaudación mínima. Revisa los impuestos para evitar la bancarrota.')
 return {state:{...s,stock,systems:{...s.systems,aerarium:{...w,level}}},chronicle}
}
