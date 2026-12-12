// Auditoria de les set èpoques, al navegador de prova aïllat de cdp.mjs.
// node scripts/access-polit.mjs http://127.0.0.1:4173/roma-aeterna/
import { createServer } from 'vite'
import { emulate, launchChrome, openPage, sleep, waitFor } from './cdp.mjs'
const url = process.argv[2] ?? 'http://127.0.0.1:4173/roma-aeterna/'
const server = await createServer({ server: { middlewareMode:true, hmr:false, ws:false }, appType:'custom', optimizeDeps:{noDiscovery:true} })
const chrome = await launchChrome()
function audit() {
  const panel = document.querySelector('dialog[open]')
  const problems = []
  const ratios = []
  const rgb = color => color.match(/[.\d]+/g).map(Number)
  const luminance = c => c.slice(0,3).map(v => v/255).reduce((sum,v,i) =>
    sum + [.2126,.7152,.0722][i] * (v <= .04045 ? v/12.92 : ((v+.055)/1.055)**2.4),0)
  for(const node of panel.querySelectorAll('.event h3,.event p,.event-label,.event-detail,.event-effects span')) {
    if (node.closest(':disabled')) continue
    let base = node
    while (base && (rgb(getComputedStyle(base).backgroundColor)[3] ?? 1) < 1) base = base.parentElement
    if (!base) continue
    const a = luminance(rgb(getComputedStyle(node).color)), b = luminance(rgb(getComputedStyle(base).backgroundColor))
    const ratio = (Math.max(a,b)+.05)/(Math.min(a,b)+.05)
    ratios.push(ratio)
    if(ratio < 4.5) problems.push([node.className,ratio.toFixed(2)])
  }
  for(const el of panel.querySelectorAll('button:not(:disabled)')) {
    if(!el.getClientRects().length)continue
    if(el.offsetWidth<44 || el.offsetHeight<44 || !el.innerText.trim() && !el.ariaLabel)problems.push(el.dataset.action)
  }
  if(panel.querySelector('.sheet-scroll').scrollWidth>panel.querySelector('.sheet-scroll').clientWidth+1)problems.push('desbordament')
  if(document.activeElement.id!=='sheet-title')problems.push('focus')
  return {era:panel.querySelector('.event')?.dataset.era,checks:ratios.length,minimum:Math.min(...ratios).toFixed(2),problems}
}
try {
  await server.ssrLoadModule('/src/systems/index.ts')
  const { startGame } = await server.ssrLoadModule('/src/game/city.ts')
  const { encode,decode } = await server.ssrLoadModule('/src/game/save.ts')
  const { eras } = await server.ssrLoadModule('/src/data/rules.ts')
  const page = await openPage(chrome.port)
  await emulate(page,{width:360,height:740,dpr:1})
  await page.send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]})
  await page.send('Page.addScriptToEvaluateOnNewDocument',{source:"localStorage.setItem('roma-aeterna:tutorial','done');localStorage.setItem('roma-aeterna:tema','dark')"})
  await page.send('Page.navigate',{url})
  if (!await waitFor(page,"!!document.querySelector('.end-turn')",20000))throw Error('Inici')
  for(const [i,year] of eras.entries()) {
    const s = startGame(7)
    s.year = year
    s.systems.events.pending = [{id:'scandal',year,adapted:false,treasury:0}]
    const raw = encode(decode(encode(s)))
    await page.evaluate(`localStorage.setItem('roma-aeterna:partida:2',${JSON.stringify(raw)}); localStorage.setItem('roma-aeterna:ranura','2'); 0`)
    await page.send('Page.navigate',{url})
    await waitFor(page,"!!document.querySelector('.end-turn')&&!document.querySelector('#splash')",20000)
    await page.evaluate("document.documentElement.style.fontSize='130%';document.querySelector('.end-turn').click();0")
    await sleep(180)
    if (!await waitFor(page,"!!document.querySelector('dialog[open] .event')",3000)) throw Error('Falta el succés '+year)
    const result = await page.evaluate(`(${audit.toString()})()`)
    console.log(year,JSON.stringify(result))
    if (Number(result.era)!==i || !result.checks || result.problems.length)process.exitCode=1
  }
  await page.close()
} finally { chrome.close(); await server.close() }
