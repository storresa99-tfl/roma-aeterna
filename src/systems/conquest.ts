// Conquista: qué hacer con una plaza vencida, guarnición de las ciudades sometidas y marcha hacia la frontera.
// Páginas: 'settle' (destino de la plaza y paso de guarnición). Acciones: `settle-*` y `garrison-*`.
import '../ui/conquest.css'
import { appianRoadBuilt } from '../data/map-sites'
import { landLinks } from '../data/regions'
import { resources } from '../data/rules'
import { conquestUi as cu, settlementText } from '../data/text-conquest'
import { regionName } from '../data/text-world'
import {
  addUnits, countUnits, detachment, formArmy, hasSupply, legacyTroops, marchEta, marchPath, maxSize, militaryPassage, splitForce,
  type ArmyState, type Force,
} from '../game/army'
import { storageCaps } from '../game/city'
import { adminCost, offensivesLeft, resistance, seasonLimit, wearinessHappiness, wearinessOf, expansionRules } from '../game/expansion'
import { regionIds, type Chronicle, type RegionId } from '../game/contracts'
import { isSettlementChoice, settlementPlan, type SettlementChoice } from '../game/settlement'
import { requiredGarrison, romanizationOf } from '../game/subjects'
import type { State } from '../game/types'
import { distance, heldRegions, queueSettlement, settleRegion, type WorldState } from '../game/world'
import { btn, breakdown, delta, line, num, stockString } from '../ui/format'
import { eraIndex, globalMods, registerPage, withSlice, type BattleRequest, type PageResult } from './registry'
import { garrisonShare, subjectFacts, syncSubjects } from './trade'
import { nominalFaction, sendForce, worldOf, WORLD } from './world'

const army = (state: State) => state.systems.army as ArmyState
const owned = (world: WorldState, id: RegionId) => world.regions[id]?.owner === 'rome'

// ── Destino de la plaza ───────────────────────────────────────────────────────
function news(state: State, lines: Chronicle[]): State {
  const world = worldOf(state)
  return withSlice(state, WORLD, { ...world, campaignNews: [...(world.campaignNews ?? []), ...lines] })
}
/** Pone en cola la decisión sobre una plaza vencida (lo llama el mundo al ganar un ataque y el asedio al rendirse). */
export function queueRegion(state: State, region: RegionId, via: 'battle' | 'siege', force?: string): State {
  return withSlice(state, WORLD, queueSettlement(worldOf(state), { region, year: state.year, via, force }))
}
export const isSettling = (state: State, region: RegionId) => !!worldOf(state).settling?.some(item => item.region === region)

/** Cobra el botín de una salida respetando los almacenes. */
function addStock(state: State, gain: Partial<Record<typeof resources[number], number>>): State {
  const caps = storageCaps(state)
  const stock = { ...state.stock }
  for (const r of resources) {
    const add = gain[r] ?? 0
    if (add > 0) stock[r] = Math.max(stock[r], Math.min(caps[r], stock[r] + add))
  }
  return { ...state, stock }
}

/** Aplica la salida elegida a una plaza en espera. `undefined` si ya no hay nada que decidir. */
export function applySettlement(state: State, region: RegionId, choice: SettlementChoice): State | undefined {
  const done = settleRegion(worldOf(state), region, choice, state.year, nominalFaction(region, state.year))
  if (!done) return undefined
  let next = withSlice(state, WORLD, done.world)
  next = addStock(next, done.plan.stock)
  next = { ...next, glory: next.glory + done.plan.glory, influence: Math.max(0, next.influence + done.plan.influence) }
  return news(next, [{ text: cu.done[choice](regionName(region)), tone: done.plan.held || choice === 'free' ? 'good' : 'neutral' }])
}
/** Lo que no se ha decidido al acabar el turno pasa a provincia. Lo llama el sistema `world` al empezar el año. */
export function autoSettle(state: State): { state: State; lines: Chronicle[] } {
  let next = state
  const lines: Chronicle[] = []
  for (const item of worldOf(state).settling ?? []) {
    const result = applySettlement(next, item.region, 'province')
    if (!result) continue
    next = withSlice(result, WORLD, { ...worldOf(result), campaignNews: worldOf(next).campaignNews })
    lines.push({ text: cu.auto(regionName(item.region)), tone: 'neutral' })
  }
  return { state: next, lines }
}

