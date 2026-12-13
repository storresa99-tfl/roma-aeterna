import { buildingText, t } from '../data/text'
import { unitText } from '../data/text-army'
import { emptyArmy, trainingSchedule, type ArmyState } from '../game/army'
import { activeWorkCount, builderCount, workEta, workRefund } from '../game/city'
import { activeTechs, researchSlots, techCost, type ResearchState } from '../game/research'
import { globalMods } from '../systems/registry'
import { researchInputs, yearlyResearchPoints } from '../systems/research'
import type { State } from '../game/types'
import { btn, num, stockString } from './format'
import { icon } from './icons'

/** Resumen de lo que hay en marcha: obras, reclutamiento e investigación, cada uno con los años que faltan para el primero que termina. */
export type QueueLine = { kind: 'works' | 'troops' | 'research'; count: number; years: number | undefined; label: string }
export function queueLines(state: State): QueueLine[] {
  const army = state.systems.army as ArmyState | undefined
  const out: QueueLine[] = []
  if (state.works.length) {
    out.push({ kind: 'works', count: state.works.length, years: Math.min(...state.works.map(work => workEta(state, work))), label: 'Obras' })
  }
  if (army?.queue.length) {
    out.push({ kind: 'troops', count: army.queue.length, years: Math.min(...trainingSchedule(army.queue).map(order => order.eta)), label: 'Tropas' })
  }
  const research = researchEta(state)
  if (research) out.push({ kind: 'research', count: research.count, years: research.years, label: 'Estudio' })
  return out
}
const queueGlyph = (kind: QueueLine['kind']) => kind === 'works' ? icon('builders') : kind === 'troops' ? icon('soldiers') : icon('research')
/** Barra sobre los turnos: vacía (y oculta) si no hay nada en cola. */
export function queueBar(state: State) {
  const lines = queueLines(state)
  if (!lines.length) return ''
  const text = (l: QueueLine) => `${l.label}${l.count > 1 ? ` ${num(l.count)}` : ''}${l.years === undefined ? '' : ` · ${t.turns(l.years)}`}`
  return btn(lines.map(l => `<span class="queue-item" data-queue="${l.kind}">${queueGlyph(l.kind)}<span>${text(l)}</span></span>`).join(''),
    'queues', '', 'queue-bar-button')
}

/** Años hasta terminar la primera investigación activa (con los puntos de ahora). */
function researchEta(state: State): { count: number; years: number | undefined } | undefined {
  const slice = state.systems.research as ResearchState | undefined
  if (!slice?.queue.length) return undefined
  const active = activeTechs(slice, researchSlots(researchInputs(state).library))
  const points = yearlyResearchPoints(state, globalMods(state))
  if (!active.length || points <= 0) return { count: slice.queue.length, years: undefined }
  const share = points / active.length
  const years = Math.min(...active.map(id => Math.max(1, Math.ceil((techCost(id, (slice.done[id] ?? 0) + 1) - (slice.progress[id] ?? 0)) / share))))
  return { count: slice.queue.length, years }
}

import {previousOrders} from '../game/actions-review'
export function queuesPanel(state: State) {
  const army = (state.systems.army as ArmyState | undefined) ?? emptyArmy()
  const waiting = state.works.filter(work => work.waiting)
  return `<section class="queue-sheet">${previousOrders(state).map(o=>btn('Deshacer marcha · '+o.id,'undo-march',o.id,'quiet')).join('')}
    <h3>Obras · ${activeWorkCount(state)}/${builderCount(state)}</h3>
    ${state.works.length ? state.works.map(work => {
      const building = state.buildings.find(b => b.id === work.building)!
      const position = waiting.indexOf(work)
      return `<article class="card"><h4>${buildingText[building.kind][0]} · Nivel ${work.target}</h4>
        <p>${work.waiting ? 'En espera' : 'En obra'} · ${t.turns(workEta(state, work))}</p>
        <div class="button-row">
        ${position > 0 ? btn('Subir', 'work-reorder', `${work.building}/-1`, 'quiet') : ''}
        ${position >= 0 && position + 1 < waiting.length ? btn('Bajar', 'work-reorder', `${work.building}/1`, 'quiet') : ''}
        </div><details><summary>${work.ordered===state.year?'Deshacer obra':'Cancelar obra'}</summary><p>Recuperas el ${work.ordered===state.year?100:80} % hasta el tope de tus reservas.</p>
        <div class="costs">${stockString(workRefund(state, work))}</div>
        ${btn('Confirmar cancelación', 'work-cancel', String(work.building), 'quiet danger')}</details>
      </article>`
    }).join('') : '<p>No hay obras en cola.</p>'}
    <h3>Reclutamiento · ${army.queue.length}</h3>
    ${army.queue.length ? trainingSchedule(army.queue).map(order => `<article class="card">
      <h4>${buildingText[order.site][0]} · ${num(order.count)} × ${unitText[order.unit]?.[0] ?? 'Unidad'}</h4>
      <p>${order.wait ? 'En espera' : 'En instrucción'} · ${t.turns(order.eta)}</p>
      <div class="costs">${order.paid ? stockString(order.paid) : 'Coste abonado'}</div></article>`).join('')
      : '<p>No hay lotes en cola.</p>'}
    ${researchSection(state)}
    <div class="button-row">${btn('Abrir el ejército', 'army', '', 'quiet', 'army')}${btn('Abrir la Academia', 'academy', '', 'quiet', 'research')}</div></section>`
}

function researchSection(state: State) {
  const slice = state.systems.research as ResearchState | undefined
  const eta = researchEta(state)
  if (!slice?.queue.length || !eta) return ''
  return `<h3>Investigación · ${num(slice.queue.length)}</h3><article class="card"><p>${eta.years === undefined ? 'Sin puntos de investigación: necesitas una Academia.' : `La primera termina en ${t.turns(eta.years)}.`}</p></article>`
}
