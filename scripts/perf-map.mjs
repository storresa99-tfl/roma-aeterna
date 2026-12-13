// Compilar antes de ejecutar. Comparación a igualdad de campaña, sin caché ni servidor externo.
import { preview } from 'vite'
import { launchChrome,openPage,emulate,waitFor,sleep } from './cdp.mjs'
const server=await preview({logLevel:'error',preview:{host:'127.0.0.1',port:4193}})
const url=server.resolvedUrls.local[0]
const chrome=await launchChrome()
try {
 for(const mode of ['2d','3d']){
  const page=await openPage(chrome.port)
  try {
    await emulate(page,{width:375,height:812,dpr:3})
    await page.send('Performance.enable')
    await page.send('Emulation.setCPUThrottlingRate',{rate:Number(process.env.CPU)||4})
    await page.send('Network.setCacheDisabled',{cacheDisabled:true})
    await page.send('Network.setBypassServiceWorker',{bypass:true})
    await page.send('Page.addScriptToEvaluateOnNewDocument',{source:`
      localStorage.setItem('roma-aeterna:tutorial','done')
      localStorage.setItem('roma-aeterna:tips','["map"]')
      localStorage.setItem('roma-aeterna:ahorro','off')
      localStorage.setItem('roma-aeterna:mapa','${mode}')
    `})
    await page.send('Page.navigate',{url})
    if(!await waitFor(page,"document.querySelector('#scene canvas')?.frameCount>0&&!document.querySelector('#splash')",40000))throw Error('Inicio')
    await sleep(600)
    const result=await page.evaluate(`(async()=>{
      const mode='${mode}',q=s=>document.querySelector(s),frame=()=>new Promise(requestAnimationFrame)
      const start=performance.now()
      q('.nav-button[data-action=map]').click()
      let preview=0
      while(!(mode==='3d'?q('.campaign-world')?.frames:q('.map-painted'))){
        if(!preview&&q('.map-painted'))preview=Math.round(performance.now()-start)
        if(performance.now()-start>20000)throw Error('Mapa no disponible')
        await frame()
      }
      await frame();await frame();const load=Math.round(performance.now()-start)
      const canvas=q('.campaign-world'),el=canvas||q('.map-svg')
      const box=el.getBoundingClientRect()
      let draws=0
      new MutationObserver(()=>draws++).observe(q('.map-view'),{attributes:true,attributeFilter:['transform']})
      await new Promise(r=>setTimeout(r,1400))
      const read=()=>canvas?canvas.frames:draws
      async function sample(move){
        const t=await frame(),count=read()
        const intervals=[];let n=0,now=t
        while(now-t<3200){
          if(move)el.dispatchEvent(new WheelEvent('wheel',{clientX:box.left+box.width*.5,clientY:box.top+box.height*.5,deltaY:Math.sin((now-t)*.008)*Math.min(100,intervals.at(-1)??16),bubbles:true,cancelable:true}))
          const next=await frame();intervals.push(next-now);now=next;n++
        }
        return {p95ms:Math.round(intervals.sort((a,b)=>a-b)[Math.floor(n*.95)]),rafHz:+(n*1000/(now-t)).toFixed(1),draws:+((read()-count)*1000/(now-t)).toFixed(1),triangles:canvas?.triangles??0,calls:canvas?.calls??0}
      }
      const idle=await sample(false),moving=await sample(true)
      if(canvas&&!canvas.isConnected)throw Error('Reserva 2D durante la medición')
      const paints=performance.getEntriesByType('resource').filter(r=>r.name.includes('/map/campaign/')&&r.name.endsWith('webp'))
      window.testPan=async()=>{
        const t=await frame(),count=read()
        const intervals=[];let n=0,now=t
        while(now-t<3200){
          el.dispatchEvent(new PointerEvent('pointermove',{pointerId:1,pointerType:'mouse',clientX:box.left+box.width*.5+85*Math.sin((now-t)*.004),clientY:box.top+box.height*.5+60*Math.sin((now-t)*.003),buttons:1,bubbles:true}))
          const next=await frame();intervals.push(next-now);now=next;n++
        }
        if(canvas&&!canvas.isConnected||read()-count<3)throw Error('Sin desplazamiento')
        return {p95ms:Math.round(intervals.sort((a,b)=>a-b)[Math.floor(n*.95)]),rafHz:+(n*1000/(now-t)).toFixed(1),draws:+((read()-count)*1000/(now-t)).toFixed(1),triangles:canvas?.triangles??0,calls:canvas?.calls??0}
      }
      return {mode,preview:preview||load,load,idle,moving,tiles:paints.length,bytes:paints.reduce((a,r)=>a+r.transferSize,0)}
    })()`)
    const pos={x:187,y:526,button:'left',clickCount:1}
    await sleep(350)
    await page.send('Input.dispatchMouseEvent',{...pos,type:'mousePressed',buttons:1})
    result.pan=await page.evaluate('testPan()')
    await page.send('Input.dispatchMouseEvent',{...pos,type:'mouseReleased',buttons:0})
    const {metrics}=await page.send('Performance.getMetrics')
    const heap=metrics.find(m=>m.name==='JSHeapUsedSize').value
    console.log(JSON.stringify({...result,heapMiB:+(heap/1048576).toFixed(1)}))
  }finally{await page.close()}
 }
}finally{chrome.close();await server.close()}
