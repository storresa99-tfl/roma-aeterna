import { PerspectiveCamera } from 'three'
import { clamp, type Point } from './relief'
import type { MapViewport } from '../ui/map-view'

export type Pose = MapViewport & { yaw:number }
type Height = (x:number,y:number)=>number
const turn = (v:number)=>Math.atan2(Math.sin(v),Math.cos(v))
/** X al este, Z al sur. El rayo en perspectiva recorre las alturas de delante hacia atrás. */
export class Survey {
  camera = new PerspectiveCamera(46,1,.2,12000)
  w=1
  h=1
  sin=0
  cos=1
  up=1
  down=0
  pose:Pose
  constructor(pose:Pose,readonly height:Height){ this.pose=pose }
  resize(w:number,h:number){this.w=w;this.h=h;this.set(this.pose)}
  get focal(){return this.h/(2*Math.tan(23*Math.PI/180))}
  get minimum(){return .96*Math.min(this.w/(1000+this.w*351/this.focal),this.h/(702+this.h*351/this.focal))}
  inclination(s:number){return (39+10*clamp((s-this.minimum)/2.75)-8*clamp((s-4)/9))*Math.PI/180}
  get distance(){return this.focal/this.pose.scale}
  limit(p:Pose){
    const scale=clamp(p.scale,this.minimum,14)
    // Se puede ver el tablero entero. El centro nunca cruza su borde.
    const margin=(span:number,world:number)=>Math.min(world/2,span/(scale*2))
    const a=margin(this.w,1000), b=margin(this.h,702)
    return {x:clamp(p.x,a,1000-a),y:clamp(p.y,b,702-b),yaw:turn(p.yaw),scale}
  }
  set(p:Pose){
    const {x,y,yaw,scale:s}=this.pose=this.limit(p)
    this.cos=Math.cos(yaw);this.sin=Math.sin(yaw)
    const pitch=this.inclination(s)
    this.up=Math.sin(pitch);this.down=Math.cos(pitch)
    const c=this.camera
    c.aspect=this.w/this.h
    c.position.set(x+this.sin*this.down*this.distance,this.up*this.distance,y+this.cos*this.down*this.distance)
    c.lookAt(x,0,y);c.updateProjectionMatrix();c.updateMatrixWorld()
  }
  project(p:Point,h=this.height(p.x,p.y)){
    const x=p.x-this.pose.x,y=p.y-this.pose.y
    const depth=this.distance-(x*this.sin+y*this.cos)*this.down-h*this.up
    if(depth<=.2)return {x:-1e5,y:-1e5}
    const s=this.focal/depth
    return {x:this.w/2+(x*this.cos-y*this.sin)*s,y:this.h/2+((x*this.sin+y*this.cos)*this.up-h*this.down)*s}
  }
  offset(dx:number,dy:number){
    const k=1/this.pose.scale
    return {x:k*(dx*this.cos+dy*this.sin/this.up),y:k*(-dx*this.sin+dy*this.cos/this.up)}
  }
  private ground(px:number,py:number,z:number){
    const q=(py-this.h/2)/this.focal
    const forward=(q*(this.distance-z*this.up)+z*this.down)/Math.max(.001,this.up+q*this.down)
    const side=(px-this.w/2)*(this.distance-forward*this.down-z*this.up)/this.focal
    return {x:this.pose.x+side*this.cos+forward*this.sin,y:this.pose.y-side*this.sin+forward*this.cos}
  }
  ray(px:number,py:number){
    const at=(z:number)=>this.ground(px,py,z)
    let lo=0,hi=16
    for(let i=16;i>0;i-=.25){
      const p=at(i)
      if(this.height(p.x,p.y)>=i){lo=i;hi=i+.25;break}
      hi=i
    }
    for(let i=0;i<9;i++){
      const m=(lo+hi)/2,p=at(m)
      if(this.height(p.x,p.y)>m)lo=m
      else hi=m
    }
    return at(lo)
  }
  move(dx:number,dy:number){
    const d=this.offset(dx,dy)
    this.set({...this.pose,x:this.pose.x-d.x,y:this.pose.y-d.y})
  }
  anchor(p:Point,screen:Point){
    const a=this.ground(screen.x,screen.y,this.height(p.x,p.y))
    this.set({...this.pose,x:this.pose.x+p.x-a.x,y:this.pose.y+p.y-a.y})
  }
}

