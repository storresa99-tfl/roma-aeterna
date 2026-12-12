// Biblioteca de ilustración «Roma Aeterna»: núcleo común (paleta, ids, escenas) y ornamentos.
// Todo es SVG en línea, original, sin imágenes externas. Cada función devuelve un string con viewBox,
// sin width/height fijos, con <title> accesible y ids con espacio de nombres único por llamada.

const pal = {
  ink: '#1d1511', ink2: '#33261d', ink3: '#4d3a2c',
  red: '#8e2b25', redHi: '#bd4a3c', redLo: '#561511',
  gold: '#c9a24b', goldHi: '#f2db93', goldLo: '#8a6a26',
  marble: '#eee6d5', marbleLo: '#c8bda6', marbleHi: '#fbf7ee', marbleDk: '#9c917c',
  ochre: '#c8902f', ochreHi: '#e8b657', ochreLo: '#8f6320',
  terra: '#b4603c', terraHi: '#d98558', terraLo: '#7d3b22',
  cypress: '#40603c', cypressHi: '#6b8a52', cypressLo: '#22361f',
  tiber: '#3f6e8c', tiberHi: '#7fb0c6', tiberLo: '#1f3f55',
  parch: '#e9d9b4', parchLo: '#cdb07c',
  purple: '#5b2a52', purpleHi: '#86467a',
  bronze: '#a8763a', bronzeHi: '#e0b36a', iron: '#6c7078', ironHi: '#b9bec6',
  skin: '#d9a27a', skinLo: '#b27650', skinHi: '#efc09d',
}
/** Paleta común (vermell pompeià, oro, mármol, ocre, terracota, ciprés, azul del Tíber, tinta oscura). */
export const P: { [K in keyof typeof pal]: string } = pal

let counter = 0
/** Prefijo único por llamada: evita colisiones de ids cuando hay varias ilustraciones en la misma página. */
export const uid = (p: string) => `ra${p}${(++counter).toString(36)}`

export const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
export const f = (n: number) => String(Math.round(n * 10) / 10)

/** Generador pseudoaleatorio determinista (mulberry32). */
export const rng = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

type Stop = [number, string, number?]
const stops = (s: Stop[]) => s.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a !== undefined ? ` stop-opacity="${a}"` : ''}/>`).join('')

/** Lienzo SVG con defs acumuladas. `grad`/`rad` devuelven `url(#id)` listo para usar como fill. */
export class Svg {
  readonly p: string
  private defs: string[] = []
  private body: string[] = []
  private n = 0
  private readonly scene: boolean
  constructor(prefix: string, readonly w: number, readonly h: number, readonly title: string) {
    this.p = uid(prefix)
    this.scene = ['ev','era','un','oc','tc','pt','pp','bt'].includes(prefix)
  }
  id(name?: string) { return `${this.p}${name ?? 'x'}${++this.n}` }
  lin(s: Stop[], x1 = 0, y1 = 0, x2 = 0, y2 = 1) {
    const id = this.id('g'); this.defs.push(`<linearGradient id="${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${stops(s)}</linearGradient>`); return `url(#${id})`
  }
  rad(s: Stop[], cx = 0.5, cy = 0.5, r = 0.5) {
    const id = this.id('r'); this.defs.push(`<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${r}">${stops(s)}</radialGradient>`); return `url(#${id})`
  }
  /** Gradiente vertical de dos tonos. */
  v(a: string, b: string) { return this.lin([[0, a], [1, b]]) }
  /** Gradiente horizontal de dos tonos (luz lateral). */
  hz(a: string, b: string) { return this.lin([[0, a], [1, b]], 0, 0, 1, 0) }
  def(s: string) { this.defs.push(s); return this }
  clip(shape: string) { const id = this.id('c'); this.defs.push(`<clipPath id="${id}">${shape}</clipPath>`); return id }
  add(...s: string[]) { this.body.push(...s); return this }
  out(extra = '') {
    const t = `${this.p}t`
    // Trama de pincel en coordenadas de la escena, sin filtros de ruido por fotograma.
    const texture = this.scene ? `<pattern id="${t}ink" width="13" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(-12)"><path d="M1 1h5m5 4h2M4 7h3" stroke="#432818" stroke-opacity=".11" stroke-width=".58"/><path d="M6 3h4M1 5h2m5 3h4" stroke="#fff4cc" stroke-opacity=".16" stroke-width=".7"/></pattern>` : ''
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${this.w} ${this.h}" role="img" aria-labelledby="${t}"${extra}><title id="${t}">${esc(this.title)}</title>` +
      (this.defs.length || texture ? `<defs>${this.defs.join('')}${texture}</defs>` : '') + this.body.join('') +
      (texture ? `<rect width="${this.w}" height="${this.h}" fill="url(#${t}ink)" pointer-events="none"/>` : '') + '</svg>'
  }
}

// ───────────────────────── Primitivas de escena (devuelven fragmentos SVG) ─────────────────────────

const smoothPath = (pts: [number, number][]) => {
  let d = `M${f(pts[0][0])} ${f(pts[0][1])}`
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], mx = (x0 + x1) / 2
    d += `C${f(mx)} ${f(y0)} ${f(mx)} ${f(y1)} ${f(x1)} ${f(y1)}`
  }
  return d
}

