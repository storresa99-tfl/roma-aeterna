#!/usr/bin/env node
/**
 * build-borders.mjs: territorios de las regiones del mapa de «Roma Aeterna» (fronteras reales a escala histórica).
 *
 * Uso (sin dependencias, sin red; solo lee src/data/geo.ts, geo-proj.ts y las coordenadas de src/data/regions.ts):
 *   node scripts/build-borders.mjs            (o  node scripts/build-geo.mjs --borders)
 * Escribe src/data/geo-borders.ts.
 *
 * Método: se rasteriza la tierra (costa y lagos de geo.ts) a 0,5 unidades por celda y se hace crecer cada región desde su
 * centro con un Dijkstra competitivo (cada región tiene su propia «velocidad»: Veyes crece despacio, Galia deprisa) sobre un campo
 * de coste donde los ríos grandes y las cordilleras frenan el avance. Cada celda es de quien la alcanza antes, y solo hasta un
 * radio máximo (más allá queda «tierra sin reclamar»). Las fronteras salen donde se encuentran dos frentes: así siguen el Tíber,
 * el Po, la cresta de los Apeninos o los Alpes, y la costa recorta el resto. Después se extraen los contornos de cada región
 * (anillos), se parten por vecino para que la frontera común sea idéntica en las dos regiones y se suavizan con curvas cuadráticas.
 *
 * Por región se guarda: `d` (relleno, todos los anillos), `b` (frontera con otra región), `f` (límite con tierra sin reclamar),
 * `sea` (vector unitario hacia el mar más próximo y distancia, para anclar las flotas) y `area` (unidades²).
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const read = p => fs.readFileSync(path.join(root, p), 'utf8')

// ── Entrada ──────────────────────────────────────────────────────────────────
const geo = JSON.parse(read('src/data/geo.ts').replace(/^[\s\S]*?export const geo = /, '').replace(/ as const\s*$/, ''))
const projSrc = read('src/data/geo-proj.ts')
const num = name => +new RegExp(`const ${name} = (-?[\\d.e+-]+)`).exec(projSrc)[1]
const W = +/w: (\d+)/.exec(projSrc)[1], H = +/h: (\d+)/.exec(projSrc)[1]
const D = Math.PI / 180, N = num('N'), F = num('F'), RHO0 = num('RHO0'), X0 = num('X0'), Y0 = num('Y0'), K = num('K')
const project = (lon, lat) => {
  const r = F / Math.tan(Math.PI / 4 + lat * D / 2) ** N, t = N * (lon - 20) * D
  return [(r * Math.sin(t) - X0) * K, (-(RHO0 - r * Math.cos(t)) - Y0) * K]
}
const regionsSrc = read('src/data/regions.ts')
const centres = {}
for (const m of regionsSrc.matchAll(/^ {2}(\w+): \{ name: '[^']*'.*?\blon: (-?[\d.]+), lat: (-?[\d.]+)/gm)) centres[m[1]] = project(+m[2], +m[3])
const ids = Object.keys(centres)
if (ids.length < 40) throw new Error(`Solo se han leído ${ids.length} regiones de regions.ts`)

// ── Forma de cada territorio: [velocidad, radio en unidades] (1 unidad ≈ 5,4 km) y semillas extra (islas) ──────────────────
// velocidad < 1: crece despacio frente a sus vecinas (ciudades y comarcas pequeñas); > 1: provincias grandes.
const shape = {
  roma: [0.38, 11], veii: [0.55, 14], latium: [0.8, 26], sabina: [0.7, 22], etruria: [1, 42], umbria: [0.75, 24], picenum: [0.8, 26],
  samnium: [0.9, 30], campania: [0.8, 24], apulia: [1, 36], lucania: [0.9, 30], bruttium: [0.9, 30], tarentum: [0.55, 17],
  cisalpina: [1.7, 95], liguria: [0.7, 22], sicilia: [1, 60], sardinia: [1, 60], illyria: [1.1, 48], citerior: [1.5, 90], ulterior: [1.1, 60],
  lusitania: [1.1, 56], africa: [1, 52], numidia: [1.4, 80], mauretania: [1.5, 90], macedonia: [1.1, 52], achaea: [0.8, 36], epirus: [0.7, 30],
  asia: [1.4, 76], pontus: [1.2, 72], cappadocia: [1.2, 62], cilicia: [0.8, 36], syria: [1.2, 62], judaea: [0.6, 24], aegyptus: [1.2, 70],
  cyrenaica: [1.1, 56], narbonensis: [0.9, 40], gallia: [2, 120], germania: [1.7, 95], britannia: [1.5, 80], raetia: [0.8, 32], pannonia: [1.2, 60],
  dacia: [1.2, 62], thracia: [1, 48], armenia: [1.3, 66], mesopotamia: [1.5, 82], arabia: [1.5, 80],
}
const extraSeeds = { sardinia: [[9.1, 42.1]], achaea: [[23.7, 37.4]], asia: [[31.8, 40.2]], sicilia: [], britannia: [] }
const defaultShape = [1, 60]

// ── Rasterización ────────────────────────────────────────────────────────────
const CS = 0.5
const GW = Math.round(W / CS), GH = Math.round(H / CS)
/** Lee un trazado SVG de geo.ts (solo m, l, z relativos) y devuelve polilíneas [[x, y]…] con su marca de cierre. */
function parsePath(d) {
  const out = []
  let cur = null, x = 0, y = 0, sx = 0, sy = 0, cmd = 'm', buf = []
  const flush = () => { if (cur && cur.length > 1) out.push(cur); cur = null }
  for (const tok of d.match(/[mlz]|-?(?:\d+\.?\d*|\.\d+)/g)) {
    if (tok === 'm' || tok === 'l') { cmd = tok; buf = []; continue }
    if (tok === 'z') { if (cur) { cur.closed = true; flush() }; x = sx; y = sy; cmd = 'm'; continue }
    buf.push(+tok)
    if (buf.length === 2) {
      x += buf[0]; y += buf[1]; buf = []
      if (cmd === 'm') { flush(); cur = [[x, y]]; sx = x; sy = y; cmd = 'l' } else cur.push([x, y])
    }
  }
  flush()
  return out
}
/** Relleno par-impar de anillos en la rejilla. */
function fillRings(rings, grid, value) {
  for (let j = 0; j < GH; j++) {
    const yc = (j + 0.5) * CS
    const xs = []
    for (const ring of rings) {
      for (let i = 0, k = ring.length - 1; i < ring.length; k = i++) {
        const [x1, y1] = ring[k], [x2, y2] = ring[i]
        if ((y1 > yc) !== (y2 > yc)) xs.push(x1 + (yc - y1) / (y2 - y1) * (x2 - x1))
      }
    }
    xs.sort((a, b) => a - b)
    for (let p = 0; p + 1 < xs.length; p += 2) {
      const a = Math.max(0, Math.ceil(xs[p] / CS - 0.5)), b = Math.min(GW - 1, Math.floor(xs[p + 1] / CS - 0.5))
      for (let i = a; i <= b; i++) grid[j * GW + i] = value
    }
  }
}
const land = new Uint8Array(GW * GH)
fillRings(parsePath(geo.land), land, 1)
const lakeMask = new Uint8Array(GW * GH)
fillRings(parsePath(geo.lakes), lakeMask, 1)
for (let i = 0; i < land.length; i++) if (lakeMask[i]) land[i] = 0
// La pintura base recorta la costa algo más tierra adentro que el vector: se erosiona la tierra 2 celdas (1 unidad) para el reparto.
for (let pass = 0; pass < 2; pass++) {
  const prev = land.slice()
  for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) {
    if (!prev[j * GW + i]) continue
    if (i === 0 || j === 0 || i === GW - 1 || j === GH - 1) continue
    if (!prev[j * GW + i - 1] || !prev[j * GW + i + 1] || !prev[(j - 1) * GW + i] || !prev[(j + 1) * GW + i]) land[j * GW + i] = 0
  }
}
const mountain = new Uint8Array(GW * GH)
fillRings(parsePath(geo.ranges), mountain, 1)
// Ríos medios y gruesos: celdas «de agua» que frenan el paso (Tíber a mano, Po, Ródano, Rin, Danubio, Nilo, Éufrates…).
const river = new Uint8Array(GW * GH)
const stamp = (x, y) => {
  const i = Math.floor(x / CS), j = Math.floor(y / CS)
  for (let dj = -1; dj <= 0; dj++) for (let di = -1; di <= 0; di++) {
    const a = i + di, b = j + dj
    if (a >= 0 && b >= 0 && a < GW && b < GH) river[b * GW + a] = 1
  }
}
for (const cls of [geo.rivers[1], geo.rivers[2]]) {
  for (const line of parsePath(cls)) {
    for (let k = 0; k + 1 < line.length; k++) {
      const [x1, y1] = line[k], [x2, y2] = line[k + 1]
      const steps = Math.max(1, Math.ceil(Math.hypot(x2 - x1, y2 - y1) / (CS * 0.4)))
      for (let s = 0; s <= steps; s++) stamp(x1 + (x2 - x1) * s / steps, y1 + (y2 - y1) * s / steps)
    }
  }
}

