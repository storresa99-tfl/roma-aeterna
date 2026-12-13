import {initialTown} from '../game/towns'
import type { Scene } from 'three'
import { regionIds,type RegionId } from '../game/contracts'
import { isRelevant,regions } from '../data/regions'
import { mapSites,mapPasses } from '../data/map-sites'
import { unitsOf,ownerColor,seaLabels,riverLabels,rangeLabels,type MapData,type Unit } from '../ui/map-view'
import { culture, workshop } from './pieces'
import { clamp,hash,noise,point,type Point } from './relief'
import { route } from '../game/world'
import { badge,cluster,contour,harbour,settlement,siegeAt,trails } from './orders'
import type { Survey } from './camera'

type Hit = Point & {id:RegionId;unit?:string;group?:Unit[];width?:number}
type Box={x:number;y:number;w:number;h:number}
type Caption={p:Point;name:string;priority:number;style:'name'|'title'|'info'|'water'|'minor'|'risk'|'range'|'year';hit?:Hit}
const colors={army:'#a3262a',enemy:'#673149',trade:'#a76117',sea:'#11576b',ally:'#644797',plan:'#b12a21',link:'#6c5034',road:'#8f5a37'}
const factionPaint=(color:string)=>color.replace(/hsl\((\d+) (\d+%) (\d+%)\)/,'hsl($1,$2,$3)')
export function board(scene:Scene,hud:HTMLCanvasElement,rig:Survey,dark:boolean,reduced:boolean){
  const ctx=hud.getContext('2d')!,pieces=workshop(scene)
  let hits:Hit[]=[],labels:Caption[]=[],busy:Box[]=[]
  let data:MapData,units:Unit[]=[],ids:RegionId[]=[],routes:ReturnType<typeof contour>[]=[]
  let selected:string|null=null,started=0,from:MapData['from']
  const ground=rig.height
  const journeys=new Map<string,Point[]>()
  const screen=(p:Point)=>rig.project(p)
  const on=(p:Point,pad=30)=>p.x>-pad&&p.y>-pad&&p.x<rig.w+pad&&p.y<rig.h+pad
  function update(d:MapData,moving:Unit|undefined,unit:string|null) {
    if(!started){started=performance.now();from=d.from}
    data=d;selected=unit
    units=unitsOf(d)
    ids=regionIds.filter(id=>isRelevant(id,d.era))
    routes=trails(d,moving,ground).map(p=>contour(p,ground))
  }
  function paths(time:number) {
    ctx.lineJoin=ctx.lineCap='round'
    for(const {nodes,kind,tags} of routes){
      if(nodes.length<2)continue
      const color=colors[kind],plan=kind==='plan'
      const points=nodes.map(p=>rig.project(p,p.z))
      ctx.beginPath()
      for(const p of points)ctx.lineTo(p.x,p.y)
      ctx.setLineDash(kind==='road'?[]:kind==='link'?[3,5]:[8,4])
      ctx.lineDashOffset=reduced?0:-time*7
      ctx.strokeStyle='#ffedbe';ctx.lineWidth=plan?6:3;ctx.stroke()
      ctx.strokeStyle=color;ctx.lineWidth=plan?3.5:kind==='link'?1:2;ctx.stroke()
      ctx.setLineDash([])
      if(!reduced&&(kind==='sea'||kind==='trade'||kind==='road')&&rig.pose.scale>1.3){
        const t=time*.12%1*(points.length-1),k=Math.floor(t),a=points[k],b=points[k+1]
        ctx.beginPath();ctx.arc(a.x+(b.x-a.x)*(t-k),a.y+(b.y-a.y)*(t-k),2.7,0,Math.PI*2)
        ctx.fillStyle='#ffdc87';ctx.strokeStyle='#694a2d';ctx.lineWidth=1;ctx.fill();ctx.stroke()
      }
      if(kind!=='road'&&kind!=='link'){
        let gap=0
        for(let i=1;i<points.length;i++){
          const a=points[i-1],b=points[i]
          gap+=Math.hypot(a.x-b.x,a.y-b.y)
          if(gap<54&&i!==Math.ceil(points.length*.57))continue
          gap=0
          ctx.save();ctx.translate(b.x,b.y);ctx.rotate(Math.atan2(b.y-a.y,b.x-a.x))
          ctx.fillStyle=color;ctx.strokeStyle='#fff0c1';ctx.lineWidth=1.6
          ctx.beginPath();ctx.moveTo(6,0);ctx.lineTo(-5,-5);ctx.lineTo(-4,0);ctx.lineTo(-5,5);ctx.closePath();ctx.stroke();ctx.fill();ctx.restore()
        }
      }
      for(const tag of tags??[])if(tag.at)labels.push({p:screen(tag.at),name:tag.label,priority:tag.warn?102:91,style:tag.warn?'risk':'year'})
    }
  }
  function write({p,name,style,hit}:Caption){
    if(!on(p,2))return
    const major=style==='title',tag=['risk','info','year'].includes(style),water=style==='water',faded=water||style==='range'
    const size=major?15:tag?11:style==='name'?13:faded?clamp(10+rig.pose.scale*.65,11,17):11
    ctx.font=(faded?'italic 600 ':'bold ')+size+(tag?'px system-ui':'px Georgia, serif')
    const width=Math.ceil(ctx.measureText(name).width)+10
    const offset=major?36:style==='info'?16:style==='minor'?12:20
    const options=faded?[[0,0]]:[[0,offset],[0,-offset-12],[width/2+15,0],[-width/2-15,0],[0,offset+21],[0,-offset-34]]
    for(const [dx,dy] of options){
      const x=clamp(p.x+dx,width/2+2,rig.w-width/2-2),y=p.y+dy
      if(y<12||y>rig.h-12||busy.some(b=>Math.abs(x-b.x)<(width+b.w)/2&&Math.abs(y-b.y)<(20+b.h)/2))continue
      busy.push({x,y,w:width,h:21})
      ctx.textAlign='center';ctx.textBaseline='middle'
      if(major||tag){
        ctx.fillStyle=major?'#942226':style==='year'?'#625121':style==='risk'?'#952b19':'#30281fea'
        ctx.strokeStyle='#f9d895';ctx.lineWidth=1.4
        ctx.beginPath();ctx.roundRect(x-width/2,y-10,width,20,6);ctx.fill();ctx.stroke()
        ctx.fillStyle='#fffae7'
      }else{
        ctx.lineWidth=faded?2.3:3.3;ctx.strokeStyle=dark?'#2d2726e6':water?'#c6e1d994':'#fff0cbe8'
        ctx.strokeText(name,x,y)
        ctx.fillStyle=dark?'#fff5cd':water?'#235567':style==='range'?'#74452c':'#3e2518'
      }
      ctx.fillText(name,x,y+.5)
      if(hit)hits.push({...hit,x,y,width})
      return
    }
  }
  function forest(){
    const s=rig.pose.scale
    if(s<2)return
    const avoid=ids.map(id=>settlement(id,ground)).filter(p=>on(screen(p),12))
    const r=(rig.w+rig.h)/s*.66
    const step=s>5?2:5
    let count=0
    for(let i=Math.floor((rig.pose.x-r)/step);i*step<rig.pose.x+r;i++)for(let j=Math.floor((rig.pose.y-r)/step);j*step<rig.pose.y+r;j++){
      const x=(i+hash(i,j))*step,y=(j+hash(j,i))*step
      if(x<0||y<0||x>1000||y>702||y>490||noise(x*.078,y*.078)<.51)continue
      const z=ground(x,y)
      if(z<.42||z>3.9||!on(rig.project({x,y},z),4))continue
      if(avoid.some(p=>(p.x-x)**2+(p.y-y)**2<12))continue
      if(++count>650)return
      pieces.put(z>1.8||y<280?'pine':'tree',x,z-.2,y,.69+hash(i,j+14)*.66)
    }
  }
  function draw(time:number,blocked:Box[]){
    const s=rig.pose.scale,yaw=rig.pose.yaw
    ctx.setTransform(hud.width/rig.w,0,0,hud.height/rig.h,0,0)
    ctx.clearRect(0,0,rig.w,rig.h)
    busy=blocked;hits=[];labels=[]
    if(s<.62&&rig.h>rig.w*1.22){
      const line=rig.h*.5-351*s*rig.up
      if(line>105&&Math.abs(yaw)<.03){
        ctx.textAlign='center';ctx.fillStyle=dark?'#ffe9b6':'#6e3823'
        ctx.font='bold 17px Georgia';ctx.fillText('M A P A   D E   C A M P A Ñ A',rig.w/2,line*.71)
        ctx.fillRect(rig.w*.26,line*.71+12,rig.w*.48,1)
        ctx.fillStyle=dark?'#ffe9b6':'#fff8df'
        ctx.font='italic 15px Georgia';ctx.fillText('Mediterráneo',rig.w/2,rig.h-line*.62)
        ctx.font='12px system-ui';ctx.fillText('Acerca el mapa para ver las regiones',rig.w/2,rig.h-line*.62+24)
      }
    }
    // Seasonal light, never changes map hit targets or simulation time.
    const season=(data.year+800-(data.year>0?1:0))%4
    ctx.fillStyle=['#a4c5650d','#f4be4912','#b75a1c12','#bddfff1f'][season]
    ctx.fillRect(0,0,rig.w,rig.h)
    if(!reduced&&season===3&&s>1.3){ctx.fillStyle='#fffc';for(let i=0;i<65;i++){const p=screen({x:hash(i,8)*1000,y:hash(i,5)*243});if(on(p))ctx.fillRect(p.x+5*Math.sin(i+time),p.y+(time*11+i)%33,1.8,1.8)}}
    pieces.begin()
    paths(time)
    forest()
    const prior:Point[]=[]
    for(const id of ids){
      const p=settlement(id,ground),u=screen(p)
      if(!on(u))continue
      const known=!data.known||data.known.has(id),o=data.world.regions[id].owner
      const capital=id==='roma'
      const hero=capital||id===data.selected
      const population=data.provinces?.[id]?.people??initialTown(id).population
      const rank=capital?3:known?Math.min(2,Math.floor(population/1400)):0
      const main=hero||data.seats?.includes(id)
      const near=s>=2.2
      const px=clamp((capital?16:main?10:5)+rank*1.7+s*1.13,5,capital?29:main?18:13+rank)*(known?1:.53)*clamp(s*.64,.38,1)
      const z=ground(p.x,p.y)
      const depth=rig.distance-((p.x-rig.pose.x)*rig.sin+(p.y-rig.pose.y)*rig.cos)*rig.down-z*rig.up
      const r=px*depth/rig.focal
      const hit={...u,id}
      hits.push(hit)
      if(!hero&&prior.some(q=>Math.hypot(u.x-q.x,u.y-q.y)<px*1.6))continue
      prior.push(u)
      const color=known?factionPaint(ownerColor(o)):'#ad9c84'
      pieces.put('plinth',p.x,z+.06*r,p.y,r,0,color)
      if(near||main){
        const c=!main&&data.era===0?'town':culture(o==='free'?data.peopleOf?.(id)??o:o)
        pieces.put(known?c:'unknown',p.x,z+.13*r,p.y,r*(main?.81:.86),.19)
        if(known&&near){
          for(let i=0;i<rank;i++){
            const theta=i*2.15+.56+hash(id.length,rank)
            pieces.put('town',p.x+.66*r*Math.cos(theta),z+.1*r,p.y+.66*r*Math.sin(theta),r*.39,theta)
          }
          if(capital)pieces.put('roman',p.x-.29*r,z+.36*r,p.y-.32*r,r*.59,.06)
        }
        if(known&&main&&s>2.6)pieces.put('flag',p.x+.41*r,z+.29*r,p.y-.29*r,r*.85,yaw,color)
      }
      const faction=o==='free'?data.peopleOf?.(id):o
      const rumor=known&&data.layer==='diplomacy'&&faction&&faction!=='rome'&&data.rumors?.includes(faction)
      const siege=known&&siegeAt(id,data,units)
      const disputed=known&&data.contested?.includes(id)
      const recent=known&&data.recent?.includes(id)
      if(siege){
        const beat=reduced?.5:(time*.58)%1
        ctx.strokeStyle='rgba(156,44,21,'+(1-beat)+')';ctx.lineWidth=2
        ctx.beginPath();ctx.ellipse(u.x,u.y,px+beat*12,(px+beat*12)*rig.up,0,0,Math.PI*2);ctx.stroke()
      }
      if(siege||recent||disputed||rumor){
        pieces.put(siege?'siege':recent?'battle':'beacon',p.x+r,z+r*.35,p.y,r*.88,yaw)
        labels.push({p:u,name:siege?'Asedio':recent?'Batalla':rumor?'Rumor':'En disputa',priority:81,style:'risk'})
      }
      if(hero||main||disputed){
        ctx.strokeStyle=hero?'#fff1c1':disputed?'#a3262a':'#ffe59c'
        ctx.lineWidth=hero?2:1.6
        if(disputed)ctx.setLineDash([4,3])
        ctx.beginPath();ctx.ellipse(u.x,u.y,px+2,(px+2)*rig.up,0,-.42,Math.PI+.42);ctx.stroke();ctx.setLineDash([])
      }
      busy.push({x:u.x,y:u.y-px*(main?.59:.32),w:px*2.18,h:px*(main?2.9:2.16)})
      labels.push({p:u,hit,name:(capital?'★ ':'')+regions[id].name+(known?'':' · ?'),priority:id===data.selected?110:id==='roma'?100:main?72:known?62:42,style:hero?'title':'name'})
    }
    const occupied:Point[]=[]
    if(data.guard && data.world.regions.roma.owner==='rome' && s>3.5 && !units.some(u=>u.at==='roma'&&u.kind==='army')){
      const p=settlement('roma',ground)
      let x=p.x,y=p.y,z=0
      for(let i=0;i<16;i++){
        const d=rig.offset(42*Math.cos(i*2.4),42*Math.sin(i*2.4)-4)
        x=p.x+d.x;y=p.y+d.y;z=ground(x,y)
        const q=rig.project({x,y},z)
        if(z>0&&prior.every(a=>Math.hypot(a.x-q.x,a.y-q.y)>30))break
      }
      const a=rig.project({x,y},z),r=clamp(s*2.2,9,16)/s
      if(on(a)&&z>0){
        pieces.put('plinth',x,z,y,r*.72,yaw,'#922220')
        pieces.put('soldier',x,z,y,r,yaw)
        pieces.put('flag',x,z,y,r,yaw,'#a3262a')
        const hit={...a,id:'roma' as const}
        hits.push(hit);occupied.push(a);busy.push({...a,w:18,h:11})
        labels.push({p:a,hit,name:data.guard+' · Guarnición',priority:85,style:'info'})
      }
    }
    for(const group of cluster(units,s,selected)){
      const u=group[0],navy=u.kind==='fleet'
      const index=occupied.length
      let p=navy?harbour(u.at,ground):settlement(u.at,ground)
      const f=from?.[u.key],progress=clamp((performance.now()-started)/950)
      if(f&&f!==u.at&&!reduced&&progress<1&&(!data.known||data.known.has(f))){
        let nodes=journeys.get(u.key)
        if(!nodes){
          const stops=[f,...route(f,u.at,navy,id=>!data.known||data.known.has(id))??[u.at]]
          const points=stops.map(id=>navy?harbour(id,ground):settlement(id,ground))
          nodes=contour({points,kind:navy?'sea':'army'},ground).nodes
          journeys.set(u.key,nodes)
        }
        p=nodes[Math.floor(progress*nodes.length)]??p
      }
      const anchor=screen(p)
      if(!on(anchor,100))continue
      let best=p,score=Infinity
      for(let i=0;i<32;i++){
        const angle=(i+index)*2.4, radius=navy&&i===0?0:36+Math.floor(i/8)*clamp(s*2.5,3,16)
        const d=rig.offset(radius*Math.cos(angle),radius*Math.sin(angle))
        const b={x:p.x+d.x,y:p.y+d.y},h=ground(b.x,b.y)
        if(navy?h>0:h===0)continue
        const c=rig.project(b,h)
        const penalty=(occupied.some(o=>Math.hypot(c.x-o.x,c.y-o.y)<45)?400:0)+(prior.some(o=>Math.hypot(c.x-o.x,c.y-o.y)<32)?200:0)+radius+Math.abs(h-ground(p.x,p.y))
        if(penalty<score){best=b;score=penalty}
        if(score<40)break
      }
      const a=screen(best),z=ground(best.x,best.y),r=clamp(s*2.7,9,16)/s
      if(!navy){
        ctx.beginPath();ctx.moveTo(anchor.x,anchor.y);ctx.lineTo(a.x,a.y)
        ctx.strokeStyle='#5533118a';ctx.lineWidth=1.5;ctx.stroke()
      }
      occupied.push(a)
      const color=factionPaint(ownerColor(u.faction??'rome'))
      if(!navy)pieces.put('plinth',best.x,z,best.y,r*.73,yaw,color)
      pieces.put(navy?'ship':u.general?'general':'soldier',best.x,z,best.y,r,yaw)
      if(s>2.8)for(const side of [-1,1]){
        const advance=!reduced&&u.target?Math.sin(time*4+side)*2:0
        const spread=rig.offset(side*r*s*(u.siege?.76:.53),5+advance)
        if(!navy&&s>4){
          const rear=rig.offset(side*r*s*.35,11-advance)
          pieces.put('soldier',best.x+rear.x,z,best.y+rear.y,r*.48,yaw)
        }
        const bob=reduced||!u.target?0:Math.sin(time*5+side)*r*.05
        pieces.put(navy?'ship':'soldier',best.x+spread.x,z+bob,best.y+spread.y,r*.56,yaw)
      }
      pieces.put('flag',best.x,z,best.y,r,yaw,color)
      if(!navy&&!u.target&&!u.siege&&data.world.regions[u.at].owner!=='rome')pieces.put('camp',best.x-r,z,best.y,r*.68,yaw)
      const hit={x:a.x,y:a.y-10,id:u.at,unit:u.key,group}
      hits.push(hit);busy.push({...hit,w:20,h:22})
      labels.push({p:a,hit,name:badge(group,data),priority:selected===u.key?109:95,style:'info'})
    }
    if(s>3){
      for(const site of mapSites){
        if(!ids.includes(site.region)||(data.known&&!data.known.has(site.region))||(site.from&&site.from>data.year))continue
        const a=point(site.lon,site.lat),p=screen(a)
        if(!on(p)||prior.some(q=>Math.hypot(p.x-q.x,p.y-q.y)<23))continue
        const hit={...p,id:site.region}
        pieces.put('town',a.x,ground(a.x,a.y),a.y,clamp(s*1.35,5,12)/s,.3)
        labels.push({p,hit,name:site.name,priority:36,style:'minor'});hits.push(hit)
      }
      for(const pass of mapPasses)labels.push({p:screen(point(pass.lon,pass.lat)),name:pass.name,priority:10,style:'range'})
    }
    if(s>.72)for(const [x,y,name] of seaLabels)labels.push({p:screen(point(x,y)),name,priority:32,style:'water'})
    if(s>1.5)for(const [x,y,name] of rangeLabels)labels.push({p:screen(point(x,y)),name:name==='Taurus'?'Tauro':name,priority:18,style:'range'})
    if(s>3.5)for(const [x,y,name] of riverLabels)labels.push({p:screen(point(x,y)),name,priority:24,style:'water'})
    pieces.end()
    labels.filter(l=>s>=.62||l.priority>=100).sort((a,b)=>b.priority-a.priority).forEach(write)
  }
  return {draw,update,destroy:pieces.destroy,
    animating:()=>!!from&&performance.now()-started<950,
    hit(p:Point){
      let best:Hit|undefined,distance=Infinity
      for(const hit of hits){
        const x=Math.abs(hit.x-p.x),y=Math.abs(hit.y-p.y)
        const d=Math.hypot(x,y)
        if((x<=Math.max(22,(hit.width??0)/2)&&y<=22)&&d<distance){best=hit;distance=d}
      }
      return best
    }}
}
