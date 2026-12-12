import { describe,it,expect } from 'vitest'
import { Vector3 } from 'three'
import '../systems'
import { altitude,point,ranges,field } from './relief'
import { Survey } from './camera'
import { culture,kinds,sculpt } from './pieces'
import { cluster,contour,badge,harbour,trails,settlement,waterway,siegeAt } from './orders'
import { initWorld } from '../game/world'
import { marchEta,type Force } from '../game/army'
import { marchStops,mapData } from '../systems/world'
import { startGame } from '../game/city'
import { spot,unitsOf,type MapData } from '../ui/map-view'
import { useCampaign,performanceGuard } from '../ui/map-mode'
import { geo } from '../data/geo'

describe('Geografía y proyección',()=>{
  it('el mar queda a cero, los Alpes se elevan y los ríos abren valles',()=>{
    const a=point(10.4,46.5),sea=point(18,34.9)
    expect(altitude(a.x,a.y,true)).toBeGreaterThan(6)
    expect(altitude(a.x,a.y,true,1,1)).toBeLessThan(altitude(a.x,a.y,true)*.25)
    expect(altitude(sea.x,sea.y,false)).toBe(0)
    expect(ranges.length).toBeGreaterThanOrEqual(8)
    const z=field(new Uint8Array([0,48,62,90]),2,2)
    expect(z(0,0)).toBe(0)
    expect(z(1000,702)).toBe(3)
    expect(z(500,702)).toBeCloseTo(2)
  })
  it('Roma coincide con el curso del Tíber del proyecto',()=>{
    const rome=spot('roma'),bank=point(12.47,41.89)
    expect(Math.hypot(bank.x-rome.x,bank.y-rome.y)).toBeLessThan(.65)
    const points=geo.rivers.flatMap(path=>{
      let x=0,y=0
      const out:number[]=[]
      for(const token of path.matchAll(/([mlhv]?)\s*(-?\d*\.?\d+)(?:[ ,]*(-?\d*\.?\d+))?/g)){
        const dx=Number(token[2]),dy=Number(token[3]??0)
        if(token[1]!=='m'){
          const u=Math.max(0,Math.min(1,((rome.x-x)*dx+(rome.y-y)*dy)/(dx*dx+dy*dy||1)))
          out.push(Math.hypot(x+dx*u-rome.x,y+dy*u-rome.y))
        }
        x+=dx;y+=dy
      }
      return out
    })
    expect(Math.min(...points)).toBeLessThan(1.25)
  })
  it.each([0,1.3,-1.7,Math.PI])('el rayo coincide con la cámara Three girada %s',yaw=>{
    const ground=(x:number,y:number)=>1+Math.sin(.13*x)+Math.cos(.06*y)+1
    const cam=new Survey({...spot('roma'),scale:4.7,yaw},ground)
    cam.resize(375,552)
    const p=spot('latium'),z=ground(p.x,p.y)
    const screen=new Vector3(p.x,z,p.y).project(cam.camera)
    const hit=cam.ray((screen.x+1)*cam.w/2,(1-screen.y)*cam.h/2)
    expect(hit.x).toBeCloseTo(p.x,2)
    expect(hit.y).toBeCloseTo(p.y,2)
  })
  it('limita el encuadre y preserva el punto de pellizco',()=>{
    const rig=new Survey({...spot('roma'),scale:6,yaw:.7},()=>2)
    rig.resize(360,500)
    const a=rig.ray(128,205)
    rig.set({...rig.pose,scale:9,yaw:-.58})
    rig.anchor(a,{x:128,y:205})
    expect(rig.project(a).x).toBeCloseTo(128)
    expect(rig.project(a).y).toBeCloseTo(205)
    rig.move(99999,99999)
    expect(rig.pose.x).toBeGreaterThan(0)
    expect(rig.pose.y).toBeLessThan(702)
  })
  it('separa anclajes de tierra y de mar sin modificar los datos',()=>{
    const p=spot('latium')
    const z=(x:number,y:number)=>Math.hypot(p.x-x,p.y-y)>2?1:0
    const a=settlement('latium',z)
    expect(z(a.x,a.y)).toBe(1)
    const b=harbour('latium',(x,y)=>1-z(x,y))
    expect(z(b.x,b.y)).toBe(1)
    expect(spot('latium')).toEqual(p)
  })
})

const force:Force={id:'1',name:'I',units:{curiaWarrior:60},morale:82,location:'roma',campaignYears:0,orders:'march'}
const sample=():MapData=>({era:3,world:initWorld(-44),year:-44,
  armies:[{id:1,at:'roma',count:60,strength:220,orders:'march',general:'General',arrival:-42,path:['latium','campania']},{id:2,at:'roma',count:42,strength:110}],
  fleetForces:[{id:3,at:'roma',count:5}]})

