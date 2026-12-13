// Arte de tarjeta de unidad: infantería, caballería, distancia, asedio y naval por época, con variantes por cultura enemiga.
import type { Era, FactionId, UnitCategory } from '../../game/contracts'
import { P, Svg, f, flame, ridge, shadow, smoke, vignette, waves, cloud, sun } from './ornaments'
import { eraPalettes } from './eras'
import { painted, unitPaintedKey } from './painted'

export type Culture = 'rome' | 'gauls' | 'carthage' | 'greek' | 'germanic' | 'parthian' | 'steppe' | 'italic' | 'iberian' | 'pirate'

type Helm = 'none' | 'monte' | 'galea' | 'spangen' | 'plume' | 'conical' | 'kausia' | 'cap' | 'fur' | 'winged' | 'corinth'
type Armour = 'none' | 'linen' | 'mail' | 'seg' | 'bronze' | 'scale' | 'fur' | 'triple'
type ShieldK = 'scutum' | 'oval' | 'round' | 'hoplon' | 'parma' | 'kite' | 'none'
type Weapon = 'pilum' | 'spear' | 'sarissa' | 'sword' | 'javelin' | 'bow' | 'sling' | 'lance' | 'axe'
type Kit = {
  skin: string; hair: string; tunic: string; armour: Armour; armourCol?: string; helm: Helm; helmCol?: string; crest?: string
  shield: ShieldK; shieldCol: string; shieldTrim: string; emblem?: 'bolt' | 'wing' | 'boss' | 'tanit' | 'star' | 'wheel' | 'cross' | 'none'
  weapon: Weapon; trousers?: string; cloak?: string; beard?: boolean; torc?: boolean; boots?: string
}

const R = P.red
const romeBase = (over: Partial<Kit>): Kit => ({
  skin: P.skin, hair: '#3a2a1c', tunic: R, armour: 'mail', helm: 'monte', shield: 'scutum', shieldCol: R, shieldTrim: P.gold, emblem: 'boss', weapon: 'pilum', boots: '#4a3020', ...over,
})

// ───────────────────────── Figura de soldado ─────────────────────────
const mixc = (a: string, b: string, t: number) => {
  const pa = [1, 3, 5].map(i => parseInt(a.slice(i, i + 2), 16)), pb = [1, 3, 5].map(i => parseInt(b.slice(i, i + 2), 16))
  return '#' + pa.map((v, i) => Math.round(v + (pb[i] - v) * t).toString(16).padStart(2, '0')).join('')
}

