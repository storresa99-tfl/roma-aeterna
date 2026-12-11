// Retratos (busto) con un kit facial paramétrico: edad, barba, pelo, tocado y atuendo por época y función.
import { factions } from '../../data/factions'
import { factionIds, type FactionId } from '../../game/contracts'
import type { Era } from '../../game/contracts'
import { P, Svg, f } from './ornaments'
import { painted } from './painted'

export type HairStyle = 'crop' | 'curly' | 'bald' | 'receding' | 'long' | 'bun' | 'braids' | 'topknot' | 'wavy' | 'fringe'
export type Beard = 'none' | 'stubble' | 'short' | 'full' | 'long' | 'pointed' | 'forked' | 'moustache' | 'drooping'
export type Gear =
  | 'none' | 'laurel' | 'goldLaurel' | 'helmet' | 'galea' | 'spangen' | 'diadem' | 'radiate' | 'mural' | 'rostral' | 'veil'
  | 'tiara' | 'phrygian' | 'nemes' | 'kausia' | 'bandana' | 'fur' | 'band' | 'winged' | 'horned' | 'feathers'
export type Garb = 'toga' | 'armour' | 'segmentata' | 'mail' | 'scale' | 'imperial' | 'furs' | 'robe' | 'tunic'
export type Branch = 'military' | 'government' | 'politics' | 'foreign'

export type FaceSpec = {
  age?: 0 | 1 | 2 | 3
  skin?: string
  hair?: string
  style?: HairStyle
  beard?: Beard
  beardCol?: string
  gear?: Gear
  gearCol?: string
  garb?: Garb
  c1?: string // color principal del atuendo
  c2?: string // color de ribete
  eye?: string
  jaw?: number // 0,85 estrecho … 1,2 ancho
  stern?: number // -2 amable … 3 severo
  nose?: 0 | 1 | 2
  female?: boolean
  blind?: boolean
  extras?: ('scar' | 'patch' | 'woad' | 'earring' | 'torc' | 'kohl' | 'flush')[]
  branch?: Branch
}

const tone = { fair: '#e8c3a2', pale: '#efd0b4', olive: '#d4a47a', tan: '#c48d62', brown: '#9a6642', dark: '#7a4d34', ruddy: '#e0ae8a' }
const hairs = { black: '#16110e', dark: '#2c1f16', brown: '#5b3b22', chestnut: '#744a27', grey: '#a29d92', white: '#ebe7dc', red: '#97491f', blond: '#cba558', ash: '#8a7a62' }

const mix = (a: string, b: string, t: number) => {
  const pa = [1, 3, 5].map(i => parseInt(a.slice(i, i + 2), 16)), pb = [1, 3, 5].map(i => parseInt(b.slice(i, i + 2), 16))
  return '#' + pa.map((v, i) => Math.round(v + (pb[i] - v) * t).toString(16).padStart(2, '0')).join('')
}

const frameBy: Record<Branch, [string, string]> = {
  military: ['#7a2620', '#2b0f0c'], government: ['#9a6a24', '#33220c'], politics: ['#2f5c78', '#10222f'], foreign: ['#4d4338', '#17120e'],
}