/** Cordillera / colinas suaves rellenas hasta `bottom`. */
export const ridge = (w: number, base: number, amp: number, seed: number, fill: string, bottom: number, step = 40) => {
  const r = rng(seed), pts: [number, number][] = []
  for (let x = -step; x <= w + step; x += step) pts.push([x, base - amp * (0.25 + 0.75 * r())])
  return `<path d="${smoothPath(pts)}L${w + step} ${bottom}L${-step} ${bottom}Z" fill="${fill}"/>`
}

export const sun = (s: Svg, x: number, y: number, r: number, core = P.goldHi, glow = P.gold) =>
  `<circle cx="${x}" cy="${y}" r="${r * 3.2}" fill="${s.rad([[0, glow, 0.55], [1, glow, 0]])}"/><circle cx="${x}" cy="${y}" r="${r}" fill="${s.rad([[0, '#fffbe8'], [0.6, core], [1, glow]])}"/>`

export const moon = (s: Svg, x: number, y: number, r: number) =>
  `<circle cx="${x}" cy="${y}" r="${r * 2.6}" fill="${s.rad([[0, '#cfe0f0', 0.4], [1, '#cfe0f0', 0]])}"/><circle cx="${x}" cy="${y}" r="${r}" fill="#eef3f8"/><circle cx="${x + r * 0.35}" cy="${y - r * 0.2}" r="${r * 0.75}" fill="#d3dde8" opacity=".5"/>`

export const stars = (w: number, h: number, n: number, seed: number) => {
  const r = rng(seed); let o = ''
  for (let i = 0; i < n; i++) o += `<circle cx="${f(r() * w)}" cy="${f(r() * h)}" r="${f(0.5 + r() * 0.9)}" fill="#fff" opacity="${f(0.4 + r() * 0.6)}"/>`
  return o
}

export const cloud = (x: number, y: number, s: number, fill = '#fff', op = 0.7) =>
  `<g fill="${fill}" opacity="${op}"><ellipse cx="${x}" cy="${y}" rx="${26 * s}" ry="${7 * s}"/><ellipse cx="${x - 9 * s}" cy="${y - 5 * s}" rx="${13 * s}" ry="${8 * s}"/><ellipse cx="${x + 8 * s}" cy="${y - 7 * s}" rx="${15 * s}" ry="${9 * s}"/></g>`

export const cypress = (x: number, y: number, h: number, dark: string = P.cypressLo, mid: string = P.cypress, hi: string = P.cypressHi) => {
  const w = h * 0.16
  return `<path d="M${x} ${y - h}C${x + w * 1.5} ${y - h * 0.7} ${x + w * 1.3} ${y - h * 0.2} ${x + w * 0.5} ${y}L${x - w * 0.5} ${y}C${x - w * 1.3} ${y - h * 0.2} ${x - w * 1.5} ${y - h * 0.7} ${x} ${y - h}Z" fill="${mid}"/>` +
    `<path d="M${x} ${y - h}C${x + w * 1.5} ${y - h * 0.7} ${x + w * 1.3} ${y - h * 0.2} ${x + w * 0.5} ${y}L${x} ${y}Z" fill="${dark}" opacity=".55"/>` +
    `<path d="M${x - w * 0.2} ${y - h * 0.9}C${x - w * 0.9} ${y - h * 0.6} ${x - w * 0.9} ${y - h * 0.3} ${x - w * 0.4} ${y - h * 0.1}" stroke="${hi}" stroke-width="${f(w * 0.35)}" fill="none" opacity=".5" stroke-linecap="round"/>`
}

export const pine = (x: number, y: number, h: number, dark: string = P.cypressLo, mid: string = P.cypress) =>
  `<path d="M${x - 1} ${y}L${x + 1} ${y}L${x + 1.5} ${y - h * 0.6}L${x - 1.5} ${y - h * 0.6}Z" fill="${P.ink3}"/><ellipse cx="${x}" cy="${y - h * 0.7}" rx="${h * 0.34}" ry="${h * 0.16}" fill="${mid}"/><ellipse cx="${x + h * 0.06}" cy="${y - h * 0.66}" rx="${h * 0.26}" ry="${h * 0.1}" fill="${dark}" opacity=".5"/>`

