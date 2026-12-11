import './reports.css'
// Piezas pequeñas de la campaña en la pantalla principal: gloria e influencia en la cabecera y el chip flotante «Objetivos del año».
import { goalText as senateGoal } from '../data/text-politics'
import { t } from '../data/text'
import { campaignUi as ui } from '../data/text-campaign'
import { openGoals } from '../game/campaign'
import type { SenateState } from '../game/senate'
import type { State } from '../game/types'
import { bar, compact, num } from './format'
import { icon } from './icons'

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

/** Gloria e influencia: dos fichas pequeñas con pictograma y cifra. Tocar una abre la hoja que explica cómo ganarla y gastarla. */
export const honoursHtml = (state: State) => ['glory', 'influence'].map(kind => {
  const value = kind === 'glory' ? state.glory : state.influence
  const label = kind === 'glory' ? ui.chips.glory : ui.chips.influence
  return `<button type="button" class="honour-chip res-${kind}" data-action="honour-open" data-value="${kind}" aria-label="${label}: ${num(value)}" title="${label}: ${num(value)}">${icon(kind as 'glory')}<span><strong>${compact(value)}</strong><small>${label}</small></span></button>`
}).join('')

export type ChipItem = { title: string; hint?: string; ratio?: number; action: string; value: string; mission?: boolean }
/** Hasta tres objetivos: los dos hitos más avanzados de la campaña y la misión del Senado. */
export function currentObjectives(state: State): ChipItem[] {
  const mission = (state.systems.senate as SenateState | undefined)?.mission
  const goals = openGoals(state).filter(g => !g.ready).slice(0, mission ? 2 : 3).map(g => ({
    title: g.title, hint: g.target > 1 ? `${num(g.value)} / ${num(g.target)}` : g.hint, ratio: g.ratio, action: 'camp-open', value: '',
  }))
  const items: ChipItem[] = [...goals]
  if (mission) items.push({ title: `${ui.chipMission}: ${senateGoal(mission.goal)}`, hint: `Hasta ${t.monthless(mission.deadline)}`, action: 'senate', value: 'state', mission: true })
  return items
}
export function goalChipHtml(state: State, open: boolean) {
  const items = currentObjectives(state)
  const list = items.map(i => `<li><button type="button" class="goal-chip-item${i.mission ? ' mission' : ''}" data-action="${i.action}" data-value="${i.value}">
    <b>${esc(i.title)}</b>${i.ratio !== undefined && i.ratio > 0 ? bar(i.ratio * 100, 'red') : ''}${i.hint ? `<small>${esc(i.hint)}</small>` : ''}</button></li>`).join('')
  return `<div class="goal-chip${open ? ' open' : ''}">
    <button type="button" class="goal-chip-head" data-action="chip-toggle" aria-expanded="${open}" aria-label="${open ? ui.chipClose : ui.chipOpen}">${icon('objective')}<span>${ui.chipTitle} <b>${items.length}</b></span></button>
    <ul class="goal-chip-list">${list || `<li class="news-quiet">${ui.chipEmpty}</li>`}</ul></div>`
}
