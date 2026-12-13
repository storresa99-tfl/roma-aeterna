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
  for(let i=1;i<=86;i++)for(let j=0;j<32;j++){
    const x=p.x+i*Math.cos(j*2.4),y=p.y+i*Math.sin(j*2.4)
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
  // A* con preferencia por la franja litoral. Cada arista se comprueba sobre el relieve real.
  const length=(p:Point,q:Point)=>Math.hypot(p.x-q.x,p.y-q.y)
  const near=(p:Point)=>[6,15,28].some(r=>height(p.x+r,p.y)||height(p.x-r,p.y)||height(p.x,p.y+r)||height(p.x,p.y-r))
  function trace(step:number){
    const W=Math.floor(1000/step)+1
    const point=(k:number)=>({x:k%W*step,y:Math.floor(k/W)*step})
    const parents=new Map<number,number>(),cost=new Map<number,number>()
    const heap:{key:number;f:number;g:number}[]=[]
    const add=(key:number,g:number,parent:number)=>{
      if(g>=(cost.get(key)??Infinity))return
      parents.set(key,parent);cost.set(key,g)
      const n={key,g,f:g+length(point(key),b)}
      let i=heap.length
      while(i>0&&heap[(i-1)>>1].f>n.f){heap[i]=heap[(i-1)>>1];i=(i-1)>>1}
      heap[i]=n
    }
    const pop=()=>{
      const first=heap[0],last=heap.pop()!
      if(heap.length){
        let i=0
        while(2*i+1<heap.length){
          let child=i*2+1
          if(heap[child+1]?.f<heap[child].f)child++
          if(heap[child].f>=last.f)break
          heap[i]=heap[child];i=child
        }
        heap[i]=last
      }
      return first
    }
    const inside=(p:Point)=>p.x>=0&&p.x<=1000&&p.y>=0&&p.y<=702&&!height(p.x,p.y)
    for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){
      const k=(Math.round(a.y/step)+i)*W+Math.round(a.x/step)+j,q=point(k)
      if(inside(q)&&length(a,q)<step*3&&clear(a,q))add(k,length(a,q),-1)
    }
    let count=0
    while(heap.length&&++count<100000){
      const {key:k,g}=pop(),p=point(k)
      if(cost.get(k)!==g)continue
      if(length(p,b)<step*3&&clear(p,b)){
        const points=[b]
        for(let i=k;i>=0;i=parents.get(i)!)points.push(point(i))
        points.push(a);points.reverse()
        const out=[a]
        for(let i=0;i<points.length-1;){
          let j=Math.min(points.length-1,i+Math.ceil(28/step))
          while(j>i+1&&!clear(points[i],points[j]))j--
          out.push(points[j]);i=j
        }
        return out
      }
      for(const d of [1,-1,W,-W,W-1,W+1,1-W,-1-W]){
        const q=point(k+d)
        if((cost.get(k+d)??Infinity)<=g+step||Math.abs(q.x-p.x)>step||!inside(q)||!clear(p,q))continue
        add(k+d,g+length(p,q)*(near(q)?1:1.55),k)
      }
    }
    return []
  }
  let path=length(a,b)<68&&clear(a,b)?[a,b]:trace(3)
  if(!path.length)path=trace(1)
  if(path.length)cache.set([b.x,b.y,a.x,a.y].join(','),[...path].reverse())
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
  if(data.appianRoad&&(data.layer==='trade'||data.layer==='politics')){
    const paved=(id:RegionId)=>visible(id)&&data.world.regions[id].owner==='rome'&&(id==='roma'||(data.provinces?.[id]?.years??0)>=5)
    for(const id of Object.keys(landLinks) as RegionId[])if(paved(id)){
      for(const to of landLinks[id])if(id<to&&paved(to)){
        const points=coords([id,to]),[a,b]=points
        // Do not paint links across a bay as paved highways.
        if(Array.from({length:12},(_,i)=>(i+1)/13).every(t=>height(a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t)>0))paths.push({points,kind:'road'})
      }
    }
  }
  if(data.layer==='trade'){
    for(const lane of data.trade??[]){
      const sea=lane.kind==='sea'
      paths.push({points:coords(sea?['roma',lane.to]:['roma',...(route('roma',lane.to,false)??[lane.to])],sea),kind:sea?'sea':'trade'})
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
  let points=path.points
  if(path.water||path.kind==='sea'){
    points=path.points.slice(0,1)
    for(let i=1;i<path.points.length;i++){
      const leg=waterway(path.points[i-1],path.points[i],height)
      if(!leg.length)break
      points.push(...leg.slice(1))
    }
  }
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
