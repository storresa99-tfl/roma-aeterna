import { buildingGroups, buildings, effectCap, type BuildingKind } from '../data/buildings'
import { districts } from '../data/districts'
import { slotNumber } from '../data/layout'
import { resources, rules, taxBands, type Resource } from '../data/rules'
import { buildingText, districtText, eraText, errors, resourceText, t, taxText } from '../data/text'
import { gateText, groupText, unlockText } from '../data/text-buildings'
import { copyLimit, cost, duration, forumLevel, gate, nextSlot, negotiationCost, requirements, salvage, workError, activeWorkCount, workEta, builderCount, buildingMaintenance, storageBonus } from '../game/city'
import type { Slot, State, Stop, YearReport } from '../game/types'
import { emptyArmy, upkeep as armyUpkeep, type ArmyState } from '../game/army'
import { economy, eraOf, happinessFactor, populationForecast, soldierUpkeep } from '../game/year'
import './windows.css'
import './buildings.css'
import { buildingArt } from './building-art'
import { breakdown, btn, delta, line, num, percent, resLabel, stockString, stopLabel } from './format'
import { icon, type Icon } from './icons'
import { journalNews } from './news'

export const buildingIcon: Record<BuildingKind, Icon> = {
  forum: 'city', house: 'house', farm: 'farm', sawmill: 'sawmill', quarry: 'quarry', granary: 'granary', wall: 'wall',
  barracks: 'barracks', stables: 'horse', smithy: 'anvil', market: 'market', curia: 'curia', academy: 'academy', library: 'library',
  temple: 'temple', statue: 'statue', port: 'ship', baths: 'baths', aqueduct: 'aqueduct',
}
const w = {
  gain: 'Ganancia', stateOk: 'Cubierto', locked: 'Bloqueado', maxCopies: 'Máximo de copias', copies: 'Copias', size: 'Tamaño', tabInfo: 'Ficha', tabManage: 'Gestión',
  toLevel: (n: number) => `${t.upgrade} a nivel ${n}`, free: 'Constructor libre', needForum: 'Foro',
  noUpgrade: 'Este edificio ha alcanzado el nivel máximo.', have: 'Tienes', short: 'Falta',
} as const
const up = {
  buildings: 'Mantenimiento de edificios', admin: 'Administración y gastos del Estado', militia: 'Milicia de Roma', army: 'Ejército y tropas nuevas', total: 'Mantenimiento total',
  people: 'Trigo de la población', troops: 'Trigo de las tropas',
  coinsNote: (perSoldier: number) => `Cada edificio cuesta denarios todos los años según su nivel, y cada soldado ${num(perSoldier)} denarios más algo de trigo. Se descuenta solo al resolver el año.`,
  wheatNote: 'La población y los soldados comen trigo todos los años. Si falta, hay hambruna y baja la felicidad.',
} as const
/** Reparto del mantenimiento anual: edificios, milicia inicial (state.warriors…) y sistema de ejército. */
function upkeepSplit(state: State, e: ReturnType<typeof economy>) {
  const k = Math.max(0, 1 + (e.mods.upkeep ?? 0))
  const armySlice = (state.systems.army as ArmyState | undefined) ?? emptyArmy()
  const units = armyUpkeep(armySlice, e.mods)
  const buildingsCoins = Math.round(state.buildings.reduce((n, b) => n + buildings[b.kind].maintenance * b.level, 0) * k)
  const militia = state.warriors + state.cavalry + state.garrison
  const adminCoins = Math.min(Math.max(0, e.upkeep - buildingsCoins), Math.round(e.administration * k))
  const militiaCoins = Math.min(Math.max(0, e.upkeep - buildingsCoins - adminCoins), Math.round(militia * soldierUpkeep(state.year) * k))
  const crewCoins = Math.max(0, e.upkeep - buildingsCoins - adminCoins - militiaCoins)
  const peopleGrain = Math.min(e.grain, Math.ceil(state.people * rules.grainPerPerson))
  return {
    units, buildingsCoins, adminCoins, militiaCoins, armyCoins: crewCoins + units.coins, coins: e.upkeep + units.coins,
    peopleGrain, troopGrain: e.grain - peopleGrain + units.wheat,
  }
}
const mark = (ok: boolean) => `<span class="mark ${ok ? 'ok' : 'no'}" aria-label="${ok ? '✓' : '✗'}">${ok ? '✓' : '✗'}</span>`
const row = (ic: Icon, label: string, value: string | number) =>
  `<div class="row"><span class="row-icon">${icon(ic)}</span><dt>${label}</dt><dd>${typeof value === 'number' ? num(value) : value}</dd></div>`
