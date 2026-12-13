// «Construir» como el edificio principal de Guerras Tribales: una sola lista con todos los edificios, el nivel actual,
// coste y plazo del siguiente nivel y una fila de requisitos (edificio + nivel) en verde (cumplido) o rojo (falta).
import { rules, resources, type Resource } from '../data/rules'
import { buildingText, districtText, eraText, errors, resourceText, t } from '../data/text'
import { unlockText } from '../data/text-buildings'
import { activeWorkCount, builderCount, workEta } from '../game/city'
import { hqEntries, type HqEntry, type Req } from '../game/headquarters'
import type { State } from '../game/types'
import './buildings.css'
import { buildingArt } from './building-art'
import { btn, num } from './format'
import { icon } from './icons'

const hq = {
  title: 'Obras en marcha', free: 'Constructores libres', none: 'No hay obras en marcha.', waiting: 'En espera',
  level: (n: number) => `Nivel ${num(n)}`, unbuilt: 'Sin construir',
  build: 'Construir', toLevel: (n: number) => `Mejorar a nivel ${num(n)}`,
  max: 'Nivel máximo', working: (n: number) => `En obra · nivel ${num(n)}`, missing: 'Falta', have: 'tienes', need: 'Requisitos',
  short: 'Falta', held: 'Tienes', time: 'Duración',
} as const

/** Etiqueta corta de un requisito, tal como va en el chip («Foro 3»). */
export function reqLabel(r: Req): string {
  switch (r.type) {
    case 'building': return `${buildingText[r.building][0]} ${num(r.level)}`
    case 'era': return `Época: ${eraText[r.era]}`
    case 'people': return `${num(r.have)} / ${num(r.need)} hab.`
    case 'district': return `Barrio ${districtText[r.district]}`
  }
}
/** Lo que falta, con exactitud («Cuartel, nivel 2 (tienes 1)»). */
export function reqMissing(r: Req): string {
  switch (r.type) {
    case 'building': return `${buildingText[r.building][0]}, nivel ${num(r.level)} (${hq.have} ${r.have})`
    case 'era': return `la época «${eraText[r.era]}»`
    case 'people': return `${num(r.need)} habitantes (hay ${num(r.have)})`
    case 'district': return `el barrio ${districtText[r.district]}, con ${num(r.population)} habitantes (hay ${num(r.have)})`
  }
}

/** Chips «Foro 3 ✓» / «Cuartel 2 ✗». */
export const reqChips = (reqs: readonly Req[]) => reqs.length ? `<ul class="reqs" aria-label="${hq.need}">${reqs.map(r =>
  `<li class="req ${r.met ? 'ok' : 'no'}" title="${r.met ? '' : `${hq.missing}: ${reqMissing(r)}`}"><span class="req-name">${reqLabel(r)}</span>`
  + `<b class="req-mark" aria-label="${r.met ? 'cumplido' : 'falta'}">${r.met ? '✓' : '✗'}</b></li>`).join('')}</ul>` : ''
const nextAction = (req: Req) => {
  switch (req.type) {
    case 'building': return req.have === 0 && req.level === 1 ? `Construye ${buildingText[req.building][0]}`
      : `Sube ${buildingText[req.building][0]} a nivel ${num(req.level)}`
    case 'era': return `Avanza hasta ${eraText[req.era]}`
    case 'people': return `Alcanza ${num(req.need)} habitantes`
    case 'district': return `Alcanza ${num(req.population)} habitantes para abrir ${districtText[req.district]}`
  }
}
export const reqMissingLine = (reqs: readonly Req[]) => {
  const missing = reqs.filter(r => !r.met)
  return missing.length ? `<p class="req-missing">${icon('lock')}<span>${missing.map(nextAction).join(' · ')}.</span></p>` : ''
}

export const costChips = (cost: Partial<Record<Resource, number>>, stock?: Record<Resource, number>) => `<div class="chips">${resources.filter(r => cost[r]).map(r => {
  const need = cost[r]!
  const lack = stock ? Math.max(0, need - stock[r]) : 0
  return `<span class="chip res-${r} ${stock ? (lack ? 'short' : 'ok') : ''}" title="${resourceText[r]}${stock ? ` · ${hq.held} ${num(stock[r])}` : ''}">
    <span class="chip-icon">${icon(r)}</span><b>${num(need)}</b> <span>${resourceText[r]}</span>${stock ? `<small>${lack ? `${hq.short} ${num(lack)}` : '✓'}</small>` : ''}</span>`
}).join('') || `<span class="chip">${t.none}</span>`}</div>`
export const timeChip = (years: number) => `<span class="chip time" title="${hq.time}"><span class="chip-icon">${icon('time')}</span><b>${t.turns(years)}</b></span>`