// ───────────────────────── Tocados ─────────────────────────
const gearSvg = (s: Svg, g: Gear, col: string | undefined, female: boolean) => {
  const gold = s.lin([[0, P.goldHi], [0.55, P.gold], [1, P.goldLo]], 0, 0, 1, 1)
  const bronze = (c1: string, c2: string) => s.hz(c1, c2)
  switch (g) {
    case 'none': return ''
    case 'laurel': case 'goldLaurel': {
      const c = g === 'goldLaurel' ? gold : s.lin([[0, P.cypressHi], [1, P.cypressLo]], 0, 0, 1, 1)
      let o = ''
      for (let i = 0; i < 13; i++) {
        const t = i / 12, a = (192 + 156 * t) * Math.PI / 180, x = 60 + 25.5 * Math.cos(a), y = 57 + 28 * Math.sin(a), rot = a * 180 / Math.PI + 90
        o += `<ellipse cx="${f(x)}" cy="${f(y)}" rx="6" ry="2.5" transform="rotate(${f(rot + 24)} ${f(x)} ${f(y)})" fill="${c}"/><ellipse cx="${f(x - Math.cos(a) * 2)}" cy="${f(y - Math.sin(a) * 2)}" rx="5.4" ry="2.2" transform="rotate(${f(rot - 26)} ${f(x)} ${f(y)})" fill="${c}" opacity=".85"/>`
      }
      return o + `<path d="M35 56Q60 18 85 56" stroke="${g === 'goldLaurel' ? P.goldLo : P.cypressLo}" stroke-width=".8" fill="none" opacity=".5"/><path d="M36 57L30 66L38 63ZM84 57L90 66L82 63Z" fill="${P.red}"/>`
    }
    case 'helmet': case 'galea': case 'spangen': case 'winged': case 'horned': case 'feathers': {
      const base = col ?? (g === 'galea' ? P.ironHi : P.bronzeHi), dk = mix(base, '#000000', 0.45), m = bronze(base, dk)
      let o = ''
      if (g === 'galea') o += `<path d="M24 40C34 8 86 8 96 40C84 26 36 26 24 40Z" fill="${P.red}"/><path d="M30 34C40 14 80 14 90 34" stroke="${P.redLo}" stroke-width="1" fill="none"/><path d="M34 30L36 24M46 22L47 16M60 20V14M74 22L73 16M86 30L84 24" stroke="${P.redLo}" stroke-width="1"/>`
      if (g === 'feathers') o += `<path d="M50 36C44 12 50 4 53 2C58 12 57 24 57 36Z" fill="${P.red}"/><path d="M70 36C76 12 70 4 67 2C62 12 63 24 63 36Z" fill="${P.ironHi}"/>`
      if (g === 'winged') o += `<path d="M36 44C22 38 16 26 18 14C28 22 34 28 42 34Z" fill="${P.marble}"/><path d="M84 44C98 38 104 26 102 14C92 22 86 28 78 34Z" fill="${P.marble}"/>`
      if (g === 'horned') o += `<path d="M38 42C26 38 22 28 26 18C30 28 38 30 46 36Z" fill="${P.marbleLo}"/><path d="M82 42C94 38 98 28 94 18C90 28 82 30 74 36Z" fill="${P.marbleLo}"/><path d="M52 34C54 14 66 14 68 34Z" fill="${P.red}"/>`
      o += `<path d="M36 58C33 12 87 12 84 58L81 52C70 46 50 46 39 52Z" fill="${m}"/><path d="M36 58L38 82Q42 84 46 75L45 52Z" fill="${m}"/><path d="M84 58L82 82Q78 84 74 75L75 52Z" fill="${dk}"/>`
      o += `<path d="M38 52Q60 43 82 52V55Q60 47 38 55Z" fill="${mix(base, '#ffffff', 0.25)}"/><path d="M44 36C52 31 62 31 70 33" stroke="#fff" stroke-width="2" opacity=".35" fill="none" stroke-linecap="round"/><circle cx="60" cy="28.5" r="2.6" fill="${P.goldHi}"/>`
      if (g === 'spangen') o += `<path d="M60 28V50M46 33V50M74 33V50" stroke="${P.goldLo}" stroke-width="2.2"/><path d="M58.5 48H61.5L61 66H59Z" fill="${dk}"/>`
      return o
    }
    case 'diadem': case 'radiate': {
      let o = ''
      if (g === 'radiate') for (let i = 0; i < 9; i++) {
        const a = (200 + i * 17.5) * Math.PI / 180, x0 = 60 + 24 * Math.cos(a), y0 = 53 + 25 * Math.sin(a), x1 = 60 + 42 * Math.cos(a), y1 = 53 + 44 * Math.sin(a), nx = -Math.sin(a) * 2.4, ny = Math.cos(a) * 2.4
        o += `<path d="M${f(x0 + nx)} ${f(y0 + ny)}L${f(x1)} ${f(y1)}L${f(x0 - nx)} ${f(y0 - ny)}Z" fill="${gold}"/>`
      }
      if (female) o += `<path d="M36 52Q28 70 34 100M84 52Q92 70 86 100" stroke="${P.marbleHi}" stroke-width="5" fill="none" opacity=".85"/>`
      o += `<path d="M36 52Q60 41 84 52V57Q60 46 36 57Z" fill="${gold}"/>`
      for (let i = 0; i < 9; i++) { const t = (i + 0.5) / 9, x = 38 + t * 44, y = 51.5 - Math.sin(t * Math.PI) * 6; o += `<circle cx="${f(x)}" cy="${f(y + 1)}" r="1.5" fill="${P.marbleHi}"/>` }
      return o + `<circle cx="60" cy="46.6" r="2.8" fill="${col ?? P.redHi}" stroke="${P.goldLo}" stroke-width=".7"/>`
    }
    case 'mural': case 'rostral': {
      let o = `<path d="M36 54Q60 45 84 54V50Q60 41 36 50Z" fill="${gold}"/>`
      for (let i = 0; i < 5; i++) {
        const t = i / 4, x = 40 + t * 40, y = 46 - Math.sin(t * Math.PI) * 7
        o += g === 'mural' ? `<rect x="${f(x - 3.4)}" y="${f(y - 9)}" width="6.8" height="9" fill="${gold}"/><rect x="${f(x - 3.4)}" y="${f(y - 11)}" width="2" height="3" fill="${gold}"/><rect x="${f(x + 1.4)}" y="${f(y - 11)}" width="2" height="3" fill="${gold}"/>`
          : `<path d="M${f(x - 3)} ${f(y + 1)}Q${f(x - 4)} ${f(y - 9)} ${f(x + 2)} ${f(y - 10)}L${f(x + 5)} ${f(y - 7)}Q${f(x + 2)} ${f(y - 5)} ${f(x + 3)} ${f(y + 1)}Z" fill="${gold}"/>`
      }
      return o
    }
    case 'veil': return `<path d="M38 60C35 18 85 18 82 60C79 46 70 41 60 41C50 41 41 46 38 60Z" fill="${col ?? P.marble}"/><path d="M40 52Q60 40 80 52" stroke="${P.marbleDk}" stroke-width=".8" fill="none" opacity=".6"/>`
    case 'tiara': return `<path d="M42 50L47 6H73L78 50Q60 43 42 50Z" fill="${col ?? P.purple}"/><path d="M45 36Q60 30 75 36M46 22Q60 17 74 22" stroke="${gold}" stroke-width="2.2" fill="none"/><path d="M42 50Q60 43 78 50V54Q60 47 42 54Z" fill="${gold}"/><circle cx="60" cy="14" r="2.4" fill="${P.goldHi}"/>`
    case 'phrygian': return `<path d="M37 57C33 36 50 24 66 26C76 20 90 24 88 34C84 29 80 31 79 37C85 42 84 50 83 57C74 49 46 49 37 57Z" fill="${col ?? P.red}"/><path d="M40 52Q60 44 82 52" stroke="${P.redLo}" stroke-width="1.4" fill="none" opacity=".6"/>`
    case 'nemes': {
      const c = col ?? P.tiber
      let o = `<path d="M35 58C33 28 87 28 85 58L96 98L80 102L78 62L42 62L40 102L24 98Z" fill="${c}"/>`
      for (let i = 0; i < 7; i++) o += `<path d="M${36 + i * 8} 32L${30 + i * 10} 100" stroke="${gold}" stroke-width="1.4" opacity=".8"/>`
      return o + `<path d="M36 55Q60 43 84 55V59Q60 48 36 59Z" fill="${gold}"/><path d="M60 50C57 44 58 40 60 38C62 40 63 44 60 50Z" fill="${P.goldHi}"/>`
    }
    case 'kausia': return `<path d="M33 46C33 28 87 28 87 46C87 53 33 53 33 46Z" fill="${col ?? P.redHi}"/><path d="M36 52Q60 43 84 52V56Q60 47 36 56Z" fill="${gold}"/><path d="M36 54Q27 70 30 96M84 54Q93 70 90 96" stroke="${P.marbleHi}" stroke-width="4" fill="none" opacity=".9"/>`
    case 'bandana': return `<path d="M37 50Q60 38 83 50L83 58Q60 46 37 58Z" fill="${col ?? P.red}"/><path d="M82 52L94 60L88 66L81 58ZM82 54L92 72L84 70Z" fill="${col ?? P.red}"/><path d="M42 49Q60 41 78 49" stroke="${P.marbleHi}" stroke-width="1" opacity=".5" fill="none" stroke-dasharray="2 3"/>`
    case 'fur': return `<path d="M35 58C32 28 88 28 85 58L82 54L79 58L76 53L72 57L68 52L64 56L60 51L56 56L52 52L48 57L44 53L41 58L38 54Z" fill="${col ?? '#6b4a30'}"/><path d="M40 36C52 28 70 28 80 36" stroke="#a98660" stroke-width="2" fill="none" opacity=".6"/>`
    case 'band': return `<path d="M36 52Q60 43 84 52V58Q60 49 36 58Z" fill="${col ?? P.purple}"/><path d="M36 52Q60 43 84 52" stroke="${gold}" stroke-width="1.6" fill="none"/><path d="M36 58Q60 49 84 58" stroke="${gold}" stroke-width="1" fill="none"/>`
  }
}

