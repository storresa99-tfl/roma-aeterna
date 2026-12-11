// Fulla de contactes de les icones de línia a 16/24/32 px (sense dependències).
//   node scripts/icon-sheet.mjs [carpeta-de-sortida]   → icons.html + icons.png (Chrome headless)
import { execFileSync } from 'node:child_process'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'

const out = resolve(process.argv[2] ?? 'docs/visual')
mkdirSync(out, { recursive: true })
const src = readFileSync('src/ui/icons.ts', 'utf8')
const block = src.slice(src.indexOf('const paths = {'), src.indexOf('} as const'))
const entries = [...block.matchAll(/^  (\w+): '(.*)',$/gm)].map(m => [m[1], m[2]])
const svg = (body, px) => `<svg width="${px}" height="${px}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`
const cell = ([id, body]) => `<div class="c"><div class="r">${svg(body, 16)}${svg(body, 24)}${svg(body, 32)}</div><small>${id}</small></div>`
const html = `<!doctype html><meta charset="utf-8"><style>body{margin:12px;font:11px system-ui;color:#a3262a;background:#fff}.g{display:grid;grid-template-columns:repeat(10,1fr);gap:6px}.c{border:1px solid #eee;padding:6px;text-align:center}.r{display:flex;gap:8px;justify-content:center;align-items:center;height:36px}small{color:#555}</style><div class="g">${entries.map(cell).join('')}</div>`
const file = join(out, 'icons.html')
writeFileSync(file, html)
const chrome = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const rows = Math.ceil(entries.length / 10)
execFileSync(chrome, ['--headless=new', '--disable-gpu', '--hide-scrollbars', `--window-size=1100,${rows * 74 + 40}`, '--force-device-scale-factor=2', `--screenshot=${join(out, 'icons.png')}`, `file://${file}`], { stdio: 'ignore' })
console.log(`${entries.length} icones → ${join(out, 'icons.png')}`)
