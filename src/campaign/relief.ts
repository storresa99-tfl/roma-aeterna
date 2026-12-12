import { projectUnits } from '../data/geo-proj'

export type Point = { x:number; y:number }
export const point = (lon:number, lat:number) => {
  const [x,y] = projectUnits(lon,lat)
  return {x,y}
}
export const clamp = (v:number,lo=0,hi=1) => Math.min(hi,Math.max(lo,v))

// Ejes artísticos aproximados [VALIDAR], guiados por geo.ranges (Natural Earth,
// scripts/build-geo.mjs) y los rótulos existentes. Las alturas NO son cotas reales.
export const ranges: [string,number,number,[number,number][]][] = [
  ['Alpes',13,17,[[6.9,44],[6.5,45],[7.3,45.9],[9,46.6],[10.4,46.5],[12.4,47.1],[14.5,47.4],[15.9,47.5]]],
  ['Apeninos',6.8,8,[[8.3,44.4],[9.8,44.45],[11.3,44.1],[12.4,43.6],[13.45,42.4],[14.5,41.45],[15.8,40.5],[16.4,39.2],[16.1,38.2]]],
  ['Pirineos',8.4,10,[[-1.6,43.1],[.9,42.8],[2.5,42.5]]],
  ['Balcanes',7,8,[[22.2,43.65],[24.6,43.1],[27.5,42.8]]],
  ['Atlas',10,16,[[-9.2,30.5],[-7.6,31.1],[-5.7,32],[-3.1,33.9],[.8,34.4],[3.3,35.2],[6.5,35.4],[9.3,35]]],
  ['Tauro',8.5,10,[[28.3,37],[30,36.9],[31.8,36.9],[33.4,36.6],[34.8,37.2],[36.6,37.6],[38.3,38],[40.5,38.2],[42.6,38.1]]],
  ['Zagros',10,16,[[44.3,37.4],[45.5,35.5],[47.4,33.6],[49.8,32.4],[52,30.4],[54,29]]],
  ['Cárpatos',8.5,12,[[17,48.5],[20.1,49.2],[22,49.2],[24.6,48.2],[25.6,47.5],[26,45.8],[24.5,45.5],[22.5,45.2]]],
  ['Alpes Dináricos',7.4,10,[[14.6,45.5],[16,44.7],[18.6,43.5],[20.1,42.6],[20.6,41.2],[21.5,39.1]]],
  ['Cáucaso',12,13,[[37.5,44.6],[40.5,43.7],[43.5,42.9],[47.5,41.5]]],
]
export const hash = (x:number,y:number) => {
  let v = Math.imul(x,1597334677)^Math.imul(y,3812015801)
  v = Math.imul(v ^ v>>>16,0x45d9f3b)
  return ((v ^ v>>>16)>>>0)/4294967296
}
export function noise(x:number,y:number) {
  const i=Math.floor(x), j=Math.floor(y)
  let a=x-i,b=y-j
  a*=a*(3-2*a)
  b*=b*(3-2*b)
  return (hash(i,j)*(1-a)+hash(i+1,j)*a)*(1-b)+(hash(i,j+1)*(1-a)+hash(i+1,j+1)*a)*b
}
/** Índice espacial para el generador de la textura de alturas. */
const cells = new Map<number,((x:number,y:number)=>number)[]>()
for (const [,height,width,path] of ranges) {
  const pts=path.map(([lon,lat])=>point(lon,lat))
  pts.slice(1).forEach(({x,y},i)=>{
    const a=pts[i], dx=x-a.x,dy=y-a.y
    const segment=(px:number,py:number)=>{
      const u=clamp(((px-a.x)*dx+(py-a.y)*dy)/(dx*dx+dy*dy))
      const sq=(px-a.x-u*dx)**2+(py-a.y-u*dy)**2
      return height*clamp(1-sq/(width*width))**2
    }
    for(let j=Math.floor((Math.min(y,a.y)-width)/32);j<=(Math.max(y,a.y)+width)/32;j++)
      for(let k=Math.floor((Math.min(x,a.x)-width)/32);k<=(Math.max(x,a.x)+width)/32;k++){
        const key=j*64+k, bucket=cells.get(key)??[]
        bucket.push(segment)
        cells.set(key,bucket)
      }
  })
}
export function altitude(x:number,y:number,land:boolean,mountain=0,river=0,coast=1) {
  if(!land) return 0
  let crest=0
  const lines=cells.get(Math.floor(y/32)*64+Math.floor(x/32))
  if(lines) for (const f of lines) crest=Math.max(crest,f(x,y))
  const folds=1-Math.abs(2*noise(x*.22,y*.22)-1)
  const base=.31+noise(x*.057,y*.057)**2*1.27+.35*folds
  const ridge=Math.max(3.2*mountain,crest)*(.37+.38*folds+.35*noise(x*.52,y*.52)+.2*noise(x*.11,y*.11))
  return (.16+coast*(base+ridge))*(1-.79*river)
}
export const level = (byte:number) => Math.max(0,(byte-48)/14)
export function field(pixels:Uint8Array,w:number,h:number) {
  const read=(x:number,y:number)=>pixels[clamp(y,0,h-1)*w+clamp(x,0,w-1)]
  return (x:number,y:number)=>{
    const u=x*w/1000-.5,v=y*h/702-.5, i=Math.floor(u),j=Math.floor(v)
    const a=u-i,b=v-j
    return level((read(i,j)*(1-a)+read(i+1,j)*a)*(1-b)+(read(i,j+1)*(1-a)+read(i+1,j+1)*a)*b)
  }
}