/** Torso + cabeza (+ casco) en coordenadas locales: cintura en y=-50, cabeza en y=-97. */
const upper = (s: Svg, k: Kit, withShield: boolean) => {
  const sk = s.lin([[0, mixc(k.skin, '#ffffff', 0.25)], [1, mixc(k.skin, '#000000', 0.15)]], 0, 0, 1, 1)
  const gold = s.lin([[0, P.goldHi], [1, P.goldLo]], 0, 0, 1, 1)
  const ac = k.armourCol ?? (k.armour === 'bronze' || k.armour === 'triple' || k.armour === 'scale' ? P.bronze : k.armour === 'linen' ? '#d9ccb0' : k.armour === 'fur' ? '#6a4c32' : P.iron)
  const arm = s.lin([[0, mixc(ac, '#ffffff', 0.35)], [0.5, ac], [1, mixc(ac, '#000000', 0.4)]], 0, 0, 1, 0)
  const tun = s.lin([[0, mixc(k.tunic, '#ffffff', 0.18)], [1, mixc(k.tunic, '#000000', 0.3)]], 0, 0, 1, 0)
  let o = ''
  // cuello y brazo derecho (el que sostiene el arma)
  o += `<path d="M-4 -90H4V-84H-4Z" fill="${sk}"/>`
  o += `<path d="M13 -84C20 -82 26 -74 27 -64" stroke="${k.armour === 'none' || k.armour === 'linen' ? sk : tun}" stroke-width="7" fill="none" stroke-linecap="round"/><circle cx="27" cy="-62" r="3.6" fill="${sk}"/>`
  // torso
  o += `<path d="M-15 -86C-8 -91 8 -91 15 -86L16 -50H-16Z" fill="${k.armour === 'none' ? tun : arm}"/>`
  if (k.armour === 'mail') o += `<path d="M-14 -78H14M-14 -70H14M-15 -62H15M-15 -55H15" stroke="#1c2026" stroke-width="2.2" stroke-dasharray="1.2 2.2" opacity=".5"/><path d="M-15 -86C-20 -84 -20 -76 -17 -70L-14 -72Z M15 -86C20 -84 20 -76 17 -70L14 -72Z" fill="${arm}"/>`
  else if (k.armour === 'seg') for (let i = 0; i < 6; i++) o += `<path d="M-15 ${-84 + i * 6}Q0 ${-80 + i * 6} 15 ${-84 + i * 6}" stroke="#20242a" stroke-width="1" fill="none" opacity=".7"/><path d="M-15 ${-83 + i * 6}Q0 ${-79 + i * 6} 15 ${-83 + i * 6}" stroke="#fff" stroke-width=".7" fill="none" opacity=".4"/>`
  else if (k.armour === 'bronze') o += `<path d="M-8 -80C-4 -72 4 -72 8 -80M0 -72V-52M-9 -62Q0 -57 9 -62" stroke="${P.bronzeHi}" stroke-width="1.4" fill="none" opacity=".8"/>`
  else if (k.armour === 'scale') for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) o += `<path d="M${-14 + c * 5.4 + (r % 2) * 2.6} ${-82 + r * 8}a2.7 2.7 0 0 0 5.4 0" stroke="#4d3412" stroke-width=".9" fill="none" opacity=".7"/>`
  else if (k.armour === 'triple') o += `<circle cx="-7" cy="-74" r="5.6" fill="${P.bronzeHi}" stroke="${P.bronze}"/><circle cx="7" cy="-74" r="5.6" fill="${P.bronzeHi}" stroke="${P.bronze}"/><circle cx="0" cy="-62" r="5.6" fill="${P.bronzeHi}" stroke="${P.bronze}"/>`
  else if (k.armour === 'fur') o += `<path d="M-16 -86L-12 -78L-8 -86L-4 -78L0 -86L4 -78L8 -86L12 -78L16 -86" stroke="#a98660" stroke-width="3" fill="none"/>`
  else if (k.armour === 'linen') o += `<path d="M-15 -66H15M-15 -58H15" stroke="#a69878" stroke-width="1.4" opacity=".7"/>`
  // cinturón
  o += `<rect x="-16" y="-54" width="32" height="4.4" fill="#4a3020"/><rect x="-3" y="-54.4" width="6" height="5" fill="${gold}"/>`
  // cabeza
  o += `<circle cx="0" cy="-97" r="8.6" fill="${sk}"/><path d="M-8.6 -96A8.6 8.6 0 0 1 8.6 -96" fill="#000" opacity=".0"/>`
  o += `<path d="M-4.4 -98h3M1.4 -98h3" stroke="#2a1a10" stroke-width="1.6" stroke-linecap="round"/><path d="M-2 -92Q0 -90.6 2 -92" stroke="#7a3a2a" stroke-width="1.1" fill="none"/>`
  if (k.beard) o += `<path d="M-8 -96C-8 -88 -4 -86 0 -86C4 -86 8 -88 8 -96C6 -92 4 -91 0 -91C-4 -91 -6 -92 -8 -96Z" fill="${k.hair}"/>`
  if (k.torc) o += `<path d="M-8 -87Q0 -82 8 -87" stroke="${gold}" stroke-width="2.4" fill="none"/>`
  const hc = k.helmCol ?? P.bronzeHi, hd = mixc(hc, '#000000', 0.45), hg = s.lin([[0, mixc(hc, '#ffffff', 0.3)], [1, hd]], 0, 0, 1, 1)
  switch (k.helm) {
    case 'none': o += `<path d="M-9 -98C-9 -112 9 -112 9 -98C6 -104 -6 -104 -9 -98Z" fill="${k.hair}"/>`; break
    case 'cap': o += `<path d="M-9.4 -98C-10 -110 10 -110 9.4 -98C4 -102 -4 -102 -9.4 -98Z" fill="${hg}"/>`; break
    case 'fur': o += `<path d="M-10 -97C-10 -112 10 -112 10 -97L8 -100L5 -97L2 -101L-2 -97L-5 -101L-8 -98Z" fill="${hc}"/>`; break
    case 'conical': o += `<path d="M-9.6 -98C-9 -106 -3 -113 2 -116C5 -112 10 -106 9.6 -98C4 -103 -4 -103 -9.6 -98Z" fill="${hg}"/><path d="M-9.6 -98H9.6" stroke="${hd}" stroke-width="1.4"/>`; break
    case 'kausia': o += `<path d="M-12 -101C-12 -111 12 -111 12 -101C12 -98 -12 -98 -12 -101Z" fill="${hg}"/>`; break
    default: {
      if (k.helm === 'galea') o += `<path d="M-10 -106C-8 -116 8 -116 10 -106C4 -110 -4 -110 -10 -106Z" fill="${k.crest ?? R}"/>`
      if (k.helm === 'plume') o += `<path d="M-3 -108C-6 -124 6 -126 3 -108Z" fill="${k.crest ?? R}"/><path d="M0 -108C-1 -122 5 -124 4 -108Z" fill="${mixc(k.crest ?? R, '#ffffff', 0.3)}"/>`
      if (k.helm === 'winged') o += `<path d="M-9 -104C-14 -108 -16 -114 -15 -120C-11 -116 -8 -112 -6 -108Z" fill="${P.marble}"/><path d="M9 -104C14 -108 16 -114 15 -120C11 -116 8 -112 6 -108Z" fill="${P.marble}"/>`
      o += `<path d="M-9.4 -97C-10 -111 10 -111 9.4 -97L8 -99C3 -102 -3 -102 -8 -99Z" fill="${hg}"/><path d="M-9.4 -97L-9 -90L-6 -92L-6.6 -99ZM9.4 -97L9 -90L6 -92L6.6 -99Z" fill="${hd}"/>`
      if (k.helm === 'spangen') o += `<path d="M0 -109V-100M-5 -107V-100M5 -107V-100" stroke="${P.goldLo}" stroke-width="1.4"/><path d="M-1 -100H1V-93H-1Z" fill="${hd}"/>`
      if (k.helm === 'corinth') o += `<path d="M-1.4 -100H1.4V-92H-1.4Z" fill="${hd}"/><path d="M-9 -97Q0 -99 9 -97" stroke="#000" stroke-width=".6" opacity=".3"/>`
      o += `<path d="M-6 -108C-2 -111 3 -111 6 -109" stroke="#fff" stroke-width="1.2" opacity=".45" fill="none"/>`
    }
  }
  // escudo (a nuestra izquierda)
  if (withShield && k.shield !== 'none') {
    const sg = s.lin([[0, mixc(k.shieldCol, '#ffffff', 0.25)], [0.55, k.shieldCol], [1, mixc(k.shieldCol, '#000000', 0.4)]], 0, 0, 1, 1)
    const edge = k.shieldTrim
    let shp = ''
    if (k.shield === 'scutum') shp = `<path d="M-36 -86C-30 -90 -14 -90 -8 -86L-9 -36C-14 -32 -30 -32 -35 -36Z" fill="${sg}" stroke="${edge}" stroke-width="2"/>`
    else if (k.shield === 'oval') shp = `<ellipse cx="-22" cy="-62" rx="14" ry="25" fill="${sg}" stroke="${edge}" stroke-width="2"/>`
    else if (k.shield === 'kite') shp = `<path d="M-36 -86C-30 -90 -14 -90 -8 -86C-8 -62 -16 -42 -22 -30C-28 -42 -36 -62 -36 -86Z" fill="${sg}" stroke="${edge}" stroke-width="2"/>`
    else if (k.shield === 'parma') shp = `<circle cx="-20" cy="-64" r="12" fill="${sg}" stroke="${edge}" stroke-width="2"/>`
    else shp = `<circle cx="-22" cy="-60" r="${k.shield === 'hoplon' ? 22 : 19}" fill="${sg}" stroke="${edge}" stroke-width="${k.shield === 'hoplon' ? 3 : 2}"/>` + (k.shield === 'hoplon' ? `<circle cx="-22" cy="-60" r="16" fill="none" stroke="${edge}" stroke-width=".8" opacity=".6"/>` : '')
    const cx = k.shield === 'scutum' || k.shield === 'kite' ? -22 : k.shield === 'parma' ? -20 : -22, cy = k.shield === 'parma' ? -64 : -62
    o += shp
    if (k.emblem === 'bolt') o += `<path d="M${cx - 6} ${cy - 14}L${cx + 3} ${cy - 14}L${cx - 1} ${cy - 5}L${cx + 5} ${cy - 5}L${cx - 4} ${cy + 12}L${cx - 2} ${cy}H${cx - 7}Z" fill="${P.goldHi}"/><path d="M${cx - 16} ${cy - 22}Q${cx} ${cy - 30} ${cx + 12} ${cy - 22}M${cx - 16} ${cy + 22}Q${cx} ${cy + 30} ${cx + 12} ${cy + 22}" stroke="${P.goldHi}" stroke-width="1.6" fill="none"/>`
    else if (k.emblem === 'wing') o += `<path d="M${cx - 12} ${cy - 4}C${cx - 6} ${cy - 18} ${cx + 4} ${cy - 18} ${cx + 10} ${cy - 12}C${cx + 4} ${cy - 12} ${cx} ${cy - 8} ${cx - 2} ${cy}C${cx + 4} ${cy - 2} ${cx + 8} ${cy} ${cx + 10} ${cy + 4}C${cx} ${cy + 6} ${cx - 8} ${cy + 4} ${cx - 12} ${cy - 4}Z" fill="${P.goldHi}" opacity=".9"/>`
    else if (k.emblem === 'tanit') o += `<path d="M${cx - 7} ${cy + 8}H${cx + 7}L${cx} ${cy - 6}Z M${cx - 9} ${cy - 2}H${cx + 9}" stroke="${P.goldHi}" stroke-width="1.8" fill="none"/><circle cx="${cx}" cy="${cy - 10}" r="3" fill="none" stroke="${P.goldHi}" stroke-width="1.6"/>`
    else if (k.emblem === 'star') { let d = ''; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; d += `M${cx} ${cy}L${f(cx + Math.cos(a) * 13)} ${f(cy + Math.sin(a) * 13)}` } o += `<path d="${d}" stroke="${P.goldHi}" stroke-width="2.2"/>` }
    else if (k.emblem === 'wheel') o += `<circle cx="${cx}" cy="${cy}" r="10" fill="none" stroke="${P.marbleHi}" stroke-width="2"/><path d="M${cx - 10} ${cy}H${cx + 10}M${cx} ${cy - 10}V${cy + 10}" stroke="${P.marbleHi}" stroke-width="1.6"/>`
    else if (k.emblem === 'cross') o += `<path d="M${cx} ${cy - 12}V${cy + 12}M${cx - 8} ${cy - 4}H${cx + 8}" stroke="${P.marbleHi}" stroke-width="3"/>`
    if (k.emblem !== 'none') o += `<circle cx="${cx}" cy="${cy}" r="4.4" fill="${gold}" stroke="${P.goldLo}" stroke-width=".8"/><circle cx="${cx - 1}" cy="${cy - 1}" r="1.3" fill="${P.goldHi}"/>`
    o += `<path d="M-33 -84C-26 -88 -18 -88 -13 -86" stroke="#fff" stroke-width="1.6" opacity=".3" fill="none"/>`
    o += `<circle cx="-5" cy="-68" r="3.4" fill="${sk}"/>`
  } else if (withShield) o += `<path d="M-13 -84C-20 -78 -22 -68 -20 -62" stroke="${k.armour === 'none' || k.armour === 'linen' ? sk : tun}" stroke-width="7" fill="none" stroke-linecap="round"/>`
  return o
}