// ── Guarnición ────────────────────────────────────────────────────────────────
export function garrisonOf(state: State, region: RegionId) {
  const slice = syncSubjects(state)
  const facts = subjectFacts(state, slice)
  const g = facts.garrisons[region] ?? { required: 0, present: 0 }
  return { required: g.required, present: g.present, missing: Math.max(0, g.required - g.present) }
}
const largestAt = (slice: ArmyState, region: RegionId) =>
  slice.armies.filter(f => f.location === region && f.orders !== 'march' && f.orders !== 'siege').sort((a, b) => countUnits(b.units) - countUnits(a.units))[0]

/** Separa `n` soldados de un ejército que está en la región y los deja allí de guarnición. */
export function leaveGarrison(state: State, region: RegionId, n: number): { state: State; left: number } | { error: string } {
  if (!owned(worldOf(state), region)) return { error: cu.err.notYours }
  const slice = army(state)
  const src = largestAt(slice, region)
  if (!src) return { error: cu.err.noForce }
  if (n < 1 || countUnits(src.units) <= n) return { error: cu.err.tooFew }
  const split = splitForce(slice, src.id, detachment(src.units, n), `Guarnición de ${regionName(region)}`)
  if (!split.ok) return { error: cu.err.tooFew }
  return { state: withSlice(state, 'army', split.slice), left: n }
}
/** Forma un destacamento con la guarnición de Roma y lo manda a la región. */
export function sendGarrison(state: State, region: RegionId, n: number): { state: State; sent: number; years: number } | { error: string } {
  if (!owned(worldOf(state), region)) return { error: cu.err.notYours }
  const slice = army(state)
  const cap = maxSize('army', undefined, globalMods(state))
  const selection = detachment(slice.garrison, Math.min(n, cap))
  const sent = countUnits(selection)
  if (sent < 1 || sent < Math.min(n, cap) * 0.5) return { error: cu.err.noHome }
  const formed = formArmy(slice, `Guarnición de ${regionName(region)}`, selection, undefined, {}, globalMods(state))
  if (!formed.ok) return { error: cu.err.noHome }
  const staged = withSlice(state, 'army', formed.slice)
  const result = sendForce(staged, formed.id, region, false)
  if ('error' in result) return { error: cu.err.noRoute }
  return { state: result.state, sent, years: result.years }
}

// ── Marcha hacia la frontera ─────────────────────────────────────────────────
export type CampaignOption = {
  id: string
  name: string
  units: number
  location: RegionId
  /** Puede atacar ya: está en una región vecina del objetivo. */
  here: boolean
  /** Región fronteriza a la que hay que marchar si no está en la frontera. */
  staging?: RegionId
  years?: number
  rushed?: number
  supplied: boolean
  busy: boolean
}
const stagingFor = (state: State, force: Force, target: RegionId) => {
  const world = worldOf(state)
  const paved = appianRoadBuilt(state)
  let best: { region: RegionId; years: number; rushed: number; length: number } | undefined
  for (const region of landLinks[target]) {
    if (!owned(world, region)) continue
    const path = region === force.location ? [] : marchPath(force, region, world, false, militaryPassage(state))
    if (!path) continue
    const candidate = { region, length: path.length, years: marchEta(force, path, false, paved), rushed: marchEta(force, path, true, paved) }
    if (!best || candidate.years < best.years || (candidate.years === best.years && candidate.length < best.length)) best = candidate
  }
  return best
}
const adjacent = (from: RegionId, target: RegionId) => from !== target && distance(from, target) === 1

/** Fuerzas terrestres que pueden atacar la región: las de la frontera, y las que tienen que marchar antes. */
export function landOptions(state: State, request: BattleRequest) {
  const slice = army(state)
  const target = request.region
  const forces: CampaignOption[] = slice.armies.filter(f => countUnits(f.units) > 0).map(f => {
    const busy = f.orders === 'march' || f.orders === 'siege'
    const here = !busy && adjacent(f.location, target)
    const stage = here || busy ? undefined : stagingFor(state, f, target)
    return { id: f.id, name: f.name, units: countUnits(f.units), location: f.location, here, busy, supplied: hasSupply(worldOf(state), f.location, false, militaryPassage(state)),
      ...(stage ? { staging: stage.region, years: stage.years, rushed: stage.rushed } : {}) }
  })
  const pool = addUnits(slice.garrison, legacyTroops(state.warriors, state.cavalry, state.garrison))
  const cap = maxSize('army', undefined, globalMods(state))
  const home = countUnits(pool)
  const detach = detachment(slice.garrison, cap)
  const pseudo: Force = { id: 'garrison', name: '', units: detach, morale: 60, location: 'roma', orders: 'stay', campaignYears: 0 }
  const stage = adjacent('roma', target) ? undefined : stagingFor(state, pseudo, target)
  return {
    forces,
    garrison: {
      here: adjacent('roma', target), available: Math.min(home, cap), cap, detach: countUnits(detach),
      ...(stage ? { staging: stage.region, years: stage.years, rushed: stage.rushed } : {}),
    },
    hasBorder: landLinks[target].some(id => owned(worldOf(state), id)),
  }
}

