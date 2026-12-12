// Cabecera: año/época y fila de recursos. Cifras compactas («12,3 k», «1,17 M») para que nunca se pisen;
// el valor completo está en el título, en la etiqueta accesible y al tocar (abre el desglose).
import { resources, type Resource } from '../data/rules'
import { compact, compactDelta, num } from '../data/numbers'
import { eraText, resourceText, t } from '../data/text'
import type { State } from '../game/types'
import { eraOf, morale } from '../game/year'
import { btn } from './format'
import { icon } from './icons'

type Delta = Partial<Record<Resource, number>> | undefined

const fullDelta = (n: number) => (n > 0 ? '+' : n < 0 ? '−' : '') + num(Math.abs(n))

/** Un recurso de la fila: icono, cifra compacta y variación anual debajo. */
export function resourceButton(r: Resource, amount: number, change: number | undefined) {
  const label = `${resourceText[r]}: ${num(amount)}${change === undefined ? '' : ` (${fullDelta(change)} al año)`}`
  const sign = (change ?? 0) < 0 ? 'negative' : 'positive'
  return `<button type="button" class="resource" data-action="metric" data-value="${r}" title="${label}" aria-label="${label}">${icon(r)}<span>
    <strong>${compact(amount)}</strong><em class="${sign}">${change === undefined ? t.none : compactDelta(change)}</em></span></button>`
}
export function resourcesHtml(state: State, change: Delta) {
  const score = Math.round(morale(state).score)
  const label = `${t.happiness}: ${num(score)} %`
  return resources.map(r => resourceButton(r, state.stock[r], change?.[r])).join('') +
    `<button type="button" class="resource" data-action="metric" data-value="happiness" title="${label}" aria-label="${label}">${icon('happy')}<span><strong>${num(score)}%</strong></span></button>`
}
export const calendarHtml = (state: State) =>
  btn(`<strong>${t.monthless(state.year)}</strong><small>${eraText[eraOf(state.year)]}</small>`, 'metric', 'year', 'calendar-button', 'time')
