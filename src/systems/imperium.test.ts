import {describe,it,expect} from 'vitest'
import './index'
import { startGame, dispatch } from '../game/city'
import { startScenario } from './timeline'
import {decode,encode} from '../game/save'
import {battleLegacy,counterPlan,counterStance,empire,empireYear,enact,legacyMods,mandate,resistanceLeague,treasury,validEmpire} from '../game/imperium'
import {advanceUntil,quickPause,watches} from './quick-years'
import {advanceYear} from '../game/year'
import {syncReports} from './reports'
import {legacyPage,parallels} from '../ui/legacy'
import {government} from '../ui/imperium'
import {relationOf,type DiplomacyState} from '../game/diplomacy'
import type {BattleOutcome} from './registry'
import type {HeroesState} from '../game/heroes'
import type {ArmyState} from '../game/army'
import type {SubjectsState} from '../game/subjects'
import {heldRegions,type WorldState} from '../game/world'
import {succeedGenerals} from '../game/generals'
import {eras} from '../data/rules'

const battle:BattleOutcome={kind:'attack',region:'veii',enemy:{faction:'etruscans',strength:25},won:true,result:'victory',details:{tactic:'testudo'}}
const lost:BattleOutcome={...battle,won:false,result:'disaster'}
describe('Campaña acumulativa',()=>{
 it('incorpora un v5 sin reconstruir un pasado que no se guardó',()=>{
  const s=startScenario(1,-49)
  delete s.systems.imperium
  const next=decode(encode(s))
  expect(empire(next).frames).toEqual([{year:-49,land:heldRegions(s.systems.world as WorldState)}])
  const modified=enact(next,'path',2)!
  expect(decode(encode(modified))).toEqual(modified)
  expect(validEmpire({...empire(next),frames:[]})).toBe(false)
  expect(validEmpire({...empire(next),captives:['__proto__']})).toBe(false)
  empire(next).path=7
  expect(()=>decode(encode(next))).toThrow()
 })
 it('recuerda la táctica por facción y la olvida a los doce años',()=>{
  const base=startGame(1)
  const s=battleLegacy(battleLegacy(base,battle),battle)
  expect(counterStance(s,'etruscans')).toBe('ambush')
  expect(counterPlan(s,'etruscans')?.wins).toBe(2)
  expect(counterPlan(s,'latins')).toBeUndefined()
  expect(counterPlan({...s,year:s.year+12},'etruscans')).toBeUndefined()
  expect(empire(base).fear).toBe(0)
 })
 it('moviliza a dos potencias hostiles y respeta los tratados',()=>{
  const s=startGame(1),d=s.systems.diplomacy as DiplomacyState
  for(const id of ['etruscans','latins'] as const)d.relations[id]={...relationOf(d,id),war:false,attitude:-50,treaties:[]}
  empire(s).fear=46
  expect(resistanceLeague(s).members).toContain('latins')
  d.relations.latins!.treaties=[{kind:'nap',since:s.year,until:s.year+4}]
  expect(resistanceLeague(s).members).not.toContain('latins')
 })
 it('acota el avance, respeta las urgencias y reproduce cada año manual',()=>{
  const s=dispatch(startGame(5),{kind:'build',building:'quarry'})
  for(const w of Object.keys(watches) as (keyof typeof watches)[]){
   const batch=advanceUntil(s,syncReports,w)
   let manual=s
   for(let i=0;i<batch.count;i++)manual=syncReports(advanceYear(manual))
   expect(batch.count).toBeGreaterThan(0)
   expect(batch.count).toBeLessThanOrEqual(s.fastLimit)
   expect(batch.state).toEqual(manual)
   if(w==='work')expect(batch.reason).toBe('Fin de obra')
   if(w==="work")expect(empire(batch.state).events.some(e=>e.text.includes("Cantera"))).toBe(true)
   expect(advanceUntil({...s,foodDeficit:true},syncReports,w).count).toBe(0)
  }
 })
 it('mantiene una orientación exclusiva hasta su renovación',()=>{
  const base=startGame(2)
  let s=enact(base,'path',1)!
  expect(legacyMods(s).upkeep).toBe(.12)
  expect(enact(s,'path',2)).toBeUndefined()
  for(let i=0;i<25;i++)s=empireYear(s).state
  expect(empire(enact(s,'path',2)!).path).toBe(2)
  expect(empire(base).path).toBe(0)
 })
 it('ofrece dos políticas distintas por época y caduca la anterior',()=>{
  for(const [i,year] of eras.entries()){
   const s={...startGame(1),year}
   expect(government(s)).toContain(parallels[i])
   const a=enact(s,'policy',1)!,b=enact(s,'policy',2)!
   expect(legacyMods(a)).not.toEqual(legacyMods(b))
   expect(enact(a,'policy',2)).toBeUndefined()
   if(i<6)expect(mandate({...a,year:eras[i+1]})).toBe(0)
  }
 })
 it('cobra conservación, registra deterioro y permite repararlo una vez',()=>{
  const s=startScenario(3,235)
  expect(treasury(s).materials).toBeGreaterThan(0)
  s.stock.wood=0
  const poor=empireYear(s).state
  expect(empire(poor).wear).toBe(6)
  expect(enact(poor,'repair',0)).toBeUndefined()
  poor.stock.wood=poor.stock.stone=10
  const fixed=enact(poor,'repair',0)!
  expect(fixed.stock.wood).toBe(7)
  expect(enact(fixed,'repair',0)).toBeUndefined()
  fixed.stock.coins=0
  const devalued=enact(fixed,'mint',0)!
  expect(legacyMods(devalued).taxes).toBeLessThan(0)
  expect(enact(devalued,'mint',0)).toBeUndefined()
 })
 it('registra secuelas, estandartes y secesión sin guarnición',()=>{
  const s=battleLegacy(startScenario(4,-49),lost)
  const c=(s.systems.subjects as SubjectsState).cities.find(c=>c.region!=='roma')!
  Object.assign(c,{loyalty:10,years:8,town:undefined,governor:undefined})
  const next=empireYear(s).state
  expect(empire(next).scar).toBe(17)
  expect((next.systems.world as WorldState).regions[c.region].owner).toBe('free')
  expect(empire(enact(next,'recover',0)!).standards).toBe(0)
  expect(legacyPage(next)).toContain('Secesión')
 })
 it('ofrece honores, relevo o guerra civil y no asciende al cautivo',()=>{
  let s=startScenario(3,-49)
  const army=s.systems.army as ArmyState,h=s.systems.heroes as HeroesState
  army.armies[0].general='cesar'
  h.recruited.push({id:'cesar',role:'general',assignment:army.armies[0].id,level:2,talents:[],deathYear:-44,cooldown:0,xp:0})
  for(let i=0;i<3;i++)s=battleLegacy(s,{...battle,general:'cesar'})
  expect(quickPause(s)).toContain('general')
  expect(empire(enact(s,'rival',1)!).rivalry).toBeUndefined()
  expect((enact(s,'rival',2)!.systems.army as ArmyState).armies[0].general).toBeUndefined()
  for(let i=0;i<3;i++)s=empireYear(s).state
  expect(empire(s).war).toBe(8)
  const prisoner=battleLegacy(s,{...lost,general:'cesar',generalFate:'captured'})
  const next=succeedGenerals(prisoner,[army.armies[0].id]).state
  expect((next.systems.army as ArmyState).armies[0].general).not.toBe('cesar')
  expect(empire(enact(prisoner,'ransom',0)!).captives).toEqual([])
 })
})

it('modera la movilización tras una derrota o una tregua prolongada',()=>{
 let s=startGame(2)
 for(let i=0;i<8;i++)s=battleLegacy(s,battle)
 expect(empire(s).streak).toBe(20)
 expect(empire(battleLegacy(s,lost)).streak).toBe(0)
 for(let i=0;i<20;i++)s=empireYear(s).state
 expect(empire(s).streak).toBe(0)
})
