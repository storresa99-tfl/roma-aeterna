// Dibujos de la diplomacia: iconos, sellos de cera, pergaminos de tratado, escudos de bloque, medidor de estima y cabecera.
// SVG propio; la cabecera usa `headers/diplomacy` si hay pintura en el manifiesto.
import { dipText } from '../data/text-politics'
import type { FactionId } from '../game/contracts'
import { painted } from './art/painted'

const stroke = (body: string, w = 1.8) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`
const paths = {
  dagger: '<path d="M12 2.5 14.5 12 12 14.5 9.5 12 12 2.5Z"/><path d="M8 14.5h8M12 14.5V21"/>',
  bond: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  olive: '<path d="M5 19c8 0 14-5 14-14-9 0-14 6-14 14Z"/><path d="M5 19 13 11"/>',
  flame: '<path d="M12 3c1 4 5 5.5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-5 1-9Z"/>',
  swords: '<path d="M4 4l10.500 10.500M11.500 16.500l5-5M14 14l5.500 5.500M20 4 9.500 14.500M12.500 16.500l-5-5M10 14l-5.500 5.500"/>',
  dove: '<path d="M3 13c3-1 5-3 6-6 2 1 3 3 3 5 2-1 5-1 9-4-1 5-4 9-9 10-4 .5-7-1-9-5Z"/><path d="M9 7c0-1.500.800-2.500 2-3"/>',
  embassy: '<path d="M5 20V9.500L12 4l7 5.500V20M3.500 20h17M9 20v-5h6v5M12 4V2"/>',
  pact: '<path d="M7 3.500h8l3 3V20.500H7zM15 3.500v3h3M10 11h5M10 14.500h5"/>',
  hands: '<path d="M3 12l4-4 4 1.500 3-2 4 3 3-1M3 12l3.500 4.500c1 1 2.500 1 3.500 0l1-1 1.500 1.500c1 1 2.500 1 3.500 0L21 12M9.500 12 12 14.500"/>',
  gift: '<path d="M4 10h16v10H4zM3 7h18v3H3zM12 7v13M12 7C10 3.500 6.500 4 7.500 6.500 8 7 10 7 12 7Zm0 0c2-3.500 5.500-3 4.500-.5C16 7 14 7 12 7Z"/>',
  ring: '<circle cx="12" cy="15" r="5"/><path d="M9 7l3-4 3 4-3 2-3-2Z"/>',
  crown: '<path d="M4 18 3 7l5 4 4-7 4 7 5-4-1 11H4ZM4 21h16"/>',
  chain: '<path d="M9 15l6-6M10 6.500l1-1a3.500 3.500 0 0 1 5 5l-1 1M14 17.500l-1 1a3.500 3.500 0 0 1-5-5l1-1"/>',
  shield: '<path d="M12 3.500 19.500 6v6c0 4.500-3.200 7.500-7.500 9-4.300-1.500-7.500-4.500-7.500-9V6L12 3.500Z"/>',
  eye: '<path d="M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12Z"/><circle cx="12" cy="12" r="2.800"/>',
  coins: '<ellipse cx="9.500" cy="8" rx="5.500" ry="3"/><path d="M4 8v4c0 1.700 2.500 3 5.500 3s5.500-1.300 5.500-3V8M4 12v4c0 1.700 2.500 3 5.500 3"/><path d="M15.500 11.500c2.500.2 4.500 1.200 4.500 2.500v4c0 1.500-2.500 2.800-5.500 3"/>',
  back: '<path d="M19 12H5m6-6-6 6 6 6"/>',
  chevron: '<path d="m6 9 6 6 6-6"/>',
  alert: '<path d="M12 3.500 21.500 20h-19L12 3.500Z"/><path d="M12 10v4.500M12 17.300h.01"/>',
  help: '<path d="M12 21s-7-4.500-7-10a4 4 0 0 1 7-2.500A4 4 0 0 1 19 11c0 5.500-7 10-7 10Z"/>',
  unrest: '<path d="M13 2 5 13h6l-1 9 8-11h-6l1-9Z"/>',
} as const
export type DIcon = keyof typeof paths
export const dIcon = (id: DIcon, cls = '') => `<span class="di ${cls}">${stroke(paths[id])}</span>`

/** Sello de cera: contorno festoneado, brillo y símbolo central. `color` es el cuerpo; `ring` el filete. */
export function wax(color: string, inner: string, o: { ring?: string; size?: number; cls?: string; id?: string } = {}) {
  const n = 14, r1 = 21, r2 = 18.500
  let d = ''
  for (let i = 0; i < n * 2; i++) {
    const a = (i / (n * 2)) * Math.PI * 2, r = i % 2 ? r2 : r1 + (i % 4 === 0 ? 1 : 0)
    d += `${i ? 'L' : 'M'}${(25 + Math.cos(a) * r).toFixed(1)} ${(25 + Math.sin(a) * r).toFixed(1)}`
  }
  const g = `wx${o.id ?? color.replace(/\W/g, '')}`
  return `<span class="wax ${o.cls ?? ''}" style="${o.size ? `--sz:${o.size}px` : ''}"><svg viewBox="0 0 50 50" aria-hidden="true"><defs><radialGradient id="${g}" cx=".35" cy=".3" r=".9"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset=".35" stop-color="${color}"/><stop offset="1" stop-color="#000" stop-opacity=".35"/></radialGradient></defs>
    <path d="${d}Z" fill="${color}"/><path d="${d}Z" fill="url(#${g})"/><circle cx="25" cy="25" r="14.500" fill="none" stroke="${o.ring ?? 'rgba(0,0,0,.28)'}" stroke-width="1.400"/></svg><span class="wax-in">${inner}</span></span>`
}

/** Color del sello de cada tratado. */
export const treatyWax: Record<string, string> = {
  peace: '#3f7d4a', nap: '#3a6ea5', alliance: '#b8932f', tributeIn: '#8a5a1e', tributeOut: '#7a4a98', client: '#6d3d8a', marriage: '#b24a6a',
}
export const treatyIcon: Record<string, DIcon> = {
  peace: 'olive', nap: 'pact', alliance: 'hands', tributeIn: 'coins', tributeOut: 'gift', client: 'crown', marriage: 'ring',
}

/** Sello de la Fides de Roma (botón). El número va en el centro; el color cambia con el nivel. */
export function fidesSeal(level: 'high' | 'normal' | 'low', value: number, word: string, open: boolean, title: string, action = 'diplo-fides') {
  const color = level === 'high' ? '#a3262a' : level === 'low' ? '#8d949b' : '#8e2a2c'
  return `<button type="button" class="fides-seal ${level}" data-action="${action}" data-value="" aria-expanded="${open}" title="${title}" aria-label="${title}: ${word}">
    ${wax(color, `<b>${Math.round(value)}</b>`, { ring: level === 'high' ? '#f1dba0' : 'rgba(255,255,255,.35)', cls: 'big', id: `f${level}` })}<span class="fides-word"><small>${title}</small><b>${word}</b></span></button>`
}

const hue = (f: string) => { let h = 0; for (const c of f) h = (h * 31 + c.charCodeAt(0)) % 360; return h }
const initials = (f: FactionId) => (dipText.actor[f] ?? f).replace(/^(el|la|los|las|imperio|egipto)\s+/i, '').slice(0, 2).toUpperCase()
/** Escudos unidos por una cadena: los pueblos de un bloque. `self` va resaltado. */
export function blocShields(members: FactionId[], self?: FactionId) {
  const w = 30, gap = 12
  const total = members.length * w + (members.length - 1) * gap
  const shields = members.map((m, i) => {
    const x = i * (w + gap), h = hue(m)
    return `<g transform="translate(${x} 0)" class="${m === self ? 'me' : ''}"><path d="M15 1 28 5v9c0 8-5.500 13-13 16C7.500 27 2 22 2 14V5L15 1Z" fill="hsl(${h} 45% ${m === self ? 42 : 52}%)" stroke="${m === self ? '#cba44c' : '#3a2a1a'}" stroke-width="${m === self ? 2 : 1.200}"/><text x="15" y="19" text-anchor="middle" font-size="10.500" font-weight="800" fill="#fff" font-family="var(--font-title)">${initials(m)}</text></g>`
  })
  const links = members.slice(0, -1).map((_, i) => `<path d="M${i * (w + gap) + w - 1} 14h${gap + 2}" stroke="#8a6a2a" stroke-width="2.600" stroke-linecap="round" stroke-dasharray="1 3.600"/>`).join('')
  return `<svg class="shields" viewBox="0 0 ${total} 32" height="26" role="img" aria-label="Bloque: ${members.map(m => dipText.actor[m]).join(', ')}">${links}${shields.join('')}</svg>`
}

/** Medidor de estima −100…100 con degradado rojo→gris→verde y marcador. */
export function gauge(value: number, label: string, big = false) {
  const pos = Math.max(0, Math.min(100, (value + 100) / 2))
  return `<div class="esteem ${big ? 'big' : ''} ${value < -20 ? 'neg' : value > 20 ? 'pos' : 'mid'}" role="meter" aria-label="${label}" aria-valuenow="${Math.round(value)}" aria-valuemin="-100" aria-valuemax="100" style="--pos:${pos}%">
    <i class="es-track"></i><i class="es-mark"></i></div>`
}
/** Puntos 1–5 con icono (amenaza o cercanía). */
export const pips = (n: number, kind: 'threat' | 'near', label: string) =>
  `<span class="pips k-${kind}" role="img" aria-label="${label}: ${n} de 5">${Array.from({ length: 5 }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</span>`

/** Cabecera de la página: pintura o rollo con laurel y estandartes. */
export const diploBackdrop = () => painted('headers/diplomacy', 'Embajadores ante el Senado') ?? `<svg class="hero-art" viewBox="0 0 360 120" preserveAspectRatio="xMaxYMid slice" aria-hidden="true">
  <defs><linearGradient id="dp-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f4e2c0"/><stop offset="1" stop-color="#d9a86f"/></linearGradient></defs>
  <rect width="360" height="120" fill="url(#dp-sky)"/><path d="M0 100c50-12 100-10 150 0s110 8 210-4v24H0z" fill="#b97a48" opacity=".5"/>
  <g stroke="#3a2410" stroke-width="1.200"><rect x="262" y="12" width="5" height="88" fill="#6b4420"/><path d="M267 16h46v30l-23-8-23 8V16Z" fill="#a3262a"/><path d="M267 22h46" stroke="#f1dba0"/><rect x="318" y="26" width="4" height="74" fill="#6b4420"/><path d="M322 30h30v22l-15-6-15 6V30Z" fill="#2f5c78"/></g>
  <g fill="none" stroke="#f1dba0" stroke-width="1.400" opacity=".9"><path d="M283 28l5 6 5-6-5-5z"/></g>
  <g transform="translate(212 54)"><path d="M0 40c8-30 28-40 52-40" fill="none" stroke="#5f7a3a" stroke-width="2.200"/><g fill="#6f8f44" stroke="#3d5524" stroke-width=".7"><ellipse cx="10" cy="26" rx="8" ry="3.200" transform="rotate(-40 10 26)"/><ellipse cx="20" cy="14" rx="8" ry="3.200" transform="rotate(-25 20 14)"/><ellipse cx="34" cy="6" rx="8" ry="3.200" transform="rotate(-10 34 6)"/><ellipse cx="6" cy="38" rx="7" ry="3" transform="rotate(-50 6 38)"/></g></g></svg>`
