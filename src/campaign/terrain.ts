import * as T from 'three'
import { borders } from '../data/geo-borders'
import { geo } from '../data/geo'
import { regionIds, type RegionId } from '../game/contracts'
import { isRelevant } from '../data/regions'
import { ownerColor, regionShade, type MapData } from '../ui/map-view'
import { parseTiles,tileRects,type TileRect } from '../ui/map-tiles'
import { field,type Point } from './relief'
import type { Survey } from './camera'

const base=import.meta.env.BASE_URL+'art/map/'
export async function picture(src:string){
  const img=new Image()
  img.src=src
  await img.decode()
  return img
}
export async function geography() {
  const [ink,relief,manifest]=await Promise.all([
    picture(base+'world.webp'),picture(base+'campaign/relief.webp'),
    fetch(base+'campaign/manifest.json').then(r=>r.json()).then(parseTiles).catch(()=>null),
  ])
  const c=document.createElement('canvas'),w=c.width=relief.naturalWidth,h=c.height=relief.naturalHeight
  const ctx=c.getContext('2d')!
  ctx.drawImage(relief,0,0)
  const rgb=ctx.getImageData(0,0,w,h).data
  const heights=new Uint8Array(w*h)
  for(let i=0;i<heights.length;i++)heights[i]=rgb[4*i]
  c.width=c.height=1
  return {ink,relief,manifest,height:field(heights,w,h)}
}

const vertexShader=`
varying vec2 worldUV,localUV;
varying float sun;
void main(){
  worldUV=vec2(position.x/1000.,position.z/702.);
  localUV=uv;
  sun=dot(normal,normalize(vec3(-.72,.8,-.52)));
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`
const fragmentShader=`
varying vec2 worldUV,localUV;
varying float sun;
uniform sampler2D wash,detail,heights,veil;
uniform float time,dark,hi,atlas,zoom;
void main(){
  vec2 p=worldUV*vec2(1000.,702.);
  vec3 paper=texture2D(wash,worldUV).rgb;
  vec3 atlasColor=texture2D(detail,localUV).rgb;
  float z=texture2D(heights,worldUV).r*255.;
  float land=smoothstep(42.,51.,z);
  vec3 col=mix(paper,atlasColor,hi*.82*smoothstep(1.65,2.0,zoom));
  vec3 olive=mix(vec3(.84,.76,.53),vec3(.54,.65,.36),smoothstep(52.,82.,z));
  olive=mix(olive,vec3(.94,.88,.75),smoothstep(84.,183.,z));
  col=mix(col,olive,atlas*.55);
  float lighting=clamp(sun-.62,-.85,.34);
  col+=lighting*vec3(.34,.32,.28);
  if(land<1.){
    float drift=sin(p.x*.27+p.y*.32)+sin(p.y*.39-p.x*.11);
    float chop=sin(p.x*1.32+p.y*.23-time*.74+drift*2.)+sin(p.y*.82+time*.36+sin(p.x*.15)*1.8);
    float wave=sin(p.x*.42+p.y*3.1+time*1.35+chop*.9+drift*3.);
    float brush=smoothstep(.71,.96,wave)*smoothstep(.2,1.3,chop);
    float foam=smoothstep(27.,41.,z)*(.26+.095*wave+.07*drift);
    vec3 ocean=mix(vec3(.185,.417,.533),vec3(.57,.805,.733),smoothstep(0.,39.,z));
    ocean=mix(ocean,col,.29)+(.007*wave+.046*brush)*smoothstep(1.7,5.,zoom);
    col=mix(mix(ocean,vec3(.99,.97,.78),foam),col,land);
  }
  vec4 tint=texture2D(veil,worldUV);
  col=mix(col,tint.rgb,tint.a);
  float grain=fract(52.982*fract(dot(floor(gl_FragCoord.xy),vec2(.06711,.005837))));
  col+=.058*(grain-.5);
  col=mix(col,col*vec3(.65,.72,.84)+vec3(.02,.01,.025),dark);
  gl_FragColor=vec4(clamp(col,.068,1.),1.);
}`

