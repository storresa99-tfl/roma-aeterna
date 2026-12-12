// Auditoria de les escenes WebGL en un servidor efímer, sense publicar cap pàgina de proves.
import { createServer } from 'vite'
import { mkdirSync, writeFileSync } from 'node:fs'
import { launchChrome, openPage, emulate, sleep } from './cdp.mjs'
const out = process.argv[2] || '/tmp/roma-renders'
mkdirSync(out, { recursive: true })
const pagePlugin = { name: 'scene-check', configureServer(s) {
  s.middlewares.use('/probe', (_, res) => {
    res.setHeader('content-type', 'text/html')
    res.end('<meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;background:#e4c389}canvas{display:block}#stage{width:100vw;height:100vh}</style><div id="stage"></div>')
  })
} }
const server = await createServer({ plugins: [pagePlugin], logLevel: 'error', server: { host: '127.0.0.1', port: 4192, hmr: false } })
await server.listen()
let chrome
const errors = []
try {
  chrome = await launchChrome()
  const page = await openPage(chrome.port)
  page.on('Runtime.exceptionThrown', e => errors.push(e.exceptionDetails.exception?.description ?? e.exceptionDetails.text))
  page.on('Runtime.consoleAPICalled', e => { if (e.type === 'error') errors.push(e.args.map(a => a.value ?? a.description).join(' ')) })
  await emulate(page, { width: 400, height: 480, dpr: 1.6 })
  await page.send('Page.navigate', { url: 'http://127.0.0.1:' + server.config.server.port + '/probe' })
  await sleep(350)
  await page.evaluate(`(async()=>{
    const root='/roma-aeterna/src/'
    const {cityView,setAmbientLife,setLowPower}=await import(root+'scene/city-view.ts')
    const {mountClash}=await import(root+'scene/clash.ts')
    const {startGame,plotOf}=await import(root+'game/city.ts')
    const {layout}=await import(root+'data/layout.ts')
    const {districts}=await import(root+'data/districts.ts')
    setAmbientLife(false)
    const host=document.getElementById('stage')
    const city=cityView(host,()=>{})
    const init=startGame(99)
    const complete={...init,people:32000,districts:districts.map(d=>d.id),buildings:Object.keys(layout).map((kind,i)=>({kind,id:i+1,variant:i%3,level:19,...plotOf(layout[kind][0])}))}
    window.show=async({id,year=120,where='palatine',weather,night=false,saver=false})=>{
      if(id==='clash'){
        host.firstElementChild.style.display='none'
        host.style.height='185px'
        const dispose=mountClash(host,true,performance.now()-1000,1180)
        if(!dispose)throw Error('Missing battle scene')
        return 'battle'
      }
      setAmbientLife(false)
      const state=id==='start'?init:{...complete,year,systems:{events:{log:weather?[{year,id:weather}]:[]}}}
      setLowPower(saver)
      city.update(state)
      city.goTo(where)
      city.setNight(night)
      if(weather) setAmbientLife(true)
      const canvas=host.querySelector('canvas')
      const frame=await city.capture()
      if(!frame?.size) throw Error('Empty frame: '+id)
      const photo=await createImageBitmap(frame)
      const width=photo.width, height=photo.height
      photo.close()
      if(canvas.width!==(saver?400:640)||canvas.height!==(saver?480:768)) throw Error('Canvas size after capture: '+id+' '+canvas.width+'x'+canvas.height)
      if(width!==(saver?400:1200)||height!==(saver?480:1440)) throw Error('Unexpected PNG size '+width+'x'+height)
      return canvas.dataset.drawCalls+' · PNG '+width+'x'+height
    }
  })()`)
  const inputs = [
    {id:'start'}, {id:'empire'}, {id:'night',night:true}, {id:'rain',weather:'flood'}, {id:'snow',weather:'winter-danube'},
    {id:'saver',saver:true}, ...['forum','capitoline','aventine','subura','field','trastevere','ostia','bridge'].map(where=>({id:where,where})),
    ...[-600,-450,-200,-60,250,460].map(year=>({id:'year'+year,year})), {id:'clash'},
  ]
  for (const scene of inputs) {
    if (process.argv.length > 3 && !process.argv.slice(3).includes(scene.id)) continue
    const calls = await page.evaluate('show('+JSON.stringify(scene)+')')
    if(!calls) throw Error('No render for ' + scene.id)
    await sleep(scene.id==='clash'?700:260)
    if(await page.evaluate(`Array.from(document.querySelectorAll('canvas')).some(c=>c.getContext('webgl2')?.isContextLost())`)) throw Error('Lost WebGL context')
    const shot = await page.send('Page.captureScreenshot',{format:'png',...(scene.id==='clash'?{clip:{x:0,y:0,width:400,height:185,scale:1}}:{})})
    writeFileSync(out+'/'+scene.id+'.png', Buffer.from(shot.data,'base64'))
    console.log(scene.id,calls)
    if(errors.length) throw Error(errors.slice(0,2).join('\n'))
  }
  await page.close()
} finally { chrome?.close(); await server.close() }
