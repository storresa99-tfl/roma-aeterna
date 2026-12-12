import type { RegionId } from '../game/contracts'
import { borders } from '../data/geo-borders'
import { factions } from '../data/factions'
import { isRelevant,landLinks,seaLinks } from '../data/regions'
import { viaAppia } from '../data/map-sites'
import { route, strengthEstimate } from '../game/world'
import { t } from '../data/text'
import { spot,type MapData,type Unit } from '../ui/map-view'
import { point,type Point } from './relief'

type Height=(x:number,y:number)=>number
/** Algunos centroides de la campaña original quedan en aguas someras.
 * Mover solo la maqueta hasta apoyar su base, sin alterar las coordenadas del juego. */
const sites=new WeakMap<Height,Map<RegionId,Point>>()
export function settlement(id:RegionId,height:Height) {
  let cache=sites.get(height)
  if(!cache){cache=new Map();sites.set(height,cache)}
  const cached=cache.get(id)
  if(cached)return cached
  const p=spot(id)
  let result=p
  if(height(p.x,p.y)<.13){
    const [dx,dy]=borders[id]?.sea??[0,1]
    outer:for(let i=1;i<=16;i++)for(let j=0;j<20;j++){
      const angle=Math.atan2(-dy,-dx)+j*2.4
      const x=p.x+i*Math.cos(angle),y=p.y+i*Math.sin(angle)
      if(height(x,y)>.36){result={x,y};break outer}
    }
  }
  cache.set(id,result)
  return result
}
export function harbour(id:RegionId,height:Height,offset=0){
  const [a,b,d]=borders[id]?.sea??[0,1,1]
  const p=spot(id)
  for(let i=1;i<=38;i++){
    const theta=Math.atan2(b,a)+offset
    const x=p.x+Math.cos(theta)*(d+i),y=p.y+Math.sin(theta)*(d+i)
    if(height(x,y)===0)return {x,y}
  }
  return p
}
// Desvíos puramente visuales. Se conservan las paradas (y el coste) del motor.
const channels=new WeakMap<Height,Map<string,Point[]>>()
export function waterway(a:Point,b:Point,height:Height):Point[] {
  let cache=channels.get(height)
  if(!cache){cache=new Map();channels.set(height,cache)}
  const key=[a.x,a.y,b.x,b.y].join(',')
  const known=cache.get(key)
  if(known)return known
  const clear=(p:Point,q:Point)=>{
    const steps=Math.ceil(Math.hypot(p.x-q.x,p.y-q.y)*2)
    for(let i=1;i<steps;i++)if(height(p.x+(q.x-p.x)*i/steps,p.y+(q.y-p.y)*i/steps)>0)return false
    return true
  }
  let path=[a,b]
  if(!clear(a,b)){
    const dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy)
    search:for(let gap=2;gap<=64;gap+=2)for(const side of [1,-1]){
      const x=-dy*gap*side/len,y=dx*gap*side/len
      for(const [u,v] of [[.5,.5],[.22,.78],[0,1],[-.15,1.15]]){
        const p={x:a.x+dx*u+x,y:a.y+dy*u+y},q={x:a.x+dx*v+x,y:a.y+dy*v+y}
        if([p,q].some(c=>c.x<0||c.y<0||c.x>1000||c.y>702||height(c.x,c.y)>0))continue
        if(clear(a,p)&&clear(p,q)&&clear(q,b)){
          path=u===v?[a,p,b]:[a,p,q,b]
          break search
        }
      }
    }
  }
  cache.set(key,path)
  return path
}
export function cluster(units:Unit[],scale:number,selected?:string|null){
  const bins:Unit[][]=[]
  for(const u of units){
    const stack=bins.find(g=>{
      if(u.key===selected||g[0].key===selected||scale>=7.8)return false
      if((u.kind==='fleet')!==(g[0].kind==='fleet')||u.faction!==g[0].faction)return false
      const a=spot(u.at),b=spot(g[0].at)
      return Math.hypot(a.x-b.x,a.y-b.y)*scale<38
    })
    if(stack)stack.push(u)
    else bins.push([u])
  }
  return bins
}
/** La fuerza puede seguir en su base mientras su objetivo está sitiado. */
export function siegeAt(id:RegionId,data:MapData,units:Unit[]){
  return data.sieges?.some(a=>a.target===id)||units.some(a=>a.siege&&(a.target??a.at)===id)
}
export function badge(group:Unit[],data:MapData) {
  const u=group[0]
  const sum=group.reduce((n,a)=>n+(a.count??a.strength),0)
  const [lo,hi]=strengthEstimate(sum,data.intel?.(u.at).error??data.scouting)
  const count=u.kind==='foe'?`≈${lo}–${hi}`:String(sum)
  const state=u.siege?'Asedio':u.target?'Marcha':u.kind==='fleet'?'Flota':
    u.orders==='patrol'?'Patrulla':u.kind==='foe'||data.world.regions[u.at].owner!=='rome'?'Campamento':'Guarnición'
  return [u.general?'★':'',count,group.length>1?'×'+group.length:state,u.arrival?t.monthless(u.arrival):'',u.supplied===false?'!':''].filter(Boolean).join(' ')
}
export type Trail={points:Point[];water?:boolean;kind:'army'|'enemy'|'trade'|'sea'|'ally'|'plan'|'link'|'road';tags?:{at:Point;label:string;warn:boolean}[]}
export function trails(data:MapData,moving:Unit|undefined,height:Height) {
  const paths:Trail[]=[]
  const visible=(id:RegionId)=>isRelevant(id,data.era)&&(!data.known||data.known.has(id))
  const coords=(ids:readonly RegionId[],water=false)=>ids.map(id=>water?harbour(id,height):settlement(id,height))
  const selection=data.selected
  if(selection&&visible(selection)){
    for(const id of landLinks[selection].filter(visible))paths.push({points:coords([selection,id]),kind:'link'})
    for(const id of seaLinks[selection].filter(visible))paths.push({points:coords([selection,id],true),kind:'sea'})
  }
  if(data.appianRoad)paths.push({points:viaAppia.places.map(([x,y])=>point(x,y)),kind:'road'})
  if(data.layer==='trade'){
    for(const lane of data.trade??[]){
      const sea=lane.kind==='sea'
      paths.push({points:coords(['roma',...(route('roma',lane.to,sea)??[lane.to])],sea),kind:sea?'sea':'trade'})
    }
  }else if(data.layer==='diplomacy'){
    for(const [a,b] of data.pacts??[]){
      const [x,y]=[a,b].map(f=>factions[f].home.find(id=>visible(id)&&data.world.regions[id].owner===f))
      if(x&&y)paths.push({points:coords([x,y]),kind:'ally'})
    }
  }else{
    for(const a of data.world.armies)if(visible(a.at)&&a.path.length){
      const first=a.path.findIndex(id=>!visible(id))
      paths.push({points:coords([a.at,...(first<0?a.path:a.path.slice(0,first))]),kind:'enemy'})
    }
    for(const a of [...data.armies??[],...data.fleetForces??[]]){
      if(!a.path?.length||moving?.id===String(a.id))continue
      const pts=coords([a.at,...a.path],!!data.fleetForces?.includes(a))
      paths.push({points:pts,kind:'army',water:!!data.fleetForces?.includes(a),tags:a.stops?.map((idx,i)=>({at:pts[idx+1],label:i===a.stops!.length-1&&a.arrival?t.monthless(a.arrival):'+'+(i+1),warn:a.supplied===false}))})
    }
  }
  const plan=selection&&moving?data.march?.(moving.id,selection):undefined
  if(moving&&plan?.path.length){
    const pts=coords([moving.at,...plan.path],moving.kind==='fleet')
    const tags=(plan.stops??[plan.path.length-1]).map((idx,i)=>({at:pts[idx+1],label:'Año '+(i+1),warn:false}))
    for(const [id,label] of [[plan.blocked,'Riesgo'],[plan.unsupplied,'Sin suministro']] as const){
      if(id)tags.push({at:settlement(id,height),label,warn:true})
    }
    paths.push({points:pts,kind:'plan',water:moving.kind==='fleet',tags})
  }
  return paths
}

/** Cada segmento sigue la cota del terreno y se proyecta de nuevo al girar la cámara. */
export function contour(path:Trail,height:Height) {
  const nodes:(Point & {z:number})[]=[]
  const points=path.water||path.kind==='sea'
    ?path.points.flatMap((p,i,list)=>i?waterway(list[i-1],p,height).slice(1):[p])
    :path.points
  for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i]
    const n=Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)/1.2))
    for(let k=i===1?0:1;k<=n;k++){
      const x=a.x+(b.x-a.x)*k/n,y=a.y+(b.y-a.y)*k/n
      nodes.push({x,y,z:height(x,y)+.12})
    }
  }
  return {...path,nodes}
}