export function navigate(el:HTMLCanvasElement,rig:Survey,paint:()=>void,tap:(p:Point)=>void,reduced:boolean){
  const fingers=new Map<number,Point>()
  const ac=new AbortController()
  let wheelUntil=0,flight=0,travel=0,velocity={x:0,y:0},last=0,second=0,prior={x:0,y:0}
  const stop=()=>{cancelAnimationFrame(flight);flight=0}
  function fly(target:Pose){
    stop()
    const a=rig.pose,b=rig.limit(target),start=performance.now()
    const run=(time:number)=>{
      const u=reduced?1:clamp((time-start)/370), t=u*u*(3-2*u)
      rig.set({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,yaw:a.yaw+turn(b.yaw-a.yaw)*t,scale:a.scale*(b.scale/a.scale)**t})
      paint()
      flight=u<1?requestAnimationFrame(run):0
    }
    run(start)
  }
  const pos=(e:MouseEvent)=>{const rect=el.getBoundingClientRect();return {x:e.clientX-rect.left,y:e.clientY-rect.top}}
  function pair(){
    const [a,b]=[...fingers.values()]
    return {center:{x:(a.x+b.x)/2,y:(a.y+b.y)/2},len:Math.max(8,Math.hypot(a.x-b.x,a.y-b.y)),angle:Math.atan2(b.y-a.y,b.x-a.x)}
  }
  const signal=ac.signal
  el.addEventListener('pointerdown',e=>{
    if(fingers.size>=2)return
    stop();el.setPointerCapture(e.pointerId)
    fingers.set(e.pointerId,pos(e));last=e.timeStamp;travel=fingers.size===1?0:100
    velocity={x:0,y:0}
  },{signal})
  el.addEventListener('pointermove',e=>{
    const a=fingers.get(e.pointerId)
    if(!a)return
    const b=pos(e),dt=Math.max(12,e.timeStamp-last)
    last=e.timeStamp
    if(fingers.size===2){
      const before=pair(),pivot=rig.ray(before.center.x,before.center.y)
      fingers.set(e.pointerId,b)
      const now=pair()
      rig.set({...rig.pose,scale:rig.pose.scale*now.len/before.len,yaw:rig.pose.yaw+turn(now.angle-before.angle)})
      rig.anchor(pivot,now.center)
    }else{
      const dx=b.x-a.x,dy=b.y-a.y
      travel+=Math.hypot(dx,dy)
      fingers.set(e.pointerId,b)
      rig.move(dx,dy)
      velocity={x:clamp(dx/dt,-2,2),y:clamp(dy/dt,-2,2)}
    }
    paint()
  },{signal})
  function lift(e:PointerEvent){
    if(!fingers.delete(e.pointerId)||fingers.size)return
    if(e.type!=='pointerup')return
    const p=pos(e)
    if(travel<7){
      if(second && e.timeStamp-second<280 && Math.hypot(p.x-prior.x,p.y-prior.y)<24){
        fly({...rig.pose,...rig.ray(p.x,p.y),scale:rig.pose.scale*1.65})
        second=0
      }else{second=e.timeStamp;prior=p;tap(p)}
    }else if(!reduced && e.timeStamp-last<90){
      let t=performance.now()
      const drift=(time:number)=>{
        const dt=clamp(time-t,0,45),decay=Math.exp(-dt/155)
        t=time;velocity.x*=decay;velocity.y*=decay
        rig.move(velocity.x*dt,velocity.y*dt);paint()
        flight=Math.hypot(velocity.x,velocity.y)>.026?requestAnimationFrame(drift):0
      }
      flight=requestAnimationFrame(drift)
    }
  }
  for(const name of ['pointerup','pointercancel','lostpointercapture'] as const)el.addEventListener(name,lift,{signal})
  el.addEventListener('wheel',e=>{
    e.preventDefault();stop();wheelUntil=performance.now()+120
    const p=pos(e),pivot=rig.ray(p.x,p.y)
    rig.set({...rig.pose,scale:rig.pose.scale*Math.exp(-e.deltaY*.0019)})
    rig.anchor(pivot,p);paint()
  },{passive:false,signal})
  el.addEventListener('keydown',e=>{
    const step:Record<string,[number,number]>={ArrowUp:[0,48],ArrowDown:[0,-48],ArrowRight:[-48,0],ArrowLeft:[48,0]}
    if(Object.hasOwn(step,e.key)){stop();rig.move(...step[e.key]);paint()}
    else if(e.key==='+'||e.key==='-')fly({...rig.pose,scale:rig.pose.scale*(e.key==='+'?1.5:1/1.5)})
    else if(e.key==='q'||e.key==='e')fly({...rig.pose,yaw:rig.pose.yaw+(e.key==='q'?-.4:.4)})
    else return
    e.preventDefault()
  },{signal})
  return {fly,active:()=>fingers.size>0||!!flight||performance.now()<wheelUntil,destroy(){stop();ac.abort()}}
}
