// Ilustraciones de batalla (vista cenital/3-4 estilizada) por táctica y pantallas de desenlace.
import { P, Svg, aquila, birds, f, flame, galley, moon, person, rays, rng, smoke, stars, sun, vignette, waves, cloud, ridge, vexillum } from './ornaments'
import { painted } from './painted'

export type TacticArtId =
  | 'testudo' | 'triplexAcies' | 'cavalryFlank' | 'feignedRetreat' | 'starvationSiege' | 'nightAssault' | 'encirclement'
  | 'ram' | 'boarding' | 'maneuver'
export type OutcomeArtId = 'crushing' | 'victory' | 'defeat' | 'disaster'

export const tacticArtIds: TacticArtId[] = ['testudo', 'triplexAcies', 'cavalryFlank', 'feignedRetreat', 'starvationSiege', 'nightAssault', 'encirclement', 'ram', 'boarding', 'maneuver']
export const outcomeArtIds: OutcomeArtId[] = ['crushing', 'victory', 'defeat', 'disaster']

const W = 300, H = 200
const titles: Record<TacticArtId, string> = {
  testudo: 'Testudo: la formación cierra los escudos', triplexAcies: 'Triple línea con reserva', cavalryFlank: 'La caballería flanquea al enemigo',
  feignedRetreat: 'Retirada fingida', starvationSiege: 'Asedio por hambre', nightAssault: 'Asalto nocturno', encirclement: 'Encerramiento del enemigo',
  ram: 'Embestida con el espolón', boarding: 'Abordaje con el corvus', maneuver: 'Maniobra naval envolvente',
}

type Pat = { roman: string; enemy: (c: string) => string; cav: string; pike: string; tort: string }
/** Patrones de soldado cenital: se rellenan rectángulos enteros (muy ligero). */
const patterns = (s: Svg): Pat => {
  const mk = (id: string, w: number, h: number, inner: string) => { s.def(`<pattern id="${id}" width="${w}" height="${h}" patternUnits="userSpaceOnUse">${inner}</pattern>`); return `url(#${id})` }
  const roman = mk(s.id('pr'), 9, 10, `<rect x="1" y="2.6" width="7" height="6.8" rx="1.8" fill="${P.red}" stroke="${P.gold}" stroke-width=".7"/><circle cx="4.5" cy="6" r="1.2" fill="${P.goldHi}"/><circle cx="4.5" cy="1.7" r="1.6" fill="${P.ironHi}" stroke="#000" stroke-opacity=".3" stroke-width=".3"/>`)
  const tort = mk(s.id('pt'), 8, 7, `<rect x=".5" y=".5" width="7" height="6" rx="1.6" fill="${P.red}" stroke="${P.gold}" stroke-width=".8"/><circle cx="4" cy="3.5" r="1.1" fill="${P.goldHi}"/><path d="M1.4 1.4H6.6" stroke="#fff" stroke-opacity=".3" stroke-width=".6"/>`)
  const cav = mk(s.id('pc'), 11, 14, `<ellipse cx="5.5" cy="7.4" rx="2.4" ry="5" fill="#6a4426"/><circle cx="5.5" cy="2.6" r="1.7" fill="#5a3a20"/><circle cx="5.5" cy="7" r="1.9" fill="${P.ironHi}"/><circle cx="3.2" cy="7.6" r="1.7" fill="${P.red}" stroke="${P.gold}" stroke-width=".4"/>`)
  const pike = mk(s.id('pk'), 7, 12, `<path d="M3.5 0V12" stroke="#5a3a20" stroke-width=".7"/><circle cx="3.5" cy="8" r="2.3" fill="#a8683e" stroke="${P.bronze}" stroke-width=".5"/><circle cx="3.5" cy="4.6" r="1.4" fill="${P.bronzeHi}"/>`)
  const enemy = (c: string) => mk(s.id('pe'), 8, 8, `<circle cx="4" cy="4.4" r="3.2" fill="${c}" stroke="#000" stroke-opacity=".35" stroke-width=".5"/><circle cx="4" cy="4.4" r="1" fill="#e0d8c0"/><circle cx="4" cy="1" r="1.2" fill="#c8956a"/>`)
  return { roman, enemy, cav, pike, tort }
}

