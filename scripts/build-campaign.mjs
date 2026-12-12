import {createServer} from 'vite'
import {mkdirSync,writeFileSync} from 'node:fs'
import {launchChrome,openPage,sleep} from './cdp.mjs'
const server=await createServer({logLevel:'error',server:{host:'127.0.0.1',port:4195,hmr:false}})
await server.listen()
let chrome
try{
  chrome=await launchChrome()
  const page=await openPage(chrome.port)
  const base=server.resolvedUrls.local[0]
  await page.send('Page.navigate',{url:base+'scripts/campaign-paint.mjs?raw'})
  await sleep(350)
  await page.evaluate(`(async()=>{window.painter=await import('${base}scripts/campaign-paint.mjs')})()`)
  const dir='public/art/map/campaign'
  mkdirSync(dir,{recursive:true})
  const save=async(name,expr)=>{
    const bytes=Buffer.from(await page.evaluate('painter.'+expr),'base64')
    writeFileSync(dir+'/'+name+'.webp',bytes)
    console.log(name,bytes.length)
  }
  await save('relief','heights()')
  for(let r=0;r<4;r++)for(let c=0;c<6;c++)await save('t'+c+'-'+r,'tile('+c+','+r+')')
  writeFileSync(dir+'/manifest.json',JSON.stringify({w:6000,h:4212,cols:6,rows:4,ext:'webp',heightMap:'relief.webp',heightSize:[2000,1404]})+'\n')
  await page.close()
}finally{chrome?.close();await server.close()}
