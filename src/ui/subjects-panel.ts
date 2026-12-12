// Panel de ciudades sometidas (HTML en cadena): cultura y límite, tarjetas con lealtad, guarnición y mejora de estatus.
// Todas las acciones llevan el prefijo `subject-`. `handleSubjectAction` aplica la acción y devuelve el nuevo estado.
import type { Mods, RegionId } from '../game/contracts'
import {
  cultureLevel, garrisonRatio, loyaltyChange, maxCities, romanizationOf, nextStatus, revolt, setGovernor, setTribute, startUpgrade, SubjectFault,
  subjectRules, tributeOf, upgradeCost, validateUpgrade,
  type Subject, type SubjectsFacts, type SubjectsState, type SubjectsWallet, type TributeLevel,
} from '../game/subjects'
import type { Stock } from '../data/rules'
import { loyaltyText, regionLabel, statusText, subjectErrors, tributeText, tt } from '../data/text-trade'
import { conquestUi as cu } from '../data/text-conquest'
import { breakdown, btn, delta, line, num, percent, res } from './format'

export type Hero = { id: string; name: string }
export type SubjectsView = {
  slice: SubjectsState
  facts: SubjectsFacts
  wallet: SubjectsWallet
  mods?: Mods
  /** Héroes que pueden gobernar. */
  heroes?: Hero[]
  regionName?: (id: RegionId) => string
}
export type SubjectResult = {
  slice: SubjectsState
  stock?: Partial<Stock>
  /** Variación de habitantes (colonos enviados). */
  people?: number
  error?: string
}

const modNames: Partial<Record<keyof Mods, string>> = {
  'production.wheat': 'trigo', 'production.wood': 'madera', 'production.stone': 'piedra', 'production.iron': 'hierro',
  'production.coins': 'denarios', taxes: 'impuestos', happiness: 'felicidad', growth: 'crecimiento', research: 'investigación',
  culture: 'cultura', influence: 'influencia', loyalty: 'lealtad', tradeIncome: 'comercio', defense: 'defensa',
}
const flat = new Set<keyof Mods>(['happiness', 'influence', 'loyalty'])
export const modsText = (mods: Mods) => (Object.entries(mods) as [keyof Mods, number][]).filter(([, v]) => v)
  .map(([k, v]) => `${v > 0 ? '+' : '−'}${num(Math.round(Math.abs(flat.has(k) ? v : v * 100) * 10) / 10)}${flat.has(k) ? '' : ' %'} ${modNames[k] ?? k}`).join(' · ')
const names = (view: SubjectsView) => view.regionName ?? regionLabel
const tone = (loyalty: number) => loyalty < subjectRules.loyalty.revoltBelow ? 'low' : loyalty < 50 ? 'mid' : 'high'

export function culturePanel(view: SubjectsView) {
  const c = cultureLevel(view.facts.culture)
  const cap = maxCities(view.facts.culture)
  return `<section class="card subjects-culture">
    ${breakdown([line(tt.cultureLevel, c.level), line(tt.cities, `${view.slice.cities.length} / ${cap}`)])}
    <div class="bar" role="progressbar" aria-label="${tt.cultureProgress}" aria-valuemin="0" aria-valuemax="${c.needed}" aria-valuenow="${Math.round(c.into)}">
      <span style="width:${Math.min(100, Math.round(c.into / c.needed * 100))}%"></span></div>
    <p class="subjects-meta">${tt.cultureProgress}: ${num(Math.round(c.into))} / ${num(c.needed)}</p></section>`
}

/** Aviso de guarnición corta y atajos para dejar tropas (la acción la atiende la hoja `settle`). */
const garrisonActions = (region: RegionId, missing: number) => `<div class="subject-garrison">
  <p class="blocked">${cu.warnRegion(missing)}</p>
  <div class="button-row">${btn(cu.leave(missing), 'garrison-leave', `${region}/${missing}`, 'quiet', 'shield')}${btn(cu.send(missing), 'garrison-send', `${region}/${missing}`, 'quiet', 'army')}${btn('Elegir…', 'settle-garrison', region, 'quiet', 'provinces')}</div></div>`
