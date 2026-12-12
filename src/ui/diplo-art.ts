import { num } from '../data/numbers'
// Dibujos de la diplomacia: iconos, sellos de cera, pergaminos de tratado, escudos de bloque, medidor de estima y cabecera.
// SVG propio; la cabecera usa `headers/diplomacy` si hay pintura en el manifiesto.
import { dipText } from '../data/text-politics'
import type { FactionId } from '../game/contracts'
import { painted } from './art/painted'

import { icon, type Icon } from './icons'

const emblems = { dagger: 'dagger', bond: 'bond', olive: 'olive', flame: 'flame', swords: 'army', dove: 'dove', embassy: 'embassy', pact: 'pact', hands: 'hands', gift: 'gift', ring: 'ring', crown: 'crown', chain: 'chain', shield: 'shield', eye: 'eye', coins: 'coins', back: 'back', chevron: 'drop', alert: 'alert', help: 'heart', unrest: 'unrest' } satisfies Record<string, Icon>
export type DIcon = keyof typeof emblems
export const dIcon = (id: DIcon, cls = '') => `<span class="di ${cls}">${icon(emblems[id])}</span>`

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
    ${wax(color, `<b>${num(Math.round(value))}</b>`, { ring: level === 'high' ? '#f1dba0' : 'rgba(255,255,255,.35)', cls: 'big', id: `f${level}` })}<span class="fides-word"><small>${title}</small><b>${word}</b></span></button>`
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
  return `<div class="esteem ${big ? 'big' : ''} ${value < -20 ? 'neg' : value > 20 ? 'pos' : 'mid'}" role="meter" aria-label="${label}" aria-valuenow="${num(Math.round(value))}" aria-valuemin="-100" aria-valuemax="100" style="--pos:${pos}%">
    <i class="es-track"></i><i class="es-mark"></i></div>`
}
/** Puntos 1–5 con icono (amenaza o cercanía). */
export const pips = (n: number, kind: 'threat' | 'near', label: string) =>
  `<span class="pips k-${kind}" role="img" aria-label="${label}: ${n} de 5">${Array.from({ length: 5 }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</span>`

/** Cabecera de la página: pintura o rollo con laurel y estandartes. */
export const diploBackdrop = () => painted('headers/diplomacy', 'Embajadores ante el Senado') ?? painted('buildings/curia-0', '', 'art painted', true) ?? `<svg class="hero-art" viewBox="0 0 360 120" preserveAspectRatio="xMaxYMid slice" aria-hidden="true">
  <defs><linearGradient id="dp-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f4e2c0"/><stop offset="1" stop-color="#d9a86f"/></linearGradient></defs>
  <rect width="360" height="120" fill="url(#dp-sky)"/><path d="M0 100c50-12 100-10 150 0s110 8 210-4v24H0z" fill="#b97a48" opacity=".5"/>
  <g stroke="#3a2410" stroke-width="1.200"><rect x="262" y="12" width="5" height="88" fill="#6b4420"/><path d="M267 16h46v30l-23-8-23 8V16Z" fill="#a3262a"/><path d="M267 22h46" stroke="#f1dba0"/><rect x="318" y="26" width="4" height="74" fill="#6b4420"/><path d="M322 30h30v22l-15-6-15 6V30Z" fill="#2f5c78"/></g>
  <g fill="none" stroke="#f1dba0" stroke-width="1.400" opacity=".9"><path d="M283 28l5 6 5-6-5-5z"/></g>
  <g transform="translate(212 54)"><path d="M0 40c8-30 28-40 52-40" fill="none" stroke="#5f7a3a" stroke-width="2.200"/><g fill="#6f8f44" stroke="#3d5524" stroke-width=".7"><ellipse cx="10" cy="26" rx="8" ry="3.200" transform="rotate(-40 10 26)"/><ellipse cx="20" cy="14" rx="8" ry="3.200" transform="rotate(-25 20 14)"/><ellipse cx="34" cy="6" rx="8" ry="3.200" transform="rotate(-10 34 6)"/><ellipse cx="6" cy="38" rx="7" ry="3" transform="rotate(-50 6 38)"/></g></g></svg>`