const weaponSvg = (k: Kit, wide = false) => {
  const wood = '#6b4a2a', steel = P.ironHi
  switch (k.weapon) {
    case 'pilum': return `<path d="M30 6L25 -110" stroke="${wood}" stroke-width="2.4"/><path d="M25.6 -80L24.6 -118" stroke="${steel}" stroke-width="1.6"/><path d="M24.6 -118L22.6 -126L26.4 -118Z" fill="${steel}"/>`
    case 'spear': return `<path d="M30 6L26 -118" stroke="${wood}" stroke-width="2.6"/><path d="M26 -134C22 -126 22 -122 26 -116C30 -122 30 -126 26 -134Z" fill="${steel}"/>`
    case 'sarissa': return `<path d="M32 6L16 -138" stroke="${wood}" stroke-width="2.6"/><path d="M16 -150C13 -144 13 -140 16 -136C19 -140 19 -144 16 -150Z" fill="${steel}"/>`
    case 'lance': return `<path d="M34 8L18 -130" stroke="${wood}" stroke-width="2.8"/><path d="M18 -146C14 -138 15 -134 18 -128C21 -134 22 -138 18 -146Z" fill="${steel}"/>`
    case 'axe': return `<path d="M30 6L28 -96" stroke="${wood}" stroke-width="2.6"/><path d="M28 -96C38 -102 42 -92 36 -84C34 -88 31 -90 28 -90Z" fill="${steel}"/><path d="M28 -96C20 -102 18 -92 24 -88Z" fill="${P.iron}"/>`
    case 'sword': return `<path d="M27 -62L33 -100" stroke="${steel}" stroke-width="4" stroke-linecap="round"/><path d="M27 -62L33 -100" stroke="#fff" stroke-width="1" opacity=".6"/><path d="M23 -64H31" stroke="${P.goldLo}" stroke-width="3"/>`
    case 'javelin': return `<path d="M28 -64L44 -106" stroke="${wood}" stroke-width="2"/><path d="M44 -106L47 -114L46 -106Z" fill="${steel}"/>`
    case 'bow': return wide ? '' : `<path d="M-32 -104Q-58 -66 -32 -26" stroke="#6b4a2a" stroke-width="3.6" fill="none" stroke-linecap="round"/><path d="M-32 -104L-14 -66L-32 -26" stroke="#e8e0cc" stroke-width=".9" fill="none"/><path d="M-14 -66H34" stroke="#8a6a3a" stroke-width="1.3"/><path d="M34 -66l-6 -2.4V-63.6Z" fill="${steel}"/>`
    case 'sling': return `<path d="M27 -62L30 -118" stroke="#d9ccb0" stroke-width="1.4"/><circle cx="31" cy="-120" r="3" fill="#8a8478"/><path d="M30 -118L40 -108M30 -118L22 -110" stroke="#d9ccb0" stroke-width="1"/><path d="M16 -52Q20 -42 14 -38L10 -50Z" fill="#8a5a32"/>`
  }
}

/** Soldado de frente a pie (pies en 0,0). */
const infantry = (s: Svg, k: Kit) => {
  const sk = s.lin([[0, mixc(k.skin, '#ffffff', 0.2)], [1, mixc(k.skin, '#000000', 0.2)]], 0, 0, 1, 0)
  const leg = k.trousers ?? sk
  let o = shadow(0, 0, 30, 5, 0.3)
  if (k.cloak) o += `<path d="M-14 -88L-20 -20L20 -20L14 -88Z" fill="${k.cloak}" opacity=".9"/>`
  o += `<path d="M-12 -38L-13 -3H-3L-2 -38Z M12 -38L13 -3H3L2 -38Z" fill="${leg}"/><path d="M-13.6 -8H-2.6V0H-14.4ZM13.6 -8H2.6V0H14.4Z" fill="${k.boots ?? '#4a3020'}"/>`
  o += `<path d="M-17 -50L-19 -32H19L17 -50Z" fill="${k.tunic}"/><path d="M-17 -50L-19 -32H-12L-10 -50ZM-3 -50L-2 -32H2L3 -50ZM10 -50L12 -32H19L17 -50Z" fill="#000" opacity=".12"/>`
  if (k.armour === 'mail' || k.armour === 'bronze' || k.armour === 'seg') o += `<path d="M-14 -40H14M-14 -36H14" stroke="#8a5a32" stroke-width="2.6" stroke-dasharray="3 1.4" opacity=".8"/>`
  o += upper(s, k, true) + weaponSvg(k)
  if (k.weapon === 'bow' || k.weapon === 'sling') o += ''
  return o
}

