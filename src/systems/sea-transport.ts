// Transporte por mar: una flota puede llevar a bordo un ejército que esté en su mismo puerto y quepa en sus bodegas.
// Si la flota vence, el ejército desembarca y guarnece la plaza (evita que caiga en revuelta sin soldados); si pierde, el ejército embarcado sufre la proporción de bajas de la flota.
// Se abre desde la elección de fuerza (`battle-force`) cuando el ataque es marítimo y hay un ejército embarcable.
import { regionName } from '../data/text-world'
import { countUnits, embarkable, fleetCarries, type ArmyState } from '../game/army'
import type { State } from '../game/types'
import { btn, num } from '../ui/format'
import { esc } from '../ui/art/ornaments'
import { openGate } from './attack-gate'
import { registerPage, type BattleRequest, type PageResult, type UiContext } from './registry'

const slice = (state: State) => state.systems.army as ArmyState | undefined
const fleetOf = (state: State, id: string) => slice(state)?.fleets.find(f => f.id === id)

/** Si la flota elegida puede llevar un ejército, abre la pantalla de embarque; si no, `undefined` (se sigue con la flota sola). */
export function seaChoice(state: State, ui: UiContext, request: BattleRequest, fleetId: string): PageResult | undefined {
  const army = slice(state)
  const fleet = army && fleetOf(state, fleetId)
  if (!army || !fleet || !request.naval || !embarkable(army, fleet).length) return undefined
  ui.view.seaFleet = fleetId
  return { open: { page: 'battle-sea' } }
}

registerPage({
  id: 'battle-sea',
  title: () => 'Viaje por mar',
  prefixes: ['sea-'],
  render: (state, _value, ui) => {
    const request = ui.view.battleRequest as BattleRequest | undefined
    const fleet = fleetOf(state, String(ui.view.seaFleet ?? ''))
    const army = slice(state)
    if (!request || !fleet || !army) return '<p class="empty">No hay viaje preparado.</p>'
    const options = embarkable(army, fleet)
    return `<div class="battle"><h3>${regionName(request.region)} · por mar</h3>
      <p>${esc(fleet.name)} lleva hasta ${num(fleetCarries(fleet))} soldados. Si vence, el ejército embarcado desembarca y guarnece la plaza; si pierde, el ejército embarcado sufre la proporción de bajas de la flota.</p>
      ${options.map(a => btn(`Embarcar «${esc(a.name)}» · ${num(countUnits(a.units))} efectivos`, 'sea-go', a.id, 'primary', 'army')).join('')}
      ${btn('Navegar solo con la flota', 'sea-go', 'solo', 'quiet', 'ship')}</div>`
  },
  click: (action, value, state, ui): PageResult | undefined => {
    if (action !== 'sea-go') return undefined
    const request = ui.view.battleRequest as BattleRequest | undefined
    const fleetId = String(ui.view.seaFleet ?? '')
    const fleet = fleetOf(state, fleetId)
    const army = slice(state)
    if (!request || !fleet || !army) return { close: true }
    const carried = value === 'solo' ? undefined : embarkable(army, fleet).find(a => a.id === value)
    if (value !== 'solo' && !carried) return { toast: { message: 'Ese ejército no cabe o no está en el puerto de la flota.', kind: 'error' } }
    delete ui.view.seaFleet
    delete ui.view.preferredCampaignForce
    ui.view.battleRequest = { ...request, force: fleetId, embark: carried?.id }
    return openGate(state, ui, request.region, request.enemy.faction, { page: 'battle' }) ?? { open: { page: 'battle' } }
  },
})
