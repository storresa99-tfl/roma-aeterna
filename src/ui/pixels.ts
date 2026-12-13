const key='roma-aeterna:alta'
let high=false
try{high=localStorage.getItem(key)==='1'}catch{/* opción local */}
export const highQuality=()=>high
export function chooseQuality(on:boolean){
 high=on
 try{localStorage.setItem(key,on?'1':'0')}catch{/* solo esta sesión */}
}
export function density(width:number,height:number,dpr:number,high:boolean,usual:number,moving=false,slow=false){
 const budget=high?(moving?2100000:3700000):1050000
 const value=Math.min(dpr||1,high?(moving?(slow?1.7:2.45):3.75):usual,Math.sqrt(budget/Math.max(1,width*height)))
 return width>=960&&width*height<=3700000?Math.max(1,value):value
}
export function graphicOption(name:string,fallback:string){
 try{return localStorage.getItem('roma-aeterna:'+name)??fallback}catch{return fallback}
}
export const detail=()=>highQuality()?'3':graphicOption('detail','1')
export function setDetail(n:string){
 chooseQuality(n==='3')
 try{localStorage.setItem('roma-aeterna:detail',n==='3'?'2':n)}catch{/* session */}
}
export const scaling=()=>graphicOption('scaling','on')==='on'
