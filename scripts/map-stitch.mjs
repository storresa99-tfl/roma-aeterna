#!/usr/bin/env node
/**
 * Per defecte publica insets de 1152 × 864 sobre world.webp i conserva la quadrícula si ja existeix.
 * --refs prepara referències. --tiles conserva la via de mosaic global.
 * Instruccions, opcions i ordre de les làmines a docs/MAPA-ALTA-RESOLUCIO.md.
 */
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import http from 'node:http'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { launchChrome, openPage, waitFor } from './cdp.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const args = process.argv.slice(2)
const flag = (name, fallback) => { const i = args.indexOf(`--${name}`); return i >= 0 ? args[i + 1] : fallback }
const has = name => args.includes(`--${name}`)
const sheetsDir = path.resolve(root, flag('sheets', 'public/art/map/world-hi-sheets'))
const plan = JSON.parse(fs.readFileSync(path.resolve(root, flag('plan', 'scripts/map-sheets.json')), 'utf8'))
const width = +flag('width', 6144)
const feather = +flag('feather', 24)
const out = path.resolve(root, flag('out', 'public/art/map/world-hi-src.png'))
const base = path.join(root, 'public/art/map/world.webp')
const height = Math.round(width * plan.baseH / plan.baseW)
const exts = ['png', 'webp', 'jpg', 'jpeg']
const found = plan.sheets.map(s => ({ ...s, file: exts.map(e => path.join(sheetsDir, `${s.id}.${e}`)).find(fs.existsSync) })).filter(s => s.file)
const missing = plan.sheets.filter(s => !found.some(f => f.id === s.id)).map(s => s.id)
if (!fs.existsSync(base)) { console.error('Falta public/art/map/world.webp'); process.exit(1) }
const refsMode = has('refs')
const refsDir = path.resolve(root, refsMode && args[args.indexOf('--refs') + 1] && !args[args.indexOf('--refs') + 1].startsWith('--') ? args[args.indexOf('--refs') + 1] : path.join(sheetsDir, 'refs'))
if (!found.length && !refsMode) { console.error(`No hay ninguna lámina en ${path.relative(root, sheetsDir)} (esperaba <id>.png|webp|jpg; ids en scripts/map-sheets.json)`); process.exit(1) }

const mime = { png: 'image/png', webp: 'image/webp', jpg: 'image/jpeg', jpeg: 'image/jpeg' }
let result
const server = http.createServer((req, res) => {
  const u = new URL(req.url, 'http://x')
  if (u.pathname === '/page') { res.setHeader('content-type', 'text/html'); res.end('<!doctype html><meta charset=utf-8><body>'); return }
  if (u.pathname === '/base') { res.setHeader('content-type', 'image/webp'); res.end(fs.readFileSync(base)); return }
  if (u.pathname.startsWith('/sheet/')) {
    const s = found.find(f => f.id === decodeURIComponent(u.pathname.slice(7)))
    if (!s) { res.statusCode = 404; res.end(); return }
    res.setHeader('content-type', mime[path.extname(s.file).slice(1)] ?? 'application/octet-stream'); res.end(fs.readFileSync(s.file)); return
  }
  if (u.pathname.startsWith('/ref/') && req.method === 'POST') {
    const chunks = []
    req.on('data', c => chunks.push(c)).on('end', () => { fs.mkdirSync(refsDir, { recursive: true }); fs.writeFileSync(path.join(refsDir, `${path.basename(decodeURIComponent(u.pathname.slice(5)))}-ref.png`), Buffer.concat(chunks)); res.end('ok') })
    return
  }
  if (u.pathname === '/out' && req.method === 'POST') {
    const chunks = []
    req.on('data', c => chunks.push(c)).on('end', () => { result = Buffer.concat(chunks); res.end('ok') })
    return
  }
  res.statusCode = 404; res.end()
})
await new Promise(r => server.listen(0, '127.0.0.1', r))
const origin = `http://127.0.0.1:${server.address().port}`

