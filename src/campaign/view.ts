import * as T from 'three'
import {density,highQuality} from '../ui/pixels'
import { spot, type MapData,type MapViewport,type Unit } from '../ui/map-view'
import { performanceGuard } from '../ui/map-mode'
import type { RegionId } from '../game/contracts'

import { navigate,Survey } from './camera'
import { geography,terrain } from './terrain'
import { board } from './board'
import { harbour, settlement } from './orders'

export type Campaign=ReturnType<typeof mountCampaign>
export function mountCampaign(el:HTMLElement,sheet:HTMLElement,geo:Awaited<ReturnType<typeof geography>>,saved:MapViewport|undefined,select:(id:RegionId|null,unit?:Unit)=>void,failed:(slow:boolean)=>void) {
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
  const dark=!!el.closest('[data-theme=dark]')
  const scene=new T.Scene()
  const canvas=document.createElement('canvas'),hud=document.createElement('canvas')
  canvas.className='campaign-world'
  canvas.tabIndex=0
  canvas.setAttribute('aria-label','Mapa 3D. Desplaza con las flechas, gira con Q y E y usa + o − para el zoom.')
  hud.className='campaign-hud'
  hud.setAttribute('aria-hidden','true')
  const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:false,powerPreference:'high-performance'})
  const rig=new Survey(saved?{...saved,yaw:saved.yaw??0}:{...spot('roma'),scale:3.35,yaw:-.09},geo.height)
  let pending=0,timer=0,dead=false,changes=true,slow=false,prior=0,first=0
  const stats=Object.assign(canvas,{frames:0,triangles:0,calls:0})
  const signal=new AbortController()
  const request=()=>{
    if(!dead&&!pending)pending=requestAnimationFrame(frame)
  }
  const invalidate=()=>{changes=true;request()}
  const land=terrain(scene,geo,dark,rig,invalidate)
  const pieces=board(scene,hud,rig,dark,reduced)
  const guard=performanceGuard()
  const north=el.querySelector<HTMLElement>('.campaign-needle')!
  const group=el.querySelector<HTMLElement>('.campaign-stack')!
  let active:Unit[]=[],current:MapData,focusUnit:Unit|undefined
  const input=navigate(canvas,rig,invalidate,p=>{
    group.hidden=true
    const hit=pieces.hit(p)
    if(hit?.group?.length && hit.group.length>1){
      active=hit.group
      group.replaceChildren()
      for(const u of active){
        const button=document.createElement('button')
        button.type='button';button.textContent=u.name
        button.onclick=()=>{group.hidden=true;select(u.at,u)}
        group.append(button)
      }
      const close=document.createElement('button')
      close.textContent='Cerrar';close.onclick=()=>{group.hidden=true};group.append(close)
    }else if(hit)select(hit.id,hit.group?.[0])
    else select(land.pick(rig.ray(p.x,p.y))??null)
  },reduced)
  const born=performance.now()
  function resolution(moving:boolean) {
    const ratio=density(rig.w,rig.h,devicePixelRatio,highQuality(),moving?(slow?.78:1.04):1.63,moving,slow)
    if(Math.abs(renderer.getPixelRatio()-ratio)>.001)renderer.setPixelRatio(ratio)
  }
  function frame(now:number) {
    pending=0
    if(dead||document.hidden||!current)return
    clearTimeout(timer)
    try{
      const moving=input.active()
      if(moving&&now-born>900){
        if(!first)first=now
        if(prior&&now-first>280){
          if(now-prior>43)slow=true
          if(guard(now-prior)){failed(true);return}
        }
        prior=now
      }else{prior=0;first=0;guard(-1)}
      el.classList.toggle('far',rig.pose.scale<1.6)
      resolution(moving)
      if(changes||pieces.animating()||current.trade?.length&&current.layer==='trade'){
        const w=rig.w
        pieces.draw(reduced?0:now/1000,[{x:110,y:31,w:222,h:52},{x:w-32,y:125,w:54,h:250},{x:34,y:sheet.hidden?rig.h-34:89,w:62,h:66}])
        north.style.transform='rotate('+Math.atan2(rig.sin,rig.cos*rig.up)+'rad)'
      }
      land.render(reduced?0:now/1000)
      renderer.render(scene,rig.camera)
      stats.frames++;stats.triangles=renderer.info.render.triangles;stats.calls=renderer.info.render.calls
      changes=false
      if(moving||(!reduced&&pieces.animating()))request()
      else if(reduced&&Math.abs(renderer.getPixelRatio()-density(rig.w,rig.h,devicePixelRatio,highQuality(),1.63))>.001)request()
      else if(!reduced)timer=window.setTimeout(request,120)
    }catch{failed(false)}
  }
  function resize(){
    const w=el.clientWidth,h=el.clientHeight
    if(!w||!h)return
    rig.resize(w,h)
    renderer.setSize(w,h,false)
    const ratio=density(w,h,devicePixelRatio,highQuality(),2)
    hud.width=Math.round(w*ratio);hud.height=Math.round(h*ratio)
    invalidate()
  }
  function focus(id:RegionId,scale=Math.max(6.5,rig.pose.scale),unit?:Unit){
    const p=unit?.kind==='fleet'?harbour(id,geo.height):settlement(id,geo.height)
    const target=rig.limit({...rig.pose,...p,scale})
    const clear=sheet.hidden?0:Math.min(rig.h*.52,sheet.offsetHeight)
    const angle=rig.inclination(target.scale),q=-clear*.44/rig.focal,z=geo.height(p.x,p.y)
    const shift=-(q*(rig.focal/target.scale-z*Math.sin(angle))+z*Math.cos(angle))/(Math.sin(angle)+q*Math.cos(angle))
    input.fly({...target,x:p.x+shift*Math.sin(target.yaw),y:p.y+shift*Math.cos(target.yaw)})
  }
  function centre(){
    if(current.selected)focus(current.selected)
    else if(focusUnit)focus(focusUnit.at,Math.max(7,rig.pose.scale),focusUnit)
  }
  const observer=new ResizeObserver(()=>{resize();if(current)centre()})
  const follow=new ResizeObserver(()=>{if(current&&!sheet.hidden)centre()})
  observer.observe(el);follow.observe(sheet)
  document.addEventListener('visibilitychange',invalidate,{signal:signal.signal})
  canvas.addEventListener('webglcontextlost',()=>failed(false),{signal:signal.signal})
  renderer.debug.onShaderError=()=>queueMicrotask(()=>{if(!dead)failed(false)})
  el.prepend(canvas,hud)
  el.classList.add('map3d')
  resize()
  return {
    update(data:MapData,moving:Unit|undefined,unit:Unit|undefined,atlas:boolean){
      const changed=data.selected!==current?.selected||unit?.key!==focusUnit?.key
      current=data;focusUnit=unit
      group.hidden=true
      land.tint(data,atlas);pieces.update(data,moving,unit?.key??null);invalidate()
      if(changed)centre()
    },
    centre,focus,
    zoom(k:number){input.fly({...rig.pose,scale:k*rig.pose.scale})},
    north(){input.fly({...rig.pose,yaw:0})},
    overview(){input.fly({x:500,y:351,scale:rig.minimum,yaw:0})},
    viewport:()=>({...rig.pose}),
    destroy(){
      dead=true;signal.abort();input.destroy();observer.disconnect();follow.disconnect()
      cancelAnimationFrame(pending);clearTimeout(timer)
      pieces.destroy();land.destroy()
      renderer.dispose();renderer.forceContextLoss()
      canvas.remove();hud.remove();el.classList.remove('map3d','far');group.hidden=true
    },
  }
}
