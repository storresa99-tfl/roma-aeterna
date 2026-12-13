import {run,campaignGoals,scenario} from "../game/timeline"
import {heldRegions} from "../game/world"
import {describe,it,expect} from 'vitest'
import './index'
import {startScenario} from './timeline'
import {startGame} from '../game/city'
import {annualLevy,decide,destiny,destinyMods,destinyYear,familySuccession,validDestiny} from '../game/destiny'
import {encode,decode} from '../game/save'
import {citiesOf,empire} from '../game/imperium'
import {strategyOf} from '../game/strategy'
import type {SenateState} from '../game/senate'
import {quickPause} from './quick-years'
import {destinyPage} from '../ui/destiny'
import type {WorldState} from '../game/world'
import {landLinks} from '../data/regions'
import type {SubjectsState} from '../game/subjects'

describe('Objetivos y consecuencias',()=>{
 it('incorpora partidas previas, sin inventar decisiones',()=>{
  const s=startScenario(1,-49)
  delete s.systems.destiny
  const restored=decode(encode(s))
  expect(destiny(restored).ambition).toBe(0)
  expect(validDestiny({...destiny(restored),specialties:{roma:77}})).toBe(false)
  expect(validDestiny({...destiny(restored),demand:{id:'x'}})).toBe(false)
  expect(destinyPage(restored)).toContain('Hegemonía')
 })
 it('interrumpe la racha durante la guerra civil y solo otorga el premio una vez',()=>{
  let s=decide(startScenario(4,-49),'goal','1')!
  expect(decide(s,'goal','2')).toBeUndefined()
  destiny(s).streak=11;empire(s).war=3
  s=destinyYear(s).state
  expect(destiny(s).streak).toBe(0)
  empire(s).war=0
  const old=s.glory
  for(let i=0;i<14;i++)s=destinyYear({...s,year:s.year+1}).state
  expect(s.glory).toBe(old+100)
  expect(destiny(s).won).toBe(-37)
 })
 it('mantiene especializaciones de ciudades propias sin duplicar cobros',()=>{
  const s=startScenario(3,-49),id=citiesOf(s)[0].region
  const next=decide(s,'town','2/'+id)!
  expect(next.stock.coins).toBe(s.stock.coins-100)
  expect(destinyMods(next).tradeIncome).toBe(.05)
  expect(decide(next,'town','1/'+id)).toBeUndefined()
  expect(decide(s,'town','1/roma')).toBeUndefined()
  expect(decode(encode(next))).toEqual(next)
  ;(next.systems.world as WorldState).regions[id].owner='free'
  expect(destiny(destinyYear(next).state).specialties[id]).toBeUndefined()
 })
 it('limita el recargo a grandes reservas y lo gradúa',()=>{
  const s=startScenario(1,-49)
  s.stock.coins=10000
  expect(annualLevy(s)).toBe(0)
  s.stock.coins=30000
  expect(annualLevy(decide(s,'pressure','2')!)).toBeGreaterThan(annualLevy(s))
  expect(annualLevy(startGame(2))).toBe(0)
 })
 it('hereda o pierde la alianza según el sucesor',()=>{
  const s=decide(startScenario(2,235),'house','2')!
  const sen=s.systems.senate as SenateState
  sen.ruler.heir='son'
  const next=structuredClone(s)
  familySuccession(s,next)
  expect(destiny(next).generations).toBe(2)
  sen.ruler.heir='general'
  familySuccession(s,next)
  expect(destiny(next).house).toBe(0)
 })
 it('paraliza el avance por ultimátum y no permite responder dos veces',()=>{
  const s=startScenario(1,-49)
  destiny(s).demand={id:'gauls',region:'latium',cost:50,year:s.year}
  expect(quickPause(s)).toContain('Ultimátum')
  const paid=decide(s,'reply','1')!
  expect(paid.stock.coins).toBe(s.stock.coins-50)
  expect(decide(paid,'reply','1')).toBeUndefined()
  expect(strategyOf(decide(s,'reply','2')!).embargo.gauls).toBe(-41)
 })
 it('una rebelión se extiende a una plaza vecina desprotegida',()=>{
  const s=startScenario(1,-49)
  s.year=-48;empire(s).war=6
  const sub=s.systems.subjects as SubjectsState
  const c=sub.cities.find(c=>landLinks[c.region].some(id=>id!=='roma'&&(s.systems.world as WorldState).regions[id].owner!=='rome'))!
  const region=landLinks[c.region].find(id=>id!=='roma'&&(s.systems.world as WorldState).regions[id].owner!=='rome')!
  sub.rebels=[{region,year:-49,troops:90}]
  c.loyalty=10
  expect((destinyYear(s).state.systems.world as WorldState).regions[c.region].owner).toBe('free')
 })
})

it('aplica la cohesión solo en las nuevas campañas de César y conserva la victoria anterior',()=>{
 const s=startScenario(1,-49)
 const r=run(s)
 expect(r.cohesion).toBe(20)
 const w=s.systems.world as WorldState
 for(const id of heldRegions(w).filter(id=>id!=='roma'&&id!=='gallia').slice(0,8))w.regions[id].owner='free'
 expect(campaignGoals(s,scenario(s)!).missing.join(' ')).toContain('19 de 20')
 delete r.cohesion
 expect(campaignGoals(s,scenario(s)!).missing.join(' ')).not.toContain('territorios conservados')
})