// ───────────────────────── Atuendos ─────────────────────────
const SH = 'M8 150C8 120 26 106 46 101L74 101C94 106 112 120 112 150Z'
const garbSvg = (s: Svg, g: Garb, c1: string, c2: string, torc: boolean) => {
  const gold = s.lin([[0, P.goldHi], [0.55, P.gold], [1, P.goldLo]], 0, 0, 1, 1)
  const shade = `<path d="M74 101C94 106 112 120 112 150H78C84 132 82 114 74 101Z" fill="#000" opacity=".25"/>`
  let o = ''
  switch (g) {
    case 'toga': {
      const m = s.lin([[0, mix(c1, '#ffffff', 0.25)], [1, mix(c1, '#000000', 0.2)]], 0, 0, 1, 1)
      o = `<path d="${SH}" fill="${m}"/><path d="M48 101L60 120L72 101Z" fill="#f4eddc"/><path d="M57 113L55 150M63 113L65 150" stroke="${c2}" stroke-width="2.4" opacity=".9"/>` +
        `<path d="M20 150C24 128 38 114 52 108M34 150C38 134 46 124 58 119M70 108C84 116 96 128 100 150" stroke="${mix(c1, '#000000', 0.45)}" stroke-width="1.2" fill="none" opacity=".55"/>` +
        `<path d="M30 105L56 112C70 118 82 130 86 150H70C66 136 58 126 44 120Z" fill="${mix(c1, '#000000', 0.5)}" opacity=".3"/><path d="M52 108C40 114 30 128 24 150" stroke="${c2}" stroke-width="3" fill="none" opacity=".85"/>` + shade
      break
    }
    case 'armour': case 'segmentata': case 'mail': case 'scale': {
      const metal = g === 'armour' ? [P.bronzeHi, P.bronze] : g === 'scale' ? [P.bronzeHi, P.ochreLo] : [P.ironHi, P.iron]
      const mg = s.lin([[0, metal[0]], [0.5, mix(metal[0], metal[1], 0.5)], [1, metal[1]]], 0, 0, 1, 1)
      o = `<path d="M6 150C6 118 24 104 44 100L48 110C32 116 24 130 26 150Z" fill="${c1}"/><path d="M114 150C114 118 98 104 76 100L72 110C90 116 98 130 96 150Z" fill="${mix(c1, '#000000', 0.35)}"/>` +
        `<path d="M16 150C16 124 30 110 48 104L72 104C90 110 104 124 104 150Z" fill="${mg}"/>`
      if (g === 'armour') o += `<path d="M44 118C50 125 56 127 60 124C64 127 70 125 76 118M60 124V150M48 136Q60 141 72 136" stroke="${P.bronze}" stroke-width="1.4" fill="none" opacity=".8"/><path d="M26 118C36 112 40 110 46 108" stroke="#fff" stroke-width="2" opacity=".35" fill="none"/>`
      else if (g === 'segmentata') for (let i = 0; i < 6; i++) o += `<path d="M${19 + i * 0.5} ${112 + i * 7}Q60 ${118 + i * 7} ${101 - i * 0.5} ${112 + i * 7}" stroke="#2c3036" stroke-width="1.1" fill="none" opacity=".7"/><path d="M${19 + i * 0.5} ${113.5 + i * 7}Q60 ${119.5 + i * 7} ${101 - i * 0.5} ${113.5 + i * 7}" stroke="#fff" stroke-width=".7" fill="none" opacity=".35"/>`
      else if (g === 'mail') o += `<path d="M20 116H100M18 124H102M17 132H103M16 140H104M16 147H104" stroke="#2c3036" stroke-width="2" stroke-dasharray="1.5 2" opacity=".55"/>`
      else for (let r = 0; r < 6; r++) for (let c = 0; c < 8; c++) o += `<path d="M${22 + c * 10 + (r % 2) * 5} ${112 + r * 7}a5 5 0 0 0 10 0" stroke="#4d3412" stroke-width=".9" fill="none" opacity=".6"/>`
      for (let i = 0; i < 4; i++) o += `<path d="M${18 + i * 4} ${122 + i * 1}l-2 12h6l1-11z" fill="#8a5a32" stroke="${P.goldLo}" stroke-width=".6" opacity=".95" transform="translate(${-4 + i * 0} 0)"/><path d="M${102 - i * 4} ${122 + i}l2 12h-6l-1-11z" fill="#6f4626" stroke="${P.goldLo}" stroke-width=".6" opacity=".95"/>`
      o += `<path d="M47 102L60 115L73 102L70 99L60 108L50 99Z" fill="${c1}"/><circle cx="29" cy="113" r="3.6" fill="${gold}"/><circle cx="28" cy="112" r="1.2" fill="${P.goldHi}"/>` + shade
      break
    }
    case 'imperial': {
      const pg = s.lin([[0, mix(c1, '#ffffff', 0.18)], [1, mix(c1, '#000000', 0.35)]], 0, 0, 1, 1)
      o = `<path d="${SH}" fill="${pg}"/><path d="M48 101L60 120L72 101Z" fill="#f2e9d4"/><path d="M58 112L56 150M62 112L64 150" stroke="${gold}" stroke-width="2.4"/>` +
        `<path d="M44 102Q60 130 76 102" stroke="${gold}" stroke-width="3.4" fill="none"/>`
      for (let i = 0; i < 7; i++) { const t = i / 6, x = 46 + t * 28, y = 104 + Math.sin(t * Math.PI) * 17; o += `<circle cx="${f(x)}" cy="${f(y + 1.6)}" r="1.9" fill="${i % 2 ? P.marbleHi : P.redHi}" stroke="${P.goldLo}" stroke-width=".5"/>` }
      o += `<path d="M10 150C12 130 24 114 42 106" stroke="${gold}" stroke-width="2.4" fill="none"/><path d="M110 150C108 130 96 114 78 106" stroke="${gold}" stroke-width="2.4" fill="none"/>` +
        `<rect x="20" y="128" width="15" height="13" fill="${c2}" stroke="${gold}" stroke-width="1.2"/><circle cx="92" cy="114" r="5.4" fill="${gold}"/><circle cx="92" cy="114" r="2.4" fill="${P.redHi}"/>` + shade
      break
    }
    case 'furs': {
      o = `<path d="M6 150C6 120 24 104 46 100L74 100C96 104 114 120 114 150Z" fill="${c1}"/><path d="M8 126L14 120L16 128L24 112L28 122L36 106L40 116L48 103L52 112L60 106L68 112L72 103L80 116L84 106L92 122L96 112L104 128L106 120L112 126V150H8Z" fill="${mix(c1, '#ffffff', 0.22)}" opacity=".8"/><path d="M30 130L34 150M50 124L52 150M70 124L68 150M90 130L86 150" stroke="${mix(c1, '#000000', 0.4)}" stroke-width="2" opacity=".5"/>` + shade
      break
    }
    case 'robe': {
      const m = s.lin([[0, mix(c1, '#ffffff', 0.2)], [1, mix(c1, '#000000', 0.25)]], 0, 0, 1, 1)
      o = `<path d="${SH}" fill="${m}"/><path d="M46 101C52 110 58 112 60 118C62 112 68 110 74 101Z" fill="${mix(c1, '#ffffff', 0.45)}"/><path d="M22 150C26 130 38 116 56 112C60 126 50 140 46 150M70 108C86 116 96 130 98 150" stroke="${mix(c1, '#000000', 0.45)}" stroke-width="1.2" fill="none" opacity=".6"/><path d="M60 118L58 150" stroke="${c2}" stroke-width="2.4"/>` + shade
      break
    }
    case 'tunic': {
      o = `<path d="${SH}" fill="${c1}"/><path d="M48 101L60 112L72 101Z" fill="${mix(c1, '#000000', 0.3)}"/><path d="M60 112L60 122M56 114L64 118" stroke="${mix(c1, '#ffffff', 0.4)}" stroke-width="1"/><path d="M30 130C44 138 76 138 90 130" stroke="${mix(c1, '#000000', 0.45)}" stroke-width="2.4" fill="none" opacity=".6"/>` + shade
      break
    }
  }
  if (torc) o += `<path d="M46 100Q60 114 74 100" stroke="${gold}" stroke-width="3" fill="none"/><circle cx="46" cy="100" r="2.6" fill="${gold}"/><circle cx="74" cy="100" r="2.6" fill="${gold}"/>`
  return o
}