// ───────────────────────── Caballo y jinete ─────────────────────────
const horse = (s: Svg, coat: string, armour?: string) => {
  const g = s.lin([[0, mixc(coat, '#ffffff', 0.22)], [1, mixc(coat, '#000000', 0.3)]], 0, 0, 0, 1)
  const dk = mixc(coat, '#000000', 0.5)
  let o = shadow(0, 0, 48, 6, 0.3)
  o += `<path d="M-38 -44L-44 -22L-41 -2H-35L-33 -24L-26 -42Z" fill="${dk}"/><path d="M24 -40L26 -2H32L34 -40Z" fill="${dk}"/>`
  o += `<path d="M-46 -54C-62 -50 -68 -30 -63 -14C-58 -30 -52 -40 -44 -44Z" fill="${dk}"/>`
  o += `<path d="M-46 -52C-48 -62 -30 -68 -10 -66C10 -66 30 -64 38 -56C44 -48 40 -36 30 -34C10 -30 -20 -30 -40 -36C-46 -40 -48 -46 -46 -52Z" fill="${g}"/>`
  o += `<path d="M-40 -42L-46 -22L-43 -2H-37L-35 -24L-28 -40Z" fill="${g}"/><path d="M-37 -4H-43.6L-44 0H-35.6Z M30 -4H24L23.6 0H32Z" fill="#2a1e16"/>`
  o += `<path d="M26 -62C36 -78 44 -92 50 -100L62 -96C66 -90 62 -84 58 -82C54 -70 50 -58 42 -46Z" fill="${g}"/>`
  o += `<path d="M50 -100C54 -108 62 -108 66 -104L82 -84C84 -80 80 -76 76 -78L62 -84C58 -86 52 -92 50 -100Z" fill="${g}"/>`
  o += `<path d="M50 -101C46 -92 40 -80 34 -66L42 -68C46 -78 52 -88 56 -97Z" fill="${dk}"/><circle cx="62" cy="-95" r="1.8" fill="#120c08"/><circle cx="81" cy="-81" r="1.2" fill="#120c08"/>`
  o += `<path d="M28 -40L32 -2H38L40 -40Z" fill="${g}"/><path d="M38 -4H31.6L31 0H39.6Z" fill="#2a1e16"/>`
  o += `<path d="M-30 -64C-24 -68 -12 -68 -6 -66" stroke="#fff" stroke-width="2" opacity=".25" fill="none"/>`
  if (armour) {
    o += `<path d="M-44 -58C-30 -70 10 -68 30 -62L34 -44C10 -38 -30 -38 -44 -44Z" fill="${armour}" opacity=".9"/>`
    for (let r = 0; r < 3; r++) for (let c = 0; c < 9; c++) o += `<path d="M${-42 + c * 8 + (r % 2) * 4} ${-58 + r * 6}a4 4 0 0 0 8 0" stroke="#1c2026" stroke-width=".8" fill="none" opacity=".6"/>`
    o += `<path d="M50 -100L62 -96L82 -84L76 -78L62 -84Z" fill="${armour}" opacity=".7"/>`
  } else o += `<path d="M-18 -66C-14 -62 4 -62 10 -66V-56C4 -54 -12 -54 -18 -56Z" fill="${P.red}"/><path d="M-18 -56C-12 -54 4 -54 10 -56" stroke="${P.gold}" stroke-width="1.2" fill="none"/>`
  return o
}

const rider = (s: Svg, k: Kit, coat: string, o: { armourHorse?: string; offset?: number } = {}) => {
  const sk = s.lin([[0, mixc(k.skin, '#ffffff', 0.2)], [1, mixc(k.skin, '#000000', 0.2)]], 0, 0, 1, 0)
  const leg = k.trousers ?? sk
  let g = horse(s, coat, o.armourHorse)
  g += `<g transform="translate(${o.offset ?? -4} -16)">${upper(s, { ...k, shield: k.shield }, true)}${weaponSvg(k)}</g>`
  g += `<path d="M-8 -68C4 -62 6 -50 1 -36L-6 -36C-5 -48 -8 -58 -12 -64Z" fill="${leg}"/><path d="M-6 -38H3V-30H-7Z" fill="${k.boots ?? '#4a3020'}"/>`
  return g
}

const elephant = (s: Svg, tower: string = P.red) => {
  const g = s.lin([[0, '#7a726a'], [1, '#403a34']], 0, 0, 0, 1)
  let o = shadow(0, 0, 56, 7, 0.3)
  o += `<path d="M-48 -62C-48 -86 -20 -96 6 -94C34 -92 54 -80 54 -56L54 -30L42 -30L40 -4H26L24 -30H-6L-8 -4H-22L-24 -30H-38L-40 -4H-52Z" fill="${g}"/>`
  o += `<path d="M52 -76C70 -80 76 -56 72 -34C70 -18 78 -8 70 -4C64 -2 60 -10 64 -22C66 -38 62 -52 52 -52Z" fill="${g}"/><path d="M70 -50C84 -42 90 -34 86 -26" stroke="#f0e8d0" stroke-width="3.4" fill="none" stroke-linecap="round"/>`
  o += `<ellipse cx="46" cy="-66" rx="8" ry="13" fill="#5a524a"/><circle cx="62" cy="-68" r="1.6" fill="#120c08"/>`
  o += `<path d="M-30 -92L-26 -104H30L34 -92Z" fill="${tower}"/><path d="M-26 -104L-22 -122H26L30 -104Z" fill="#8a5a32"/><path d="M-26 -104H30" stroke="${P.gold}" stroke-width="2"/>`
  o += `<path d="M-14 -122l2 -8l3 8M0 -122l2 -8l3 8M12 -122l2 -8l3 8" stroke="#8a5a32" stroke-width="2"/><path d="M-2 -126V-140" stroke="#6b4a2a" stroke-width="2"/><path d="M-2 -140H14V-130L6 -133L-2 -130Z" fill="${P.gold}"/>`
  o += `<path d="M-20 -90C-10 -98 10 -98 20 -90C10 -82 -10 -82 -20 -90Z" fill="${tower}" opacity=".9"/>`
  return o
}

