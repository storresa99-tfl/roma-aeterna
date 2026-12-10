#!/usr/bin/env node
/**
 * build-geo.mjs: geografía del mapa de «Roma Aeterna» a partir de Natural Earth (dominio público, naturalearthdata.com).
 *
 * Fuentes (GeoJSON 1:50m, https://github.com/nvkelso/natural-earth-vector/tree/master/geojson):
 *   ne_50m_land.geojson, ne_50m_rivers_lake_centerlines.geojson, ne_50m_lakes.geojson, ne_50m_geography_regions_polys.geojson
 *
 * Regenerar (sin dependencias; los ficheros .geojson se dejan fuera del repositorio):
 *   node scripts/build-geo.mjs <carpeta con los .geojson>        (o NE_DIR=<carpeta> node scripts/build-geo.mjs)
 * Escribe:
 *   src/data/geo-proj.ts  proyección (cónica conforme de Lambert, paralelos 33° y 47°) y tamaño del lienzo
 *   src/data/geo.ts       costas, lagos, ríos, cordilleras, picos, árboles y olas como cadenas de trazado SVG
 * Los territorios de las regiones (src/data/geo-borders.ts) los genera scripts/build-borders.mjs (`node scripts/build-geo.mjs --borders`).
 *
 * Qué hace: recorta al mundo romano (≈ −12…52 lon, 23…58 lat), proyecta, simplifica (Douglas-Peucker) y
 * escribe trazados con coordenadas relativas a 0,1 unidades. Los picos, árboles, olas y puntos de desierto
 * se colocan aquí con una semilla fija (resultado reproducible), sobre una máscara de tierra rasterizada.
 * Ríos pequeños (Tíber, Arno, Guadalquivir) y cordilleras que Natural Earth no trae (Tauro, Pindo, Macizo Central,
 * Ródope, Sinaí) están dibujados a mano abajo, marcados como tales.
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
// `--borders`: solo regenera los territorios (src/data/geo-borders.ts) a partir de geo.ts y regions.ts; no necesita Natural Earth.
if (process.argv.includes('--borders')) { await import('./build-borders.mjs'); process.exit(0) }
const dir = process.argv[2] ?? process.env.NE_DIR
if (!dir) { console.error('Uso: node scripts/build-geo.mjs <carpeta con los GeoJSON de Natural Earth>'); process.exit(1) }
const load = name => JSON.parse(fs.readFileSync(path.join(dir, name), 'utf8'))

// ── Proyección: cónica conforme de Lambert ───────────────────────────────────
const D = Math.PI / 180
const P1 = 33 * D, P2 = 47 * D, P0 = 40 * D, L0 = 20 * D
const N = Math.log(Math.cos(P1) / Math.cos(P2)) / Math.log(Math.tan(Math.PI / 4 + P2 / 2) / Math.tan(Math.PI / 4 + P1 / 2))
const F = Math.cos(P1) * Math.tan(Math.PI / 4 + P1 / 2) ** N / N
const rho = p => F / Math.tan(Math.PI / 4 + p / 2) ** N
const RHO0 = rho(P0)
const raw = (lon, lat) => { const r = rho(lat * D), t = N * (lon * D - L0); return [r * Math.sin(t), -(RHO0 - r * Math.cos(t))] }
// Marco visible: anclas geográficas. Se recorta 8 unidades más allá para que no se vean los cortes.
const A = { w: raw(-13.5, 38), e: raw(50.5, 33), n: raw(-3, 58.4), s: raw(32, 24) }
const X0 = A.w[0], X1 = A.e[0], Y0 = A.n[1], Y1 = A.s[1]
const K = 1000 / (X1 - X0)
const W = 1000, H = Math.round((Y1 - Y0) * K)
const PAD = 8
const proj = (lon, lat) => { const [x, y] = raw(lon, lat); return [(x - X0) * K, (y - Y0) * K] }
const R = { x0: -PAD, y0: -PAD, x1: W + PAD, y1: H + PAD }

// ── Utilidades geométricas ───────────────────────────────────────────────────
const rng = (seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 })(20261210)
const hash = (x, y) => { let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296 }
const vnoise = (x, y) => { // ruido de valor suave
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf)
  return (hash(xi, yi) * (1 - u) + hash(xi + 1, yi) * u) * (1 - v) + (hash(xi, yi + 1) * (1 - u) + hash(xi + 1, yi + 1) * u) * v
}
function clipRing(ring, r) { // Sutherland-Hodgman contra el rectángulo
  const edges = [
    [p => p[0] >= r.x0, (a, b) => { const t = (r.x0 - a[0]) / (b[0] - a[0]); return [r.x0, a[1] + t * (b[1] - a[1])] }],
    [p => p[0] <= r.x1, (a, b) => { const t = (r.x1 - a[0]) / (b[0] - a[0]); return [r.x1, a[1] + t * (b[1] - a[1])] }],
    [p => p[1] >= r.y0, (a, b) => { const t = (r.y0 - a[1]) / (b[1] - a[1]); return [a[0] + t * (b[0] - a[0]), r.y0] }],
    [p => p[1] <= r.y1, (a, b) => { const t = (r.y1 - a[1]) / (b[1] - a[1]); return [a[0] + t * (b[0] - a[0]), r.y1] }],
  ]
  let out = ring
  for (const [inside, cut] of edges) {
    const input = out
    out = []
    for (let i = 0; i < input.length; i++) {
      const cur = input[i], prev = input[(i + input.length - 1) % input.length]
      if (inside(cur)) { if (!inside(prev)) out.push(cut(prev, cur)); out.push(cur) } else if (inside(prev)) out.push(cut(prev, cur))
    }
    if (!out.length) return []
  }
  return out
}
function clipLine(line, r) { // recorta una polilínea (Liang-Barsky por segmento); devuelve trozos
  const out = []
  let cur = []
  for (let i = 0; i + 1 < line.length; i++) {
    let [x0, y0] = line[i]; const [x1, y1] = line[i + 1]
    const dx = x1 - x0, dy = y1 - y0
    let t0 = 0, t1 = 1
    const test = (p, q) => { if (p === 0) return q >= 0; const t = q / p; if (p < 0) { if (t > t1) return false; if (t > t0) t0 = t } else { if (t < t0) return false; if (t < t1) t1 = t } return true }
    if (test(-dx, x0 - r.x0) && test(dx, r.x1 - x0) && test(-dy, y0 - r.y0) && test(dy, r.y1 - y0)) {
      const a = [x0 + t0 * dx, y0 + t0 * dy], b = [x0 + t1 * dx, y0 + t1 * dy]
      if (!cur.length || t0 > 0) { if (cur.length > 1) out.push(cur); cur = [a] }
      cur.push(b)
      if (t1 < 1) { out.push(cur); cur = [] }
    } else { if (cur.length > 1) out.push(cur); cur = [] }
  }
  if (cur.length > 1) out.push(cur)
  return out
}
function simplify(pts, eps, closed = false) { // Douglas-Peucker iterativo
  if (pts.length < 3) return pts
  const keep = new Uint8Array(pts.length)
  keep[0] = keep[pts.length - 1] = 1
  const stack = [[0, pts.length - 1]]
  while (stack.length) {
    const [a, b] = stack.pop()
    let md = 0, mi = -1
    const [ax, ay] = pts[a], [bx, by] = pts[b]
    const dx = bx - ax, dy = by - ay, len = Math.hypot(dx, dy) || 1e-9
    for (let i = a + 1; i < b; i++) {
      const d = Math.abs((pts[i][0] - ax) * dy - (pts[i][1] - ay) * dx) / len
      if (d > md) { md = d; mi = i }
    }
    if (md > eps) { keep[mi] = 1; stack.push([a, mi], [mi, b]) }
  }
  const out = pts.filter((_, i) => keep[i])
  return closed && out.length < 4 ? [] : out
}
function simplifyRing(ring, eps) { // anillo cerrado: se parte por el punto más lejano del primero
  let k = 1, md = 0
  for (let i = 1; i < ring.length; i++) { const d = Math.hypot(ring[i][0] - ring[0][0], ring[i][1] - ring[0][1]); if (d > md) { md = d; k = i } }
  const a = simplify(ring.slice(0, k + 1), eps), b = simplify(ring.slice(k).concat([ring[0]]), eps)
  const out = a.concat(b.slice(1, -1))
  return out.length >= 3 ? out : []
}
const area = ring => { let s = 0; for (let i = 0; i < ring.length; i++) { const [x0, y0] = ring[i], [x1, y1] = ring[(i + 1) % ring.length]; s += x0 * y1 - x1 * y0 } return s / 2 }
const bbox = pts => pts.reduce((b, [x, y]) => [Math.min(b[0], x), Math.min(b[1], y), Math.max(b[2], x), Math.max(b[3], y)], [1e9, 1e9, -1e9, -1e9])
const inRing = (ring, x, y) => { let c = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const [xi, yi] = ring[i], [xj, yj] = ring[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c } return c }
const distSeg = (px, py, [ax, ay], [bx, by]) => { const dx = bx - ax, dy = by - ay; const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(px - ax - t * dx, py - ay - t * dy) }
const distRing = (ring, x, y) => { let m = 1e9; for (let i = 0; i < ring.length; i++) m = Math.min(m, distSeg(x, y, ring[i], ring[(i + 1) % ring.length])); return m }

// ── Escritura de trazados (coordenadas relativas, décimas) ───────────────────
const tok = (n) => { const s = (n / 10).toString().replace(/^(-?)0\./, '$1.'); return s }
class PathW {
  constructor() { this.s = ''; this.cx = 0; this.cy = 0; this.last = '' }
  add(cmd, ...nums) { // nums en décimas enteras
    let out = cmd === this.last ? '' : cmd
    nums.forEach((n, i) => { const t = tok(n); out += (i === 0 && cmd === this.last || i > 0) && !t.startsWith('-') ? ' ' + t : t })
    this.s += out; this.last = cmd
  }
  moveAbs(x, y) { const X = Math.round(x * 10), Y = Math.round(y * 10); this.add('m', X - this.cx, Y - this.cy); this.cx = X; this.cy = Y; this.last = 'l' }
  lineAbs(x, y) { const X = Math.round(x * 10), Y = Math.round(y * 10); this.add('l', X - this.cx, Y - this.cy); this.cx = X; this.cy = Y }
  rel(cmd, ...tenths) { this.add(cmd, ...tenths) } // sin actualizar el cursor: usar solo para cierres con z
  close() { this.s += 'z'; this.last = 'z' }
}
const ringPath = (w, ring, close) => { w.moveAbs(ring[0][0], ring[0][1]); for (let i = 1; i < ring.length; i++) w.lineAbs(ring[i][0], ring[i][1]); if (close) { w.close() } }
// Tras 'z' el cursor vuelve al inicio del subtrazado: se corrige para que 'm' relativo siga siendo exacto.
function writeRings(rings, close = true) {
  const w = new PathW()
  let sx = 0, sy = 0
  for (const ring of rings) {
    const X = Math.round(ring[0][0] * 10), Y = Math.round(ring[0][1] * 10)
    w.add('m', X - w.cx, Y - w.cy); w.cx = X; w.cy = Y; w.last = 'l'; sx = X; sy = Y
    for (let i = 1; i < ring.length; i++) { const x = Math.round(ring[i][0] * 10), y = Math.round(ring[i][1] * 10); w.add('l', x - w.cx, y - w.cy); w.cx = x; w.cy = y }
    if (close) { w.close(); w.cx = sx; w.cy = sy }
    w.last = ''
    // tras z el siguiente comando debe ser m: se fuerza reescribiéndolo
    w.last = 'z'
  }
  return w.s
}
const writeLines = lines => writeRings(lines, false)

// ── Carga y proyección ───────────────────────────────────────────────────────
const lonLatBox = [-16, 18, 58, 64]
const near = coords => { const b = bbox(coords.flat(Infinity).reduce((a, v, i, arr) => (i % 2 ? a : (a.push([v, arr[i + 1]]), a)), [])); return !(b[2] < lonLatBox[0] || b[0] > lonLatBox[2] || b[3] < lonLatBox[1] || b[1] > lonLatBox[3]) }
const polysOf = g => g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : []
const linesOf = g => g.type === 'LineString' ? [g.coordinates] : g.type === 'MultiLineString' ? g.coordinates : []
const projRing = ring => { const pts = ring.map(([lo, la]) => proj(lo, la)); return pts.length > 1 && pts[0][0] === pts.at(-1)[0] && pts[0][1] === pts.at(-1)[1] ? pts.slice(0, -1) : pts }
function polygonRings(feature, eps, minArea) { // → anillos proyectados, recortados y simplificados
  const out = []
  for (const poly of polysOf(feature.geometry)) {
    if (!near(poly)) continue
    for (const ring of poly) {
      const clipped = clipRing(projRing(ring), R)
      if (clipped.length < 3) continue
      const s = simplifyRing(clipped, eps)
      if (s.length >= 3 && Math.abs(area(s)) >= minArea) out.push(s)
    }
  }
  return out
}
const landFeatures = load('ne_50m_land.geojson').features
const landRings = landFeatures.flatMap(f => polygonRings(f, 0.34, 1.2))
console.log('anillos de tierra', landRings.length, 'puntos', landRings.reduce((a, r) => a + r.length, 0))

// Máscara de tierra (1 celda = 1 unidad), relleno par-impar por líneas de barrido
const MW = W, MH = H
function rasterize(rings) {
  const m = new Uint8Array(MW * MH)
  const rows = Array.from({ length: MH }, () => [])
  for (const ring of rings) for (let i = 0; i < ring.length; i++) {
    const [x0, y0] = ring[i], [x1, y1] = ring[(i + 1) % ring.length]
    if (y0 === y1) continue
    const lo = Math.max(0, Math.ceil(Math.min(y0, y1) - 0.5)), hi = Math.min(MH - 1, Math.floor(Math.max(y0, y1) - 0.5))
    for (let y = lo; y <= hi; y++) rows[y].push(x0 + (y + 0.5 - y0) * (x1 - x0) / (y1 - y0))
  }
  rows.forEach((xs, y) => { xs.sort((a, b) => a - b); for (let i = 0; i + 1 < xs.length; i += 2) for (let x = Math.max(0, Math.ceil(xs[i] - 0.5)); x <= Math.min(MW - 1, Math.floor(xs[i + 1] - 0.5)); x++) m[y * MW + x] = 1 })
  return m
}
const landMask = rasterize(landRings)
const isLand = (x, y) => x >= 0 && y >= 0 && x < MW && y < MH && landMask[Math.floor(y) * MW + Math.floor(x)] === 1

// Lagos
const lakeKeep = new Set(['Lake Geneva', 'Bodensee', 'Lake Balaton', 'Dead Sea', 'Sea of Galilee', 'Lake Van', 'Lake Urmia', 'Lake Tuz', 'Lake Skadar', 'Lake Sevan', 'Lake Nasser', 'Lake Assal', 'Lough Neagh', 'Lake Habbaniyah', 'Lake Tharthar', 'Razzaza Lake', 'Syvash', 'Kremenchuk Reservoir', 'Lake Il\'Men\'', 'Lake Beloye', 'Lake Kubenskoye', 'Ozero Kubenskoye'])
const lakeRings = []
for (const f of load('ne_50m_lakes.geojson').features) {
  const rings = polygonRings(f, 0.3, 0.4)
  const big = rings.some(r => Math.abs(area(r)) > 14)
  if (big || lakeKeep.has(f.properties.name)) lakeRings.push(...rings.filter(r => Math.abs(area(r)) > 0.6))
}
const lakeMask = rasterize(lakeRings)
const isLake = (x, y) => x >= 0 && y >= 0 && x < MW && y < MH && lakeMask[Math.floor(y) * MW + Math.floor(x)] === 1
console.log('lagos', lakeRings.length)

// ── Ríos ─────────────────────────────────────────────────────────────────────
const riverNames = {
  'Rhône': 'Rhône', 'Rhein': 'Rhine', 'Rhine': 'Rhine', 'Rhin': 'Rhine', 'Danube': 'Danube', 'Donau': 'Danube', 'Dnipro': 'Dnieper', 'Dnepre': 'Dnieper',
  'Dniester': 'Dniester', 'Don': 'Don', 'Tajo': 'Tagus', 'Tejo': 'Tagus', 'Ebro': 'Ebro', 'Duero': 'Duero', 'Loire': 'Loire', 'Seine': 'Seine', 'Garonne': 'Garonne',
  'Thames': 'Thames', 'Nile': 'Nile', 'Damietta Branch': 'Nile', 'Rosetta Branch': 'Nile', 'Al Furat': 'Euphrates', 'Firat': 'Euphrates', 'Euphrates': 'Euphrates',
  'Tigris': 'Tigris', 'Dicle': 'Tigris', 'Shatt al Arab': 'Tigris', 'Elbe': 'Elbe', 'Oder': 'Oder', 'Vistula': 'Vistula', 'Po': 'Po', 'Jordan': 'Jordan',
  'Drava': 'Drava', 'Tisza': 'Tisza', 'Tisa': 'Tisza', 'Volga': 'Volga', 'Waal': 'Rhine', 'Nederrijn': 'Rhine', 'Lek': 'Rhine',
}
// Ríos dibujados a mano (Natural Earth 1:50m no trae el Tíber, el Arno ni el Guadalquivir): lon, lat de fuente a desembocadura.
const handRivers = {
  Tiber: [[12.07, 43.80], [12.14, 43.57], [12.23, 43.46], [12.33, 43.25], [12.43, 43.03], [12.39, 42.78], [12.42, 42.55], [12.50, 42.30], [12.55, 42.12], [12.50, 41.95], [12.47, 41.89], [12.44, 41.80], [12.30, 41.76], [12.24, 41.73]],
  Arno: [[11.70, 43.80], [11.80, 43.62], [11.88, 43.50], [11.70, 43.62], [11.45, 43.70], [11.25, 43.77], [10.95, 43.72], [10.75, 43.70], [10.40, 43.68], [10.28, 43.68]],
  Guadalquivir: [[-2.9, 37.9], [-3.4, 38.0], [-4.0, 37.9], [-4.8, 37.9], [-5.5, 37.5], [-6.0, 37.3], [-6.3, 36.8]],
}
const coastPts = landRings.flat()
const coastDist = (x, y) => { let m = 1e9; for (const [cx, cy] of coastPts) { const d = (cx - x) ** 2 + (cy - y) ** 2; if (d < m) m = d } return Math.sqrt(m) }
const riverGroups = {}
for (const f of load('ne_50m_rivers_lake_centerlines.geojson').features) {
  const g = riverNames[f.properties.name]
  if (!g) continue
  for (const l of linesOf(f.geometry)) (riverGroups[g] ??= []).push(l.map(([lo, la]) => proj(lo, la)))
}
for (const [n, pts] of Object.entries(handRivers)) riverGroups[n] = [pts.map(([lo, la]) => proj(lo, la))]
function chain(lines) { // une trozos por extremos próximos en cadenas; cada cadena es una polilínea
  const rest = lines.map(l => l.slice())
  const chains = []
  while (rest.length) {
    let c = rest.pop()
    for (let moved = true; moved;) {
      moved = false
      for (let i = 0; i < rest.length; i++) {
        const l = rest[i], d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1])
        if (d(c.at(-1), l[0]) < 1.5) { c = c.concat(l); rest.splice(i, 1); moved = true; break }
        if (d(c.at(-1), l.at(-1)) < 1.5) { c = c.concat(l.slice().reverse()); rest.splice(i, 1); moved = true; break }
        if (d(c[0], l.at(-1)) < 1.5) { c = l.concat(c); rest.splice(i, 1); moved = true; break }
        if (d(c[0], l[0]) < 1.5) { c = l.slice().reverse().concat(c); rest.splice(i, 1); moved = true; break }
      }
    }
    chains.push(c)
  }
  return chains
}
const riverCls = [[], [], []] // fino (nacimiento), medio, grueso (desembocadura)
const fertile = [] // franja verde: Nilo, Tigris, Éufrates
const cut = (pts, a, b) => { // tramo entre fracciones a..b de la longitud
  const seg = []; let tot = 0
  for (let i = 1; i < pts.length; i++) { seg.push(Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); tot += seg[i - 1] }
  const out = []; let acc = 0
  for (let i = 0; i < pts.length - 1; i++) {
    const s0 = acc / tot, s1 = (acc + seg[i]) / tot
    if (s1 >= a && s0 <= b) { if (!out.length) { const t = Math.max(0, (a - s0) / (s1 - s0 || 1)); out.push([pts[i][0] + t * (pts[i + 1][0] - pts[i][0]), pts[i][1] + t * (pts[i + 1][1] - pts[i][1])]) } const t = Math.min(1, (b - s0) / (s1 - s0 || 1)); out.push([pts[i][0] + t * (pts[i + 1][0] - pts[i][0]), pts[i][1] + t * (pts[i + 1][1] - pts[i][1])]) }
    acc += seg[i]
  }
  return out
}
const riverReport = []
for (const [name, lines] of Object.entries(riverGroups)) {
  const chains = chain(lines)
  for (let c of chains) {
    const clipped = clipLine(c, R)
    if (!clipped.length) continue
    c = clipped.sort((a, b) => b.length - a.length)[0]
    if (coastDist(...c[0]) < coastDist(...c.at(-1))) c = c.reverse() // la fuente es el extremo más lejano de la costa
    c = simplify(c, 0.35)
    const len = c.reduce((a, p, i) => i ? a + Math.hypot(p[0] - c[i - 1][0], p[1] - c[i - 1][1]) : 0, 0)
    if (len < 12) continue
    const trib = ['Drava', 'Tisza', 'Jordan', 'Arno', 'Garonne', 'Duero', 'Dniester', 'Elbe', 'Oder', 'Seine'].includes(name) || len < 60
    const cuts = trib ? [[0, 0.7], [0.7, 1]] : [[0, 0.3], [0.3, 0.65], [0.65, 1]]
    cuts.forEach(([a, b], i) => { const t = cut(c, Math.max(0, a - 0.01), b); if (t.length > 1) riverCls[trib ? i === 0 ? 0 : 1 : i].push(t) })
    if (['Nile', 'Tigris', 'Euphrates'].includes(name)) fertile.push(c)
    riverReport.push(`${name}:${Math.round(len)}`)
  }
}
console.log('ríos', riverReport.join(' '))

// ── Regiones físicas: cordilleras, desiertos, deltas ─────────────────────────
const regionFeatures = load('ne_50m_geography_regions_polys.geojson').features
const rangeNames = new Set(['Alps', 'Pyrenees', 'Appennino Ligure', 'Carpathian Mountains', 'Balkan Mountains', 'Dinaric Alps', 'Cantabrian Mountains', 'Sierra Nevada', 'Sierra Morena',
  'Atlas Mountains', 'Saharan Atlas', 'High Atlas', 'Anti-Atlas', 'Caucasus Mountains', 'Lesser Caucasus', 'Pontic Mountains', 'Zagros Mountains', 'Kuhrud Mountains', 'Elburz Mountains', 'Hejaz Mountains', 'Asir Mountains'])
const named = f => f.properties.NAME_EN || f.properties.NAME
const ranges = []
for (const f of regionFeatures) {
  if (f.properties.FEATURECLA !== 'Range/mtn') continue
  if (!rangeNames.has(named(f)) && !rangeNames.has(f.properties.NAME) && !/APPENNINI/i.test(f.properties.NAME)) continue
  const rings = polygonRings(f, 0.5, 4)
  rings.forEach(r => ranges.push({ name: named(f), ring: r, wide: true }))
}
// Cordilleras a mano (eje en lon, lat y semianchura en unidades): Natural Earth no las trae.
const spines = [
  ['Taurus', 3.6, [[28.3, 37.0], [30.0, 36.9], [31.8, 36.9], [33.4, 36.6], [34.8, 37.2], [36.6, 37.6], [38.3, 38.0], [40.5, 38.2], [42.6, 38.1]]],
  ['Anti-Taurus', 2.4, [[35.8, 38.3], [37.2, 38.9], [38.8, 39.3]]],
  ['Pindus', 2.3, [[20.6, 41.0], [21.0, 40.2], [21.2, 39.4], [21.6, 38.7], [22.2, 38.3]]],
  ['Rhodope', 2.3, [[23.5, 42.3], [24.6, 41.9], [25.6, 41.6]]],
  ['Massif Central', 3.0, [[2.0, 45.8], [2.8, 45.0], [3.3, 44.3], [3.6, 43.8]]],
  ['Jura-Vosges', 2.0, [[5.8, 46.8], [6.6, 47.1], [7.2, 47.7], [7.1, 48.4]]],
  ['Sinai', 2.2, [[33.4, 28.9], [34.0, 28.6], [34.4, 28.1]]],
  ['Lebanon', 1.7, [[35.6, 34.4], [36.2, 33.5], [35.8, 33.0]]],
]
for (const [name, half, pts] of spines) {
  const p = pts.map(([lo, la]) => proj(lo, la))
  const left = [], right = []
  for (let i = 0; i < p.length; i++) {
    const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)]
    const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1
    const w = half * (i === 0 || i === p.length - 1 ? 0.55 : 1)
    left.push([p[i][0] - dy / l * w, p[i][1] + dx / l * w]); right.push([p[i][0] + dy / l * w, p[i][1] - dx / l * w])
  }
  ranges.push({ name, ring: left.concat(right.reverse()), wide: false })
}
console.log('cordilleras', ranges.map(r => r.name).join(', '))
const rangeMask = rasterize(ranges.map(r => r.ring))
const inRange = (x, y) => x >= 0 && y >= 0 && x < MW && y < MH && rangeMask[Math.floor(y) * MW + Math.floor(x)] === 1

const desertRings = regionFeatures.filter(f => f.properties.FEATURECLA === 'Desert' && ['Sahara', 'Western Desert', 'Libyan Desert', 'Syrian Desert', 'Nubian Desert', 'Grand Erg Oriental', 'Rub\' al Khali', 'Calanshio Sand Sea'].includes(named(f))).flatMap(f => polygonRings(f, 0.8, 30))
const deltaRings = regionFeatures.filter(f => f.properties.FEATURECLA === 'Delta' && ['Nile Delta', 'Danube Delta'].includes(named(f))).flatMap(f => polygonRings(f, 0.3, 3))
const desertMask = rasterize(desertRings)
const inDesert = (x, y) => x >= 0 && y >= 0 && x < MW && y < MH && desertMask[Math.floor(y) * MW + Math.floor(x)] === 1

// ── Picos de montaña ─────────────────────────────────────────────────────────
const peakPath = (list) => { // list de [x, y, s]
  list.sort((a, b) => a[1] - b[1])
  const w = new PathW()
  for (const [x, y, s] of list) {
    w.moveAbs(x - s, y + 0.55 * s)
    const q = v => Math.round(v * 10)
    // contorno abierto: pie izquierdo → cima → pie derecho (el relleno cierra la base)
    w.add('l', q(s * 0.85), q(-1.15 * s), q(s * 0.15), q(0.25 * s), q(s), q(0.9 * s))
    w.cx += q(s * 0.85) + q(s * 0.15) + q(s); w.cy += q(-1.15 * s) + q(0.25 * s) + q(0.9 * s)
    // rayas de sombra sobre la ladera derecha
    for (const t of [0.45]) {
      const sx = x + t * s * 0.9, sy = y - 0.6 * s + t * 1.15 * s
      w.moveAbs(sx, sy)
      w.add('l', q(-0.3 * s), q(Math.min(0.5 * s, y + 0.55 * s - sy)))
      w.cx += q(-0.3 * s); w.cy += q(Math.min(0.5 * s, y + 0.55 * s - sy))
    }
  }
  return w.s
}
const peaks1 = [], peaks2 = []
for (const rg of ranges) {
  const [x0, y0, x1, y1] = bbox(rg.ring)
  const sp = rg.wide ? 7.4 : 6.4
  for (let y = y0; y <= y1; y += sp * 0.62) {
    const row = Math.round((y - y0) / (sp * 0.62))
    for (let x = x0 + (row % 2 ? sp / 2 : 0); x <= x1; x += sp) {
      const px = x + (rng() - 0.5) * sp * 0.7, py = y + (rng() - 0.5) * sp * 0.5
      if (px < 2 || py < 2 || px > W - 2 || py > H - 2) continue
      if (!inRing(rg.ring, px, py) || !isLand(px, py) || isLake(px, py)) continue
      const d = distRing(rg.ring, px, py)
      if (d < 1.2) continue
      const s = Math.min(4.6, 2.1 + d * 0.3 + rng() * 0.6)
      ;(d > 3.4 && rng() < 0.55 || s > 3.9 ? peaks1 : peaks2).push([px, py, s])
    }
  }
}
console.log('picos', peaks1.length, peaks2.length)

// ── Bosques ──────────────────────────────────────────────────────────────────
// Zonas plausibles (lon, lat; tipo: d caducifolio, c conífera, m mixto) y densidad 0–1.
const forests = [
  ['m', 0.8, [[6.5, 49.5], [8.5, 50.8], [11, 51.2], [14, 51], [15, 50], [12.5, 48.8], [9, 48], [7.5, 48.2]]], // Selva Hercinia
  ['d', 0.7, [[8.5, 52.2], [12, 53.5], [16, 53.8], [19, 54], [22, 53.5], [23, 52], [19, 51], [14, 51.6], [10, 51.7]]], // Germania septentrional y Polonia
  ['d', 0.9, [[3, 49], [5, 50.8], [7, 50.2], [6, 49]]], // Ardenas
  ['d', 0.7, [[-1, 47.3], [2, 48.5], [3.5, 47.2], [2, 46.2], [-0.5, 46.4]]], // Galia central
  ['d', 0.7, [[-4.5, 48], [-1.5, 48.5], [-1.2, 47.7], [-3, 47.4]]], // Armórica
  ['c', 0.9, [[-1.3, 45.8], [-0.8, 44], [-1.3, 43.6], [-1.4, 44.8]]], // Landas
  ['d', 0.6, [[-0.2, 51.3], [1.1, 51.2], [0.5, 50.9]]], // Weald
  ['d', 0.6, [[-2.6, 53], [-0.5, 52.8], [-1.2, 51.8], [-2.4, 52]]], // Midlands
  ['c', 0.7, [[-5.2, 57.4], [-3.5, 57.5], [-3, 56.6], [-4.8, 56.4]]], // Caledonia
  ['m', 0.9, [[22.8, 45.5], [24.5, 47.5], [27, 47.2], [26, 45.3], [24, 44.8]]], // Dacia
  ['m', 0.8, [[26, 46], [28.5, 47.4], [28.3, 48.4], [26, 48]]], // Moldavia
  ['d', 0.7, [[16.5, 45.3], [18.8, 45.8], [18.6, 47.3], [17, 47.5]]], // Panonia
  ['d', 0.6, [[20, 43.5], [21.8, 44.5], [21, 43.2]]], // Šumadija
  ['d', 0.6, [[24, 42.5], [26, 42.8], [27.5, 42], [25.5, 41.7]]], // Tracia
  ['c', 0.7, [[16.1, 39.0], [16.8, 39.5], [16.7, 38.9]]], // Sila
  ['d', 0.5, [[9, 45.3], [12, 45.1], [11.8, 44.7], [9, 44.9]]], // llanura del Po
  ['d', 0.5, [[10.5, 43.6], [11.8, 43.2], [11.3, 42.5], [10.6, 42.7]]], // Etruria
  ['m', 0.8, [[23, 52], [30, 54], [36, 55.5], [40, 54], [36, 52], [30, 51]]], // Sarmatia
  ['c', 0.8, [[24, 56.5], [30, 57.8], [36, 57.6], [34, 56]]], // Bosque báltico-ruso
  ['c', 0.7, [[18, 54.5], [23, 56], [26, 57.5], [22, 55]]], // Prusia y Livonia
  ['d', 0.8, [[40, 41.2], [43, 41.8], [42.5, 42.7], [40.2, 42.5]]], // Cólquide
  ['c', 0.7, [[32, 41.1], [36, 41.4], [35.5, 40.6], [32.5, 40.5]]], // Paflagonia
  ['c', 0.7, [[29.8, 37.0], [34, 37.3], [32.5, 37.8]]], // Tauro
  ['c', 1, [[35.6, 34.3], [36.2, 34.6], [36, 33.9]]], // Cedros del Líbano
  ['c', 0.7, [[-5.8, 33.2], [-3.5, 33.8], [-2, 34.5], [-3.5, 35.2], [-5.2, 34.8]]], // Atlas medio y Rif
  ['d', 0.6, [[4, 36.6], [6.6, 36.9], [6, 36.2], [4.2, 36.1]]], // Cabilia
  ['d', 0.7, [[-8, 43.1], [-4, 43.3], [-4, 42.7], [-7.5, 42.6]]], // Cantabria y Galicia
  ['d', 0.5, [[-1.5, 42.95], [1, 42.8], [1, 42.3]]], // Pirineos
  ['d', 0.5, [[-6, 38.6], [-3, 38.6], [-3.2, 38.1], [-5.8, 38]]], // Sierra Morena
]
const treesD = [], treesC = []
for (const [kind, dens, poly] of forests) {
  const ring = poly.map(([lo, la]) => proj(lo, la))
  const [x0, y0, x1, y1] = bbox(ring)
  const sp = 4.3
  for (let y = y0; y <= y1; y += sp * 0.8) for (let x = x0; x <= x1; x += sp) {
    const px = x + (rng() - 0.5) * sp * 0.9, py = y + (rng() - 0.5) * sp * 0.9
    if (!inRing(ring, px, py) || !isLand(px, py) || isLake(px, py) || inRange(px, py)) continue
    const edge = Math.min(1, distRing(ring, px, py) / 6)
    if (vnoise(px / 9, py / 9) * 0.65 + rng() * 0.35 + (edge - 1) * 0.35 > 1 - dens * 0.62 - 0.12 === false) continue
    const conifer = kind === 'c' || kind === 'm' && rng() < 0.45
    ;(conifer ? treesC : treesD).push([px, py])
  }
}
const treePaths = () => {
  treesD.sort((a, b) => a[1] - b[1]); treesC.sort((a, b) => a[1] - b[1])
  const d = new PathW()
  for (const [x, y] of treesD) { const r = 1.5 + hash(x * 7, y * 3) * 0.7; d.moveAbs(x - r, y); d.add('a', Math.round(r * 10), Math.round(r * 10), 0, 1, 0, Math.round(r * 20), 0); d.add('a', Math.round(r * 10), Math.round(r * 10), 0, 1, 0, Math.round(-r * 20), 0) ; d.cx = Math.round((x - r) * 10) }
  const c = new PathW()
  for (const [x, y] of treesC) { const h = 3.4 + hash(x * 5, y * 11) * 1.4; c.moveAbs(x, y - h / 2); c.add('l', Math.round(-h * 3.2), Math.round(h * 10)); c.add('h', Math.round(h * 6.4)); c.cx += Math.round(-h * 3.2) + Math.round(h * 6.4); c.cy += Math.round(h * 10); c.add('z'); c.cx = Math.round(x * 10); c.cy = Math.round((y - h / 2) * 10) }
  return [d.s, c.s]
}

// ── Olas junto a la costa y puntos de desierto ───────────────────────────────
const waves = []
for (const ring of landRings) {
  let per = 0
  for (let i = 0; i < ring.length; i++) per += Math.hypot(ring[(i + 1) % ring.length][0] - ring[i][0], ring[(i + 1) % ring.length][1] - ring[i][1])
  if (per < 45) continue
  let carry = rng() * 12
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length]
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]); if (!len) continue
    const nx = -(b[1] - a[1]) / len, ny = (b[0] - a[0]) / len
    for (let t = carry; t < len; t += 13 + rng() * 9) {
      const px = a[0] + (b[0] - a[0]) * t / len, py = a[1] + (b[1] - a[1]) * t / len
      for (const off of [6.5 + rng() * 2, 12.5 + rng() * 3]) for (const sg of [1, -1]) {
        const qx = px + nx * off * sg, qy = py + ny * off * sg
        if (qx < 6 || qy < 6 || qx > W - 6 || qy > H - 6) continue
        if ([[0, 0], [3, 0], [-3, 0], [0, 2.5], [0, -2.5]].some(([dx, dy]) => isLand(qx + dx, qy + dy))) continue
        if (rng() < (off < 9 ? 0.3 : 0.16)) waves.push([qx, qy])
      }
    }
    carry = ((carry + (len % 1)) % 1)
  }
}
const wavePath = (() => { const w = new PathW(); for (const [x, y] of waves) { w.moveAbs(x - 2.4, y); w.add('q', 8, -11, 16, 0); w.add('t', 16, 0); w.cx += 32; w.last = 'l' } return w.s })()
const dots = []
for (let y = 0; y < H; y += 5) for (let x = 0; x < W; x += 5) {
  const px = x + rng() * 5, py = y + rng() * 5
  if (isLand(px, py) && inDesert(px, py) && !isLake(px, py) && !inRange(px, py) && rng() < 0.22) dots.push([px, py])
}
const dotPath = (() => { const w = new PathW(); for (const [x, y] of dots) { w.moveAbs(x, y); w.add('h', 1); w.cx += 1; w.last = 'l' } return w.s })()

// ── Salida ───────────────────────────────────────────────────────────────────
const [treesDPath, treesCPath] = treePaths()
const out = {
  land: writeRings(landRings),
  lakes: writeRings(lakeRings),
  rivers: riverCls.map(writeLines),
  fertile: writeLines(fertile),
  ranges: writeRings(ranges.map(r => r.ring)),
  deserts: writeRings(desertRings),
  deltas: writeRings(deltaRings),
  desertDots: dotPath,
  peaks1: peakPath(peaks1),
  peaks2: peakPath(peaks2),
  treesD: treesDPath,
  treesC: treesCPath,
  waves: wavePath,
}
const sizes = Object.entries(out).map(([k, v]) => [k, Array.isArray(v) ? v.reduce((a, s) => a + s.length, 0) : v.length])
const total = sizes.reduce((a, [, n]) => a + n, 0)
console.log(sizes.map(([k, n]) => `${k}=${(n / 1024).toFixed(1)}K`).join(' '), `TOTAL ${(total / 1024).toFixed(1)} KB`, `lienzo ${W}x${H}`)

const header = '// GENERADO por scripts/build-geo.mjs a partir de Natural Earth (dominio público). No editar a mano.\n'
fs.writeFileSync(path.join(root, 'src/data/geo.ts'), `${header}// Trazados SVG en unidades del lienzo (${W}×${H}), coordenadas relativas a 0,1.\nexport const geo = ${JSON.stringify(out)} as const\n`)
const f = n => +n.toPrecision(10)
fs.writeFileSync(path.join(root, 'src/data/geo-proj.ts'), `${header}// Proyección cónica conforme de Lambert (paralelos 33° y 47°, origen 40° N 20° E) al lienzo del mapa.
export const mapSize = { w: ${W}, h: ${H} } as const
const D = Math.PI / 180
const N = ${f(N)}
const F = ${f(F)}
const RHO0 = ${f(RHO0)}
const X0 = ${f(X0)}
const Y0 = ${f(Y0)}
const K = ${f(K)}
/** lon, lat (grados) → unidades del lienzo. */
export const projectUnits = (lon: number, lat: number): [number, number] => {
  const r = F / Math.tan(Math.PI / 4 + lat * D / 2) ** N
  const t = N * (lon - 20) * D
  return [(r * Math.sin(t) - X0) * K, (-(RHO0 - r * Math.cos(t)) - Y0) * K]
}
`)