const terrain = (s: Svg, a = '#9aa868', b = '#6e8048', seed = 4) => {
  const r = rng(seed)
  let o = `<rect width="${W}" height="${H}" fill="${s.lin([[0, a], [1, b]], 0, 0, 0.3, 1)}"/>`
  for (let i = 0; i < 12; i++) o += `<ellipse cx="${f(r() * W)}" cy="${f(r() * H)}" rx="${f(18 + r() * 30)}" ry="${f(6 + r() * 12)}" fill="${r() > 0.5 ? '#fff' : '#000'}" opacity="${f(0.04 + r() * 0.05)}"/>`
  return o
}

/** Bloque rectangular de tropas con sombra. */
const blk = (fill: string, x: number, y: number, w: number, h: number, rot = 0, cx = x + w / 2, cy = y + h / 2) =>
  `<g transform="rotate(${rot} ${f(cx)} ${f(cy)})"><rect x="${x + 1.5}" y="${y + 2.5}" width="${w}" height="${h}" rx="2" fill="#000" opacity=".28"/><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2" fill="${fill}"/><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2" fill="none" stroke="#000" stroke-opacity=".35" stroke-width=".8"/></g>`

/** Flecha curva de ataque con cabeza. */
const arrow = (x0: number, y0: number, cx: number, cy: number, x1: number, y1: number, col: string = P.goldHi, w = 3.2, dash = '') => {
  const a = Math.atan2(y1 - cy, x1 - cx), hs = w * 2.6
  const hx = (k: number, off: number) => f(x1 + Math.cos(a + k) * off)
  const hy = (k: number, off: number) => f(y1 + Math.sin(a + k) * off)
  const bx = x1 - Math.cos(a) * hs * 0.6, by = y1 - Math.sin(a) * hs * 0.6
  const d = `M${x0} ${y0}Q${cx} ${cy} ${f(bx)} ${f(by)}`
  const head = `M${f(x1 + Math.cos(a) * hs * 0.5)} ${f(y1 + Math.sin(a) * hs * 0.5)}L${hx(2.5, hs)} ${hy(2.5, hs)}L${hx(-2.5, hs)} ${hy(-2.5, hs)}Z`
  return `<path d="${d}" stroke="#000" stroke-opacity=".45" stroke-width="${w + 2}" fill="none" stroke-linecap="round"${dash ? ` stroke-dasharray="${dash}"` : ''}/><path d="${d}" stroke="${col}" stroke-width="${w}" fill="none" stroke-linecap="round"${dash ? ` stroke-dasharray="${dash}"` : ''}/><path d="${head}" fill="${col}" stroke="#000" stroke-opacity=".45" stroke-width="1"/>`
}
const GOLD = P.goldHi, FOE = '#e8604a'

const scatter = (c: string, n: number, x: number, y: number, w: number, h: number, seed: number) => {
  const r = rng(seed); let body = '', head = ''
  for (let i = 0; i < n; i++) {
    const px = x + r() * w, py = y + r() * h
    body += `M${f(px - 2.7)} ${f(py)}a2.7 2.7 0 1 0 5.4 0a2.7 2.7 0 1 0-5.4 0`
    head += `M${f(px - 1.2)} ${f(py - 2)}a1.2 1.2 0 1 0 2.4 0a1.2 1.2 0 1 0-2.4 0`
  }
  return `<path d="${body}" fill="${c}" stroke="#000" stroke-opacity=".4" stroke-width=".5"/><path d="${head}" fill="#d9a27a"/>`
}
const trees = (pts: [number, number, number][], seed = 2) => {
  const r = rng(seed)
  return pts.map(([x, y, k]) => `<circle cx="${x + 2}" cy="${y + 3}" r="${k}" fill="#000" opacity=".25"/><circle cx="${x}" cy="${y}" r="${k}" fill="${r() > 0.5 ? P.cypress : '#4e7040'}"/><circle cx="${f(x - k * 0.25)}" cy="${f(y - k * 0.25)}" r="${f(k * 0.55)}" fill="${P.cypressHi}" opacity=".6"/>`).join('')
}

const wrapTactic = (id: TacticArtId, fn: (s: Svg, p: Pat) => void, night = false) => {
  const s = new Svg('tc', W, H, titles[id])
  const p = patterns(s)
  fn(s, p)
  s.add(vignette(s, night ? 0.6 : 0.42))
  return s.out()
}

