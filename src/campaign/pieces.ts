import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { Owner } from '../data/regions'

export type Culture = 'roman'|'greek'|'punic'|'celtic'|'german'|'eastern'
// Familias visuales simplificadas [VALIDAR]. El propietario y las reglas proceden de la partida.
export function culture(owner:Owner):Culture {
  if(['italiots','epirus','macedon','seleucids','pontus','eastRome'].includes(owner))return 'greek'
  if(['carthage','numidians','ptolemies'].includes(owner))return 'punic'
  if(['gauls','britons','gallicEmpire','iberians','lusitanians','dacians'].includes(owner))return 'celtic'
  if(['germans','goths','alamanni','franks','vandals'].includes(owner))return 'german'
  if(['sassanids','huns','palmyra','parthia'].includes(owner))return 'eastern'
  return 'roman'
}
export type Piece=Culture|'town'|'soldier'|'general'|'ship'|'pine'|'tree'|'flag'|'plinth'|'siege'|'camp'|'battle'|'beacon'|'unknown'
export const kinds:Piece[]=['roman','greek','punic','celtic','german','eastern','town','soldier','general','ship','pine','tree','flag','plinth','siege','camp','battle','beacon','unknown']
/** Color por vértice, un solo material por lote. El eje local Y apunta hacia arriba. */
export function sculpt(kind:Piece){
  const list:T.BufferGeometry[]=[]
  const cream=0xffe6af,stone=0xe6b77b,red=0xb34628,wood=0x6a3924,gold=0xf6b542
  function part(g:T.BufferGeometry,c:number,x:number,y:number,z:number,ry=0,rz=0){
    g.rotateY(ry);g.rotateZ(rz);g.translate(x,y,z)
    const col=new T.Color(c),colors=new Float32Array(g.attributes.position.count*3)
    for(let i=0;i<colors.length;i+=3)col.toArray(colors,i)
    g.setAttribute('color',new T.BufferAttribute(colors,3));list.push(g)
  }
  const box=(x:number,y:number,z:number,w:number,h:number,d:number,c:number,rz=0)=>part(new T.BoxGeometry(w,h,d),c,x,y,z,0,rz)
  const drum=(x:number,y:number,z:number,r:number,h:number,c:number,top=r,n=8)=>part(new T.CylinderGeometry(top,r,h,n),c,x,y,z,Math.PI/n)
  const roof=(x:number,y:number,z:number,r:number,h:number,c:number)=>drum(x,y,z,r,h,c,0,4)
  const house=(x:number,z:number,r:number,c=red)=>{
    box(x,r*.55,z,r*1.35,r*1.1,r*1.35,cream)
    roof(x,r*1.39,z,r*1.24,r*.68,c)
    box(x,r*.32,z+.68*r,.32*r,.63*r,.06*r,wood)
  }
  switch(kind){
    case 'plinth':drum(0,0,0,1,.19,0xffffff,.93,12);break
    case 'pine':
    case 'tree':
      drum(0,.35,0,.095,.7,wood,.075,3)
      if(kind==='pine'){
        drum(0,.76,0,.51,1.04,0x346342,0,5)
        drum(0,1.17,0,.36,.91,0x658442,0,5)
      }else{
        drum(0,.79,0,.36,.44,0x647b35,.57,5)
        drum(0,1.16,0,.57,.34,0x94a447,.24,5)
      }
      break
    case 'town':house(-.28,0,.47);house(.35,.15,.34);break
    case 'unknown':drum(0,.31,0,.4,.7,0xa9987b,.22,5);break
    case 'roman':case 'greek':{
      const roman=kind==='roman'
      drum(0,.12,0,.98,.25,stone,.95,10)
      box(0,.35,-.18,1.25,.25,1.04,cream)
      box(0,.76,-.28,.95,.75,.66,stone)
      for(const x of [-.47,-.16,.16,.47])drum(x,.78,.26,.075,.68,0xfff4d0,.069,5)
      box(0,1.14,-.17,1.38,.14,1.12,cream)
      roof(0,1.42,-.17,1.07,.42,roman?red:0x387585)
      if(roman){
        for(const x of [-.64,.64]){box(x,.47,.54,.31,.61,.32,stone);roof(x,.86,.54,.31,.28,red)}
        box(0,.42,.71,.99,.31,.12,cream)
        box(0,.35,.79,.24,.34,.06,wood)
      }else{drum(0,.22,0,1.04,.16,0xfff3d9,1,10)}
      break
    }
    case 'punic':
      drum(0,.22,0,.96,.46,stone,.93,10)
      drum(0,.46,0,.94,.06,0x338080,.94,10)
      for(const x of [-.53,.53]){box(x,.85,.19,.38,.84,.42,cream);box(x,1.28,.19,.47,.16,.46,0x3f8286)}
      box(0,.83,-.27,.77,.94,.7,stone)
      roof(0,1.52,-.27,.65,.56,gold)
      box(0,.56,.63,.94,.3,.28,cream)
      break
    case 'eastern':
      for(let i=0;i<3;i++)box(0,.21+i*.35,0,1.61-i*.32,.4,1.49-i*.32,i===1?0xb77345:cream)
      drum(0,1.18,0,.52,.33,0x378b92,.44)
      drum(0,1.51,0,.44,.36,0x44adb3,.07)
      drum(0,1.79,0,.08,.28,gold,0,5)
      break
    case 'celtic':
      drum(0,.18,0,.94,.39,wood,.96,10)
      for(const [x,z,r] of [[-.35,-.19,.47],[.39,-.17,.36],[.12,.47,.33]]){
        drum(x,.61,z,r,.57,stone)
        drum(x,1.12,z,r*1.23,.71,0xce8d38,.055)
      }
      break
    case 'german':
      drum(0,.15,0,.99,.31,wood,.98,9)
      box(0,.66,0,.85,.74,1.34,stone)
      for(const s of [-1,1])box(s*.3,1.31,0,.12,1.3,1.55,0x623826,s*.5)
      box(0,.58,.68,.39,.62,.06,wood)
      house(-.65,.3,.29,wood)
      break
    case 'general':case 'soldier':
      for(const side of [-1,1])box(side*.17,.32,0,.21,.65,.24,wood)
      drum(0,.75,0,.39,.69,kind==='general'?red:0x807672,.29,6)
      drum(0,1.27,0,.22,.4,0xe5b27c,.23,7)
      drum(0,1.5,0,.31,.29,kind==='general'?gold:0xbfc4c1,.2,7)
      if(kind==='general'){box(0,1.79,0,.17,.34,.64,red);box(0,.84,-.29,.88,1.06,.15,red)}
      box(-.41,.84,.21,.49,.79,.18,0x9b3728)
      box(-.41,.84,.32,.13,.61,.04,gold)
      break
    case 'flag':
      drum(.43,1.28,0,.043,2.56,0xffefb8,.043,5)
      box(.84,2.06,0,.86,.68,.09,0xffffff)
      break
    case 'ship':
      drum(0,.22,0,.54,.44,wood,.95,6)
      box(0,.35,0,2.31,.27,.54,0x873c23)
      box(0,1,0,.08,1.86,.08,wood)
      box(0,1.22,0,1.42,.88,.18,0xfff1cf)
      box(0,1.22,.11,.26,.83,.08,red)
      box(-1.11,.57,0,.16,.68,.36,wood,.42)
      break
    case 'siege':
      box(0,.72,0,.79,1.44,.68,wood)
      for(const h of [.3,.86,1.38])box(0,h,0,.95,.13,.79,gold)
      break
    case 'camp':roof(0,.58,0,.97,1.1,cream);break
    case 'battle':for(const s of [-1,1])box(0,.86,0,.2,1.84,.21,0x8c2920,s*.77);break
    case 'beacon':drum(0,.6,0,.55,1.2,0xdf531c,.07,6);break
  }
  const g=mergeGeometries(list)
  for(const part of list)part.dispose()
  return g
}
export function workshop(scene:T.Scene){
  const matrix=new T.Matrix4(),q=new T.Quaternion(),pos=new T.Vector3(),scale=new T.Vector3(),color=new T.Color()
  const axis=new T.Vector3(0,1,0)
  const mat=new T.MeshLambertMaterial({vertexColors:true,flatShading:true})
  const batches=new Map<Piece,T.InstancedMesh>()
  const key=new T.DirectionalLight(0xffefd5,2.35)
  key.position.set(-5,9,-4)
  scene.add(key,new T.HemisphereLight(0xfff7e8,0xe7bd99,1.9))
  function put(kind:Piece,x:number,y:number,z:number,r:number,yaw=0,tint='#ffffff'){
    let m=batches.get(kind)
    if(!m){
      m=new T.InstancedMesh(sculpt(kind),mat,kind==='tree'||kind==='pine'?540:180)
      m.count=0;m.frustumCulled=false
      batches.set(kind,m);scene.add(m)
    }
    if(m.count>=m.instanceMatrix.count)return
    matrix.compose(pos.set(x,y,z),q.setFromAxisAngle(axis,yaw),scale.setScalar(r))
    m.setMatrixAt(m.count,matrix)
    m.setColorAt(m.count++,color.setStyle(tint))
  }
  return {put,begin(){for(const b of batches.values())b.count=0},
    end(){for(const b of batches.values()){b.visible=!!b.count;b.instanceMatrix.needsUpdate=true;if(b.instanceColor)b.instanceColor.needsUpdate=true}},
    destroy(){for(const b of batches.values()){b.geometry.dispose();b.dispose()}mat.dispose()}}
}
