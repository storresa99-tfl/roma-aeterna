// Ilustraciones de eventos: aleatorios (§14.3) y grandes momentos históricos (§14.2). viewBox 300×200.
import { P, Svg, aquila, birds, cloud, columns, cypress, f, flame, galley, hut, moon, person, pine, ridge, rng, rays, shadow, smoke, stars, sun, temple, tower, vexillum, vignette, wall, waves } from './ornaments'
import { sprite } from './units'
import { painted } from './painted'

export type EventArtKind =
  | 'plague' | 'fire' | 'flood' | 'harvest' | 'drought' | 'omen' | 'embassy' | 'scandal' | 'pirates' | 'mine' | 'secession' | 'vestal' | 'philosopher'
  | 'founding' | 'gallicSack' | 'alps' | 'zama' | 'rubicon' | 'actium' | 'sack410' | 'fall476'

export const eventArtKinds: EventArtKind[] = [
  'plague', 'fire', 'flood', 'harvest', 'drought', 'omen', 'embassy', 'scandal', 'pirates', 'mine', 'secession', 'vestal', 'philosopher',
  'founding', 'gallicSack', 'alps', 'zama', 'rubicon', 'actium', 'sack410', 'fall476',
]
/** Alias frecuentes de ids de evento (inglés/castellano) → arte. */
export const eventArtAliases: Record<string, EventArtKind> = {
  plebsSecession: 'secession', plebs: 'secession', vaga: 'secession', strike: 'secession', flood_tiber: 'flood', tiberFlood: 'flood', goodHarvest: 'harvest', badHarvest: 'drought',
  prodigy: 'omen', prodigio: 'omen', ambassador: 'embassy', ambaja: 'embassy', ambassadors: 'embassy', vestalAccused: 'vestal', greekPhilosopher: 'philosopher', filosofo: 'philosopher',
  mineDiscovery: 'mine', piratas: 'pirates', peste: 'plague', incendio: 'fire', inundacion: 'flood', sequia: 'drought', cosecha: 'harvest', escandalo: 'scandal',
  fundacion: 'founding', saqueoGalo: 'gallicSack', alpes: 'alps', anibal: 'alps', hannibal: 'alps', cannae: 'zama', saco410: 'sack410', alaric: 'sack410', caida476: 'fall476', fall: 'fall476',
}
export const resolveEventArt = (id: string): EventArtKind | undefined =>
  (eventArtKinds as string[]).includes(id) ? (id as EventArtKind) : eventArtAliases[id]

const W = 300, H = 200
const names: Record<EventArtKind, string> = {
  plague: 'Una peste golpea la ciudad', fire: 'Incendio en la ciudad', flood: 'El Tíber se desborda', harvest: 'Buena cosecha', drought: 'Sequía', omen: 'Un prodigio en el cielo',
  embassy: 'Llega una embajada', scandal: 'Escándalo de un senador', pirates: 'Piratas en el mar', mine: 'Descubrimiento de una mina', secession: 'Secesión de la plebe', vestal: 'Una vestal acusada', philosopher: 'Llega un filósofo griego',
  founding: 'La fundación de Roma', gallicSack: 'El saqueo galo (390 a. C.)', alps: 'Aníbal cruza los Alpes (218 a. C.)', zama: 'Batalla de Zama (202 a. C.)', rubicon: 'César cruza el Rubicón (49 a. C.)',
  actium: 'Batalla de Accio (31 a. C.)', sack410: 'Saqueo de Roma por Alarico (410 d. C.)', fall476: 'La caída de Occidente (476 d. C.)',
}

const insula = (x: number, y: number, w: number, h: number, wall_ = P.terra, roof = P.terraLo, lit = false) => {
  let o = `<rect x="${x}" y="${y - h}" width="${w}" height="${h}" fill="${wall_}"/><rect x="${x + w * 0.55}" y="${y - h}" width="${w * 0.45}" height="${h}" fill="#000" opacity=".16"/><path d="M${x - 2} ${y - h}H${x + w + 2}L${x + w - 2} ${y - h - 5}H${x + 2}Z" fill="${roof}"/>`
  let win = ''
  for (let r = 0; r < Math.floor(h / 14); r++) for (let c = 0; c < Math.floor(w / 12); c++) win += `M${f(x + 4 + c * 12)} ${f(y - h + 6 + r * 14)}h5v7h-5z`
  o += `<path d="${win}" fill="${lit ? '#ffcf6a' : P.ink2}" opacity="${lit ? 0.95 : 0.8}"/>`
  return o
}
const wheat = (x: number, y: number, n: number, col = '#e0b64a', seed = 1, hgt = 16) => {
  const r = rng(seed); let stems = '', ears = ''
  for (let i = 0; i < n; i++) { const px = x + i * 4 + r() * 3, h = hgt * (0.8 + r() * 0.4); stems += `M${f(px)} ${y}Q${f(px + 1)} ${f(y - h / 2)} ${f(px + (r() - 0.5) * 3)} ${f(y - h)}`; ears += `M${f(px + (r() - 0.5) * 3)} ${f(y - h)}l-1.6 -4l1.6 -1.6l1.6 1.6Z` }
  return `<path d="${stems}" stroke="${col}" stroke-width=".9" fill="none"/><path d="${ears}" fill="${col}"/>`
}
const ground = (s: Svg, y: number, a: string, b: string) => `<path d="M0 ${y}C80 ${y - 8} 200 ${y + 6} 300 ${y - 2}V200H0Z" fill="${s.v(a, b)}"/>`
const skyR = (s: Svg, a: string, b: string, c?: string) => `<rect width="${W}" height="${H}" fill="${c ? s.lin([[0, a], [0.55, b], [1, c]]) : s.v(a, b)}"/>`
const place = (inner: string, x: number, y: number, k: number, flip = false) => `<g transform="translate(${x} ${y}) scale(${flip ? -k : k} ${k})">${inner}</g>`
/** Define una figura una vez y la reutiliza con <use>. */
const reuse = (s: Svg, inner: string) => {
  const id = s.id('u'); s.def(`<g id="${id}">${inner}</g>`)
  return (x: number, y: number, k: number, flip = false) => `<use href="#${id}" transform="translate(${x} ${y}) scale(${flip ? -k : k} ${k})"/>`
}

