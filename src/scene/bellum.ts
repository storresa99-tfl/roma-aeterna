import * as T from 'three'
import type {BattleFlow} from '../ui/battle-panel'
import {powerSaver} from '../ui/settings-power'
import {highQuality} from '../ui/pixels'

export function field(root:HTMLElement,flow:BattleFlow){
 root.scrollTop=0
 const canvas=root.querySelector<HTMLCanvasElement>('canvas.bellum')!
 root.scrollTop=0;canvas.scrollIntoView({block:'center',behavior:'instant'})
 const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false})
 const scene=new T.Scene(),camera=new T.OrthographicCamera()
 const {terrain,naval,walls}=flow.setup
 const fog=flow.weather==='fog',wet=flow.weather==='rain'
 const sky=fog?0xc2cbc8:wet?0x707c89:0xf6d9a1
 scene.background=new T.Color(sky);scene.fog=new T.Fog(sky,fog?18:32,fog?38:55)
 const sun=new T.DirectionalLight(0xffe6bb,2.4);sun.position.set(-6,13,9)
 scene.add(sun,new T.HemisphereLight(0xfffbef,0x806045,1.7))
 const cube=new T.BoxGeometry(),cone=new T.ConeGeometry(.5,1,7),ball=new T.IcosahedronGeometry(.5,1),hull=new T.CylinderGeometry(.5,.3,1,8)
 const mats=new Map<number,T.MeshStandardMaterial>()
 function add(parent:T.Object3D,c:number,x:number,y:number,z:number,w:number,h:number,d:number,g:T.BufferGeometry=cube){
  if(!mats.has(c))mats.set(c,new T.MeshStandardMaterial({color:c,flatShading:true}))
  const m=new T.Mesh(g,mats.get(c));m.position.set(x,y,z);m.scale.set(w,h,d);parent.add(m);return m
 }
 const ground=naval?0x226681:terrain==='desert'?0xc59a64:terrain==='forest'?0x58683f:0x9b934e
 add(scene,ground,0,-.32,0,66,.6,55)
 if(!naval){
  for(let i=0;i<32;i++){
   const x=(10+i%6)*(i%2?1:-1),z=-13+(i*17%27)
   const size=terrain==='mountain'?7:terrain==='hills'?4:1.55
   add(scene,terrain==='mountain'?0x887968:0x677340,x,-.4,z,6,size*(.7+i%3*.25),6,ball)
   if(terrain==='forest'||i%3===0)add(scene,0x274831,x*.85,1,z,1.4,2+i%3,1.4,cone)
  }
  if(terrain==='river'){
   add(scene,0x487c8d,0,0,0,42,.04,2)
   for(const x of [-5,0,5])for(let i=0;i<9;i++)add(scene,0x885735,x,.04,-1.16+i*.29,2.5,.1,.25)
  }
  if(walls||terrain==='city'){
   const sign=flow.setup.playerDefends?1:-1
   for(let j=-5;j<=5;j++){
    const tower=j%3===0
    add(scene,0xc0ad8e,j*1.6,tower?1.38:.79,sign*8,1.58,tower?2.75:1.58,tower?1.6:.8)
    if(tower)add(scene,0x993c21,j*1.6,3.06,sign*8,2,.75,2,cone)
   }
  }
 }else for(let i=0;i<58;i++)add(scene,0x75b5b7,(i*7%25)-12,.01,(i*13%23)-11,.55,.04,.055)
 const squads:T.Group[]=[]
 for(const side of [1,-1])for(let wing=0;wing<3;wing++){
  const group=new T.Group();scene.add(group);squads.push(group)
  const color=side===1?0xad2018:0x224279
  const total=Object.values(side===1?flow.player.units:flow.setup.enemy.units).reduce((a,b)=>a+b,0)
  const n=Math.min(naval?3:12,Math.ceil(total/3))
  for(let j=0;j<n;j++){
   const x=naval?(j-1)*1.24:(j%4-1.5)*.8,z=naval?(j%2)*side*1.26:Math.floor(j/4)*side*.83
   add(group,naval?0x1c4d69:0x665d37,x,.035,z,naval?1.1:.7,.055,naval?2:.76,ball)
   if(naval){
    add(group,0x70381c,x,.23,z,1,.46,1.95,hull)
    add(group,0x42281b,x,1,z,.07,1.82,.07)
    add(group,j===1?color:0xf6e5bb,x,1.23,z,.92,1.07,.08).rotation.y=.34
   }else{
    for(const dir of [-1,1])add(group,0x462e27,x+dir*.1,.2,z,.135,.38,.16)
    add(group,color,x,.54,z,.46,.54,.33,hull)
    add(group,0xc89971,x,.88,z,.29,.34,.29,ball)
    add(group,0xd7b66b,x,1,z,.38,.28,.4,ball)
    add(group,color,x-.12,.53,z-side*.22,.43,.57,.11)
    add(group,0xffcb68,x-.12,.52,z-side*.29,.12,.12,.05)
   }
  }
  add(group,0x553119,0,1.3,side*.6,.06,2.6,.06)
  add(group,color,.42,2.3,side*.6,.86,.54,.07)
  add(group,0xf4b94c,.42,2.3,side*.6,.16,.17,.1)
 }
 let yaw=.16,pitch=.72,scale=1,clock=0,frame=0,last=0,paused=powerSaver.get()||matchMedia('(prefers-reduced-motion: reduce)').matches,speed=1
 const history=flow.rounds??[]
 const play=root.querySelector<HTMLButtonElement>('[data-bell-play]')!,rate=root.querySelector<HTMLButtonElement>('[data-bell-rate]')!
 const label=()=>{play.textContent=paused?'Continuar':'Pausa';rate.textContent='×'+speed}
 label()
 play.onclick=()=>{if(flow.result&&clock>=5){clock=0;paused=false}else paused=!paused;label();request()}
 rate.onclick=()=>{speed=speed===1?2:1;label()}
 const zoom=root.querySelector<HTMLInputElement>('[data-bell-zoom]')!
 zoom.oninput=()=>{scale=Number(zoom.value)/100;request()}
 const note=root.querySelector<HTMLElement>('[data-replay-note]')
 const view=(top:boolean)=>{pitch=top?1.42:.72;yaw=top?0:.16;scale=top?.85:1;zoom.value=String(scale*100);request()}
 root.querySelector<HTMLButtonElement>('[data-bell-top]')!.onclick=()=>view(true)
 root.querySelector<HTMLButtonElement>('[data-bell-home]')!.onclick=()=>view(false)
 const steps=root.querySelectorAll<HTMLButtonElement>('[data-phase]')
 steps.forEach((b,i)=>b.onclick=()=>{paused=true;clock=i*1.6+1;label();request()})
 let drag=false
 canvas.onpointerdown=e=>{drag=true;canvas.setPointerCapture(e.pointerId)}
 canvas.onlostpointercapture=()=>{drag=false}
 canvas.onpointermove=e=>{if(drag){yaw+=e.movementX*.014;pitch=T.MathUtils.clamp(pitch+e.movementY*.01,.24,1.42);request()}}
 const resize=()=>{
  const w=Math.max(1,canvas.clientWidth),h=Math.max(1,canvas.clientHeight)
  renderer.setPixelRatio(Math.min(window.devicePixelRatio,highQuality()?3.1:1.7))
  renderer.setSize(w,h,false)
  camera.left=-11;camera.right=11;camera.top=11*h/w;camera.bottom=-camera.top
  request()
 }
 function request(){if(!frame)frame=requestAnimationFrame(draw)}
 function draw(t:number){
  frame=0
  if(!paused){clock+=Math.min(.08,(t-last)/1000)*speed;request()}
  last=t
  if(flow.result&&clock>=5&&!paused){paused=true;label();play.textContent='Repetir'}
  const replay=!!flow.result,phase=replay?Math.min(2,Math.floor(clock/1.6)):history.length-1
  if(note&&history[phase]&&note.dataset.phase!==String(phase)){
   note.dataset.phase=String(phase)
   note.textContent=history[phase].text
   steps.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===phase)))
  }
  const order=history[phase],k=Math.min(1,Math.max(0,clock-(replay?phase*1.6:0)))
  squads.forEach((g,i)=>{
   const sign=i<3?1:-1,wing=i%3,active=wing===(order?.wing??flow.wing??1)
   const reach=order?(phase===0?2.45:3.35)*(sign===1&&active?({withdraw:-.3,hold:.55,charge:1.13,flank:.84,reserve:.65})[order.order]:1):0
   const target=active&&order?.order==='flank'?Math.sign(wing-1||1)*1.28:0
   g.position.x=(wing-1)*4.65+(sign===1?target*k:0)
   const push=sign===1&&active?((flow.depth??1)-1)*.52:0
   const lost=flow.result&&['defeat','disaster'].includes(flow.result.outcome)
   const retreat=replay&&clock>=3.3&&((sign===1)===lost)?Math.min(3,clock-3.3):0
   g.position.z=sign*(4.6-reach*k-push+retreat)
   g.position.y=naval?.09*Math.sin(clock*2+i):.07*Math.abs(Math.sin(clock*6+i))
   g.rotation.y=sign===1?-target*.17:0
  })
  const r=26*Math.cos(pitch);camera.position.set(r*Math.sin(yaw),26*Math.sin(pitch),r*Math.cos(yaw));camera.lookAt(0,.66,0)
  camera.zoom=scale;camera.updateProjectionMatrix();renderer.render(scene,camera)
 }
 const obs=new ResizeObserver(resize);obs.observe(canvas);resize()
 return ()=>{obs.disconnect();cancelAnimationFrame(frame);for(const g of [cube,cone,hull,ball])g.dispose();mats.forEach(m=>m.dispose());renderer.dispose();renderer.forceContextLoss()}
}
