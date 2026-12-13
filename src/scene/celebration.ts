import * as T from 'three'
import { empire } from '../game/imperium'
import { serial } from '../game/timeline'
import type { State } from '../game/types'

// Pool shared by the forum's ceremonies, works and emergency beacons.
export function celebration(scene:T.Scene){
 const root=new T.Group()
 scene.add(root)
 const pole=new T.CylinderGeometry(.038,.05,3,6)
 const banner=new T.BoxGeometry(.8,1.4,.05)
 const orb=new T.IcosahedronGeometry(.17,0)
 const metal=new T.MeshStandardMaterial({color:0xb69344})
 const cloth=new T.MeshStandardMaterial({color:0x9a1821})
 const glow=new T.MeshBasicMaterial({color:0xffbd36})
 const haze=new T.MeshStandardMaterial({color:0x4a4040,transparent:true,opacity:.48,depthWrite:false})
 const posts=[-1,1].map(side=>{
   const mast=new T.Mesh(pole,metal),flag=new T.Mesh(banner,cloth),tip=new T.Mesh(orb,glow)
   mast.position.set(side*2.7,1.5,2)
   flag.position.set(side*2.7,2.1,2.06)
   tip.position.set(side*2.7,3.06,2)
   root.add(mast,flag,tip)
   return flag
 })
 const motes=Array.from({length:18},()=>{const mesh=new T.Mesh<T.IcosahedronGeometry,T.Material>(orb,glow);root.add(mesh);return mesh})
 const fire=new T.MeshBasicMaterial({color:0xff6611})
 const flames=Array.from({length:6},(_,i)=>{
  const flame=new T.Mesh(new T.ConeGeometry(.25,1.7,6),i%2?fire:glow)
  root.add(flame);return flame
 })
 let crisis=false
 function set(s:State){
   const x=empire(s)
   const succession=(s.systems.destiny as {history?:{year:number;text:string}[]}|undefined)?.history?.some(e=>e.year===s.journal.at(-1)?.year&&e.text.includes('generación'))
   crisis=!!s.revolt||!!x.war||x.scar>14
   for(const f of flames)f.visible=crisis
   root.visible=crisis||!!succession||x.events.some(e=>e.text.startsWith('Victoria en ')&&serial(s.year)-serial(e.year)<2)
   cloth.color.setHex(crisis?0x3e3134:succession?0x65298f:0xad2024)
 }
 function update(time:number){
   if(!root.visible)return
   if(crisis)flames.forEach((f,i)=>{
     f.position.set((i%2?1:-1)*2.65+.21*Math.sin(i*2),1.2,2.2+i*.07)
     f.scale.y=.8+.42*Math.sin(time*5+i)
     f.rotation.z=Math.sin(time*3+i)*.15
   })
   posts.forEach((f,i)=>{f.rotation.y=.23*Math.sin(time*2+i)})
   motes.forEach((m,i)=>{
     const t=(time*.37+i*.618)%1,side=i%2?1:-1
     m.position.set(side*2.7+t*(.8+Math.sin(i*12)),3+t*2.6,2+Math.cos(i)*t)
     m.material=crisis&&t>.24?haze:glow
     m.scale.setScalar(crisis?Math.sin(t*Math.PI)*1.6:.31*(1-t))
   })
 }
 return {root,set,update}
}