/** Columnas con luz lateral. */
export const columns = (s: Svg, x: number, y: number, n: number, gap: number, h: number, w = 5, a: string = P.marbleHi, b: string = P.marbleDk) => {
  const g = s.hz(a, b); let o = ''
  for (let i = 0; i < n; i++) {
    const cx = x + i * gap
    o += `<rect x="${f(cx - w / 2)}" y="${y - h}" width="${w}" height="${h}" fill="${g}"/><rect x="${f(cx - w * 0.7)}" y="${y - h - 2}" width="${f(w * 1.4)}" height="3" fill="${a}"/><rect x="${f(cx - w * 0.7)}" y="${y - 2}" width="${f(w * 1.4)}" height="2.5" fill="${b}"/>`
  }
  return o
}

/** Templo frontal: escalones, columnas, entablamento y frontón. */
export const temple = (s: Svg, x: number, y: number, w: number, h: number, wall: string = P.marble, roof: string = P.terra, n = 6) => {
  const gap = (w - 10) / (n - 1), ch = (h - 12) * 0.62
  return `<rect x="${x - 4}" y="${y - 4}" width="${w + 8}" height="4" fill="${P.marbleLo}"/><rect x="${x - 2}" y="${y - 7}" width="${w + 4}" height="3" fill="${P.marble}"/>` +
    `<rect x="${x + 2}" y="${y - 7 - ch}" width="${w - 4}" height="${ch}" fill="${P.ink2}" opacity=".7"/>` +
    columns(s, x + 5, y - 7, n, gap, ch, w / n * 0.42) +
    `<rect x="${x - 1}" y="${y - 7 - ch - 5}" width="${w + 2}" height="5" fill="${wall}"/><path d="M${x - 3} ${y - 7 - ch - 5}L${x + w / 2} ${y - h}L${x + w + 3} ${y - 7 - ch - 5}Z" fill="${roof}"/>` +
    `<path d="M${x + 4} ${y - 7 - ch - 7}L${x + w / 2} ${y - h + 4}L${x + w - 4} ${y - 7 - ch - 7}Z" fill="${P.terraLo}" opacity=".45"/>`
}

export const hut = (x: number, y: number, w: number, wall: string = P.terra, roof: string = P.ochre) =>
  `<rect x="${x}" y="${y - w * 0.45}" width="${w}" height="${w * 0.45}" fill="${wall}"/><rect x="${x + w / 2}" y="${y - w * 0.45}" width="${w / 2}" height="${w * 0.45}" fill="${P.terraLo}" opacity=".4"/>` +
    `<path d="M${x - w * 0.12} ${y - w * 0.4}L${x + w / 2} ${y - w * 0.98}L${x + w * 1.12} ${y - w * 0.4}Z" fill="${roof}"/><path d="M${x + w / 2} ${y - w * 0.98}L${x + w * 1.12} ${y - w * 0.4}L${x + w / 2} ${y - w * 0.4}Z" fill="${P.ochreLo}" opacity=".5"/>` +
    `<rect x="${x + w * 0.4}" y="${y - w * 0.28}" width="${w * 0.2}" height="${w * 0.28}" fill="${P.ink2}"/>`

/** Muro con almenas y torres opcionales. */
export const wall = (x: number, y: number, w: number, h: number, a: string = P.marbleLo, b: string = P.marbleDk) => {
  let o = `<rect x="${x}" y="${y - h}" width="${w}" height="${h}" fill="${a}"/><rect x="${x}" y="${y - h * 0.35}" width="${w}" height="${h * 0.35}" fill="${b}" opacity=".45"/>`
  const m = Math.max(5, h * 0.35)
  for (let cx = x; cx < x + w - m * 0.5; cx += m * 2) o += `<rect x="${f(cx)}" y="${f(y - h - m * 0.7)}" width="${f(m)}" height="${f(m * 0.7)}" fill="${a}"/>`
  for (let cy = y - h + 6; cy < y - 3; cy += 9) o += `<path d="M${x} ${cy}H${x + w}" stroke="${b}" stroke-width=".6" opacity=".5"/>`
  return o
}

export const tower = (x: number, y: number, w: number, h: number, a: string = P.marbleLo, b: string = P.marbleDk) =>
  wall(x, y, w, h, a, b) + `<rect x="${x + w * 0.4}" y="${y - h * 0.7}" width="${w * 0.2}" height="${h * 0.22}" rx="${w * 0.1}" fill="${P.ink2}"/>`

export const arches = (x: number, y: number, n: number, w: number, h: number, a: string = P.marbleLo, b: string = P.ink2) => {
  let o = `<rect x="${x}" y="${y - h}" width="${n * w}" height="${h * 0.18}" fill="${a}"/>`
  for (let i = 0; i < n; i++) {
    const ax = x + i * w
    o += `<path d="M${ax} ${y}V${y - h * 0.55}A${w / 2} ${w / 2} 0 0 1 ${ax + w} ${y - h * 0.55}V${y}Z" fill="${a}"/><path d="M${ax + w * 0.18} ${y}V${y - h * 0.5}A${w * 0.32} ${w * 0.32} 0 0 1 ${ax + w * 0.82} ${y - h * 0.5}V${y}Z" fill="${b}" opacity=".85"/>`
  }
  return o
}

