#!/usr/bin/env node
/**
 * map-tiles.mjs: parte la pintura de alta resolución del mapa en teselas (sin dependencias de npm; usa `sips` de macOS y,
 * si está instalado, `cwebp` para escribir WEBP; si no, las teselas salen en JPEG).
 *
 * Uso:
 *   node scripts/map-tiles.mjs [imagen] [--cols 4] [--rows 4] [--out public/art/map/world-hi] [--quality 80]
 * Por omisión: imagen = public/art/map/world-hi-src.(png|webp|jpg) (la pintura de 4096 px de ancho con el mismo encuadre que world.webp),
 * cuadrícula 4×4 → 16 teselas de 1024×719 px. Escribe `<out>/t<columna>-<fila>.webp` y `<out>/manifest.json`:
 *   { "w": 4096, "h": 2876, "cols": 4, "rows": 4, "ext": "webp" }
 * El mapa (src/ui/map-view.ts) lee el manifest; si no existe sigue usando world.webp. La caja es la misma (1000×702 unidades),
 * así que la tesela (c, r) cubre x ∈ [c/cols, (c+1)/cols]·1000 e y ∈ [r/rows, (r+1)/rows]·702.
 * Ojo: la imagen de entrada debe tener la misma proporción que 1000×702 (4096×2876 ≈ 1,4242; 2048×1438 es la de world.webp).
 */
import { execFileSync, spawnSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const args = process.argv.slice(2)
const flag = (name, fallback) => { const i = args.indexOf(`--${name}`); return i >= 0 ? args[i + 1] : fallback }
const positional = args.filter((a, i) => !a.startsWith('--') && !(i > 0 && args[i - 1].startsWith('--')))
const cols = +flag('cols', 4), rows = +flag('rows', 4), quality = +flag('quality', 80)
const out = path.resolve(root, flag('out', 'public/art/map/world-hi'))
const candidates = ['png', 'webp', 'jpg', 'jpeg'].map(ext => path.join(root, `public/art/map/world-hi-src.${ext}`))
const input = positional[0] ? path.resolve(positional[0]) : candidates.find(p => fs.existsSync(p))
if (!input || !fs.existsSync(input)) { console.error('No encuentro la imagen. Uso: node scripts/map-tiles.mjs <imagen 4096 px> [--cols 4] [--rows 4]'); process.exit(1) }

const sips = (...a) => execFileSync('sips', a, { encoding: 'utf8' })
const info = sips('-g', 'pixelWidth', '-g', 'pixelHeight', input)
const w = +/pixelWidth: (\d+)/.exec(info)[1], h = +/pixelHeight: (\d+)/.exec(info)[1]
const ratio = w / h
if (Math.abs(ratio - 1000 / 702) > 0.01) console.warn(`Aviso: la proporción ${ratio.toFixed(4)} no es la del mapa (${(1000 / 702).toFixed(4)}); las teselas no encajarán con world.webp.`)
const haveWebp = spawnSync('cwebp', ['-version']).status === 0
const ext = haveWebp ? 'webp' : 'jpg'
if (!haveWebp) console.warn('cwebp no está instalado: las teselas se escriben en JPEG (brew install webp para WEBP).')
fs.mkdirSync(out, { recursive: true })
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'map-tiles-'))
// sips no escribe WEBP: se convierte a PNG una vez (también sirve para que lea cualquier formato de entrada).
const base = path.join(tmp, 'base.png')
sips('-s', 'format', 'png', input, '--out', base)
// sips falla en silencio si el recorte toca el borde derecho/inferior y trata un desplazamiento 0 como «centrado» (la tesela t0-0 salía del centro del mapa):
// se añade 1 px de relleno por cada lado (sips lo reparte por igual) y todos los desplazamientos van +1, así ninguno es 0 ni llega al borde.
const padded = path.join(tmp, 'padded.png')
sips('--padToHeightWidth', String(h + 2), String(w + 2), '--padColor', 'FFFFFF', base, '--out', padded)
const tw = Math.floor(w / cols), th = Math.floor(h / rows)
for (let r = 0; r < rows; r++) {
  for (let c = 0; c < cols; c++) {
    const cw = c === cols - 1 ? w - tw * c : tw, ch = r === rows - 1 ? h - th * r : th
    const piece = path.join(tmp, `t${c}-${r}.png`)
    sips('--cropToHeightWidth', String(ch), String(cw), '--cropOffset', String(th * r + 1), String(tw * c + 1), padded, '--out', piece)
    const got = sips('-g', 'pixelWidth', '-g', 'pixelHeight', piece)
    if (+/pixelWidth: (\d+)/.exec(got)[1] !== cw || +/pixelHeight: (\d+)/.exec(got)[1] !== ch) throw new Error(`Tesela ${c}-${r} con tamaño inesperado: ${got.replace(/\s+/g, ' ')}`)
    const target = path.join(out, `t${c}-${r}.${ext}`)
    if (haveWebp) execFileSync('cwebp', ['-quiet', '-q', String(quality), piece, '-o', target])
    else sips('-s', 'format', 'jpeg', '-s', 'formatOptions', String(quality), piece, '--out', target)
    fs.rmSync(piece)
  }
}
fs.writeFileSync(path.join(out, 'manifest.json'), `${JSON.stringify({ w, h, cols, rows, ext })}\n`)
fs.rmSync(tmp, { recursive: true, force: true })
console.log(`${cols * rows} teselas ${ext} (${tw}×${th} px) en ${path.relative(root, out)}/ a partir de ${path.basename(input)} (${w}×${h})`)
