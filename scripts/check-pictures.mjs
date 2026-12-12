// Ejecutar después de npm run build. Usa un perfil nuevo y el servidor local de Vite.
import { readFileSync } from 'node:fs'
import { preview } from 'vite'
import { emulate, launchChrome, openPage, waitFor } from './cdp.mjs'
const files = readFileSync('docs/INVENTARI-GRAFIC.csv','utf8').trim().split('\n').slice(1).map(row => row.split(',').slice(0,3))
const server = await preview({ logLevel:'error', preview:{ host:'127.0.0.1', port:4197 } })
const url = server.resolvedUrls.local[0]
let chrome
try {
  chrome = await launchChrome()
  for (const blocked of [false,true]) {
    const page = await openPage(chrome.port)
    try {
      const check = async expr => {
        if (!await waitFor(page,expr,18000)) throw Error('Falló la prueba de imagen '+expr)
      }
      const click = async selector => {
        const node = 'document.querySelector('+JSON.stringify(selector)+')'
        await check('!!'+node)
        await page.evaluate(node+'.click()')
      }
      await emulate(page,{width:360,height:740,dpr:2})
      await page.send('Network.setCacheDisabled',{cacheDisabled:true})
      await page.send('Network.setBypassServiceWorker',{bypass:true})
      if (blocked) await page.send('Network.setBlockedURLs',{urls:['*/art/*.webp']})
      await page.send('Page.addScriptToEvaluateOnNewDocument',{source:`
        localStorage.setItem('roma-aeterna:tutorial','done')
        localStorage.setItem('roma-aeterna:tips','["catalog","map","more","trade"]')
        localStorage.removeItem('roma-aeterna:atlas')
      `})
      await page.send('Page.navigate',{url})
      await check("!!document.querySelector('.resource') && !document.querySelector('#splash')")
      if (!blocked) {
        const n = await page.evaluate(`(async () => {
          const list=${JSON.stringify(files)}
          for(const [path,w,h] of list) {
            const img=new Image()
            img.src=path
            await img.decode()
            if(path.endsWith('.svg')) continue // El inventario mide el viewBox.
            if(img.naturalWidth!==Number(w)||img.naturalHeight!==Number(h)) throw Error(path)
          }
          return list.length
        })()`)
        console.log(n,'imágenes decodificadas')
      } else await check("!!document.querySelector('.resource svg.pict')")
      await click('.nav-button[data-action=catalog]')
      await check(blocked ? "!!document.querySelector('.hq-thumb svg.art')" : "document.querySelector('.hq-thumb img')?.naturalWidth > 0")
      await click('.hq-thumb .inspect-art')
      await check("document.querySelector('.folio[open] img')?.naturalWidth > 0")
      await click('.folio-zoom')
      await check("((s)=>s.scrollWidth>=s.clientWidth*1.98)(document.querySelector('.folio-scroll'))")
      await click('.folio-close')
      await click('.close-button')
      await click('.nav-button[data-action=map]')
      if (!blocked) {
        await check("!!document.querySelector('.map-painted')")
        await click('.map-layer-picker summary')
        await click('.map-atlas')
        await check("localStorage.getItem('roma-aeterna:atlas')==='1'")
      }
      await check("!!document.querySelector('.map:not(.map-painted) .map-ground')")
      await click('[data-action=map-zoom-in]')
      await check("!!document.querySelector('.map-atlas[aria-pressed=true]')")
      console.log(blocked?'Sin WebP':'Con pinturas','· visor, ampliación y mapa correctos')
    } finally { await page.close() }
  }
} finally {
  chrome?.close()
  await server.close()
}
