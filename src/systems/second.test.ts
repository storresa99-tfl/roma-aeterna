import './index'
import {it,expect,vi} from 'vitest'
import {Saves,decode,encode} from '../game/save'
import {startGame} from '../game/city'
it('protects progress when a different tab writes first',async()=>{
 const data=new Map()
 vi.stubGlobal('localStorage',{getItem:(k:string)=>data.get(k),setItem:(k:string,v:string)=>data.set(k,v)})
 try{
 const a=new Saves(), b=new Saves()
 await a.write(1,startGame(1));await b.read(1);await a.write(1,startGame(2))
 expect(await b.write(1,startGame(3))).toBe('conflict')
 expect((await new Saves().read(1))?.seed).toBe(2)
 }finally{vi.unstubAllGlobals()}
})
it('accepts BOM, rejects missing core systems, oversized and nested objects',()=>{
 const s=startGame(1)
 expect(decode('\uFEFF'+encode(s)).year).toBe(-753)
 for(const k of ['world','army','heroes'])expect(()=>decode(encode({...s,systems:{...s.systems,[k]:undefined}}))).toThrow()
 expect(()=>decode(' '.repeat(12000001))).toThrow()
 expect(()=>decode(encode({...s,systems:{...s.systems,unknown:JSON.parse('['.repeat(60)+'0'+']'.repeat(60))}}))).toThrow()
})
import {projection} from '../game/veritas'
import {advanceYear} from '../game/year'
import {preview} from './consilium'
it('projects the same treasury and grain as the annual engine',()=>{
 const s=startGame(2),after=advanceYear(s),p=preview(s,s.tax)
 expect(p.money).toBe(after.stock.coins-s.stock.coins)
 expect(p.food).toBe(after.stock.wheat-s.stock.wheat)
 expect(projection(s,25).count).toBeLessThan(25)
 expect(s.journal.length).toBe(0)
})
import {credit} from '../game/universalis'
it('adjusts credit to the tax base',()=>{
 const s=startGame(22)
 expect(credit(s).principal).toBe(300)
 expect(credit({...s,people:30000}).total).toBe(10800)
})
import {startSenate,lawStatus} from '../game/senate'
import {seasonBlock} from './conquest'
it('caduca la propuesta del censo y respeta el fin de una campaña al pasar a d. C.',()=>{
 expect(lawStatus(startSenate(235,5),'censo',235)).toBe('expired')
 const s=startGame(99)
 s.systems.timeline={busyUntil:1}
 s.year=-1
 expect(seasonBlock(s)).toMatch(/Reorganización/)
 s.year=1
 expect(seasonBlock(s)).toBeUndefined()
})
import {Sim} from '../sim/harness'
import {startScenario} from './timeline'
import type {WorldState} from '../game/world'
it('una victoria en el mar sin desembarcar no entrega Sicilia',()=>{
 const sim=new Sim(1)
 sim.state=startScenario(1,-264)
 const target=sim.targets().find(t=>t.id==='sicilia')!
 expect(sim.fight({...target.request,force:sim.army.fleets[0].id},0)?.won).toBe(true)
 expect((sim.state.systems.world as WorldState).regions.sicilia.owner).toBe('carthage')
})
