import {btn} from './format'
import './gameplay.css'
type Row={toques:number;ms:number;salidasSinCambios:number;visitas:number}
type Log=Record<string,Row>
const key='roma-aeterna:prueba'
let log:Log={},enabled=false,screen='ciudad',changed=false,start=0
const row=()=>log[screen]??={toques:0,ms:0,salidasSinCambios:0,visitas:0}
function flush(){
 if(!enabled)return
 if(start)row().ms+=Math.round(performance.now()-start)
 start=document.hidden?0:performance.now()
 try{localStorage.setItem(key,JSON.stringify({enabled,log}))}catch{/* Sesión privada */}
}
export function visit(page:string){
 if(screen===page)return
 if(enabled){
  if(page==='ciudad'&&!changed)row().salidasSinCambios++
  flush()
 }
 screen=page
 changed=false
 if(enabled)row().visitas++
}
export function committed(){changed=true}
export function playlogPanel(){
 return `<section class="card"><h3>Prueba de juego</h3>
 <label class="control check-control">Registro local<input type="checkbox" data-change="log" ${enabled?'checked':''}></label>
 <p>Cuenta toques, tiempo visible y cierres sin cambios por pantalla. Solo en este dispositivo.</p>
 <div class="button-row">${btn('Exportar JSON','log-export','','quiet')}${btn('Borrar registro','log-clear','','quiet')}</div></section>`
}
let taps=0,timer=0
function diagnostics(root:HTMLElement,dialog:HTMLDialogElement){
 if(++taps<5)return
 taps=0
 const existing=root.querySelector('.play-stats')
 if(existing){clearInterval(timer);existing.remove();return}
 const out=document.createElement('output')
 out.className='play-stats'
 let last=performance.now(),frames=0,previous:HTMLCanvasElement|null=null
 const show=()=>{
  const canvas=root.querySelector<HTMLCanvasElement & {frames?:number;frameCount?:number}>('.campaign-world')??root.querySelector<HTMLCanvasElement & {frames?:number;frameCount?:number}>('#scene canvas')
  const count=canvas?.frames??canvas?.frameCount??0
  const now=performance.now(),fps=previous===canvas?Math.round(1000*(count-frames)/(now-last)):'…'
  const mem=(performance as Performance & {memory?:{usedJSHeapSize:number}}).memory
  const svg=dialog.open&&dialog.dataset.page==='map'&&!root.querySelector('.campaign-world')
  out.textContent=(svg?'Mapa SVG':canvas?fps+' fps · '+canvas.width+' × '+canvas.height:'Sin lienzo')+' · JS '+(mem?Math.round(mem.usedJSHeapSize/1048576)+' MiB':'n/d')
  const host=dialog.open?dialog:root
  if(host!==out.parentElement)host.append(out)
  previous=canvas;last=now;frames=count
 }
 timer=window.setInterval(show,1000);show()
}
export function startLog(root:HTMLElement,dialog:HTMLDialogElement){
 try{
  const saved=JSON.parse(localStorage.getItem(key)??'null')
  if(saved?.log&&typeof saved.log==='object'){log=saved.log;enabled=saved.enabled===true}
 }catch{/* Sin almacenamiento */}
 if(enabled){row().visitas++;start=performance.now()}
 document.addEventListener('visibilitychange',flush)
 window.addEventListener('pagehide',flush)
 root.addEventListener('pointerdown',()=>{if(enabled)row().toques++},true)
 root.addEventListener('change',e=>{
  const el=e.target as HTMLInputElement
  if(el.dataset.change!=='log')return
  flush();enabled=el.checked
  if(enabled){row().visitas++;start=performance.now();flush()}
  else try{localStorage.setItem(key,JSON.stringify({enabled,log}))}catch{/* sesión */}
 })
 root.addEventListener('click',e=>{
  const el=e.target as Element
  if(el.closest('.settings-app h3'))diagnostics(root,dialog)
  else taps=0
  const action=el.closest<HTMLElement>('[data-action]')?.dataset.action
  if(action==='log-clear'){
   log={};start=performance.now()
   try{localStorage.removeItem(key)}catch{/* sesión */}
   flush()
  }
  if(action==='log-export'){
   flush()
   const a=document.createElement('a')
   a.href=URL.createObjectURL(new Blob([JSON.stringify({pantallas:log},null,2)],{type:'application/json'}))
   a.download='roma-prueba.json';a.click()
   setTimeout(()=>URL.revokeObjectURL(a.href),1000)
  }
 })
}