// ── Crecimiento competitivo (Dijkstra con una métrica por región) ─────────────────────────────────────────────────────────
const label = new Int16Array(GW * GH).fill(-1)
const best = new Float32Array(GW * GH).fill(Infinity)
const heapK = [], heapI = [], heapL = []
const push = (k, i, l) => {
  let n = heapK.length
  heapK.push(k); heapI.push(i); heapL.push(l)
  while (n > 0) {
    const p = (n - 1) >> 1
    if (heapK[p] <= k) break
    heapK[n] = heapK[p]; heapI[n] = heapI[p]; heapL[n] = heapL[p]; n = p
  }
  heapK[n] = k; heapI[n] = i; heapL[n] = l
}
const pop = () => {
  const k = heapK[0], i = heapI[0], l = heapL[0]
  const lk = heapK.pop(), li = heapI.pop(), ll = heapL.pop()
  const len = heapK.length
  if (len) {
    let n = 0
    for (;;) {
      let c = 2 * n + 1
      if (c >= len) break
      if (c + 1 < len && heapK[c + 1] < heapK[c]) c++
      if (heapK[c] >= lk) break
      heapK[n] = heapK[c]; heapI[n] = heapI[c]; heapL[n] = heapL[c]; n = c
    }
    heapK[n] = lk; heapI[n] = li; heapL[n] = ll
  }
  return [k, i, l]
}
const snap = (x, y) => { // celda de tierra más próxima
  const ci = Math.floor(x / CS), cj = Math.floor(y / CS)
  for (let r = 0; r < 80; r++) for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++) {
    if (Math.max(Math.abs(di), Math.abs(dj)) !== r) continue
    const a = ci + di, b = cj + dj
    if (a >= 0 && b >= 0 && a < GW && b < GH && land[b * GW + a]) return b * GW + a
  }
  return -1
}
const speed = ids.map(id => (shape[id] ?? defaultShape)[0])
const radius = ids.map(id => (shape[id] ?? defaultShape)[1])
const seedPts = {}
const phase = ids.map(id => { let h = 7; for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) % 9973; return [h % 63 / 10, h * 7 % 63 / 10, h * 13 % 63 / 10] })
/** ¿Dentro del radio máximo (circunferencia deformada con armónicos fijos por región, para que el límite abierto no parezca un compás)? */
const inReach = (l, x, y) => {
  let d = 1e9, a = 0
  for (const [sx, sy] of seedPts[l]) { const e = Math.hypot(x - sx, y - sy); if (e < d) { d = e; a = Math.atan2(y - sy, x - sx) } }
  const [p1, p2, p3] = phase[l]
  return d <= radius[l] * (1 + 0.2 * (0.5 * Math.sin(2 * a + p1) + 0.3 * Math.sin(3 * a + p2) + 0.2 * Math.sin(5 * a + p3)))
}
const MOUNT = 2.1, RIVER = 11
ids.forEach((id, l) => {
  const seeds = [centres[id], ...(extraSeeds[id] ?? []).map(([lo, la]) => project(lo, la))]
  seedPts[l] = seeds
  for (const [x, y] of seeds) {
    const i = snap(x, y)
    if (i < 0) { console.warn(`Sin tierra cerca de ${id}`); continue }
    best[i] = 0; label[i] = l; push(0, i, l)
  }
})
const nb = [[-1, 0, 1], [1, 0, 1], [0, -1, 1], [0, 1, 1], [-1, -1, Math.SQRT2], [1, -1, Math.SQRT2], [-1, 1, Math.SQRT2], [1, 1, Math.SQRT2]]
const done = new Uint8Array(GW * GH)
while (heapK.length) {
  const [k, i, l] = pop()
  if (done[i] || label[i] !== l) continue
  done[i] = 1
  const x = i % GW, y = (i - x) / GW
  for (const [dx, dy, len] of nb) {
    const a = x + dx, b = y + dy
    if (a < 0 || b < 0 || a >= GW || b >= GH) continue
    const j = b * GW + a
    if (!land[j] || done[j]) continue
    if (dx && dy && (!land[y * GW + a] || !land[b * GW + x])) continue // no cortar esquinas de mar
    const m = (mountain[i] + mountain[j]) / 2
    const c = k + (len * CS * (1 + (MOUNT - 1) * m) + (river[j] && !river[i] ? RIVER : 0)) / speed[l]
    if (c >= best[j] || !inReach(l, (a + 0.5) * CS, (b + 0.5) * CS)) continue
    best[j] = c; label[j] = l; push(c, j, l)
  }
}

