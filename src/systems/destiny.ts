import {destinyYear,destinyMods,initialDestiny,validDestiny} from '../game/destiny'
import {registerSystem} from './registry'
registerSystem({key:'destiny',order:94,init:initialDestiny,year:destinyYear,mods:destinyMods,validate:validDestiny})

import {registerPage} from './registry'
import {decide} from '../game/destiny'
import {result} from '../game/timeline'
import {destinyPage} from '../ui/destiny'
import {toggleScore} from '../ui/music'
import {powerSaver} from '../ui/settings-power'
registerPage({
 id:'destiny',title:()=> 'El destino de Roma',prefixes:['nx-'],render:destinyPage,
 click:(id,v,s)=>{
  if(id==='nx-open')return {open:{page:'destiny'}}
  if(id==='nx-music'){toggleScore();return {}}
  if(id==='nx-power'){powerSaver.set(!powerSaver.get());return {}}
  if(result(s)||s.journal.at(-1)?.year===476)return {toast:{message:'Campaña terminada.'}}
  if(id!=='nx-pressure'&&typeof window!=='undefined'&&!window.confirm('¿Confirmar esta decisión para Roma?'))return
  const next=decide(s,id.slice(3),v)
  return next?{state:next,toast:{message:'Decisión registrada.',kind:'ok'}}:{toast:{message:'Opción no disponible.',kind:'error'}}
 }
})
