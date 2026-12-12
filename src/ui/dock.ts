import type { State } from '../game/types'
import type { SenateState } from '../game/senate'
import { economy } from '../game/year'
import { hasBuilding } from '../game/city'
import { yearsBetween } from '../data/heroes'
import { subjectFacts, syncSubjects } from '../systems/trade'
import { pendingDecisions } from '../systems/registry'
import { compactDelta, num } from './format'
import { icon } from './icons'
import { threats } from './ending-ui'
import { queueLines } from './queues'
import { esc } from './art/ornaments'

export function dockInfo(state: State) {
  const e = economy(state)
  const wheat = compactDelta(e.gross.wheat - e.wheatForMarket - e.grain)
  const coins = compactDelta(e.gross.coins + e.netTaxes - e.upkeep)
  const threat = threats(state)[0]
  const pending = pendingDecisions(state)
  const decision = pending[0]
  const senate = state.systems.senate as SenateState | undefined
  const mission = senate?.mission
  const lines = queueLines(state)
  const eta = lines.filter(l => lines.length <= 2 || l.kind === 'works' || l.kind === 'research').slice(0,2).map(l => (l.kind === 'works' ? 'Obra' : l.kind === 'research' ? 'Est.' : 'Tropa') + ' ' + (l.years === undefined ? '—' : num(l.years)+' a.')).join(' · ')
  const priority = () => {
    if (threat) return [threat.weak ? 'Falta guarnición' : 'Amenaza militar', threat.siege ? 'alert-threat' : 'alert-map', String(threat.siege ? threat.army.id : threat.region)]
    if (senate?.threats.length) return ['Amenaza política', 'senate']
    if (state.systems.subjects && !pending.some(d=>d.page==='settle')) {
      const subjects = syncSubjects(state)
      const g = subjectFacts(state,subjects).garrisons
      const weak = subjects.cities.find(c => {
        const post = g[c.region]
        return post && post.present < post.required
      })
      if (weak) return ['Falta guarnición','settle-garrison',weak.region]
    }
    if (decision) return ['Decisión pendiente','council-go',decision.page+'/'+(decision.value ?? '')]
    if (mission && yearsBetween(state.year,mission.deadline)<=2) return ['Misión por vencer','senate']
    if ((['wheat','wood','iron','stone','coins'] as const).some(k=>e.caps[k]>0 && state.stock[k] >= e.caps[k]*.95)) return ['Revisa reservas','overview']
    if (eta) return [eta,'queues']
    return [state.foodDeficit ? 'Revisa la cosecha' : !hasBuilding(state,'quarry') ? 'Reserva piedra' : 'Consulta al Consejo',state.foodDeficit ? 'overview' : 'council-open']
  }
  const [label,action,value=''] = priority()
  const years = action==='queues' ? lines.map(l=>l.label+' '+(l.years===undefined?'en espera':num(l.years)+' años')).join(', ') : label
  const html = `<button type="button" class="year-info" data-action="${action}" data-value="${esc(value)}" aria-label="${esc(years)}. Saldo base previsto. Trigo ${wheat}, denarios ${coins}"><strong>${label}</strong><span><span>${icon('wheat')}${wheat}</span><span>${icon('coins')}${coins}</span></span></button>`
  return { html, showQueue:action!=='queues' || lines.length>2, action }
}
