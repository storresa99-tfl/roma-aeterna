import {esc} from './art/ornaments'
import { veteranNames, veteranRank, experienceMax } from '../game/experience'
// Panel del ejército y la flota (HTML en cadenas, como panels.ts). Acciones con prefijo `army-`.
import { regionName } from '../data/text-world'
import type { Era, Mods } from '../game/contracts'
import { armyUi, categoryText, errorText, orderText, unitText } from '../data/text-army'
import { retrainCost, units, type UnitData } from '../data/units'
import type { Stock } from '../data/rules'
import { eraText, resourceText, t } from '../data/text'
import { armyTechAliases, type TechId } from '../data/techs'
import { numFixed } from '../data/numbers'
import { techText } from '../data/text-research'
import {
  armyPower, assignGeneral, availableUnits, canAfford, countUnits, disband, dissolveForce, formArmy, formFleet, legacyTroops, marchSupply, maxSize, mergeForces, orderForce, population,
  recruit, retrain, selectionCost, splitForce, trainingSchedule, trainingTime, trainingSite, unitLock, upkeep, type ArmyState, type Caps, type Force, type Generals, type Orders, type Units,
} from '../game/army'
import { eras, rules } from '../data/rules'
import { soldierUpkeep } from '../game/year'
import { heroById } from '../data/heroes'
import { generalMod } from '../game/combat'
import { btn, num, stockString } from './format'
import { painted, unitArt } from './art'

import { equipment, equipmentCost, equipmentIds, type EquipmentId } from '../data/armory'
import { equipmentFor, equipmentStatus, type ArmoryFacts } from '../game/armory'
import { icon, unitMark, type Icon } from './icons'

export type ArmyTab = 'garrison' | 'recruit' | 'armies' | 'fleets'
/** Estado de la interfaz (lo guarda el motor de pantallas; no va en la partida). Claves de `steps`: `r:unidad`, `g:unidad`, `s:unidad`. */
export type ArmyView = { tab: ArmyTab; selected?: string; steps: Record<string, number> }
/** `militia`: la milicia inicial de Roma (state.warriors, state.cavalry, state.garrison), que vive fuera del sistema de ejército. */
export type Militia = { warriors: number; cavalry: number; garrison: number }
export type ArmyEnv = { era: Era; caps: Caps; stock: Partial<Stock>; mods: Mods; generals: Generals; militia?: Militia; armory?: ArmoryFacts; arrival?: (force: Force, fleet: boolean) => number | undefined }
export type ArmyActionResult = {
  slice: ArmyState
  view: ArmyView
  /** Recursos que el motor debe cobrar. */
  spend?: Partial<Stock>
  /** Habitantes que vuelven a la población (licenciar). */
  released?: number
  message?: string
  error?: string
}
export const initialArmyView = (): ArmyView => ({ tab: 'garrison', steps: {} })

