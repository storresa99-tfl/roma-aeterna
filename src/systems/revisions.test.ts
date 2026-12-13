import './index'
import {it,expect} from 'vitest'
import {startGame,GameError} from '../game/city'
import {advanceYear} from '../game/year'
import {encode,decode} from '../game/save'
import {newRelation} from '../game/diplomacy'
it('rejects impossible counters and cities before processing',()=>{
 const s=startGame(1)
 for(const patch of [{people:1e12},{glory:1e12},{buildings:[]}])expect(()=>decode(encode({...s,...patch}))).toThrow(GameError)
 expect(()=>advanceYear({...s,buildings:[]})).toThrow(GameError)
})
it('keeps the embassy sentinel and canonical save stable',()=>{
 expect(newRelation('latins').lastEmbassy).toBeNull()
 const s=decode(encode(advanceYear(startGame(2))))
 expect(decode(encode(s))).toEqual(s)
})
import {result,run} from '../game/timeline'
import {mandateYears} from '../sim/chapter'
it('grades the final year only after closing',()=>{
 const s=advanceYear(startGame(1))
 expect(result(s)).toBeUndefined()
 s.journal[0].year=s.year=476
 expect(result(s)).toBe('Empate')
 run(s).success=30
 expect(result(s)).toBe('Victoria')
 s.people=0
 expect(result(s)).toBe('Derrota')
})
it('delegates at most one chapter without mutating the original',()=>{
 const s=startGame(2)
 const out=mandateYears(s,'balanced')
 expect(out.count).toBeGreaterThan(0)
 expect(out.count).toBeLessThanOrEqual(25)
 expect(s.journal).toHaveLength(0)
 expect(decode(encode(out.state)).year).toBe(out.state.year)
})
import {civicYear,program} from '../game/aerarium'
import {startScenario} from './timeline'
import {storageCaps} from '../game/city'
it('converts surpluses without overdrawing the treasury',()=>{
 const s=startScenario(1,235)
 s.stock=storageCaps(s)
 const next=civicYear(s).state
 expect(program(next).level).toBe(1)
 expect(next.stock.stone).toBeLessThan(s.stock.stone)
 expect(next.stock.coins).toBeGreaterThan(1500)
})
import {budgets,payLevies,levyCost} from '../game/hostes'
import {worldFacts} from './world'
it('binds ordinary foreign recruitment to the treasury',()=>{
 const s=startGame(1)
 const spent=payLevies(s,['latins'])
 expect(budgets(s).latins).toBe(levyCost)
 expect(worldFacts(spent).levy!.latins).toBe(0)
})
import {choose,society,worldYear,effects} from '../game/universalis'
it('reacts to missed payments and redistributes food',()=>{
 let s=choose(startGame(1),'loan','')!
 s.stock.coins=0
 s=worldYear(worldYear(s).state).state
 expect(society(s).arrears).toBe(2)
 expect(society(s).trust).toBeLessThan(50)
 s.stock.coins=500;s.stock.wheat=300
 s=choose(s,'forum','')!
 expect(s.stock.wheat).toBe(50)
 expect(choose(s,'repay','')!.stock.coins).toBe(40)
 const farm=choose(s,'labor','1')!
 expect(effects({...farm,foodDeficit:true})['production.wheat']).toBeCloseTo(.22)
})
import {nation} from '../game/universalis'
it('differentiates the regional mandates',()=>{
 const plans=['gauls','carthage','macedon'].map(id=>nation(society(choose(startGame(9),'start',id)!).expedition!))
 expect(new Set(plans.map(p=>p.goal)).size).toBe(3)
 expect(plans.every(p=>!p.won)).toBe(true)
})
import {density} from '../ui/pixels'
it('preserves desktop CSS resolution within the pixel budget',()=>{
 expect(density(1440,900,1,false,1.8)).toBe(1)
})
import {pageForAction} from './registry'
it('routes public works separately from provincial towns',()=>{
 expect(pageForAction('fund-open')?.id).toBe('municipium')
 expect(pageForAction('fund-plan')?.id).toBe('municipium')
 expect(pageForAction('civic-open')?.id).toBe('town')
})
