import { buildings, type BuildingKind } from '../data/buildings'
import { districts, type District } from '../data/districts'
import { resources, rules, taxBands, type Resource } from '../data/rules'
import { buildingText, districtText, eraText, errors, resourceText, t, taxText, variantText } from '../data/text'
import { anyPlot, copyLimit, cost, duration, fits, forumLevel, negotiationCost, requirements, salvage, workError } from '../game/city'
import type { Slot, State, Stop, YearReport } from '../game/types'
import { economy, eraOf, happinessFactor, populationForecast } from '../game/year'
import { breakdown, btn, delta, line, num, percent, stockString, stopLabel } from './format'
import { icon, type Icon } from './icons'

export type Placement = { kind: BuildingKind; id?: number }
export const buildingIcon: Record<BuildingKind, Icon> = {
  forum: 'city', house: 'house', farm: 'wheat', sawmill: 'wood', quarry: 'stone', granary: 'build', wall: 'wall',
}
export function catalog(state: State) {
  return `<div class="catalog">${Object.entries(buildings).filter(([id]) => id !== 'forum').map(([id, data]) => {
    const kind = id as BuildingKind
    const used = state.buildings.filter(b => b.kind === kind).length
    const error = workError(state, kind, 1)
    const blocked = error ? errors[error] : !anyPlot(state, kind) ? t.noPlot : ''
    return `<article class="card catalog-item"><span class="badge-icon">${icon(buildingIcon[kind])}</span>
      <div><h3>${buildingText[kind][0]}</h3><p>${buildingText[kind][1]}</p>
      <div class="costs">${stockString(cost(kind, 1))}</div>
      <p>${t.availableCopies} · ${used}/${copyLimit(state, kind)} · ${data.size} × ${data.size} · ${t.turns(duration(kind, 1))}</p>
      ${blocked ? `<p class="blocked">${blocked}</p>` : `<button data-action="place" data-value="${kind}" draggable="true" class="quiet place-button">${t.place} ${icon('arrow')}</button>`}
      </div></article>`
  }).join('')}</div>`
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
  return `<div class="building-heading"><span class="badge-icon">${icon(buildingIcon[b.kind])}</span><div>
    <h3>${buildingText[b.kind][0]} · ${b.level ? `${t.level} ${b.level}` : t.pending}</h3>
    <p>${districtText[b.district]} · ${t.plot} ${b.x + 1}, ${b.z + 1}</p></div></div>
    <p>${buildingText[b.kind][1]}</p>
    ${breakdown([
      info.output ? line(t.production, `${num(info.output.amount * b.level * e.cover * e.mood.productivity)} ${resourceText[info.output.resource]}`) : '',
      info.output ? line(t.required, info.output.workers * b.level) : '',
      info.housing ? line(t.housing, info.housing * b.level) : '',
      info.storage ? line(t.caps, stockString(Object.fromEntries(Object.entries(info.storage).map(([k, v]) =>
        [k, (v ?? 0) * (b.kind === 'forum' ? Math.round(rules.costGrowth ** Math.max(0, b.level - 1)) : b.level)])))) : '',
      info.defense ? line(t.defense, info.defense * b.level) : '',
      line(t.maintenance, `${num(info.maintenance * b.level)} ${resourceText.coins}`),
    ])}
    <label class="control">${t.variant}
      <select data-change="variant" data-id="${id}">
        ${variantText.map((item, n) => `<option value="${n}" ${n === b.variant ? 'selected' : ''}>${item}</option>`).join('')}
      </select>
    </label>
    ${work ? `<div class="notice">${t.pending} · ${t.level} ${work.target} · ${t.turns(work.years)}</div>` : `
      ${next <= rules.buildingLevelLimit ? `<h3>${t.upgrade} · ${t.level} ${next}</h3>
        ${breakdown([line(t.cost, stockString(cost(b.kind, next))), line(t.duration, t.turns(duration(b.kind, next)))])}` : ''}
      ${req ? `<h3>${t.requirements}</h3>${breakdown([
        line(t.population, `${state.people >= req.people ? '✓' : '✗'} ${num(state.people)} / ${num(req.people)}`),
        ...req.buildings.map(r => line(buildingText[r.kind][0], `${r.met ? '✓' : '✗'} ${t.level} ${r.level}`)),
      ])}` : b.kind !== 'forum' && next <= rules.buildingLevelLimit ?
        breakdown([line(buildingText.forum[0], `${forumLevel(state) >= next ? '✓' : '✗'} ${t.level} ${next}`)]) : ''}
      ${problem ? `<p class="blocked">${errors[problem]}</p>` : btn(t.upgrade, 'upgrade', String(id), 'primary', 'build')}
      <div class="button-row">${btn(t.move, 'move', String(id), 'quiet', 'target')}
      ${b.kind === 'forum' ? '' : btn(confirm ? t.confirmDemolition : t.demolish, confirm ? 'demolish' : 'confirm-demolition', String(id), 'quiet danger')}</div>
      ${confirm ? `<p>${t.recovery} · ${stockString(salvage(b))}</p>` : ''}
    `}`
}