const chips = (cost: Partial<Record<Resource, number>>, stock?: Record<Resource, number>) => `<div class="chips">${resources.filter(r => cost[r]).map(r => {
  const need = cost[r]!
  const lack = stock ? Math.max(0, need - stock[r]) : 0
  return `<span class="chip res-${r} ${stock ? (lack ? 'short' : 'ok') : ''}" title="${resourceText[r]}${stock ? ` · ${w.have} ${num(stock[r])}` : ''}">
    <span class="chip-icon">${icon(r)}</span><b>${num(need)}</b>${stock ? `<small>${lack ? `${w.short} ${num(lack)}` : '✓'}</small>` : ''}</span>`
}).join('') || `<span class="chip">${t.none}</span>`}</div>`
const timeChip = (years: number) => `<span class="chip time"><span class="chip-icon">${icon('time')}</span><b>${t.turns(years)}</b></span>`
const stat = (ic: Icon, label: string, value: string | number) =>
  `<div class="stat-cell"><span class="stat-icon">${icon(ic)}</span><small>${label}</small><b>${typeof value === 'number' ? num(value) : value}</b></div>`

export type CatalogState = 'ready' | 'poor' | 'locked' | 'maxed'
const catalogRank: Record<CatalogState, number> = { ready: 0, poor: 1, maxed: 2, locked: 3 }
/** Orden del catálogo: primero lo que se puede construir ya, luego lo que solo falta juntar, después el máximo de copias y al final lo bloqueado. */
export function sortCatalog<T extends { kind: string; state: CatalogState }>(items: readonly T[], focus = ''): T[] {
  return items.map((item, index) => ({ item, index })).sort((a, b) =>
    Number(b.item.kind === focus) - Number(a.item.kind === focus) || catalogRank[a.item.state] - catalogRank[b.item.state] || a.index - b.index).map(x => x.item)
}