// ───────────────────────── Máquinas de asedio ─────────────────────────
const wood = (s: Svg) => s.lin([[0, '#a47a46'], [1, '#5e4024']], 0, 0, 0, 1)
const ram = (s: Svg) => {
  const w = wood(s)
  let o = shadow(0, 0, 60, 6, 0.3)
  o += `<path d="M-58 -50L-54 -4H46L50 -50Z" fill="${mixc('#6b4a2a', '#000000', 0.2)}" opacity=".0"/>`
  o += `<path d="M-52 -46L0 -84L52 -46Z" fill="${s.lin([[0, '#c8a060'], [1, '#7a5a30']])}"/><path d="M-52 -46L0 -84L52 -46" stroke="${P.ink3}" stroke-width="1.6" fill="none"/>`
  o += `<path d="M-40 -46L0 -74L40 -46M-26 -46L0 -64L26 -46" stroke="#5e4024" stroke-width="1.1" fill="none" opacity=".6"/>`
  o += `<rect x="-52" y="-46" width="104" height="30" fill="${w}"/><path d="M-52 -46H52" stroke="${P.ink3}" stroke-width="2"/>`
  o += `<path d="M-48 -42H48M-48 -34H48M-48 -26H48" stroke="#4a3018" stroke-width=".8" opacity=".5"/>`
  o += `<path d="M-46 -42L-46 -18M-24 -42L-24 -18M0 -42V-18M24 -42V-18M46 -42V-18" stroke="#3a2812" stroke-width="2.4"/>`
  o += `<rect x="-86" y="-34" width="130" height="9" rx="3" fill="${s.lin([[0, '#7a5a38'], [1, '#3e2a14']])}"/><path d="M-86 -34H44" stroke="#c8a060" stroke-width="1" opacity=".5"/>`
  o += `<path d="M44 -36L64 -34L68 -29.6L64 -25L44 -23Z" fill="${s.lin([[0, P.ironHi], [1, P.iron]])}"/><path d="M-86 -35V-24" stroke="#2a2018" stroke-width="3"/>`
  o += `<circle cx="-40" cy="-9" r="11" fill="#4a3018" stroke="#2a1c0e" stroke-width="2"/><circle cx="-40" cy="-9" r="3" fill="${P.iron}"/><circle cx="36" cy="-9" r="11" fill="#4a3018" stroke="#2a1c0e" stroke-width="2"/><circle cx="36" cy="-9" r="3" fill="${P.iron}"/><path d="M-40 -20V2M-51 -9H-29M36 -20V2M25 -9H47" stroke="#2a1c0e" stroke-width="1.6"/>`
  o += `<path d="M-30 -46L-30 -40M30 -46L30 -40" stroke="#c0402a" stroke-width="5"/>`
  return o
}
const ballista = (s: Svg) => {
  const w = wood(s), c = P.bronze
  let o = shadow(0, 0, 50, 6, 0.3)
  o += `<path d="M-30 -4L-14 -40L14 -40L30 -4M-14 -40L0 -4L14 -40" stroke="#4a3018" stroke-width="4" fill="none" stroke-linejoin="round"/>`
  o += `<rect x="-60" y="-52" width="120" height="14" rx="3" fill="${w}"/><rect x="-60" y="-54" width="120" height="4" fill="#c8a060" opacity=".5"/>`
  o += `<rect x="-52" y="-66" width="20" height="34" rx="2" fill="${P.bronze}" stroke="${P.goldLo}"/><rect x="32" y="-66" width="20" height="34" rx="2" fill="${P.bronze}" stroke="${P.goldLo}"/><circle cx="-42" cy="-49" r="6" fill="${P.bronzeHi}"/><circle cx="42" cy="-49" r="6" fill="${P.bronzeHi}"/>`
  o += `<path d="M-42 -62C-70 -76 -78 -90 -80 -100M42 -62C70 -76 78 -90 80 -100" stroke="#4a3018" stroke-width="5" fill="none" stroke-linecap="round"/>`
  o += `<path d="M-80 -100L-20 -50L20 -50L80 -100" stroke="#e8e0cc" stroke-width="1.3" fill="none"/><rect x="-6" y="-56" width="12" height="4" fill="#3a2812"/>`
  o += `<path d="M-20 -52H66" stroke="#6b4a2a" stroke-width="4"/><path d="M66 -52L84 -52L66 -56Z" fill="${P.ironHi}"/><path d="M-20 -52l-8 -3l2 3l-2 3Z" fill="#c0402a"/>`
  o += `<circle cx="0" cy="-45" r="3" fill="${c}"/>`
  return o
}
const onager = (s: Svg) => {
  const w = wood(s)
  let o = shadow(0, 0, 56, 6, 0.3)
  o += `<rect x="-58" y="-18" width="116" height="12" rx="2" fill="${w}"/><rect x="-58" y="-20" width="116" height="3" fill="#c8a060" opacity=".5"/>`
  o += `<path d="M-40 -18L-30 -58H-6L2 -18" fill="${s.lin([[0, '#8a6038'], [1, '#4a3018']])}"/><path d="M-30 -58L-10 -18M-6 -58L-26 -18" stroke="#2e1e0e" stroke-width="2"/>`
  o += `<rect x="-36" y="-64" width="36" height="9" rx="2" fill="#6b4a2a"/><path d="M-30 -60H-6" stroke="#d9ccb0" stroke-width="2" stroke-dasharray="2 2"/>`
  o += `<path d="M-14 -58L40 -118" stroke="#4a3018" stroke-width="6" stroke-linecap="round"/><path d="M40 -118C48 -128 60 -122 54 -112C50 -108 44 -110 40 -114Z" fill="#5e4024" stroke="#2e1e0e" stroke-width="1"/><circle cx="52" cy="-116" r="5" fill="#8a8478"/>`
  o += `<path d="M42 -112L52 -60L38 -22" stroke="#d9ccb0" stroke-width="1.2" fill="none"/><circle cx="-46" cy="-8" r="10" fill="#4a3018" stroke="#2a1c0e" stroke-width="2"/><circle cx="46" cy="-8" r="10" fill="#4a3018" stroke="#2a1c0e" stroke-width="2"/><circle cx="-46" cy="-8" r="2.6" fill="${P.iron}"/><circle cx="46" cy="-8" r="2.6" fill="${P.iron}"/>`
  o += `<path d="M-30 -14H34" stroke="#2e1e0e" stroke-width="2"/><circle cx="-4" cy="-62" r="4" fill="${P.bronze}"/>`
  return o
}
const siegeTower = (s: Svg) => {
  const w = wood(s)
  let o = shadow(0, 0, 48, 6, 0.3)
  o += `<path d="M-34 -4L-28 -132H28L34 -4Z" fill="${w}"/><path d="M-30 -32H30M-29 -62H29M-28.6 -92H28.6" stroke="#2e1e0e" stroke-width="2"/><path d="M-30 -4L28 -132M30 -4L-28 -132" stroke="#4a3018" stroke-width="1.6" opacity=".6"/>`
  o += `<path d="M-28 -132H28V-118H-28Z" fill="#6b4a2a"/><path d="M-28 -134l4 -8h6l4 8M-8 -134l4 -8h6l4 8M12 -134l4 -8h6l4 8" fill="#6b4a2a"/>`
  o += `<path d="M-14 -104H14V-76H-14Z" fill="#2a1e16"/><path d="M28 -100L62 -96V-90L28 -86Z" fill="${P.marbleLo}" stroke="#4a3018"/><path d="M28 -104V-84" stroke="#2e1e0e" stroke-width="3"/>`
  o += `<path d="M-28 -118L-34 -80L-28 -60Z" fill="#a8683e" opacity=".85"/><path d="M-28 -60L-32 -40" stroke="#c0402a" stroke-width="6"/>`
  o += `<circle cx="-22" cy="-8" r="10" fill="#4a3018" stroke="#2a1c0e" stroke-width="2"/><circle cx="22" cy="-8" r="10" fill="#4a3018" stroke="#2a1c0e" stroke-width="2"/><circle cx="-22" cy="-8" r="2.6" fill="${P.iron}"/><circle cx="22" cy="-8" r="2.6" fill="${P.iron}"/>`
  o += `<path d="M0 -132V-150" stroke="#4a3018" stroke-width="2"/><path d="M0 -150H14V-142L7 -145L0 -142Z" fill="${P.red}"/>`
  return o
}

