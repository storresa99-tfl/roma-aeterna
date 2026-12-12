// Banners panorámicos por época (transiciones) y fichas de paleta por época.
import type { Era } from '../../game/contracts'
import { P, Svg, arches, aquila, birds, cloud, columns, cypress, flame, hut, person, pine, ridge, smoke, stars, sun, temple, tower, vexillum, vignette, wall, waves, galley, f } from './ornaments'
import { painted } from './painted'

export type EraPalette = {
  era: Era
  name: string
  years: string
  /** Cielo (arriba → horizonte). */
  sky1: string; sky2: string
  /** Suelo y planos lejanos. */
  ground: string; far: string
  /** Color de acento de la interfaz de la época, y su versión clara/oscura. */
  accent: string; accentHi: string; accentLo: string
  /** Papel (fondo de tarjetas) y tinta. */
  paper: string; ink: string
  /** 0 (apagado) … 1 (saturado): permite desaturar la UI en las épocas 6 y 7. */
  vivid: number
}

export const eraPalettes: readonly EraPalette[] = [
  { era: 0, name: 'Monarquía', years: '753–509 a. C.', sky1: '#f2b98a', sky2: '#fbe3b4', ground: '#9a7a4a', far: '#8a9a6a', accent: '#b4603c', accentHi: '#d98558', accentLo: '#7d3b22', paper: '#ecdcb4', ink: '#2c1d12', vivid: 0.9 },
  { era: 1, name: 'República primitiva', years: '509–264 a. C.', sky1: '#8cb4d0', sky2: '#f1e3bd', ground: '#a98a52', far: '#7e9468', accent: '#8e2b25', accentHi: '#bd4a3c', accentLo: '#561511', paper: '#eadcb8', ink: '#27190f', vivid: 1 },
  { era: 2, name: 'Guerras Púnicas y expansión', years: '264–133 a. C.', sky1: '#5a7fa0', sky2: '#f0cf8c', ground: '#b08a48', far: '#6c8a78', accent: '#3f6e8c', accentHi: '#7fb0c6', accentLo: '#1f3f55', paper: '#e9d9b4', ink: '#1f2a33', vivid: 1 },
  { era: 3, name: 'República tardía', years: '133–27 a. C.', sky1: '#9a6a7a', sky2: '#f4c98e', ground: '#a08658', far: '#8a7a6a', accent: '#7a2a40', accentHi: '#a8485c', accentLo: '#4a1424', paper: '#efe2c4', ink: '#2a1a1c', vivid: 0.95 },
  { era: 4, name: 'Alto Imperio', years: '27 a. C.–235 d. C.', sky1: '#5aa0d0', sky2: '#fbf1d0', ground: '#c8b078', far: '#9ab8a0', accent: '#c9a24b', accentHi: '#f2db93', accentLo: '#8a6a26', paper: '#f4ecd6', ink: '#2a2012', vivid: 1 },
  { era: 5, name: 'Crisis del siglo III', years: '235–284 d. C.', sky1: '#5a5a58', sky2: '#b49a78', ground: '#6e6250', far: '#5e5e54', accent: '#6c7078', accentHi: '#b9bec6', accentLo: '#3a3d44', paper: '#d4c8ae', ink: '#1c1814', vivid: 0.5 },
  { era: 6, name: 'Bajo Imperio y caída', years: '284–476 d. C.', sky1: '#4a3a62', sky2: '#d49a8a', ground: '#5e5248', far: '#5a5878', accent: '#5b2a52', accentHi: '#86467a', accentLo: '#321530', paper: '#cfc4b0', ink: '#1a1418', vivid: 0.6 },
]

export const eraPalette = (e: Era): EraPalette => eraPalettes[e]

/** Variables CSS listas para aplicar en un contenedor (`style="${eraCssVars(3)}"`). */
export const eraCssVars = (e: Era) => {
  const p = eraPalettes[e]
  return `--era-sky1:${p.sky1};--era-sky2:${p.sky2};--era-ground:${p.ground};--era-accent:${p.accent};--era-accent-hi:${p.accentHi};--era-accent-lo:${p.accentLo};--era-paper:${p.paper};--era-ink:${p.ink};--era-vivid:${p.vivid}`
}

const W = 360, H = 120

const scene = (era: Era) => {
  const pal = eraPalettes[era]
  const s = new Svg('era', W, H, `Época ${era + 1}: ${pal.name} (${pal.years})`)
  s.add(`<rect width="${W}" height="${H}" fill="${s.lin([[0, pal.sky1], [0.8, pal.sky2]])}"/>`)
  return { s, pal }
}