/** Manda a un ejército (o a un destacamento de la guarnición) a la plaza fronteriza más cercana al objetivo. */
export function marchToBorder(state: State, id: string, target: RegionId, forced: boolean): { state: State; message: string; staging: RegionId } | { error: string } {
  const slice = army(state)
  if (id === 'garrison') {
    const cap = maxSize('army', undefined, globalMods(state))
    const selection = detachment(slice.garrison, cap)
    if (!countUnits(selection)) return { error: cu.err.noHome }
    const pseudo: Force = { id: 'garrison', name: '', units: selection, morale: 60, location: 'roma', orders: 'stay', campaignYears: 0 }
    const stage = stagingFor(state, pseudo, target)
    if (!stage) return { error: cu.march.noBorder(regionName(target)) }
    const formed = formArmy(slice, `Expedición a ${regionName(target)}`, selection, undefined, {}, globalMods(state))
    if (!formed.ok) return { error: cu.err.noHome }
    const sent = sendForce(withSlice(state, 'army', formed.slice), formed.id, stage.region, forced)
    if ('error' in sent) return { error: sent.error }
    return { state: sent.state, staging: stage.region, message: cu.march.detachMarch(countUnits(selection), regionName(stage.region), sent.years) }
  }
  const force = slice.armies.find(f => f.id === id)
  if (!force) return { error: cu.err.noForce }
  if (force.orders === 'march') return { error: cu.march.busy }
  const stage = stagingFor(state, force, target)
  if (!stage) return { error: cu.march.noBorder(regionName(target)) }
  if (stage.region === force.location) return { error: cu.march.tooFar(regionName(target)) }
  const sent = sendForce(state, id, stage.region, forced)
  if ('error' in sent) return { error: sent.error }
  return { state: sent.state, staging: stage.region, message: cu.march.sent(sent.name, regionName(stage.region), sent.years) }
}

/** Dónde abrir el mapa tras una batalla de ataque: si hay una plaza por decidir, su hoja de destino. */
export const afterAttack = (state: State, region: RegionId): { open: { page: string; value: string } } =>
  ({ open: isSettling(state, region) ? { page: 'settle', value: region } : { page: 'map', value: region } })

// ── Páginas ───────────────────────────────────────────────────────────────────
type Settled = { region: RegionId }
const garrisonBlock = (state: State, region: RegionId) => {
  const g = garrisonOf(state, region)
  const slice = army(state)
  const local = largestAt(slice, region)
  const stationed = slice.armies.filter(f => f.location === region).reduce((n, f) => n + countUnits(f.units), 0)
  const cap = maxSize('army', undefined, globalMods(state))
  const presets = [...new Set([Math.max(1, g.missing), Math.max(1, g.missing) * 2, 50])].filter(n => n <= cap)
  const leaveMax = local ? countUnits(local.units) - 1 : 0
  const homeMax = countUnits(slice.garrison)
  const buttons = presets.flatMap(n => [
    n <= leaveMax ? btn(cu.leave(n), 'garrison-leave', `${region}/${n}`, g.missing > 0 && n === presets[0] ? 'primary' : 'quiet', 'shield') : '',
    n <= homeMax ? btn(cu.send(n), 'garrison-send', `${region}/${n}`, 'quiet', 'army') : '',
  ]).join('')
  return `<h4>${cu.garrisonTitle}</h4>
    ${breakdown([line(cu.garrisonTitle, `<span class="${g.missing > 0 ? 'loss' : ''}">${cu.garrisonStatus(g.present, g.required)}</span>`)])}
    <p class="${g.missing > 0 ? 'blocked' : 'notice'}">${g.missing > 0 ? cu.garrisonShort(regionName(region), g.missing) : cu.garrisonOk}</p>
    <p class="hint">En la plaza: ${stationed}. Apoyo de otras regiones, Roma y la milicia local: ${Math.max(0, g.present - stationed)}. Separar un destacamento no cambia el total hasta que se marche el resto del ejército.</p>
    <div class="settle-buttons">${buttons}</div>`
}
const choiceCard = (state: State, region: RegionId, choice: SettlementChoice) => {
  const world = worldOf(state)
  const strength = world.regions[region].strength
  const plan = settlementPlan(choice, strength)
  const text = settlementText[choice]
  const details: string[] = []
  if (plan.held && plan.status) {
    const city = { region, status: plan.status, loyalty: plan.startLoyalty ?? 0, years: 0, tribute: 1 as const, colonists: 0 }
    const need = requiredGarrison(strength, city.status, romanizationOf(city), garrisonShare)
    details.push(cu.need(need), `Lealtad inicial ${num(city.loyalty)}/100`,
      `Administración: ${num(adminCost(region, heldRegions(world).length))} denarios/año`)
  } else {
    details.push(cu.free, `Capacidad militar restante: ${num(plan.strengthFactor * 100)} %`)
  }
  if (plan.truceYears) {
    const owner = world.regions[region].owner
    const hasOpponent = owner !== 'free' || nominalFaction(region, state.year)
    details.push(hasOpponent ? `Tregua de ${num(plan.truceYears)} años` : 'Sin potencia con quien firmar una tregua')
  }
  if (plan.glory) details.push(`Gloria ${delta(plan.glory)}`)
  if (plan.influence) details.push(`Influencia ${delta(Math.max(-state.influence, plan.influence))}`)
  if (Object.keys(plan.stock).length) {
    const receipt = addStock(state, plan.stock).stock
    const fits = Object.fromEntries(resources.filter(r => receipt[r] > state.stock[r]).map(r => [r, receipt[r] - state.stock[r]]))
    details.push(Object.keys(fits).length ? `Botín que cabe: ${stockString(fits)}` : 'Almacenes llenos para el botín')
  }
  return `<div class="settle-option">${btn(text.title, 'settle-choose', `${region}/${choice}`, choice === 'province' ? 'primary' : 'quiet', text.icon as never)}
    <p class="settle-effect">${text.effect}</p><p class="settle-meta">${details.join(' · ')}</p></div>`
}