// ───────────────────────── Naves ─────────────────────────
const ship = (s: Svg, kind: 'trireme' | 'quinquereme' | 'liburna', hullC: string, sailC: string, trimC: string) => {
  const hullG = s.lin([[0, mixc(hullC, '#ffffff', 0.2)], [1, mixc(hullC, '#000000', 0.45)]])
  const L = kind === 'quinquereme' ? 1.18 : kind === 'liburna' ? 0.85 : 1
  let o = ''
  const banks = kind === 'liburna' ? 1 : kind === 'trireme' ? 2 : 3
  // remos
  let oars = '', blades = ''
  for (let b = 0; b < banks; b++) for (let i = 0; i < 9; i++) {
    const x = -70 * L + i * 15.5 * L + b * 3, y = -4 + b * 6
    oars += `M${f(x)} ${y}l-11 18`; blades += `M${f(x - 11)} ${y + 18}l-4 3h7Z`
  }
  o += `<path d="${oars}" stroke="#4a3018" stroke-width="1.6"/><path d="${blades}" fill="#6b4a2a"/>`
  // casco
  o += `<path d="M${-92 * L} -16C${-84 * L} 6 ${-40 * L} 14 0 14C${46 * L} 14 ${88 * L} 6 ${100 * L} -18L${92 * L} -10C${50 * L} -4 ${-60 * L} -4 ${-92 * L} -16Z" fill="${hullG}"/>`
  o += `<path d="M${-92 * L} -16C${-60 * L} -8 ${50 * L} -8 ${100 * L} -18" stroke="${trimC}" stroke-width="2.6" fill="none"/><path d="M${-88 * L} -9C${-50 * L} -2 ${50 * L} -2 ${95 * L} -11" stroke="${trimC}" stroke-width="1" fill="none" opacity=".7"/>`
  o += `<path d="M${100 * L} -18L${122 * L} -8L${100 * L} -4Z" fill="${P.bronze}"/><path d="M${100 * L} -18L${122 * L} -8" stroke="${P.bronzeHi}" stroke-width="1.2"/><circle cx="${88 * L}" cy="-4" r="4.5" fill="#f4eede"/><circle cx="${88 * L}" cy="-4" r="1.8" fill="#1c1410"/>`
  o += `<path d="M${-92 * L} -16C${-100 * L} -34 ${-92 * L} -48 ${-80 * L} -56L${-76 * L} -50C${-84 * L} -42 ${-86 * L} -30 ${-82 * L} -18Z" fill="${trimC}"/>`
  // escudos en la borda
  for (let i = 0; i < 9; i++) o += `<circle cx="${f((-70 + i * 16) * L)}" cy="-14" r="4.6" fill="${i % 2 ? P.red : P.marble}" stroke="${P.ink3}" stroke-width=".8"/>`
  // mástil y vela
  {
    const mx = kind === 'liburna' ? -10 : 0
    o += `<path d="M${mx} -14V-78" stroke="#4a3018" stroke-width="3"/><path d="M${mx - 34} -76H${mx + 34}" stroke="#4a3018" stroke-width="2.4"/>`
    o += `<path d="M${mx - 32} -74Q${mx} -66 ${mx + 32} -74L${mx + 26} -34Q${mx} -28 ${mx - 26} -34Z" fill="${s.lin([[0, mixc(sailC, '#ffffff', 0.25)], [1, mixc(sailC, '#000000', 0.25)]], 0, 0, 1, 1)}"/><path d="M${mx - 32} -74Q${mx} -66 ${mx + 32} -74" stroke="${trimC}" stroke-width="2.4" fill="none"/>`
    o += `<path d="M${mx - 14} -70V-38M${mx + 14} -70V-38" stroke="#000" stroke-width=".8" opacity=".18"/>`
  }
  if (kind === 'quinquereme') {
    // corvus
    o += `<path d="M${60 * L} -16L${88 * L} -66" stroke="#6b4a2a" stroke-width="3"/><path d="M${88 * L} -66L${110 * L} -40L${100 * L} -36L${84 * L} -58Z" fill="#8a6038" stroke="#3a2812" stroke-width="1"/><path d="M${108 * L} -40L${112 * L} -30L${104 * L} -36Z" fill="${P.ironHi}"/>`
    for (let i = 0; i < 3; i++) o += `<circle cx="${f((38 + i * 8) * L)}" cy="-23" r="3" fill="#d9a27a"/><path d="M${f((35 + i * 8) * L)} -20h6v6h-6z" fill="${P.red}"/><path d="M${f((42 + i * 8) * L)} -12V-34" stroke="#6b4a2a" stroke-width="1"/>`
  }
  o += `<path d="M${-96 * L} 2C${-40 * L} 12 ${40 * L} 12 ${110 * L} 2" stroke="#fff" stroke-width="3" fill="none" opacity=".35"/>`
  return o
}

// ───────────────────────── Culturas ─────────────────────────
const cultureOfFaction = (f: FactionId): Culture => {
  switch (f) {
    case 'gauls': case 'britons': return 'gauls'
    case 'carthage': case 'numidians': return 'carthage'
    case 'epirus': case 'macedon': case 'seleucids': case 'ptolemies': case 'pontus': case 'italiots': return 'greek'
    case 'germans': case 'alamanni': case 'franks': case 'goths': case 'vandals': case 'dacians': return 'germanic'
    case 'parthia': case 'sassanids': case 'palmyra': return 'parthian'
    case 'huns': return 'steppe'
    case 'etruscans': case 'latins': case 'sabines': case 'volsci': case 'samnites': return 'italic'
    case 'iberians': case 'lusitanians': case 'illyrians': return 'iberian'
    case 'pirates': return 'pirate'
    case 'gallicEmpire': case 'eastRome': return 'rome'
  }
}