export function catalog(state: State, focus = '') {
  const forum = state.buildings.find(b => b.kind === 'forum')!
  const need = requirements(state, forum.level + 1)
  const forumHint = forum.level < rules.buildingLevelLimit
    ? `<div class="notice catalog-next"><strong>Próxima ampliación · Foro nivel ${forum.level + 1}</strong>
       <p>${t.population}: ${num(state.people)} / ${num(need.people)}${need.buildings.filter(b => !b.met).map(b => ` · ${buildingText[b.kind][0]} nivel ${b.level}`).join('')}</p>
       ${state.people < rules.thirdBuilderPopulation ? `<p>Tercer constructor con ${rules.thirdBuilderPopulation} habitantes.</p>` : ''}
       ${btn('Consultar el Foro', 'building', String(forum.id), 'quiet', 'city')}</div>` : ''
  const item = (id: string, data: typeof buildings[BuildingKind]) => {
    const kind = id as BuildingKind
    const used = state.buildings.filter(b => b.kind === kind).length
    const error = workError(state, kind, 1)
    const lockedAt = error === 'districtLocked' ? districts.find(d => d.id === nextSlot(state, kind)?.district) : undefined
    const g = gate(state, kind)
    const why = lockedAt ? `${errors.districtLocked} ${t.lockedDistrict} ${num(lockedAt.population)} ${t.population.toLowerCase()}.`
      : error === 'era' ? gateText.era(eraText[g.era.need])
      : error === 'needs' ? g.needs.filter(n => !n.met).map(n => gateText.needs(buildingText[n.kind][0], n.level)).join(' ')
      : error === 'forum' && !g.forum.met ? gateText.forum(g.forum.need)
      : error ? errors[error] : ''
    const poor = error === 'resources' || error === 'builders'
    // Cuatro estados distintos: construible · falta algo que se puede juntar · bloqueado (época, requisito, barrio) · máximo de copias.
    const state_: CatalogState = !why ? 'ready' : poor ? 'poor' : error === 'copies' ? 'maxed' : 'locked'
    const html = `<article class="catalog-item card ${state_}" data-kind="${kind}" data-state="${state_}">
      <div class="thumb">${buildingArt(kind, 1, buildingText[kind][0])}<span class="thumb-name">${buildingText[kind][0]}</span>
        ${state_ === 'locked' ? `<span class="lock-badge">${icon('lock')}${w.locked}</span>` : state_ === 'maxed' ? `<span class="lock-badge maxed-badge">${icon('check')}${w.maxCopies}</span>` : ''}</div>
      <div class="item-body"><p class="item-text">${buildingText[kind][1]}</p>
        <p class="item-unlocks"><strong>${gateText.unlocks}:</strong> ${unlockText[kind]}</p>
        ${chips(cost(kind, 1, state), state.stock)}
        <div class="item-meta"><span>${icon('build')}${used}/${copyLimit(state, kind)}</span><span>${icon('footprint')}${data.size}×${data.size}</span>${timeChip(duration(kind, 1)).replace('chip time', 'meta-time')}</div>
        ${why ? `<p class="blocked">${why}</p>${error === 'copies' ? btn('Consultar el Foro', 'building', String(forum.id), 'quiet') : ''}` : `<button data-action="build" data-value="${kind}" class="quiet place-button primary">${icon('build')}<span>${t.build}</span></button>`}
      </div></article>`
    return { html, kind, state: state_ }
  }
  const list = (Object.entries(buildings) as [BuildingKind, typeof buildings[BuildingKind]][]).filter(([id]) => id !== 'forum')
  return `${forumHint}${buildingGroups.map(group => {
    const rows = sortCatalog(list.filter(([, data]) => data.group === group).map(([id, data]) => item(id, data)), focus)
    return `<section class="catalog-group" data-group="${group}"><header class="catalog-group-head"><h3>${groupText[group][0]}</h3><p>${groupText[group][1]}</p></header>
      <div class="catalog">${rows.map(r => r.html).join('')}</div></section>`
  }).join('')}`
}