// ── Contornos ────────────────────────────────────────────────────────────────
const VW = GW + 1
const at = (x, y) => (x < 0 || y < 0 || x >= GW || y >= GH ? -3 : land[y * GW + x] ? label[y * GW + x] : -2) // -1 tierra libre, -2 mar, -3 fuera
const regionRings = ids.map(() => [])
for (let l = 0; l < ids.length; l++) {
  const edges = [] // [x0, y0, x1, y1, vecino]
  for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) {
    if (label[y * GW + x] !== l || !land[y * GW + x]) continue
    const t = at(x, y - 1), r = at(x + 1, y), b = at(x, y + 1), lf = at(x - 1, y)
    if (t !== l) edges.push([x, y, x + 1, y, t])
    if (r !== l) edges.push([x + 1, y, x + 1, y + 1, r])
    if (b !== l) edges.push([x + 1, y + 1, x, y + 1, b])
    if (lf !== l) edges.push([x, y + 1, x, y, lf])
  }
  if (!edges.length) continue
  const from = new Map()
  edges.forEach((e, n) => { const key = e[1] * VW + e[0]; (from.get(key) ?? from.set(key, []).get(key)).push(n) })
  const used = new Uint8Array(edges.length)
  const turn = (e, f) => { const d1x = e[2] - e[0], d1y = e[3] - e[1], d2x = f[2] - f[0], d2y = f[3] - f[1]; return d1x * d2y - d1y * d2x } // >0 giro a la derecha (y hacia abajo)
  for (let s = 0; s < edges.length; s++) {
    if (used[s]) continue
    const ring = []
    let n = s
    while (n !== undefined && !used[n]) {
      used[n] = 1
      ring.push(edges[n])
      const opts = (from.get(edges[n][3] * VW + edges[n][2]) ?? []).filter(m => !used[m])
      n = opts.length > 1 ? opts.sort((p, q) => turn(edges[n], edges[q]) - turn(edges[n], edges[p]))[0] : opts[0]
    }
    regionRings[l].push(ring)
  }
}

