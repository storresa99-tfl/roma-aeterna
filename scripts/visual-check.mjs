// Capturas de pantallas clave a 375×812 y 360×740 + comprobaciones automáticas de iconos y desbordes.
//   npm run build && npx vite preview --port 4173      (en otra terminal)
//   node scripts/visual-check.mjs [--url http://localhost:4173/roma-aeterna/] [--out docs/visual] [--only ciudad,mapa] [--sizes 375x812,360x740]
// Escribe docs/visual/<ancho>x<alto>/<pantalla>.jpg y docs/visual/report.json (y report.md). Código de salida 1 si hay fallos.
// Qué comparar a mano: docs/visual/README.md. No usa dependencias: ver scripts/cdp.mjs.
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { emulate, launchChrome, openPage, sleep, waitFor } from './cdp.mjs'

const arg = (name, fallback) => { const i = process.argv.indexOf(`--${name}`); return i > 0 ? process.argv[i + 1] : fallback }
const url = arg('url', 'http://localhost:4173/roma-aeterna/')
const out = arg('out', 'docs/visual')
const only = arg('only', '')?.split(',').filter(Boolean)
const sizes = arg('sizes', '375x812,360x740').split(',').map(v => { const [width, height] = v.split('x').map(Number); return { width, height } })
const viewports = sizes

/* Cada pantalla: cómo se llega (clics por selector) y qué debe aparecer. `tile` = baldosa del menú «Más». */
const screens = [
  { id: 'ciudad', steps: [] },
  { id: 'construir', steps: ['.nav-button[data-action="catalog"]'], ready: '.catalog, .sheet-content *' },
  { id: 'mas', steps: ['.nav-button[data-action="more"]'], ready: '.more-grid' },
  { id: 'colas', steps: ['.queue-bar-button'], ready: '.queue-sheet' },
  { id: 'informes', steps: ['.report-fab'], ready: '[data-page=reports] :is(.reports,.news-calm)' },
  { id: 'ajustes', steps: ['.settings-button'], ready: '.settings-app' },
  { id: 'mapa', steps: ['.nav-button[data-action="map"]'], ready: '.map-svg', wait: 1200 },
  { id: 'ejercito', steps: ['.nav-button[data-action="army"]'], ready: '.sheet-content > *' },
  ...['academy', 'senate', 'diplomacy', 'trade', 'provinces', 'heroes', 'journal', 'slots', 'howto'].map(id =>
    ({ id: { academy: 'academia', senate: 'senado', diplomacy: 'diplomacia', trade: 'comercio', provinces: 'provincias', heroes: 'heroes', journal: 'diario', slots: 'partidas', howto: 'como-se-juega' }[id],
       steps: ['.nav-button[data-action="more"]', `.more-grid .tile[data-action="${id}"]`], ready: '.sheet-content > *' })),
].filter(s => !only?.length || only.includes(s.id))

/** Se ejecuta dentro de la página: devuelve la lista de problemas encontrados en lo que se ve ahora. */
const audit = () => {
  const problems = []
  const vw = innerWidth
  const text = document.body.innerText
  for (const bad of ['undefined', 'NaN', '[object Object]']) if (text.includes(bad)) problems.push(`texto: aparece «${bad}»`)
  if (document.documentElement.scrollWidth > vw + 1) problems.push(`desborde horizontal: documento ${document.documentElement.scrollWidth}px > ${vw}px`)
  const scale = new Set([14, 16, 20, 24, 32, 40, 48])
  const root = document.querySelector('dialog[open]') ?? document.querySelector('.game')
  for (const el of root.querySelectorAll('svg, img.pict')) {
    const r = el.getBoundingClientRect()
    if (!r.width || getComputedStyle(el).visibility === 'hidden') continue
    const css = getComputedStyle(el) // tamaño de diseño: sin el efecto de transform (p. ej. la pestaña activa crece un 8 %)
    const w = parseFloat(css.width), h = parseFloat(css.height)
    const where = `${el.parentElement?.tagName.toLowerCase()}.${[...(el.parentElement?.classList ?? [])].join('.')}`
    if (el.classList.contains('pict') || el.tagName === 'svg') {
      // Ilustraciones y gráficos (no son iconos): se saltan.
      const inArt = el.closest('.art, .art-frame, .hero, .portrait, .ptw, .map-svg, .event-art, .academy-banner, #scene, .tut-portrait, .map, .spark, .tspark, [class*="-art"], [class*="hero"], [class*="banner"]')
      if (!inArt && Math.abs(w - h) < 1 && !scale.has(Math.round(w))) problems.push(`icono fuera de escala (${w.toFixed(1)} px) en ${where}`)
      if (!inArt && Math.abs(w - h) >= 1) problems.push(`icono no cuadrado (${w.toFixed(1)}×${h.toFixed(1)}) en ${where}`)
    }
    if (r.right > vw + 0.5 || r.left < -0.5) problems.push(`icono fuera de pantalla en ${where} (${Math.round(r.left)}…${Math.round(r.right)})`)
    for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
      const cs = getComputedStyle(p)
      if (['auto', 'scroll'].includes(cs.overflowY)) break // lo que queda fuera de un contenedor con scroll no está recortado
      if (cs.overflow !== 'visible' && cs.overflowX !== 'visible') {
        const pr = p.getBoundingClientRect()
        if (r.left < pr.left - 1 || r.right > pr.right + 1 || r.top < pr.top - 1 || r.bottom > pr.bottom + 1) { problems.push(`icono recortado por ${p.tagName.toLowerCase()}.${[...p.classList].join('.')} (${where})`); break }
      }
    }
  }
  for (const img of root.querySelectorAll('img')) if (img.complete && img.naturalWidth === 0) problems.push(`imagen rota: ${img.getAttribute('src')}`)
  for (const el of root.querySelectorAll('button, .chip, .cost, .res, .tile')) {
    if (el.scrollWidth > el.clientWidth + 2 && getComputedStyle(el).overflow !== 'visible' && getComputedStyle(el).textOverflow !== 'ellipsis')
      problems.push(`texto recortado en ${el.tagName.toLowerCase()}.${[...el.classList].join('.')}`)
  }
  return [...new Set(problems)]
}

