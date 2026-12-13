import { battleLegacy, empireYear, founding, legacyMods, validEmpire } from '../game/imperium'
import { registerSystem } from './registry'

registerSystem({
 key:'imperium',order:95,init:founding,validate:validEmpire,
 year:empireYear,mods:legacyMods,onBattle:battleLegacy,
})

import { registerPage } from './registry'
import { government } from '../ui/imperium'
import { enact } from '../game/imperium'
import { result } from '../game/timeline'
registerPage({
 id:'imperium',title:()=> 'Gobierno de Roma',prefixes:['imp-'],
 render:government,
 click:(id,v,s)=>{
   if(id==='imp-open')return {open:{page:'imperium'}}
   if(id==='imp-history')return {open:{page:'legacy'}}
   if(result(s)||s.journal.at(-1)?.year===476)return {toast:{message:'La campaña ha terminado.'}}
   if((id==='imp-policy'||id==='imp-path'||id==='imp-rival')&&typeof window!=='undefined'&&!window.confirm(id==='imp-policy'?'¿Aplicar esta medida hasta la próxima época?':id==='imp-path'?'¿Adoptar esta orientación durante 25 años?':'¿Confirmar la decisión sobre el mando?'))return
   const next=enact(s,id.slice(4),Number(v))
   return next?{state:next,toast:{message:'Decisión registrada.',kind:'ok'}}:{toast:{message:'Esta opción ya no está disponible.',kind:'error'}}
 },
})

import { legacyPage,mountLegacy } from '../ui/legacy'
registerPage({id:'legacy',title:()=> 'Crónica de Roma',render:legacyPage,mount:mountLegacy})
