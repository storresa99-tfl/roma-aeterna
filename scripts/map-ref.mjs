#!/usr/bin/env node
/**
 * map-ref.mjs: escribe el SVG de referencia del mapa (colores planos, sin rótulos) con la misma caja y proyección que el juego.
 * Uso: node scripts/map-ref.mjs <salida.svg>    y rasterizarlo a 2048×round(H×2.048) con un canvas del navegador (qlmanage recorta los SVG no cuadrados).
 * Mapeo: el SVG mide 1000×H unidades (H en src/data/geo-proj.ts, mapSize); a 2048 px de ancho, px = unidad × 2.048.
 * lon/lat → unidad: projectUnits(lon, lat) de src/data/geo-proj.ts (cónica conforme de Lambert, paralelos 33° y 47°, origen 40° N 20° E).
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const geo = JSON.parse(fs.readFileSync(path.join(root, 'src/data/geo.ts'), 'utf8').replace(/^[\s\S]*?export const geo = /, '').replace(/ as const\s*$/, ''))
const h = +/h: (\d+)/.exec(fs.readFileSync(path.join(root, 'src/data/geo-proj.ts'), 'utf8'))[1]
const out = process.argv[2] ?? 'map-ref.svg'
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 ${h}" width="2048" height="${Math.round(h * 2.048)}">
<rect x="-5" y="-5" width="1010" height="${h + 10}" fill="#bcd9e8"/>
<path fill="#eee3c6" fill-rule="evenodd" d="${geo.land}"/>
<path fill="#8f8f8f" opacity=".9" d="${geo.ranges}"/>
<path fill="#bcd9e8" fill-rule="evenodd" d="${geo.lakes}"/>
<g fill="none" stroke="#2f7fc1" stroke-linecap="round" stroke-linejoin="round"><path stroke-width="1.5" d="${geo.rivers[0]}"/><path stroke-width="2.2" d="${geo.rivers[1]}"/><path stroke-width="3.2" d="${geo.rivers[2]}"/></g>
</svg>`
fs.writeFileSync(out, svg)