/** Silueta humana simple. `pose`: 0 de pie, 1 brazos arriba, 2 con lanza. */
export const person = (x: number, y: number, h: number, cloak: string, skin: string = P.skin, pose = 0, hair: string = P.ink2) => {
  const u = h / 10, small = h < 20
  let o = small ? '' : `<ellipse cx="${x}" cy="${y}" rx="${f(u * 1.9)}" ry="${f(u * 0.5)}" fill="#000" opacity=".22"/>`
  o += `<path d="M${f(x - u * 1.5)} ${y}L${f(x - u * 1.1)} ${f(y - u * 6.4)}Q${x} ${f(y - u * 7.2)} ${f(x + u * 1.1)} ${f(y - u * 6.4)}L${f(x + u * 1.5)} ${y}Z" fill="${cloak}"/>`
  if (!small) o += `<path d="M${x} ${f(y - u * 6.9)}L${f(x + u * 1.1)} ${f(y - u * 6.4)}L${f(x + u * 1.5)} ${y}L${x} ${y}Z" fill="#000" opacity=".2"/>`
  if (pose === 1) o += `<path d="M${f(x - u * 1.1)} ${f(y - u * 6)}L${f(x - u * 2)} ${f(y - u * 8.8)}M${f(x + u * 1.1)} ${f(y - u * 6)}L${f(x + u * 2)} ${f(y - u * 8.8)}" stroke="${skin}" stroke-width="${f(u * 0.7)}" stroke-linecap="round"/>`
  if (pose === 2) o += `<path d="M${f(x + u * 2.4)} ${y}L${f(x + u * 2.4)} ${f(y - h * 1.15)}" stroke="${P.ink3}" stroke-width="${f(u * 0.4)}"/><path d="M${f(x + u * 2.4)} ${f(y - h * 1.15)}l${f(-u * 0.4)} ${f(u * 1.2)}h${f(u * 0.8)}Z" fill="${P.ironHi}"/><path d="M${f(x + u * 1.1)} ${f(y - u * 5.8)}L${f(x + u * 2.4)} ${f(y - u * 4.6)}" stroke="${skin}" stroke-width="${f(u * 0.7)}" stroke-linecap="round"/>`
  o += `<circle cx="${x}" cy="${f(y - u * 8)}" r="${f(u * 1.05)}" fill="${skin}"/>`
  if (!small) o += `<path d="M${f(x - u * 1.05)} ${f(y - u * 8.2)}A${f(u * 1.05)} ${f(u * 1.05)} 0 0 1 ${f(x + u * 1.05)} ${f(y - u * 8.2)}Q${x} ${f(y - u * 9)} ${f(x - u * 1.05)} ${f(y - u * 8.2)}Z" fill="${hair}"/>`
  return o
}

export const flame = (x: number, y: number, s: number) =>
  `<path d="M${x} ${y}C${x - 9 * s} ${y - 4 * s} ${x - 8 * s} ${y - 16 * s} ${x - 2 * s} ${y - 26 * s}C${x - 1 * s} ${y - 18 * s} ${x + 3 * s} ${y - 17 * s} ${x + 4 * s} ${y - 22 * s}C${x + 11 * s} ${y - 14 * s} ${x + 9 * s} ${y - 4 * s} ${x} ${y}Z" fill="#d6431f"/>` +
  `<path d="M${x} ${y}C${x - 5 * s} ${y - 3 * s} ${x - 4 * s} ${y - 11 * s} ${x - 1 * s} ${y - 17 * s}C${x + 1 * s} ${y - 12 * s} ${x + 5 * s} ${y - 9 * s} ${x + 4 * s} ${y - 3 * s}Z" fill="#f59a2a"/>` +
  `<path d="M${x} ${y}C${x - 2.5 * s} ${y - 2 * s} ${x - 2 * s} ${y - 6 * s} ${x} ${y - 9 * s}C${x + 2 * s} ${y - 6 * s} ${x + 3 * s} ${y - 2 * s} ${x} ${y}Z" fill="#ffe27a"/>`

export const smoke = (x: number, y: number, n: number, s: number, col = '#3a3430', op = 0.5) => {
  let o = ''
  for (let i = 0; i < n; i++) o += `<circle cx="${f(x + Math.sin(i * 1.7) * 6 * s + i * 2 * s)}" cy="${f(y - i * 9 * s)}" r="${f((6 + i * 2.6) * s)}" fill="${col}" opacity="${f(op * (1 - i / (n + 1)))}"/>`
  return o
}

