// Escenarios aislados del guardado y de los datos del usuario. Solo para desarrollo.
import { createServer } from 'vite'
import { mkdirSync,writeFileSync } from 'node:fs'
import { launchChrome,openPage,emulate,waitFor,sleep } from './cdp.mjs'
const folder=process.argv[2]||'/tmp/roma-mapa'
mkdirSync(folder,{recursive:true})
const server=await createServer({logLevel:'error',server:{host:'127.0.0.1',port:4194,hmr:false}})
await server.listen()
const chrome=await launchChrome()
try{
 const page=await openPage(chrome.port)
 const errors=[]
 page.on('Runtime.exceptionThrown',e=>errors.push(e.exceptionDetails.exception?.description??e.exceptionDetails.text))
 await emulate(page,{width:375,height:812,dpr:1.5})
 await page.send('Page.addScriptToEvaluateOnNewDocument',{source:`
   localStorage.setItem('roma-aeterna:tutorial','done')
   localStorage.setItem('roma-aeterna:tips','["map","settings"]')
   localStorage.setItem('roma-aeterna:ahorro','off')
 `})
 await page.send('Page.navigate',{url:server.resolvedUrls.local[0]})
 if(!await waitFor(page,"document.querySelector('.resource')&&!document.querySelector('#splash')",30000))throw Error('Inicio')
 await page.evaluate(`(async()=>{
   const base=new URL('./src/',document.baseURI).href
   const {mountMap,spot}=await import(base+'ui/map-view.ts')
   const {initWorld}=await import(base+'game/world.ts')
   const {eraIndex}=await import(base+'systems/registry.ts')
   const {regionIds}=await import(base+'game/contracts.ts')
   const {projectUnits}=await import(base+'data/geo-proj.ts')
   const {t}=await import(base+'data/text.ts')
   const {geography}=await import(base+'campaign/terrain.ts')
   const {height}=await geography()
   if(height(...projectUnits(10.4,46.5))<5||height(...projectUnits(18,34.9))!==0||height(...projectUnits(12.47,41.89))<=0)
     throw Error('Relieve de los Alpes, el Mediterráneo o Roma incorrecto')
   document.querySelector('.settings-button').click()
   const el=document.querySelector('.sheet-content')
   el.innerHTML=''
   el.style.cssText='height:min(68dvh,36rem);padding:0'
   let map
   window.setup=({year,theme,scale,lon,lat,yaw,index})=>{
     map?.destroy()
     document.querySelector('.game').dataset.theme=theme
     document.querySelector('#sheet-title').textContent='Campaña · '+t.monthless(year)
     const world=initWorld(year)
     const era=eraIndex(year)
     const start=year===-753
     const known=new Set(start?['roma','latium','sabina','veii']:regionIds)
     if(!start)for(const id of ['latium','campania','etruria','veii']){world.regions[id].owner='rome';world.regions[id].status='province'}
     const own={id:'a',at:'roma',orders:'march',general:'General',label:'Legión I',count:160,strength:342,path:['latium','campania'],target:'campania',stops:[0,1],arrival:year+2,supplied:true}
     if(!start)world.armies.push({at:'sicilia',path:[],id:2,faction:year===-264?'carthage':'gauls',strength:234,target:null,siege:0,origin:'africa'})
     const data={year,era,world,known,guard:start?60:0,layer:index===3?'trade':'politics',armies:start?[]:[own],
       fleetForces:start?[]:[{id:'s',at:'sicilia',count:8,label:'Flota I',strength:54}],seats:start?['roma','sabina','latium']:['roma','africa','achaea','aegyptus'],
       trade:start?[]:[{kind:'sea',to:'africa'},{kind:'land',to:'campania'}],
       march:()=>({path:['latium','campania'],years:2,stops:[0,1],unsupplied:'latium',cost:{wheat:4,coins:7}}),
       contested:start?[]:['africa'],recent:start?[]:['tarentum']}
     const [x,y]=projectUnits(lon,lat)
     map=mountMap(el,data,()=>{},{x,y,yaw,scale})
     window.cam=map
     window.spot=spot
   }
 })()`)
 const shots=[
  {year:-753,lon:12.5,lat:41.9,scale:6.25,yaw:-.16},
  {year:-264,lon:14,lat:37.5,scale:3.3,yaw:.24},
  {year:-44,lon:13.05,lat:41.55,scale:9.1,yaw:-.43},
  {year:117,lon:14,lat:41,scale:1.54,yaw:0},
  {year:400,lon:10.4,lat:46.5,scale:5.2,yaw:.29},
 ]
 async function snap(name){
   await sleep(580)
   const clip=await page.evaluate(`(()=>{
     const e=document.querySelector('dialog.sheet')
     const r=e.getBoundingClientRect(),c=e.querySelector('.campaign-world')
     if(!c||!c.frames||c.getContext('webgl2').isContextLost())throw Error('WebGL')
     if(e.scrollWidth>e.clientWidth+1)throw Error('Desbordamiento')
     const card=e.querySelector('.map-sheet')
     if(card.offsetHeight>c.clientHeight*.52+1)throw Error('Ficha demasiado alta')
     return {x:r.x,y:r.y,width:r.width,height:r.height,scale:1}
   })()`)
   const shot=await page.send('Page.captureScreenshot',{format:'jpeg',quality:90,clip})
   writeFileSync(folder+'/'+name+'.jpg',Buffer.from(shot.data,'base64'))
   console.log(name,await page.evaluate("document.querySelector('.campaign-world').triangles"))
   if(errors.length)throw Error(errors.join('\n'))
 }
 for(const [width,height] of [[375,812],[360,740]])for(const theme of ['light','dark']){
   await emulate(page,{width,height,dpr:1.5})
   for(const [index,shot] of shots.entries()){
     await page.evaluate('setup('+JSON.stringify({...shot,index,theme})+')')
     if(!await waitFor(page,"document.querySelector('.campaign-world')?.frames>=3",15000))throw Error('Sin mapa 3D '+shot.year)
     const name=width+'-'+theme+'-'+shot.year
     await snap(name)
     if(index===2){
       await page.evaluate("document.querySelector('[data-action=map-find]').click()")
       await sleep(500)
       await page.evaluate("document.querySelector('[data-action=map-pick]').click();cam.select('campania')")
       await snap(name+'-ruta')
     }
   }
 }
 await page.close()
}finally{chrome.close();await server.close()}