const scene = (kind: EventArtKind, s: Svg) => {
  switch (kind) {
    case 'plague': {
      s.add(skyR(s, '#5e7a58', '#c4c27a', '#a8a060'), moon(s, 230, 40, 14), cloud(70, 36, 1.8, '#3a4a34', 0.45))
      s.add(ridge(W, 120, 22, 7, '#4a5a44', H))
      for (const [x, h, c] of [[10, 60, '#7a6a4a'], [64, 74, '#6a5a3e'], [120, 56, '#7a6a4a'], [186, 70, '#6a5a3e'], [246, 62, '#7a6a4a']] as [number, number, string][]) s.add(insula(x, 150, 50, h, c, '#4a3a26'))
      s.add(ground(s, 150, '#6a5e42', '#2e281a'))
      s.add(`<circle cx="150" cy="160" r="34" fill="${s.rad([[0, '#ff9a3a', 0.6], [1, '#ff9a3a', 0]])}"/><path d="M122 166L178 166L170 176L130 176Z" fill="#3a2812"/><path d="M128 164L172 156M128 156L172 164" stroke="#5a3a1c" stroke-width="4"/>`, flame(140, 160, 0.9), flame(158, 160, 1.1), flame(172, 162, 0.7), smoke(152, 130, 6, 1.2, '#241e1a', 0.55))
      s.add(person(60, 188, 34, '#2a2824', '#b8906c', 0), person(96, 190, 30, '#3a2a24', '#b8906c', 0), person(214, 188, 34, '#2a2824', '#b8906c', 0), person(250, 190, 28, '#3a342a', '#b8906c', 0))
      s.add(`<g fill="#0c0a08">${[[40, 70], [60, 56], [250, 80], [270, 62]].map(([x, y]) => `<path d="M${x - 7} ${y}Q${x - 3} ${y - 6} ${x} ${y}Q${x + 3} ${y - 6} ${x + 7} ${y}Q${x} ${y + 2} ${x - 7} ${y}Z"/>`).join('')}</g>`)
      break
    }
    case 'fire': {
      s.add(skyR(s, '#1a0e12', '#7a2a1a', '#f08a2a'), stars(W, 60, 12, 5))
      s.add(smoke(80, 100, 8, 1.6, '#150d0d', 0.7), smoke(210, 100, 8, 1.5, '#150d0d', 0.65))
      s.add(insula(10, 160, 64, 84, '#8a4a30', '#4a2418', true), insula(88, 160, 56, 100, '#9a5636', '#4a2418', true), insula(158, 160, 60, 78, '#8a4a30', '#4a2418', true), insula(232, 160, 60, 92, '#9a5636', '#4a2418', true))
      for (const [x, y, k] of [[40, 90, 1.7], [114, 64, 2.1], [186, 90, 1.5], [260, 76, 1.9], [24, 120, 1.1], [200, 130, 1.1], [100, 120, 1.2]] as [number, number, number][]) s.add(`<circle cx="${x}" cy="${y - 10}" r="${28 * k * 0.5}" fill="${s.rad([[0, '#ffb04a', 0.55], [1, '#ffb04a', 0]])}"/>`, flame(x, y, k))
      s.add(`<path d="M0 160H300V200H0Z" fill="${s.v('#4a3020', '#1c1008')}"/><path d="M0 164H300" stroke="#ff8a2a" stroke-opacity=".5" stroke-width="2"/>`)
      s.add(person(60, 190, 28, '#3a2a24', '#c8956a', 1), person(130, 192, 28, '#8a2a24', '#c8956a', 0), person(200, 190, 30, '#3a2a24', '#c8956a', 1), person(250, 192, 26, '#6a5a44', '#c8956a', 0))
      s.add(`<path d="M150 188Q165 160 186 150" stroke="#8cc4d6" stroke-width="2.6" fill="none" stroke-dasharray="3 3"/><rect x="144" y="186" width="12" height="9" fill="#6b4a2a"/>`)
      break
    }
    case 'flood': {
      s.add(skyR(s, '#4a5a68', '#a8b0a8', '#c8c4a0'), cloud(60, 30, 2, '#2e3a46', 0.55), cloud(220, 24, 2.2, '#2e3a46', 0.5))
      let rain = ''; const r = rng(9); for (let i = 0; i < 36; i++) { const x = r() * W, y = r() * 130; rain += `M${f(x)} ${f(y)}l-4 12` }
      s.add(`<path d="${rain}" stroke="#d8e0e8" stroke-width=".8" opacity=".4"/>`)
      s.add(ridge(W, 112, 22, 13, '#7a8a78', H), temple(s, 190, 126, 70, 54, P.marbleHi, P.terra, 5), hut(30, 122, 40, '#a8683e', P.ochre), hut(84, 120, 34, '#b4724a', P.ochre))
      s.add(`<rect y="116" width="${W}" height="84" fill="${s.lin([[0, '#9a7a4a', 0.0], [0.15, '#8a6a3c'], [1, '#4a3a22']])}"/>`)
      s.add(waves(W, 126, 8, '#d8c090', '#6a5028', 4))
      s.add(`<path d="M80 168H150L140 178H90Z" fill="#6b4a2a"/><path d="M80 168H150" stroke="#c8a060" stroke-width="2"/><path d="M115 168V138" stroke="#4a3018" stroke-width="2"/>`, person(100, 166, 20, P.red, P.skin, 1), person(128, 166, 20, P.marble, P.skin, 0))
      s.add(`<rect y="190" width="${W}" height="10" fill="#2e2412" opacity=".5"/>`)
      break
    }
    case 'harvest': {
      s.add(skyR(s, '#6aa8d8', '#fbe8b0', '#fbe8b0'), sun(s, 230, 50, 14, '#fff6d0', '#ffd070'), cloud(70, 38, 1.3), cloud(150, 24, 0.9))
      s.add(ridge(W, 112, 26, 6, '#9ab078', H), ridge(W, 120, 14, 3, '#7a9a58', H, 30))
      s.add(`<rect y="116" width="${W}" height="84" fill="${s.lin([[0, '#e8c860'], [1, '#b8862c']])}"/>`)
      const tile = (k: number, c: string) => { const id = s.id('w'); s.def(`<pattern id="${id}" width="${f(12 * k)}" height="${f(16 * k)}" patternUnits="userSpaceOnUse"><g transform="scale(${k})"><path d="M3 16V4M7 16V3M11 16V5" stroke="${c}" stroke-width=".9"/><path d="M3 4l-1.6-4l1.6-1l1.6 1ZM7 3l-1.6-4l1.6-1l1.6 1ZM11 5l-1.6-4l1.6-1l1.6 1Z" fill="${c}"/></g></pattern>`); return `url(#${id})` }
      s.add(`<rect y="124" width="${W}" height="12" fill="${tile(0.7, '#d8a838')}"/><rect y="134" width="${W}" height="16" fill="${tile(0.9, '#e6b845')}"/><rect y="148" width="${W}" height="22" fill="${tile(1.2, '#f0cc5a')}"/><rect y="168" width="${W}" height="32" fill="${tile(1.6, '#f4d468')}"/>`)
      s.add(cypress(30, 116, 38), cypress(270, 118, 42), pine(250, 122, 30))
      s.add(`<g transform="translate(60 190)"><ellipse cx="0" cy="0" rx="26" ry="3" fill="#000" opacity=".25"/><path d="M-22 -4H20L16 -26H-18Z" fill="#a47a46"/><path d="M-22 -4H20" stroke="#4a3018" stroke-width="2"/><path d="M-18 -26Q0 -48 18 -26Z" fill="#e8c050"/><circle cx="-14" cy="-3" r="7" fill="#4a3018"/><circle cx="12" cy="-3" r="7" fill="#4a3018"/></g>`)
      s.add(person(200, 188, 30, '#b87a3a', '#d9a27a', 1), person(228, 192, 28, '#d8c8a0', '#d9a27a', 0), person(256, 188, 28, P.terra, '#d9a27a', 1))
      s.add(birds([[110, 50], [124, 56], [140, 46]], '#6a5a3a'))
      break
    }
    case 'drought': {
      s.add(skyR(s, '#f0c880', '#fcefc8', '#fff8e0'), sun(s, 150, 54, 22, '#ffffff', '#ffe8a0'), rays(150, 54, 16, 240, '#fff', 0.14))
      s.add(ridge(W, 118, 20, 15, '#c8a468', H), `<rect y="122" width="${W}" height="78" fill="${s.lin([[0, '#d8b070'], [1, '#8a5a2c']])}"/>`)
      let cr = ''; const r = rng(4); for (let i = 0; i < 22; i++) { const x = r() * W, y = 128 + r() * 70; cr += `M${f(x)} ${f(y)}l${f((r() - 0.5) * 30)} ${f(4 + r() * 6)}l${f((r() - 0.5) * 16)} ${f(3 + r() * 5)}` }
      s.add(`<path d="${cr}" stroke="#4a2a12" stroke-width="1.1" fill="none" opacity=".7"/>`)
      s.add(`<path d="M214 150C212 130 220 116 218 96M218 110L236 92M217 120L202 104M218 96L212 84" stroke="#3a2812" stroke-width="3" fill="none" stroke-linecap="round"/>`)
      s.add(`<g transform="translate(70 170)"><ellipse cx="0" cy="6" rx="22" ry="5" fill="#000" opacity=".3"/><path d="M-18 6V-8H18V6Z" fill="#8a7a64"/><ellipse cx="0" cy="-8" rx="18" ry="5" fill="#2a2018"/><path d="M-18 -8L-22 -22M18 -8L22 -22M-22 -22H22" stroke="#4a3018" stroke-width="3"/></g>`)
      s.add(wheat(120, 176, 12, '#8a7a40', 3, 9), wheat(150, 184, 12, '#8a7a40', 5, 8), `<path d="M180 190L190 186L204 192L194 196Z" fill="#e8dcc0"/><circle cx="188" cy="186" r="2.4" fill="#e8dcc0"/>`)
      s.add(`<g fill="#2a2018">${[[90, 40], [110, 54], [200, 38]].map(([x, y]) => `<path d="M${x - 9} ${y}Q${x - 4} ${y - 7} ${x} ${y}Q${x + 4} ${y - 7} ${x + 9} ${y}Q${x} ${y + 3} ${x - 9} ${y}Z"/>`).join('')}</g>`)
      break
    }
    case 'omen': {
      s.add(skyR(s, '#0e1230', '#2a2a5a', '#6a4a6a'), stars(W, 110, 60, 8))
      s.add(`<path d="M40 30C100 50 170 80 250 96" stroke="${s.lin([[0, '#fff', 0], [1, '#fff', 0.8]], 0, 0, 1, 0)}" stroke-width="7" stroke-linecap="round" fill="none"/><circle cx="250" cy="96" r="10" fill="${s.rad([[0, '#fff'], [0.4, '#cfe8ff'], [1, '#cfe8ff', 0]])}"/>`)
      s.add(ridge(W, 150, 26, 5, '#1c1a34', H), ridge(W, 164, 14, 12, '#0e0c20', H, 30))
      s.add(temple(s, 190, 168, 70, 46, '#a8a4b8', '#6a4a5a', 4), `<path d="M0 168H300V200H0Z" fill="#0a0a18"/>`)
      // augur con lituus
      s.add(`<g transform="translate(88 184)"><ellipse cx="0" cy="0" rx="14" ry="3" fill="#000" opacity=".4"/>${person(0, 0, 42, '#e8e0cc', P.skin, 0, '#8a8a8a')}<path d="M-6 -30C-18 -36 -24 -48 -30 -58" stroke="#c8a050" stroke-width="2.2" fill="none"/><path d="M-30 -58C-34 -62 -30 -66 -26 -62" stroke="#c8a050" stroke-width="2.2" fill="none"/></g>`)
      s.add(`<g fill="#e8e0f0">${Array.from({ length: 9 }, (_, i) => { const x = 130 + i * 11 - (i % 3) * 4, y = 60 + Math.sin(i * 1.3) * 10 + i * 2; return `<path d="M${x - 6} ${y}Q${x - 3} ${y - 5} ${x} ${y}Q${x + 3} ${y - 5} ${x + 6} ${y}Q${x} ${y + 2} ${x - 6} ${y}Z"/>` }).join('')}</g>`)
      s.add(`<path d="M52 130L60 154L50 150L58 176" stroke="#ffe27a" stroke-width="2.6" fill="none" stroke-linecap="round" opacity=".9"/>`)
      break
    }
    case 'embassy': {
      s.add(`<rect y="30" width="${W}" height="120" fill="${s.v('#efe3c6', '#d6c49a')}"/>`, columns(s, 20, 150, 6, 52, 118, 14))
      s.add(`<path d="M0 30H300V42H0Z" fill="${P.terra}"/><path d="M0 42H300" stroke="${P.gold}" stroke-width="2"/>`)
      s.add(`<path d="M80 150V74Q150 40 220 74V150Z" fill="${s.v('#4a2a24', '#2a1410')}"/><path d="M110 150V92M190 150V92" stroke="${P.gold}" stroke-width="1.2" opacity=".6"/>`)
      s.add(`<rect y="150" width="${W}" height="50" fill="${s.v('#d8cdb4', '#8a7e64')}"/><path d="M0 160H300M0 172H300M0 184H300" stroke="#6a5e48" stroke-opacity=".4"/>`)
      // senadores a la izquierda, enviados a la derecha con regalos
      for (let i = 0; i < 4; i++) s.add(person(36 + i * 22, 178 + (i % 2) * 6, 40, i % 2 ? P.marble : '#f4ecd6', P.skin, i === 0 ? 1 : 0))
      s.add(vexillum(150, 178, 50, P.red))
      s.add(person(214, 176, 40, '#2f5c78', '#c48d62', 0), person(236, 180, 38, '#8a3a54', '#c48d62', 0), person(258, 176, 40, '#3a7a58', '#c48d62', 0))
      s.add(`<g transform="translate(262 150)"><path d="M0 0C-6 6 -6 16 0 22C6 16 6 6 0 0Z" fill="${P.bronzeHi}" stroke="${P.goldLo}"/><rect x="-2" y="-6" width="4" height="6" fill="${P.goldLo}"/></g><rect x="196" y="186" width="14" height="8" fill="${P.gold}" stroke="${P.goldLo}"/><path d="M200 186l3 -6l3 6" fill="none" stroke="${P.goldLo}"/>`)
      s.add(`<g transform="translate(160 160)"><rect x="-10" y="-4" width="20" height="5" rx="2" fill="#efe3c6" stroke="#8a7a58"/><rect x="-10" y="-4" width="4" height="5" fill="${P.red}"/></g>`)
      break
    }
    case 'scandal': {
      s.add(`<rect width="${W}" height="${H}" fill="${s.v('#e4d6b4', '#c8b48a')}"/>`, columns(s, 24, 160, 5, 62, 130, 14), `<path d="M0 22H300V34H0Z" fill="${P.terra}"/>`)
      s.add(`<path d="M96 22C110 70 100 120 112 160H188C200 120 190 70 204 22Z" fill="${s.hz('#8e2b25', '#561511')}"/><path d="M120 22C126 80 122 130 126 160M150 22V160M176 22C174 80 178 130 174 160" stroke="#3a0e0a" stroke-width="1.6" opacity=".5"/><path d="M96 22H204" stroke="${P.gold}" stroke-width="4"/>`)
      s.add(`<rect y="160" width="${W}" height="40" fill="${s.v('#c8bc9e', '#7a6e54')}"/>`)
      // bolsa derramada
      s.add(`<path d="M150 190C140 190 138 176 146 172C154 168 160 176 158 188Z" fill="#6a4a2a" stroke="#3a2812"/><path d="M146 172L152 168" stroke="#c8a050" stroke-width="2"/>`)
      for (const [x, y] of [[164, 186], [172, 190], [180, 186], [188, 192], [170, 196]]) s.add(`<ellipse cx="${x}" cy="${y}" rx="5" ry="2.6" fill="${P.gold}" stroke="${P.goldLo}" stroke-width=".8"/>`)
      s.add(person(60, 186, 56, P.marble, P.skin, 1, '#8a8a8a'), person(246, 186, 56, P.marble, P.skin, 0, '#3a2a1c'), person(34, 190, 40, '#6a5a44', P.skin, 0), person(274, 190, 40, '#6a5a44', P.skin, 0))
      s.add(`<path d="M86 140L112 120" stroke="${P.skin}" stroke-width="5" stroke-linecap="round"/><path d="M110 120l8 -4" stroke="${P.skin}" stroke-width="3" stroke-linecap="round"/>`)
      s.add(`<g transform="translate(140 80)"><rect x="-14" y="-6" width="28" height="14" fill="#efe3c6" stroke="#8a7a58"/><path d="M-10 -2H10M-10 3H6" stroke="#6a5a3a"/></g>`)
      break
    }
    case 'pirates': {
      s.add(`<rect width="${W}" height="${H}" fill="${s.lin([[0, '#6aa8d0'], [0.4, '#dfe8e0'], [0.41, '#3e7a98'], [1, '#17405a']])}"/>`, sun(s, 240, 34, 11), cloud(70, 28, 1.2), cloud(150, 40, 0.8))
      s.add(waves(W, 88, 12, '#d8ecf2', '#7fb0c6', 6))
      s.add(`<g transform="translate(300 0) scale(-1 1)">${galley(190, 146, 1.1, '#b4603c', '#e8dcc0', P.gold)}</g>`)
      s.add(galley(210, 118, 1.05, '#2a2a2e', '#1c1c20', '#8a8a90'))
      s.add(`<path d="M200 50H226V62H200Z" fill="#111"/><circle cx="213" cy="55" r="3" fill="#eee"/><path d="M210 59h6M213 58v4" stroke="#eee" stroke-width="1"/>`)
      s.add(`<path d="M160 112L184 100M168 120L190 112" stroke="#4a3018" stroke-width="1.4"/>`, flame(98, 120, 0.8), smoke(98, 104, 4, 0.8, '#222', 0.5))
      for (let i = 0; i < 3; i++) s.add(person(150 + i * 12, 112, 14, i % 2 ? '#2a2a2e' : '#6a1e1a', '#b07c58', 2))
      break
    }
    case 'mine': {
      s.add(skyR(s, '#6a8aa8', '#d8d0b0'), cloud(70, 30, 1.2), ridge(W, 120, 34, 8, '#7a7468', H), ridge(W, 140, 26, 3, '#5e584e', H, 50))
      s.add(`<path d="M-10 200C40 100 110 60 150 60C190 60 260 100 310 200Z" fill="${s.v('#6a645a', '#3a362e')}"/><path d="M150 60C190 60 260 100 310 200H150Z" fill="#000" opacity=".2"/>`)
      s.add(`<path d="M104 200V132Q150 96 196 132V200Z" fill="#0c0a08"/><path d="M96 200V130Q150 88 204 130" stroke="#6b4a2a" stroke-width="6" fill="none"/><path d="M96 200V130M204 200V130" stroke="#6b4a2a" stroke-width="7"/>`)
      s.add(`<ellipse cx="150" cy="168" rx="40" ry="34" fill="${s.rad([[0, '#ffc46a', 0.55], [1, '#ffc46a', 0]])}"/>`)
      s.add(`<g fill="${P.ironHi}" opacity=".95">${[[130, 150], [150, 142], [170, 156], [140, 176], [162, 180]].map(([x, y]) => `<path d="M${x} ${y - 5}l4 5l-4 5l-4 -5Z"/>`).join('')}</g><g fill="#fff" opacity=".9">${[[150, 142], [140, 176]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.6"/>`).join('')}</g>`)
      s.add(`<path d="M20 196H110M190 196H280" stroke="#2a1c0e" stroke-width="3"/><g transform="translate(220 192)"><path d="M-16 0V-14H16V0Z" fill="#5e4024" stroke="#2a1c0e"/><circle cx="-9" cy="2" r="4" fill="#2a1c0e"/><circle cx="9" cy="2" r="4" fill="#2a1c0e"/><path d="M-14 -14L-8 -22H8L14 -14Z" fill="${P.ironHi}"/></g>`)
      s.add(person(60, 192, 34, '#8a6a3c', '#c8956a', 0), person(90, 194, 32, '#6a4a2a', '#c8956a', 0), `<path d="M62 160L84 146M64 154L86 150" stroke="#6b4a2a" stroke-width="2"/>`)
      s.add(`<path d="M42 140L66 130L72 136L48 148Z" fill="${P.ironHi}"/>`, pine(30, 140, 30))
      break
    }
    case 'secession': {
      s.add(skyR(s, '#4a3a62', '#d49a7a', '#f0c48a'), sun(s, 80, 110, 14, '#ffe8b0', '#ff9a60'), cloud(210, 40, 1.4, '#fff', 0.4))
      s.add(ridge(W, 96, 30, 17, '#6a5a72', H), `<path d="M170 130C200 100 240 70 300 64V200H170Z" fill="${s.v('#7a8a58', '#3a4a30')}"/>`)
      s.add(wall(0, 132, 110, 22, '#a89a8a', '#6a5e52'), tower(20, 132, 20, 36, '#a89a8a', '#6a5e52'), tower(84, 132, 20, 40, '#a89a8a', '#6a5e52'), temple(s, 44, 100, 34, 28, P.marble, P.terra, 3))
      s.add(`<path d="M0 138C80 130 170 150 300 140V200H0Z" fill="${s.v('#8a7a4a', '#3a3018')}"/>`)
      s.add(`<path d="M110 160C150 150 190 140 240 110" stroke="#c8a864" stroke-width="10" fill="none" opacity=".5" stroke-linecap="round"/>`)
      for (let i = 0; i < 14; i++) { const t = i / 13; s.add(person(120 + t * 110 + (i % 2) * 8, 164 - t * 40 + (i % 3) * 6, 20 - t * 4, i % 3 ? '#8a6a4a' : '#5a6a58', '#c8956a', i % 4 === 0 ? 1 : 0)) }
      s.add(person(244, 108, 26, P.red, '#c8956a', 1), `<path d="M250 80V58" stroke="${P.ink3}" stroke-width="1.6"/><path d="M250 58H266V70L258 66L250 70Z" fill="${P.red}"/>`)
      s.add(vexillum(36, 186, 40, '#7a4a2a'), vexillum(170, 190, 38, '#5a6a58'))
      break
    }
    case 'vestal': {
      s.add(skyR(s, '#2a2038', '#6a4a52', '#c88a5a'))
      s.add(`<circle cx="150" cy="116" r="96" fill="${s.rad([[0, '#ffb86a', 0.55], [1, '#ffb86a', 0]])}"/>`)
      // templo circular
      s.add(`<ellipse cx="150" cy="168" rx="82" ry="12" fill="#000" opacity=".3"/><rect x="72" y="106" width="156" height="60" fill="${s.v('#4a3a38', '#1c1410')}"/>`)
      s.add(columns(s, 80, 166, 8, 20, 60, 8, '#f6ecd6', '#a89a82'))
      s.add(`<path d="M68 106H232L212 82H88Z" fill="${s.v('#e8dcc2', '#b8aa90')}"/><path d="M88 82Q150 40 212 82Z" fill="${s.v('#c8603a', '#7a3a22')}"/><path d="M150 52V44" stroke="${P.goldLo}" stroke-width="3"/>`)
      s.add(`<rect x="60" y="164" width="180" height="8" fill="#c8bca2"/><rect x="52" y="171" width="196" height="8" fill="#a89c84"/>`)
      // llama sagrada y vestal
      s.add(`<g transform="translate(150 150)"><path d="M-12 8L-8 -6H8L12 8Z" fill="${P.bronze}" stroke="${P.goldLo}"/></g>`, flame(150, 144, 1.5))
      s.add(`<g transform="translate(206 188)">${person(0, 0, 54, '#f4ecd8', P.skin, 0, '#5a3a22')}<path d="M-8 -44C-12 -50 -8 -58 0 -58C8 -58 12 -50 8 -44Z" fill="#fffaf0" opacity=".9"/><path d="M-8 -44C-12 -30 -14 -10 -14 0M8 -44C12 -30 14 -10 14 0" stroke="#fffaf0" stroke-width="3" fill="none" opacity=".8"/></g>`)
      s.add(`<path d="M0 190H300V200H0Z" fill="#241a18"/>`)
      s.add(`<g transform="translate(96 186)">${person(0, 0, 54, '#f4ecd8', P.skin, 0, '#5a3a22')}<path d="M-9 -44C-13 -52 -9 -58 0 -58C9 -58 13 -52 9 -44Z" fill="#fffaf0"/></g>`)
      break
    }
    case 'philosopher': {
      s.add(skyR(s, '#8cc0e0', '#fcefd0'), sun(s, 240, 40, 11, '#fff6d0', '#ffd070'), cloud(70, 34, 1.2))
      s.add(ridge(W, 108, 20, 3, '#a8c0a0', H))
      s.add(`<rect x="0" y="40" width="300" height="10" fill="${P.marbleLo}"/><path d="M0 40H300L286 28H14Z" fill="${P.terra}"/>`, columns(s, 24, 150, 6, 50, 100, 12, '#fbf7ee', '#b8ad94'), `<rect y="150" width="300" height="50" fill="${s.v('#e0d4b4', '#a8987a')}"/>`)
      s.add(``)
      // olivo
      s.add(`<path d="M262 160C258 136 254 116 262 96" stroke="#5a4028" stroke-width="5" fill="none"/><ellipse cx="262" cy="92" rx="26" ry="18" fill="#7a9a6a"/><ellipse cx="256" cy="86" rx="16" ry="9" fill="#a8c490" opacity=".7"/>`)
      // filósofo y discípulos
      s.add(person(120, 184, 72, '#e8e0cc', '#d9a27a', 1, '#c8c4b8'), `<path d="M108 140Q120 154 132 140Q120 160 108 140Z" fill="#d8d4c8"/>`)
      for (let i = 0; i < 4; i++) s.add(person(176 + i * 20, 188 + (i % 2) * 4, 40, i % 2 ? P.marble : '#d8c898', P.skin, 0))
      s.add(`<g transform="translate(70 180)"><rect x="-12" y="-3" width="24" height="6" rx="3" fill="#efe3c6" stroke="#8a7a58"/></g><circle cx="46" cy="170" r="6" fill="#a8683e"/><path d="M42 168l8 0" stroke="#3a2812"/>`)
      s.add(`<g transform="translate(230 160)"><ellipse cx="0" cy="0" rx="6" ry="8" fill="#8a6a4a"/><circle cx="-2" cy="-3" r="1.6" fill="#fff"/><circle cx="2" cy="-3" r="1.6" fill="#fff"/><path d="M0 -1l-1 2h2z" fill="#e8a040"/></g>`)
      break
    }
    case 'founding': {
      s.add(skyR(s, '#e8a878', '#fbe8b4'), sun(s, 220, 96, 16, '#fff4c8', '#ffb060'), rays(220, 96, 14, 200, '#fff', 0.12, 180, 180))
      s.add(ridge(W, 108, 24, 11, '#9aa070', H))
      s.add(`<path d="M120 140C150 90 190 74 230 80C270 86 292 120 300 140Z" fill="${s.v('#8a7a44', '#5a4a2a')}"/>`, hut(184, 112, 22), hut(214, 104, 26, P.terra, P.ochreHi), hut(250, 112, 20))
      s.add(`<path d="M0 138C100 130 200 146 300 136V200H0Z" fill="${s.v('#8a7a48', '#3a3018')}"/>`)
      s.add(`<path d="M0 156C80 150 190 166 300 156" stroke="#5a4020" stroke-width="3" opacity=".6" fill="none"/>`)
      s.add(place(`<path d="M-30 -6C-30 -26 -16 -34 -2 -34C12 -34 24 -28 24 -10L24 0H16L14 -8H4L2 0H-8L-10 -8H-22L-24 0H-32Z" fill="#f1ead6"/><path d="M18 -36C26 -40 34 -34 30 -24L24 -26Z" fill="#f1ead6"/><path d="M-30 -22C-36 -22 -38 -16 -36 -10" stroke="#d8cfb6" stroke-width="3" fill="none"/>`, 90, 180, 1))
      s.add(place(`<path d="M-26 -6C-26 -24 -12 -32 2 -32C14 -32 24 -26 24 -10L24 0H16L14 -8H4L2 0H-8L-10 -8H-20L-22 0H-28Z" fill="#8a4a2a"/><path d="M18 -34C26 -38 34 -32 30 -22L24 -24Z" fill="#8a4a2a"/>`, 140, 182, 1))
      s.add(`<path d="M120 176L170 168L178 160" stroke="#5a3a1c" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M176 158L186 154" stroke="${P.ironHi}" stroke-width="3"/>`, person(190, 178, 40, P.red, '#c48d62', 2))
      s.add(birds([[40, 40], [54, 46], [66, 38], [80, 48], [94, 42], [110, 52]], '#4a3a28'))
      break
    }
    case 'gallicSack': {
      s.add(skyR(s, '#2a1210', '#8a2a1a', '#f08a3a'), smoke(60, 130, 8, 1.6, '#120a0a', 0.7), smoke(240, 120, 8, 1.6, '#120a0a', 0.7))
      s.add(ridge(W, 120, 18, 3, '#3a1c14', H))
      s.add(insula(10, 150, 46, 60, '#6a3a24', '#2a1410', true), insula(66, 150, 40, 76, '#7a4a30', '#2a1410', true), insula(196, 150, 44, 70, '#6a3a24', '#2a1410', true), insula(250, 150, 42, 56, '#7a4a30', '#2a1410', true))
      for (const [x, y, k] of [[34, 96, 1.4], [86, 80, 1.8], [218, 84, 1.6], [270, 100, 1.3]] as [number, number, number][]) s.add(flame(x, y, k))
      // Capitolio en alto con templo y gansos
      s.add(`<path d="M104 150C112 110 130 90 150 90C170 90 188 110 196 150Z" fill="${s.v('#8a7a64', '#4a4034')}"/>`, wall(108, 118, 84, 14, '#a89a84', '#5e5444'), temple(s, 120, 90, 60, 40, P.marble, P.terra, 4))
      for (const [x, y] of [[112, 108], [188, 108], [150, 116]]) s.add(`<g transform="translate(${x} ${y})"><ellipse cx="0" cy="0" rx="6" ry="4" fill="#f4f0e4"/><path d="M5 -2C8 -8 8 -10 6 -12" stroke="#f4f0e4" stroke-width="2.4" fill="none"/><circle cx="6" cy="-13" r="2" fill="#f4f0e4"/><path d="M7 -13l4 1" stroke="#e8a040" stroke-width="1.6"/></g>`)
      s.add(`<path d="M0 150C100 144 200 158 300 150V200H0Z" fill="${s.v('#4a2a1c', '#140a06')}"/>`)
      const gaul = reuse(s, sprite(s, 'infantry', 1, 'gauls'))
      s.add(gaul(56, 196, 0.74), gaul(238, 198, 0.82, true))
      s.add(`<path d="M150 198L150 172M144 172C144 164 156 164 156 172" stroke="${P.gold}" stroke-width="2.4" fill="none"/>`)
      break
    }
    case 'alps': {
      s.add(skyR(s, '#7a9ac8', '#dce8f4', '#f4f0f0'), sun(s, 240, 40, 10, '#fff', '#fff0c8'), cloud(60, 30, 1.4, '#fff', 0.6))
      s.add(`<path d="M-10 160L60 60L90 96L140 30L196 110L230 74L310 160Z" fill="${s.v('#b8c8e0', '#6a7aa0')}"/><path d="M140 30L196 110L160 100L150 70Z M60 60L90 96L70 90Z M230 74L310 160H250Z" fill="#fff" opacity=".9"/><path d="M140 30L196 110H140Z" fill="#2a3a5a" opacity=".18"/>`)
      s.add(`<path d="M0 200V150C60 130 120 150 180 142C240 134 270 140 300 130V200Z" fill="${s.v('#f4f4f8', '#b8c4d8')}"/>`)
      s.add(`<path d="M-10 168C60 152 110 164 170 152C220 142 260 150 310 136" stroke="#8a98b0" stroke-width="2" fill="none" opacity=".4"/>`)
      // columna de elefantes en el paso
      const ele = reuse(s, sprite(s, 'siege', 2, 'carthage'))
      s.add(ele(232, 150, 0.36), ele(170, 160, 0.46), ele(96, 176, 0.6))
      for (let i = 0; i < 12; i++) s.add(person(24 + i * 18, 190 - (i % 3) * 6, 16, i % 2 ? P.purple : '#5a4a3a', '#a67550', i % 4 === 0 ? 2 : 0))
      let snow = ''; const r = rng(3); for (let i = 0; i < 50; i++) snow += `M${f(r() * W)} ${f(r() * H)}h1.4`
      s.add(`<path d="${snow}" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".85"/>`)
      break
    }
    case 'zama': {
      s.add(skyR(s, '#c0603a', '#f0b068', '#f8dca0'), sun(s, 80, 90, 18, '#fff2c8', '#ff9a50'))
      s.add(`<path d="M0 120C100 112 200 126 300 118V200H0Z" fill="${s.v('#c8a060', '#6a4a24')}"/>`)
      for (const [x, y, k] of [[30, 130, 40], [140, 126, 50], [250, 132, 40]]) s.add(`<ellipse cx="${x}" cy="${y}" rx="${k}" ry="${k * 0.22}" fill="#e8c890" opacity=".55"/>`)
      const ele = reuse(s, sprite(s, 'siege', 2, 'carthage'))
      s.add(ele(230, 168, 0.66, true), ele(176, 146, 0.36, true))
      s.add(place(sprite(s, 'cavalry', 2, 'rome', '#8a5a30'), 90, 188, 0.82))
      for (let i = 0; i < 8; i++) s.add(person(14 + i * 16, 138 + (i % 2) * 5, 16, i % 2 ? P.red : '#7a2a24', '#c8956a', 2))
      s.add(vexillum(30, 142, 40), aquila(s, 270, 140, 0.34))
      s.add(`<path d="M140 160L220 150M150 172L226 164" stroke="#e8c890" stroke-width="5" opacity=".5" stroke-linecap="round"/>`)
      break
    }
    case 'rubicon': {
      s.add(skyR(s, '#5a6a8a', '#d8b0a0', '#f4e0b8'), sun(s, 220, 96, 12, '#fff2d0', '#ffb090'), cloud(70, 34, 1.5, '#fff', 0.45))
      s.add(ridge(W, 104, 20, 3, '#7a8a78', H), ridge(W, 116, 12, 9, '#5e7058', H, 30))
      s.add(`<path d="M0 128C80 122 220 134 300 126V200H0Z" fill="${s.v('#7a8a58', '#3a4a30')}"/>`)
      s.add(`<path d="M-10 136C90 124 160 150 310 132V152C200 170 110 146 -10 158Z" fill="${s.lin([[0, '#7fb0c6'], [1, '#2f6a8a']])}"/>`, waves(W, 144, 3, '#fff', '#cfe6ee', 2))
      s.add(`<path d="M120 138H190V150H120Z" fill="#8a6a3c"/><path d="M120 138H190" stroke="#c8a060" stroke-width="2"/>`)
      s.add(place(sprite(s, 'cavalry', 3, 'rome', '#e8e0d0'), 150, 142, 0.74))
      for (let i = 0; i < 9; i++) s.add(person(10 + i * 14, 190 - (i % 3) * 5, 22, i % 2 ? P.red : '#7a2a24', '#c8956a', i % 3 === 0 ? 2 : 0))
      s.add(vexillum(32, 190, 50), aquila(s, 268, 196, 0.5))
      s.add(`<g transform="translate(240 70) rotate(-14)"><rect x="-9" y="-9" width="18" height="18" rx="3" fill="#f4ecd6" stroke="#6a5a3a"/><circle cx="-3" cy="-3" r="1.8" fill="#222"/><circle cx="3" cy="3" r="1.8" fill="#222"/><circle cx="0" cy="0" r="1.8" fill="#222"/></g><g transform="translate(262 84) rotate(20)"><rect x="-9" y="-9" width="18" height="18" rx="3" fill="#f4ecd6" stroke="#6a5a3a"/><circle cx="-3" cy="-3" r="1.8" fill="#222"/><circle cx="3" cy="3" r="1.8" fill="#222"/></g>`)
      break
    }
    case 'actium': {
      s.add(`<rect width="${W}" height="${H}" fill="${s.lin([[0, '#6aa0d0'], [0.38, '#fbe8c0'], [0.39, '#3e7a98'], [1, '#17405a']])}"/>`, sun(s, 150, 54, 14, '#fff6d0', '#ffd070'), cloud(60, 30, 1.4), cloud(240, 26, 1.1))
      s.add(waves(W, 82, 14, '#d8ecf2', '#7fb0c6', 12))
      s.add(galley(60, 130, 0.9, P.terra, P.red, P.gold), galley(40, 168, 1.05, P.terraLo, P.marble, P.gold), galley(130, 108, 0.62, P.terra, P.red, P.gold))
      s.add(`<g transform="translate(300 0) scale(-1 1)">${galley(90, 120, 1, '#5a3a6a', P.purple, P.gold)}${galley(30, 168, 0.78, '#5a3a6a', P.purple, P.gold)}</g>`)
      s.add(smoke(238, 104, 5, 1, '#2a2420', 0.6), flame(236, 126, 1), flame(248, 130, 0.8), `<path d="M100 96L140 76M110 106L150 92" stroke="#ff8a2a" stroke-width="1.6" stroke-dasharray="4 3"/>`)
      s.add(aquila(s, 52, 96, 0.36), `<path d="M246 84L246 64" stroke="${P.ink3}" stroke-width="1.6"/><path d="M246 64H260V74L253 71L246 74Z" fill="${P.purple}"/>`)
      break
    }
    case 'sack410': {
      s.add(skyR(s, '#141c3a', '#4a3a5a', '#d06a30'), stars(W, 70, 24, 6), moon(s, 52, 38, 9))
      s.add(smoke(70, 120, 8, 1.6, '#100c10', 0.65), smoke(236, 116, 8, 1.7, '#100c10', 0.6))
      // puerta abierta de la muralla
      s.add(wall(0, 150, 300, 40, '#6a6070', '#3a3440'), tower(20, 150, 36, 64, '#7a7080', '#3a3440'), tower(244, 150, 36, 64, '#7a7080', '#3a3440'), `<path d="M112 150V100A38 38 0 0 1 188 100V150Z" fill="#1c0e0a"/><path d="M112 150V100" stroke="#4a3018" stroke-width="6"/><path d="M188 150V100" stroke="#4a3018" stroke-width="6"/><circle cx="150" cy="130" r="40" fill="${s.rad([[0, '#ff9a3a', 0.65], [1, '#ff9a3a', 0]])}"/>`)
      s.add(flame(68, 100, 1.3), flame(236, 96, 1.5), flame(150, 126, 1.2), flame(132, 140, 0.8), flame(170, 140, 0.9))
      s.add(`<path d="M0 150C100 144 200 156 300 150V200H0Z" fill="${s.v('#3a2a2a', '#100808')}"/>`)
      const goth = reuse(s, sprite(s, 'infantry', 6, 'germanic'))
      s.add(goth(80, 198, 0.86), goth(222, 200, 0.92, true), goth(150, 198, 0.62))
      break
    }
    case 'fall476': {
      s.add(skyR(s, '#2a2040', '#7a5a7a', '#d09a82'))
      s.add(`<path d="M20 200V60A130 130 0 0 1 280 60V200Z" fill="${s.rad([[0, '#f0b890', 0.6], [1, '#f0b890', 0]], 0.5, 0.5, 0.6)}"/>`)
      s.add(`<rect y="140" width="${W}" height="60" fill="${s.v('#6a5a6a', '#1c1420')}"/>`, columns(s, 24, 150, 4, 84, 120, 20, '#9a8e9c', '#4a4054'))
      s.add(`<path d="M24 150H276" stroke="#3a3040" stroke-width="2"/>`)
      // trono vacío con manto púrpura caído
      s.add(`<rect x="116" y="116" width="68" height="50" rx="4" fill="${s.v('#c8a060', '#7a5a2c')}"/><rect x="124" y="64" width="52" height="56" rx="6" fill="${s.v('#d8b070', '#7a5a2c')}"/><path d="M128 74H172V118H128Z" fill="${s.v('#6a2a5a', '#3a1230')}"/><path d="M116 166H184V176H116Z" fill="#5a4220"/>`)
      s.add(`<path d="M140 118C130 134 124 160 106 176C130 182 170 182 196 176C176 160 170 134 160 118Z" fill="${s.v('#7a3a6a', '#3a1230')}"/><path d="M106 176C130 182 170 182 196 176" stroke="${P.gold}" stroke-width="2" fill="none"/>`)
      s.add(`<g transform="translate(210 186)"><ellipse cx="0" cy="6" rx="14" ry="3" fill="#000" opacity=".4"/><path d="M-12 4Q0 -8 12 4Z" fill="${P.gold}" stroke="${P.goldLo}"/><circle cx="-6" cy="0" r="1.6" fill="${P.redHi}"/><circle cx="6" cy="0" r="1.6" fill="${P.redHi}"/></g>`)
      s.add(`<g transform="rotate(-72 70 190)">${aquila(s, 70, 190, 0.6)}</g>`)
      s.add(`<path d="M270 200V120L282 110V200Z" fill="#000" opacity=".25"/>`, shadow(150, 192, 80, 6, 0.3))
      s.add(birds([[220, 40], [236, 34]], '#1c1420'))
      break
    }
  }
}