const svg = (d: string) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`
const unitIcons = {
  infantry: svg('<path d="M12 3 4 6v6c0 4.5 3.4 7.6 8 9 4.6-1.4 8-4.5 8-9V6l-8-3Zm0 4v11"/>'),
  cavalry: svg('<path d="M4 20c0-5 1-8 4-10l2-4 3 2 4-1 2 3-3 2-1 3v5M8 14l-2 6m8-5 1 5"/>'),
  ranged: svg('<path d="M5 4c9 2 12 8 14 16M5 4c-1 5 2 10 5 13m9 3-5-1m5 1-1-5M3 21 16 8"/>'),
  siege: svg('<path d="M3 20h18M6 20a3 3 0 1 1 6 0m2 0a3 3 0 1 1 6 0M5 17V8l6-4 3 4-5 9"/>'),
  naval: svg('<path d="M3 15h18l-3 5H6l-3-5Zm9 0V3m0 2 6 6h-6M12 3 6 9h6"/>'),
}
const stat = (label: string, value: string | number) => `<span class="stat-chip"><small>${label}</small><b>${typeof value === 'number' ? num(value) : value}</b></span>`
const clampN = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n))
const stepOf = (view: ArmyView, key: string) => view.steps[key] ?? (key.startsWith('r:') ? 1 : 0)
const name = (id: string) => unitText[id]?.[0] ?? id
const upkeepString = (u: Units, mods: Mods) => {
  const s = upkeep({ version: 1, garrison: u, armies: [], fleets: [], queue: [], nextId: 1 }, mods)
  return stockString({ wheat: s.wheat, coins: s.coins })
}
const stepper = (key: string, value: number, max: number) => `<div class="stepper" role="group" aria-label="${armyUi.size}">
  <button type="button" data-action="army-step" data-value="${key}:-10" aria-label="${armyUi.less} 10" ${value <= 0 ? 'disabled' : ''}>−10</button>
  <button type="button" data-action="army-step" data-value="${key}:-1" aria-label="${armyUi.less}" ${value <= 0 ? 'disabled' : ''}>−</button>
  <output>${num(value)}</output>
  <button type="button" data-action="army-step" data-value="${key}:1" aria-label="${armyUi.more}" ${value >= max ? 'disabled' : ''}>+</button>
  <button type="button" data-action="army-step" data-value="${key}:10" aria-label="${armyUi.more} 10" ${value >= max ? 'disabled' : ''}>+10</button></div>`
const moraleLabel = (m: number) => armyUi.moraleBands[m < 25 ? 0 : m < 50 ? 1 : m < 75 ? 2 : 3]
const moraleBar = (m: number) => `<div class="morale-line"><span>${armyUi.morale} · ${moraleLabel(m)}</span><progress value="${m}" max="100" class="morale-bar" data-level="${m < 25 ? 0 : m < 50 ? 1 : m < 75 ? 2 : 3}"></progress><b>${num(m)}</b></div>`

const militiaTotal = (m?: Militia) => m ? Math.max(0, m.warriors) + Math.max(0, m.cavalry) + Math.max(0, m.garrison) : 0
function summary(slice: ArmyState, mods: Mods, year: number, militia?: Militia) {
  const all = [slice.garrison, ...slice.armies.map(a => a.units), ...slice.fleets.map(f => f.units)]
  if (militia) all.push(legacyTroops(militia.warriors, militia.cavalry, militia.garrison))
  const total = all.reduce((s, u) => s + countUnits(u), 0)
  const merged: Units = {}
  for (const u of all) for (const [id, n] of Object.entries(u)) merged[id] = (merged[id] ?? 0) + n
  const up = upkeep(slice, mods)
  const soldiers = population(slice) + militiaTotal(militia)
  const k = Math.max(0, 1 + (mods.upkeep ?? 0))
  const coins = up.coins + Math.round(soldiers * soldierUpkeep(year) * k)
  return `<div class="army-summary">${stat(armyUi.total, total)}${stat(armyUi.power, armyPower(merged, mods))}${stat(armyUi.people, soldiers)}
    <span class="stat-chip wide"><small>${armyUi.upkeep}</small><span class="costs">${stockString({ wheat: up.wheat + Math.ceil(soldiers * rules.grainPerSoldier), coins })}</span></span></div>`
}
/** Bloque «Milicia de Roma»: los guerreros y jinetes con que se funda la ciudad (no se migran: solo se muestran). */
function militiaBlock(militia: Militia | undefined) {
  if (!militiaTotal(militia)) return ''
  const rows: [string, number, 'infantry' | 'cavalry', string][] = [
    ['curiaWarrior', militia!.warriors, 'infantry', armyUi.militiaWarriors],
    ['celeres', militia!.cavalry, 'cavalry', armyUi.militiaCavalry],
    ['curiaWarrior', militia!.garrison, 'infantry', armyUi.militiaGarrison],
  ]
  return `<section class="militia"><h3>${armyUi.militia}</h3><p class="hint">${armyUi.militiaNote}</p>
    <div class="unit-list">${rows.filter(([, n]) => n > 0).map(([id, n, category, label]) => `<article class="card militia-row">
      <div class="art-frame">${unitArt(category, 0)}</div>
      <div class="militia-info"><h4>${label}</h4><b class="militia-count">${num(n)}</b>
        <span class="unit-stats">${stat(armyUi.attack, units[id].attack)}${stat(armyUi.defense, units[id].defense)}${stat(armyUi.life, units[id].hp)}</span></div></article>`).join('')}</div></section>`
}
const veteran = (xp: number) => `<span class="veteran-badge">${icon('training')} ${veteranNames[veteranRank(xp)]} <progress max="${experienceMax}" value="${xp}" aria-label="Experiencia"></progress> <b>${num(xp)}</b></span>`
const unitStats = (u: UnitData) => `<span class="unit-stats">${stat(armyUi.attack, u.attack)}${stat(armyUi.defense, u.defense)}${stat(armyUi.life, u.hp)}${stat('Moral', u.morale)}${stat('Marcha', u.speed)}</span>`

const militaryBuildingText: Record<string, string> = {
  smithy: 'Herrería', port: 'Puerto',
  barracks: 'Cuartel', stables: 'Cuadras', range: 'Campo de tiro', siegeWorkshop: 'Taller de asedio', shipyard: 'Puerto',
}
function unitLockText(unit: UnitData, env: ArmyEnv) {
  switch (unitLock(unit, env.caps)) {
    case 'era': return `Disponible desde ${unit.from === undefined ? eraText[unit.era] : t.monthless(unit.from)}.`
    case 'tech': {
      const tech = unit.tech ? armyTechAliases[unit.tech] ?? unit.tech : ''
      return `${errorText.tech}${techText[tech as TechId] ? `: ${techText[tech as TechId][0]}` : ''}`
    }
    case 'building': return `${armyUi.needs} ${militaryBuildingText[unit.building.id]} ${armyUi.level} ${num(unit.building.level)}`
    default: return ''
  }
}

function garrisonTab(slice: ArmyState, view: ArmyView, env: ArmyEnv) {
  const entries = Object.entries(slice.garrison)
  const land = entries.some(([id]) => units[id].category !== 'naval')
  const sea = entries.some(([id]) => units[id].category === 'naval')
  const chosen = entries.filter(([id]) => stepOf(view, `g:${id}`) > 0)
  const rows = entries.map(([id, n]) => {
    const u = units[id]
    const v = clampN(stepOf(view, `g:${id}`), 0, n)
    const base = retrainCost(id, Math.max(1, v))
    const up = base ? Object.fromEntries(Object.entries(base).map(([key, amount]) =>
      [key, Math.ceil(amount * Math.max(0, 1 + (env.mods.recruitCost ?? 0)))])) as Partial<Stock> : undefined
    const blocked = u.upgradesTo ? unitLockText(units[u.upgradesTo], env) || (up && !canAfford(env.stock, up) ? errorText.stock : '') : ''
    return `<article class="card unit-row"><div class="unit-head"><span class="badge-icon">${unitMark(u.id)}</span>
      <div><h3>${name(id)}</h3><p>${categoryText[u.category]} · ${num(n)}</p></div></div>
      ${veteran(slice.garrisonExperience?.[id] ?? 0)}
      ${stepper(`g:${id}`, v, n)}
      <div class="button-row">
        ${u.upgradesTo ? `<button data-action="army-retrain" data-value="${id}" class="quiet" ${blocked || !v ? 'disabled' : ''}>
          ${armyUi.retrain} → ${name(u.upgradesTo)}</button>` : ''}
        ${btn(armyUi.disband, 'army-disband', id, 'quiet danger')}
      </div>
      ${u.upgradesTo && up ? `<p class="hint">${armyUi.cost}: <span class="costs">${stockString(up, env.stock)}</span></p>` : ''}
      ${blocked ? `<p class="blocked">${blocked}</p>` : ''}</article>`
  })
  return `${militiaBlock(env.militia)}<section><h3>${armyUi.garrison}</h3>${rows.length ? `<div class="unit-list">${rows.join('')}</div>` : `<p class="empty">${militiaTotal(env.militia)?'Solo está disponible la milicia. Aún no hay tropas profesionales.':armyUi.noUnits}</p>`}
    <div class="button-row form-row">
      ${land ? btn(armyUi.form, 'army-form', 'army', 'primary') : ''}
      ${sea ? btn(armyUi.formFleet, 'army-form', 'fleet', 'primary') : ''}
    </div>
    ${chosen.length ? `<p class="hint">${chosen.map(([id]) => `${num(view.steps[`g:${id}`])} × ${name(id)}`).join(' · ')}</p>` : ''}
    ${queueList(slice)}</section>`
}
function queueList(slice: ArmyState) {
  if (!slice.queue.length) return ''
  return `<h3>${armyUi.queue}</h3><ul class="queue">${trainingSchedule(slice.queue).map(q => `<li><span>${militaryBuildingText[q.site]} · ${num(q.count)} × ${name(q.unit)} ${q.paid ? stockString(q.paid) : ''}</span><span>${armyUi.years(q.eta)}</span></li>`).join('')}</ul>`
}
const equipmentIcons = {
  heavyPilum: 'pilum', hispanicGladius: 'sword', chainmail: 'mail', segmentedArmor: 'lorica',
  reinforcedScutum: 'scutum', evocati: 'training', legionEagle: 'eagle',
} satisfies Record<EquipmentId, Icon>
const equipmentLabels = { 'attack.infantry': 'ataque de infantería', defense: 'defensa', morale: 'moral' } as const
function equipmentPanel(slice: ArmyState, facts: ArmoryFacts) {
  if (!equipmentIds.some(id => equipment[id].era <= facts.era)) return ''
  return `<details class="army-armory"><summary>Equipo de la Herrería</summary>
    <ul class="queue">${equipmentIds.filter(id => equipment[id].era <= facts.era).map(id => {
      const item = equipment[id]
      const status = equipmentStatus(id, slice.equipment ?? [], facts)
      const labels = { built: 'Instalado', era: 'Época posterior', smithy: `Herrería ${item.smithy}`, academy: `Academia · ${techText[item.tech][0]}`, stock: 'Recursos insuficientes' }
      const bonus = Object.entries(item.mods).map(([key, n]) => `+${key === 'morale' ? n : Math.round(n * 100) + ' %'} ${equipmentLabels[key as keyof typeof equipmentLabels]}`).join(', ')
      return `<li><div><b>${icon(equipmentIcons[id])}${item.title}</b><small>${bonus}</small></div>
        <div>${status !== 'built' ? stockString(equipmentCost(id)) : ''}${status === 'ready'
          ? btn('Instalar', 'army-forge', id, 'quiet') : `<small>${labels[status]}</small>`}</div></li>`
    }).join('')}</ul></details>`
}

function recruitTab(slice: ArmyState, view: ArmyView, env: ArmyEnv) {
  const open = availableUnits(env.caps)
  const openIds = new Set(open.map(u => u.id))
  const locked = Object.values(units).filter(u => !u.enemyOnly && !openIds.has(u.id) && u.era <= env.era + 1 && unitLock(u, env.caps) && !superseded(u, env.caps))
  const card = (u: UnitData) => {
    const n = Math.max(1, stepOf(view, `r:${u.id}`))
    const cost = selectionCost({ [u.id]: n }, env.mods)
    const afford = canAfford(env.stock, cost)
    return `<article class="card unit-row"><div class="unit-head"><span class="badge-icon">${unitMark(u.id)}</span>
      <div><h3>${name(u.id)}</h3><p>${militaryBuildingText[trainingSite(u.id)]} · ${unitText[u.id]?.[1] ?? ''}</p></div></div>
      <div class="art-frame">${painted(`units/unit-${u.id}`, name(u.id)) ?? unitArt(u.category, u.era)}</div>
      ${unitStats(u)}
      ${equipmentFor(u.category, slice.equipment ?? []).map(id => `<span class="chip">${icon(equipmentIcons[id])}${equipment[id].title}</span>`).join('')}
      <p class="hint">${armyUi.cost} × ${num(n)}: <span class="costs">${stockString(cost,env.stock)}</span></p>
      <p class="hint">${armyUi.upkeep}: <span class="costs">${upkeepString({ [u.id]: n }, env.mods)}</span></p>
      ${stepper(`r:${u.id}`, n, 999)}
      ${afford ? '' : `<p class="blocked">${errorText.stock} Falta ${(Object.keys(cost) as (keyof Stock)[]).filter(k=>(cost[k]??0)>(env.stock[k]??0)).map(k=>num((cost[k]??0)-(env.stock[k]??0))+' de '+resourceText[k].toLowerCase()).join(', ')}.</p>`}
      ${btn(`${armyUi.train} ${num(n)} · ${armyUi.years(trainingTime(u.id))}`, 'army-recruit', u.id, 'primary').replace('<button ',afford?'<button ':'<button disabled ')}</article>`
  }
  return `<section><h3>${armyUi.recruit}</h3><div class="unit-list">${open.map(card).join('') || `<p class="empty">${armyUi.noUnits}</p>`}</div>
    ${locked.length ? `<details class="locked"><summary>${armyUi.locked} (${locked.length})</summary><ul class="queue">${locked.map(u =>
      `<li><span>${name(u.id)}</span><span class="blocked">${unitLockText(u, env)}</span></li>`).join('')}</ul></details>` : ''}
    ${queueList(slice)}${env.armory ? equipmentPanel(slice, env.armory) : ''}</section>`
}
const superseded = (u: UnitData, caps: Caps) => {
  let next = u.upgradesTo
  while (next) { if (!unitLock(units[next], caps)) return true; next = units[next].upgradesTo }
  return false
}

function forceCard(slice: ArmyState, f: Force, kind: 'army' | 'fleet', view: ArmyView, env: ArmyEnv) {
  const g = f.general ? env.generals[f.general] : undefined
  const size = countUnits(f.units)
  const max = maxSize(kind, g?.level, env.mods)
  const itinerary = f.orders === 'march' && f.target ? regionName(f.target) : undefined
  const arrival = itinerary ? env.arrival?.(f, kind === 'fleet') : undefined
  const open = view.selected === f.id
  const head = `<button type="button" class="force-head" data-action="army-select" data-value="${f.id}" aria-expanded="${open}">
    <span class="badge-icon">${unitIcons[kind === 'fleet' ? 'naval' : 'infantry']}</span>
    <span class="force-title"><strong>${esc(f.name)}</strong><small>${armyUi.size} ${num(size)} / ${num(max)} · ${f.forced && itinerary ? 'Marcha forzada' : orderText[f.orders]}${itinerary ? ` hacia ${itinerary}${arrival ? ` · ${t.monthless(arrival)}` : ''}` : ''}</small></span></button>`
  const body = open ? `<div class="force-body">
    ${moraleBar(f.morale)}
    ${itinerary ? `<p>Abastecimiento adicional por año: ${stockString(marchSupply(f, env.mods))}</p>` : ''}
    ${btn('Elegir destino de campaña', 'army-campaign', f.id, 'primary', 'pin')}
    <p>${armyUi.general}: <strong>${g ? (g.name ?? g.id) : f.general ? heroById[f.general]?.name ?? f.general : armyUi.noGeneral}</strong> · ${armyUi.location}: ${regionName(f.location)}</p>
    <p>${armyUi.power}: <strong>${num(Math.round(armyPower(f.units, env.mods) * generalMod({ units: f.units, morale: f.morale, general: g }, true)))}</strong> <small>${g ? `×${numFixed(generalMod({ units: f.units, morale: f.morale, general: g }, true), 2)}` : armyUi.noGeneral}</small></p>
    <ul class="queue">${Object.entries(f.units).map(([id, n]) => `<li><span class="force-unit">${unitMark(id)} ${name(id)}${veteran(f.experience?.[id] ?? 0)}</span><span>${num(n)}</span></li>`).join('')}</ul>
    <h4>${armyUi.assign}</h4>
    <div class="button-row chips">${[btn(armyUi.none, 'army-general', `${f.id}:none`, `quiet ${f.general ? '' : 'on'}`),
      ...Object.values(env.generals).map(h => btn(h.name ?? h.id, 'army-general', `${f.id}:${h.id}`, `quiet ${f.general === h.id ? 'on' : ''}`))].join('')}</div>
    <h4>${armyUi.split}</h4>
    ${Object.entries(f.units).map(([id, n]) => `<div class="split-row"><span>${name(id)}</span>${stepper(`s:${id}`, clampN(stepOf(view, `s:${id}`), 0, n), n)}</div>`).join('')}
    <div class="button-row">${btn(armyUi.split, 'army-split', f.id, 'quiet')}
      ${f.orders === 'stay' ? btn(orderText.patrol, 'army-order', `${f.id}:patrol`, 'quiet') : btn(orderText.stay, 'army-order', `${f.id}:stay`, 'quiet')}
      ${f.location === 'roma' ? btn(armyUi.dissolve, 'army-dissolve', f.id, 'quiet danger') : ''}</div>
    ${(kind === 'army' ? slice.armies : slice.fleets).filter(o => o.id !== f.id && o.location === f.location).map(o => btn(`${armyUi.merge} ${esc(o.name)}`, 'army-merge', `${f.id}:${o.id}`, 'quiet')).join('')}
  </div>` : ''
  return `<article class="card force">${head}${open ? '' : moraleBar(f.morale)}${body}</article>`
}
const forcesTab = (slice: ArmyState, kind: 'army' | 'fleet', view: ArmyView, env: ArmyEnv) => {
  const list = kind === 'army' ? slice.armies : slice.fleets
  return `<section><h3>${kind === 'army' ? armyUi.armies : armyUi.fleets}</h3>${list.length ? `<div class="unit-list">${list.map(f => forceCard(slice, f, kind, view, env)).join('')}</div>` :
    `<p class="empty">${kind === 'army' ? armyUi.noArmies : armyUi.noFleets}</p>
    ${btn('Ir a la guarnición para formar una fuerza', 'army-tab', 'garrison', 'quiet', 'soldiers')}
    ${btn(armyUi.recruit, 'army-tab', 'recruit', 'quiet')}`}</section>`
}

export function armyPanel(slice: ArmyState, view: ArmyView, env: ArmyEnv) {
  const tabs: [ArmyTab, string][] = [['garrison', armyUi.garrison], ['recruit', armyUi.recruit], ['armies', armyUi.armies], ['fleets', armyUi.fleets]]
  const content = view.tab === 'garrison' ? garrisonTab(slice, view, env) : view.tab === 'recruit' ? recruitTab(slice, view, env) :
    view.tab === 'armies' ? forcesTab(slice, 'army', view, env) : forcesTab(slice, 'fleet', view, env)
  return `<div class="army"><div class="panel-top"><span class="overline">${armyUi.title}</span></div>
    ${summary(slice, env.mods, env.caps.year ?? eras[env.era], env.militia)}
    <nav class="army-tabs" aria-label="${armyUi.title}">${tabs.map(([id, label]) => `<button type="button" data-action="army-tab" data-value="${id}" aria-pressed="${view.tab === id}">${label}</button>`).join('')}</nav>
    ${content}</div>`
}

/** Procesa una acción `army-*`. Devuelve undefined si no es de este panel. El motor cobra `spend` y devuelve a la población `released`. */
export function handleArmyAction(slice: ArmyState, view: ArmyView, action: string, value: string, env: ArmyEnv): ArmyActionResult | undefined {
  if (!action.startsWith('army-')) return undefined
  const keep = (extra: Partial<ArmyActionResult> = {}): ArmyActionResult => ({ slice, view, ...extra })
  const clearSteps = (prefix: string): ArmyView => ({ ...view, steps: Object.fromEntries(Object.entries(view.steps).filter(([k]) => !k.startsWith(prefix))) })
  const fail = (error: string) => keep({ error: errorText[error] ?? error })
  const selected = (prefix: string, among?: Units): Units => Object.fromEntries(Object.entries(view.steps)
    .filter(([k, n]) => k.startsWith(prefix) && n > 0).map(([k, n]) => [k.slice(2), n]).filter(([id]) => !among || (among[id as string] ?? 0) > 0))
  const done = (r: { ok: true; slice: ArmyState } | { ok: false; error: string }, prefix: string, message: string, extra: Partial<ArmyActionResult> = {}) =>
    r.ok ? { slice: r.slice, view: clearSteps(prefix), message, ...extra } : fail(r.error)
  switch (action) {
    case 'army-tab': return keep({ view: { ...view, tab: value as ArmyTab } })
    case 'army-select': return keep({ view: { ...view, selected: view.selected === value ? undefined : value } })
    case 'army-step': {
      const [kind, id, delta] = value.split(':')
      const key = `${kind}:${id}`
      const cap = kind === 'g' ? slice.garrison[id] ?? 0 : kind === 's' ? [...slice.armies, ...slice.fleets].find(f => f.id === view.selected)?.units[id] ?? 0 : 999
      return keep({ view: { ...view, steps: { ...view.steps, [key]: clampN(stepOf(view, key) + Number(delta), 0, cap) } } })
    }
    case 'army-recruit': {
      const n = Math.max(1, stepOf(view, `r:${value}`))
      const r = recruit(slice, value, n, env.caps, env.stock, env.mods)
      return r.ok ? { slice: r.slice, view: clearSteps('r:'), spend: r.cost, message: `${armyUi.train}: ${num(n)} × ${name(value)} (${armyUi.years(1)})` } : fail(r.error)
    }
    case 'army-disband': {
      const n = stepOf(view, `g:${value}`)
      const r = disband(slice, { [value]: n })
      return r.ok ? { slice: r.slice, view: clearSteps('g:'), released: r.released, message: `${armyUi.disband}: ${num(n)} × ${name(value)}` } : fail(r.error)
    }
    case 'army-retrain': {
      const n = stepOf(view, `g:${value}`)
      const r = retrain(slice, value, n, env.caps, env.stock, env.mods)
      return r.ok ? { slice: r.slice, view: clearSteps('g:'), spend: r.cost, message: `${armyUi.retrain}: ${num(n)} × ${name(value)} → ${name(r.to)}` } : fail(r.error)
    }
    case 'army-form': {
      const sel = selected('g:', slice.garrison)
      const fleet = value === 'fleet'
      const n = (fleet ? slice.fleets : slice.armies).length + 1
      const r = (fleet ? formFleet : formArmy)(slice, fleet ? armyUi.newFleetName(n) : armyUi.newArmyName(n), sel, undefined, env.generals, env.mods)
      return r.ok ? { slice: r.slice, view: { ...clearSteps('g:'), tab: fleet ? 'fleets' : 'armies', selected: r.id }, message: `${armyUi.form}: ${countUnits(sel)}` } : fail(r.error)
    }
    case 'army-general': {
      const [id, hero] = value.split(':')
      return done(assignGeneral(slice, id, hero === 'none' ? undefined : hero, env.generals, env.mods), 'x:', armyUi.general)
    }
    case 'army-dissolve': return done(dissolveForce(slice, value), 's:', armyUi.dissolve)
    case 'army-merge': { const [into, from] = value.split(':'); return done(mergeForces(slice, into, from, env.generals, env.mods), 's:', armyUi.merge) }
    case 'army-split': {
      const sel = selected('s:')
      const r = splitForce(slice, value, sel, armyUi.newArmyName(slice.armies.length + slice.fleets.length + 1))
      return r.ok ? { slice: r.slice, view: clearSteps('s:'), message: armyUi.split } : fail(r.error)
    }
    case 'army-order': { const [id, o] = value.split(':'); return done(orderForce(slice, id, o as Orders), 'x:', orderText[o]) }
    default: return undefined
  }
}
