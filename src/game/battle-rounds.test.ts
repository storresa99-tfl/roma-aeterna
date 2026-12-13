import { describe, expect, it } from 'vitest'
import { generalMove, orders, playRound, roundModifiers, weatherAt } from './battle-rounds'
import { handleBattleAction, startBattle } from '../ui/battle-panel'
import type { BattleSetup } from './combat'

const field: BattleSetup = { armyId: 'a1', enemyName: 'Guerreros galos', enemy: { units: { gallicWarband: 15 }, morale: 60 },
  stanceWeights: { charge: 1, ambush: 0, phalanx: 0 }, terrain: 'plain', walls: 0, playerDefends: false, naval: false }
const environment = { era: 2 as const, unlocked: [], roll: () => 0.4, weather: 'rain' as const, specialReady: true }

describe('órdenes del combate', () => {
  it('resuelve tres fases, conserva sus órdenes y registra un talento del general', () => {
    let flow = startBattle(field, { units: { curiaWarrior: 18 }, morale: 60, general: { id: 'fabio', level: 2 } }, environment)
    for (const [phase, order] of ['general', 'flank', 'charge'].entries()) {
      flow = handleBattleAction(flow, 'battle-round', order, environment)!.flow
      expect(flow.rounds).toHaveLength(phase + 1)
      if (phase < 2) expect(flow.result).toBeUndefined()
    }
    expect(flow.step).toBe('result')
    expect(flow.rounds?.[0].talent).toBe('fabio')
    expect(flow.result?.tactic).toBe('triplexAcies') // ejército sin caballería: el flanqueo lo hace la infantería
    expect(flow.rounds?.map(round => round.response)).toEqual(['charge', 'phalanx', 'ambush'])
    expect(handleBattleAction(flow, 'battle-round', 'charge', environment)).toBeUndefined()
    expect(generalMove('fabio')?.cooldown).toBeGreaterThan(0)
  })

  it('altera bajas con el clima y cambia la táctica al dar una orden naval', () => {
    expect(weatherAt(14, true, 'coast')).toBe('wind')
    const wet = playRound('charge', 0, 'charge', false, 'plain', 'rain')
    const dry = playRound('charge', 0, 'charge', false, 'plain', 'clear')
    expect(wet.loss).toBeGreaterThan(dry.loss)
    const plan = [0, 1, 2].map(phase => playRound('charge', phase, 'reserve', true, 'coast', 'wind'))
    expect(roundModifiers(plan, true).tactic).toBe('boarding')
    expect(orders).toContain('withdraw')
  })
})

it('las tres posturas admiten contrarrestos distintos y el clima y la composición alteran la elección', () => {
  const tactical = ['hold', 'charge', 'flank', 'reserve'] as const
  const best = (stance: 'charge' | 'phalanx' | 'ambush') => tactical
    .map(order => playRound(stance, 0, order, false, 'plain', 'clear'))
    .sort((a, b) => b.value - a.value)[0].order
  expect(['charge', 'phalanx', 'ambush'].map(stance => best(stance as Parameters<typeof best>[0]))).toEqual(['hold', 'flank', 'reserve'])
  const mounted = { cavalry: 0.8, infantry: 0.2, reserve: 0, defense: 0.3, general: 12 }
  const infantry = { ...mounted, cavalry: 0, infantry: 1, reserve: 0.6 }
  const charge = (weather: 'clear' | 'rain', profile = mounted) =>
    playRound('charge', 2, 'charge', false, 'plain', weather, undefined, profile).value
  expect(charge('clear')).toBeGreaterThan(charge('rain'))
  expect(charge('clear')).toBeGreaterThan(charge('clear', infantry))
  expect(playRound('phalanx', 1, 'reserve', false, 'plain', 'clear', undefined, infantry).value)
    .toBeGreaterThan(playRound('phalanx', 1, 'reserve', false, 'plain', 'clear', undefined, mounted).value)
})

import {lineState} from './battle-rounds'
it('conserva el despliegue, fatiga cada ala por separado y agota la reserva',()=>{
 const start=startBattle(field,{units:{curiaWarrior:20},morale:65},environment)
 const left=handleBattleAction(start,'battle-wing','0',environment)!.flow
 const charge=handleBattleAction(left,'battle-round','charge',environment)!.flow
 const lines=lineState(charge.rounds!,65,0)
 expect(lines[0].fatigue).toBeGreaterThan(lines[1].fatigue)
 const relief=handleBattleAction(charge,'battle-round','reserve',environment)!.flow
 expect(lineState(relief.rounds!,65,0)[0].fatigue).toBe(0)
 expect(handleBattleAction(relief,'battle-round','reserve',environment)).toBeUndefined()
 expect(handleBattleAction(relief,'battle-auto','',environment)).toBeUndefined()
 expect(handleBattleAction(relief,'battle-next','',environment)).toBeUndefined()
})
it('resuelve el mismo combate rápido y manual con la misma semilla',()=>{
 const start=startBattle(field,{units:{curiaWarrior:20},morale:65},environment)
 let manual=start
 for(const order of ['hold','reserve','charge'])manual=handleBattleAction(manual,'battle-round',order,environment)!.flow
 expect(handleBattleAction(start,'battle-auto','',environment)?.flow).toEqual(manual)
})
it('cambia fuerza y coste al adelantar la línea y mantiene las órdenes navales',()=>{
 const flow=startBattle(field,{units:{curiaWarrior:20},morale:65},environment)
 const phase=(v:string)=>{
  const next=handleBattleAction(flow,'battle-depth',v,environment)!.flow
  return handleBattleAction(next,'battle-round','charge',environment)!.flow.rounds![0]
 }
 expect(phase('2').value).toBeGreaterThan(phase('1').value)
 expect(phase('2').loss).toBeGreaterThan(phase('0').loss)
 expect(handleBattleAction({...flow,setup:{...field,naval:true}},'battle-depth','2',environment)).toBeUndefined()
})
it('conserva el resultado y las órdenes al alternar vista 3D y táctica',()=>{
 const first=startBattle(field,{units:{curiaWarrior:20},morale:65},environment)
 let a=first,b=handleBattleAction(first,'battle-3d','',environment)!.flow
 for(const value of ['hold','reserve','charge']){
  a=handleBattleAction(a,'battle-round',value,environment)!.flow
  b=handleBattleAction(b,'battle-round',value,environment)!.flow
 }
 expect(b.mode3d).toBe(true)
 expect(b.result).toEqual(a.result)
 expect(b.rounds).toEqual(a.rounds)
})
