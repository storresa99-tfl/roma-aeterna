import {powerSaver} from './settings-power'
let score:HTMLAudioElement|undefined
let audio:AudioContext|undefined,handle=0,step=0,alert=false
export const musicOn=()=>!!handle
export function tension(value:boolean){alert=value}
function stop(){
 if(handle)window.clearInterval(handle)
 handle=0
 score?.pause();score=undefined
 void audio?.close().catch(()=>{})
 audio=undefined
}
export function toggleScore(){
 if(handle){stop();return}
 if(!window.AudioContext)return
 const ctx=audio??new AudioContext()
 audio=ctx
 void ctx.resume().catch(stop)
 const track=new Audio(import.meta.env.BASE_URL+'forum.wav')
 track.loop=true;track.volume=volume(0)*.0015;score=track
 void track.play().catch(()=>{})
 const beat=()=>{
  if(document.hidden)return
  track.volume=volume(0)*.0015
  if(!track.paused&&!alert)return
  const i=step++%8
  const root=alert?110:[130.81,146.83,164.81,174.61,196,123.47,110][epoch]
  if(i%4===0)tone(pop>10000?92:74,2.4,1)
  const phrase=alert?[0,7,3,7,1,7,3,1]:[0,7,12,14,15,12,10,7]
  for(const n of i%4===0?[phrase[i],-12]:[phrase[i]]){
   const o=ctx.createOscillator(),g=ctx.createGain(),now=ctx.currentTime
   o.type=n<0?'sine':'triangle';o.frequency.value=root*2**(n/12)
   g.gain.setValueAtTime(0,now);g.gain.linearRampToValueAtTime(.00052*volume(0),now+.06);g.gain.exponentialRampToValueAtTime(.0001,now+1.6)
   o.connect(g).connect(ctx.destination);o.start();o.stop(now+1.65)
  }
 }
 beat();handle=window.setInterval(beat,690)
}
if(typeof window!=='undefined'){
 window.addEventListener('pagehide',stop)
 window.addEventListener('pointerdown',()=>{
  if(audio?.state==='suspended')void audio.resume().catch(()=>{})
 })
 document.addEventListener('visibilitychange',()=>{
  if(score){if(document.hidden)score.pause();else void score.play().catch(()=>{})}
  if(audio)void (document.hidden?audio.suspend():audio.resume()).catch(stop)})
 powerSaver.listen(on=>{if(on)stop()})
}

let epoch=0,lastYear=0,pop=0
export function volume(i:number){
 try{return Math.min(100,Math.max(0,Number(localStorage.getItem('roma-aeterna:voice'+i)??65)))}catch{return 65}
}
function tone(hz:number,length:number,part:number){
 if(!audio||document.hidden||!volume(part))return
 const o=audio.createOscillator(),g=audio.createGain(),now=audio.currentTime
 o.type='sine';o.frequency.value=hz;o.frequency.exponentialRampToValueAtTime(hz*.65,now+length)
 g.gain.value=.0001;g.gain.linearRampToValueAtTime(volume(part)*.00019,now+.03);g.gain.exponentialRampToValueAtTime(.0001,now+length)
 o.connect(g).connect(audio.destination);o.start();o.stop(now+length)
}
export function soundScene(age:number,year:number,people:number){
 epoch=age;pop=people
 if(lastYear&&lastYear!==year)tone(alert?125:660,.58,2)
 lastYear=year
}

export function previewEffect(){
 if(!window.AudioContext||!volume(2))return
 audio??=new AudioContext()
 void audio.resume().then(()=>tone(660,.32,2)).catch(()=>{})
}