export function plotsPanel(state: State, selected: District, placement?: Placement) {
  const d = districts.find(d => d.id === selected)!
  const plots = Array.from({ length: d.columns * d.rows }, (_, i) => {
    const x = i % d.columns
    const z = Math.floor(i / d.columns)
    const b = state.buildings.find(b => b.district === d.id && b.x <= x && b.z <= z &&
      b.x + buildings[b.kind].size > x && b.z + buildings[b.kind].size > z)
    const valid = placement && fits(state, placement.kind, { district: d.id, x, z }, placement.id)
    return `<button class="plot ${valid ? 'valid' : b ? 'taken' : ''}" data-action="plot" data-value="${d.id}/${x}/${z}" title="${t.plot} ${x + 1}, ${z + 1}" ${placement && !valid ? 'disabled' : ''}>${b ? buildingText[b.kind][0] : `${t.free} ${x + 1}. ${z + 1}`}</button>`
  })
  return `<label class="control">${t.districts}<select data-change="district">${districts.filter(d => state.districts.includes(d.id)).map(d =>
    `<option value="${d.id}" ${d.id === selected ? 'selected' : ''}>${districtText[d.id]}</option>`).join('')}</select></label>
    ${placement ? `<p>${placement.id ? t.movePlot : t.choosePlot}</p>` : ''}
    <div class="plot-grid" style="--columns:${d.columns}">${plots.join('')}</div>
    ${btn(t.focus, 'center-district', selected, 'quiet', 'target')}
    <h3>${t.districts}</h3><ul class="districts">${districts.map(d => `<li><strong>${districtText[d.id]}</strong>
    <span>${state.districts.includes(d.id) ? t.available : `${t.lockedDistrict} ${num(d.population)} ${t.population.toLowerCase()}`}</span></li>`).join('')}</ul>`
}