/** Se ejecuta en la página: compone y sube el PNG. */
const compose = async ({ W, H, plan, sheets, feather, match, inset }) => {
  const load = async url => { const im = new Image(); im.src = url; await im.decode(); return im }
  const k = inset ? W / (sheets[0].box[2]-sheets[0].box[0]) : W / plan.baseW
  const canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H
  const ctx = canvas.getContext('2d'); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high'
  const baseImg = await load('/base')
  if (!inset) ctx.drawImage(baseImg, 0, 0, W, H)
  const report = []
  for (const s of sheets) {
    const [x0, y0, x1, y1] = s.box
    const bw = Math.round((x1 - x0) * k), bh = Math.round((y1 - y0) * k)
    const img = await load(`/sheet/${encodeURIComponent(s.id)}`)
    const layer = document.createElement('canvas'); layer.width = bw; layer.height = bh
    const lc = layer.getContext('2d', { willReadFrequently: true }); lc.imageSmoothingQuality = 'high'
    lc.drawImage(img, 0, 0, bw, bh)
    let gain = [1, 1, 1]
    if (match) {
      // brillo medio por canal en una versión pequeña de la lámina y de world.webp en la misma caja
      const small = (src, sx, sy, sw, sh) => { const c = document.createElement('canvas'); c.width = 96; c.height = Math.round(96 * sh / sw); const g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; g.drawImage(src, sx, sy, sw, sh, 0, 0, c.width, c.height); const d = g.getImageData(0, 0, c.width, c.height).data; const m = [0, 0, 0]; for (let i = 0; i < d.length; i += 4) { m[0] += d[i]; m[1] += d[i + 1]; m[2] += d[i + 2] } const n = d.length / 4; return m.map(v => v / n) }
      const a = small(layer, 0, 0, bw, bh), b = small(baseImg, x0, y0, x1 - x0, y1 - y0)
      gain = b.map((v, i) => Math.max(0.85, Math.min(1.18, v / Math.max(1, a[i]))))
      if (gain.some(g => Math.abs(g - 1) > 0.005)) {
        const d = lc.getImageData(0, 0, bw, bh)
        for (let i = 0; i < d.data.length; i += 4) { d.data[i] = Math.min(255, d.data[i] * gain[0]); d.data[i + 1] = Math.min(255, d.data[i + 1] * gain[1]); d.data[i + 2] = Math.min(255, d.data[i + 2] * gain[2]) }
        lc.putImageData(d, 0, 0)
      }
    }
    // Borde difuminado solo en los lados que no son el borde del mapa.
    const f = feather * k
    const edge = (x, y, X, Y) => { const g = lc.createLinearGradient(x, y, X, Y); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,1)'); lc.globalCompositeOperation = 'destination-in'; lc.fillStyle = g; lc.fillRect(0, 0, bw, bh); lc.globalCompositeOperation = 'source-over' }
    if (x0 > 0) edge(0, 0, f, 0)
    if (x1 < plan.baseW) edge(bw, 0, bw - f, 0)
    if (y0 > 0) edge(0, 0, 0, f)
    if (y1 < plan.baseH) edge(0, bh, 0, bh - f)
    if (inset && (img.naturalWidth !== bw || img.naturalHeight !== bh)) throw Error(s.id + ' requiere 1152 × 864')
    if (inset) ctx.drawImage(layer, 0, 0)
    else ctx.drawImage(layer, Math.round(x0 * k), Math.round(y0 * k))
    report.push({ id: s.id, size: [img.naturalWidth, img.naturalHeight], gain: gain.map(g => +g.toFixed(3)) })
  }
  const blob = await new Promise(r => canvas.toBlob(r, inset ? 'image/webp' : 'image/png', .91))
  await fetch('/out', { method: 'POST', body: blob })
  return report
}

/** Se ejecuta en la página: recorta de world.webp la plantilla de cada lámina y la sube. */
const makeRefs = async ({ plan, outW }) => {
  const im = new Image(); im.src = '/base'; await im.decode()
  for (const s of plan.sheets) {
    const [x0, y0, x1, y1] = s.box
    const c = document.createElement('canvas'); c.width = outW; c.height = Math.round(outW * (y1 - y0) / (x1 - x0))
    const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(im, x0, y0, x1 - x0, y1 - y0, 0, 0, c.width, c.height)
    await fetch(`/ref/${encodeURIComponent(s.id)}`, { method: 'POST', body: await new Promise(r => c.toBlob(r, 'image/png')) })
  }
  return plan.sheets.length
}

const chrome = await launchChrome()
try {
  if (refsMode) {
    const page = await openPage(chrome.port)
    await page.send('Page.navigate', { url: `${origin}/page` })
    await waitFor(page, `document.readyState === 'complete'`, 10000)
    const n = await page.evaluate(`(${makeRefs.toString()})(${JSON.stringify({ plan, outW: 1152 })})`)
    console.log(`${n} plantillas en ${path.relative(root, refsDir)}/`)
    chrome.close(); server.close(); process.exit(0)
  }
  const page = await openPage(chrome.port)
  await page.send('Page.navigate', { url: `${origin}/page` })
  await waitFor(page, `document.readyState === 'complete'`, 10000)
  if (has('insets') || (!has('tiles') && !has('out') && !has('width'))) {
    const dir = path.resolve(root,flag('dest','public/art/map/world-hi'))
    fs.mkdirSync(dir,{recursive:true})
    const dest = path.join(dir,'manifest.json')
    const grid = fs.existsSync(dest) ? JSON.parse(fs.readFileSync(dest,'utf8')) :
      { w:plan.baseW, h:plan.baseH, cols:1, rows:1, ext:'webp', baseOnly:true }
    const insets = []
    for (const {id,box} of found) {
      const file = id+'.webp'
      const payload = {W:1152,H:864,plan,sheets:[{id,box}],feather,match:!has('no-match'),inset:true}
      result = undefined
      await page.evaluate(`(${compose.toString()})(${JSON.stringify(payload)})`)
      if (!result?.length || result.toString('ascii',8,12)!=='WEBP') throw Error('Sin WebP para '+id)
      fs.writeFileSync(path.join(dir,file),result)
      insets.push({file,box,w:1152,h:864,minScale:1.55})
    }
    fs.writeFileSync(dest,JSON.stringify({...grid,insets},null,2)+'\n')
    console.log(insets.length+' detalles, faltan '+missing.length)
  } else {
  const payload = JSON.stringify({ W: width, H: height, plan, sheets: found.map(({ id, box }) => ({ id, box })), feather, match: !has('no-match') })
  const report = await page.evaluate(`(${compose.toString()})(${payload})`)
  if (!result?.length) throw new Error('No ha salido ninguna imagen')
  fs.mkdirSync(path.dirname(out), { recursive: true })
  fs.writeFileSync(out, result)
  fs.writeFileSync(`${out}.json`, `${JSON.stringify({ width, height, sheets: report, missing }, null, 2)}\n`)
  console.log(`${found.length}/${plan.sheets.length} láminas → ${path.relative(root, out)} (${width}×${height}, ${(result.length / 1048576).toFixed(1)} MB)${missing.length ? `; sin lámina (queda world.webp ampliada): ${missing.join(', ')}` : ''}`)
  }
} finally { chrome.close(); server.close() }
if (has('tiles') && !has('insets')) execFileSync('node', [path.join(root, 'scripts/map-tiles.mjs'), out, '--cols', '4', '--rows', '4'], { stdio: 'inherit' })