describe('Piezas y órdenes',()=>{
  it('presupuesto por pieza y geometría finita',()=>{
    for(const k of kinds){
      const shape=sculpt(k)
      expect(shape.index!.count/3,k).toBeLessThanOrEqual(k==='tree'||k==='pine'?52:300)
      expect(Array.from(shape.attributes.position.array).every(Number.isFinite)).toBe(true)
      shape.dispose()
    }
    expect(new Set((['rome','macedon','carthage','gauls','goths','parthia'] as const).map(culture)).size).toBe(6)
  })
  it('agrupa tropas próximas, separa la flota y protege los datos de exploración',()=>{
    const d=sample()
    d.world.armies.push({at:'sicilia',id:4,faction:'carthage',strength:250,target:null,path:[],siege:0,since:-50,event:false,origin:'africa'})
    d.known=new Set(['roma'])
    const units=unitsOf(d)
    expect(units).toHaveLength(3)
    const groups=cluster(units,3)
    expect(groups).toHaveLength(2)
    expect(badge(groups[0],d)).toContain('102')
    expect(cluster(units,10)).toHaveLength(3)
    expect(badge([units[0]],d)).toContain('★')
    expect(badge([units[0]],d)).toContain('42')
  })
  it('solo marca el objetivo de un asedio, no la base de la fuerza',()=>{
    const d=sample()
    const army={...unitsOf(d)[0],siege:true,target:'veii' as const}
    expect(siegeAt('roma',d,[army])).toBe(false)
    expect(siegeAt('veii',d,[army])).toBe(true)
  })
  it('suma la milicia inicial incluso con una reserva vacía',()=>{
    const s=startGame(1)
    expect(mapData(s).guard).toBe(60)
    expect(mapData({...s,warriors:0,cavalry:0,garrison:0}).guard).toBe(0)
  })
  it('rodea una isla sin añadir etapas al motor',()=>{
    const island=(x:number,y:number)=>Math.hypot(x-35,y-30)<7?1:0
    const a={x:20,y:30},b={x:50,y:30}
    const line=waterway(a,b,island)
    expect(line.length).toBeGreaterThan(2)
    expect(line[0]).toEqual(a)
    expect(line.at(-1)).toEqual(b)
    expect(contour({points:line,kind:'sea'},island).nodes.every(p=>p.z===.12)).toBe(true)
  })
  it('las marcas de etapa coinciden con la marcha real y su último destino',()=>{
    const path=['latium','campania','samnium','apulia'] as const
    for(const rush of [true,false])for(const paved of [true,false]){
      const marks=marchStops(force,[...path],rush,paved)
      expect(marks.length).toBe(marchEta(force,[...path],rush,paved))
      expect(marks.at(-1)).toBe(3)
    }
  })
  it('señala el bloqueo y la falta de suministros y recorre el relieve',()=>{
    const d=sample()
    d.selected='campania'
    d.march=()=>({path:['latium','campania'],years:2,stops:[0,1],blocked:'latium',unsupplied:'campania'})
    const trail=trails(d,unitsOf(d)[0],()=>1).find(p=>p.kind==='plan')!
    expect(trail.tags?.map(t=>t.label)).toEqual(['Año 1','Año 2','Riesgo','Sin suministro'])
    const path=contour(trail,x=>x/100)
    expect(path.nodes.length).toBeGreaterThan(4)
    for(const p of path.nodes)expect(p.z).toBeCloseTo(p.x/100+.12)
  })
  it('los marcadores de batalla salen del diario sin modificar el guardado',()=>{
    const state=structuredClone(startGame(5))
    state.systems.world={...initWorld(),campaignNews:[{text:'Victoria en Roma.'}]}
    const saved=JSON.stringify(state)
    expect(mapData(state).recent).toContain('roma')
    expect(JSON.stringify(state)).toBe(saved)
  })
})

describe('Preferencia y reserva',()=>{
  it('respeta 2D, ahorro y rendimiento',()=>{
    expect(useCampaign(false,'3d',false)).toBe(true)
    expect(useCampaign(true,'3d',false)).toBe(false)
    expect(useCampaign(false,'2d',false)).toBe(false)
    expect(useCampaign(false,'3d',true)).toBe(false)
  })
  it('solo cambia tras dos ventanas lentas completas',()=>{
    const guard=performanceGuard()
    for(let i=0;i<30;i++)expect(guard(140)).toBe(false)
    guard(-1)
    for(let i=0;i<47;i++)expect(guard(130)).toBe(false)
    expect(guard(130)).toBe(true)
  })
})
