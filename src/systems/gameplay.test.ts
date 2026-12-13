import {describe,it,expect} from 'vitest'
import './index'
import {startScenario} from './timeline'
import {closingReason,scenarios,chapter,chapters,initialRun,run,govern,goal,deadline,plus,result,timelineYear,warVeto,warning} from '../game/timeline'
import {startGame,dispatch} from '../game/city'
import {advanceYear} from '../game/year'
import {encode,decode} from '../game/save'
import {lawStatus,type SenateState} from '../game/senate'
import {costs,previousOrders,remember,undoMarch} from '../game/actions-review'
import {orderForce,type ArmyState} from '../game/army'
import {pricedEffects} from '../game/events'
import {allEvents} from '../data/events'
import {chains} from '../data/campaign'
import {dominates,indicators,tradeoffs} from '../game/choices'
import {resources} from '../data/rules'
import {globalMods} from './registry'
import {type WorldState} from '../game/world'
import {type Ledger} from '../game/ledger'
import {density} from '../ui/pixels'
import {queueNotice} from '../ui/season'
import {Survey} from '../campaign/camera'
import {waterway,contour} from '../campaign/orders'
import {isActive} from '../data/factions'

describe('Partidas v5 y cronología',()=>{
 it.each(scenarios)('$title se carga y tiene rivales y tropas',d=>{
  const original=startScenario(1,d.year)
  const s=decode(encode(original))
  expect(s.year).toBe(d.year)
  expect(run(s).start).toBe(s.year)
  expect(deadline(d)).toBe(plus(s.year,d.years-1))
  expect((s.systems.army as ArmyState).armies.length).toBeGreaterThan(0)
  expect((s.systems.world as WorldState).regions[d.front].owner).toBe(d.enemy)
  expect(isActive(d.enemy,d.year),d.enemy).toBeTruthy()
  expect(isActive(d.partner,d.year),d.partner).toBeTruthy()
  expect(result(s)).toBeUndefined()
 })
 it('repara el antiguo null del veto sin crear un veto a. C.',()=>{
  const s=startScenario(1,-509)
  delete s.systems.timeline
  const senate=s.systems.senate as SenateState
  const old=lawStatus(senate,'censo',s.year)
  senate.vetoUntil=-Infinity
  const loaded=decode(encode(s))
  expect(run(loaded)).toEqual(initialRun())
  expect(lawStatus(loaded.systems.senate as SenateState,'censo',s.year)).toBe(old)
  expect(old).not.toBe('veto')
 })
 it('conserva el veto auténtico y no crea el año cero',()=>{
  const s=startScenario(2,-509)
  ;(s.systems.senate as SenateState).vetoUntil=-500
  expect(warVeto(decode(encode(s)))).toContain('Senado')
  expect(plus(-1,1)).toBe(1)
  expect(plus(-49,49)).toBe(1)
 })
 it.each(chapters)('crisis %i con aviso, presión y consecuencias',year=>{
  const s=startGame(1)
  s.year=year-4
  expect(chapter(s.year)?.[0]).toBe(year)
  expect(timelineYear(s,70).chronicle[0].text).toContain('Alerta')
  let prepared:typeof s=govern(s,1)!,ignored=s
  expect(prepared.stock.coins).toBeLessThan(s.stock.coins)
  for(let i=0;i<10;i++){
   prepared=timelineYear({...prepared,year:year+i},65).state
   ignored=timelineYear({...ignored,year:year+i},65).state
   if(i<9)expect(run(prepared).pressure).toBeLessThan(run(ignored).pressure)
  }
  expect(run(prepared).legacy).toBe(1)
  expect(run(ignored).legacy).toBe(-1)
 })
 it.each(['hunger','debt','unrest'] as const)('avisa antes de perder por %s y se puede recuperar',k=>{
  const s=startGame(4)
  run(s)[k]=({hunger:9,debt:11,unrest:5})[k]
  expect(warning(run(s))).toBeTruthy()
  expect(run(timelineYear(s,65).state)[k]).toBe(0)
  if(k==='hunger')s.foodDeficit=true
  if(k==='debt')s.stock.coins=0
  const end=timelineYear(s,k==='unrest'?10:65).state
  expect(result(end)).toBe('Derrota')
  expect(()=>advanceYear(end)).toThrow()
 })
 it('la pérdida de Roma tiene prioridad',()=>{
  const s=startScenario(42,235)
  ;(s.systems.world as WorldState).regions.roma.owner='free'
  expect(result(s)).toBe('Derrota')
 })
 it('mandatos excluyentes, coste y veto civil',()=>{
  const s=startScenario(1,-264),a=govern(s,1)!,b=govern(s,2)!
  expect(globalMods(a).defense!).toBeGreaterThan(globalMods(b).defense!)
  expect(a.influence).toBeLessThan(b.influence)
  expect(b.stock.wheat).toBeLessThan(a.stock.wheat)
  expect(warVeto(b)).toContain('tribunos')
  expect(govern(b,1)).toBeUndefined()
 })
 it('recompensa o penalización al cierre de un hito',()=>{
  const s=startScenario(1,-509)
  s.year=goal(s).year
  const bad=timelineYear(s,75).state
  expect(bad.influence).toBe(s.influence-5)
  ;(s.systems.world as WorldState).regions.latium.owner='rome'
  expect(timelineYear(s,75).state.glory).toBe(s.glory+25)
 })
})
describe('Control de decisiones',()=>{
 it.each([0,500,300000])('sin opción dominante con %i denarios en siete eras',coins=>{
  const groups=[...allEvents,...chains.flatMap(c=>c.steps)]
  const bad:string[]=[]
  for(const g of groups)for(const era of [0,1,2,3,4,5,6] as const){
    const choices=tradeoffs(g.options.map(o=>pricedEffects(o.effects,era,coins))).map(indicators)
    if(choices.length<2)continue
    for(const a of choices)if(!a.some(v=>v>0)||!a.some(v=>v<0)||choices.some(b=>dominates(a,b)))bad.push(g.id)
  }
  expect([...new Set(bad)]).toEqual([])
 })
 it('las entradas por sistema cuadran con el balance anual',()=>{
  const s=startScenario(2,-49)
  const after=advanceYear(s),book=after.systems.balance as Ledger
  for(const k of resources)expect((book[k]??[]).reduce((a,v)=>a+v[1],0)).toBeCloseTo(after.stock[k]-s.stock[k])
  for(const k of ['influence','glory'] as const)expect((book[k]??[]).reduce((a,v)=>a+v[1],0)).toBe(after[k]-s[k])
 })
 it('confirma por encima del 30 %, no en el límite. Deshace una obra y avisa al terminar',()=>{
  const s=startGame(42);s.stock.coins=100
  expect(costs(s,{...s,stock:{...s.stock,coins:70}})).toBe('')
  expect(costs(s,{...s,stock:{...s.stock,coins:69}})).toContain('31')
  const works=dispatch(s,{kind:'build',building:'quarry'})
  expect(dispatch(works,{kind:'cancel-work',id:works.works[0].building}).stock).toEqual(s.stock)
  expect(queueNotice(advanceYear(works))).toContain('Obra terminada')
 })
 it('deshace solo una marcha pendiente, sin revertir los gastos posteriores',()=>{
  const s=startScenario(1,-264)
  const move=orderForce(s.systems.army as ArmyState,'a1','march','latium',true)
  if(!move.ok)throw Error('Orden')
  const next=remember(s,{...s,systems:{...s.systems,army:move.slice}})
  next.stock.coins-=5
  const back=undoMarch(decode(encode(next)),'a1')
  expect(back.stock.coins).toBe(next.stock.coins)
  expect((back.systems.army as ArmyState).armies[0].orders).toBe('stay')
  expect(previousOrders(advanceYear(next))).toHaveLength(0)
 })
})
describe('Vista móvil',()=>{
 it('permite densidad real en alta y adapta el movimiento',()=>{
  expect(density(412,906,1264/412,true,1.63)*412).toBeCloseTo(1264)
  expect(density(412,906,1264/412,true,1.63,true)).toBeLessThan(3)
  expect(density(412,906,3,false,1.63)).toBe(1.63)
 })
 it('encuadra los cuatro vértices en perspectiva',()=>{
  const rig=new Survey({x:500,y:351,scale:0,yaw:0},()=>0)
  rig.resize(360,500)
  for(const x of [0,1000])for(const y of [0,702]){
   const p=rig.project({x,y})
   expect(p.x>=0&&p.x<=360&&p.y>=0&&p.y<=500).toBeTruthy()
  }
 })
 it('encadena estrechos sin cortar tierra',()=>{
  const height=(x:number,y:number)=>x>50&&x<87&&Math.abs(y-80)>4||x>170&&x<205&&Math.abs(y-140)>5?1:0
  const points=[{x:10,y:15},{x:302,y:60}]
  const path=waterway(points[0],points[1],height)
  expect(path.length).toBeGreaterThan(3)
  const {nodes}=contour({points,kind:'sea'},height)
  expect(nodes.length).toBeGreaterThan(200)
  expect(nodes.every(n=>n.z===.12)).toBeTruthy()
 })
})

