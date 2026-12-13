import {registerSystem} from './registry'
import {acceptable,foundingSociety,worldYear,effects} from '../game/universalis'
registerSystem({key:'universalis',order:97,init:foundingSociety,validate:acceptable,year:worldYear,mods:effects})

import {registerPage} from './registry'
import {society,nation,credit,choose,modes,horizon,faiths,policies} from '../game/universalis'
import {regionIds,factionIds,type FactionId} from '../game/contracts'
import {factions,isActive} from '../data/factions'
import {regions} from '../data/regions'
import {t} from '../data/text'
import {esc} from '../ui/art/ornaments'
import {btn} from '../ui/format'
import {result} from '../game/timeline'
import type {State} from '../game/types'
import {strategyOf} from '../game/strategy'
import {destiny,houses} from '../game/destiny'
import {unitPrice,type TradeState} from '../game/trade'
import {storageCaps} from '../game/city'
import {empire} from '../game/imperium'

const button=(name:string,k:string,value='')=>btn(name,'uni-'+k,value,'quiet')
const options=(a:string[],k:string,n:number)=>a.map((v,i)=>button((n===i?'✓ ':'')+v,k,String(i))).join('')
export function universalis(s:State,tab:string){
 const x=society(s),e=x.expedition,market=s.systems.trade as TradeState
 const start=`<section class="imp imp-story"><header><small>Universalis · ${t.monthless(s.year)}</small><h3>${['El mundo de Roma','Reglas de campaña','Gobernar otra potencia','Sociedad y hacienda'][['open','mode','expedition','society'].indexOf(tab)]??'Roma'}</h3><p>${modes[x.mode]} · ${x.awards.length} logros</p></header>`
 const end=button('Volver a Universalis','open')+'</section>'
 if(tab==='mode')return start+`<article><p>Histórica conserva las transiciones previstas. Alternativa permite ocupar regiones libres y evita transferencias históricas automáticas. Los periodos de actividad de los pueblos se mantienen.</p>
 <p>Se crea una copia en una ranura vacía. Libre permite llenar los almacenes, desactiva nuevos logros y es irreversible en esta partida. Los riesgos y plazos continúan.</p>
 ${x.mode===2?button('Llenar almacenes','fill'):options(modes,'setmode',x.mode)}</article>`+end
 if(tab==='expedition')return start+`<article><p>Campaña regional independiente · 30 turnos. Reúne ocho regiones. Cumple también el objetivo nacional. Cada cinco turnos paga la frontera o perderás la última región. Las asambleas añaden 2 de renta por turno. El progreso se guarda junto a Roma.</p>
 ${e?`<h3>${factions[e.id].name} · ${e.turn}/30</h3><p>${nation(e).goal}</p><p>Costas · ${nation(e).ports} · Origen · ${nation(e).home} · Asambleas · ${nation(e).councils}</p>
 <p>Presión rival ${nation(e).pressure}/6 · Frontera actual · ${nation(e).due} en ${5-e.turn%5} turnos.</p><p>${e.fund} denarios · ${e.land.length} ${e.land.length===1?'región':'regiones'}</p><p>${e.land.map(id=>regions[id].name).join(' · ')}</p><p>${esc(e.last)}</p>
 ${e.turn<30?button('Comerciar +'+nation(e).income,'save')+button('Asamblea −35','council')+horizon(e).map(id=>button(regions[id].name+(regions[id].coast?' · costa':'')+(factions[e.id].home.includes(id)?' · origen':'')+' −'+nation(e).cost(id),'take',id)).join(''):''}`:''}
 <details ${e?'':'open'}><summary>Nueva campaña regional</summary>${(['carthage','gauls','macedon'] as FactionId[]).map(id=>button(factions[id].name,'start',id)).join('')}</details></article>`+end
 if(tab==='society')return start+`<article><h3>Confianza popular · ${x.trust??50}/100</h3>
 <p>Por debajo de 30, −5 de felicidad. Desde 70, +3. Hambre, impuestos máximos e impagos erosionan la confianza. Las reformas, el culto y la continuidad senatorial pueden recuperarla cada tres años.</p>
 <p>Las tierras aportan otro 10 % de trigo tras una escasez. La pluralidad con 60 de confianza añade 2 de lealtad.</p>
 ${(x.trust??50)<90?button('Reparto en el Foro · 250 trigo y 100 denarios por +10','forum'):''}</article>
 <article><h3>Tesoro y crédito</h3><p>Trigo · ${unitPrice(market,'wheat').toLocaleString('es-ES',{minimumFractionDigits:2,maximumFractionDigits:2})} por unidad. Hierro · ${unitPrice(market,'iron').toLocaleString('es-ES',{minimumFractionDigits:2,maximumFractionDigits:2})}.</p>
 ${x.debt?'Deuda pendiente · '+x.debt+' denarios. Cuota según población · '+credit(s).instalment:storageCaps(s).coins-s.stock.coins>=credit(s).principal&&(x.trust??50)>=30?button('Recibir '+credit(s).principal+' · devolver '+credit(s).total+' · cuota inicial '+credit(s).instalment,'loan'):'Necesitas espacio en el tesoro y 30 de confianza.'}
 ${x.debt?button('Liquidar deuda · '+x.debt,'repay'):''}</article><article><h3>Trabajo · ${policies[x.labor]}</h3><p>Cambiar cuesta 100. Tierras · +12 % trigo y −5 % impuestos. Talleres · +18 % hierro y −8 % trigo. Manumisión · +4 felicidad y −8 % impuestos.</p>
 <p>Con una reforma, las reservas y provincias determinan la migración cada cinco años. Último cierre · ${x.migration}.</p>
 ${options(policies,'labor',x.labor)}</article><article><h3>Culto · ${faiths[x.faith]}</h3><p>Cambiar cuesta 100. Cívico · +1 lealtad y +4 % mantenimiento. Pluralidad · +2 felicidad y −4 % impuestos. Patronazgo · +2 lealtad y +8 % mantenimiento.</p>
 ${options(faiths.slice(0,s.year>=313?4:3),'faith',x.faith)}</article>
 <article><h3>Sucesión · ${houses[destiny(s).house]}</h3>${x.house.map(k=>{const [yr,pair]=k.split(' · ');if(!pair)return '';const [h,g]=pair.split(' / ');return '<p>'+esc(t.monthless(Number(yr))+' · '+(houses[Number(h)]??'')+' · generación '+g)+'</p>'}).join('')||'Sin sucesiones registradas.'}${btn('Alianzas familiares','nx-open','','quiet')}</article>`+end
 const powers=factionIds.filter(id=>x.nations[id]&&isActive(id,s.year)).sort((a,b)=>x.nations[b]!.gold-x.nations[a]!.gold)
 return start+`<div class="cc-row">${button('Modalidad','mode')}${button('Sociedad','society')}</div>${button('Gobernar otra potencia','expedition')}
 <article><h3>Fronteras históricas de tu partida</h3><div data-earth></div><b data-date></b><input type="range" min="0" max="${Math.max(0,x.frames.length-1)}" value="${Math.max(0,x.frames.length-1)}" aria-label="Reconstrucción mundial"><button type="button" class="quiet" data-repeat>Reproducir</button><small>Rojo · Roma. Ocre · territorio libre. Los demás colores indican potencias independientes.</small></article>
 <details><summary>Potencias · recursos e innovación</summary>${powers.map(id=>{const n=x.nations[id]!;return `<p><b>${factions[id].name}</b><br>${n.gold} fondos · técnica ${n.craft}/6 · cohesión ${n.unity} % · máximo ${n.peak} regiones</p>`}).join('')||'Primer informe al cerrar el año.'}</details>
 <article><h3>Memoria de Roma</h3><p>${x.awards.map(esc).join(' · ')||'Sin logros todavía.'}</p><p>${empire(s).victories} victorias · ${strategyOf(s).popularity} de popularidad</p>${btn('Crónica de Roma','imp-history','','quiet')}</article></section>`
}
registerPage({id:'universe',prefixes:['uni-'],title:()=> 'Universalis',render:universalis,
 click:(id,v,s)=>{
  const action=id.slice(4)
  if(['open','mode','society','expedition'].includes(action))return {open:{page:'universe',value:action}}
  if(result(s)||s.journal.at(-1)?.year===476)return {toast:{message:'La partida ha terminado.'}}
  if((action==='setmode'&&v==='2'||action==='start'&&society(s).expedition||['loan','labor','faith','repay','forum'].includes(action))&&typeof window!=='undefined'&&!window.confirm(action==='start'?'¿Reemplazar la campaña regional?':'¿Confirmar esta decisión?'))return
  const next=choose(s,action==='setmode'?'mode':action,v)
  return next?{state:next}:{toast:{message:'Opción no disponible. Revisa los fondos y el coste.'}}
 },
 mount:(root,s)=>{
  const map=root.querySelector<HTMLElement>('[data-earth]')
  if(!map)return
  const bar=root.querySelector<HTMLInputElement>('.imp-story input')!,label=root.querySelector<HTMLElement>('[data-date]')!,play=root.querySelector<HTMLButtonElement>('[data-repeat]')!
  const frames=society(s).frames
  if(!frames.length)return
  let alive=true,timer=0
  const pause=()=>{clearInterval(timer);timer=0;play.textContent='Reproducir'}
  const list=document.createElement('details'),summary=document.createElement('summary'),body=document.createElement('div')
  summary.textContent='Territorios por potencia';list.append(summary,body);map.after(list)
  function show(i:number){
   const f=frames[i];bar.value=String(i)
   const count=f.owners.split('R').length-1
   label.textContent=t.monthless(f.year)+' · Roma · '+count+(count===1?' región':' regiones')
   body.replaceChildren(...Array.from(new Set(f.owners),code=>{
    const row=document.createElement('p')
    const name=code==='R'?'Roma':code==='-'?'Independientes':factions[factionIds[code.charCodeAt(0)-97]]?.name??'Otros'
    row.textContent=name+' · '+regionIds.filter((_,j)=>f.owners[j]===code).map(r=>regions[r].name).join(', ')
    return row
   }))
   map!.querySelectorAll<SVGElement>('[data-region]').forEach((el,j)=>{
    const code=f.owners[j]
    el.style.fill=code==='R'?'#af2825':code==='-'?'#dcca99':'hsl('+((code.charCodeAt(0)-97)*137+50)%360+' 43% 54%)'
   })
  }
  play.disabled=frames.length<2
  bar.oninput=()=>{pause();show(Number(bar.value))}
  play.onclick=()=>{if(timer){pause();return}let i=0;show(i);play.textContent='Pausa';timer=window.setInterval(()=>{show(++i);if(i===frames.length-1)pause()},570)}
  void Promise.all([import('../data/geo'),import('../data/geo-borders')]).then(([{geo},{borders}])=>{
   if(!alive)return
   map.innerHTML=`<svg style="background:#265672;height:auto;aspect-ratio:1000/702" viewBox="0 0 1000 702"><defs><clipPath id="world-mask"><path d="${geo.land}" clip-rule="evenodd"/></clipPath></defs><g clip-path="url(#world-mask)"><rect width="1000" height="702" fill="#dcc99c"/>${regionIds.map(id=>`<path data-region="${id}" stroke="#fff1ba" d="${borders[id]?.d??''}"/>`).join('')}</g></svg>`
   show(Number(bar.value))
  }).catch(()=>{if(alive)map.textContent='Mapa no disponible.'})
  return ()=>{alive=false;pause()}
 }})
