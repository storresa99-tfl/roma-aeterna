import './ending.css'
// Final de partida, amenazas y confirmación del turno: piezas de interfaz y lógica de aviso (la partida acabada no avanza).
import { factions } from '../data/factions'
import { regions } from '../data/regions'
import { endingUi as ui } from '../data/text-ending'
import { worldRules, strengthEstimate, heldRegions, type ForeignArmy } from '../game/world'
import type { RegionId } from '../game/contracts'
import type { State } from '../game/types'
import { globalMods, pageById, registerPage } from '../systems/registry'
import { gameEnded, scoutingError, worldFacts, worldOf } from '../systems/world'
import { btn } from './format'
export { endButtons, gameOverDock } from './ending-buttons'
import { icon } from './icons'

export type Threat = {
  army: ForeignArmy
  region: RegionId
  /** Asedio ya en marcha (la plaza se resolverá este año si nadie responde). */
  siege: boolean
  /** Fuerza enemiga estimada (con el error de tus exploradores). */
  estimate: readonly [lo: number, hi: number]
  /** Defensa estimada de tu guarnición, con terreno y mejoras. */
  defense: number
  /** La guarnición está por debajo de la cota alta de la amenaza estimada. */
  weak: boolean
}

/** Ejércitos que van contra una plaza tuya: los asedios primero y luego los más próximos. */
export function threats(state: State): Threat[] {
  const world = worldOf(state)
  const mods = globalMods(state)
  const garrisons = worldFacts(state, mods).garrisons ?? {}
  const held = new Set(heldRegions(world))
  const power = worldFacts(state, mods).armyPower
  return world.armies
    .filter(a => a.target && held.has(a.target))
    .map(army => {
      const region = army.target as RegionId
      const estimate = strengthEstimate(army.strength, scoutingError(state))
      const base = garrisons[region] ?? power * 0.4
      const defense = Math.round(base * (1 + (mods.cityDefense ?? 0) + (mods.defense ?? 0)) * worldRules.terrain[regions[region].terrain])
      return { army, region, siege: army.siege > 0 && army.at === army.target, estimate, defense, weak: defense < estimate[1] }
    })
    .sort((a, b) => Number(b.siege) - Number(a.siege) || a.army.path.length - b.army.path.length)
}
/** Amenaza «a las puertas»: asedio en marcha, o enemigo a un paso de la plaza. */
export const atTheGates = (state: State) => threats(state).filter(x => x.siege || x.army.path.length <= 1)
const factionName = (a: ForeignArmy) => a.name ?? factions[a.faction].name
const regionName = (id: RegionId) => regions[id].name

/** Aviso reutilizable de guarnición insuficiente (vacío si la plaza aguanta). */
export const weakNote = (x: Threat | undefined) =>
  x?.weak ? `<p class="weak-note" role="alert">${icon('alert')}<span><strong>${ui.weak}.</strong> ${ui.weakDetail(regionName(x.region), x.defense, ...x.estimate)}</span></p>` : ''

/** Chip permanente en la pantalla principal: abre la ficha de la amenaza aunque se haya cerrado la noticia. */
export function threatChipHtml(state: State) {
  if (gameEnded(state)) return ''
  const list = threats(state).filter(x => x.siege || x.army.path.length <= 2)
  const top = list[0]
  if (!top) return ''
  const label = top.siege ? ui.chip.siege(regionName(top.region)) : ui.chip.approach(factionName(top.army), regionName(top.region))
  const action = top.siege ? 'alert-threat' : 'alert-map'
  return `<button type="button" class="threat-chip${top.weak ? ' weak' : ''}" data-action="${action}" data-value="${top.siege ? top.army.id : top.region}" aria-label="${ui.chip.open}: ${label}">
    ${icon('alert')}<span><strong>${label}</strong>${top.weak ? `<small>${ui.weak}</small>` : ''}</span>${list.length > 1 ? `<b>${list.length}</b>` : ''}</button>`
}

registerPage({
  id: 'year-confirm',
  title: state => {
    const gate = atTheGates(state)[0]
    return gate ? 'Amenaza en ' + regionName(gate.region) : ui.confirm.title
  },
  prefixes: ['yearc-'],
  render: (state, mode) => {
    const gate = atTheGates(state)[0]
    if (!gate) return '<p>No hay ningún ejército ante tus plazas.</p>'
    return `<article class="threat year-confirm"><h3>Defensa de ${regionName(gate.region)}</h3>
      <p>${ui.confirm.text(factionName(gate.army), regionName(gate.region))}</p>${weakNote(gate)}
      <div class="map-actions">${btn(ui.confirm.defend, 'yearc-defend', String(gate.army.id), 'primary', 'sword')}${btn(ui.confirm.pass, 'yearc-pass', mode, 'quiet', 'flag')}</div></article>`
  },
  click: (action, value) => {
    if (action === 'yearc-defend') return { open: { page: 'threat', value } }
    return undefined
  },
})

// La ficha de amenaza (sistema world) gana el aviso de guarnición insuficiente.
const baseThreat = pageById('threat')
if (baseThreat) registerPage({
  ...baseThreat,
  render: (state, value, context) => {
    const html = baseThreat.render(state, value, context)
    const gate = threats(state).find(x => String(x.army.id) === value) ?? (value ? undefined : threats(state).find(x => x.siege))
    return html.replace('<div class="map-actions">', `${weakNote(gate)}<div class="map-actions">`)
  },
})