// ───────────────────────── Busto completo ─────────────────────────
const hairBack = (style: HairStyle, hg: string) => {
  if (style === 'long') return `<path d="M34 54C28 14 92 14 86 54L92 112L28 112Z" fill="${hg}"/>`
  if (style === 'braids') return `<path d="M34 54C28 14 92 14 86 54L90 96L30 96Z" fill="${hg}"/>`
  if (style === 'bun') return `<circle cx="60" cy="24" r="9" fill="${hg}"/><path d="M36 54C34 14 86 14 84 54L86 84L34 84Z" fill="${hg}"/>`
  if (style === 'topknot') return `<path d="M56 30C50 12 62 2 76 10C70 14 66 20 64 30Z" fill="${hg}"/>`
  return ''
}
const hairFront = (style: HairStyle, hg: string, hair: string) => {
  const cap = (d: string) => `<path d="${d}" fill="${hg}"/>`
  switch (style) {
    case 'bald': return cap('M38 62C36 54 38 47 42 44C40 50 41 56 42 62Z') + cap('M82 62C84 54 82 47 78 44C80 50 79 56 78 62Z')
    case 'topknot': return cap('M38 62C36 54 38 47 42 44C40 50 41 56 42 62Z') + cap('M82 62C84 54 82 47 78 44C80 50 79 56 78 62Z') + cap('M40 44C46 14 74 14 80 44C72 40 48 40 40 44Z')
    case 'receding': return cap('M37 58C34 14 86 14 83 58C82 46 77 40 72 39C68 43 52 43 48 39C43 40 38 46 37 58Z')
    case 'fringe': return cap('M36 58C32 14 88 14 84 58C83 50 80 44 76 42L74 47L68 42L62 48L56 42L50 48L44 42L40 48C38 50 37 54 36 58Z')
    case 'curly': {
      let o = cap('M36 58C32 14 88 14 84 58C82 48 76 42 60 42C44 42 38 48 36 58Z')
      for (let i = 0; i < 11; i++) { const t = i / 10, a = (186 + 168 * t) * Math.PI / 180; o += `<circle cx="${f(60 + 25 * Math.cos(a))}" cy="${f(53 + 26 * Math.sin(a))}" r="${i % 2 ? 4.6 : 5.4}" fill="${hair}"/><circle cx="${f(60 + 22 * Math.cos(a))}" cy="${f(53 + 21 * Math.sin(a))}" r="3.2" fill="${hg}"/>` }
      return o
    }
    case 'wavy': case 'long': case 'braids': case 'bun':
      return cap('M35 60C31 14 89 14 85 60C84 50 80 44 74 41C66 46 54 46 46 41C40 44 36 50 35 60Z') + `<path d="M40 40C50 34 66 34 78 40" stroke="#fff" stroke-width="1.6" opacity=".18" fill="none"/>` +
        (style === 'braids' ? `<path d="M36 62L33 98M84 62L87 98" stroke="${hair}" stroke-width="5" stroke-linecap="round" stroke-dasharray="4 1.6"/>` : '')
    default: return cap('M37 56C33 14 87 14 83 56C82 48 78 43 72 41C66 46 54 47 48 41C42 43 38 48 37 56Z') + `<path d="M46 38C54 34 66 34 74 38" stroke="#fff" stroke-width="1.5" opacity=".18" fill="none"/>`
  }
}
const beardSvg = (b: Beard, bg: string, hair: string) => {
  const top = 'C79 72 72 76 66 77Q60 73 54 77C48 76 42 72'
  const d: Record<string, string> = {
    short: `M38 62C38 82 46 94 60 97C74 94 82 82 82 62${top} 38 62Z`,
    full: `M37 60C34 84 42 104 60 108C78 104 86 84 83 60C79 72 72 76 66 77Q60 73 54 77C48 76 41 72 37 60Z`,
    long: `M36 60C32 90 42 124 60 130C78 124 88 90 84 60C79 72 72 76 66 77Q60 73 54 77C48 76 41 72 36 60Z`,
    pointed: `M38 62C38 82 46 96 60 114C74 96 82 82 82 62C78 72 72 76 66 77Q60 74 54 77C48 76 42 72 38 62Z`,
    forked: `M37 60C34 84 40 100 50 114C55 106 57 108 60 102C63 108 65 106 70 114C80 100 86 84 83 60C79 72 72 76 66 77Q60 73 54 77C48 76 41 72 37 60Z`,
    moustache: `M48 76C52 73 58 75 60 78C62 75 68 73 72 76C71 82 64 81 60 80C56 81 49 82 48 76Z`,
    drooping: `M43 75C50 72 58 75 60 78C62 75 70 72 77 75C77 84 75 93 72 99C70 90 66 82 60 81C54 82 50 90 48 99C45 93 43 84 43 75Z`,
  }
  if (b === 'none') return ''
  if (b === 'stubble') return `<path d="${d.short}" fill="${bg}" opacity=".32"/>`
  return `<path d="${d[b]}" fill="${bg}"/><path d="${d[b]}" fill="${hair}" opacity=".0"/>` + (b === 'full' || b === 'long' || b === 'pointed' || b === 'forked' ? `<path d="M44 90Q52 98 60 98M76 90Q68 98 60 98" stroke="#fff" stroke-width="1" opacity=".16" fill="none"/>` : '')
}

type Opts = { transform?: string }
const bust = (s: Svg, sp: FaceSpec, o: Opts = {}) => {
  const age = sp.age ?? 1, female = !!sp.female
  const skin = sp.skin ?? tone.olive, hair = sp.hair ?? hairs.dark, bcol = sp.beardCol ?? hair
  const style = sp.style ?? 'crop', beard = female ? 'none' : sp.beard ?? 'none'
  const skinLo = mix(skin, '#5a2c1a', 0.4), skinHi = mix(skin, '#ffffff', 0.3)
  const j = (sp.jaw ?? 1) * (female ? 0.86 : 1), hw = 22, jw = hw * j
  const head = `M60 28C${f(60 + hw * 1.15)} 28 ${f(60 + hw * 1.22)} 52 ${60 + hw} 66C${f(60 + jw * 0.97)} 84 ${f(60 + jw * 0.56)} 98 60 98C${f(60 - jw * 0.56)} 98 ${f(60 - jw * 0.97)} 84 ${60 - hw} 66C${f(60 - hw * 1.22)} 52 ${f(60 - hw * 1.15)} 28 60 28Z`
  const hg = s.lin([[0, mix(hair, '#ffffff', 0.18)], [1, mix(hair, '#000000', 0.3)]], 0, 0, 1, 1)
  const bg = s.lin([[0, mix(bcol, '#ffffff', 0.12)], [1, mix(bcol, '#000000', 0.32)]], 0, 0, 0, 1)
  const sg = s.rad([[0, skinHi], [0.65, skin], [1, mix(skin, '#000000', 0.12)]], 0.42, 0.38, 0.75)
  const clipId = s.clip(`<path d="${head}"/>`)
  const garb = sp.garb ?? 'toga', c1 = sp.c1 ?? P.marble, c2 = sp.c2 ?? P.purple
  const gear = sp.gear ?? 'none'
  const ex = sp.extras ?? []
  const stern = (sp.stern ?? 0) - (female ? 1 : 0), eye = sp.eye ?? '#3a2a1c'
  let b = ''
  // detrás
  b += hairBack(style, hg) + (gear === 'nemes' ? '' : '')
  // atuendo y cuello
  b += garbSvg(s, garb, c1, c2, ex.includes('torc'))
  b += `<path d="M49 88H71V106C66 112 54 112 49 106Z" fill="${skin}"/><path d="M49 88H71V99C64 104 56 104 49 99Z" fill="#000" opacity=".22"/>`
  if (ex.includes('torc') && garb !== 'furs') b += `<path d="M47 100Q60 112 73 100" stroke="${P.gold}" stroke-width="2.6" fill="none"/>`
  // cabeza + orejas
  b += `<ellipse cx="37.5" cy="64" rx="3.6" ry="6.4" fill="${skin}"/><ellipse cx="82.5" cy="64" rx="3.6" ry="6.4" fill="${skinLo}"/><path d="M37 62Q35 65 37 68" stroke="${skinLo}" stroke-width="1" fill="none"/>`
  if (ex.includes('earring') || female) b += `<circle cx="37" cy="72" r="2" fill="${P.gold}"/><circle cx="83" cy="72" r="2" fill="${P.gold}"/>`
  b += `<path d="${head}" fill="${sg}"/>`
  b += `<g clip-path="url(#${clipId})"><rect x="30" y="26" width="60" height="76" fill="${s.lin([[0, '#000', 0], [0.52, '#000', 0], [1, mix(skin, '#2a1208', 0.7), 0.5]], 0, 0, 1, 0)}"/><ellipse cx="60" cy="98" rx="24" ry="9" fill="#000" opacity=".18"/>`
  if (ex.includes('flush') || female) b += `<ellipse cx="45" cy="73" rx="6" ry="4" fill="#d9776a" opacity=".28"/><ellipse cx="75" cy="73" rx="6" ry="4" fill="#d9776a" opacity=".22"/>`
  b += `</g>`
  // frente / arrugas
  if (age >= 2) b += `<path d="M47 45Q60 43 73 45M49 49Q60 47.4 71 49" stroke="${skinLo}" stroke-width="1" fill="none" opacity=".4"/><path d="M51 75Q48 82 50 88M69 75Q72 82 70 88" stroke="${skinLo}" stroke-width="1.1" fill="none" opacity=".35"/>`
  if (age >= 3) b += `<path d="M44 65Q50 69 55 66M65 66Q70 69 76 65M41 59L44 61M79 59L76 61" stroke="${skinLo}" stroke-width="1" fill="none" opacity=".4"/><path d="M45 64Q50 68 55 64" stroke="#000" stroke-width="2" fill="none" opacity=".06"/>`
  // ojos
  const iris = sp.blind ? '#d9d6cc' : eye
  const eyes = (cx: number) => `<path d="M${cx - 5.2} 62Q${cx} ${58.4 - (female ? 0.6 : 0)} ${cx + 5.2} 62Q${cx} 65.4 ${cx - 5.2} 62Z" fill="#f6f1e6"/><circle cx="${cx}" cy="62" r="2.5" fill="${iris}"/>${sp.blind ? '' : `<circle cx="${cx}" cy="62" r="1.1" fill="#0b0705"/><circle cx="${cx - 0.8}" cy="61.2" r=".55" fill="#fff"/>`}<path d="M${cx - 5.6} 62.2Q${cx} 57.4 ${cx + 5.6} 62.2" stroke="${ex.includes('kohl') || female ? '#1b1210' : skinLo}" stroke-width="${ex.includes('kohl') || female ? 1.5 : 1.1}" fill="none"/>`
  b += eyes(50.5) + eyes(69.5)
  if (female) b += `<path d="M45.4 61.4L43.6 60M74.6 61.4L76.4 60" stroke="#1b1210" stroke-width="1"/>`
  // cejas
  const bw = female ? 1.5 : 2.5, by = 55.6 - (age === 0 ? 0.6 : 0)
  b += `<path d="M44.5 ${by + 1 + stern * 0.5}Q50 ${by - 1.4 - (stern > 1 ? 0 : 0.4)} 56.5 ${by - stern * 0.35 + 0.8}M75.5 ${by + 1 + stern * 0.5}Q70 ${by - 1.4 - (stern > 1 ? 0 : 0.4)} 63.5 ${by - stern * 0.35 + 0.8}" stroke="${age === 3 ? mix(hair, hairs.white, 0.4) : mix(hair, '#000000', 0.15)}" stroke-width="${bw}" stroke-linecap="round" fill="none"/>`
  // nariz
  const nz = sp.nose ?? 1, nw = 3 + nz * 0.9
  b += `<path d="M60 60C59.6 67 58 71 ${57 - nz * 0.4} 74.6Q60 ${77 + nz * 0.4} ${63 + nz * 0.4} 74.6" stroke="${skinLo}" stroke-width="1.3" fill="none" stroke-linecap="round"/><path d="M60.8 61C62 67 63 71 ${60 + nw} 75Q61 77 60 76Z" fill="${skinLo}" opacity=".3"/><ellipse cx="${f(57.8 - nz * 0.3)}" cy="75.4" rx="1.1" ry=".7" fill="#3a1d12" opacity=".4"/><ellipse cx="${f(62.2 + nz * 0.3)}" cy="75.4" rx="1.1" ry=".7" fill="#3a1d12" opacity=".4"/>`
  // rasgos extra
  if (ex.includes('scar')) b += `<path d="M73 56L67 78" stroke="#8c4a3a" stroke-width="1.2" opacity=".75"/><path d="M71 62l3 1M70 68l3 1" stroke="#c9a090" stroke-width=".8" opacity=".6"/>`
  if (ex.includes('woad')) b += `<path d="M44 68C48 64 50 70 54 66M66 66C70 70 72 64 76 68M52 52C56 48 58 54 62 50" stroke="#2f5a8a" stroke-width="1.6" fill="none" opacity=".75" stroke-linecap="round"/>`
  // barba y bigote
  if (beard !== 'none') b += beardSvg(beard, bg, hair)
  // boca
  const lip = female ? '#b8423e' : mix(skin, '#8a3028', 0.55), my = beard === 'none' || beard === 'stubble' ? 86.5 : 86
  const mood = Math.max(-1, Math.min(1.4, 0.6 - stern * 0.35))
  b += `<path d="M53.4 ${my}Q60 ${my + mood} 66.6 ${my}" stroke="${mix(lip, '#000000', 0.35)}" stroke-width="1.3" fill="none" stroke-linecap="round"/><path d="M54.4 ${my + 0.4}Q60 ${my + 3.4 + (female ? 1 : 0) + mood * 0.3} 65.6 ${my + 0.4}Q60 ${my + 1.3} 54.4 ${my + 0.4}Z" fill="${lip}" opacity="${beard === 'none' || beard === 'stubble' ? 0.8 : 0.55}"/>`
  // pelo y tocado
  b += hairFront(style, hg, hair)
  b += gearSvg(s, gear, sp.gearCol, female)
  if (ex.includes('patch')) b += `<ellipse cx="50.5" cy="62" rx="5.8" ry="5" fill="#15100c"/><path d="M45 58L38 48M56 58L82 50" stroke="#15100c" stroke-width="1.4"/>`
  if (gear === 'none' && age >= 1 && style !== 'bald') b += ''
  // luz de contorno (pintura)
  b += `<path d="M38 60C37 46 44 34 54 31" stroke="#fff" stroke-width="1.4" opacity=".15" fill="none"/>`
  return o.transform ? `<g transform="${o.transform}">${b}</g>` : b
}