const banner = (era: Era): string => {
  const { s, pal } = scene(era)
  const grd = (a: string, b: string) => s.v(a, b)
  switch (era) {
    case 0: {
      s.add(sun(s, 250, 62, 15, '#ffe9b0', '#ffb070'), cloud(60, 26, 1.1, '#fff', 0.5), cloud(160, 18, 0.8, '#fff', 0.4))
      s.add(ridge(W, 74, 22, 11, '#9aa07a', H), ridge(W, 82, 16, 5, '#7a8a58', H, 30))
      // colina del Palatino con cabañas y empalizada
      s.add(`<path d="M60 112C90 70 140 56 190 56C240 56 280 76 310 112Z" fill="${grd('#8a7a44', '#5e5030')}"/>`)
      s.add(`<path d="M60 112C90 70 140 56 190 56C240 56 280 76 310 112Z" fill="${s.lin([[0, '#fff', 0.14], [0.6, '#fff', 0]], 0, 0, 1, 1)}"/>`)
      for (let x = 96; x < 290; x += 6) s.add(`<path d="M${x} ${112 - (Math.min(x - 70, 300 - x) * 0.18 + 28)}v-9l1.6-3l1.6 3v9z" fill="#5a3f22"/>`)
      s.add(hut(118, 90, 22), hut(150, 80, 28, P.terra, P.ochreHi), hut(188, 76, 24), hut(222, 82, 26, '#a8683e', P.ochre), hut(262, 94, 18))
      s.add(smoke(165, 52, 4, 0.9, '#7a6a5a', 0.45), smoke(236, 58, 3, 0.8, '#7a6a5a', 0.4))
      s.add(pine(84, 110, 34), pine(300, 108, 30), pine(320, 112, 38), cypress(40, 114, 36))
      s.add(`<rect y="100" width="${W}" height="20" fill="${s.lin([[0, '#5f8da4'], [1, '#3f6e8c']])}"/>` + waves(W, 104, 2, '#cfe6ee', '#9cc3d2'))
      s.add(`<path d="M0 104C60 98 120 112 360 102V120H0Z" fill="${grd('#7a6a3a', '#4a3e22')}"/>`, person(30, 108, 17, P.red), person(332, 108, 15, P.terra, P.skin, 2))
      s.add(birds([[100, 30], [112, 36], [300, 26]]))
      break
    }
    case 1: {
      s.add(sun(s, 80, 40, 12, '#fff2c8', '#ffd48a'), cloud(210, 24, 1.2, '#fff', 0.6), cloud(300, 40, 0.8, '#fff', 0.5))
      s.add(ridge(W, 76, 24, 21, '#8aa088', H), ridge(W, 86, 14, 8, '#6c8a58', H, 30))
      s.add(wall(0, 104, W, 20, P.marbleLo, '#8a7e68'))
      for (const x of [30, 110, 250, 330]) s.add(tower(x, 104, 20, 34, P.marble, P.marbleDk))
      // templo etrusco pintado en lo alto
      s.add(`<rect x="150" y="62" width="80" height="6" fill="${P.marbleLo}"/>`, temple(s, 154, 66, 72, 44, '#f0d9b0', '#c8603a', 4))
      s.add(`<path d="M148 44L190 28L232 44Z" fill="${P.terra}" opacity="0"/>`)
      s.add(vexillum(120, 104, 40), vexillum(240, 104, 44, P.red))
      s.add(cypress(14, 114, 40), cypress(346, 114, 44), cypress(184, 104, 0.01))
      s.add(`<path d="M0 104H${W}V120H0Z" fill="${grd('#a98a52', '#6a5430')}"/>`)
      // fasces
      s.add(`<g transform="translate(180 116)"><rect x="-4" y="-34" width="8" height="30" rx="3" fill="${P.ink3}"/><path d="M-4 -26H4M-4 -18H4M-4 -10H4" stroke="${P.red}" stroke-width="2"/><path d="M4 -34L14 -30L4 -22Z" fill="${P.ironHi}"/></g>`)
      for (let i = 0; i < 5; i++) s.add(person(52 + i * 11, 114, 14, i % 2 ? P.marble : P.terra), person(270 + i * 10, 114, 13, i % 2 ? P.red : P.marbleLo))
      break
    }
    case 2: {
      s.add(`<rect width="${W}" height="${H}" fill="${s.lin([[0, '#3e5a76'], [0.55, '#e2b070'], [1, '#f3d9a0']])}"/>`)
      s.add(sun(s, 232, 64, 11, '#ffe2a0', '#ffa860'), cloud(80, 22, 1.2, '#2a3a4a', 0.4), cloud(300, 16, 1.4, '#2a3a4a', 0.35))
      s.add(ridge(W, 74, 18, 31, '#6a7a84', H))
      s.add(`<rect y="72" width="${W}" height="48" fill="${s.lin([[0, '#c88e5e'], [0.4, '#4f7a96'], [1, '#1f3f55']])}"/>`, waves(W, 80, 5, '#f3d9a0', '#7fb0c6', 6))
      s.add(galley(70, 94, 0.8, P.terra, P.red, P.gold), galley(158, 100, 0.6, P.terraLo, P.marbleLo, P.gold), `<g transform="translate(330 98) scale(-0.7 0.7)">${galley(0, 0, 1, P.tiberLo, '#e8e0c8', P.bronzeHi)}</g>`)
      // elefante en la orilla
      s.add(`<g transform="translate(268 96)"><path d="M-30 0C-32 -22 -20 -34 0 -34C20 -34 34 -26 34 -6L34 0L24 0L22 -10L14 -10L12 0L-4 0L-6 -10L-16 -10L-18 0Z" fill="#59514a"/><path d="M30 -28C46 -26 48 -10 44 4C42 10 38 8 40 2C42 -8 40 -16 30 -16Z" fill="#6a625a"/><path d="M38 -14C48 -14 54 -10 56 -6" stroke="#f0e8d0" stroke-width="2.4" fill="none"/><rect x="-14" y="-46" width="30" height="12" rx="2" fill="${P.red}"/><path d="M-14 -46L1 -56L16 -46Z" fill="${P.gold}"/></g>`)
      s.add(temple(s, 14, 96, 58, 34, P.marbleHi, P.terra, 4), columns(s, 18, 96, 1, 1, 0.1))
      s.add(`<path d="M0 100C80 96 200 108 360 100V120H0Z" fill="${s.lin([[0, '#a07a44'], [1, '#4a3820']])}"/>`, flame(106, 108, 0.6), person(120, 112, 14, P.red, P.skin, 2), person(136, 112, 13, P.marbleLo))
      break
    }
    case 3: {
      s.add(`<rect width="${W}" height="${H}" fill="${s.lin([[0, '#7a5a7a'], [0.5, '#e8a888'], [1, '#f7d69a']])}"/>`)
      s.add(sun(s, 300, 56, 12, '#ffe8b0', '#ff9a60'), cloud(90, 24, 1.3, '#fff', 0.4), cloud(210, 34, 0.9, '#fff', 0.35))
      s.add(ridge(W, 70, 18, 41, '#8a7a82', H), ridge(W, 80, 12, 9, '#6a6068', H, 36))
      // foro: basílica, templos, columnata
      s.add(arches(40, 100, 9, 20, 40, P.marbleLo, P.ink2), `<path d="M36 60H224V66H36Z" fill="${P.terra}"/>`)
      s.add(temple(s, 238, 100, 66, 44, P.marbleHi, P.terra, 5), temple(s, 316, 100, 40, 32, P.marble, P.terraHi, 3))
      s.add(columns(s, 12, 100, 1, 1, 50, 8), `<path d="M6 46H26L16 36Z" fill="${P.terra}"/>`)
      s.add(`<rect y="98" width="${W}" height="22" fill="${s.lin([[0, '#d8c49a'], [1, '#8a7a56']])}"/>`)
      for (let i = 0; i < 12; i++) s.add(person(40 + i * 26 + (i % 3) * 4, 112 + (i % 2) * 4, 15 + (i % 3), i % 3 ? P.marble : P.purple, P.skin))
      s.add(aquila(s, 140, 116, 0.34), aquila(s, 280, 116, 0.34), vexillum(210, 116, 30, P.purple))
      s.add(birds([[120, 22], [132, 28], [250, 18], [262, 24]]))
      break
    }
    case 4: {
      s.add(`<rect width="${W}" height="${H}" fill="${s.lin([[0, '#4c98d0'], [0.7, '#bfe0ee'], [1, '#fbf1d0']])}"/>`)
      s.add(sun(s, 58, 30, 11, '#fffbe6', '#ffe08a'), cloud(150, 22, 1.4), cloud(300, 30, 1.1), cloud(250, 14, 0.8))
      s.add(ridge(W, 76, 18, 51, '#a8c4b0', H), ridge(W, 86, 12, 14, '#80a888', H, 36))
      // Coliseo
      s.add(`<path d="M104 106L112 54H248L256 106Z" fill="${s.lin([[0, P.marbleHi], [1, '#cfc2a4']], 0, 0, 1, 0)}"/>`)
      let ad = ''
      for (let r = 0; r < 3; r++) for (let i = 0; i < 17; i++) ad += `M${f(114 + i * 8.1)} ${71 + r * 14.5}v-6a2.8 2.8 0 0 1 5.6 0v6z`
      s.add(`<path d="${ad}" fill="${P.ink2}" opacity=".78"/>`)
      s.add(`<path d="M112 54H248" stroke="${P.marbleDk}" stroke-width="3"/><path d="M104 106L112 54H130L124 106Z" fill="#000" opacity=".08"/><path d="M104 106H256" stroke="${P.marbleDk}" stroke-width="2"/>`)
      s.add(arches(262, 106, 5, 18, 54, '#d6c9ad', P.ink2))
      s.add(`<path d="M16 106V70A28 28 0 0 1 72 70V106Z" fill="${P.marbleHi}"/><path d="M16 70A28 28 0 0 1 72 70" fill="${s.lin([[0, '#f6dc8a'], [1, '#c9a24b']])}"/><rect x="38" y="36" width="12" height="6" fill="${P.gold}"/><path d="M16 106V74H72V106Z" fill="#000" opacity=".06"/>`)
      s.add(columns(s, 24, 106, 4, 11, 24, 5))
      s.add(`<rect y="104" width="${W}" height="16" fill="${s.lin([[0, '#e6d6ac'], [1, '#a89260']])}"/>`)
      s.add(cypress(92, 110, 38), cypress(356, 112, 46), person(86, 114, 15, P.purple), person(296, 114, 14, P.marble))
      s.add(aquila(s, 180, 112, 0.28), birds([[40, 18], [52, 24], [320, 14], [334, 20], [200, 12]]))
      break
    }
    case 5: {
      s.add(`<rect width="${W}" height="${H}" fill="${s.lin([[0, '#4a4a48'], [0.6, '#8a7a64'], [1, '#c09a6a']])}"/>`)
      s.add(`<circle cx="270" cy="52" r="14" fill="#c8503a" opacity=".75"/><circle cx="270" cy="52" r="34" fill="${s.rad([[0, '#c8503a', 0.35], [1, '#c8503a', 0]])}"/>`)
      s.add(cloud(80, 26, 1.8, '#3a3a38', 0.5), cloud(200, 18, 1.5, '#4a4640', 0.5), cloud(320, 30, 1.7, '#3a3a38', 0.45))
      s.add(ridge(W, 82, 16, 61, '#6a6458', H), ridge(W, 90, 10, 17, '#4e4a40', H, 30))
      // muralla aureliana
      s.add(wall(0, 106, W, 26, '#9a8e78', '#5e5444'))
      for (const x of [20, 96, 170, 246, 320]) s.add(tower(x, 106, 24, 42, '#a89c84', '#5e5444'))
      s.add(`<path d="M150 106V84A12 12 0 0 1 174 84V106Z" fill="${P.ink}"/>`)
      // columnas rotas y humo
      s.add(`<rect x="204" y="86" width="6" height="22" fill="${P.marbleDk}"/><path d="M204 86L210 82V86Z" fill="${P.marbleDk}"/><rect x="222" y="96" width="6" height="12" fill="${P.marbleDk}"/>`)
      s.add(smoke(60, 70, 5, 1.2, '#2a2622', 0.55), smoke(300, 72, 5, 1.1, '#2a2622', 0.5), smoke(130, 62, 4, 1, '#2a2622', 0.4))
      s.add(flame(58, 78, 0.5), flame(302, 80, 0.5))
      s.add(`<path d="M0 106H${W}V120H0Z" fill="${s.lin([[0, '#6e6250'], [1, '#2e2820']])}"/>`)
      for (let i = 0; i < 6; i++) s.add(person(120 + i * 18, 114, 12, i % 2 ? '#4a3e32' : '#6a5a46', '#b8906c'))
      s.add(vexillum(196, 116, 28, '#7a1e1a', '#8a7a52'), birds([[40, 30], [52, 24], [140, 16], [150, 22], [330, 20]], '#1c1814'))
      break
    }
    case 6: {
      s.add(`<rect width="${W}" height="${H}" fill="${s.lin([[0, '#2c2448'], [0.6, '#8a6a8a'], [1, '#e0a890']])}"/>`)
      s.add(stars(W, 50, 26, 7), sun(s, 60, 78, 12, '#ffe0c0', '#e8907a'))
      s.add(ridge(W, 80, 22, 71, '#5a5272', H), ridge(W, 88, 12, 19, '#3e3856', H, 30))
      // Arrabales a contraluz y ventanas encendidas detrás de la basílica.
      const distant = s.id('roof')
      s.def(`<g id="${distant}"><path d="M0 0V-13L8-18 17-13V0Z" fill="#4a405b"/><path d="M0-13 8-18 17-13" stroke="#bc8880" fill="none"/><path d="M4-10h2v3H4zm7 0h2v3h-2Z" fill="#ffd491"/></g>`)
      for (let n=0;n<19;n++) s.add(`<use href="#${distant}" transform="translate(${n*20} ${85 - n*7%10}) scale(${n%3===0 ? 1.24 : 1})"/>`)
      // basílica cristiana con ábside y cruz; murallas
      s.add(`<path d="M120 106V62L180 48L240 62V106Z" fill="${s.lin([[0, '#c8b898'], [1, '#8a7a62']])}"/><path d="M180 48L240 62V106H180Z" fill="#000" opacity=".16"/>`)
      s.add(`<path d="M108 106V80A24 24 0 0 1 132 70L132 106Z" fill="#b8a888"/><path d="M240 106V70A24 24 0 0 1 264 80V106Z" fill="#9a8a72"/>`)
      for (let i = 0; i < 4; i++) s.add(`<path d="M${138 + i * 24} 98V78a5 5 0 0 1 10 0v20z" fill="${P.ink}" opacity=".85"/><path d="M${140 + i * 24} 80h6" stroke="#e8c890" stroke-width="1.4"/>`)
      s.add(`<path d="M116 62 180 46 244 62M118 66 180 51 242 66M122 69h116M126 102h108" fill="none" stroke="#865d4c" stroke-width="2"/><path d="M125 71v28m28-28v28m24-28v28m24-28v28m29-28v28" stroke="#f3d9aa" stroke-width="2"/><circle cx="180" cy="61" r="5" fill="#503d4c" stroke="#fbd282"/>`)
      s.add(`<path d="M180 20V46M172 28H188" stroke="${P.goldHi}" stroke-width="3.4" stroke-linecap="round"/>`)
      s.add(wall(0, 106, 96, 22, '#8a7e90', '#4e4660'), wall(272, 106, 88, 22, '#8a7e90', '#4e4660'), tower(70, 106, 22, 36, '#8a7e90', '#4e4660'), tower(274, 106, 22, 36, '#8a7e90', '#4e4660'))
      s.add(`<rect x="20" y="86" width="6" height="22" fill="#6a6078"/><rect x="34" y="94" width="6" height="14" fill="#6a6078"/><rect x="318" y="90" width="6" height="18" fill="#6a6078"/>`)
      s.add(`<path d="M0 106H${W}V120H0Z" fill="${s.lin([[0, '#5e5248'], [1, '#1e1a1c']])}"/>`)
      s.add(`<g transform="translate(212 116)"><path d="M0 0V-34" stroke="${P.ink3}" stroke-width="2"/><path d="M0 -34H14V-18L7 -22L0 -18Z" fill="#6a2a5a"/><circle cx="7" cy="-28" r="3" fill="none" stroke="${P.goldHi}" stroke-width="1"/></g>`)
      for (let i = 0; i < 5; i++) s.add(person(130 + i * 14, 115, 12, i % 2 ? '#3a3250' : '#5a4a6a', '#c09a82'))
      s.add(birds([[300, 24], [310, 30]], '#14101a'))
      break
    }
  }
  // Friso continuo, filete de oro y esquinas de mosaico de la misma paleta que el estandarte.
  s.add(`<path d="M5 22V6H26M334 6H355V22M5 98V114H26M334 114H355V98" fill="none" stroke="#ffe0a2" stroke-opacity=".8" stroke-width="1.25"/><path d="M9 10h5v5H9zm337 0h5v5h-5zM9 105h5v5H9zm337 0h5v5h-5z" fill="#ffdf92"/>`)
  const lite = s.rad([[0, '#fff', 0.12], [1, '#fff', 0]], 0.7, 0.2, 0.7)
  s.add(`<rect width="${W}" height="${H}" fill="${lite}"/>`, vignette(s, 0.5))
  // marco inferior fino con el acento de la época
  s.add(`<rect y="${H - 3}" width="${W}" height="3" fill="${pal.accent}"/><rect width="${W}" height="1.6" fill="${P.goldHi}" opacity=".55"/>`)
  return s.out()
}

/** Banner panorámico (360×120) para la transición a la época indicada (0–6). */
export const eraBanner = (era: Era): string => painted(`eras/${era}`, `Época ${era + 1}: ${eraPalettes[era].name} (${eraPalettes[era].years})`) ?? banner(era)
export const eraIds: Era[] = [0, 1, 2, 3, 4, 5, 6]