const chrome = await launchChrome()
const report = []
let failures = 0
try {
  for (const viewport of viewports) {
    const page = await openPage(chrome.port)
    const errors = []
    page.on('Runtime.exceptionThrown', e => errors.push(e.exceptionDetails.exception?.description ?? e.exceptionDetails.text))
    page.on('Runtime.consoleAPICalled', e => { if (e.type === 'error') errors.push(e.args.map(a => a.value ?? a.description).join(' ')) })
    await emulate(page, viewport)
    const folder = join(out, `${viewport.width}x${viewport.height}`)
    mkdirSync(folder, { recursive: true })
    await page.send('Page.navigate', { url })
    await waitFor(page, `location.origin.startsWith('http') && document.readyState === 'complete'`, 15000)
    await page.evaluate(`localStorage.setItem('roma-aeterna:tutorial', 'done'); localStorage.setItem('roma-aeterna:tips', JSON.stringify(['catalog','more','settings','map','army','journal','slots','academy','senate','diplomacy','trade','provinces','heroes','howto','news','building']))`)
    await page.send('Page.navigate', { url })
    if (!await waitFor(page, `!!document.querySelector('.resource') && !document.getElementById('splash')`, 60000)) throw new Error(`La app no carga en ${url}`)
    await page.evaluate(`(() => { const s = document.createElement('style'); s.textContent = '*,*::before,*::after{animation:none!important;transition:none!important;caret-color:transparent!important}'; document.head.append(s) })()`)
    await sleep(1500)
    for (const screen of screens) {
      await page.evaluate(`document.querySelector('.close-button')?.click(); 0`)
      await sleep(150)
      for (const selector of screen.steps) {
        await waitFor(page, `!!document.querySelector(${JSON.stringify(selector)})`, 4000)
        await page.evaluate(`document.querySelector(${JSON.stringify(selector)})?.click(); 0`)
        await sleep(350)
      }
      const ready = screen.ready ? await waitFor(page, `!!document.querySelector(${JSON.stringify(screen.ready)})`, 6000) : true
      await sleep(screen.wait ?? 500)
      const problems = await page.evaluate(`(${audit.toString()})()`)
      if (!ready) problems.unshift(`no aparece ${screen.ready}`)
      const shot = await page.send('Page.captureScreenshot', { format: 'jpeg', quality: 72 })
      writeFileSync(join(folder, `${screen.id}.jpg`), Buffer.from(shot.data, 'base64'))
      failures += problems.length
      report.push({ viewport: `${viewport.width}x${viewport.height}`, screen: screen.id, problems })
      console.log(`${viewport.width}x${viewport.height} ${screen.id.padEnd(14)} ${problems.length ? '✗ ' + problems.join(' | ') : '✓'}`)
    }
    if (errors.length) { report.push({ viewport: `${viewport.width}x${viewport.height}`, screen: 'consola', problems: [...new Set(errors)].slice(0, 10) }); failures += errors.length; console.log('Errores de consola:', [...new Set(errors)].slice(0, 5)) }
    await page.close()
    await sleep(800)
  }
} finally { chrome.close() }

writeFileSync(join(out, 'report.json'), JSON.stringify(report, null, 2))
writeFileSync(join(out, 'report.md'), `# Informe visual (${new Date().toISOString().slice(0, 16).replace('T', ' ')} UTC)\n\n${url}\n\n| Viewport | Pantalla | Resultado |\n|---|---|---|\n${report.map(r => `| ${r.viewport} | ${r.screen} | ${r.problems.length ? r.problems.join('; ') : 'ok'} |`).join('\n')}\n`)
console.log(failures ? `\n${failures} problema(s). Detalle en ${join(out, 'report.md')}` : '\nSin problemas automáticos. Compara las capturas a mano (docs/visual/README.md).')
process.exit(failures ? 1 : 0)
