export type Mode='2d'|'3d'
const key='roma-aeterna:mapa'
let slow=false
let memory:Mode|undefined
export function mapMode():Mode {
  if(memory)return memory
  try {return localStorage.getItem(key)==='2d'?'2d':'3d'} catch {return '3d'}
}
export function chooseMap(value:Mode) {
  memory=value
  slow=false
  try{localStorage.setItem(key,value)}catch{ /* Preferencia temporal */ }
}
export function markSlow(){slow=true}
export function useCampaign(saver:boolean,mode=mapMode(),limited=slow){
  return mode==='3d'&&!saver&&!limited
}
export function slowMap(){return slow}
/** Dos ventanas completas con movimiento lento después del calentamiento. */
export function performanceGuard(){
  let total=0,n=0,bad=0
  return (dt:number)=>{
    if(dt<0||dt>900){total=n=bad=0;return false}
    total+=dt;n++
    if(n>=24){
      bad=total/n>108?bad+1:0
      total=n=0
    }
    return bad>=2
  }
}