export function buildingPanel(state: State, id: number, confirm: boolean) {
  const b = state.buildings.find(b => b.id === id)
  if (!b) return `<p>${errors.building}</p>`
  const info = buildings[b.kind]
  const e = economy(state)
  const work = state.works.find(w => w.building === id)
  const next = b.level + 1
  const problem = workError(state, b.kind, next, b)
  const req = b.kind === 'forum' && next <= rules.buildingLevelLimit ? requirements(state, next) : undefined
  const name = buildingText[b.kind][0]
  const outIcon: Icon = info.output ? info.output.resource : info.housing ? 'people' : info.defense ? 'wall' : info.storage ? (b.kind === 'forum' ? 'coins' : 'wheat') : 'build'
  const caps = info.storage ? Object.fromEntries(Object.entries(info.storage).map(([k, v]) =>
    [k, storageBonus(b.kind, v ?? 0, b.level)])) : undefined
  const effectOnly = !info.output && !info.housing && !info.defense && !info.storage
  const mainLabel = effectOnly ? 'Efecto' : info.output ? t.production : info.housing ? t.housing : info.defense ? t.defense : t.caps
  const mainValue = effectOnly ? `${Math.min(b.level, effectCap)}/${effectCap}` : info.output ? `${num(info.output.amount * b.level * e.cover * e.mood.productivity)}`
    : info.housing ? num(info.housing * b.level) : info.defense ? num(info.defense * b.level) : b.kind === 'forum' ? `×${num(Math.round(rules.costGrowth ** (b.level - 1) * 10) / 10)}` : num((info.storage?.wheat ?? 0) * b.level)
  const gain = info.output ? `${num(info.output.amount * b.level)} → ${num(info.output.amount * next)} ${resourceText[info.output.resource]}`
    : info.housing ? `${num(info.housing * b.level)} → ${num(info.housing * next)} ${t.population.toLowerCase()}`
    : info.defense ? `${num(info.defense * b.level)} → ${num(info.defense * next)}`
    : info.storage ? resources.flatMap(r => {
      const current = caps?.[r] ?? 0
      const amount = info.storage?.[r] ?? 0
      const improved = storageBonus(b.kind, amount, next)
      return amount ? [`${resourceText[r]} ${num(current)} → ${num(improved)}`] : []
    }).join(' · ') : ''
  const nextCost = cost(b.kind, next, state)
  const reqRows = [
    ...(req ? [row('people', t.population, `${mark(state.people >= req.people)} ${num(state.people)} / ${num(req.people)}`),
      ...req.buildings.map(r => row(buildingIcon[r.kind], buildingText[r.kind][0], `${mark(r.met)} ${t.level} ${r.level}`))]
      : b.kind !== 'forum' ? [row('city', buildingText.forum[0], `${mark(forumLevel(state) >= next)} ${t.level} ${next}`)] : []),
    row('builders', t.builders, `${mark(activeWorkCount(state) < builderCount(state))} ${Math.max(0, builderCount(state) - activeWorkCount(state))} / ${builderCount(state)}`),
  ]
  const upgrade = work ? `<div class="notice work-notice">${icon('build')}<div><strong>${work.waiting ? 'En espera' : t.pending} · ${t.level} ${work.target}</strong>
      <span>${icon('time')} ${t.turns(workEta(state, work))}</span></div></div>`
    : next > rules.buildingLevelLimit ? `<p class="notice">${w.noUpgrade}</p>` : `<section class="upgrade-card">
      <h4 class="card-title"><span>${icon('upgrade')}</span>${w.toLevel(next)}</h4>
      ${gain ? `<div class="gain">${icon(outIcon)}<span>${gain}</span></div>` : ''}
      <div class="sub">${t.cost}</div>${chips(nextCost, state.stock)}
      <div class="sub">${t.duration}</div><div class="chips">${timeChip(duration(b.kind, next))}</div>
      <div class="sub">${t.requirements}</div><dl class="rows">${reqRows.join('')}</dl>
      ${problem ? `<p class="blocked why">${icon('alert')}${errors[problem]}</p>` : ''}
      ${problem ? `<button type="button" class="cta primary" disabled>${icon('build')}<span>${t.upgrade} · ${t.level} ${next}</span></button>`
        : btn(`${t.upgrade} · ${t.level} ${next}`, 'upgrade', String(id), 'primary cta', 'upgrade')}
    </section>`
  const tab = (n: string) => `tb${id}-${n}`
  return `<div class="window building-window">
    <header class="hero">${buildingArt(b.kind, b.level, name)}
      <span class="level-seal"><small>${t.level}</small><b>${b.level || '·'}</b></span>
      <div class="plaque"><span class="kicker">${districtText[b.district]} · ${b.kind === 'wall' ? t.wallRing : `${t.plot} ${slotNumber(b.kind, b)}`}</span><h3>${name}</h3></div></header>
    <p class="flavor">${buildingText[b.kind][1]}</p>
    <div class="stat-strip">
      ${stat('tier', t.level, b.level ? b.level : t.pending)}
      ${stat(outIcon, mainLabel, mainValue)}
      ${stat('people', info.output ? t.required : t.population, info.output ? info.output.workers * b.level : info.housing ? info.housing * b.level : '—')}
      ${stat('coins', t.maintenance, buildingMaintenance(b.kind, b.level))}
    </div>
    <div class="tabs">
      <input type="radio" class="tab-r" name="${tab('g')}" id="${tab('up')}" checked><input type="radio" class="tab-r" name="${tab('g')}" id="${tab('info')}"><input type="radio" class="tab-r" name="${tab('g')}" id="${tab('man')}">
      <div class="tab-bar" role="tablist"><label for="${tab('up')}" class="l-up">${icon('upgrade')}${t.upgrade}</label><label for="${tab('info')}" class="l-info">${icon('info')}${w.tabInfo}</label><label for="${tab('man')}" class="l-man">${icon('settings')}${w.tabManage}</label></div>
      <div class="tab-pane p-up">${upgrade}</div>
      <div class="tab-pane p-info"><p class="item-unlocks">${unlockText[b.kind]}</p><dl class="rows">
        ${info.output ? row(info.output.resource, t.production, `${num(info.output.amount * b.level * e.cover * e.mood.productivity)} ${resourceText[info.output.resource]}`) : ''}
        ${info.output ? row('people', t.required, info.output.workers * b.level) : ''}
        ${info.housing ? row('people', t.housing, info.housing * b.level) : ''}
        ${caps ? row('wheat', t.caps, stockString(caps)) : ''}
        ${info.defense ? row('wall', t.defense, info.defense * b.level) : ''}
        ${row('coins', t.maintenance, `${num(buildingMaintenance(b.kind, b.level))} ${resourceText.coins}`)}
        ${row('map', districtText[b.district], b.kind === 'wall' ? t.wallRing : `${t.plot} ${slotNumber(b.kind, b)}`)}</dl></div>
      <div class="tab-pane p-man">
        ${work || b.kind === 'forum' ? '' : `<div class="button-row">${btn(confirm ? t.confirmDemolition : t.demolish, confirm ? 'demolish' : 'confirm-demolition', String(id), 'quiet danger', 'close')}</div>
        ${confirm ? `<p class="blocked">${t.recovery}</p>${chips(salvage(b))}` : ''}`}
      </div>
    </div></div>`
}