const romeKit = (cat: UnitCategory, era: Era): Kit => {
  switch (cat) {
    case 'infantry': switch (era) {
      case 0: return romeBase({ armour: 'linen', helm: 'cap', helmCol: P.bronze, shield: 'round', shieldCol: '#8a5a32', emblem: 'boss', weapon: 'spear', tunic: '#b08a58', cloak: '#6a4a2c' })
      case 1: return romeBase({ armour: 'bronze', helm: 'plume', helmCol: P.bronzeHi, shield: 'hoplon', shieldCol: R, emblem: 'star', weapon: 'spear' })
      case 2: return romeBase({ armour: 'mail', helm: 'monte', shield: 'scutum', emblem: 'bolt', weapon: 'pilum' })
      case 3: return romeBase({ armour: 'mail', helm: 'galea', helmCol: P.ironHi, shield: 'scutum', emblem: 'bolt', weapon: 'pilum' })
      case 4: return romeBase({ armour: 'seg', helm: 'galea', helmCol: P.ironHi, shield: 'scutum', emblem: 'bolt', weapon: 'pilum' })
      case 5: return romeBase({ armour: 'seg', helm: 'galea', helmCol: P.iron, shield: 'scutum', shieldCol: '#7a2a24', emblem: 'wing', weapon: 'pilum', tunic: '#8a3a30', cloak: '#4a3a30' })
      default: return romeBase({ armour: 'mail', helm: 'spangen', helmCol: P.ironHi, shield: 'round', shieldCol: '#2f5c78', emblem: 'wheel', weapon: 'spear', tunic: '#5a6a58', trousers: '#6a5a40' })
    }
    case 'cavalry': switch (era) {
      case 0: return romeBase({ armour: 'linen', helm: 'cap', helmCol: P.bronze, shield: 'round', shieldCol: '#8a5a32', weapon: 'spear', tunic: '#b08a58' })
      case 1: return romeBase({ armour: 'bronze', helm: 'plume', shield: 'round', shieldCol: R, emblem: 'star', weapon: 'spear' })
      case 2: return romeBase({ armour: 'mail', helm: 'monte', shield: 'round', shieldCol: R, emblem: 'boss', weapon: 'spear' })
      case 3: return romeBase({ armour: 'mail', helm: 'galea', helmCol: P.ironHi, shield: 'oval', shieldCol: '#2f5c78', emblem: 'wing', weapon: 'spear', trousers: '#6a5a40', torc: true, skin: '#e0b090', hair: '#8a4a22' })
      case 4: return romeBase({ armour: 'mail', helm: 'galea', helmCol: P.ironHi, shield: 'oval', shieldCol: P.cypress, emblem: 'wing', weapon: 'spear', trousers: '#7a6a4a' })
      case 5: return romeBase({ armour: 'seg', helm: 'galea', helmCol: P.iron, shield: 'oval', shieldCol: '#5a2a28', emblem: 'wing', weapon: 'lance', trousers: '#5a4a38' })
      default: return romeBase({ armour: 'scale', helm: 'spangen', helmCol: P.ironHi, shield: 'none', weapon: 'lance', tunic: '#5a6a58', trousers: '#4a4a58' })
    }
    case 'ranged': switch (era) {
      case 0: return romeBase({ armour: 'none', helm: 'none', shield: 'none', weapon: 'sling', tunic: '#b08a58', skin: '#c89a70' })
      case 1: return romeBase({ armour: 'none', helm: 'fur', helmCol: '#7a6a58', shield: 'parma', shieldCol: '#8a5a32', emblem: 'boss', weapon: 'javelin', tunic: '#a8683e' })
      case 2: return romeBase({ armour: 'none', helm: 'fur', helmCol: '#7a6a58', shield: 'parma', shieldCol: '#8a5a32', emblem: 'boss', weapon: 'javelin', tunic: '#a8683e' })
      case 3: return romeBase({ armour: 'mail', helm: 'conical', helmCol: P.ironHi, shield: 'none', weapon: 'bow', tunic: '#7a5a38' })
      case 4: return romeBase({ armour: 'scale', helm: 'conical', helmCol: P.bronzeHi, shield: 'none', weapon: 'bow', tunic: '#a8683e', skin: '#c89a70', hair: '#15110e' })
      case 5: return romeBase({ armour: 'scale', helm: 'conical', helmCol: P.bronze, shield: 'none', weapon: 'bow', tunic: '#7a5a38', skin: '#c89a70', trousers: '#5a4a38' })
      default: return romeBase({ armour: 'mail', helm: 'spangen', shield: 'none', weapon: 'bow', tunic: '#5a6a58', trousers: '#5a4a38' })
    }
    default: return romeBase({})
  }
}

const enemyKit = (c: Culture, cat: UnitCategory, era: Era): Kit => {
  const lite = cat === 'ranged'
  switch (c) {
    case 'gauls': return { skin: '#e8c3a2', hair: '#97491f', tunic: '#3f6e8c', armour: 'none', helm: lite ? 'none' : 'winged', helmCol: P.bronzeHi, shield: lite ? 'none' : 'oval', shieldCol: '#a8683e', shieldTrim: P.bronze, emblem: 'boss', weapon: lite ? 'sling' : cat === 'cavalry' ? 'spear' : 'sword', trousers: '#6a4a8a', beard: true, torc: true, boots: '#4a3020' }
    case 'carthage': return { skin: '#a67550', hair: '#16110e', tunic: P.purple, armour: 'linen', helm: 'corinth', helmCol: P.bronzeHi, shield: lite ? 'none' : 'round', shieldCol: P.purple, shieldTrim: P.gold, emblem: 'tanit', weapon: lite ? 'sling' : 'spear', beard: true }
    case 'greek': return { skin: P.skin, hair: '#2c1f16', tunic: P.tiber, armour: 'bronze', helm: 'corinth', helmCol: P.bronzeHi, crest: R, shield: lite ? 'none' : 'hoplon', shieldCol: '#6a2a24', shieldTrim: P.bronze, emblem: 'star', weapon: lite ? 'javelin' : era >= 2 && cat === 'infantry' ? 'sarissa' : 'spear', beard: true }
    case 'germanic': return { skin: '#efd0b4', hair: '#cba558', tunic: '#6e5238', armour: 'fur', helm: era >= 6 ? 'spangen' : 'none', helmCol: P.ironHi, shield: lite ? 'none' : 'round', shieldCol: '#8a5a32', shieldTrim: '#4a3020', emblem: 'boss', weapon: lite ? 'javelin' : 'spear', trousers: '#5a4a38', beard: true }
    case 'parthian': return { skin: '#c8956a', hair: '#15110e', tunic: '#2f5c78', armour: 'scale', helm: 'conical', helmCol: P.ironHi, shield: 'none', shieldCol: R, shieldTrim: P.gold, weapon: cat === 'cavalry' ? 'lance' : 'bow', trousers: '#8a3a54', beard: true }
    case 'steppe': return { skin: '#c48d62', hair: '#15110e', tunic: '#5a3f2a', armour: 'fur', helm: 'fur', helmCol: '#6b4a30', shield: 'none', shieldCol: R, shieldTrim: P.gold, weapon: 'bow', trousers: '#4a3a2a', beard: false }
    case 'italic': return { skin: '#d4a47a', hair: '#2c1f16', tunic: '#3a6a4a', armour: 'triple', helm: 'plume', helmCol: P.bronzeHi, crest: '#d8d0b8', shield: lite ? 'none' : 'oval', shieldCol: '#5a3a2a', shieldTrim: P.bronze, emblem: 'boss', weapon: lite ? 'javelin' : 'spear' }
    case 'iberian': return { skin: '#d4a47a', hair: '#16110e', tunic: '#e8e0cc', armour: 'none', helm: 'cap', helmCol: '#2a2018', shield: lite ? 'none' : 'round', shieldCol: '#3a2a20', shieldTrim: P.bronze, emblem: 'boss', weapon: lite ? 'sling' : 'sword', beard: false }
    case 'pirate': return { skin: '#b07c58', hair: '#16110e', tunic: '#3a4a52', armour: 'none', helm: 'cap', helmCol: R, shield: 'round', shieldCol: '#4a3a2a', shieldTrim: '#2a2018', emblem: 'none', weapon: 'sword', beard: true }
    default: return romeKit(cat, era)
  }
}

export const cultures: Culture[] = ['rome', 'gauls', 'carthage', 'greek', 'germanic', 'parthian', 'steppe', 'italic', 'iberian', 'pirate']
const cultureName: Record<Culture, string> = { rome: 'romano', gauls: 'galo', carthage: 'cartaginés', greek: 'griego o macedonio', germanic: 'germano', parthian: 'parto', steppe: 'huno', italic: 'itálico', iberian: 'íbero', pirate: 'pirata' }
const catName: Record<UnitCategory, string> = { infantry: 'Infantería', cavalry: 'Caballería', ranged: 'Tropas a distancia', siege: 'Asedio', naval: 'Flota' }