function cityCard(view: SubjectsView, city: Subject) {
  const { facts, wallet } = view
  const g = facts.garrisons[city.region]
  const ratio = garrisonRatio(facts, city.region)
  const risk = revolt(city, facts)
  const change = loyaltyChange(city, facts, view.slice.cities.length > maxCities(facts.culture))
  const next = nextStatus(city.status)
  const error = validateUpgrade(view.slice, city.region, facts, wallet)
  const cost = next && next !== 'ally' ? upgradeCost(view.slice, next) : undefined
  const passive = modsText(Object.fromEntries(Object.entries(facts.regions[city.region]?.mods ?? {}).map(([k, v]) => [k, v * subjectRules.status[city.status].passive])))
  const loyalty = Math.round(city.loyalty)
  const admin = facts.regions[city.region]?.admin ?? 0
  const tribute = tributeOf(city, facts, view.mods).net
  const pacifying = Math.max(0, subjectRules.loyalty.pacifyYears - city.years)
  const governor = city.governor ? facts.governors?.[city.governor] : undefined
  return `<article class="card subject-card" data-tone="${tone(city.loyalty)}">
    <header><h4>${names(view)(city.region)}</h4><span class="tag">${statusText[city.status][0]}</span></header>
    ${btn('Gobierno local', 'civic-open', city.region, 'quiet', 'town')}
    <p class="subjects-meta">${statusText[city.status][1]} · ${tt.yearsIn(city.years)}</p>
    <div class="subject-loyalty"><span>${tt.loyalty}</span>
      <div class="bar loyalty-${tone(city.loyalty)}" role="progressbar" aria-label="${tt.loyalty}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${loyalty}">
        <span style="width:${loyalty}%"></span></div><b>${loyalty}</b>
      <small class="${change.total < 0 ? 'loss' : 'gain'}">${change.total > 0 ? '+' : change.total < 0 ? '−' : ''}${num(Math.round(Math.abs(change.total) * 10) / 10)}</small></div>
    ${breakdown([
      line(tt.garrison, `<span class="${ratio < 1 ? 'loss' : ''}">${tt.garrisonNeed(g?.present ?? 0, g?.required ?? 0)}</span>`),
      line('Romanización', `${Math.round(romanizationOf(city))} %`),
      line('Tributo anual', delta(tribute)),
      line('Administración anual', delta(-admin)),
      line('Saldo anual en denarios', delta(tribute - admin)),
      pacifying ? line('Pacificación', `${num(pacifying)} años con una penalización de guarnición reducida`) : '',
      passive ? line(tt.passive, passive) : '',
      risk > 0 ? line(tt.revoltRisk, `<span class="loss">${percent(Math.round(risk * 100))}</span>`) : '',
    ])}
    ${g && g.present < g.required ? garrisonActions(city.region, g.required - g.present) : ''}
    <details class="subject-why"><summary>${tt.loyalty}</summary>${breakdown((Object.entries(change.parts) as [keyof typeof loyaltyText, number][])
      .filter(([, v]) => v).map(([k, v]) => line(loyaltyText[k], `${v > 0 ? '+' : '−'}${num(Math.round(Math.abs(v) * 10) / 10)}`)))}</details>
    <div class="subject-tribute" role="group" aria-label="${tt.tribute}">${([0, 1, 2] as TributeLevel[]).map(level =>
      `<button type="button" class="${level === city.tribute ? 'primary' : 'quiet'}" aria-pressed="${level === city.tribute}" data-action="subject-tribute" data-value="${city.region}/${level}">${tributeText[level]}</button>`).join('')}</div>
    <label class="control">${tt.governor}
      <select data-change="subject-governor" data-region="${city.region}">
        <option value="">${tt.noGovernor}</option>
        ${(view.heroes ?? []).map(h => `<option value="${h.id}" ${h.id === city.governor ? 'selected' : ''}>${h.name}</option>`).join('')}
      </select></label>
    ${governor?.corrupt ? `<p class="blocked">${tt.corruptGovernor}</p>` : ''}
    ${city.upgrade ? `<p class="notice">${tt.upgrading(city.upgrade.years)} → ${statusText[city.upgrade.to][0]}</p>` : next && next !== 'ally' ? `
      <div class="subject-upgrade">
        ${cost ? breakdown([line(tt.cost, res('coins', cost.coins, { label: true })), cost.colonists ? line(tt.colonists, num(cost.colonists)) : '']) : ''}
        ${error ? `<p class="blocked">${subjectErrors[error]}</p>` : ''}
        <button type="button" class="primary" data-action="subject-upgrade" data-value="${city.region}" ${error ? 'disabled' : ''}>
          <span>${tt.upgradeTo(statusText[next][0])}</span></button></div>` : ''}
  </article>`
}

export function subjectsPanel(view: SubjectsView) {
  const { slice } = view
  return `<div class="subjects">${culturePanel(view)}
    ${slice.cities.length ? slice.cities.map(c => cityCard(view, c)).join('') : `<p class="subjects-meta">${tt.noSubjects}</p>`}
    ${slice.rebels.length ? `<h3>${tt.rebels}</h3>${slice.rebels.map(r =>
      `<article class="card subject-card" data-tone="low"><header><h4>${names(view)(r.region)}</h4><span class="tag">${num(Math.abs(r.year))} · ${num(r.troops)} ${tt.troops}</span></header></article>`).join('')}` : ''}
  </div>`
}

export const isSubjectCommand = (command: string) => command.startsWith('subject-')
/**
 * Ejecuta una acción `subject-*`: `subject-upgrade` (región), `subject-tribute` (`región/nivel`),
 * `subject-governor` (`región/héroe`, héroe vacío = sin gobernador; en un selector pasa `dataset.region + '/' + value`).
 */
export function handleSubjectAction(view: SubjectsView, command: string, value = ''): SubjectResult {
  const same: SubjectResult = { slice: view.slice }
  try {
    const [region, rest = ''] = value.split('/') as [RegionId, string | undefined]
    switch (command) {
      case 'subject-upgrade': {
        const r = startUpgrade(view.slice, region, view.facts, view.wallet)
        return { slice: r.slice, stock: r.stock, people: r.people }
      }
      case 'subject-tribute': return { slice: setTribute(view.slice, region, Number(rest) as TributeLevel) }
      case 'subject-governor': return { slice: setGovernor(view.slice, region, rest || undefined, view.facts) }
      default: return same
    }
  } catch (error) {
    if (error instanceof SubjectFault) return { ...same, error: subjectErrors[error.code] }
    throw error
  }
}