export function taxes(state: State) {
  const e = economy(state)
  return `<label class="control tax-control">${taxText[state.tax]}
    <input type="range" min="0" max="${taxBands.length - 1}" step="1" value="${state.tax}" data-change="tax" aria-label="${t.taxation}">
  </label>
  <div class="tax-options">${taxText.map((name, i) => `<button data-action="tax" data-value="${i}" aria-pressed="${i === state.tax}">
    <strong>${name}</strong><span>×${num(taxBands[i].rate)} · ${delta(taxBands[i].happiness)}</span></button>`).join('')}</div>
  ${breakdown([line('Administración urbana (incluida en mantenimiento)', -e.administration), line(t.forumTax, num(e.taxBase)), line(t.taxRate, `×${num(e.taxRate)}`), line(t.grossTaxes, e.taxes),
    line(t.corruption, delta(-e.corruption)), line(t.taxPreview, e.netTaxes), line(t.maintenance, delta(-e.upkeep))])}`
}

export function overview(state: State) {
  const e = economy(state)
  const report = state.journal.at(-1)
  const next = districts.find(d => !state.districts.includes(d.id))
  return `<div class="panel-top"><span class="overline">${t.overview}</span><h2>${districtText.palatine}</h2></div>
    <div class="overview-grid">
      ${btn(`<small>${t.population}</small><strong>${num(state.people)}<span> / ${num(e.housing)}</span></strong>`, 'metric', 'population', 'stat', 'people')}
      ${btn(`<small>${t.happiness}</small><strong>${percent(e.mood.score)}</strong>`, 'metric', 'happiness', 'stat', 'happy')}
    </div>
    ${btn(`<small>${t.taxation}</small><strong>${taxText[state.tax]}</strong>`, 'taxes', '', 'panel-action', 'coins')}
    <div class="button-row">${btn('Fiesta pública', 'festival-open', '', 'quiet', 'happy')}${btn('Diario', 'journal', '', 'quiet', 'journal')}</div>
    <div class="work-section"><div class="section-title"><h3>${t.work}</h3>${btn(`${Math.max(0, builderCount(state) - activeWorkCount(state))} / ${builderCount(state)}`, 'metric', 'builders', 'builder-count')}</div>
    <p>${t.builders}</p>
    ${state.works.length ? state.works.map(w => {
      const b = state.buildings.find(b => b.id === w.building)!
      return btn(`${buildingText[b.kind][0]} · ${t.level} ${w.target} <small>${t.turns(workEta(state, w))}</small>`, 'building', String(b.id), 'work-row', 'build')
    }).join('') : `<div class="work-empty">${icon('build')}${t.ready}</div>`}
    </div>
    ${next ? `<div class="district-next"><span>${t.districts}</span><strong>${districtText[next.id]}</strong>
      <progress value="${state.people}" max="${next.population}"></progress>${btn(`${num(state.people)} / ${num(next.population)} ${t.population.toLowerCase()}`, 'plots', '', 'quiet', 'map')}</div>` : ''}
    ${state.buildings.length ? `<details class="city-buildings"><summary>Edificios · ${state.buildings.length}</summary>
      ${state.buildings.map(b => btn(`${buildingText[b.kind][0]} · ${b.level ? `${t.level} ${b.level}` : t.pending}`,
        'building', String(b.id), 'quiet', buildingIcon[b.kind])).join('')}</details>` : ''}
    ${report ? btn(`${t.lastYear} · ${t.monthless(report.year)}`, 'journal', '', 'quiet latest', 'journal') : ''}`
}

