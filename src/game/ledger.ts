import type { State } from './types'
import { resources } from '../data/rules'
import { resourceText,t } from '../data/text'
import { regions } from '../data/regions'
import type { SubjectsState } from './subjects'
type Line=[string,number]
export type Ledger=Record<string,Line[]>
const labels:Record<string,string>={...resourceText,influence:'Influencia',glory:'Gloria',population:'Población',happiness:'Felicidad'}
const sources:Record<string,string>={destiny:'Administración y especialización',imperium:'Conservación, suministros y corrupción',world:'Fronteras',events:'Sucesos',campaign:'Campaña',trade:'Comercio',army:'Ejército',heroes:'Héroes',diplomacy:'Diplomacia',strategy:'Consejo',subjects:'Provincias',senate:'Senado',timeline:'Frentes, administración, crisis e hitos',research:'Academia',cityBuildings:'Edificios',tax:'Impuestos',production:'Producción',food:'Consumo',costs:'Mantenimiento',overflow:'Excedentes perdidos',sales:'Venta de excedentes',missing:'Consumo no cubierto',growth:'Balance demográfico',mood:'Cambios de bienestar'}
export function record(book:Ledger,k:string,source:string,n:number){
 if(n&&Number.isFinite(n))(book[k]??=[]).push([source,n])
}
export function measures(s:State){
 return {...s.stock,population:s.people,glory:s.glory,influence:s.influence}
}
export function compare(book:Ledger,a:ReturnType<typeof measures>,s:State,source:string){
 const b=measures(s)
 for(const k of [...resources,'population','glory','influence'] as const)record(book,k,source,b[k]-a[k])
}
const cities=(s:State)=>(s.systems.subjects as SubjectsState|undefined)?.cities??[]
export function provinces(book:Ledger,a:State,b:State){
 for(const c of cities(b)){
  const old=cities(a).find(o=>o.region===c.region)
  if(old)record(book,c.region,'subjects',c.loyalty-old.loyalty)
 }
}
const safe=(s:State,k:string)=>{
 const v=(s.systems.balance as Ledger|undefined)?.[k]
 return Array.isArray(v)?v.filter(x=>Array.isArray(x)&&typeof x[0]==='string'&&Number.isFinite(x[1])):[]
}
const reason=([key,n]:Line)=>(Object.hasOwn(sources,key)?sources[key]:'Otros ajustes')+' '+(n>0?'+':'')+n.toLocaleString('es-ES',{maximumFractionDigits:2})
export function balance(s:State,k:string){
 const entry=s.journal.at(-1),lines=safe(s,k)
 if(!entry||!lines.length)return ''
 return '<section class="card"><strong>'+t.monthless(entry.year)+' · Balance del cierre</strong><p>'+lines.map(reason).join(' · ')+'</p></section>'
}
export function losses(s:State){
 const out:string[]=[]
 const values:Record<string,number>={...measures(s),happiness:s.journal.at(-1)?.happinessAfter??0}
 for(const [k,label] of Object.entries(labels)){
  const list=safe(s,k),net=list.reduce((a,x)=>a+x[1],0)
  if(net<0&&-net>=(values[k]-net)*.2)out.push(label+' '+net+' · '+reason(list.sort((a,b)=>a[1]-b[1])[0]))
 }
 for(const c of cities(s))if((safe(s,c.region)[0]?.[1]??0)<=-10)out.push('Lealtad en '+regions[c.region].name+' · '+reason(safe(s,c.region)[0]))
 return out.length?'<p class="card">'+out.join('<br>')+'</p>':''
}