export const waves = (w: number, y: number, rows: number, a: string, b: string, seed = 3) => {
  const r = rng(seed); let o = ''
  for (let k = 0; k < rows; k++) {
    const yy = y + k * 9, pts: [number, number][] = []
    for (let x = -10; x <= w + 20; x += 24) pts.push([x, yy + (r() - 0.5) * 5])
    o += `<path d="${smoothPath(pts)}" stroke="${k % 2 ? a : b}" stroke-width="1.4" fill="none" opacity="${f(0.35 + 0.1 * k)}"/>`
  }
  return o
}

/** Galera de perfil mirando a la derecha (usar scale(-1,1) para invertir). */
export const galley = (x: number, y: number, s: number, hull: string = P.terra, sail?: string, trim: string = P.gold, rows = 1) => {
  let o = `<g transform="translate(${x} ${y}) scale(${s})">`
  if (sail) o += `<path d="M-2 -46L-2 -6" stroke="${P.ink3}" stroke-width="2"/><path d="M-26 -44Q-2 -38 22 -44L18 -14Q-2 -8 -22 -14Z" fill="${sail}"/><path d="M-26 -44Q-2 -38 22 -44L22 -41Q-2 -35 -26 -41Z" fill="${trim}"/>`
  let oars = ''
  for (let i = 0; i < 6 * rows; i++) oars += `M${f(-30 + i * 10 / rows)} -2L${f(-34 + i * 10 / rows)} 12`
  o += `<path d="${oars}" stroke="${P.ink3}" stroke-width="1.3"/>`
  o += `<path d="M-46 -8C-40 6 -20 10 0 10C22 10 42 6 52 -10L48 -2C34 0 -30 0 -46 -8Z" fill="${hull}"/>`
  o += `<path d="M-46 -8C-40 6 -20 10 0 10C22 10 42 6 52 -10L50 -4C30 2 -30 2 -46 -8Z" fill="#000" opacity=".22"/>`
  o += `<path d="M-48 -8L-46 -22C-50 -20 -52 -14 -50 -6Z" fill="${trim}"/><path d="M52 -10L66 -4L52 -2Z" fill="${P.bronze}"/>`
  o += `<path d="M-46 -8C-20 -3 30 -3 52 -10" stroke="${trim}" stroke-width="1.6" fill="none"/></g>`
  return o
}

/** Águila legionaria sobre asta (centrada en x; base en y). */
export const aquila = (s: Svg, x: number, y: number, k: number) => {
  const g = s.lin([[0, P.goldHi], [1, P.goldLo]], 0, 0, 1, 1)
  return `<g transform="translate(${x} ${y}) scale(${k})"><path d="M0 0V-70" stroke="${P.ink3}" stroke-width="2.4"/><rect x="-6" y="-44" width="12" height="6" fill="${g}"/><rect x="-4" y="-56" width="8" height="5" fill="${g}"/>` +
    `<path d="M0 -92C-4 -88 -4 -82 0 -78C4 -82 4 -88 0 -92Z" fill="${g}"/><path d="M-1 -80C-12 -78 -26 -86 -30 -98C-22 -94 -14 -94 -9 -92C-18 -90 -22 -86 -22 -86C-14 -88 -8 -86 -1 -82Z" fill="${g}"/><path d="M1 -80C12 -78 26 -86 30 -98C22 -94 14 -94 9 -92C18 -90 22 -86 22 -86C14 -88 8 -86 1 -82Z" fill="${g}"/>` +
    `<path d="M-3 -94L0 -97L3 -94L0 -91Z" fill="${P.goldLo}"/><circle cx="0" cy="-62" r="7" fill="none" stroke="${g}" stroke-width="2.2"/></g>`
}

/** Vexilo/estandarte con paño. */
export const vexillum = (x: number, y: number, h: number, cloth: string = P.red, trim: string = P.gold) =>
  `<path d="M${x} ${y}V${y - h}" stroke="${P.ink3}" stroke-width="2"/><path d="M${x} ${y - h + 2}H${x + h * 0.34}V${y - h * 0.5}L${x + h * 0.17} ${y - h * 0.58}L${x} ${y - h * 0.5}Z" fill="${cloth}"/><path d="M${x} ${y - h + 2}H${x + h * 0.34}" stroke="${trim}" stroke-width="2.4"/><circle cx="${x}" cy="${y - h}" r="2.2" fill="${trim}"/>`

