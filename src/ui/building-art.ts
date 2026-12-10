import type { BuildingKind } from '../data/buildings'

// Original "painted" inline-SVG illustrations. Every scene is 360 x 200 and has three tiers
// (0 = humble, 1 = established, 2 = grand) so the picture grows with the building level.
export type Tier = 0 | 1 | 2
export const tierOf = (level: number): Tier => (level <= 1 ? 0 : level <= 4 ? 1 : 2)

const rect = (x: number, y: number, w: number, h: number, fill: string, extra = '') =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" ${extra}/>`
const poly = (points: string, fill: string, extra = '') => `<polygon points="${points}" fill="${fill}" ${extra}/>`
const circle = (x: number, y: number, r: number, fill: string, extra = '') =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${extra}/>`

const C = {
  marble: '#f1e6cd', marbleShade: '#cdbd9a', marbleDark: '#a89774', tile: '#b9553b', tileDark: '#8a3b2a',
  wood: '#7b5535', woodDark: '#533820', woodLight: '#a77a4b', stone: '#a29b8b', stoneDark: '#6f695d',
  stoneLight: '#c9c2b0', thatch: '#c8a24f', thatchDark: '#9c7a30', wheat: '#e3bd57', grass: '#7d8f4a',
  grassDark: '#5c6e36', gold: '#e8c067', door: '#3c281a',
}

function tree(x: number, y: number, s = 1) {
  return `<g transform="translate(${x} ${y}) scale(${s})">${rect(-1.5, -6, 3, 8, '#4a3523')}
    <path d="M0-34C-8-22-9-10-6-4H6C9-10 8-22 0-34Z" fill="#3d5a34"/><path d="M0-34C-3-22-3-10-1-4H2C4-10 3-22 0-34Z" fill="#547748" opacity=".7"/></g>`
}
function columns(x0: number, x1: number, n: number, top: number, bottom: number, w = 6) {
  const step = (x1 - x0) / (n - 1)
  return Array.from({ length: n }, (_, i) => {
    const x = x0 + step * i - w / 2
    return rect(x, top, w, bottom - top, 'url(#col)') + rect(x - 1.5, top - 2, w + 3, 3, C.marbleShade) + rect(x - 1.5, bottom - 2, w + 3, 3, C.marbleShade)
  }).join('')
}
function sacks(x: number, y: number, n: number) {
  return Array.from({ length: n }, (_, i) =>
    `<ellipse cx="${x + (i % 3) * 11 + (Math.floor(i / 3) % 2) * 5}" cy="${y - Math.floor(i / 3) * 9}" rx="6" ry="7" fill="#d8bd86" stroke="#9b8150" stroke-width=".8"/>`).join('')
}

function forum(tier: Tier) {
  const steps = (x: number, w: number, n: number, y: number) => Array.from({ length: n }, (_, i) =>
    rect(x - i * 6, y + i * 5, w + i * 12, 5, i % 2 ? C.marbleShade : C.marble)).join('')
  if (tier === 0) return `${steps(120, 120, 2, 134)}${columns(135, 225, 4, 96, 134)}
    ${rect(128, 88, 104, 9, C.marbleShade)}${poly('124,88 180,62 236,88', 'url(#roof)')}${rect(150, 112, 60, 22, '#4a3626', 'opacity=".55"')}`
  if (tier === 1) return `${steps(92, 176, 3, 130)}${columns(104, 256, 6, 84, 130, 7)}
    ${rect(96, 74, 168, 11, C.marbleShade)}${poly('90,74 180,40 270,74', 'url(#roof)')}${circle(180, 62, 8, C.gold, 'stroke="#a8812d"')}
    ${rect(158, 100, 44, 30, '#4a3626', 'opacity=".6"')}${tree(52, 150, 1.1)}${tree(312, 150, 1.1)}`
  return `${steps(70, 220, 4, 126)}${columns(88, 272, 8, 76, 126, 8)}${rect(78, 64, 204, 12, C.marbleShade)}
    ${poly('70,64 180,26 290,64', 'url(#roof)')}${circle(180, 50, 10, C.gold, 'stroke="#a8812d"')}
    ${rect(176, 4, 2, 20, '#4a3626')}${poly('178,4 196,9 178,14', '#a8352a')}
    ${rect(30, 96, 26, 44, C.marble)}${rect(26, 92, 34, 5, C.marbleShade)}${rect(304, 96, 26, 44, C.marble)}${rect(300, 92, 34, 5, C.marbleShade)}
    ${circle(43, 84, 6, C.gold)}${circle(317, 84, 6, C.gold)}${rect(156, 96, 48, 30, '#3d2b1d', 'opacity=".65"')}${tree(14, 150)}${tree(346, 150)}`
}
function house(tier: Tier) {
  if (tier === 0) return `${rect(130, 108, 100, 42, '#a77d55')}${rect(130, 108, 100, 6, '#8e6840')}
    ${poly('116,110 180,62 244,110', 'url(#thatch)')}${poly('116,110 180,62 180,70 128,110', C.thatchDark, 'opacity=".5"')}
    ${rect(168, 120, 24, 30, C.door)}${rect(142, 120, 14, 14, '#5b3d27')}${tree(300, 150)}`
  if (tier === 1) return `${rect(112, 92, 136, 58, 'url(#plaster)')}${rect(112, 92, 136, 6, C.marbleShade)}
    ${poly('102,94 180,50 258,94', 'url(#roof)')}${poly('102,94 258,94 250,100 110,100', C.tileDark, 'opacity=".5"')}
    ${rect(166, 112, 28, 38, C.door)}${rect(126, 108, 22, 20, '#5b3d27')}${rect(212, 108, 22, 20, '#5b3d27')}
    ${rect(224, 56, 12, 22, C.stone)}${tree(66, 150)}${tree(300, 150, .9)}`
  return `${rect(76, 98, 208, 52, 'url(#plaster)')}${rect(104, 62, 152, 40, 'url(#plaster)')}${rect(104, 62, 152, 5, C.marbleShade)}
    ${poly('64,100 180,46 296,100', 'url(#roof)')}${poly('96,66 180,28 264,66', 'url(#roof)')}
    ${columns(112, 248, 5, 110, 150, 6)}${rect(166, 118, 28, 32, C.door)}${[124, 150, 214, 232].map(x => rect(x, 74, 14, 18, '#5b3d27')).join('')}
    ${tree(36, 150)}${tree(326, 150)}${circle(180, 46, 4, C.gold)}`
}
function farm(tier: Tier) {
  const rows = (y0: number, n: number) => Array.from({ length: n }, (_, i) => {
    const y = y0 + i * 9
    return `<path d="M0 ${y + 4}Q180 ${y - 8} 360 ${y + 4}V${y + 12}Q180 ${y} 0 ${y + 12}Z" fill="${i % 2 ? '#d5ad4a' : '#e8c866'}"/>`
  }).join('')
  const barn = (x: number, w: number, h: number) => `${rect(x, 150 - h, w, h, '#a8452f')}${poly(`${x - 8},${150 - h} ${x + w / 2},${150 - h - 28} ${x + w + 8},${150 - h}`, '#7a2f21')}
    ${rect(x + w / 2 - 11, 150 - 28, 22, 28, '#e7d3a6')}<path d="M${x + w / 2 - 11} ${150 - 28}l22 28M${x + w / 2 + 11} ${150 - 28}l-22 28" stroke="#a8452f" stroke-width="2"/>`
  const stack = (x: number, y: number) => `<ellipse cx="${x}" cy="${y}" rx="11" ry="9" fill="${C.wheat}" stroke="#a98530" stroke-width=".8"/>${poly(`${x - 11},${y} ${x},${y - 18} ${x + 11},${y}`, '#c99d3a')}`
  if (tier === 0) return `${rows(116, 4)}${barn(238, 58, 36)}${stack(100, 140)}${tree(330, 150, .9)}`
  if (tier === 1) return `${rows(106, 5)}${barn(220, 76, 44)}${stack(80, 142)}${stack(104, 144)}${tree(334, 150)}${tree(20, 150)}`
  return `${rows(98, 6)}${barn(206, 96, 54)}${rect(176, 80, 20, 70, C.stoneLight)}${poly('172,80 186,64 200,80', '#7a2f21')}
    ${stack(60, 142)}${stack(86, 144)}${stack(112, 142)}${tree(334, 150)}${tree(16, 150)}`
}
function sawmill(tier: Tier) {
  const logs = (x: number, y: number, n: number) => Array.from({ length: n }, (_, i) => {
    const row = Math.floor((Math.sqrt(8 * i + 1) - 1) / 2), col = i - (row * (row + 1)) / 2
    return `<ellipse cx="${x + col * 13 - row * 6.5}" cy="${y - row * 11}" rx="6" ry="6" fill="${C.woodLight}" stroke="${C.woodDark}" stroke-width="1"/><circle cx="${x + col * 13 - row * 6.5}" cy="${y - row * 11}" r="2.4" fill="#d3a56e"/>`
  }).join('')
  const shed = (x: number, w: number, h: number) => `${rect(x, 150 - h, w, h, C.wood)}${poly(`${x - 8},${150 - h} ${x + w + 8},${150 - h} ${x + w},${150 - h - 20} ${x},${150 - h - 20}`, 'url(#roof)')}
    ${rect(x + 8, 150 - h + 12, w - 16, h - 12, C.woodDark, 'opacity=".55"')}`
  const blade = (x: number, y: number) => `<g transform="translate(${x} ${y})"><circle r="15" fill="#c7ccd0" stroke="#7d8287" stroke-width="1.5"/><circle r="4" fill="#7d8287"/>
    ${Array.from({ length: 10 }, (_, i) => `<path d="M0-15L3-19L5-14" fill="#9aa0a5" transform="rotate(${i * 36})"/>`).join('')}</g>`
  if (tier === 0) return `${shed(190, 80, 40)}${logs(110, 146, 6)}${blade(130, 100)}${tree(330, 150)}`
  if (tier === 1) return `${shed(170, 110, 50)}${blade(138, 112)}${logs(60, 146, 10)}${rect(300, 120, 4, 30, C.woodDark)}${tree(334, 150)}`
  return `${shed(150, 150, 56)}${rect(180, 70, 14, 24, C.stoneDark)}${blade(122, 116)}${logs(46, 146, 15)}${logs(318, 146, 6)}${rect(250, 150, 60, 4, C.woodDark)}${tree(14, 150, .9)}`
}
function quarry(tier: Tier) {
  const block = (x: number, y: number, w: number, h: number) => `${rect(x, y, w, h, C.stoneLight, `stroke="${C.stoneDark}" stroke-width="1"`)}${rect(x, y, w, 3, '#e5dfd0')}`
  const cliff = `<path d="M-10 150V70L40 46L88 62L120 40L170 78L196 150Z" fill="url(#rock)"/><path d="M40 46L88 62L82 150H60Z" fill="#000" opacity=".12"/>
    <path d="M120 40L170 78L150 150H132Z" fill="#fff" opacity=".1"/>`
  const crane = `${rect(250, 70, 4, 80, C.woodDark)}${rect(214, 70, 60, 4, C.woodDark)}<path d="M252 72L222 74" stroke="${C.wood}" stroke-width="2"/><path d="M226 74V100" stroke="#3a2a1a" stroke-width="1.2"/>${block(219, 100, 14, 10)}`
  if (tier === 0) return `${cliff}${block(228, 134, 28, 16)}${block(262, 138, 22, 12)}${tree(330, 150, .9)}`
  if (tier === 1) return `${cliff}${crane}${block(222, 134, 28, 16)}${block(256, 138, 24, 12)}${block(290, 132, 30, 18)}${tree(340, 150)}`
  return `<path d="M-10 150V50L50 30L110 52L156 20L230 66L260 150Z" fill="url(#rock)"/><path d="M156 20L230 66L214 150H182Z" fill="#fff" opacity=".1"/>
    ${crane}${block(268, 134, 28, 16)}${block(300, 138, 24, 12)}${block(266, 120, 24, 14)}${block(322, 128, 30, 22)}${rect(270, 90, 3, 60, C.woodDark, 'opacity="0"')}`
}
function granary(tier: Tier) {
  const barn = (x: number, w: number, h: number) => `${rect(x, 150 - h, w, h, 'url(#plaster)')}${poly(`${x - 8},${150 - h} ${x + w / 2},${150 - h - 30} ${x + w + 8},${150 - h}`, 'url(#roof)')}
    ${rect(x + w / 2 - 14, 150 - 34, 28, 34, C.door)}${rect(x + 6, 150 - 6, w - 12, 6, C.stoneDark, 'opacity=".4"')}`
  const stilts = (x: number, w: number) => Array.from({ length: 5 }, (_, i) => rect(x + (w / 4) * i - 2, 138, 4, 14, C.woodDark)).join('')
  if (tier === 0) return `${stilts(140, 80)}${rect(136, 100, 88, 38, C.wood)}${poly('128,102 180,66 232,102', 'url(#thatch)')}${rect(166, 112, 28, 26, C.door)}${sacks(256, 146, 3)}${tree(320, 150, .9)}`
  if (tier === 1) return `${barn(120, 120, 62)}${sacks(266, 146, 6)}${sacks(60, 146, 4)}${tree(336, 150)}`
  return `${barn(104, 152, 76)}${rect(70, 98, 36, 52, C.stoneLight)}${poly('66,98 88,76 110,98', 'url(#roof)')}${rect(254, 98, 36, 52, C.stoneLight)}${poly('250,98 272,76 294,98', 'url(#roof)')}${sacks(306, 146, 6)}${sacks(28, 146, 6)}`
}
function wall(tier: Tier) {
  const stake = (x: number, h: number) => `${poly(`${x},${150 - h} ${x + 5},${150 - h - 10} ${x + 10},${150 - h}`, C.woodLight)}${rect(x, 150 - h, 10, h, 'url(#wood)', `stroke="${C.woodDark}" stroke-width=".8"`)}`
  const merlons = (x0: number, x1: number, y: number) => Array.from({ length: Math.floor((x1 - x0) / 20) }, (_, i) => rect(x0 + i * 20 + 3, y - 10, 12, 11, C.stoneLight, `stroke="${C.stoneDark}" stroke-width=".8"`)).join('')
  const tower = (x: number, h: number) => `${rect(x, 150 - h, 44, h, 'url(#stone)')}${rect(x - 4, 150 - h - 4, 52, 6, C.stoneLight)}${merlons(x - 4, x + 48, 150 - h - 4)}${rect(x + 17, 150 - h + 18, 10, 18, '#2b2218')}`
  if (tier === 0) return `${Array.from({ length: 16 }, (_, i) => stake(40 + i * 18, 44 + ((i * 7) % 3) * 4)).join('')}${tree(334, 150, .9)}`
  if (tier === 1) return `${rect(20, 104, 320, 46, 'url(#stone)')}${rect(16, 98, 328, 7, C.stoneLight)}${merlons(16, 344, 98)}
    ${Array.from({ length: 5 }, (_, i) => rect(40 + i * 64, 118, 8, 14, '#2b2218', 'opacity=".5"')).join('')}`
  return `${rect(0, 108, 360, 42, 'url(#stone)')}${rect(0, 102, 360, 7, C.stoneLight)}${merlons(0, 360, 102)}${tower(30, 82)}${tower(286, 82)}
    ${rect(150, 86, 60, 64, 'url(#stone)')}${rect(146, 82, 68, 6, C.stoneLight)}${merlons(146, 214, 82)}<path d="M166 150V120a14 14 0 0 1 28 0V150Z" fill="#241a12"/>
    ${rect(52, 62, 2, 18, '#4a3626')}${poly('54,62 70,67 54,72', '#a8352a')}${rect(308, 62, 2, 18, '#4a3626')}${poly('310,62 326,67 310,72', '#a8352a')}`
}

const scenes: Record<BuildingKind, (t: Tier) => string> = { forum, house, farm, sawmill, quarry, granary, wall }
let counter = 0

/** Full illustration with sky, hills and ground. `scale` only affects the sun/clouds detail. */
/** Ilustraciones pintadas (Gemini) en public/art; de momento solo la época arcaica. */
const painted: Partial<Record<BuildingKind, string>> = {
  forum: 'forum-0', house: 'house-0', farm: 'farm-0', sawmill: 'sawmill-0', quarry: 'quarry-0', granary: 'granary-0', wall: 'wall-0',
}
export function buildingArt(kind: BuildingKind, level: number, label = ''): string {
  const tier = tierOf(level)
  const image = painted[kind]
  if (image) return `<img class="art art-${kind} tier-${tier} painted" src="${import.meta.env.BASE_URL}art/${image}.webp" alt="${label}" loading="lazy" decoding="async">`
  const id = `ba${++counter}`
  const body = scenes[kind](tier).replace(/url\(#(\w+)\)/g, `url(#${id}$1)`)
  return `<svg class="art art-${kind} tier-${tier}" viewBox="0 0 360 200" preserveAspectRatio="xMidYMid slice" role="img" aria-label="${label}" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="${id}sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6f9fc2"/><stop offset=".55" stop-color="#f2d9a6"/><stop offset="1" stop-color="#f0b98a"/></linearGradient>
    <radialGradient id="${id}sun" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff6d6"/><stop offset=".35" stop-color="#ffe6a6" stop-opacity=".85"/><stop offset="1" stop-color="#ffd58a" stop-opacity="0"/></radialGradient>
    <linearGradient id="${id}ground" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8da04f"/><stop offset="1" stop-color="#5d6f37"/></linearGradient>
    <linearGradient id="${id}col" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#d6c7a4"/><stop offset=".45" stop-color="#fbf3df"/><stop offset="1" stop-color="#bba985"/></linearGradient>
    <linearGradient id="${id}roof" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#cf6a4a"/><stop offset="1" stop-color="#93402d"/></linearGradient>
    <linearGradient id="${id}thatch" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d9b65d"/><stop offset="1" stop-color="#a98030"/></linearGradient>
    <linearGradient id="${id}plaster" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#e9dcbd"/><stop offset=".6" stop-color="#f6ecd4"/><stop offset="1" stop-color="#cfbe98"/></linearGradient>
    <linearGradient id="${id}stone" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b6ae9b"/><stop offset="1" stop-color="#857e6f"/></linearGradient>
    <linearGradient id="${id}rock" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#bdb5a2"/><stop offset="1" stop-color="#7c7566"/></linearGradient>
    <linearGradient id="${id}wood" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#9c7448"/><stop offset="1" stop-color="#6b4a2a"/></linearGradient>
    <linearGradient id="${id}shade" x1="0" y1="0" x2="0" y2="1"><stop offset=".5" stop-color="#1c130c" stop-opacity="0"/><stop offset="1" stop-color="#1c130c" stop-opacity=".55"/></linearGradient>
  </defs>
  <rect width="360" height="200" fill="url(#${id}sky)"/>
  <circle cx="286" cy="52" r="70" fill="url(#${id}sun)"/><circle cx="286" cy="52" r="15" fill="#fff4c9"/>
  <g fill="#fff" opacity=".55"><ellipse cx="70" cy="40" rx="34" ry="8"/><ellipse cx="94" cy="34" rx="22" ry="7"/><ellipse cx="220" cy="24" rx="28" ry="6"/></g>
  <path d="M0 118Q50 84 100 108T200 100T300 106T360 92V160H0Z" fill="#8fa0a8" opacity=".55"/>
  <path d="M0 132Q70 104 140 128T280 120T360 124V170H0Z" fill="#7a8b58"/>
  <path d="M0 146H360V200H0Z" fill="url(#${id}ground)"/><path d="M0 146H360" stroke="#4a5a2c" stroke-width="1.5" opacity=".6"/>
  <ellipse cx="180" cy="152" rx="150" ry="7" fill="#1c130c" opacity=".22"/>
  ${body}
  <rect width="360" height="200" fill="url(#${id}shade)"/>
</svg>`
}