export function taxes(state: State) {
  const e = economy(state)
  return `<label class="control tax-control">${taxText[state.tax]}
    <input type="range" min="0" max="${taxBands.length - 1}" step="1" value="${state.tax}" data-change="tax" aria-label="${t.taxation}">
  </label>
  <div class="tax-options">${taxText.map((name, i) => `<button data-action="tax" data-value="${i}" aria-pressed="${i === state.tax}">
    <strong>${name}</strong><span>×${num(taxBands[i].rate)} · ${delta(taxBands[i].happiness)}</span></button>`).join('')}</div>
  ${breakdown([line(t.forumTax, num(e.taxBase)), line(t.taxRate, `×${num(e.taxRate)}`), line(t.grossTaxes, e.taxes),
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
    <div class="work-section"><div class="section-title"><h3>${t.work}</h3>${btn(`${rules.builders - state.works.length} / ${rules.builders}`, 'metric', 'builders', 'builder-count')}</div>
    <p>${t.builders}</p>
    ${state.works.length ? state.works.map(w => {
      const b = state.buildings.find(b => b.id === w.building)!
      return btn(`${buildingText[b.kind][0]} · ${t.level} ${w.target} <small>${t.turns(w.years)}</small>`, 'building', String(b.id), 'work-row', 'build')
    }).join('') : `<div class="work-empty">${icon('build')}${t.ready}</div>`}
    </div>
    ${next ? `<div class="district-next"><span>${t.districts}</span><strong>${districtText[next.id]}</strong>
      <progress value="${state.people}" max="${next.population}"></progress>${btn(`${num(state.people)} / ${num(next.population)} ${t.population.toLowerCase()}`, 'plots', '', 'quiet', 'map')}</div>` : ''}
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
    line(t.builders, `${rules.builders - state.works.length} / ${rules.builders}`),
    ...state.works.map(work => {
      const building = state.buildings.find(b => b.id === work.building)!
      return line(`${buildingText[building.kind][0]} · ${t.level} ${work.target}`, t.turns(work.years))
    }),
  ])
  if (id === 'year') return breakdown([line(t.currentYear, t.monthless(state.year)), line(t.era, eraText[eraOf(state.year)]),
    line(t.elapsed, state.journal.length), line(t.fastLimit, state.fastLimit)])
  const r = id as Resource
  const forecastNet = e.gross[r] + (r === 'coins' ? e.netTaxes - e.upkeep : r === 'wheat' ? -e.grain : 0)
  return breakdown([
    line(resourceText[r], `${num(state.stock[r])} / ${num(e.caps[r])}`),
    line(t.lastChange, last ? delta(last.delta[r]) : t.none),
    line(t.basicProduction, e.base[r]), line(t.productivity, `×${num(e.mood.productivity)}`),
    line(t.coverage, percent(e.cover * 100)), line(t.effective, e.gross[r]),
    r === 'wheat' ? line(t.grainUse, delta(-e.grain)) : '',
    r === 'coins' ? line(t.taxPreview, e.netTaxes) + line(t.maintenance, delta(-e.upkeep)) : '',
    line(t.forecast, delta(Math.max(0, Math.min(e.caps[r], state.stock[r] + forecastNet)) - state.stock[r])),
    last?.wasted[r] ? line(t.spoil, last.wasted[r]) : '',
    last?.unmet[r] ? line(t.shortage, last.unmet[r]) : '',
  ])
}

function yearEntry(report: YearReport) {
  return `${breakdown([
    ...resources.map(r => line(resourceText[r], delta(report.delta[r]))),
    line(t.population, `${delta(report.population)} · ${num(report.populationAfter)}`),
    line(t.happiness, `${delta(report.happiness)} · ${percent(report.happinessAfter)}`),
    line(t.grainUse, report.grain), line(t.taxPreview, report.taxes), line(t.maintenance, report.upkeep),
  ])}${report.stops.length || report.unlocked.length ? `<ul class="events">
    ${report.stops.map(s => `<li>${stopLabel(s)}</li>`).join('')}${report.unlocked.map(d => `<li>${t.unlock} · ${districtText[d]}</li>`).join('')}
  </ul>` : ''}`
}
export function journal(state: State, advance: { count: number; stops: Stop[] } | undefined, all: boolean) {
  const last = state.journal.at(-1)
  if (!last) return `<p>${t.noHistory}</p><div class="notice">${t.founding}</div>`
  return `${advance ? `<div class="notice"><strong>${t.advancedSummary} · ${t.turns(advance.count)}</strong>
    <ul class="events">${advance.stops.map(s => `<li>${stopLabel(s)}</li>`).join('')}</ul>
    ${breakdown([...resources.map(r => line(resourceText[r], delta(state.journal.slice(-advance.count).reduce((n, entry) => n + entry.delta[r], 0)))),
      line(t.population, delta(state.journal.slice(-advance.count).reduce((n, entry) => n + entry.population, 0)))])}</div>` : ''}
    <h3>${t.monthless(last.year)}</h3>${yearEntry(last)}
    ${state.journal.length > 1 && !all ? btn(t.readAll, 'all-years', '', 'quiet', 'journal') : ''}
    ${all ? state.journal.slice(0, -1).reverse().map(entry =>
      `<details><summary>${t.monthless(entry.year)}</summary>${yearEntry(entry)}</details>`).join('') : ''}`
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
      ${btn(`${t.negotiate} · ${negotiationCost(state)} ${resourceText.coins}`, 'resolve', 'negotiate', 'primary')}
      ${btn(`${t.repress} · ${rules.repressionLoss} ${t.warriors.toLowerCase()}`, 'resolve', 'repress', 'quiet')}
      ${btn(`${t.concede} · ${rules.concessionCost} ${t.influence.toLowerCase()}`, 'resolve', 'concede', 'quiet')}
      ${breakdown([line(resourceText.coins, state.stock.coins), line(t.warriors, state.warriors), line(t.influence, state.influence)])}
    </div>`
}