// ───────────────────────── Datos: héroes ─────────────────────────
const toga = (c1 = P.marble, c2 = P.purple): Partial<FaceSpec> => ({ garb: 'toga', c1, c2 })
const arm = (cloak: string = P.red, garb: Garb = 'armour'): Partial<FaceSpec> => ({ garb, c1: cloak, c2: P.gold })
const imp = (c1: string = P.purple): Partial<FaceSpec> => ({ garb: 'imperial', c1, c2: P.red })

const H: Record<string, FaceSpec> = {
  romulo: { age: 1, skin: tone.tan, hair: hairs.dark, style: 'curly', beard: 'short', gear: 'helmet', gearCol: P.bronzeHi, stern: 1, jaw: 1.08, ...arm(P.redLo), branch: 'military' },
  numa: { age: 3, skin: tone.fair, hair: hairs.white, style: 'long', beard: 'long', gear: 'veil', gearCol: P.marbleHi, stern: -1, nose: 1, ...toga(P.marbleHi, P.purple), branch: 'politics' },
  servio: { age: 2, skin: tone.olive, hair: hairs.grey, style: 'curly', beard: 'full', gear: 'diadem', gearCol: P.redHi, stern: 0, ...toga(P.ochreHi, P.red), branch: 'government' },
  bruto: { age: 2, skin: tone.olive, hair: hairs.dark, style: 'crop', beard: 'short', stern: 3, nose: 2, jaw: 1.06, ...toga(P.marble, P.red), branch: 'politics' },
  cincinato: { age: 3, skin: tone.ruddy, hair: hairs.grey, style: 'receding', beard: 'stubble', beardCol: hairs.grey, stern: -1, nose: 2, ...{ garb: 'tunic' as Garb, c1: '#8a6a3c' }, extras: ['flush'], branch: 'military' },
  camilo: { age: 2, skin: tone.olive, hair: hairs.brown, style: 'crop', beard: 'stubble', gear: 'laurel', stern: 2, jaw: 1.04, ...arm(P.redHi), branch: 'military' },
  apio: { age: 3, skin: tone.fair, hair: hairs.white, style: 'receding', beard: 'none', blind: true, stern: -1, nose: 2, ...toga(P.marble, P.purple), branch: 'government' },
  curio: { age: 2, skin: tone.tan, hair: hairs.dark, style: 'curly', beard: 'short', gear: 'helmet', gearCol: P.ironHi, stern: 3, jaw: 1.14, nose: 2, extras: ['scar'], ...arm(P.cypress, 'mail'), branch: 'military' },
  duilio: { age: 1, skin: tone.olive, hair: hairs.dark, style: 'wavy', beard: 'short', gear: 'helmet', gearCol: P.bronzeHi, stern: 1, ...arm(P.tiber), branch: 'military' },
  fabio: { age: 3, skin: tone.fair, hair: hairs.grey, style: 'receding', beard: 'stubble', beardCol: hairs.grey, gear: 'helmet', gearCol: P.bronze, stern: 0, nose: 1, ...arm('#4a3a30', 'armour'), branch: 'military' },
  escipionAfricano: { age: 1, skin: tone.olive, hair: hairs.dark, style: 'wavy', beard: 'none', gear: 'goldLaurel', stern: 0, jaw: 1.04, ...arm(P.redHi), branch: 'military' },
  caton: { age: 3, skin: tone.ruddy, hair: hairs.red, style: 'receding', beard: 'none', stern: 3, nose: 2, jaw: 1.1, eye: '#7e8a8e', extras: ['flush'], ...toga(P.marbleLo, P.redLo), branch: 'politics' },
  escipionEmiliano: { age: 1, skin: tone.olive, hair: hairs.brown, style: 'crop', beard: 'stubble', gear: 'mural', stern: 1, ...arm(P.redHi), branch: 'military' },
  gracos: { age: 0, skin: tone.olive, hair: hairs.dark, style: 'wavy', beard: 'none', stern: 1, ...toga(P.marble, P.red), branch: 'politics' },
  mario: { age: 2, skin: tone.ruddy, hair: hairs.grey, style: 'crop', beard: 'none', gear: 'galea', gearCol: P.ironHi, stern: 3, jaw: 1.18, nose: 2, extras: ['scar'], ...arm(P.red, 'segmentata'), branch: 'military' },
  sila: { age: 2, skin: tone.pale, hair: hairs.blond, style: 'fringe', beard: 'none', gear: 'laurel', stern: 2, eye: '#6d8fb0', extras: ['flush'], jaw: 0.96, ...toga(P.purpleHi, P.gold), branch: 'politics' },
  pompeyo: { age: 1, skin: tone.olive, hair: hairs.chestnut, style: 'curly', beard: 'none', gear: 'goldLaurel', stern: 0, jaw: 1.02, ...arm(P.purple), branch: 'military' },
  ciceron: { age: 2, skin: tone.fair, hair: hairs.ash, style: 'receding', beard: 'none', stern: -1, nose: 2, jaw: 0.94, ...toga(P.marble, P.purple), branch: 'politics' },
  cesar: { age: 2, skin: tone.olive, hair: hairs.ash, style: 'receding', beard: 'none', gear: 'goldLaurel', stern: 1, jaw: 0.9, nose: 2, ...arm(P.purple), branch: 'military' },
  agripa: { age: 2, skin: tone.tan, hair: hairs.dark, style: 'crop', beard: 'stubble', gear: 'rostral', stern: 2, jaw: 1.16, nose: 2, ...arm(P.tiber, 'segmentata'), branch: 'military' },
  augusto: { age: 1, skin: tone.fair, hair: hairs.chestnut, style: 'fringe', beard: 'none', gear: 'goldLaurel', stern: 0, jaw: 0.94, ...toga(P.marble, P.purple), branch: 'government' },
  germanico: { age: 0, skin: tone.olive, hair: hairs.brown, style: 'curly', beard: 'none', gear: 'laurel', stern: 0, jaw: 1.02, ...arm(P.cypress, 'segmentata'), branch: 'military' },
  trajano: { age: 2, skin: tone.tan, hair: hairs.grey, style: 'fringe', beard: 'none', gear: 'goldLaurel', stern: 1, jaw: 1.2, nose: 2, ...arm(P.red, 'segmentata'), branch: 'military' },
  adriano: { age: 2, skin: tone.olive, hair: hairs.dark, style: 'curly', beard: 'short', gear: 'goldLaurel', stern: 0, jaw: 1.02, ...arm(P.purple), c2: P.gold, branch: 'government' },
  marcoAurelio: { age: 2, skin: tone.fair, hair: hairs.ash, style: 'curly', beard: 'full', gear: 'none', stern: -1, nose: 1, eye: '#4d3d2c', ...imp(P.purple), branch: 'politics' },
  septimioSevero: { age: 2, skin: tone.brown, hair: hairs.grey, style: 'curly', beard: 'forked', beardCol: hairs.grey, gear: 'goldLaurel', stern: 2, jaw: 1.06, ...arm(P.purple), branch: 'military' },
  aureliano: { age: 2, skin: tone.tan, hair: hairs.grey, style: 'crop', beard: 'stubble', beardCol: hairs.grey, gear: 'radiate', stern: 3, jaw: 1.16, nose: 2, ...arm(P.redLo, 'segmentata'), branch: 'military' },
  diocleciano: { age: 2, skin: tone.tan, hair: hairs.grey, style: 'crop', beard: 'short', beardCol: hairs.grey, gear: 'diadem', gearCol: P.marbleHi, stern: 1, ...imp(P.purple), branch: 'government' },
  constantino: { age: 1, skin: tone.olive, hair: hairs.brown, style: 'fringe', beard: 'none', gear: 'diadem', gearCol: P.redHi, stern: 0, jaw: 1.1, eye: '#2d2018', ...imp(P.purpleHi), branch: 'politics' },
  teodosio: { age: 2, skin: tone.tan, hair: hairs.dark, style: 'curly', beard: 'short', gear: 'diadem', gearCol: P.tiberHi, stern: 1, jaw: 1.06, ...imp('#4a2a60'), branch: 'politics' },
  estilicon: { age: 2, skin: tone.pale, hair: hairs.chestnut, style: 'long', beard: 'drooping', gear: 'spangen', gearCol: P.ironHi, stern: 2, jaw: 1.1, ...arm('#5a4a30', 'mail'), extras: ['torc'], branch: 'military' },
  aecio: { age: 2, skin: tone.olive, hair: hairs.black, style: 'crop', beard: 'moustache', gear: 'spangen', gearCol: P.bronze, stern: 2, jaw: 1.02, ...arm(P.tiber, 'scale'), branch: 'military' },
}

