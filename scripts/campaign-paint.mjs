// Construcción reproducible de láminas de terreno a partir de las coordenadas del juego.
// Navegador solo durante la producción. El juego no ejecuta el generador.
import { geo } from '../src/data/geo.ts'
import { altitude,clamp,noise,hash,field } from '../src/campaign/relief.ts'
const canvas=(w,h)=>{
  const c=document.createElement('canvas')
  c.width=w;c.height=h
  return c.getContext('2d',{willReadFrequently:true})
}
const w=2000,h=1404
function mask(paths,pen=0) {
  const ctx=canvas(w,h)
  ctx.scale(2,2)
  ctx.lineWidth=pen;ctx.lineJoin='round'
  for(const path of paths) {
    if(pen) ctx.stroke(new Path2D(path))
    else ctx.fill(new Path2D(path),'evenodd')
  }
  const bytes=ctx.getImageData(0,0,w,h).data
  return Uint8Array.from({length:w*h},(_,i)=>bytes[4*i+3]>127?1:0)
}
const land=mask([geo.land]), lakes=mask([geo.lakes]), river=mask(geo.rivers,1.15)
const mountains=mask([geo.ranges]),sand=mask([geo.deserts])
for(let i=0;i<land.length;i++) if(lakes[i])land[i]=0
function distance(source,target){
  const d=Float32Array.from(source,v=>v===target?0:80)
  for(let i=w+1;i<d.length;i++)d[i]=Math.min(d[i],d[i-1]+1,d[i-w]+1,d[i-w-1]+1.414,d[i-w+1]+1.414)
  for(let i=d.length-w-2;i>=0;i--)d[i]=Math.min(d[i],d[i+1]+1,d[i+w]+1,d[i+w+1]+1.414,d[i+w-1]+1.414)
  return d
}
const beach=distance(land,0),shelf=distance(land,1),valley=distance(river,1),ranges=distance(mountains,1)
const pixels=new Uint8ClampedArray(w*h)
for(let i=0;i<pixels.length;i++){
  const x=(i%w+.5)/2,y=(Math.floor(i/w)+.5)/2
  pixels[i]=land[i]?48+14*altitude(x,y,true,clamp(1-ranges[i]/8),clamp(1-valley[i]/4),clamp(beach[i]/5)):40*clamp(1-shelf[i]/48)
}
export function heights(){
  const ctx=canvas(w,h), image=ctx.createImageData(w,h)
  for(let i=0;i<pixels.length;i++){
    const j=i*4
    image.data[j]=image.data[j+1]=image.data[j+2]=pixels[i]
    image.data[j+3]=255
  }
  ctx.putImageData(image,0,0)
  return ctx.canvas.toDataURL('image/webp',1).split(',')[1]
}
const z=field(pixels,w,h)
const mix=(a,b,t)=>a.map((v,k)=>v+(b[k]-v)*t)
export function tile(col,row){
  const W=1000,H=1053, scale=6
  const ctx=canvas(W,H),image=ctx.createImageData(W,H)
  for(let py=0,j=0;py<H;py++)for(let px=0;px<W;px++,j+=4){
    const u=px+W*col,v=py+H*row,x=(u+.5)/scale,y=(v+.5)/scale
    const i=Math.floor(y*2)*w+Math.floor(x*2)
    const broad=noise(x*.072,y*.072)
    const brush=noise(x*.78+y*.44,y*2.7+x*.15)
    const fleck=noise(1.7*x,y*1.3)
    const grain=(hash(u,v)-.5)*12+(brush-.5)*16+(fleck-.5)*8
    let color
    if(land[i]){
      const high=z(x,y)
      const fertile=clamp(.17+.49*broad+.37*noise(x*.28,y*.25)+.38*clamp(1-valley[i]/9)-.22*(y-330)/130)
      color=mix([227,188,121],[131,156,92],fertile)
      if(sand[i])color=mix(color,[238,193,128],.84)
      color=mix(color,[179,143,109],clamp((high-1.6)/3))
      color=mix(color,[254,247,218],clamp((high+fleck+brush-6.7)/3.2))
      const shade=clamp((z(x+.42,y+.26)-high)*.58,-.35,.32)*175
      color=mix(color,[244,213,143],clamp(1-beach[i]/4)*.85).map(v=>v+shade)
    }else{
      const deep=clamp((shelf[i]+4*broad)/48)**.68
      color=mix([138,199,177],[56,125,151],deep)
      const wave=Math.sin(y*4+x*.4+3*broad+fleck)
      color=color.map(v=>v+wave*5+10*(broad-.5)+clamp(1-shelf[i]/6)*34)
    }
    for(let k=0;k<3;k++)image.data[j+k]=color[k]+grain
    image.data[j+3]=255
  }
  ctx.putImageData(image,0,0)
  ctx.scale(scale,scale);ctx.translate(-col*W/scale,-row*H/scale)
  ctx.lineCap=ctx.lineJoin='round'
  function ink(d,c,w) {ctx.strokeStyle=c;ctx.lineWidth=w;ctx.stroke(new Path2D(d))}
  for(const d of [geo.land,geo.lakes]){
    ink(d,'#f8eab897',1.25)
    ink(d,'#825934',.45)
  }
  for(const [k,d] of geo.rivers.entries()){
    ink(d,'#efe0acaa',.82+k*.22)
    ink(d,'#467e92',.38+k*.2)
    ink(d,'#a5e1d7',.14+k*.08)
  }
  ink(geo.waves,'#fff5cf50',.24)
  ink(geo.desertDots,'#b2743870',.4)
  return ctx.canvas.toDataURL('image/webp',.88).split(',')[1]
}