import {Sim} from '../sim/harness'
import {maxSize} from '../game/army'
it('una flota reglamentaria puede desembarcar en Sicilia y conservar la conquista al recargar',()=>{
 const sim=new Sim(1)
 sim.state=startScenario(1,-264)
 const fleet=sim.army.fleets[0]
 expect(fleet.units.trireme).toBeLessThanOrEqual(maxSize('fleet',undefined,globalMods(sim.state)))
 const target=sim.targets().find(t=>t.id==='sicilia')!
 expect(target.request.naval).toBe(true)
 const battle=sim.fight({...target.request,force:fleet.id,embark:sim.army.armies[0].id},0)
 expect(battle?.won).toBe(true)
 const saved=decode(encode(sim.state))
 expect((saved.systems.world as WorldState).regions.sicilia.owner).toBe('rome')
 expect((saved.systems.army as ArmyState).armies.some(f=>f.location==='sicilia')).toBe(true)
})

it('explica el resultado con el territorio y la condición de estabilidad reales', () => {
  const state = advanceYear(startScenario(7, 376))
  state.journal.at(-1)!.year = 475
  run(state).success = 2
  run(state).legacy = 1
  state.foodDeficit = true
  const region = (state.systems.world as WorldState).regions.cisalpina
  region.owner = 'huns'
  expect(result(state)).toBe('Derrota')
  expect(closingReason(state)).toContain('no controla')
  expect(closingReason(state)).toContain('escasez de trigo')
  region.owner = 'rome'
  expect(result(state)).toBe('Empate')
  state.foodDeficit = false
  expect(result(state)).toBe('Victoria')
  expect(closingReason(state)).toContain('Se cumplen')
})