export type UnitArtOpts = { faction?: FactionId; culture?: Culture }

/** Tarjeta de unidad (viewBox 200×150). `faction`/`culture` dibujan la variante enemiga; sin ellos, ejército romano. */
export const unitArt = (category: UnitCategory, era: Era, o: UnitArtOpts = {}): string => {
  const culture: Culture = o.culture ?? (o.faction ? cultureOfFaction(o.faction) : 'rome')
  const title = `${catName[category]} · ejército ${cultureName[culture]} (época ${era + 1})`
  const key = unitPaintedKey(category, era, culture), img = key && painted(key, title)
  if (img) return img
  const s = new Svg('un', 200, 150, title)
  const pal = eraPalettes[era]
  const enemy = culture !== 'rome'
  const naval = category === 'naval'
  s.add(`<rect width="200" height="150" fill="${s.lin([[0, naval ? '#6a9ab8' : pal.sky1], [0.7, naval ? '#dfe8e0' : pal.sky2], [1, naval ? '#dfe8e0' : pal.sky2]])}"/>`)
  s.add(sun(s, enemy ? 40 : 160, 40, 9, '#fff4cc', '#ffd070'), cloud(60, 28, 0.9, '#fff', 0.55), cloud(150, 20, 0.7, '#fff', 0.45))
  s.add(ridge(200, 100, 26, 5 + era, mixc(pal.far, '#ffffff', 0.25), 150), ridge(200, 108, 16, 12 + era, pal.far, 150, 30))
  if (naval) {
    s.add(`<rect y="92" width="200" height="58" fill="${s.lin([[0, '#6fa4bc'], [0.5, '#2f6a8a'], [1, '#17405a']])}"/>`, waves(200, 100, 6, '#d8ecf2', '#8cc4d6', era + 2))
    const kind = era < 2 ? 'trireme' : era === 2 ? 'quinquereme' : 'liburna'
    const hullC = enemy ? '#4a5a62' : P.terra, sail = enemy ? (culture === 'carthage' ? P.purple : culture === 'pirate' ? '#2a2a2e' : '#d8ccb0') : P.marble
    s.add(`<g transform="translate(${enemy ? 106 : 92} 108) scale(.82)${enemy ? '' : ''}">${ship(s, kind, hullC, sail, enemy ? P.bronze : P.gold)}</g>`)
    s.add(`<path d="M0 118C40 112 80 124 120 116C150 112 180 120 200 114V150H0Z" fill="${s.lin([[0, '#2f6a8a', 0.0], [1, '#17405a', 0.7]])}"/>` + waves(200, 126, 3, '#d8ecf2', '#8cc4d6', 9))
  } else {
    s.add(`<path d="M0 110C50 104 120 114 200 106V150H0Z" fill="${s.lin([[0, mixc(pal.ground, '#ffffff', 0.12)], [1, mixc(pal.ground, '#000000', 0.45)]])}"/>`)
    const kit = enemy ? enemyKit(culture, category, era) : romeKit(category, era)
    const place = (inner: string, x: number, y: number, k: number, haze = 0) => `<g transform="translate(${x} ${y}) scale(${k})"${haze ? ` opacity="${1 - haze}"` : ''}>${inner}</g>`
    /** Define la figura una vez y la reutiliza con <use> (ahorra peso en SVG). */
    const reuse = (inner: string) => {
      const id = s.id('u'); s.def(`<g id="${id}">${inner}</g>`)
      return (x: number, y: number, k: number, haze = 0) => `<use href="#${id}" transform="translate(${x} ${y}) scale(${k})"${haze ? ` opacity="${1 - haze}"` : ''}/>`
    }
    if (category === 'infantry' || category === 'ranged') {
      const u = reuse(infantry(s, kit))
      // Filas en profundidad, con tinta atmosférica. Se comparte la misma figura.
      s.add(u(14,112,.42,.55),u(76,112,.44,.47),u(124,112,.43,.48),u(184,112,.44,.55),
        u(42,130,.72,.16),u(158,130,.72,.16),u(100,146,1.02))
    } else if (category === 'cavalry') {
      const coat = enemy ? (culture === 'parthian' ? '#d8d0c0' : culture === 'carthage' ? '#6a4a2a' : '#4a3020') : era >= 6 ? '#3a2a22' : era === 5 ? '#5a3a24' : '#7a4a2a'
      const arm = era >= 6 && !enemy || culture === 'parthian' && era >= 5 ? '#9aa0a8' : undefined
      const a = rider(s, kit, coat, { armourHorse: arm })
      const u = reuse(a)
      s.add(u(8,108,.32,.6),u(102,106,.35,.55),u(182,110,.36,.52),u(39,124,.56,.27),u(159,128,.58,.25),u(98,146,.84))
    } else if (category === 'siege') {
      const unit = culture === 'carthage' || culture === 'greek' && era >= 2 ? elephant(s, culture === 'carthage' ? P.purple : P.tiber) : era <= 1 ? ram(s) : era === 2 ? (culture === 'rome' ? ballista(s) : siegeTower(s)) : era === 3 || era === 4 ? ballista(s) : onager(s)
      const second = era === 2 || culture === 'rome' && era >= 3 ? (era >= 5 ? onager(s) : era === 2 ? siegeTower(s) : onager(s)) : ''
      if (second) s.add(place(second, 156, 128, 0.46, 0.3))
      s.add(place(unit, culture === 'carthage' || culture === 'greek' && era >= 2 ? 100 : 82, 146, culture === 'carthage' || culture === 'greek' && era >= 2 ? 0.8 : 0.98))
      s.add(smoke(172, 120, 3, 0.5, '#5a4a3a', 0.3), flame(176, 124, 0.4))
    }
  }
  // humo de batalla lejano para épocas tardías
  if (era >= 5 && !naval) s.add(smoke(20, 110, 4, 0.7, '#4a4038', 0.4))
  s.add(vignette(s, 0.4), `<rect width="200" height="150" fill="${s.lin([[0, '#fff', 0.1], [0.4, '#fff', 0]])}"/>`)
  return s.out()
}

/** Todas las combinaciones útiles para precargar o probar. */
export const unitCategories: UnitCategory[] = ['infantry', 'cavalry', 'ranged', 'siege', 'naval']

/** Figura suelta (sin fondo) para componer escenas: coordenadas locales con los pies en (0,0), ~110 de alto (caballería ~150 de ancho). */
export const sprite = (s: Svg, category: UnitCategory, era: Era, culture: Culture = 'rome', coat = '#6a4426'): string => {
  const kit = culture === 'rome' ? romeKit(category, era) : enemyKit(culture, category, era)
  if (category === 'cavalry') return rider(s, kit, coat)
  if (category === 'siege') return culture === 'carthage' || culture === 'greek' ? elephant(s, culture === 'carthage' ? P.purple : P.tiber) : era <= 1 ? ram(s) : era <= 4 ? ballista(s) : onager(s)
  if (category === 'naval') return ''
  return infantry(s, kit)
}