export const heroIds = Object.keys(H) as HeroId[]
export type HeroId =
  | 'romulo' | 'numa' | 'servio' | 'bruto' | 'cincinato' | 'camilo' | 'apio' | 'curio' | 'duilio' | 'fabio' | 'escipionAfricano'
  | 'caton' | 'escipionEmiliano' | 'gracos' | 'mario' | 'sila' | 'pompeyo' | 'ciceron' | 'cesar' | 'agripa' | 'augusto'
  | 'germanico' | 'trajano' | 'adriano' | 'marcoAurelio' | 'septimioSevero' | 'aureliano' | 'diocleciano' | 'constantino'
  | 'teodosio' | 'estilicon' | 'aecio'

const heroNames: Record<HeroId, string> = {
  romulo: 'Rómulo', numa: 'Numa Pompilio', servio: 'Servio Tulio', bruto: 'Lucio Junio Bruto', cincinato: 'Cincinato', camilo: 'Marco Furio Camilo',
  apio: 'Apio Claudio el Ciego', curio: 'Manio Curio Dentato', duilio: 'Cayo Duilio', fabio: 'Quinto Fabio Máximo', escipionAfricano: 'Escipión el Africano',
  caton: 'Catón el Viejo', escipionEmiliano: 'Escipión Emiliano', gracos: 'Tiberio y Cayo Graco', mario: 'Cayo Mario', sila: 'Sila', pompeyo: 'Pompeyo',
  ciceron: 'Cicerón', cesar: 'Julio César', agripa: 'Marco Vipsanio Agripa', augusto: 'Augusto', germanico: 'Germánico', trajano: 'Trajano', adriano: 'Adriano',
  marcoAurelio: 'Marco Aurelio', septimioSevero: 'Septimio Severo', aureliano: 'Aureliano', diocleciano: 'Diocleciano', constantino: 'Constantino',
  teodosio: 'Teodosio I', estilicon: 'Estilicón', aecio: 'Flavio Aecio',
}

// ───────────────────────── Datos: facciones y funciones genéricas ─────────────────────────
type Culture = 'italic' | 'celtic' | 'punic' | 'greek' | 'steppe' | 'persian' | 'germanic' | 'dacian' | 'pirate' | 'palmyra' | 'roman'
const cultureOf: Record<FactionId, Culture> = {
  etruscans: 'italic', latins: 'italic', sabines: 'italic', volsci: 'italic', samnites: 'italic', gauls: 'celtic', italiots: 'greek', epirus: 'greek', carthage: 'punic',
  macedon: 'greek', seleucids: 'greek', ptolemies: 'greek', numidians: 'punic', iberians: 'celtic', lusitanians: 'celtic', illyrians: 'dacian', pontus: 'greek',
  parthia: 'persian', germans: 'germanic', britons: 'celtic', dacians: 'dacian', sassanids: 'persian', goths: 'germanic', alamanni: 'germanic', franks: 'germanic',
  vandals: 'germanic', huns: 'steppe', palmyra: 'palmyra', gallicEmpire: 'roman', eastRome: 'roman', pirates: 'pirate',
}