export function metric(state: State, id: string) {
  const e = economy(state)
  const last = state.journal.at(-1)
  const forecast = populationForecast(state, e)
  if (id === 'population') return breakdown([
    line(t.population, state.people), line(t.housing, e.housing), line(t.lastChange, last ? delta(last.population) : t.none),
    line(t.growth, delta(forecast.people - state.people)), line(t.grainUse, e.grain), line(t.food, num(forecast.factor)),
    line(t.happinessGrowth, num(happinessFactor(e.mood.score))), line(t.labor, e.workers), line(t.occupied, e.soldiers),
    line(t.required, e.jobs), line(t.coverage, percent(e.cover * 100)),
  ])
  if (id === 'happiness') return breakdown([
    line(t.happiness, percent(e.mood.score)), line(t.plebs, percent(e.mood.plebs)), line(t.patricians, percent(e.mood.patricians)),
    line(t.base, rules.baseHappiness), line(t.taxation, delta(e.mood.tax)), line(t.overcrowding, delta(e.mood.crowd)),
    line(t.noGrain, delta(e.mood.hunger)), line(t.relief, `${delta(state.relief.value)} · ${t.turns(state.relief.years)}`),
    line(t.productivity, `×${num(e.mood.productivity)}`),
    line(t.revoltRisk, percent(e.mood.plebs < rules.revoltThreshold ? rules.revoltChance * 100 : 0)),
    line(t.lastChange, last ? delta(last.happiness) : t.none),
  ])
  if (id === 'builders') return breakdown([
    line(t.builders, `${Math.max(0, builderCount(state) - activeWorkCount(state))} / ${builderCount(state)}`),
    ...state.works.map(work => {
      const building = state.buildings.find(b => b.id === work.building)!
      return line(`${buildingText[building.kind][0]} · ${t.level} ${work.target}`, t.turns(workEta(state, work)))
    }),
  ])
  if (id === 'year') return breakdown([line(t.currentYear, t.monthless(state.year)), line(t.era, eraText[eraOf(state.year)]),
    line(t.elapsed, state.journal.length), line(t.fastLimit, state.fastLimit)])
  const r = id as Resource
  const split = upkeepSplit(state, e)
  const forecastNet = e.gross[r] + (r === 'coins' ? e.netTaxes - split.coins : r === 'wheat' ? -(e.grain + split.units.wheat) : 0)
  return breakdown([
    line(resLabel(r), `${num(state.stock[r])} / ${num(e.caps[r])}`),
    line(t.lastChange, last ? delta(last.delta[r]) : t.none),
    line(t.basicProduction, e.base[r]), line(t.productivity, `×${num(e.mood.productivity)}`),
    line(t.coverage, percent(e.cover * 100)), line(t.effective, e.gross[r]),
    r === 'wheat' ? line(up.people, delta(-split.peopleGrain)) + line(up.troops, delta(-split.troopGrain)) + line(t.grainUse, delta(-(e.grain + split.units.wheat))) : '',
    r === 'coins' ? line(t.taxPreview, e.netTaxes) + line(up.buildings, delta(-split.buildingsCoins)) + line(up.admin, delta(-split.adminCoins)) + line(up.militia, delta(-split.militiaCoins))
      + line(up.army, delta(-split.armyCoins)) + line(up.total, delta(-split.coins)) : '',
    line(t.forecast, delta(Math.max(0, Math.min(e.caps[r], state.stock[r] + forecastNet)) - state.stock[r])),
    last?.wasted[r] ? line(t.spoil, last.wasted[r]) : '',
    last?.unmet[r] ? line(t.shortage, last.unmet[r]) : '',
  ]) + (r === 'coins' ? `<p class="notice">${up.coinsNote(soldierUpkeep(state.year))}</p>` : r === 'wheat' ? `<p class="notice">${up.wheatNote}</p>` : '')
}