function texture(img:HTMLImageElement){
  const t=new T.Texture(img)
  t.flipY=false;t.needsUpdate=true
  return t
}
export function terrain(scene:T.Scene,geoData:Awaited<ReturnType<typeof geography>>,dark:boolean,rig:Survey,invalidate:()=>void){
  const {height,manifest}=geoData
  const canvas=document.createElement('canvas')
  const density=3
  canvas.width=1000*density;canvas.height=702*density
  const ctx=canvas.getContext('2d')!
  const veil=new T.CanvasTexture(canvas)
  veil.flipY=false
  const wash=texture(geoData.ink),heights=texture(geoData.relief)
  const clock={value:0},atlas={value:0},zoom={value:1}
  const land=new Path2D(geo.land)
  const shapes=new Map(regionIds.map(id=>[id,new Path2D(borders[id]?.d??'')]))
  let active:RegionId[]=[],key='',gone=false
  function tint(data:MapData,relief:boolean) {
    atlas.value=Number(relief)
    active=regionIds.filter(id=>isRelevant(id,data.era))
    const idKey=active.map(id=>[id,data.known?.has(id),data.world.regions[id].owner,regionShade(data,id)]).join('|')+data.selected+relief
    if(idKey===key)return
    key=idKey
    ctx.save()
    ctx.clearRect(0,0,canvas.width,canvas.height)
    ctx.scale(density,density)
    ctx.clip(land,'evenodd')
    ctx.lineJoin='round'
    for(const id of active) {
      const known=!data.known||data.known.has(id),o=known?data.world.regions[id].owner:'free'
      const path=shapes.get(id)!, shade=known?regionShade(data,id):undefined
      ctx.fillStyle=known?shade??ownerColor(o):'#d5c8ae'
      ctx.globalAlpha=!known?.85:relief?.065:shade?.52:o==='free'?.09:.27
      ctx.fill(path)
      if(!known){
        ctx.save();ctx.clip(path);ctx.globalAlpha=.23;ctx.strokeStyle='#fff4ce';ctx.lineWidth=1.5
        for(let i=-720;i<1000;i+=9){ctx.beginPath();ctx.moveTo(i,0);ctx.lineTo(i+702,702);ctx.stroke()}
        ctx.restore()
      }
    }
    for(const id of active){
      const o=data.known&&!data.known.has(id)?'free':data.world.regions[id].owner
      const path=shapes.get(id)!
      ctx.save();ctx.clip(path)
      ctx.globalAlpha=.68;ctx.strokeStyle='#fff1ba';ctx.lineWidth=2.2;ctx.stroke(path)
      ctx.strokeStyle=ownerColor(o);ctx.lineWidth=1.37;ctx.globalAlpha=.96;ctx.stroke(path)
      ctx.restore()
    }
    if(data.selected && active.includes(data.selected)){
      const path=shapes.get(data.selected)!
      ctx.globalAlpha=.3;ctx.fillStyle='#ffdd69';ctx.fill(path)
      ctx.globalAlpha=1;ctx.strokeStyle='#8c361a';ctx.lineWidth=1.5;ctx.stroke(path)
      ctx.strokeStyle='#ffe793';ctx.lineWidth=.76;ctx.stroke(path)
    }
    ctx.restore()
    veil.needsUpdate=true
  }
  const pick=(p:Point)=>ctx.isPointInPath(land,p.x,p.y,'evenodd')?active.find(id=>ctx.isPointInPath(shapes.get(id)!,p.x,p.y)):undefined
  const rects=tileRects(manifest??{cols:6,rows:4,w:6000,h:4212,ext:'webp'},1000,702)
  const tiles=rects.map(rect=>{
    const mat=new T.ShaderMaterial({vertexShader,fragmentShader,uniforms:{
      time:clock,atlas,zoom,hi:{value:0},dark:{value:Number(dark)},wash:{value:wash},
      veil:{value:veil},heights:{value:heights},detail:{value:wash},
    }})
    const mesh=new T.Mesh(new T.BufferGeometry(),mat)
    mesh.visible=false
    scene.add(mesh)
    return {rect,mesh,n:0,stamp:0,loaded:false,loading:false}
  })
  // Textura de detalle únicamente para teselas que intersectan el visor rotado.
  function visible(r:TileRect){
    const c=rig.project({x:(r.x0+r.x1)/2,y:(r.y0+r.y1)/2},0)
    const s=rig.pose.scale,a=(r.x1-r.x0)*s/2,b=(r.y1-r.y0)*s/2
    const x=c.x-rig.w/2,y=(c.y-rig.h/2)/rig.up
    const co=Math.abs(rig.cos),si=Math.abs(rig.sin)
    const w=rig.w/2,h=rig.h/(2*rig.up)
    return Math.abs(x)<=w+co*a+si*b && Math.abs(y)<=h+si*a+co*b &&
      Math.abs(x*rig.cos+y*rig.sin)<=a+co*w+si*h && Math.abs(y*rig.cos-x*rig.sin)<=b+si*w+co*h
  }
  function geometry(r:TileRect,n:number){
    const g=new T.PlaneGeometry(1,1,n,n),pos=g.attributes.position
    for(let i=0;i<pos.count;i++){
      const u=g.attributes.uv.getX(i),v=1-g.attributes.uv.getY(i)
      const x=r.x0+(r.x1-r.x0)*u,y=r.y0+(r.y1-r.y0)*v
      pos.setXYZ(i,x,height(x,y),y)
      g.attributes.uv.setY(i,v)
    }
    g.computeVertexNormals()
    return g
  }
  let serial=0
  function render(time:number){
    serial++;clock.value=time;zoom.value=rig.pose.scale
    const n=zoom.value<1.55?20:zoom.value<4?44:zoom.value<9?84:132
    for(const tile of tiles) {
      const {mesh,rect}=tile
      const show=mesh.visible=visible(rect)
      if(!show)continue
      tile.stamp=serial
      if(tile.n!==n){
        mesh.geometry.dispose()
        mesh.geometry=geometry(rect,n)
        tile.n=n
      }
      if(zoom.value>1.65 && manifest && !tile.loading && !tile.loaded){
        tile.loading=true
        void picture(base+'campaign/t'+rect.c+'-'+rect.r+'.'+manifest.ext).then(img=>{
          if(gone)return
          tile.loaded=true;tile.loading=false
          mesh.material.uniforms.detail.value=texture(img)
          mesh.material.uniforms.hi.value=1;invalidate()
        }).catch(()=>{ /* conserva world.webp */ })
      }
    }
    const cached=tiles.filter(t=>t.loaded).sort((a,b)=>a.stamp-b.stamp)
    for(const tile of cached.slice(0,Math.max(0,cached.length-7))){
      if(tile.mesh.visible)continue
      const uniforms=tile.mesh.material.uniforms
      uniforms.detail.value.dispose()
      uniforms.detail.value=wash;uniforms.hi.value=0;tile.loaded=false
    }
  }
  return {pick,tint,render,destroy(){
    gone=true
    for(const {mesh,loaded} of tiles){
      mesh.geometry.dispose()
      if(loaded)mesh.material.uniforms.detail.value.dispose()
      mesh.material.dispose()
    }
    veil.dispose();wash.dispose();heights.dispose()
    canvas.width=canvas.height=1
  }}
}
