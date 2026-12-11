// Medición de carga y fluidez en «móvil lento»: emulación 375×812 + CPU ralentizada 4× (como DevTools).
//   npm run build && npx vite preview --port 4173
//   node scripts/perf-check.mjs [--url http://localhost:4173/roma-aeterna/] [--cpu 4]
// Informa: bytes y peticiones de arranque, tiempo hasta el primer pintado y hasta poder jugar, y los fps de la escena 3D
// con y sin «Modo ahorro de batería». Los números dependen de la máquina: compáralos entre sí, no con otras máquinas.
import { emulate, launchChrome, openPage, sleep, waitFor } from './cdp.mjs'

const arg = (name, fallback) => { const i = process.argv.indexOf(`--${name}`); return i > 0 ? process.argv[i + 1] : fallback }
const url = arg('url', 'http://localhost:4173/roma-aeterna/')
const cpu = Number(arg('cpu', '4'))
const kb = n => `${(n / 1024).toFixed(0)} kB`

const chrome = await launchChrome()
try {
  const page = await openPage(chrome.port)
  await emulate(page, { width: 375, height: 812, dpr: 2 })
  await page.send('Emulation.setCPUThrottlingRate', { rate: cpu })
  await page.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 1.6 * 1024 * 1024 / 8, uploadThroughput: 750 * 1024 / 8 })
  await page.send('Network.setCacheDisabled', { cacheDisabled: true })
  const requests = new Map()
  page.on('Network.requestWillBeSent', e => requests.set(e.requestId, { url: e.request.url, bytes: 0 }))
  page.on('Network.loadingFinished', e => { const r = requests.get(e.requestId); if (r) r.bytes = e.encodedDataLength })
  const started = Date.now()
  await page.send('Page.navigate', { url })
  await page.evaluate(`localStorage.setItem('roma-aeterna:tutorial', 'done'); 0`).catch(() => {})
  await waitFor(page, `!!document.querySelector('.resource') && !document.getElementById('splash')`, 60000)
  const playable = Date.now() - started
  const timing = await page.evaluate(`(() => { const p = performance.getEntriesByType('paint'); const n = performance.getEntriesByType('navigation')[0]; return { fcp: Math.round(p.find(x => x.name === 'first-contentful-paint')?.startTime ?? -1), dcl: Math.round(n.domContentLoadedEventEnd), load: Math.round(n.loadEventEnd) } })()`)
  await waitFor(page, `!!document.querySelector('#scene canvas')`, 60000)
  const sceneReady = Date.now() - started
  await sleep(800)
  const boot = [...requests.values()]
  const js = boot.filter(r => /\.js(\?|$)/.test(r.url)), img = boot.filter(r => /\.(webp|png|jpg|svg)(\?|$)/.test(r.url))
  console.log(`Carga (CPU ${cpu}×, 3G rápida simulada, sin caché)`)
  console.log(`  primer pintado ${timing.fcp} ms · DOMContentLoaded ${timing.dcl} ms · evento load ${timing.load} ms`)
  console.log(`  interfaz jugable ${playable} ms · escena 3D lista ${sceneReady} ms`)
  console.log(`  ${boot.length} peticiones · JS ${kb(js.reduce((a, r) => a + r.bytes, 0))} en ${js.length} ficheros · imágenes ${kb(img.reduce((a, r) => a + r.bytes, 0))} en ${img.length}`)
  console.log(`  ficheros JS: ${js.map(r => `${r.url.split('/').pop()} ${kb(r.bytes)}`).join(', ')}`)

  // El visor cuenta sus fotogramas completos, incluidos los dos pases de renderizado.
  const fps = async (label, move) => {
    const start = await page.evaluate(`({ count: document.querySelector('#scene canvas')?.frameCount ?? 0, time: performance.now() })`)
    const mover = (async () => {
      if (!move) return
      await page.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: 120, y: 450, button: 'left', buttons: 1, clickCount: 1 })
      for (let i = 0; i < 24; i++) {
        await page.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 120 + (i % 5) * 11, y: 450, buttons: 1 })
        await sleep(120)
      }
      await page.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: 120, y: 450, button: 'left', buttons: 0, clickCount: 1 })
    })()
    await sleep(3000)
    const end = await page.evaluate(`({ count: document.querySelector('#scene canvas')?.frameCount ?? 0, time: performance.now() })`)
    await mover
    const calls = await page.evaluate(`document.querySelector('#scene canvas')?.dataset.drawCalls`)
    const fps = (end.count - start.count) / ((end.time - start.time) / 1000)
    console.log(`  ${label}: ${fps.toFixed(1)} dibujos/s de la escena · ${calls ?? '—'} draw calls/imagen`)
  }
  console.log('Fluidez de la escena 3D (parada y con la cámara en movimiento)')
  await fps('modo normal, quieto', false)
  await fps('modo normal, cámara en movimiento', true)
  await page.evaluate(`document.querySelector('.settings-button').click(); 0`)
  await sleep(500)
  await page.evaluate(`(() => { const box = document.querySelector('input[data-change=saver]'); box.checked = true; box.dispatchEvent(new Event('change', { bubbles: true })); document.querySelector('.close-button').click() })()`)
  await sleep(800)
  await fps('modo ahorro de batería, quieto', false)
  await fps('modo ahorro de batería, cámara en movimiento', true)
  await page.close()
} finally { chrome.close() }