const base: Record<Culture, FaceSpec> = {
  italic: { age: 2, skin: tone.olive, hair: hairs.dark, style: 'curly', beard: 'short', gear: 'helmet', gearCol: P.bronzeHi, ...arm(P.terra) },
  celtic: { age: 1, skin: tone.pale, hair: hairs.red, style: 'long', beard: 'drooping', gear: 'winged', gearCol: P.bronzeHi, garb: 'furs', c1: '#6a4c32', extras: ['torc'] },
  punic: { age: 2, skin: tone.brown, hair: hairs.black, style: 'curly', beard: 'full', gear: 'band', gearCol: P.purple, garb: 'robe', c1: P.purple, c2: P.gold, extras: ['earring', 'kohl'] },
  greek: { age: 2, skin: tone.olive, hair: hairs.dark, style: 'curly', beard: 'full', gear: 'diadem', gearCol: P.redHi, garb: 'robe', c1: P.tiber, c2: P.gold },
  steppe: { age: 2, skin: tone.tan, hair: hairs.black, style: 'topknot', beard: 'moustache', gear: 'fur', garb: 'furs', c1: '#5a3f2a', extras: ['scar'], stern: 2 },
  persian: { age: 2, skin: tone.olive, hair: hairs.black, style: 'curly', beard: 'pointed', gear: 'tiara', gearCol: P.purple, ...arm(P.tiberLo, 'scale'), extras: ['kohl'] },
  germanic: { age: 1, skin: tone.pale, hair: hairs.blond, style: 'braids', beard: 'full', gear: 'none', garb: 'furs', c1: '#6e5238', extras: ['flush'] },
  dacian: { age: 2, skin: tone.fair, hair: hairs.brown, style: 'long', beard: 'drooping', gear: 'phrygian', gearCol: P.redHi, garb: 'tunic', c1: P.terra },
  pirate: { age: 2, skin: tone.brown, hair: hairs.black, style: 'wavy', beard: 'stubble', gear: 'bandana', gearCol: P.red, garb: 'tunic', c1: '#3a4a52', extras: ['patch', 'earring', 'scar'], stern: 2 },
  palmyra: { age: 1, skin: tone.olive, hair: hairs.black, style: 'bun', beard: 'none', gear: 'diadem', gearCol: P.tiberHi, female: true, garb: 'imperial', c1: P.purpleHi, c2: P.gold },
  roman: { age: 2, skin: tone.olive, hair: hairs.dark, style: 'crop', beard: 'stubble', gear: 'goldLaurel', ...arm(P.purple) },
}
const factionTweak: Partial<Record<FactionId, FaceSpec>> = {
  etruscans: { gear: 'goldLaurel', beard: 'pointed', garb: 'toga', c1: P.ochreHi, c2: P.red },
  latins: { gear: 'none', beard: 'none', garb: 'toga', c1: P.marble, c2: P.terra },
  sabines: { gear: 'helmet', beard: 'full', hair: hairs.brown },
  volsci: { gear: 'helmet', gearCol: P.iron, hair: hairs.chestnut, garb: 'furs', c1: '#6a4a30' },
  samnites: { gear: 'feathers', gearCol: P.bronzeHi, beard: 'stubble', stern: 2, garb: 'armour', c1: P.cypress },
  gauls: { gear: 'winged', hair: hairs.red, stern: 2 },
  britons: { gear: 'none', hair: hairs.blond, extras: ['woad', 'torc'], style: 'braids', stern: 2 },
  iberians: { gear: 'none', hair: hairs.black, style: 'curly', beard: 'moustache', garb: 'tunic', c1: P.marbleLo, c2: P.redLo, extras: ['earring'], skin: tone.olive },
  lusitanians: { gear: 'helmet', gearCol: P.bronze, hair: hairs.black, beard: 'short', garb: 'tunic', c1: '#7a5a38' },
  italiots: { gear: 'goldLaurel', beard: 'short', garb: 'robe', c1: P.marbleLo, c2: P.tiber },
  epirus: { gear: 'horned', gearCol: P.bronzeHi, beard: 'short', garb: 'armour', c1: P.red, stern: 2 },
  macedon: { gear: 'kausia', gearCol: P.redHi, beard: 'none', age: 1, garb: 'armour', c1: P.purple, style: 'wavy' },
  seleucids: { gear: 'diadem', gearCol: P.tiberHi, beard: 'full', garb: 'imperial', c1: '#6a3a70' },
  ptolemies: { gear: 'nemes', gearCol: P.tiber, beard: 'none', extras: ['kohl'], garb: 'robe', c1: P.marbleHi, c2: P.gold },
  pontus: { gear: 'diadem', gearCol: P.redHi, beard: 'full', stern: 3, garb: 'armour', c1: P.tiberLo, age: 2 },
  numidians: { gear: 'band', gearCol: P.red, beard: 'short', style: 'braids', skin: tone.dark, garb: 'tunic', c1: P.ochreHi, c2: P.terra, extras: ['earring'] },
  carthage: { skin: tone.brown },
  parthia: { gear: 'tiara', gearCol: P.purple, style: 'wavy', beard: 'pointed' },
  sassanids: { gear: 'tiara', gearCol: P.tiber, beard: 'full', style: 'wavy', garb: 'imperial', c1: '#2c3a5c', stern: 3 },
  germans: { style: 'topknot', beard: 'long', hair: hairs.blond, stern: 2 },
  alamanni: { style: 'braids', hair: hairs.chestnut, beard: 'drooping', stern: 2 },
  franks: { style: 'long', hair: hairs.blond, beard: 'moustache', gear: 'helmet', gearCol: P.iron, garb: 'mail', c1: P.cypress },
  goths: { gear: 'spangen', gearCol: P.ironHi, style: 'long', hair: hairs.ash, beard: 'drooping', garb: 'mail', c1: P.tiberLo, extras: ['torc'] },
  vandals: { gear: 'helmet', gearCol: P.bronze, style: 'curly', hair: hairs.chestnut, beard: 'full', garb: 'scale', c1: P.terraLo },
  huns: {},
  dacians: { gear: 'phrygian', hair: hairs.chestnut },
  illyrians: { gear: 'helmet', gearCol: P.bronzeHi, style: 'crop', beard: 'short', garb: 'armour', c1: P.red, hair: hairs.dark },
  gallicEmpire: { gear: 'radiate', beard: 'drooping', hair: hairs.chestnut, c1: P.cypressLo, garb: 'segmentata' },
  eastRome: { gear: 'diadem', gearCol: P.marbleHi, beard: 'short', garb: 'imperial', c1: '#3d2a6a', age: 2 },
  palmyra: {},
  pirates: {},
}

export type PortraitRole = 'leader' | 'senator' | 'rival'
export type PortraitId = HeroId | FactionId | 'senator' | 'rival' | 'consul' | 'matron'
export type PortraitOpts = { role?: PortraitRole; variant?: number }

