import { researchRules, branches, techFromYear, techIds, techs, techTeaserYears, type Branch, type TechData, type TechId } from '../data/techs'
import { branchText, flatMods, modText, researchText, techText, unlockText } from '../data/text-research'
import { laws } from '../data/laws'
import { tacticText, unitText } from '../data/text-army'
import { units } from '../data/units'
import { tactics, type TacticId } from '../data/tactics'
import { buildingText, eraText } from '../data/text'
import type { Era, Mods, ModKey } from '../game/contracts'
import {
  activeTechs, queueError, queueTech, dequeueTech, researchPoints, researchSlots, techCost, techStatus, yearsToNextEra,
  type ResearchState,
} from '../game/research'
import { yearLabel } from '../data/text-politics'
import { btn, delta, num } from './format'
import { icon } from './icons'

/** Contexto que el motor pasa al panel; la rama seleccionada la guarda quien pinta (pestañas). */
export type ResearchInfo = {
  era: Era
  year: number
  academy: number
  library: number
  mods: Mods
  bonus?: number
  branch: Branch
}

const isBranch = (value: string): value is Branch => (branches as readonly string[]).includes(value)
const isTech = (value: string): value is TechId => Object.hasOwn(techs, value)
const name = (id: string) => techText[id as TechId][0]

const effect = ([key, value]: [string, number]) => {
  const flat = flatMods.includes(key as ModKey)
  return `<li>${flat ? delta(value) : `${delta(Math.round(value * 1000) / 10)} %`} ${modText[key as ModKey]}</li>`
}
const unitAliases: Record<string, string> = {
  phalanx: 'phalanxServian', eques: 'equites', cretanArcher: 'cretanArchers', legionary: 'cohortLegionary',
  gallicCavalry: 'gallicAuxCavalry', sagittarius: 'sagittarii', scorpio: 'scorpion', ala: 'alaeAuxiliary',
  vexillatio: 'vexillation', mountedArcher: 'horseArcher', foederatus: 'foederati',
  hastatus: 'hastati', princeps: 'principes', triarius: 'triarii',
}
const extraBuildings: Record<string, string> = {
  siegeWorkshop: 'Taller de asedio', shipyard: 'Puerto', praetorianCamp: 'Campamento pretoriano',
}
function unlockName(kind: keyof typeof unlockText, id: string, era: Era) {
  if (kind === 'units') {
    const key = unitAliases[id] ?? id
    const from = units[key]?.era
    const label = key === 'quinquereme' ? 'Quinquerreme' : unitText[key]?.[0]
    return label && from !== undefined
      ? `${label}${from > era ? ` (a partir de ${eraText[from]})` : ''}`
      : 'Unidad de época posterior'
  }
  if (kind === 'tactics') {
    const key = id as TacticId
    const from = tactics[key]?.req.era
    const label = tacticText[key]?.[0] ?? 'Táctica avanzada'
    return from !== undefined && from > era ? `${label} (a partir de ${eraText[from]})` : label
  }
  if (kind === 'laws') return laws.find(law => law.id === id)?.name ?? 'Ley de época posterior'
  return (buildingText as Record<string, readonly string[]>)[id]?.[0] ?? (extraBuildings[id] ? `${extraBuildings[id]} (infraestructura militar)` : 'Edificio de época posterior')
}
const unlocks = (tech: TechData, era: Era) => Object.entries(tech.unlocks ?? {}).filter(([, ids]) => ids.length).map(([kind, ids]) => {
  const key = kind as keyof typeof unlockText
  return `<p class="research-unlock"><strong>${unlockText[key]}:</strong> ${ids.map(id => unlockName(key, id, era)).join(', ')}</p>`
}).join('')

function lockReason(slice: ResearchState, tech: TechData, info: ResearchInfo) {
  const status = techStatus(slice, tech.id, info.era, yearsToNextEra(info.year), info.year)
  if (status.ok || status.reason === 'maxed') return ''
  if (status.reason === 'date') return researchText.dateLocked(yearLabel(status.from))
  return status.reason === 'era' ? researchText.eraLocked(eraText[status.era]) : researchText.requires(status.missing.map(name).join(', '))
}

