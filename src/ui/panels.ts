import {projection} from '../game/veritas'
import { detailedYears, type StorageStatus } from '../game/save'
import { buildings, effectLevels, levelUnits, type BuildingKind } from '../data/buildings'
import { districts } from '../data/districts'
import { resources, rules, taxBands, type Resource } from '../data/rules'
import { buildingText, districtText, eraText, errors, resourceText, t, taxText } from '../data/text'
import { effectText, unlockText } from '../data/text-buildings'
import { cost, duration, negotiationCost, salvage, workError, activeWorkCount, workEta, builderCount, buildingMaintenance, storageBonus } from '../game/city'
import type { ModKey } from '../game/contracts'
import { reqsFor } from '../game/headquarters'
import type { Slot, State, Stop, YearReport } from '../game/types'
import { emptyArmy, upkeep as armyUpkeep, type ArmyState } from '../game/army'
import { economy, eraOf, happinessFactor, populationForecast, soldierUpkeep } from '../game/year'
import './windows.css'
import './buildings.css'
import { buildingArt } from './building-art'
import { breakdown, btn, delta, line, num, percent, resLabel, stopLabel } from './format'
import { costChips, headquarters, reqChips, reqMissingLine, timeChip } from './headquarters'
import { icon, type Icon } from './icons'
import { journalNews } from './news'