registerPage({
  id: 'settle',
  title: (state, value) => isSettling(state, value as RegionId) ? cu.settleTitle(regionName(value as RegionId)) : cu.garrisonTitle,
  prefixes: ['settle-', 'garrison-'],
  render: (state, value, ui) => {
    const region = value as RegionId
    if (!regionIds.includes(region)) return `<p>${cu.err.gone}</p>`
    const item = worldOf(state).settling?.find(s => s.region === region)
    if (item) return `<article class="settle"><p class="map-kicker">${regionName(region)}</p>
      <p>${item.via === 'siege' ? cu.settleSiege : cu.settleLead}</p>
      <section class="settle-group"><h4>Ocupar la plaza</h4>
        ${(['province', 'sack', 'ally'] as const).map(choice => choiceCard(state, region, choice)).join('')}</section>
      <section class="settle-group"><h4>Retirarse de la plaza</h4>
        ${(['client', 'hostages', 'free', 'raze'] as const).map(choice => choiceCard(state, region, choice)).join('')}</section></article>`
    if (owned(worldOf(state), region)) {
      const settled = ui.view.settled as Settled | undefined
      return `<article class="settle"><p class="map-kicker">${regionName(region)}</p>
        ${settled?.region === region ? `<p class="notice">${cu.done.province(regionName(region))}</p>` : ''}
        ${garrisonBlock(state, region)}
        <div class="button-row">${btn(cu.openProvinces, 'garrison-provinces', '', 'quiet', 'provinces')}${btn(cu.keepGoing, 'garrison-done', region, 'primary', 'map')}</div></article>`
    }
    return `<p>${cu.err.gone}</p>`
  },
  click: (action, value, state, ui): PageResult | undefined => {
    const [rawRegion, rest = ''] = value.split('/')
    const region = rawRegion as RegionId
    if (action === 'garrison-provinces') return { open: { page: 'provinces' } }
    if (action === 'garrison-done') return { open: { page: 'map', value: region } }
    if (!regionIds.includes(region)) return { toast: { message: cu.err.gone, kind: 'error' } }
    if (action === 'settle-garrison') { ui.view.settled = undefined; return { open: { page: 'settle', value: region } } }
    if (action === 'settle-choose') {
      if (!isSettlementChoice(rest)) return undefined
      const next = applySettlement(state, region, rest)
      if (!next) return { toast: { message: cu.err.gone, kind: 'error' }, open: { page: 'map', value: region } }
      if (owned(worldOf(next), region)) {
        ui.view.settled = { region } satisfies Settled
        return { state: next, toast: { message: cu.done[rest](regionName(region)), kind: 'ok' }, open: { page: 'settle', value: region } }
      }
      return { state: next, toast: { message: cu.done[rest](regionName(region)), kind: 'ok' }, open: { page: 'map', value: region } }
    }
    const n = Number(rest)
    if (!Number.isInteger(n) || n < 1) return undefined
    if (action === 'garrison-leave') {
      const r = leaveGarrison(state, region, n)
      return 'error' in r ? { toast: { message: r.error, kind: 'error' } } : { state: r.state, toast: { message: cu.leftMsg(r.left, regionName(region)), kind: 'ok' } }
    }
    if (action === 'garrison-send') {
      const r = sendGarrison(state, region, n)
      return 'error' in r ? { toast: { message: r.error, kind: 'error' } } : { state: r.state, toast: { message: cu.sentMsg(r.sent, regionName(region), r.years), kind: 'ok' } }
    }
    return undefined
  },
})

