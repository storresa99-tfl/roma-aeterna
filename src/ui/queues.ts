import { buildingText, t } from '../data/text'
import { unitText } from '../data/text-army'
import { emptyArmy, trainingSchedule, type ArmyState } from '../game/army'
import { activeWorkCount, builderCount, workEta, workRefund } from '../game/city'
import type { State } from '../game/types'
import { btn, stockString } from './format'
import { icon } from './icons'

export function queueBar(state: State) {
  const army = state.systems.army as ArmyState | undefined
  return btn(`<span aria-label="Obras">${icon('build')} ${state.works.length}</span>
    <span aria-label="Lotes de reclutamiento">${icon('army')} ${army?.queue.length ?? 0}</span>`,
  'queues', '', 'queue-bar-button')
}

export function queuesPanel(state: State) {
  const army = (state.systems.army as ArmyState | undefined) ?? emptyArmy()
  const waiting = state.works.filter(work => work.waiting)
  return `<section class="queue-sheet">
    <h3>Obras · ${activeWorkCount(state)}/${builderCount(state)}</h3>
    ${state.works.length ? state.works.map(work => {
      const building = state.buildings.find(b => b.id === work.building)!
      const position = waiting.indexOf(work)
      return `<article class="card"><h4>${buildingText[building.kind][0]} · Nivel ${work.target}</h4>
        <p>${work.waiting ? 'En espera' : 'En obra'} · ${t.turns(workEta(state, work))}</p>
        <div class="button-row">
        ${position > 0 ? btn('Subir', 'work-reorder', `${work.building}/-1`, 'quiet') : ''}
        ${position >= 0 && position + 1 < waiting.length ? btn('Bajar', 'work-reorder', `${work.building}/1`, 'quiet') : ''}
        </div><details><summary>Cancelar obra</summary><p>Recuperas el 80 % hasta el tope de tus reservas.</p>
        <div class="costs">${stockString(workRefund(state, work))}</div>
        ${btn('Confirmar cancelación', 'work-cancel', String(work.building), 'quiet danger')}</details>
      </article>`
    }).join('') : '<p>No hay obras en cola.</p>'}
    <h3>Reclutamiento · ${army.queue.length}</h3>
    ${army.queue.length ? trainingSchedule(army.queue).map(order => `<article class="card">
      <h4>${buildingText[order.site][0]} · ${order.count} × ${unitText[order.unit]?.[0] ?? 'Unidad'}</h4>
      <p>${order.wait ? 'En espera' : 'En instrucción'} · ${t.turns(order.eta)}</p>
      <div class="costs">${order.paid ? stockString(order.paid) : 'Coste abonado'}</div></article>`).join('')
      : '<p>No hay lotes en cola.</p>'}
    ${btn('Abrir el ejército', 'army', '', 'quiet', 'army')}</section>`
}