function yearEntry(report: YearReport) {
  return `${breakdown([
    ...resources.map(r => line(resLabel(r), delta(report.delta[r]))),
    line(t.population, `${delta(report.population)} · ${num(report.populationAfter)}`),
    line(t.happiness, `${delta(report.happiness)} · ${percent(report.happinessAfter)}`),
    line(t.grainUse, report.grain), line(t.taxPreview, report.taxes), line(t.maintenance, report.upkeep),
  ])}${report.stops.length || report.unlocked.length ? `<ul class="events">
    ${report.stops.map(s => `<li>${stopLabel(s)}</li>`).join('')}${report.unlocked.map(d => `<li>${t.unlock} · ${districtText[d]}</li>`).join('')}
  </ul>` : ''}`
}
export function journal(state: State, advance: { count: number; stops: Stop[] } | undefined, all: boolean, currentEffects = '') {
  const last = state.journal.at(-1)
  if (!last) return `${currentEffects}<p>${t.noHistory}</p><div class="notice">${t.founding}</div>`
  const chronicle = (entry: State['journal'][number]) => entry.news?.length ? journalNews(entry.news) : entry.chronicle?.length
    ? `<ul class="events chronicle">${entry.chronicle.map(c => `<li class="${c.tone ?? 'neutral'}">${c.text}</li>`).join('')}</ul>` : ''
  return `${currentEffects}${advance ? `<div class="notice"><strong>${t.advancedSummary} · ${t.turns(advance.count)}</strong>
    <ul class="events">${advance.stops.map(s => `<li>${stopLabel(s)}</li>`).join('')}</ul>
    ${breakdown([...resources.map(r => line(resLabel(r), delta(state.journal.slice(-advance.count).reduce((n, entry) => n + entry.delta[r], 0)))),
      line(t.population, delta(state.journal.slice(-advance.count).reduce((n, entry) => n + entry.population, 0)))])}</div>` : ''}
    <h3>${t.monthless(last.year)}</h3>${yearEntry(last)}${chronicle(last)}
    ${state.journal.length > 1 && !all ? btn(t.readAll, 'all-years', '', 'quiet', 'journal') : ''}
    ${all ? state.journal.slice(0, -1).reverse().map(entry =>
      `<details><summary>${t.monthless(entry.year)}</summary>${yearEntry(entry)}${chronicle(entry)}</details>`).join('') : ''}`
}
export function slotPanel(states: Map<Slot, State>, selected: Slot) {
  return rules.slots.map(slot => {
    const saved = states.get(slot)
    return `<div class="card slot"><h3>${t.slot} ${slot} · ${saved ? slot === selected ? t.current : t.monthless(saved.year) : t.empty}</h3>
      ${saved ? `<p>${t.monthless(saved.year)} · ${num(saved.people)} ${t.population.toLowerCase()}</p>` : ''}
      <div class="button-row">
      ${!saved ? btn(t.foundIn, 'new-slot', String(slot), 'primary') : slot !== selected ? btn(t.play, 'load-slot', String(slot), 'primary') : ''}
      ${saved ? btn(t.export, 'export', String(slot), 'quiet') : ''}
      ${btn(t.import, 'import', String(slot), 'quiet')}</div></div>`
  }).join('')
}

export function revolt(state: State) {
  return `<p>${t.revoltDetail}</p>
    <div class="card revolt-choices">
      ${btn(`${t.negotiate} · ${num(negotiationCost(state))} ${resourceText.coins}`, 'resolve', 'negotiate', 'primary')}
      ${btn(`${t.repress} · ${num(rules.repressionLoss)} ${t.warriors.toLowerCase()}`, 'resolve', 'repress', 'quiet')}
      ${btn(`${t.concede} · ${num(rules.concessionCost)} ${t.influence.toLowerCase()}`, 'resolve', 'concede', 'quiet')}
      ${breakdown([line(resourceText.coins, state.stock.coins), line(t.warriors, state.warriors), line(t.influence, state.influence)])}
    </div>`
}