/** ¿Se puede abrir otra ofensiva este año? (estación de campaña). Devuelve el aviso si no. */
import {run as campaignRun} from "../game/timeline"
export function seasonBlock(state: State): string | undefined {
  const until=campaignRun(state).busyUntil
  if(until && state.year<until)return "Reorganización tras la campaña. Próxima ofensiva en "+Math.abs(until)+(until<0?" a. C.":" d. C.")
  return offensivesLeft(worldOf(state), state.year, eraIndex(state.year)) > 0 ? undefined : cu.pace.season(seasonLimit(eraIndex(state.year)))
}
/** Avisos de ritmo para la hoja de ataque: estación, cansancio de guerra y resistencia. */
export function paceNotes(state: State, request: BattleRequest): string {
  const world = worldOf(state)
  const out: string[] = []
  const block = seasonBlock(state)
  if (block) out.push(`<p class="blocked">${block}</p>`)
  const w = wearinessOf(world)
  if (w >= expansionRules.weariness.warnAt) out.push(`<p class="settle-meta loss">${cu.pace.weary(w, wearinessHappiness(w))}</p>`)
  const st = world.regions[request.region]
  if (st && request.kind === 'attack') {
    const faction = st.owner === 'free' || st.owner === 'rome' ? undefined : st.owner
    const total = resistance(request.region, state.year, faction, heldRegions(world).length).total
    if (total >= 1.15) out.push(`<p class="settle-meta">${cu.pace.resist(Math.round((total - 1) * 100))}</p>`)
  }
  return out.join('')
}

/** HTML de «Elegir fuerza de ataque» para una campaña terrestre: ataca quien está en la frontera, el resto marcha primero. */
export function landForceHtml(state: State, request: BattleRequest, preferred?: string) {
  const o = landOptions(state, request)
  const region = regionName(request.region)
  const rows: string[] = []
  for (const f of o.forces) {
    const label = `${f.name} · ${f.units} efectivos · ${regionName(f.location)}`
    if (f.here) rows.push(btn(label, 'campaign-send', f.id, f.id === preferred ? 'primary' : 'quiet', 'army'))
    else if (f.busy) rows.push(`<p class="settle-meta">${label} · ${cu.march.busy}</p>`)
    else if (f.staging) rows.push(`<div class="settle-option"><p class="settle-meta">${label}${f.supplied ? '' : ` · ${cu.march.unsupplied}`}</p>
      ${btn(cu.march.go(regionName(f.staging), f.years ?? 0), 'campaign-march', `${f.id}:0`, 'quiet', 'footprint')}
      ${btn(cu.march.rush(f.rushed ?? 0), 'campaign-march', `${f.id}:1`, 'quiet', 'fast')}</div>`)
  }
  const g = o.garrison
  if (g.available > 0) {
    if (g.here) rows.push(btn(cu.march.detach(g.available, g.cap), 'campaign-send', 'garrison', 'quiet', 'wall'))
    else if (g.staging) rows.push(`<div class="settle-option"><p class="settle-meta">${cu.march.detach(g.detach, g.cap)}</p>
      ${btn(cu.march.go(regionName(g.staging), g.years ?? 0), 'campaign-march', 'garrison:0', 'quiet', 'footprint')}
      ${btn(cu.march.rush(g.rushed ?? 0), 'campaign-march', 'garrison:1', 'quiet', 'fast')}</div>`)
  }
  const note = o.hasBorder ? `<p class="settle-meta">${cu.march.lead(region)}</p>` : `<p class="blocked">${cu.march.noBorder(region)}</p>`
  return { html: `${note}${rows.join('')}`, siege: o.forces.some(f => f.here) }
}
/** ¿Puede atacar ya esta fuerza (o el destacamento de la guarnición)? */
export function canAttackNow(state: State, request: BattleRequest, id: string) {
  const o = landOptions(state, request)
  return id === 'garrison' ? o.garrison.here && o.garrison.available > 0 : o.forces.some(f => f.id === id && f.here)
}
