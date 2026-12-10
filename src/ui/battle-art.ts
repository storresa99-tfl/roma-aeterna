// Fondos de batalla por terreno (SVG de respaldo). Si existe `public/art/battle/<terreno>.webp` y está en el manifiesto
// (`paintedManifest.battle`), se usa la pintura. Viewbox 360×220, pensado para recortarse con `slice`.
import type { Terrain } from '../game/contracts'
import { P, Svg, cloud, cypress, flame, galley, pine, ridge, smoke, sun, tower, wall, waves, birds, temple, rays } from './art/ornaments'
import { paintedOr } from './art/painted'

const W = 360, H = 220
const mixc = (a: string, b: string, t: number) => {
  const n = (h: string) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16))
  const [x, y] = [n(a), n(b)]
  return `#${x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('')}`
}
const titles: Record<Terrain, string> = {
  plain: 'Llanura abierta', hills: 'Colinas', forest: 'Bosque', mountain: 'Paso de montaña', river: 'Orilla de un río',
  city: 'Ante las murallas', coast: 'Costa y mar abierto', desert: 'Desierto',
}
export const battleTerrains = Object.keys(titles) as Terrain[]

function scene(terrain: Terrain): string {
  const s = new Svg('bt', W, H, titles[terrain])
  const sky = (a: string, b: string) => s.add(`<rect width="${W}" height="${H}" fill="${s.lin([[0, a], [0.62, b], [1, b]])}"/>`)
  const ground = (a: string, b: string, y = 150) => s.add(`<path d="M0 ${y}C70 ${y - 8} 150 ${y + 6} 230 ${y - 2}C290 ${y - 8} 330 ${y} 360 ${y - 4}V${H}H0Z" fill="${s.lin([[0, a], [1, b]])}"/>`)
  switch (terrain) {
    case 'plain':
      sky('#8fc3e2', '#f6e3b0'); s.add(sun(s, 270, 62, 14), cloud(70, 44, 1.2, '#fff', 0.7), cloud(190, 30, 0.9, '#fff', 0.55))
      s.add(ridge(W, 118, 20, 4, '#9cb59a', H), ridge(W, 134, 14, 9, '#7ea06f', H, 30)); ground('#b9b05a', '#6d7a3a')
      for (const x of [34, 96, 318]) s.add(cypress(x, 150, 38 + (x % 9)))
      s.add(birds([[120, 70], [134, 62], [150, 74]]))
      break
    case 'hills':
      sky('#9ccbe6', '#f1e2b8'); s.add(sun(s, 90, 58, 12), cloud(230, 40, 1.1))
      s.add(ridge(W, 104, 34, 2, '#a7b7a1', H), ridge(W, 128, 30, 6, '#86a276', H), ridge(W, 150, 22, 11, '#6a8a5a', H, 30)); ground('#7f9a4c', '#53692f', 160)
      for (const x of [30, 58, 300, 330]) s.add(pine(x, 156, 34 + (x % 7)))
      break
    case 'forest':
      sky('#b9d6c6', '#e6e8c8'); s.add(cloud(120, 36, 1.3, '#fff', 0.5))
      s.add(ridge(W, 110, 20, 3, '#7d9a7e', H), ridge(W, 130, 16, 5, '#4f7352', H, 30))
      for (let x = 6; x < W; x += 24) s.add(pine(x + (x % 5), 148 + (x % 11), 56 + (x % 17), '#173019', '#2f5a35'))
      ground('#4e6a36', '#2a3d1f', 166)
      for (let x = 14; x < W; x += 38) s.add(pine(x, 190 + (x % 13), 78 + (x % 19), '#122616', '#244a2b'))
      s.add(`<rect width="${W}" height="${H}" fill="${s.lin([[0, '#e9f1d8', 0.0], [0.7, '#e9f1d8', 0.18], [1, '#e9f1d8', 0.0]])}"/>`)
      break
    case 'mountain':
      sky('#7fa7cc', '#dfe6ea'); s.add(cloud(80, 38, 1.1, '#fff', 0.7), cloud(250, 50, 0.9, '#fff', 0.55))
      s.add(`<path d="M-10 150L70 44L110 90L160 30L230 120L270 70L370 150Z" fill="${s.lin([[0, '#8f98a4'], [1, '#5d6670']])}"/>`)
      s.add(`<path d="M70 44L88 74L74 68L62 80L54 66Z M160 30L182 66L166 60L154 74L142 58Z" fill="#fbfdff" opacity=".92"/>`)
      s.add(ridge(W, 140, 20, 7, '#6c7b6a', H)); ground('#7d7568', '#4b463e', 158)
      for (const x of [40, 310]) s.add(pine(x, 164, 40))
      break
    case 'river':
      sky('#9cc7e0', '#f2e6bd'); s.add(sun(s, 80, 54, 12), cloud(250, 36, 1))
      s.add(ridge(W, 112, 22, 8, '#98b190', H), ridge(W, 128, 14, 13, '#789a68', H, 30))
      s.add(`<path d="M0 142C80 134 140 156 210 150C270 146 320 152 360 146V176C320 184 270 176 210 182C140 188 80 168 0 176Z" fill="${s.lin([[0, '#7fb6cf'], [1, '#2f6f92']])}"/>`)
      s.add(waves(W, 152, 3, '#e4f4f8', '#9fd0e0', 6)); ground('#9aa95a', '#5d6e32', 182)
      for (const x of [28, 330]) s.add(cypress(x, 150, 40))
      break
    case 'city':
      sky('#c9b79c', '#f0d9a8'); s.add(sun(s, 300, 64, 12, '#fff0c0', '#f0b060'), smoke(120, 108, 4, 0.9, '#5a4a3a', 0.4))
      s.add(ridge(W, 118, 18, 2, '#a89a82', H))
      s.add(temple(s, 36, 126, 84, 56, P.marble, P.terra, 5))
      s.add(wall(90, 150, 270, 32, P.marbleLo, P.marbleDk), tower(120, 150, 24, 62), tower(236, 150, 24, 62), tower(330, 150, 26, 66))
      ground('#a89a6c', '#6f6244', 166); s.add(flame(180, 152, 0.7))
      break
    case 'coast':
      sky('#8fc4e4', '#f3ead0'); s.add(sun(s, 250, 52, 13), cloud(70, 40, 1.1), cloud(300, 28, 0.8, '#fff', 0.5))
      s.add(`<rect y="104" width="${W}" height="${H - 104}" fill="${s.lin([[0, '#9fd0e0'], [0.45, '#3d86a8'], [1, '#1b4b68']])}"/>`)
      s.add(waves(W, 114, 7, '#e8f6fa', '#a4d4e4', 4))
      s.add(galley(96, 136, 0.5, P.terra, P.marble), `<g transform="translate(280 130) scale(-1 1)">${galley(0, 0, 0.42, '#4a5a62', '#d8ccb0')}</g>`)
      s.add(`<path d="M0 176C70 168 130 182 200 176C270 170 320 178 360 172V${H}H0Z" fill="${s.lin([[0, '#e4d3a0'], [1, '#b69e66']])}"/>`)
      break
    case 'desert':
      sky('#f0b978', '#f9e4b4'); s.add(rays(250, 64, 16, 260, '#fff2c0', 0.2), sun(s, 250, 64, 18, '#fff4cc', '#ffcf6a'))
      s.add(`<path d="M0 128C60 104 120 132 190 118C250 106 310 128 360 114V${H}H0Z" fill="${mixc('#e2b469', '#ffffff', 0.2)}"/>`)
      s.add(`<path d="M0 156C80 132 150 164 230 146C290 134 330 156 360 144V${H}H0Z" fill="${s.lin([[0, '#d7a24e'], [1, '#a9742c']])}"/>`)
      s.add(`<path d="M0 156C80 132 150 164 230 146V${H}H0Z" fill="#7a4a14" opacity=".14"/>`)
      break
  }
  // viñeta y calina inferior para que los ejércitos destaquen
  s.add(`<rect y="${H - 70}" width="${W}" height="70" fill="${s.lin([[0, '#1c120a', 0], [1, '#1c120a', 0.55]])}"/>`)
  return s.out(' preserveAspectRatio="xMidYMid slice"')
}

/** Fondo de la escena de batalla para un terreno (pintado si existe, si no SVG). */
export const battleBackdrop = (terrain: Terrain): string => paintedOr(`battle/${terrain}`, titles[terrain], () => scene(terrain))
