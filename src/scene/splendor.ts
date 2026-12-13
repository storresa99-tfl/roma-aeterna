import {detail} from '../ui/pixels'
import * as T from 'three'
import type {Building,State} from '../game/types'
import {empire} from '../game/imperium'
import {destiny} from '../game/destiny'
import {eraOf} from '../game/year'
import {slotAt} from '../data/layout'

// Local details are merged into the city's existing static batches.
export function precinct(parent:T.Group,b:Building,r:number,age:number,ruin:boolean,people=0){
 if(!b.level||!['house','market','forum','temple','farm','port'].includes(b.kind))return
 const stone=age<2?0xc89155:age<4?0xd4b68b:0xf2dfb6
 const publicSite=['market','forum','port'].includes(b.kind)
 const mat=new Map<number,T.MeshStandardMaterial>()
 function mesh(g:T.BufferGeometry,x:number,y:number,z:number,color:number){
  if(!mat.has(color))mat.set(color,new T.MeshStandardMaterial({color}))
  const m=new T.Mesh(g,mat.get(color));m.position.set(x,y,z);parent.add(m);return m
 }
 function box(w:number,h:number,d:number,x:number,y:number,z:number,color:number){
  return mesh(new T.BoxGeometry(w,h,d),x,y,z,color)
 }
 if(publicSite){
  const px=-r*.92,pz=r*.78
  for(const a of [-1,1])for(const k of [-1,1])box(.055,1,.055,px+a*.48,.5,pz+k*.31,0x68462c)
  for(let i=0;i<6;i++)box(.19,.07,.87,px-.475+.19*i,1,pz,i%2?stone:age<3?0xb85125:0x9b232b).rotation.x=.16
  box(1,.42,.55,px,.21,pz,0x724728)
  for(let i=0;i<9;i++)mesh(new T.IcosahedronGeometry(.088,0),px+(i%3-1)*.26,.49,pz+(Math.floor(i/3)-1)*.14,[0x962f29,0xf2b033,0x7d923a][i%3])
 }
 if(b.kind==='farm'){
  for(let i=0;i<5;i++)for(let j=0;j<3;j++)mesh(new T.ConeGeometry(.15,.55,5),r*.89-j*.24,.27,(i-2)*.38,0x83862c)
 }else if(!ruin){
  for(const k of [-1,1]){
   const x=r*.88,z=r*k*.72
   box(.29,.26,.29,x,.13,z,stone)
   mesh(new T.ConeGeometry(.23,.94+.15*k,7),x,.66,z,0x375837)
  }
  if(age>=2&&b.kind==='house'){
   const wings=Math.min(3,Math.floor(people/12000),age-1)
   for(let j=0;j<wings;j++){
    const x=(j-1)*r*.53,z=-r*.87,h=.46+.22*((age+j)%3)
    box(r*.46,h,.51,x,h/2,z,stone)
    box(r*.51,.09,.59,x,h+.045,z,0xa25032)
    for(const side of [-1,1])box(.09,.17,.025,x+side*r*.105,h*.64,z+.261,0x4c3a30)
   }
  }
  if(age>=3&&b.kind==='house'){
   const levels=Math.min(3,1+Math.floor(b.level/3))
   for(let j=0;j<levels;j++){
    box(1,.65,.66,-r*.82,j*.68+.33,-.25,stone)
    for(const i of [-1,0,1])box(.14,.26,.035,-r*.82+i*.29,j*.68+.34,.09,0x57382b)
   }
   box(1.13,.14,.8,-r*.82,levels*.68,-.25,0xad472b)
  }
 }else for(let i=0;i<7;i++)box(.32,.23,.21,r*.78,.13,(i-3)*.23,0x7b6654).rotation.y=i
}
export function civicLife(scene:T.Scene){
 const group=new T.Group();scene.add(group)
 const body=new T.CylinderGeometry(.085,.14,.34,6),head=new T.IcosahedronGeometry(.093,1)
 const colors=[0xf2ca71,0xf1dfbc,0xaa2e25,0x604479].map(color=>new T.MeshStandardMaterial({color}))
 const skin=new T.MeshStandardMaterial({color:0xb8764e})
 const crowd=Array.from({length:18},(_,i)=>{
  const p=new T.Group(),face=new T.Mesh(head,skin)
  face.position.y=.26;p.add(new T.Mesh(body,colors[i%4]),face);group.add(p);return p
 })
 const embers=new T.MeshBasicMaterial({color:0xff8a21})
 const fires=Array.from({length:5},()=>{const f=new T.Mesh(new T.ConeGeometry(.49,2.4,6),embers);group.add(f);return f})
 const flags=Array.from({length:3},()=>{
  const rig=new T.Group()
  const pole=new T.Mesh(new T.BoxGeometry(.09,3,.09),skin)
  const flag=new T.Mesh(new T.BoxGeometry(.94,.57,.07),colors[0])
  pole.position.y=1.5;flag.position.set(.47,2.7,0);rig.add(pole,flag);group.add(rig)
  return rig
 })
 let protest=false,festival=false,lean=false

 function set(s:State,height:(x:number,z:number)=>number){
  const x=empire(s)
  protest=!!s.revolt||!!x.war
  lean=s.foodDeficit
  festival=!!destiny(s).fair||x.events.slice(-6).some(e=>e.year===s.year&&e.text.startsWith('Victoria'))
  const forum=s.buildings.find(b=>b.kind==='forum')
  const a=forum&&slotAt(forum.kind,forum)
  group.visible=!!a
  if(!a)return
  const works=s.works.filter(w=>!w.waiting)
  flags.forEach((rig,i)=>{
   const b=s.buildings.find(b=>b.id===works[i]?.building),v=b&&slotAt(b.kind,b)
   rig.visible=!!v
   if(v)rig.position.set(v.x+1,height(v.x+1,v.z)+.6,v.z)
  })
  crowd.forEach((p,i)=>{
   p.visible=i<([3,8,13,18][Number(detail())]??8)&&i<(protest||festival?18:lean?3:Math.min(15,5+eraOf(s.year)+Math.floor(s.people/6500)))
   const cloth=p.children[0] as T.Mesh
   cloth.material=colors[protest?2:festival?i%2:lean?3:i%4]
   const theta=i*2.4,r=2.7+.35*(i%3)
   const u=a.x+r*Math.cos(theta),v=a.z+r*Math.sin(theta)
   p.position.set(u,height(u,v)+.24,v)
   p.userData.y=p.position.y;p.userData.x=u
  })
  const sites=s.buildings.flatMap(b=>{const v=slotAt(b.kind,b);return v&&b.kind!=='forum'&&b.level?[v]:[]}).sort((u,v)=>Math.hypot(u.x-a.x,u.z-a.z)-Math.hypot(v.x-a.x,v.z-a.z))
  fires.forEach((f,i)=>{
   const p=sites[i];f.visible=protest&&!!p&&i<Math.min(5,1+(x.war?8-x.war:0))
   if(p)f.position.set(p.x,height(p.x,p.z)+1.55,p.z)
  })
 }
 return {set,update(time:number,far:boolean){
  if(!group.visible)return
  flags.forEach((f,i)=>{if(f.visible)f.rotation.y=.35*Math.sin(time*3+i)})
  crowd.forEach((p,i)=>{
   if(!p.visible)return
   const speed=lean?.3:festival?1.4:.75
   const wave=time*speed+i
   p.position.x=p.userData.x+Math.cos(wave)*(far?.1:.6)
   p.rotation.y=wave
   p.position.y=p.userData.y+(far?0:Math.abs(Math.sin(time*4+i))*(protest?.19:festival?.14:.05))
  })
  fires.forEach((f,i)=>f.scale.y=.8+.42*Math.sin(time*6+i))
 }}
}