const romanRole = (id: 'senator' | 'rival' | 'consul' | 'matron'): FaceSpec => {
  const m: Record<typeof id, FaceSpec> = {
    senator: { age: 3, skin: tone.fair, hair: hairs.grey, style: 'receding', beard: 'none', stern: 1, nose: 2, ...toga(P.marble, P.purple), branch: 'politics' },
    rival: { age: 2, skin: tone.olive, hair: hairs.black, style: 'crop', beard: 'stubble', gear: 'galea', gearCol: P.ironHi, stern: 3, jaw: 1.12, extras: ['scar'], ...arm(P.redLo, 'segmentata'), branch: 'military' },
    consul: { age: 2, skin: tone.olive, hair: hairs.dark, style: 'crop', beard: 'none', gear: 'laurel', stern: 1, ...toga(P.marble, P.purple), branch: 'government' },
    matron: { age: 1, skin: tone.fair, hair: hairs.brown, style: 'bun', female: true, gear: 'veil', gearCol: P.terraHi, garb: 'robe', c1: P.terra, c2: P.gold, branch: 'politics' },
  }
  return m[id]
}

const varySpec = (sp: FaceSpec, v: number): FaceSpec => {
  if (!v) return sp
  const skins = Object.values(tone), hs = [hairs.dark, hairs.brown, hairs.chestnut, hairs.black, hairs.grey, hairs.red]
  return { ...sp, skin: sp.skin && v % 3 === 0 ? skins[v % skins.length] : sp.skin, hair: v % 2 ? hs[v % hs.length] : sp.hair, jaw: (sp.jaw ?? 1) + ((v % 5) - 2) * 0.03, nose: ((v % 3) as 0 | 1 | 2), stern: (sp.stern ?? 0) + ((v % 3) - 1) }
}

const specFor = (id: PortraitId, o: PortraitOpts): FaceSpec => {
  if (id in H) return H[id]
  if (id === 'senator' || id === 'rival' || id === 'consul' || id === 'matron') return romanRole(id)
  const fid = id as FactionId, cult = cultureOf[fid]
  let sp: FaceSpec = { ...base[cult], ...(factionTweak[fid] ?? {}), branch: 'foreign' }
  if (o.role === 'senator') sp = { ...sp, gear: cult === 'palmyra' ? sp.gear : 'none', age: 3, stern: 0, hair: sp.hair === hairs.black ? hairs.grey : sp.hair, garb: cult === 'roman' ? 'toga' : cult === 'germanic' || cult === 'steppe' || cult === 'celtic' ? 'furs' : 'robe', c1: sp.c1 ?? P.marble, extras: sp.extras?.filter(e => e !== 'scar') }
  if (o.role === 'rival') sp = { ...sp, stern: 3, age: 2, extras: [...(sp.extras ?? []), 'scar'], garb: cult === 'roman' || cult === 'italic' ? 'segmentata' : sp.garb }
  return sp
}

const portraitTitle = (id: PortraitId, role?: PortraitRole) => {
  if (id in heroNames) return `Retrato de ${heroNames[id as HeroId]}`
  const r = role === 'senator' ? 'senador' : role === 'rival' ? 'rival' : 'líder'
  if (id === 'senator') return 'Retrato de un senador romano'
  if (id === 'rival') return 'Retrato de un rival romano'
  if (id === 'consul') return 'Retrato de un cónsul'
  if (id === 'matron') return 'Retrato de una matrona romana'
  return `Retrato de ${r}${Object.hasOwn(factions, id) ? ` de ${factions[id as FactionId].name}` : ''}`
}

/** Retrato (busto) en viewBox 120×150. Héroes de §12, roles romanos genéricos y líderes/senadores/rivales por pueblo. */
export const portrait = (id: PortraitId, o: PortraitOpts = {}) => {
  const own = (factionIds as readonly string[]).includes(id) ? (o.role ?? 'leader') === 'leader' : !o.role && !o.variant
  const img = own && painted(`${(factionIds as readonly string[]).includes(id) ? 'factions' : 'heroes'}/${id}`, portraitTitle(id, o.role))
  if (img) return img
  const sp = varySpec(specFor(id, o), o.variant ?? 0)
  const s = new Svg('pt', 120, 150, portraitTitle(id, o.role))
  const [ca, cb] = frameBy[sp.branch ?? 'foreign']
  const clip = s.clip('<rect x="2" y="2" width="116" height="146" rx="10"/>')
  s.add(`<g clip-path="url(#${clip})"><rect width="120" height="150" fill="${s.rad([[0, mix(ca, '#ffffff', 0.25)], [0.55, ca], [1, cb]], 0.5, 0.3, 0.85)}"/>`)
  s.add(`<path d="M0 100C30 90 90 90 120 100V150H0Z" fill="#000" opacity=".18"/>`)
  s.add(`<circle cx="60" cy="58" r="46" fill="${s.rad([[0, '#fff', 0.2], [1, '#fff', 0]])}"/>`)
  if (id === 'gracos') s.add(bust(s, { ...H.gracos, age: 1, hair: hairs.brown, style: 'curly', jaw: 1.05 }, { transform: 'translate(-26 10) scale(.82)' }), bust(s, { ...H.gracos, age: 0, skin: tone.olive }, { transform: 'translate(22 -2) scale(.97)' }))
  else s.add(bust(s, sp))
  s.add(`<rect width="120" height="150" fill="${s.rad([[0.62, '#000', 0], [1, '#000', 0.4]], 0.5, 0.45, 0.8)}"/></g>`)
  const ring = s.lin([[0, P.goldHi], [0.5, P.gold], [1, P.goldLo]], 0, 0, 1, 1)
  s.add(`<rect x="2" y="2" width="116" height="146" rx="10" fill="none" stroke="${ring}" stroke-width="3"/><rect x="6" y="6" width="108" height="138" rx="7" fill="none" stroke="${P.goldHi}" stroke-width=".7" opacity=".5"/>`)
  return s.out()
}

/** Retrato del jugador según época (Rex, Cónsul, Triunviro, Princeps, Emperador soldado, Dominus…). */
export const playerPortrait = (era: Era) => {
  const sp: FaceSpec[] = [
    { age: 2, skin: tone.tan, hair: hairs.dark, style: 'curly', beard: 'full', gear: 'diadem', gearCol: P.redHi, ...imp(P.red), c2: P.gold, branch: 'government' },
    { ...romanRole('consul') },
    { age: 2, skin: tone.olive, hair: hairs.dark, style: 'crop', beard: 'stubble', gear: 'galea', gearCol: P.ironHi, stern: 2, ...arm(P.red), branch: 'military' },
    { age: 2, skin: tone.olive, hair: hairs.ash, style: 'receding', beard: 'none', gear: 'laurel', stern: 1, ...toga(P.marble, P.purple), branch: 'politics' },
    { age: 1, skin: tone.fair, hair: hairs.chestnut, style: 'fringe', beard: 'none', gear: 'goldLaurel', ...imp(P.purple), branch: 'government' },
    { age: 2, skin: tone.tan, hair: hairs.grey, style: 'crop', beard: 'stubble', gear: 'radiate', stern: 3, jaw: 1.14, ...arm(P.redLo, 'segmentata'), branch: 'military' },
    { age: 2, skin: tone.olive, hair: hairs.dark, style: 'fringe', beard: 'none', gear: 'diadem', gearCol: P.marbleHi, stern: 1, ...imp(P.purpleHi), branch: 'government' },
  ]
  const e = sp[era]
  const s = new Svg('pp', 120, 150, 'Retrato del jugador'), [ca, cb] = frameBy[e.branch ?? 'government']
  const clip = s.clip('<rect x="2" y="2" width="116" height="146" rx="10"/>')
  s.add(`<g clip-path="url(#${clip})"><rect width="120" height="150" fill="${s.rad([[0, mix(ca, '#ffffff', 0.25)], [0.6, ca], [1, cb]], 0.5, 0.3, 0.85)}"/>`, bust(s, e), `<rect width="120" height="150" fill="${s.rad([[0.62, '#000', 0], [1, '#000', 0.4]], 0.5, 0.45, 0.8)}"/></g>`)
  s.add(`<rect x="2" y="2" width="116" height="146" rx="10" fill="none" stroke="${P.gold}" stroke-width="3"/>`)
  return s.out()
}

/** Todos los ids con retrato propio (héroes + pueblos + roles romanos). */
export const portraitIds: PortraitId[] = [...heroIds, ...factionIds, 'senator', 'rival', 'consul', 'matron']