// ── Simplificación y trazado ─────────────────────────────────────────────────
function simplify(pts, eps) { // Douglas-Peucker; simétrico al invertir la polilínea (ambos lados de una frontera dan lo mismo)
  if (pts.length < 3) return pts
  const keep = new Uint8Array(pts.length)
  keep[0] = keep[pts.length - 1] = 1
  const stack = [[0, pts.length - 1]]
  while (stack.length) {
    const [a, b] = stack.pop()
    const [ax, ay] = pts[a], [bx, by] = pts[b]
    const dx = bx - ax, dy = by - ay, len = Math.hypot(dx, dy) || 1e-9
    let md = 0, mi = -1
    for (let i = a + 1; i < b; i++) { const d = Math.abs((pts[i][0] - ax) * dy - (pts[i][1] - ay) * dx) / len; if (d > md + 1e-9) { md = d; mi = i } }
    if (md > eps) { keep[mi] = 1; stack.push([a, mi], [mi, b]) }
  }
  return pts.filter((_, i) => keep[i])
}
const fmt = n => { const s = (Math.round(n * 10) / 10).toString(); return s.replace(/^(-?)0\./, '$1.') }
/** Polilínea → curva suave: pasa por los extremos y usa los vértices intermedios como puntos de control (Q a mitad de cada tramo). */
function smooth(pts, move) {
  const p = pts.map(([x, y]) => [x * CS, y * CS])
  let s = move ? `M${fmt(p[0][0])} ${fmt(p[0][1])}` : ''
  if (p.length === 2) return s + `L${fmt(p[1][0])} ${fmt(p[1][1])}`
  s += `L${fmt((p[0][0] + p[1][0]) / 2)} ${fmt((p[0][1] + p[1][1]) / 2)}`
  for (let i = 1; i < p.length - 1; i++) {
    const nx = i + 1 === p.length - 1 ? p[i + 1] : [(p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2]
    s += `Q${fmt(p[i][0])} ${fmt(p[i][1])} ${fmt(nx[0])} ${fmt(nx[1])}`
  }
  return s
}
const EPS = 0.9 // celdas (0,45 unidades)
const out = {}
const stats = []
ids.forEach((id, l) => {
  const rings = regionRings[l]
  if (!rings.length) { console.warn(`Región sin territorio: ${id}`); return }
  let d = '', b = '', f = ''
  let area = 0
  for (const ring of rings) {
    // Partir el anillo en tramos por vecino (rotando para empezar en un cambio de vecino).
    let start = ring.findIndex((e, i) => e[4] !== ring[(i + ring.length - 1) % ring.length][4])
    if (start < 0) start = 0
    const edges = ring.slice(start).concat(ring.slice(0, start))
    const runs = []
    for (const e of edges) {
      const last = runs.at(-1)
      if (last && last.nb === e[4]) last.pts.push([e[2], e[3]])
      else runs.push({ nb: e[4], pts: [[e[0], e[1]], [e[2], e[3]]] })
    }
    if (runs.length === 1) { // anillo de un solo vecino (isla o región aislada): se parte en dos mitades para que Douglas-Peucker tenga extremos distintos
      const pts = runs[0].pts, mid = pts.length >> 1
      runs.splice(0, 1, { nb: runs[0].nb, pts: pts.slice(0, mid + 1) }, { nb: runs[0].nb, pts: pts.slice(mid) })
    }
    // Área (suma de trapecios sobre el anillo en celdas).
    for (const e of edges) area += (e[0] * e[3] - e[2] * e[1]) / 2
    let first = true
    let ringD = ''
    for (const run of runs) {
      const pts = run.pts.length === 2 ? run.pts : simplify(run.pts, EPS)
      ringD += smooth(pts, first)
      first = false
      if (run.nb >= 0 || run.nb === -1) {
        const seg = smooth(pts, true)
        if (run.nb >= 0) b += seg; else f += seg
      }
    }
    d += `${ringD}Z`
  }
  // Dirección hacia el mar más próximo desde el centro (ancla de las flotas).
  const [cx, cy] = centres[id]
  let sea = [0, 1, 0]
  search: for (let r = 1; r < 80; r++) {
    let bx = 0, by = 0, hit = 0
    for (let a = 0; a < 48; a++) {
      const px = cx + Math.cos(a / 48 * 2 * Math.PI) * r * CS, py = cy + Math.sin(a / 48 * 2 * Math.PI) * r * CS
      const i = Math.floor(px / CS), j = Math.floor(py / CS)
      if (i >= 0 && j >= 0 && i < GW && j < GH && !land[j * GW + i]) { bx += Math.cos(a / 48 * 2 * Math.PI); by += Math.sin(a / 48 * 2 * Math.PI); hit++ }
    }
    if (hit) { const m = Math.hypot(bx, by) || 1; sea = [+(bx / m).toFixed(2), +(by / m).toFixed(2), +(r * CS).toFixed(1)]; break search }
  }
  out[id] = { d, b, f, sea, area: Math.round(Math.abs(area) * CS * CS) }
  stats.push([id, Math.abs(Math.round(area * CS * CS)), d.length + b.length + f.length])
})
stats.sort((a, c) => c[1] - a[1])
console.log(stats.map(([id, a, n]) => `${id}:${a}u²/${n}B`).join('  '))
const header = '// GENERADO por scripts/build-borders.mjs a partir de geo.ts y las coordenadas de regions.ts. No editar a mano.\n'
const text = `${header}// Territorios (unidades del lienzo 1000×${H}): d = relleno, b = frontera con otra región, f = límite con tierra sin reclamar, sea = [dx, dy, distancia] hacia el mar más próximo, area en unidades².\nexport type Border = { d: string; b: string; f: string; sea: readonly [number, number, number]; area: number }\nexport const borders: Readonly<Record<string, Border>> = ${JSON.stringify(out)}\n`
fs.writeFileSync(path.join(root, 'src/data/geo-borders.ts'), text)
console.log(`geo-borders.ts: ${(text.length / 1024).toFixed(0)} kB, ${Object.keys(out).length} regiones`)