function card(slice: ResearchState, tech: TechData, info: ResearchInfo, points: number) {
  const have = slice.done[tech.id] ?? 0
  const maxed = have >= tech.levels
  const lvl = Math.min(have + 1, tech.levels)
  const cost = techCost(tech.id, lvl)
  const progress = slice.progress[tech.id] ?? 0
  const queued = slice.queue.includes(tech.id)
  const reason = maxed ? '' : lockReason(slice, tech, info)
  const error = maxed || reason ? undefined : queueError(slice, tech.id, info.era, yearsToNextEra(info.year), info.year)
  const eta = points > 0 ? researchText.years(Math.ceil((cost - progress) / points)) : '—'
  const action = maxed ? `<p class="research-state">${icon('check')} ${researchText.maxed}</p>`
    : reason ? `<p class="blocked research-reason">${icon('lock')} ${reason}</p>`
    : queued ? `<p class="research-state">${researchText.queued}</p>`
    : error === 'full' ? `<button type="button" class="quiet" disabled>${researchText.queueFull}</button>`
    : btn(researchText.research, 'research-queue', tech.id, 'primary', 'research')
  return `<article class="card research-card" data-state="${maxed ? 'done' : reason ? 'locked' : queued ? 'queued' : 'open'}">
    <div class="research-card-head"><h3>${techText[tech.id as TechId][0]}</h3>
      <span class="research-level" aria-label="${researchText.level}">${have} / ${tech.levels}</span></div>
    <p>${techText[tech.id as TechId][1]}</p>
    <p class="research-era">Época de la tecnología · ${eraText[tech.era]}${tech.naval ? ' · Rama naval' : ''}</p>
    <ul class="research-effects" aria-label="${researchText.effects}">${Object.entries(tech.mods).map(effect).join('')}</ul>
    ${unlocks(tech, info.era)}
    ${maxed ? '' : `<p class="research-cost">${researchText.cost}: ${num(cost)} · ${eta}${progress ? ` · ${num(Math.floor(progress))} / ${num(cost)}` : ''}</p>`}
    ${action}</article>`
}

function queueList(slice: ResearchState, slots: number, points: number) {
  if (!slice.queue.length) return `<p class="research-empty">${researchText.queueEmpty}</p>`
  const active = activeTechs(slice, slots)
  return `<ol class="research-queue">${slice.queue.map(id => {
    const lvl = (slice.done[id] ?? 0) + 1
    const cost = techCost(id, lvl)
    const progress = slice.progress[id] ?? 0
    const on = active.includes(id)
    return `<li class="research-queued" data-active="${on}"><div><strong>${name(id)}${techs[id as TechId].levels > 1 ? ` · ${researchText.level} ${lvl}` : ''}</strong>
      <small>${on ? researchText.active : researchText.waiting}${on && points > 0 ? ` · ${researchText.years(Math.ceil((cost - progress) / (points / active.length)))}` : ''}</small>
      <progress value="${progress}" max="${cost}"></progress></div>
      ${btn(researchText.remove, 'research-dequeue', id, 'quiet', 'trash')}</li>`
  }).join('')}</ol>`
}

export function researchPanel(slice: ResearchState, info: ResearchInfo) {
  const points = researchPoints(info, info.mods)
  const slots = researchSlots(info.library)
  // Lo que aún no existe históricamente (a más de `techTeaserYears` años) ni se enseña.
  const list = techIds.map(id => techs[id]).filter(t => t.branch === info.branch && (slice.done[t.id] || slice.queue.includes(t.id) || techFromYear(t.id as TechId) - info.year <= techTeaserYears))
  return `<section class="research">
    <div class="panel-top"><span class="overline">${researchText.title}</span>
      <h2>${num(Math.round(points * 10) / 10)} <small>${researchText.points}</small></h2>
      <p>${researchText.slots(slots)} · ${researchText.queue} ${slice.queue.length}/${researchRules.queueMax}</p></div>
    <h3>${researchText.queue}</h3>${queueList(slice, slots, points)}
    <div class="research-tabs" role="tablist">${branches.map(b =>
      `<button type="button" role="tab" data-action="research-branch" data-value="${b}" aria-selected="${b === info.branch}">${branchText[b]}</button>`).join('')}</div>
    <div class="research-list">${list.length ? list.map(t => card(slice, t, info, points)).join('') : `<p class="research-empty">${researchText.noTechs}</p>`}</div>
  </section>`
}

/**
 * Procesa las acciones `research-*`. Devuelve el nuevo estado o `undefined` si la acción no cambia el estado
 * (por ejemplo `research-branch`, que solo cambia la pestaña: la guarda quien pinta) o no es válida.
 */
export function handleResearchAction(action: string, value: string, slice: ResearchState, info: ResearchInfo): ResearchState | undefined {
  if (action === 'research-queue' && isTech(value) && !queueError(slice, value, info.era, yearsToNextEra(info.year), info.year)) {
    return queueTech(slice, value, info.era, yearsToNextEra(info.year), info.year)
  }
  if (action === 'research-dequeue' && slice.queue.includes(value)) return dequeueTech(slice, value)
  return undefined
}
/** Rama elegida con `research-branch`, o `undefined` si la acción no es esa. */
export const researchBranchAction = (action: string, value: string) => action === 'research-branch' && isBranch(value) ? value : undefined