export const buildingIcon: Record<BuildingKind, Icon> = {
  forum: 'city', house: 'house', farm: 'farm', sawmill: 'sawmill', quarry: 'quarry', granary: 'granary', wall: 'wall',
  barracks: 'barracks', stables: 'horse', smithy: 'anvil', market: 'market', curia: 'curia', academy: 'academy', library: 'library',
  temple: 'temple', statue: 'statue', port: 'ship', baths: 'baths', aqueduct: 'aqueduct',
}
const w = {
  toLevel: (n: number) => `${t.upgrade} a nivel ${num(n)}`,
  noUpgrade: 'Este edificio ha alcanzado el nivel máximo.',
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
  const buildingsCoins = Math.round(state.buildings.reduce((n, b) => n + buildingMaintenance(b.kind, b.level), 0) * k)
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
const row = (ic: Icon, label: string, value: string | number) =>
  `<div class="row"><span class="row-icon">${icon(ic)}</span><dt>${label}</dt><dd>${typeof value === 'number' ? num(value) : value}</dd></div>`

/** «Construir»: la lista de obras (ver headquarters.ts). Se queda aquí con su nombre de siempre para las hojas que la abren. */
export const catalog = (state: State, focus = '') => headquarters(state, focus)

export function buildingPanel(state: State, id: number, confirm: boolean) {
  const b = state.buildings.find(b => b.id === id)
  if (!b) return `<p>${errors.building}</p>`
  const info = buildings[b.kind]
  const e = economy(state)
  const work = state.works.find(w => w.building === id)
  const next = b.level + 1
  const hasNext = next <= rules.buildingLevelLimit
  const problem = workError(state, b.kind, next, b)
  const name = buildingText[b.kind][0]
  const reqs = reqsFor(state, b.kind, next, b)
  // «Ahora → Nivel siguiente» de lo que da el edificio, en una sola lista.
  const change = (now: number | string, after: number | string, unit = '') => hasNext ? `${now} → ${after}${unit}` : `${now}${unit}`
  const projected = hasNext ? economy({ ...state, buildings: state.buildings.map(building => building.id === id ? { ...building, level: next } : building) }) : e
  const output = info.output?.resource
  const effects = [
    output ? row(output, 'Producción anual de la ciudad', change(num(e.gross[output]), num(projected.gross[output]), ` ${resourceText[output]}`)) : '',
    info.output ? row('people', t.required, change(num(Math.round(info.output.workers * levelUnits(b.kind, b.level))), num(Math.round(info.output.workers * levelUnits(b.kind, next))))) : '',
    info.housing ? row('people', t.housing, change(num(e.housing), num(projected.housing), ` ${t.population.toLowerCase()}`)) : '',
    ...(info.storage ? resources.flatMap(r => info.storage?.[r] ? [row(r, `Almacén de ${resourceText[r].toLowerCase()}`,
      change(num(storageBonus(b.kind, info.storage[r] ?? 0, b.level)), num(storageBonus(b.kind, info.storage[r] ?? 0, next))))] : []) : []),
    info.defense ? row('wall', t.defense, change(num(info.defense * b.level), num(info.defense * next))) : '',
    ...Object.entries(info.perLevel ?? {}).map(([k, v]) => {
      const [label, kind] = effectText[k as ModKey] ?? [k, 'flat']
      const show = (n: number) => { const x = v * effectLevels(b.kind, n); const r = kind === 'pct' ? Math.round(x * 1000) / 10 : Math.round(x * 100) / 100; return `${r > 0 ? '+' : ''}${num(r)}${kind === 'pct' ? ' %' : ''}` }
      return row('tier', label, change(show(b.level), show(next)))
    }),
    row('coins', t.maintenance, change(num(buildingMaintenance(b.kind, b.level)), num(buildingMaintenance(b.kind, next)), ` ${resourceText.coins}`)),
  ].join('')
  const upgrade = work ? `<div class="notice work-notice">${icon('build')}<div><strong>${work.waiting ? 'En espera' : t.pending} · ${t.level} ${work.target}</strong>
      <span>${icon('time')} ${t.turns(workEta(state, work))}</span></div></div>`
    : !hasNext ? `<p class="notice">${w.noUpgrade}</p>` : `<section class="upgrade-card">
      <h4 class="card-title"><span>${icon('upgrade')}</span>${w.toLevel(next)}</h4>
      <div class="sub">${t.requirements}</div>${reqs.length ? reqChips(reqs) : `<p class="hq-empty">${t.none}</p>`}
      ${reqMissingLine(reqs)}
      <div class="sub">${t.cost}</div>${costChips(cost(b.kind, next, state), state.stock)}
      <div class="sub">${t.duration}</div><div class="chips">${timeChip(duration(b.kind, next))}</div>
      ${problem && !reqs.some(r => !r.met) ? `<p class="blocked why">${icon('alert')}${errors[problem]}</p>` : ''}
      ${problem ? `<button type="button" class="cta primary" disabled>${icon('build')}<span>${w.toLevel(next)} · ${reqs.some(r=>!r.met)?'Faltan requisitos':errors[problem]}</span></button>`
        : btn(w.toLevel(next), 'upgrade', String(id), 'primary cta', 'upgrade')}
    </section>`
  return `<div class="window building-window">
    <header class="hero">${buildingArt(b.kind, b.level, name)}
      <span class="level-seal" role="img" aria-label="${t.level} ${num(b.level)}"><b>${b.level || '·'}</b><small>${t.level}</small></span>
      <div class="plaque"><span class="kicker">${b.kind === 'wall' ? t.wallRing : districtText[b.district]}</span><h3>${name}</h3></div></header>
    <p class="flavor">${buildingText[b.kind][1]}</p>
    <section class="effects"><p class="item-unlocks">${unlockText[b.kind]}</p><dl class="rows">${effects}</dl></section>
    ${upgrade}
    ${b.kind === 'forum' ? btn('Ver todas las obras', 'catalog', '', 'quiet', 'build') : ''}
    ${work || b.kind === 'forum' ? '' : `<div class="button-row">${btn(confirm ? t.confirmDemolition : t.demolish, confirm ? 'demolish' : 'confirm-demolition', String(id), 'quiet danger', 'close')}</div>
      ${confirm ? `<p class="blocked">${t.recovery}</p>${costChips(salvage(b))}` : ''}`}
  </div>`
}

export function taxes(state: State) {
  const e = economy(state)
  return `<p class="notice">Impuestos mínimos reducen la recaudación. Los máximos aumentan la corrupción y el riesgo de revuelta. Saldo previsto al cierre · ${delta(projection(state).state.stock.coins-state.stock.coins)}</p><label class="control tax-control">${taxText[state.tax]}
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
      return btn(`${buildingText[b.kind][0]} · ${t.level} ${num(w.target)} <small>${t.turns(workEta(state, w))}</small>`, 'building', String(b.id), 'work-row', 'build')
    }).join('') : `<div class="work-empty">${icon('build')}${t.ready}</div>`}
    </div>
    ${next ? `<div class="district-next"><span>${t.districts}</span><strong>${districtText[next.id]}</strong>
      <progress value="${state.people}" max="${next.population}"></progress>${btn(`${num(state.people)} / ${num(next.population)} ${t.population.toLowerCase()}`, 'metric', 'population', 'quiet', 'people')}</div>` : ''}
    ${state.buildings.length ? `<details class="city-buildings"><summary>Edificios · ${num(state.buildings.length)}</summary>
      ${state.buildings.map(b => btn(`${buildingText[b.kind][0]} · ${b.level ? `${t.level} ${num(b.level)}` : t.pending}`,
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
    line(t.elapsed, state.journal.length)])
  const source: Record<Resource, string> = {
    wheat: 'La Granja produce trigo. Su cosecha depende de los trabajadores disponibles y la felicidad.',
    wood: 'La Serrería produce madera para obras y reclutamiento.',
    stone: 'La Cantera produce piedra. Puedes construir la primera sin gastar piedra.',
    iron: 'Compra hierro en el Mercado o impórtalo por una ruta desde Etruria. También puedes obtenerlo si surge la oportunidad de explotar una mina.',
    coins: 'Los impuestos y las ventas aportan denarios. El mantenimiento y la administración los consumen.',
  }
  const r = id as Resource
  const split = upkeepSplit(state, e)
  const forecastNet = e.gross[r] + (r === 'coins' ? e.netTaxes - split.coins : r === 'wheat' ? -e.grain - e.wheatForMarket : 0)
  const afterStorage = Math.min(e.caps[r], Math.max(0, state.stock[r] + forecastNet))
  const projected=projection(state)
  const projectedStock = projected.count?projected.state.stock[r]:r === 'wheat' ? Math.max(0, afterStorage - split.units.wheat) : afterStorage
  return `<p class="notice">${source[r]}</p>` + breakdown([
    line(resLabel(r), `${num(state.stock[r])} / ${num(e.caps[r])}`),
    line(t.lastChange, last ? delta(last.delta[r]) : t.none),
    line(t.basicProduction, e.base[r]), line(t.productivity, `×${num(e.mood.productivity)}`),
    line(t.coverage, percent(e.cover * 100)), line(t.effective, e.gross[r]),
    r === 'wheat' && e.wheatPotential > e.gross.wheat ? line('Cosecha potencial', e.wheatPotential) : '',
    r === 'wheat' && e.wheatForMarket ? line('Venta automática prevista', delta(-e.wheatForMarket)) : '',
    r === 'wheat' ? line(up.people, delta(-split.peopleGrain)) + line(up.troops, delta(-split.troopGrain)) + line(t.grainUse, delta(-(e.grain + split.units.wheat))) : '',
    r === 'coins' ? line(t.taxPreview, e.netTaxes) + line(up.buildings, delta(-split.buildingsCoins)) + line(up.admin, delta(-split.adminCoins)) + line(up.militia, delta(-split.militiaCoins))
      + line(up.army, delta(-split.armyCoins)) + line(up.total, delta(-split.coins)) : '',
    line(t.forecast, delta(projectedStock - state.stock[r])),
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
    ${all && state.journal.length > detailedYears ? `<p class="notice">Los últimos ${num(detailedYears)} años conservan las noticias completas en el guardado. Para los anteriores se guarda el balance anual.</p>` : ''}
    ${all ? state.journal.slice(0, -1).reverse().map(entry =>
      `<details><summary>${t.monthless(entry.year)}</summary>${yearEntry(entry)}${chronicle(entry)}</details>`).join('') : ''}`
}
export function slotPanel(states: Map<Slot, State>, selected: Slot,
  protectedSlots: ReadonlyMap<Slot, string | undefined> = new Map(),
  status: (slot: Slot) => StorageStatus | 'saving' = () => 'saved') {
  const temporary = protectedSlots.has(selected)
  const intro = temporary
    ? '<div class="notice" role="alert">No hay ranuras disponibles. Esta partida es temporal. Exporta una copia antes de cerrar.' +
      btn('Exportar partida temporal', 'export', 'session', 'quiet') + '</div>'
    : '<p class="notice" role="status">' + t[status(selected)] + ' · ' + t.slot + ' ' + selected + '</p>'
  return intro + rules.slots.map(slot => {
    if (protectedSlots.has(slot)) {
      return `<div class="card slot"><h3>${t.slot} ${slot} · No se puede leer</h3>
        <p>La ranura está protegida. No se modificará su contenido.</p>
        ${protectedSlots.get(slot) !== undefined ? btn('Exportar texto original', 'export', String(slot), 'quiet') : ''}</div>`
    }
    const saved = states.get(slot)
    return `<div class="card slot"><h3>${t.slot} ${slot} · ${saved ? slot === selected ? t.current : t.monthless(saved.year) : t.empty}</h3>
      ${saved ? `<p>${t.monthless(saved.year)} · ${num(saved.people)} ${t.population.toLowerCase()}</p>` : ''}
      ${saved && slot !== selected && status(slot) !== 'saved' ? '<p>' + t[status(slot)] + '</p>' : ''}
      <div class="button-row">
      ${!saved && !temporary ? btn('Guardar copia aquí', 'save-copy', String(slot), 'quiet') : ''}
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
