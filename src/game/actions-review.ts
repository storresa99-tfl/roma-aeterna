import type {State} from './types'
import {orderForce,type ArmyState,type Force} from './army'
import {regionIds} from './contracts'
import {regions} from '../data/regions'
import type {WorldState} from './world'
import {heroById} from '../data/heroes'

const forces=(s:State)=>{
 const a=s.systems.army as ArmyState|undefined
 return a?[...a.armies,...a.fleets]:[]
}
type Prior=Pick<Force,'id'|'orders'|'target'|'forced'|'location'>
export function previousOrders(s:State):Prior[]{
 const items=s.systems.marchUndo
 if(!Array.isArray(items))return []
 const army=forces(s)
 return items.filter(o=>o&&['stay','patrol','march'].includes(o.orders)&&(!o.target||regionIds.includes(o.target))&&
   army.some(f=>f.id===o.id&&f.location===o.location&&f.orders==='march'))
}
export function remember(a:State,b:State){
 if(a.year!==b.year||a.systems.army===b.systems.army)return b
 const list=previousOrders(b)
 for(const f of forces(b)){
  if(f.orders!=='march'||list.some(o=>o.id===f.id))continue
  const p=forces(a).find(o=>o.id===f.id&&o.location===f.location)
  if(!p||p.orders==='siege'||(p.orders===f.orders&&p.target===f.target&&p.forced===f.forced))continue
  const {id,location,orders,target,forced}=p
  list.push({id,location,orders,target,forced})
 }
 return {...b,systems:{...b.systems,marchUndo:list}}
}
export function undoMarch(s:State,id:string){
 const list=previousOrders(s),old=list.find(o=>o.id===id)
 if(!old)return s
 const result=orderForce(s.systems.army as ArmyState,id,old.orders,old.target,old.forced===true)
 if(!result.ok)return s
 return {...s,systems:{...s.systems,army:result.slice,marchUndo:list.filter(o=>o.id!==id)}}
}
export function costs(a:State,b:State,action=''){
 const lines:string[]=[],amount=a.stock.coins-b.stock.coins
 if(amount>a.stock.coins*.3&&a.year===b.year&&!action.startsWith('battle-')&&action!=='event-choose')lines.push('Gastarás '+amount+' de '+a.stock.coins+' denarios. Quedarán '+b.stock.coins+'.')
 if(action==='army-general')for(const f of forces(a)){
  if(f.general&&forces(b).find(o=>o.id===f.id)?.general!==f.general)lines.push((heroById[f.general]?.name??'El general')+' dejará el mando de '+f.name+'. Perderás sus bonificaciones.')
 }
 if(action.startsWith('diplo-')&&action!=='diplo-negotiate-send'){
  const w=(s:State)=>(s.systems.world as WorldState).regions
  for(const id of regionIds)if(w(a)[id].owner==='rome'&&w(b)[id].owner!=='rome')lines.push('Cedes '+regions[id].name+' y pierdes sus ingresos y control.')
 }
 return lines.join('\n')
}
