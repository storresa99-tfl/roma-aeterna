// Capturas de pantallas clave a 375×812 y 360×740 + comprobaciones automáticas de iconos y desbordes.
//   npm run build && npx vite preview --port 4173      (en otra terminal)
//   node scripts/visual-check.mjs [--url http://localhost:4173/roma-aeterna/] [--out docs/visual] [--only ciudad,mapa] [--sizes 375x812,360x740]
// Escribe docs/visual/<ancho>x<alto>/<pantalla>.jpg y docs/visual/report.json (y report.md). Código de salida 1 si hay fallos.
// Qué comparar a mano: docs/visual/README.md. No usa dependencias: ver scripts/cdp.mjs.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { emulate, launchChrome, openPage, sleep, waitFor } from './cdp.mjs'

const arg = (name, fallback) => { const i = process.argv.indexOf(`--${name}`); return i > 0 ? process.argv[i + 1] : fallback }
const url = arg('url', 'http://localhost:4173/roma-aeterna/')
const out = arg('out', 'docs/visual')
const only = arg('only', '')?.split(',').filter(Boolean)
const endingFile = arg('ending-save')
const endingSave = endingFile ? readFileSync(endingFile, 'utf8') : undefined
const provinceFile = arg('province-save')
const provinceSave = provinceFile ? readFileSync(provinceFile, 'utf8') : undefined
const councilFile = arg('council-save')
const councilSave = councilFile ? readFileSync(councilFile, 'utf8') : undefined
const wheatFile = arg('wheat-save')
const wheatSave = wheatFile ? readFileSync(wheatFile, 'utf8') : undefined
const sizes = arg('sizes', '375x812,360x740').split(',').map(v => { const [width, height] = v.split('x').map(Number); return { width, height } })
const viewports = sizes