export const tacticArt = (id: TacticArtId): string => painted(`tactics/${id}`, titles[id]) ?? tacticSvg(id)
const tacticSvg = (id: TacticArtId): string => {
  switch (id) {
    case 'testudo': return wrapTactic(id, (s, p) => {
      s.add(terrain(s, '#a8b070', '#7a8a50', 5), trees([[24, 30, 11], [270, 60, 13], [30, 170, 10]]))
      s.add(scatter('#3f6e8c', 46, 22, 14, 256, 70, 9), scatter(FOE, 6, 30, 22, 240, 50, 3))
      s.add(arrow(60, 40, 70, 86, 104, 116, FOE), arrow(150, 28, 150, 84, 150, 112, FOE), arrow(240, 42, 232, 88, 196, 116, FOE))
      // lanzas arrojadizas rebotando en la tortuga
      s.add(`<path d="M88 84L112 120M130 78L140 112M170 80L162 114M212 86L190 118M148 84L152 108" stroke="#5a3a20" stroke-width="1.4"/>`)
      s.add(blk(p.tort, 96, 116, 108, 52), `<rect x="96" y="116" width="108" height="52" rx="2" fill="${s.lin([[0, '#fff', 0.2], [0.5, '#fff', 0], [1, '#000', 0.25]])}"/>`)
      s.add(`<path d="M104 112Q150 104 196 112" stroke="${P.goldHi}" stroke-width="1.2" fill="none" opacity=".6"/>`)
      s.add(`<rect x="94" y="114" width="112" height="56" rx="4" fill="none" stroke="${P.goldHi}" stroke-width="1.6" stroke-dasharray="3 3" opacity=".7"/>`)
      s.add(vexillum(150, 188, 28), person(60, 180, 18, P.red, P.skin, 2), person(244, 182, 18, P.red, P.skin, 2))
    })
    case 'triplexAcies': return wrapTactic(id, (s, p) => {
      s.add(terrain(s, '#b4b078', '#8a8a54', 8), trees([[16, 100, 12], [286, 110, 12]]))
      // enemigo
      s.add(blk(p.enemy('#8a3a54'), 40, 14, 220, 24), scatter('#8a3a54', 10, 40, 8, 220, 10, 21))
      s.add(arrow(90, 56, 90, 48, 92, 42, FOE, 2.6), arrow(210, 56, 210, 48, 208, 42, FOE, 2.6))
      // hastati
      for (let i = 0; i < 5; i++) s.add(blk(p.roman, 28 + i * 50, 80, 34, 20))
      // principes (tablero de ajedrez)
      for (let i = 0; i < 4; i++) s.add(blk(p.roman, 53 + i * 50, 112, 34, 20))
      // triarii (reserva)
      for (let i = 0; i < 5; i++) s.add(blk(p.tort, 28 + i * 50, 146, 34, 18))
      s.add(arrow(150, 74, 150, 62, 150, 50, GOLD, 3.4))
      s.add(`<path d="M14 90V158M286 90V158" stroke="${P.goldHi}" stroke-width="1" opacity=".5"/>`)
      s.add(`<path d="M20 104H34M20 136H34M20 168H34" stroke="${P.goldHi}" stroke-width="1.4" opacity=".7"/>`)
      s.add(vexillum(150, 192, 22), vexillum(60, 192, 18, P.purple), vexillum(240, 192, 18, P.purple))
    })
    case 'cavalryFlank': return wrapTactic(id, (s, p) => {
      s.add(terrain(s, '#c0b878', '#968a50', 14), trees([[150, 190, 8]]))
      s.add(blk(p.pike, 90, 22, 120, 50), `<rect x="90" y="22" width="120" height="50" rx="2" fill="${s.lin([[0, '#000', 0.0], [1, '#000', 0.12]])}"/>`)
      s.add(blk(p.roman, 100, 128, 100, 22), blk(p.roman, 100, 154, 100, 20))
      s.add(blk(p.cav, 20, 108, 34, 40, -16), blk(p.cav, 246, 108, 34, 40, 16))
      s.add(arrow(36, 106, 14, 40, 84, 30, GOLD, 3.6), arrow(264, 106, 286, 40, 216, 30, GOLD, 3.6))
      s.add(arrow(150, 122, 150, 100, 150, 82, GOLD, 3, '6 4'))
      s.add(`<path d="M84 46V70M216 46V70" stroke="${FOE}" stroke-width="1.4" opacity=".8"/>`)
      s.add(vexillum(150, 192, 22))
    })
    case 'feignedRetreat': return wrapTactic(id, (s, p) => {
      s.add(terrain(s, '#a6b070', '#76884c', 17), trees([[18, 70, 14], [38, 50, 12], [28, 100, 13], [284, 62, 14], [266, 86, 12], [290, 100, 13], [20, 130, 12], [282, 134, 12]]))
      // reservas ocultas
      s.add(blk(p.roman, 34, 60, 24, 38, 0), blk(p.roman, 242, 60, 24, 38, 0))
      s.add(trees([[46, 70, 10], [256, 72, 10], [40, 92, 9], [262, 94, 9]]))
      s.add(arrow(60, 82, 100, 82, 120, 90, GOLD, 3.2), arrow(240, 82, 200, 82, 180, 90, GOLD, 3.2))
      // romanos que se repliegan
      s.add(blk(p.roman, 112, 126, 76, 20), blk(p.roman, 120, 152, 60, 18))
      s.add(arrow(150, 124, 150, 118, 150, 112, GOLD, 2.4, '3 4'), arrow(150, 178, 150, 186, 150, 192, GOLD, 3, '5 4'))
      // enemigo desordenado
      s.add(scatter('#3f6e8c', 38, 60, 14, 180, 60, 31), scatter(FOE, 6, 70, 20, 160, 40, 8))
      s.add(arrow(150, 40, 150, 70, 150, 100, FOE, 3.6))
      s.add(`<path d="M104 118L196 118" stroke="${P.goldHi}" stroke-width="1" stroke-dasharray="2 4" opacity=".6"/>`)
    })
    case 'starvationSiege': return wrapTactic(id, (s) => {
      s.add(terrain(s, '#b8aa74', '#8a7a4a', 23), trees([[20, 24, 10], [280, 30, 11], [24, 176, 10], [278, 172, 11]]))
      // anillos de circunvalación
      s.add(`<circle cx="150" cy="100" r="86" fill="none" stroke="#000" stroke-opacity=".3" stroke-width="6"/><circle cx="150" cy="100" r="86" fill="none" stroke="#6b4a2a" stroke-width="3" stroke-dasharray="2 3"/><circle cx="150" cy="100" r="70" fill="none" stroke="#6b4a2a" stroke-width="2.4" stroke-dasharray="2 3"/>`)
      s.add(`<circle cx="150" cy="100" r="78" fill="none" stroke="#4a3a28" stroke-opacity=".5" stroke-width="6"/>`)
      // campamentos
      const tent = (x: number, y: number, c: string = P.marble) => `<path d="M${x - 7} ${y + 5}L${x} ${y - 6}L${x + 7} ${y + 5}Z" fill="${c}" stroke="#4a3a28" stroke-width=".7"/><path d="M${x} ${y - 6}L${x + 7} ${y + 5}H${x}Z" fill="#000" opacity=".2"/>`
      for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 + 0.2; s.add(tent(150 + Math.cos(a) * 92, 100 + Math.sin(a) * 92, i % 3 ? P.marble : '#e8c8a0')) }
      s.add(`<g transform="translate(150 12)">${tent(0, 0, P.red)}</g>`)
      // ciudad
      s.add(`<circle cx="150" cy="100" r="46" fill="#000" opacity=".3" transform="translate(2 3)"/><circle cx="150" cy="100" r="46" fill="${P.marbleLo}" stroke="${P.marbleDk}" stroke-width="5"/><circle cx="150" cy="100" r="40" fill="${s.rad([[0, '#d8b080'], [1, '#a8784c']])}"/>`)
      for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; s.add(`<circle cx="${f(150 + Math.cos(a) * 46)}" cy="${f(100 + Math.sin(a) * 46)}" r="5.4" fill="${P.marble}" stroke="${P.marbleDk}" stroke-width="1"/>`) }
      s.add(`<path d="M110 100H190M150 60V140" stroke="#8a5a32" stroke-width="3"/>`)
      const roof = (x: number, y: number, w: number, c: string) => `<rect x="${x}" y="${y}" width="${w}" height="${w * 0.8}" fill="${c}"/><path d="M${x} ${y}L${x + w} ${y + w * 0.8}M${x + w} ${y}L${x} ${y + w * 0.8}" stroke="#000" stroke-opacity=".2" stroke-width=".7"/>`
      s.add(roof(116, 66, 14, P.terra), roof(138, 70, 8, P.terraHi), roof(160, 66, 18, P.terraLo), roof(122, 108, 16, P.terra), roof(150, 112, 12, P.terraHi), roof(168, 108, 14, P.terra), roof(130, 84, 10, P.terraLo))
      // granero vacío y humo
      s.add(`<path d="M168 82l12-3v9l-12 3z" fill="#e8c880"/>`, smoke(180, 92, 3, 0.5, '#5a5048', 0.5))
      s.add(`<g transform="translate(150 100)"><path d="M-10 6Q0 -4 10 6Z" fill="#e8c880" stroke="#8a6a3a"/><path d="M-4 -2L4 -6" stroke="#8a6a3a" stroke-width="1.4"/></g>`)
    })
    case 'nightAssault': return wrapTactic(id, (s) => {
      s.add(`<rect width="${W}" height="${H}" fill="${s.lin([[0, '#0c1630'], [0.5, '#1d2a4a'], [1, '#2a2f3c']])}"/>`, stars(W, 80, 40, 12), moon(s, 240, 34, 10))
      s.add(ridge(W, 76, 22, 3, '#141c30', 100))
      // muralla
      s.add(`<rect y="62" width="${W}" height="56" fill="${s.lin([[0, '#6a6f80'], [1, '#383c4c']])}"/>`)
      for (let x = 0; x < W; x += 20) s.add(`<rect x="${x + 2}" y="52" width="11" height="12" fill="#6a6f80"/>`)
      for (let y = 74; y < 116; y += 10) s.add(`<path d="M0 ${y}H${W}" stroke="#20242e" stroke-opacity=".5" stroke-width=".8"/>`)
      s.add(`<rect x="124" y="56" width="52" height="62" fill="#262a38"/><path d="M130 118V84A20 20 0 0 1 170 84V118Z" fill="#0a0c14"/>`)
      // antorchas en el adarve (defensores)
      for (const x of [30, 90, 210, 270]) s.add(`<circle cx="${x}" cy="58" r="16" fill="${s.rad([[0, '#ffb04a', 0.55], [1, '#ffb04a', 0]])}"/>`, flame(x, 60, 0.45))
      // escalas con silueta
      for (const [x, a] of [[44, -8], [96, 6], [204, -6], [258, 8]] as [number, number][]) {
        s.add(`<g transform="rotate(${a} ${x} 150)"><path d="M${x - 5} 160V62M${x + 5} 160V62" stroke="#6b4a2a" stroke-width="2.4"/><path d="${Array.from({ length: 10 }, (_, i) => `M${x - 5} ${70 + i * 9}H${x + 5}`).join('')}" stroke="#4a3018" stroke-width="1.4"/></g>`)
        for (let k = 0; k < 3; k++) s.add(person(x + (a > 0 ? 2 : -2) * k, 150 - k * 28, 14, '#2a1c1c', '#c8956a'))
      }
      // legionarios en la oscuridad con antorchas
      s.add(`<rect y="150" width="${W}" height="50" fill="${s.lin([[0, '#1c2232'], [1, '#0a0c14']])}"/>`)
      for (let i = 0; i < 13; i++) s.add(person(14 + i * 23, 184 + (i % 2) * 8, 19, i % 3 ? '#5a1e1c' : '#3a1414', '#a67550', i % 4 === 0 ? 2 : 0))
      for (const x of [50, 140, 232]) s.add(`<circle cx="${x}" cy="172" r="14" fill="${s.rad([[0, '#ffb04a', 0.5], [1, '#ffb04a', 0]])}"/>`, flame(x, 176, 0.4))
    }, true)
    case 'encirclement': return wrapTactic(id, (s, p) => {
      s.add(terrain(s, '#b4ae72', '#868a4e', 29), trees([[20, 28, 12], [280, 176, 12]]))
      s.add(`<ellipse cx="150" cy="92" rx="70" ry="42" fill="none" stroke="${P.goldHi}" stroke-width="1.4" stroke-dasharray="3 4" opacity=".6"/>`)
      s.add(blk(p.enemy('#8a3a54'), 104, 66, 92, 48))
      s.add(`<rect x="104" y="66" width="92" height="48" rx="2" fill="${s.lin([[0, '#000', 0], [1, '#000', 0.12]])}"/>`)
      // media luna de infantería (centro hundido)
      s.add(blk(p.roman, 96, 138, 108, 18), blk(p.roman, 70, 128, 22, 22, -18), blk(p.roman, 208, 128, 22, 22, 18))
      // cuernos de caballería que se cierran por detrás
      s.add(blk(p.cav, 30, 100, 26, 34, -10), blk(p.cav, 244, 100, 26, 34, 10), blk(p.cav, 112, 14, 30, 26, 0), blk(p.cav, 158, 14, 30, 26, 0))
      s.add(arrow(40, 98, 22, 40, 118, 38, GOLD, 3.4), arrow(260, 98, 278, 40, 182, 38, GOLD, 3.4))
      s.add(arrow(150, 134, 150, 116, 150, 104, GOLD, 3.2))
      s.add(arrow(90, 56, 100, 60, 106, 66, GOLD, 2.4), arrow(210, 56, 200, 60, 194, 66, GOLD, 2.4))
      s.add(`<path d="M120 62L108 52M180 62L192 52M100 90L88 90M200 90L212 90" stroke="${FOE}" stroke-width="2"/>`)
    })
    case 'ram': return wrapTactic(id, (s) => {
      s.add(`<rect width="${W}" height="${H}" fill="${s.lin([[0, '#9cc4d8'], [0.35, '#d6e6e0'], [0.36, '#3e7a98'], [1, '#17405a']])}"/>`, sun(s, 240, 40, 12), cloud(60, 34, 1.2), cloud(170, 22, 0.9))
      s.add(ridge(W, 70, 16, 6, '#7a9a8a', 74), waves(W, 82, 10, '#d8ecf2', '#7fb0c6', 8))
      // nave enemiga en horizontal; romana apuntando desde abajo
      s.add(galley(130, 110, 1.15, '#4a5a62', '#d8ccb0', P.bronze))
      s.add(`<g transform="translate(60 176) rotate(-27)">${galley(0, 0, 0.95, P.terra, P.red, P.gold)}</g>`)
      s.add(`<path d="M60 178C100 168 140 144 164 126" stroke="#fff" stroke-width="9" opacity=".28" fill="none" stroke-linecap="round"/>`)
      s.add(`<ellipse cx="166" cy="124" rx="26" ry="8" fill="#fff" opacity=".7"/><ellipse cx="166" cy="120" rx="18" ry="6" fill="#fff" opacity=".8"/>`)
      s.add(`<path d="M148 124l-10-18M170 118l-2-24M180 124l12-18M156 122l-18-4M184 122l18 0" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".85"/><path d="M138 106l24 14M196 108l-24 12" stroke="#6b4a2a" stroke-width="2.4" opacity=".9"/>`)
      s.add(`<circle cx="246" cy="118" r="3" fill="#6b4a2a"/><circle cx="260" cy="130" r="2" fill="#6b4a2a"/>`)
    })
    case 'boarding': return wrapTactic(id, (s) => {
      s.add(`<rect width="${W}" height="${H}" fill="${s.lin([[0, '#8cb4cc'], [0.3, '#d6e6e0'], [0.31, '#3e7a98'], [1, '#17405a']])}"/>`, sun(s, 40, 36, 12), cloud(220, 28, 1.2))
      s.add(waves(W, 66, 12, '#d8ecf2', '#7fb0c6', 5))
      s.add(galley(210, 100, 1.05, '#4a5a62', '#d8ccb0', P.bronze))
      s.add(`<g transform="translate(300 0) scale(-1 1)">${galley(190, 160, 1.15, P.terra, P.red, P.gold)}</g>`)
      // pasarela corvus
      s.add(`<path d="M140 124L196 98" stroke="#2e1e0e" stroke-width="9" stroke-linecap="round"/><path d="M140 124L196 98" stroke="#a47a46" stroke-width="6" stroke-linecap="round"/><path d="M190 96L206 94L198 104Z" fill="${P.ironHi}" stroke="#000" stroke-opacity=".5"/>`)
      for (let i = 0; i < 4; i++) s.add(person(150 + i * 12, 122 - i * 6.4, 14, P.red, '#d9a27a', 2))
      s.add(arrow(60, 176, 70, 150, 108, 134, GOLD, 3.2))
      s.add(`<path d="M196 98C230 70 250 74 270 80" stroke="#fff" stroke-opacity=".35" stroke-width="1" fill="none" stroke-dasharray="2 3"/>`)
      s.add(person(226, 86, 14, '#3a5a8a', '#c8956a', 2), person(244, 90, 14, '#8a3a54', '#c8956a', 2))
    })
    case 'maneuver': return wrapTactic(id, (s) => {
      s.add(`<rect width="${W}" height="${H}" fill="${s.lin([[0, '#5f9cc0'], [1, '#17405a']])}"/>`, waves(W, 30, 18, '#d8ecf2', '#7fb0c6', 11))
      // estelas y arcos de envolvimiento
      s.add(`<path d="M30 170C60 100 120 70 210 80" stroke="#fff" stroke-width="2" stroke-dasharray="5 4" fill="none" opacity=".7"/><path d="M270 176C250 110 220 70 170 66" stroke="#fff" stroke-width="2" stroke-dasharray="5 4" fill="none" opacity=".7"/>`)
      s.add(`<path d="M44 178C70 120 110 96 150 94" stroke="#fff" stroke-width="7" opacity=".28" fill="none" stroke-linecap="round"/><path d="M256 184C232 130 200 104 162 98" stroke="#fff" stroke-width="7" opacity=".28" fill="none" stroke-linecap="round"/>`)
      s.add(galley(150, 76, 0.95, '#4a5a62', '#d8ccb0', P.bronze), `<g transform="translate(300 0) scale(-1 1)">${galley(206, 62, 0.7, '#3a4a58', '#2a2a2e', P.bronze)}</g>`)
      s.add(`<g transform="translate(70 120) rotate(-38)">${galley(0, 0, 0.9, P.terra, P.red, P.gold)}</g>`, `<g transform="translate(232 128) rotate(-142)">${galley(0, 0, 0.9, P.terra, P.red, P.gold)}</g>`, galley(150, 172, 1, P.terra, P.red, P.gold))
      s.add(arrow(60, 160, 70, 112, 118, 100, GOLD, 3.2), arrow(244, 164, 240, 116, 192, 102, GOLD, 3.2))
    })
  }
}