/** Ilustración de evento (viewBox 300×200). Admite también alias frecuentes (ver `eventArtAliases`). */
export const eventArt = (kind: EventArtKind | string): string => {
  const k = resolveEventArt(kind) ?? 'omen'
  const img = painted(`events/${k}`, names[k])
  if (img) return img
  const s = new Svg('ev', W, H, names[k])
  scene(k, s)
  s.add(vignette(s, k === 'fire' || k === 'sack410' || k === 'gallicSack' ? 0.6 : 0.42))
  return s.out()
}

// Viñetas de las decisiones encadenadas, independientes de las láminas generales.
export function decisionArt(id: string, title: string) {
  const s = new Svg('ev', W, H, title)
  switch (id) {
    case 'night-oracle':
      s.add(skyR(s, '#101632', '#615076', '#d97546'), stars(W, 82, 52, 4), moon(s, 202, 44, 24))
      s.add(ridge(W, 115, 36, 7, '#43354a', H), hut(166, 125, 43), hut(223, 126, 34))
      s.add(smoke(187, 94, 8, 1.3, '#20192c', .55), smoke(241, 97, 7, 1, '#20192c', .45))
      s.add(ground(s, 134, '#493248', '#17152a'), temple(s, 12, 144, 96, 77, '#99848a', '#603f4d', 4))
      s.add(cypress(18, 168, 110, '#161326', '#292039', '#392d4d'), place(sprite(s, 'infantry', 0), 122, 193, .84))
      break
    case 'fire-watch':
      s.add(skyR(s, '#162033', '#aa4940', '#f7a94b'), stars(W, 42, 16, 5))
      s.add(insula(0, 149, 74, 65, '#754237', '#372334', true), insula(84, 149, 64, 84, '#855339', '#552e31', true))
      s.add(tower(226, 146, 55, 87, '#a86941', '#643932'), vexillum(250, 58, 38), person(241, 61, 25, P.red))
      s.add(smoke(109, 72, 6, 1, '#301b24'), flame(114, 67, 1.5), flame(89, 80, 1.2), ground(s, 145, '#bd6c39', '#311a1c'))
      for (const x of [51, 105, 159, 213]) {
        s.add(person(x, 183, 60, x % 4 === 1 ? P.red : P.marble, P.skin, 1))
        s.add(`<path d="M${x + 10} 157h17l-3 14h-11Z" fill="#65412c" stroke="#deb968"/><path d="M${x + 10} 157h17" stroke="#bce2ef" stroke-width="3"/>`)
      }
      break
    case 'river-banks':
      s.add(skyR(s, '#79acc1', '#fff0c1'), sun(s, 71, 50, 20), birds([[117, 36], [138, 30]], P.ink2))
      s.add(ridge(W, 109, 42, 8, '#82975e', H), ridge(W, 124, 26, 3, '#536b46', H))
      s.add(hut(176, 120, 42), hut(229, 117, 33), cypress(162, 119, 60), wheat(0, 122, 33))
      s.add(`<path d="M0 123H300V200H0Z" fill="${s.v('#739d9c','#255767')}"/>`, waves(W, 132, 8, '#e3ede3', '#3d7481'))
      s.add('<path d="M-5 138L303 114V127L-5 178Z" fill="#775945"/><path d="M-5 138L303 114V118L-5 148Z" fill="#d2b686"/>')
      for (let x = 7; x < W; x += 16) s.add(`<path d="M${x} ${149 - x * .1}v${28 - x * .06}" stroke="#523627" stroke-width="4"/>`)
      s.add(person(47, 139, 43, P.red), person(80, 137, 40, P.marble, P.skin, 1), person(206, 120, 29, P.ochre))
      break
    case 'alba-longa':
      s.add(skyR(s, '#698fae', '#f8d78e'), sun(s, 150, 47, 21), cloud(238, 37, 1.1))
      s.add(ridge(W, 110, 53, 12, '#89936a', H), ridge(W, 145, 44, 4, '#627242', H))
      for (const x of [6, 40, 214, 242]) s.add(hut(x, 111, 32))
      s.add(ground(s, 137, '#d7b574', '#8e5435'), vexillum(51, 159, 97), vexillum(257, 154, 87, '#345176'))
      s.add(place(sprite(s, 'infantry', 0), 99, 182, .95), place(sprite(s, 'infantry', 0, 'italic'), 199, 182, .95, true))
      break
    default: return undefined
  }
  return s.add(vignette(s, .42)).out()
}