/** Pan de luz (rayos desde un punto). */
export const rays = (x: number, y: number, n: number, len: number, col: string, op = 0.18, spread = 360, start = 0) => {
  let o = ''
  for (let i = 0; i < n; i++) {
    const a = ((start + (i / n) * spread) * Math.PI) / 180, b = a + (spread / n / 2.2) * Math.PI / 180
    o += `<path d="M${x} ${y}L${f(x + Math.cos(a) * len)} ${f(y + Math.sin(a) * len)}L${f(x + Math.cos(b) * len)} ${f(y + Math.sin(b) * len)}Z" fill="${col}" opacity="${op}"/>`
  }
  return o
}

export const birds = (pts: [number, number][], col = P.ink2) =>
  pts.map(([x, y]) => `<path d="M${x - 4} ${y}Q${x - 2} ${y - 3} ${x} ${y}Q${x + 2} ${y - 3} ${x + 4} ${y}" stroke="${col}" stroke-width="1" fill="none"/>`).join('')

/** Sombra suave elíptica bajo objetos. */
export const shadow = (x: number, y: number, rx: number, ry: number, op = 0.28) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="#000" opacity="${op}"/>`

/** Viñeta oscura en los bordes (da aspecto pintado/enmarcado). */
export const vignette = (s: Svg, op = 0.45) =>
  `<rect width="${s.w}" height="${s.h}" fill="${s.rad([[0.55, '#000', 0], [1, '#000', op]], 0.5, 0.5, 0.75)}"/>`

// ───────────────────────── Ornamentos ─────────────────────────

export type OrnamentOpts = { color?: string; accent?: string; bg?: string }

/** Greca (clave griega) en banda horizontal: `w` y `h` en unidades del viewBox. */
export const meanderPath = (w: number, h: number) => {
  const u = h / 5, cells = Math.max(1, Math.floor(w / (u * 6)))
  let d = ''
  for (let i = 0; i < cells; i++) {
    const x = i * u * 6 + (w - cells * u * 6) / 2
    d += `M${f(x)} ${f(h)}V${f(u)}H${f(x + u * 4)}V${f(u * 4)}H${f(x + u * 2)}V${f(u * 2.6)}M${f(x + u * 4)} ${f(h)}H${f(x + u * 6)}`
  }
  return d
}

export const meander = (w = 240, h = 14, o: OrnamentOpts = {}) => {
  const s = new Svg('mea', w, h, 'Greca griega'), c = o.color ?? P.gold
  s.add(`<rect width="${w}" height="${h}" fill="${o.bg ?? 'none'}"/><path d="${meanderPath(w, h)}" fill="none" stroke="${c}" stroke-width="${f(h / 11)}" stroke-linecap="square" stroke-linejoin="miter" opacity=".95"/>`)
  s.add(`<path d="M0 ${f(h * 0.03)}H${w}M0 ${f(h * 0.97)}H${w}" stroke="${c}" stroke-width="${f(h / 14)}"/>`)
  return s.out()
}

/** Esquina de marco: una esquina superior izquierda de `size` unidades (rotar por CSS para las demás). */
export const frameCorner = (size = 48, o: OrnamentOpts = {}) => {
  const s = new Svg('cor', size, size, 'Esquina de marco'), c = o.color ?? P.gold, a = o.accent ?? P.red
  const g = s.lin([[0, P.goldHi], [0.5, c], [1, P.goldLo]], 0, 0, 1, 1)
  s.add(`<path d="M2 ${size}V8Q2 2 8 2H${size}" fill="none" stroke="${g}" stroke-width="3"/><path d="M7 ${size}V12Q7 7 12 7H${size}" fill="none" stroke="${g}" stroke-width="1.2"/>`)
  s.add(`<path d="M9 9H${size * 0.55}V${size * 0.2}H${size * 0.2}V${size * 0.55}H9Z" fill="${a}" opacity=".9"/><path d="M${size * 0.2} ${size * 0.2}H${size * 0.34}V${size * 0.34}H${size * 0.2}Z" fill="${g}"/>`)
  s.add(`<circle cx="9" cy="9" r="4.2" fill="${g}"/><circle cx="8" cy="8" r="1.4" fill="${P.goldHi}"/>`)
  return s.out()
}

/** Marco completo con greca (panel de diálogo/tarjeta). Se estira con el contenedor (preserveAspectRatio none no: usa viewBox). */
export const frame = (w = 300, h = 200, o: OrnamentOpts = {}) => {
  const s = new Svg('frm', w, h, 'Marco ornamental'), c = o.color ?? P.gold, a = o.accent ?? P.red
  const g = s.lin([[0, P.goldHi], [0.5, c], [1, P.goldLo]], 0, 0, 1, 1)
  s.add(`<rect x="1.5" y="1.5" width="${w - 3}" height="${h - 3}" rx="3" fill="none" stroke="${g}" stroke-width="3"/><rect x="7" y="7" width="${w - 14}" height="${h - 14}" fill="none" stroke="${a}" stroke-width="5" opacity=".85"/><rect x="12" y="12" width="${w - 24}" height="${h - 24}" fill="none" stroke="${g}" stroke-width="1.2"/>`)
  const mh = 8, d = meanderPath(w - 56, mh)
  s.add(`<g transform="translate(28 14)" fill="none" stroke="${g}" stroke-width=".9"><path d="${d}"/></g><g transform="translate(28 ${h - 14 - mh})" fill="none" stroke="${g}" stroke-width=".9"><path d="${d}"/></g>`)
  for (const [x, y] of [[0, 0], [w, 0], [0, h], [w, h]]) s.add(`<g transform="translate(${x} ${y}) scale(${x ? -1 : 1} ${y ? -1 : 1})"><path d="M2 40V8Q2 2 8 2H40" fill="none" stroke="${g}" stroke-width="4"/><circle cx="12" cy="12" r="6" fill="${g}"/><circle cx="12" cy="12" r="2.6" fill="${a}"/></g>`)
  return s.out()
}

/** Corona de laurel (de media luna o cerrada). */
export const laurel = (o: OrnamentOpts & { closed?: boolean; ribbon?: boolean } = {}) => {
  const s = new Svg('lau', 120, 120, 'Corona de laurel'), c = o.color ?? P.cypressHi, d = P.cypressLo
  const lg = s.lin([[0, c], [1, d]], 0, 0, 1, 1)
  const leaf = (cx: number, cy: number, rot: number) => `<path d="M0 0C5 -4 12 -4 17 0C12 4 5 4 0 0Z" transform="translate(${f(cx)} ${f(cy)}) rotate(${f(rot)})" fill="${lg}"/>`
  let body = ''
  const span = o.closed ? 150 : 115
  for (const side of [-1, 1]) for (let i = 0; i < 11; i++) {
    const t = i / 10, ang = (90 + side * (span * 0.08 + t * span)) * Math.PI / 180
    const cx = 60 + Math.cos(ang) * 44, cy = 60 + Math.sin(ang) * 44
    const rot = (ang * 180 / Math.PI) + side * 90 + (side < 0 ? 180 : 0)
    body += leaf(cx, cy, rot + 28) + leaf(cx, cy, rot - 28)
  }
  s.add(`<g>${body}</g>`)
  if (o.ribbon !== false) s.add(`<path d="M52 108L44 118L56 116L60 110L64 116L76 118L68 108Z" fill="${P.red}"/><circle cx="60" cy="106" r="4" fill="${P.gold}"/>`)
  return s.out()
}

/** Placa/cartela con tabla ansata y texto opcional. */
export const plaque = (label = '', w = 220, h = 44, o: OrnamentOpts = {}) => {
  const s = new Svg('plq', w, h, label || 'Placa'), c = o.color ?? P.gold
  const g = s.lin([[0, P.goldHi], [0.5, c], [1, P.goldLo]], 0, 0, 0, 1), body = s.lin([[0, o.bg ?? P.redHi], [1, P.redLo]])
  const e = h * 0.45
  s.add(`<path d="M${e} 2H${w - e}L${w - 2} ${h / 2}L${w - e} ${h - 2}H${e}L2 ${h / 2}Z" fill="${g}"/><path d="M${e + 1} 5H${w - e - 1}L${w - 6} ${h / 2}L${w - e - 1} ${h - 5}H${e + 1}L6 ${h / 2}Z" fill="${body}"/>`)
  s.add(`<path d="M${e + 4} 8H${w - e - 4}" stroke="${P.goldHi}" stroke-opacity=".4"/>`)
  s.add(`<circle cx="${e * 0.7}" cy="${h / 2}" r="3" fill="${g}"/><circle cx="${w - e * 0.7}" cy="${h / 2}" r="3" fill="${g}"/>`)
  if (label) s.add(`<text x="${w / 2}" y="${h / 2 + h * 0.17}" text-anchor="middle" font-family="Cinzel,'Trajan Pro',Georgia,serif" font-size="${f(h * 0.4)}" font-weight="700" letter-spacing="1.5" fill="${P.marbleHi}">${esc(label)}</text>`)
  return s.out()
}

export type DividerKind = 'laurel' | 'meander' | 'diamond' | 'fasces'
/** Separador horizontal ornamental. */
export const divider = (kind: DividerKind = 'laurel', w = 240, o: OrnamentOpts = {}) => {
  const h = 20, s = new Svg('div', w, h, 'Separador'), c = o.color ?? P.gold
  const g = s.lin([[0, P.goldLo], [0.5, P.goldHi], [1, P.goldLo]], 0, 0, 1, 0)
  const cx = w / 2
  s.add(`<path d="M6 10H${cx - 22}M${cx + 22} 10H${w - 6}" stroke="${c}" stroke-width="1.6"/><path d="M6 10l4-2.4v4.8ZM${w - 6} 10l-4-2.4v4.8Z" fill="${c}"/>`)
  if (kind === 'laurel') {
    let l = ''
    for (const sd of [-1, 1]) for (let i = 0; i < 4; i++) l += `<path d="M0 0C3 -3 8 -3 11 0C8 3 3 3 0 0Z" transform="translate(${cx + sd * (5 + i * 4.5)} ${10 - i * 1.2 * 0 + (i % 2 ? 2.5 : -2.5)}) rotate(${sd < 0 ? 180 + 10 : -10})" fill="${P.cypressHi}"/>`
    s.add(l + `<circle cx="${cx}" cy="10" r="3.4" fill="${g}"/>`)
  } else if (kind === 'meander') s.add(`<g transform="translate(${cx - 20} 4)" fill="none" stroke="${c}" stroke-width="1.1"><path d="${meanderPath(40, 12)}"/></g>`)
  else if (kind === 'diamond') s.add(`<path d="M${cx} 2L${cx + 9} 10L${cx} 18L${cx - 9} 10Z" fill="${g}"/><path d="M${cx} 6L${cx + 4.5} 10L${cx} 14L${cx - 4.5} 10Z" fill="${P.red}"/>`)
  else s.add(`<g stroke="${P.ink3}" stroke-width="1.4"><path d="M${cx - 12} 3L${cx + 12} 17M${cx + 12} 3L${cx - 12} 17"/></g><rect x="${cx - 4}" y="2" width="8" height="16" rx="2" fill="${P.red}" stroke="${g}" stroke-width="1.3"/><path d="M${cx - 4} 7H${cx + 4}M${cx - 4} 13H${cx + 4}" stroke="${g}"/>`)
  return s.out()
}

/** Sello SPQR: disco de cera/oro con corona de laurel y letras. */
export const spqrSeal = (o: OrnamentOpts & { text?: string } = {}) => {
  const s = new Svg('spq', 120, 120, 'Sello del Senado y el Pueblo de Roma'), base = o.color ?? P.red
  const body = s.rad([[0, P.redHi], [0.7, base], [1, P.redLo]], 0.4, 0.35, 0.75), rim = s.lin([[0, P.goldHi], [0.5, P.gold], [1, P.goldLo]], 0, 0, 1, 1)
  s.add(`<circle cx="60" cy="63" r="55" fill="#000" opacity=".25"/>`)
  s.add(`<path d="M60 4C66 2 72 8 79 6C84 10 90 8 95 13C101 14 103 20 108 24C112 29 111 35 114 40C116 46 114 52 114 58C115 64 113 70 112 76C109 82 108 88 103 93C99 98 96 103 90 106C84 110 78 110 72 113C66 114 60 112 54 113C48 111 42 111 36 107C30 105 26 100 21 96C16 91 14 85 11 79C8 73 9 67 7 61C6 55 8 49 9 43C12 37 13 31 17 26C21 21 24 16 30 13C36 10 40 6 46 6C52 5 54 5 60 4Z" fill="${body}"/>`)
  s.add(`<circle cx="60" cy="60" r="44" fill="none" stroke="${rim}" stroke-width="3"/><circle cx="60" cy="60" r="38" fill="none" stroke="${rim}" stroke-width="1" stroke-dasharray="2 3"/>`)
  s.add(`<text x="60" y="${o.text ? 56 : 69}" text-anchor="middle" font-family="Cinzel,'Trajan Pro',Georgia,serif" font-size="${o.text ? 22 : 29}" font-weight="700" letter-spacing="1" fill="${rim}" stroke="${P.redLo}" stroke-width=".6">SPQR</text>`)
  if (o.text) s.add(`<text x="60" y="78" text-anchor="middle" font-family="Cinzel,Georgia,serif" font-size="10" fill="${P.goldHi}">${esc(o.text)}</text>`)
  s.add(`<path d="M30 84Q60 98 90 84" stroke="${rim}" stroke-width="2.4" fill="none"/><path d="M34 40Q60 28 86 40" stroke="${rim}" stroke-width="1.4" fill="none" opacity=".7"/>`)
  s.add(`<ellipse cx="44" cy="30" rx="26" ry="10" fill="#fff" opacity=".12" transform="rotate(-24 44 30)"/>`)
  return s.out()
}

/** SVG → data URI listo para `background-image`/`<img src>`. */
export const dataUri = (svg: string) => `data:image/svg+xml,${encodeURIComponent(svg)}`
/** SVG → valor CSS `url("data:…")`. */
export const cssUrl = (svg: string) => `url("${dataUri(svg)}")`

export const ornaments = {
  meander, frameCorner, frame, laurel, plaque, divider, spqrSeal,
  /** Datos CSS listos: patrón de greca repetible en horizontal. */
  meanderTile: (color: string = P.gold) => cssUrl(meander(60, 12, { color })),
}