/* Cada pantalla: cómo se llega (clics por selector) y qué debe aparecer. `tile` = baldosa del menú «Más». */
const openMap = '.nav-button[data-action="map"]'
const latium = '.map-svg [data-region="latium"]'
const battle = [openMap, latium, '.map-actions [data-action="map-attack"]', '[data-action="campaign-send"]']
const hold = '[data-action="battle-round"][data-value="hold"]'
const more = '.nav-button[data-action="more"]'
const screens = [
  { id: 'ciudad', steps: [] },
  { id: 'construir', steps: ['.nav-button[data-action="catalog"]'], ready: '.hq-list' },
  { id: 'consejo', steps: [more, '[data-action="council-open"]'], ready: '[data-page=council] .council' },
  { id: 'mas', steps: ['.nav-button[data-action="more"]'], ready: '.more-grid' },
  { id: 'colas', steps: ['.nav-button[data-action="catalog"]', '.hq-row [data-action="build"][data-value="quarry"]', '[data-action=queues]'], ready: '.queue-sheet' },
  { id: 'informes', steps: ['.report-fab'], ready: '[data-page=reports] :is(.reports,.news-calm)' },
  { id: 'ajustes', steps: ['.settings-button'], ready: '.settings-app' },
  { id: 'mapa', steps: ['.nav-button[data-action="map"]'], ready: '.map-svg', wait: 1200 },
  { id: 'region', steps: [openMap, latium, '.map-info-btn'], ready: '[data-page=region] .sheet-content > *' },
  { id: 'batalla', steps: battle, ready: '.war-scout' },
  { id: 'edificio', steps: ['.nav-button[data-action="overview"]', '.sheet-content [data-action="building"]'], ready: '[data-page=building] .sheet-content > *' },
  { id: 'ejercito', steps: ['.nav-button[data-action="army"]'], ready: '.sheet-content > *' },
  ...['academy', 'senate', 'diplomacy', 'trade', 'provinces', 'heroes', 'campaign', 'journal', 'slots', 'howto'].map(id =>
    ({ id: { academy: 'academia', senate: 'senado', diplomacy: 'diplomacia', trade: 'comercio', provinces: 'provincias', heroes: 'heroes', campaign: 'campana', journal: 'diario', slots: 'partidas', howto: 'como-se-juega' }[id],
       steps: ['.nav-button[data-action="more"]', `.more-grid .tile[data-action="${id}"]`], ready: '.sheet-content > *' })),
  { id: 'negociacion', steps: [more, '.more-grid [data-action="diplomacy"]', '.dlist [data-action="diplo-open"]',
    '.a-exchange[data-action="diplo-negotiate"]', '[data-action="diplo-preset"][data-value$="/trade"]',
    '[data-action="diplo-clause"][data-value$="/pay"]'], 
    ready: '.negotiation:has(.dip-chance):has(.presets) [data-action="diplo-negotiate-send"]' },
  { id: 'ruta', steps: [openMap, latium, '.map-info-btn', '[data-action="region-trade"]'], ready: '.trade-form' },
  { id: 'noticias', steps: ['[data-action="end"]'], ready: '[data-page=news] .sheet-content > *' },
  { id: 'resultado', steps: [...battle, hold, hold, hold], ready: '.war-result' },
  ...(councilSave ? [{ id: 'espia', save: councilSave, steps: [openMap, '.map-svg [data-region="veii"]', '.map-info-btn', '[data-action="region-spy"]'], ready: '[data-page=region] .sheet-content > *', expected:'Fuerza' }] : []),
  ...(provinceSave ? [{ id: 'gobierno', save: provinceSave, steps: [more, '.more-grid [data-action="provinces"]', '[data-action="civic-open"]'], ready: '[data-page=town] .council' }] : []),
  ...(provinceSave ? [{ id: 'provincia', save: provinceSave, steps: [more, '.more-grid [data-action="provinces"]'], ready: '.subject-card' }] : []),
  ...(wheatSave ? [{ id: 'trigo', save: wheatSave, steps: ['.resource[data-action="metric"][data-value="wheat"]'],
    ready: '[data-page=metric] .breakdown', expected: 'Cosecha potencial' }] : []),
  ...(councilSave ? [
    { id: 'asedio', save: councilSave, steps: [more, '[data-action="council-open"]', '[data-action="siege-open"]'], ready: '[data-action="siege-buy"]' },
    { id: 'lealtad', save: councilSave, steps: [more, '.more-grid [data-action="heroes"]', 'details.council summary'], ready: 'details[open] [data-action="council-honor"]' },
    { id: 'obras-locales', save: councilSave, steps: [more, '[data-action="council-open"]', '.council details:has([data-action="civic-group"]) summary'], ready: 'details[open] [data-action="civic-group"]' },
    { id: 'dificultad', save: councilSave, steps: [more, '[data-action="council-open"]', '.council details:has([data-action="council-level"]) summary', '[data-action="council-level"][data-value="3"]'], ready: 'details[open] [data-action="council-level"]', expected: 'Dificultad · Legendario' },
  ] : []),
  ...(endingSave ? [{ id: 'final', save: endingSave, steps: [], ready: '.ending' }] : []),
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
  if (root.querySelector('.sheet-scroll')?.scrollWidth > root.querySelector('.sheet-scroll')?.clientWidth + 1) problems.push('desborde horizontal del panel')
  for (const el of root.querySelectorAll('svg, img.pict')) {
    const r = el.getBoundingClientRect()
    if (!r.width || getComputedStyle(el).visibility === 'hidden') continue
    const css = getComputedStyle(el) // tamaño de diseño: sin el efecto de transform (p. ej. la pestaña activa crece un 8 %)
    const w = parseFloat(css.width), h = parseFloat(css.height)
    const where = `${el.parentElement?.tagName.toLowerCase()}.${[...(el.parentElement?.classList ?? [])].join('.')}`
    if (el.classList.contains('pict') || el.tagName === 'svg') {
      // Ilustraciones y gráficos (no son iconos): se saltan.
      const inArt = el.closest('.art, .art-frame, .hero, .portrait, .ptw, .map-svg, .event-art, .academy-banner, #scene, .tut-portrait, .map, .spark, .tspark, .rt-map > svg, [class*="-art"], [class*="hero"], [class*="banner"]')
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
  for (const el of root.querySelectorAll('button:not(:disabled), select, summary')) {
    if (el.closest('details:not([open])') && el.tagName !== 'SUMMARY') continue
    const css = getComputedStyle(el)
    if (!el.getClientRects().length || css.visibility === 'hidden') continue
    if (el.matches('button') && !el.innerText.trim() && !el.getAttribute('aria-label')) problems.push('botón sin nombre: '+el.dataset.action)
    const width = el.offsetWidth
    const height = el.offsetHeight
    if (width < 44 || height < 44)
      problems.push(`objetivo táctil ${width}×${height} en ${el.dataset.action ?? el.className ?? el.tagName.toLowerCase()}`)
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
    await page.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] })
    await page.send('Storage.clearDataForOrigin', { origin: new URL(url).origin, storageTypes: 'indexeddb,local_storage' })
    const folder = join(out, `${viewport.width}x${viewport.height}`)
    mkdirSync(folder, { recursive: true })
    await page.send('Page.addScriptToEvaluateOnNewDocument', { source: `try { localStorage.setItem('roma-aeterna:tutorial', 'done'); localStorage.setItem('roma-aeterna:tips', JSON.stringify(['campaign','region','battle','catalog','more','settings','map','army','journal','slots','academy','senate','diplomacy','trade','provinces','heroes','howto','news','building'])) } catch {}` })
    await page.send('Page.addScriptToEvaluateOnNewDocument', { source: `localStorage.setItem('roma-aeterna:tema','${arg('theme','light') === 'dark' ? 'dark' : 'light'}')` })
    await page.send('Page.navigate', { url })
    if (!await waitFor(page, `!!document.querySelector('.resource') && !document.getElementById('splash')`, 60000)) throw new Error(`La app no carga en ${url}`)
    const stopMotion = `(() => { const s = document.createElement('style'); s.textContent = '*,*::before,*::after{animation:none!important;transition:none!important;caret-color:transparent!important}'; document.head.append(s) })()`
    await page.evaluate(stopMotion)
    await sleep(1500)
    for (const screen of screens) {
      if (screen.save) {
        await page.evaluate(`localStorage.setItem('roma-aeterna:partida:3', ${JSON.stringify(screen.save)}); localStorage.setItem('roma-aeterna:ranura', '3'); 0`)
        await page.send('Page.navigate', { url })
        await waitFor(page, screen.id === 'final' ? `!!document.querySelector('.ending')`
          : `!!document.querySelector('.resource') && !document.getElementById('splash')`, 15000)
        await page.evaluate(stopMotion)
        if (screen.id !== 'final') await page.evaluate(`document.querySelector('.close-button')?.click(); 0`)
      } else {
        await page.evaluate(`document.querySelector('.close-button')?.click(); 0`)
      }
      await sleep(150)
      for (const selector of screen.steps) {
        const expression = `document.querySelector(${JSON.stringify(selector)})`
        await waitFor(page, `!!${expression}`, 4000)
        await page.evaluate(selector.startsWith('.map-svg ')
          ? `${expression}?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); 0`
          : `${expression}?.click(); 0`)
        await sleep(160)
      }
      if (screen.choice) {
        const [selector, value] = screen.choice
        await page.evaluate(`(() => {
          const field = document.querySelector(${JSON.stringify(selector)});
          if (!field) return;
          field.value = ${JSON.stringify(value)};
          field.dispatchEvent(new Event('change', { bubbles: true }));
          document.querySelector(${JSON.stringify(selector)})?.scrollIntoView({ block: 'center' });
        })()`)
      }
      const ready = screen.ready ? await waitFor(page, `!!document.querySelector(${JSON.stringify(screen.ready)})`, 6000) : true
      await sleep(screen.wait ?? 230)
      const problems = await page.evaluate(`(${audit.toString()})()`)
      if (!ready) problems.unshift(`no aparece ${screen.ready}`)
      if (screen.expected && !await page.evaluate(`document.body.innerText.includes(${JSON.stringify(screen.expected)})`))
        problems.unshift(`no aparece «${screen.expected}»`)
      const shot = await page.send('Page.captureScreenshot', { format: 'jpeg', quality: 72 })
      writeFileSync(join(folder, `${screen.id}.jpg`), Buffer.from(shot.data, 'base64'))
      failures += problems.length
      report.push({ viewport: `${viewport.width}x${viewport.height}`, screen: screen.id, problems })
      console.log(`${viewport.width}x${viewport.height} ${screen.id.padEnd(14)} ${problems.length ? '✗ ' + problems.join(' | ') : '✓'}`)
    }
    if (errors.length) { report.push({ viewport: `${viewport.width}x${viewport.height}`, screen: 'consola', problems: [...new Set(errors)].slice(0, 10) }); failures += errors.length; console.log('Errores de consola:', [...new Set(errors)].slice(0, 5)) }
    await page.evaluate(`localStorage.removeItem('roma-aeterna:partida:3'); localStorage.setItem('roma-aeterna:ranura', '1'); 0`)
    await page.close()
    await sleep(800)
  }
} finally { chrome.close() }

writeFileSync(join(out, 'report.json'), JSON.stringify(report, null, 2))
writeFileSync(join(out, 'report.md'), `# Informe visual (${new Date().toISOString().slice(0, 16).replace('T', ' ')} UTC)\n\n${url}\n\n| Viewport | Pantalla | Resultado |\n|---|---|---|\n${report.map(r => `| ${r.viewport} | ${r.screen} | ${r.problems.length ? r.problems.join('; ') : 'ok'} |`).join('\n')}\n`)
console.log(failures ? `\n${failures} problema(s). Detalle en ${join(out, 'report.md')}` : '\nSin problemas automáticos. Compara las capturas a mano (docs/visual/README.md).')
process.exit(failures ? 1 : 0)
