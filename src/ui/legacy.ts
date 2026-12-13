import {destiny} from "../game/destiny"
import {achievement} from "./destiny"
import { heroById } from '../data/heroes'
import { regions } from '../data/regions'
import { t } from '../data/text'
import { empire, eraOfRome, paths, regimes, citiesOf } from '../game/imperium'
import { result } from '../game/timeline'
import { heldRegions, type WorldState } from '../game/world'
import type { State } from '../game/types'
import type { Strategy } from '../game/strategy'
import type { SenateState } from '../game/senate'
import { esc } from './art/ornaments'
import { btn, num } from './format'

// Referencias y alcance en docs/FONTS-JUGABILITAT.md. No son condiciones de victoria.
export const parallels=[
 'La tradición sitúa en 509 a. C. el cambio a la República. La cronología de los reyes es incierta.',
 'La Vía Apia comenzó en 312 a. C. El trazado de tus calzadas depende de qué ciudades conserves.',
 'En 180 a. C. la ley Villia reguló el acceso a magistraturas. Tu elección entre flota e integración es una alternativa de juego.',
 'Sila marchó sobre Roma en 88 a. C. En tu campaña la ruptura depende de la relación con los generales.',
 'Dacia se convirtió en provincia en 106. Aquí su control depende de las campañas, no de esa fecha.',
 'La crisis del siglo III se sitúa entre 235 y 284. Las medidas monetarias y sus costes son una simulación.',
 'El acuerdo de Teodosio con los godos en 382 ofrece un contrapunto a la defensa de fronteras por la fuerza.',
]
function atlas(s:State){
 const x=empire(s),now={year:s.year,land:heldRegions(s.systems.world as WorldState)}
 const peak=x.peak.land.length>=now.land.length?x.peak:now
 const frames=x.frames.filter(f=>f.year<s.year)
 return {peak,now,frames:[...frames,now]}
}
export function legacyPage(s:State){
 const x=empire(s),{peak,now,frames}=atlas(s),d=eraOfRome(s)
 const st=s.systems.strategy as Strategy,senate=s.systems.senate as SenateState
 const leaders=Object.entries(st.victories).filter(([id,v])=>Object.hasOwn(heroById,id)&&v>0).sort((a,b)=>b[1]-a[1])
 const verdict=result(s)??(s.journal.at(-1)?.year===476?'Fin de la campaña':'Campaña en curso')
 const lost=peak.land.filter(id=>!now.land.includes(id))
 const story=verdict==='Derrota'?'La caída de Roma':lost.length?'Las fronteras que cambiaron':x.path?('Roma · '+paths[x.path][0].toLowerCase()):'La memoria de Roma'
 const events=[...x.events,...st.history,...destiny(s).history].sort((a,b)=>b.year-a.year)
 return `<section class="imp-story"><header><small>${verdict} · ${t.monthless(s.year)}</small>
 <h3>${story}</h3><p>${now.land.length} territorios · Máximo registrado de ${peak.land.length} en ${t.monthless(peak.year)}</p></header>
 <article><div data-atlas></div><b data-film-label>${t.monthless(s.year)}</b>
 <input aria-label="Año de la crónica" type="range" min="0" max="${frames.length-1}" value="${frames.length-1}" ${frames.length<2?'disabled':''}>
 <div class="era-route"><button type="button" class="primary" data-play ${frames.length<2?'disabled':''}>Reproducir</button><button type="button" class="quiet" data-peak>Ver máximo</button></div>
 <p data-film-note></p><small>Rojo · dominio romano. Contorno dorado · máxima extensión registrada. Desde ${t.monthless(frames[0].year)}.</small></article>
 <article>${achievement(s)}<h3>${regimes[d].name}</h3><p>${esc(parallels[d])}</p>
 <p>Tu Roma · ${paths[x.path][0]} · ${num(s.people)} habitantes en la capital · ${citiesOf(s).length} ciudades sujetas.</p>
 ${lost.length?`<p>Fuera de las fronteras actuales desde el máximo · ${lost.map(id=>regions[id].name).join(', ')}.</p>`:''}
 ${d>=4?`<p>Gobernante de ${senate.ruler.age} años · ${senate.ruler.heir?'sucesión prevista':'sin heredero designado'}.</p>`:''}
 <p>${num(x.victories)} victorias · ${num(x.defeats)} derrotas · ${x.standards} estandartes pendientes.</p>
 ${leaders.slice(0,5).map(([id,n])=>`<p>${heroById[id].name} · ${n} victorias</p>`).join('')}</article>
 <details open><summary>Decisiones y acontecimientos</summary>${events.length?'<ol>'+events.map(e=>`<li><b>${t.monthless(e.year)}</b> · ${esc(e.text)}</li>`).join('')+'</ol>':'Las decisiones de gobierno y las batallas aparecerán aquí.'}</details>
 ${btn('Gobierno de Roma','imp-open','','quiet')}</section>`
}
export function mountLegacy(root:HTMLElement,s:State){
 const find=(k:string)=>root.querySelector<HTMLElement>('[data-'+k+']')!
 const range=root.querySelector<HTMLInputElement>('.imp-story input')!,play=find('play'),max=find('peak'),node=find('atlas')
 const {frames,peak}=atlas(s)
 let alive=true,timer=0
 const pause=()=>{window.clearInterval(timer);timer=0;play.textContent='Reproducir'}
 const show=(i:number,top=false)=>{
   const f=top?peak:frames[i],prev=frames[i-1]
   range.value=String(i)
   const change=prev&&!top?[...f.land.filter(id=>!prev.land.includes(id)).map(id=>'+ '+regions[id].name),...prev.land.filter(id=>!f.land.includes(id)).map(id=>'− '+regions[id].name)]:[]
   find('film-label').textContent=(top?'Máximo · ':'')+t.monthless(f.year)+' · '+f.land.length+' territorios'
   find('film-note').textContent=change.join(' · ')||(!i?'Inicio del registro':'')
   node.querySelectorAll<SVGElement>('[data-territory]').forEach(p=>{p.style.fill=f.land.some(id=>id===p.dataset.territory)?'#b63627':'#e2cb98'})
 }
 range.oninput=()=>{pause();show(Number(range.value))}
 max.onclick=()=>{pause();show(Math.max(0,frames.findLastIndex(f=>f.year<=peak.year)),true)}
 play.onclick=()=>{
   if(timer){pause();return}
   let i=Number(range.value)
   if(i===frames.length-1)i=0
   show(i);play.textContent='Pausa'
   timer=window.setInterval(()=>{show(++i);if(i===frames.length-1)pause()},Math.max(260,Math.min(950,18000/frames.length)))
 }
 show(frames.length-1)
 void Promise.all([import('../data/geo'),import('../data/geo-borders')]).then(([{geo},{borders}])=>{
   if(!alive)return
   const ids=new Set([...frames.flatMap(f=>f.land),...peak.land])
   node.innerHTML=`<svg role="img" aria-label="Extensión territorial de Roma" viewBox="0 0 1000 702" style="background:#306278"><defs><clipPath id="shore-legacy"><path d="${geo.land}" clip-rule="evenodd"/></clipPath></defs><g clip-path="url(#shore-legacy)"><rect width="1000" height="702" fill="#e2cb98"/>${[...ids].map(id=>`<path data-territory="${id}" d="${borders[id]?.d??''}" stroke="${peak.land.includes(id)?'#ffc54a':'#946733'}" stroke-width="2"/>`).join('')}</g></svg>`
   show(Number(range.value))
 }).catch(()=>{if(alive)node.textContent='Mapa no disponible. Puedes consultar el registro por año.'})
 return ()=>{alive=false;pause()}
}
