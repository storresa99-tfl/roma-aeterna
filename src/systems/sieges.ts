import { regionName } from '../data/text-world'
import { countUnits, relocateForce, type ArmyState } from '../game/army'
import { portClosed, surrenderPrice, canAcceptSurrender, advanceSieges, canBesiege, releaseSiegeArmy, siegeCost, siegeForce, siegeLabels,
  siegeMethods, siegeOf, startSiege, validateSieges, type SiegeState } from '../game/sieges'
import { regionIds, type RegionId } from '../game/contracts'
import type { State } from '../game/types'
import { esc } from '../ui/art/ornaments'
import { btn, num, stockString } from '../ui/format'
import { addReport } from './reports'
import { applyBattle, registerPage, registerSystem, withSlice } from './registry'
import { attackRequest, worldOf } from './world'
import { openGate } from './attack-gate'

const key = 'sieges'
export const campaignSieges = (state: State): SiegeState => state.systems[key] as SiegeState ?? { active: [] }
const localArmy = (state: State) => state.systems.army as ArmyState
const without = (slice: SiegeState, target: RegionId) => ({ active: slice.active.filter(s => s.target !== target) })
const report = (state: State, target: RegionId, detail: string, tone: 'good' | 'bad' | 'neutral' = 'neutral') =>
  addReport(state, { kind: 'battle', tone, icon: 'reportThreat', title: `Asedio de ${regionName(target)}`, detail, action: { page: 'map', value: target } })

registerSystem({
  key,
  order: 65,
  init: (): SiegeState => ({ active: [] }),
  validate: validateSieges,
  year: (state, ctx) => {
    const current = campaignSieges(state)
    if (!current.active.length) return { state, chronicle: [] }
    const result = advanceSieges({ ...ctx, state }, current, localArmy(state), worldOf(state))
    let next = withSlice(withSlice({ ...state, stock: result.stock }, 'army', result.army), key, result.slice)
    for (const siege of result.slice.active) {
      next = report(next, siege.target, `Año ${siege.elapsed} · víveres ${siege.supplies} % · brecha ${siege.breach} %.`, siege.supplies === 0 ? 'good' : 'neutral')
    }
    return { state: next, chronicle: result.lines, signals: result.slice.active.some(s => s.supplies === 0 && current.active.some(b => b.target === s.target && b.supplies > 0)) ? ['choice'] : [] }
  },
  onBattle: (state, outcome) => {
    const current = campaignSieges(state)
    const siege = siegeOf(current, outcome.region)
    if (!siege || outcome.kind !== 'attack' || (!outcome.won && outcome.force !== siege.force)) return state
    return withSlice(withSlice(state, 'army', releaseSiegeArmy(localArmy(state), siege)), key, without(current, siege.target))
  },
})

const fail = () => ({ toast: { message: 'El asedio ya no está disponible.', kind: 'error' as const } })
const sheet = (target: RegionId) => ({ page: 'siege', value: target })

