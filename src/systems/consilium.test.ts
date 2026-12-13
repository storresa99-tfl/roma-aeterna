import {it,expect} from 'vitest'
import './index'
import {startGame} from '../game/city'
import {command,preview} from './consilium'
import {advanceUntil} from './quick-years'
import {decode,encode} from '../game/save'
it('conserva preferencias y calcula las cinco previsiones sin cambiar el turno',()=>{
 const s=startGame(31)
 s.systems.consilium=['repairs','works']
 const raw=encode(s)
 expect(preview(s,4).mood).toBeLessThan(preview(s,0).mood)
 expect(command(s)).toContain('Tiempo')
 expect(encode(s)).toBe(raw)
 expect(decode(raw).systems.consilium).toEqual(['repairs','works'])
 expect(advanceUntil({...s,foodDeficit:true},x=>x,'danger',25).count).toBe(0)
})
