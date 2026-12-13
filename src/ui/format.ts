import { resources, type Resource, type Stock } from '../data/rules'
import { buildingText, resourceText, stopText, t } from '../data/text'
import type { Stop } from '../game/types'
import { num } from '../data/numbers'
import { icon, type Icon } from './icons'

/** Cifras: una sola fuente (src/data/numbers.ts). Los paneles importan de aquí. */
export { num, numFixed, compact, compactDelta, yearSlug } from '../data/numbers'
export const delta = (n: number) => {
  const text = num(Math.abs(n))
  return text === '0' ? '0' : (n > 0 ? '+' : '−') + text
}
export const percent = (n: number) => `${num(n)} %`
export const btn = (label: string, command: string, value = '', css = '', symbol?: Icon) =>
  `<button type="button" class="${css}"${css.includes('icon-button') ? ` aria-label="${label.replace(/"/g,'&quot;')}"` : ''} data-action="${command}" data-value="${value}">${symbol ? icon(symbol) : ''}<span>${label}</span></button>`
export const line = (label: string, value: string | number) => `<div class="line"><dt>${label}</dt><dd>${typeof value === 'number' ? num(value) : value}</dd></div>`
export const breakdown = (lines: string[]) => `<dl class="breakdown">${lines.join('')}</dl>`
/**
 * Chip de recurso con su color (--res-<recurso> en style.css) e icono. Es la forma única de pintar una cantidad de recurso.
 * `have` (existencias) marca `.ok` / `.lack`; `sign` formatea como variación (+/−); `label` añade el nombre.
 */
export const res = (r: Resource, amount: number, o: { have?: number; sign?: boolean; label?: boolean; css?: string } = {}) =>
  `<span class="cost res res-${r}${o.have === undefined ? '' : o.have >= amount ? ' ok' : ' lack'}${o.css ? ` ${o.css}` : ''}" title="${resourceText[r]}">${icon(r)}<b>${o.sign ? delta(amount) : num(amount)}</b>${o.label ? `<span class="res-name">${resourceText[r]}</span>` : ''}</span>`
/** Nombre de recurso con su icono coloreado (para etiquetas de listas y desgloses). */
export const resLabel = (r: Resource) => `<span class="res-label">${icon(r)}<span>${resourceText[r]}</span></span>`
/** Coste en chips de color. Con `have` (existencias), los recursos que faltan se marcan `.cost.lack` (rojo) y el resto `.cost.ok`. */
export const stockString = (stock: Partial<Stock>, have?: Partial<Stock>) => resources.filter(r => stock[r]).map(r =>
  res(r, stock[r]!, have ? { have: have[r] ?? 0,label:true } : {label:true})).join('') || t.none
/** Etiqueta pequeña: kind = '' | 'gold' | 'good' | 'bad' | 'warn' | 'lock'. */
export const chip = (label: string, kind = '', symbol?: Icon) =>
  `<span class="chip${kind ? ` ${kind}` : ''}">${symbol ? icon(symbol) : ''}${label}</span>`
/** Barra de progreso (0–100) con las clases `.bar` del sistema de diseño. */
export const bar = (value: number, kind = '') =>
  `<div class="bar${kind ? ` ${kind}` : ''}" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(value)}" style="--value:${Math.max(0, Math.min(100, value))}%"><i></i></div>`
export const stopLabel = (stop: Stop) => {
  if ('resource' in stop) return `${stopText[stop.kind]} · ${resourceText[stop.resource]}`
  if (stop.kind === 'construction') return `${stopText.construction} · ${buildingText[stop.building][0]} · ${t.level} ${num(stop.level)}`
  return stopText[stop.kind]
}