function row(state: State, e: HqEntry) {
  const name = buildingText[e.kind][0]
  const level = e.level ? hq.level(e.level) : e.work ? hq.working(e.work.target) : hq.unbuilt
  const label = e.action === 'build' ? hq.build : hq.toLevel(e.nextLevel)
  const action = e.status === 'max' ? `<p class="hq-state done">${icon('check')}${hq.max}</p>`
    : e.status === 'busy' ? `<p class="hq-state">${icon('build')}${e.work ? `${hq.working(e.work.target)} · ${t.turns(workEta(state, e.work))}` : errors.work}</p>`
    : e.status === 'ready' ? `<button type="button" class="primary place-button" data-action="${e.action === 'build' ? 'build' : 'upgrade'}" data-value="${e.action === 'build' ? e.kind : e.target!.id}">${icon('build')}<span>${label}</span></button>`
    : `${e.status === 'poor' && e.error ? `<p class="blocked">${errors[e.error]}</p>` : e.status === 'locked' && !e.reqs.some(r => !r.met) && e.error ? `<p class="blocked">${errors[e.error]}</p>` : ''}
       <button type="button" class="quiet place-button" disabled>${icon(e.status === 'locked' ? 'lock' : 'build')}<span>${label}</span></button>`
  const priced = e.status !== 'max' && e.status !== 'busy'
  return `<article class="hq-row ${e.status}" data-kind="${e.kind}" data-state="${e.status}">
    <div class="hq-head"><div class="hq-thumb">${buildingArt(e.kind, Math.max(1, e.level), name)}</div>
      <div class="hq-title"><h3>${name}</h3><span class="hq-level">${level}</span></div></div>
    <p class="hq-text">${unlockText[e.kind]}</p>
    ${e.status === 'max' || e.status === 'busy' ? '' : reqChips(e.reqs)}
    ${priced ? reqMissingLine(e.reqs) : ''}
    ${priced ? `<div class="hq-cost">${costChips(e.cost, state.stock)}${timeChip(e.years)}</div>` : ''}
    ${action}
  </article>`
}

function queue(state: State) {
  const total = builderCount(state)
  const freeCount = Math.max(0, total - activeWorkCount(state))
  return `<section class="hq-queue"><header><h3>${icon('builders')}${hq.title}</h3><span class="hq-free">${hq.free} ${num(freeCount)} / ${num(total)}</span></header>
    ${state.works.length ? state.works.map(w => {
      const b = state.buildings.find(b => b.id === w.building)!
      return btn(`${buildingText[b.kind][0]} · ${hq.level(w.target)} <small>${w.waiting ? `${hq.waiting} · ` : ''}${t.turns(workEta(state, w))}</small>`, 'building', String(b.id), 'work-row', 'build')
    }).join('') : `<p class="hq-empty">${hq.none}</p>`}</section>`
}

/** Hoja «Construir». `focus` sube a la cabeza un edificio concreto (enlaces «Construye X» de otras hojas). */
export function headquarters(state: State, focus = '') {
  const entries = hqEntries(state)
  const groups = ['ready', 'busy', 'poor', 'locked', 'max'] as const
  const rows = [...entries.filter(e => e.kind === focus), ...groups.flatMap(status => entries.filter(e => e.kind !== focus && e.status === status))]
  const ready = entries.filter(entry => entry.status === 'ready').length
  return `<div class="hq">${queue(state)}<p class="hq-available">${ready ? `${num(ready)} ${ready === 1 ? 'obra disponible' : 'obras disponibles'} este año` : 'Sin obras disponibles este año'}</p><div class="hq-list">${rows.map(e => row(state, e)).join('')}</div>
    <p class="hq-note">Ningún edificio puede superar el nivel del Foro (máximo ${rules.buildingLevelLimit}).</p></div>`
}
