import { resources, type Stock } from '../data/rules'
import { buildingText, resourceText, stopText, t } from '../data/text'
import type { Stop } from '../game/types'
import { icon, type Icon } from './icons'

const formatter = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 2 })
export const num = (n: number) => formatter.format(n)
export const delta = (n: number) => (n > 0 ? '+' : n < 0 ? '−' : '') + num(Math.abs(n))
export const percent = (n: number) => `${num(n)} %`
export const btn = (label: string, command: string, value = '', css = '', symbol?: Icon) =>
  `<button type="button" class="${css}" data-action="${command}" data-value="${value}">${symbol ? icon(symbol) : ''}<span>${label}</span></button>`
export const line = (label: string, value: string | number) => `<div class="line"><dt>${label}</dt><dd>${typeof value === 'number' ? num(value) : value}</dd></div>`
export const breakdown = (lines: string[]) => `<dl class="breakdown">${lines.join('')}</dl>`
/** Coste en iconos. Con `have` (existencias), los recursos que faltan se marcan `.cost.lack` (rojo) y el resto `.cost.ok`. */
export const stockString = (stock: Partial<Stock>, have?: Partial<Stock>) => resources.filter(r => stock[r]).map(r =>
  `<span class="cost${have ? ((have[r] ?? 0) >= stock[r]! ? ' ok' : ' lack') : ''}" title="${resourceText[r]}">${icon(r)} ${num(stock[r]!)}</span>`).join('') || t.none
/** Etiqueta pequeña: kind = '' | 'gold' | 'good' | 'bad' | 'warn' | 'lock'. */
export const chip = (label: string, kind = '', symbol?: Icon) =>
  `<span class="chip${kind ? ` ${kind}` : ''}">${symbol ? icon(symbol) : ''}${label}</span>`
/** Barra de progreso (0–100) con las clases `.bar` del sistema de diseño. */
export const bar = (value: number, kind = '') =>
  `<div class="bar${kind ? ` ${kind}` : ''}" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(value)}" style="--value:${Math.max(0, Math.min(100, value))}%"><i></i></div>`
export const stopLabel = (stop: Stop) => {
  if ('resource' in stop) return `${stopText[stop.kind]} · ${resourceText[stop.resource]}`
  if (stop.kind === 'construction') return `${stopText.construction} · ${buildingText[stop.building][0]} · ${t.level} ${stop.level}`
  return stopText[stop.kind]
}