// ───────────────────────── Desenlaces ─────────────────────────
const ot: Record<OutcomeArtId, string> = {
  crushing: 'Victoria aplastante', victory: 'Victoria', defeat: 'Derrota', disaster: 'Desastre',
}

const laurelRing = (s: Svg, cx: number, cy: number, r: number, c = P.cypressHi) => {
  const g = s.lin([[0, c], [1, P.cypressLo]], 0, 0, 1, 1)
  let o = ''
  for (let side = -1; side <= 1; side += 2) for (let i = 0; i < 9; i++) {
    const t = i / 8, a = (90 + side * (20 + t * 120)) * Math.PI / 180, x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r, rot = a * 180 / Math.PI + (side < 0 ? -90 : 90)
    o += `<path d="M0 0C4 -3 10 -3 13 0C10 3 4 3 0 0Z" transform="translate(${f(x)} ${f(y)}) rotate(${f(rot + 20)})" fill="${g}"/><path d="M0 0C4 -3 10 -3 13 0C10 3 4 3 0 0Z" transform="translate(${f(x)} ${f(y)}) rotate(${f(rot - 30)})" fill="${g}" opacity=".85"/>`
  }
  return o
}

export const outcomeArt = (id: OutcomeArtId): string => {
  const img = painted(`outcomes/${id}`, ot[id])
  if (img) return img
  const s = new Svg('oc', W, H, ot[id])
  switch (id) {
    case 'crushing': {
      s.add(`<rect width="${W}" height="${H}" fill="${s.lin([[0, '#f2b84a'], [0.6, '#f8dc92'], [1, '#c8a050']])}"/>`)
      s.add(rays(150, 100, 18, 220, '#fff6c8', 0.28))
      s.add(sun(s, 150, 96, 20, '#fffbe6', '#ffd070'))
      s.add(ridge(W, 160, 20, 9, '#8a7a44', H))
      s.add(`<path d="M0 168C80 156 220 158 300 166V200H0Z" fill="${s.lin([[0, '#6a5a30'], [1, '#2e2612']])}"/>`)
      s.add(laurelRing(s, 150, 96, 62, P.cypress))
      s.add(aquila(s, 150, 150, 1.25))
      // estandartes enemigos rotos a los pies
      for (const [x, a] of [[64, -52], [236, 52], [96, -70], [204, 70]] as [number, number][]) s.add(`<g transform="rotate(${a} ${x} 184)"><path d="M${x} 184V150" stroke="#4a3a28" stroke-width="2.4"/><path d="M${x} 152H${x + 14}L${x + 10} 160L${x + 14} 168H${x}Z" fill="#7a2a54"/></g>`)
      s.add(vexillum(40, 186, 56), vexillum(260, 186, 56), birds([[60, 40], [72, 46], [240, 36]], '#5a4a28'))
      break
    }
    case 'victory': {
      s.add(`<rect width="${W}" height="${H}" fill="${s.lin([[0, '#e08a5a'], [0.5, '#f4c890'], [1, '#d8b070']])}"/>`)
      s.add(sun(s, 220, 90, 14, '#fff2c8', '#ffb060'), cloud(70, 40, 1.4, '#fff', 0.5))
      s.add(ridge(W, 136, 26, 12, '#8a7a5a', H), ridge(W, 150, 16, 4, '#6a6a44', H, 30))
      s.add(`<path d="M0 164C100 156 200 160 300 164V200H0Z" fill="${s.lin([[0, '#7a6a3c'], [1, '#2e2612']])}"/>`)
      s.add(aquila(s, 150, 160, 1.1), vexillum(100, 170, 70), vexillum(210, 170, 70))
      for (let i = 0; i < 9; i++) s.add(person(30 + i * 30 + (i % 2) * 6, 184 + (i % 3) * 4, 22, i % 2 ? P.red : '#7a2a24', '#c8956a', i % 3 === 0 ? 1 : 2))
      s.add(birds([[70, 30], [84, 36], [250, 24]], '#5a4a28'))
      break
    }
    case 'defeat': {
      s.add(`<rect width="${W}" height="${H}" fill="${s.lin([[0, '#4a4a58'], [0.6, '#8a7a7a'], [1, '#a08870']])}"/>`)
      s.add(cloud(70, 34, 2, '#3a3a44', 0.6), cloud(210, 24, 2.2, '#3a3a44', 0.55), cloud(260, 60, 1.4, '#3a3a44', 0.4))
      // lluvia
      let rain = ''; const r = rng(5)
      for (let i = 0; i < 40; i++) { const x = r() * W, y = r() * H; rain += `M${f(x)} ${f(y)}l-5 14` }
      s.add(`<path d="${rain}" stroke="#d0d8e0" stroke-width=".8" opacity=".35"/>`)
      s.add(ridge(W, 140, 20, 15, '#5a5058', H), `<path d="M0 166C100 158 200 164 300 160V200H0Z" fill="${s.lin([[0, '#4a4038'], [1, '#1c1814']])}"/>`)
      s.add(`<g transform="rotate(-16 150 170)">${aquila(s, 150, 170, 1.0)}</g>`)
      s.add(`<path d="M214 168V112" stroke="#4a3a28" stroke-width="2.4"/><path d="M214 112H234L226 122L234 132L214 128Z" fill="#6a1e1a"/>`)
      for (let i = 0; i < 7; i++) s.add(person(20 + i * 22 - (i > 3 ? 0 : 0), 186 + (i % 2) * 6, 20, '#4a3030', '#a67550', 0))
      s.add(`<path d="M60 150L80 190M96 156L120 192M240 150L222 188" stroke="#4a3a28" stroke-width="1.6"/>`)
      break
    }
    case 'disaster': {
      s.add(`<rect width="${W}" height="${H}" fill="${s.lin([[0, '#1a0f10'], [0.55, '#5a1e16'], [1, '#c8501e']])}"/>`)
      s.add(`<circle cx="150" cy="140" r="120" fill="${s.rad([[0, '#ff8a2a', 0.5], [1, '#ff8a2a', 0]])}"/>`)
      s.add(smoke(60, 150, 7, 1.7, '#140c0c', 0.7), smoke(250, 150, 7, 1.6, '#140c0c', 0.65), smoke(160, 120, 5, 1.5, '#140c0c', 0.5))
      s.add(ridge(W, 150, 18, 19, '#2a1412', H), `<path d="M0 168C100 160 200 166 300 162V200H0Z" fill="${s.lin([[0, '#2a1814'], [1, '#0c0606']])}"/>`)
      for (const x of [40, 80, 220, 262]) s.add(flame(x, 156, 1.1))
      s.add(`<path d="M30 176L270 176" stroke="#ff8a2a" stroke-width="1" opacity=".25"/>`)
      // águila caída
      s.add(`<g transform="rotate(78 150 176)">${aquila(s, 150, 176, 1.15)}</g>`)
      // lanzas rotas y escudos
      s.add(`<path d="M48 190L80 172M220 192L262 178M112 192L136 188" stroke="#6b4a2a" stroke-width="2.4"/><circle cx="196" cy="188" r="9" fill="#7a2a24" stroke="${P.goldLo}" stroke-width="1.4"/><circle cx="92" cy="186" r="8" fill="#5a1e1a" stroke="${P.goldLo}" stroke-width="1.4"/>`)
      // cuervos
      s.add(`<g fill="#0c0808">${[[60, 60], [90, 44], [200, 56], [230, 40], [150, 30]].map(([x, y]) => `<path d="M${x - 7} ${y}Q${x - 3} ${y - 6} ${x} ${y}Q${x + 3} ${y - 6} ${x + 7} ${y}Q${x} ${y + 2} ${x - 7} ${y}Z"/>`).join('')}</g>`)
      s.add(stars(W, 30, 8, 3))
      break
    }
  }
  s.add(vignette(s, id === 'disaster' ? 0.65 : 0.4))
  return s.out()
}