registerPage({
  id: 'siege',
  title: () => 'Asedio',
  prefixes: ['siege-'],
  render: (state, value) => {
    const target = value as RegionId
    const request = attackRequest(state, target)
    if (!request) return '<p>No hay una plaza enemiga seleccionada.</p>'
    const current = campaignSieges(state)
    const siege = siegeOf(current, target)
    const army = localArmy(state)
    const force = siege && siegeForce(army, siege)
    if (siege && force) {
      const price = surrenderPrice(siege)
      return `<section class="battle"><h3>${regionName(target)} · Año ${siege.elapsed + 1}</h3>
        <p>Víveres <b>${siege.supplies} %</b> · brecha <b>${siege.breach} %</b></p>
        <p>Coste anual ${stockString(siegeCost(force, siege))}</p>
        <div class="button-row">${siegeMethods.map(method => btn(siegeLabels[method], 'siege-switch', `${target}:${method}`, siege.method === method ? 'primary' : 'quiet', method === 'mine' ? 'ram' : 'wall')).join('')}</div>
        <p>${portClosed(army, target) ? 'Puerto bloqueado. Consumen víveres un 40 % más rápido.' : 'Una patrulla naval junto a un puerto corta el socorro exterior.'}</p>
        ${price ? btn(`Negociar la rendición · ${num(price)} denarios`, 'siege-buy', target, 'quiet') : ''}
        <p>Socavar consume madera. Si hay una brecha, el asalto con escalas y arietes encuentra menos resistencia.</p>
        <div class="button-row">${btn('Asaltar la plaza', 'siege-assault', target, 'quiet', 'sword')}
          ${siege.supplies === 0 ? btn('Aceptar la rendición', 'siege-surrender', target, 'primary', 'pact') : ''}
          ${btn('Levantar el asedio', 'siege-abandon', target, 'quiet', 'back')}</div></section>`
    }
    const candidates = army.armies.filter(item => canBesiege(worldOf(state), item, target, current))
    return `<section class="battle"><h3>${regionName(target)}</h3><p>El cerco requiere al menos diez soldados en una región terrestre vecina.</p>
      ${candidates.map(item => btn(`${esc(item.name)} · ${countUnits(item.units)} efectivos`, 'siege-start', `${target}:${esc(item.id)}`, 'quiet', 'wall')).join('')}
      ${btn('Volver al mapa', 'map-open', target, 'quiet', 'map')}</section>`
  },
  click: (action, value, state, ui) => {
    const [targetValue, option] = value.split(':')
    const target = targetValue as RegionId
    if (!regionIds.includes(target)) return fail()
    const active = campaignSieges(state)
    const army = localArmy(state)
    const world = worldOf(state)
    if (action === 'siege-open') return { open: sheet(target) }
    if (action === 'siege-start') {
      const siegeRequest = attackRequest(state, target)
      if (!siegeRequest) return fail()
      const gate = openGate(state, ui, target, siegeRequest.enemy.faction, { page: 'siege', value: target })
      if (gate) return gate
      const start = startSiege(active, army, world, option, target)
      if (!start) return fail()
      const next = withSlice(withSlice(state, key, start.slice), 'army', start.army)
      return { state: report(next, target, 'El ejército romano establece el cerco.'), open: sheet(target) }
    }
    const siege = siegeOf(active, target)
    if (!siege || !siegeForce(army, siege)) return fail()
    if (action === 'siege-switch') {
      const method = siegeMethods.find(id => id === option)
      if (!method) return fail()
      return { state: withSlice(state, key, { active: active.active.map(s => s === siege ? { ...s, method } : s) }), open: sheet(target) }
    }
    const request = attackRequest(state, target)
    if (action === 'siege-assault' && request) {
      ui.view.battleRequest = { ...request, force: siege.force, walls: Math.ceil(3 * (1 - siege.breach / 100)),
        enemy: { ...request.enemy, strength: Math.round(request.enemy.strength * (0.53 + 0.47 * siege.supplies / 100)) } }
      return { open: { page: 'battle' } }
    }
    if (action === 'siege-abandon') {
      const next = withSlice(withSlice(state, key, without(active, target)), 'army', releaseSiegeArmy(army, siege))
      return { state: report(next, target, 'Roma levanta el asedio.'), open: { page: 'map', value: target } }
    }
    if ((action === 'siege-surrender' || action === 'siege-buy') && request) {
      if (action === 'siege-buy') {
        const price = surrenderPrice(siege)
        if (!price) return fail()
        if (state.stock.coins < price) return { toast: { message: 'Faltan denarios.', kind: 'error' } }
        state = { ...state, stock: { ...state.stock, coins: state.stock.coins - price } }
      } else if (!canAcceptSurrender(world, army, siege)) return fail()
      // La rendición no decide sola el destino de la plaza: se ofrecen las mismas salidas que tras una victoria.
      const ended = applyBattle(state, { ...request, force: siege.force, result: 'victory', won: true, settlement: 'ally' })
      const next = withSlice(ended, 'army', relocateForce(localArmy(ended), siege.force, target))
      return { state: report(next, target, 'La plaza se rinde. Decide su destino.', 'good'), open: { page: 'settle', value: target } }
    }
    return
  },
})
