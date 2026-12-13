import './index'
import {it,expect} from 'vitest'
import {startGame,storageCaps} from '../game/city'
import {encode,decode} from '../game/save'
import {choose,society,horizon,worldYear,acceptable} from '../game/universalis'
it.each(['carthage','gauls','macedon'])('regional campaign %s',id=>{
 let s=choose(startGame(1),'start',id)!
 for(let i=0;i<30;i++){
  const e=society(s).expedition!
  const target=horizon(e)[0]
  s=target&&e.fund>=75?choose(s,'take',target)!:choose(s,'save','')!
  if(i===14)s=decode(encode(s))
 }
 expect(society(s).expedition!.land.length).toBeGreaterThanOrEqual(8)
 expect(choose(s,'save','')).toBeUndefined()
 expect(acceptable(society(s))).toBe(true)
})
it('locks sandbox and limits reserves',()=>{
 const s=choose(startGame(1),'mode','2')!
 expect(choose(s,'mode','0')).toBeUndefined()
 expect(choose(s,'fill','')!.stock).toMatchObject(storageCaps(s))
 expect(acceptable({...society(s),mode:3})).toBe(false)
})
it('repeats a world year after loading',()=>{
 const s=startGame(22)
 expect(society(worldYear(decode(encode(s))).state)).toEqual(society(worldYear(s).state))
})
