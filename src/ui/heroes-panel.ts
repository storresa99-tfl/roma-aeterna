import './heroes.css'
import { heroById, heroRules, pathNames, talents, treeNames, type HeroBranch, type HeroDef, type HeroRole } from '../data/heroes'
import { heroUi, modLines } from '../data/heroes-text'
import { gateText } from '../data/text-buildings'
import { uiText, yearLabel } from '../data/text-politics'
import { hasPainted, heroIds, portrait as artPortrait, type HeroId } from './art'
import {
  assign, heroAge, learnTalent, recruit, revivable, reviveCost, revive, roleMods, talentPoints, useAbility, xpFor,
  type HeroesState, type HeroRecord, type HeroResult, type StatueGate,
} from '../game/heroes'
import { buildNotice } from './building-gate'
import { icon, type Icon } from './icons'

const T = uiText.heroes
export type HeroEnv = {
  year: number; glory: number
  /** Destinos posibles para generales y gobernadores (ejércitos y regiones); si faltan, destino único. */
  targets?: { general?: { id: string; label: string }[]; governor?: { id: string; label: string }[] }
  /** Héroe con el árbol de talentos desplegado. */
  open?: string
  /** Estatua del héroe: nivel y cupo de héroes. Sin ella no se puede reclutar ni resucitar (si falta, no se aplica el límite). */
  statue?: StatueGate
}

// Ayudas compartidas por los tres paneles de política
export const act = (label: string, command: string, value = '', css = '', disabled = false, title = '') =>
  `<button type="button" class="${css}" data-action="${command}" data-value="${value}"${disabled ? ' disabled' : ''}${title ? ` title="${title}"` : ''}><span>${label}</span></button>`
/** Barra de −100…100 (centrada en 0) o de 0…100 si `signed` es falso. */
export const meter = (value: number, signed: boolean, label: string) => {
  const pct = signed ? (value + 100) / 2 : value
  return `<div class="meter ${signed ? 'signed' : ''} ${value < 0 ? 'neg' : 'pos'}" role="meter" aria-label="${label}" aria-valuenow="${Math.round(value)}" aria-valuemin="${signed ? -100 : 0}" aria-valuemax="100"><i style="--pct:${Math.max(0, Math.min(100, pct))}%"></i></div>`
}
export const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;')

const life = (d: HeroDef) => {
  const a = d.born !== undefined ? yearLabel(d.born) : '?'
  const range = d.legendary ? `${T.legendary}: ${yearLabel(d.appears)} – ${yearLabel(d.died)}` : `${d.uncertain ? 'c. ' : ''}${a} – ${d.uncertain ? 'c. ' : ''}${yearLabel(d.died)}`
  return range
}
/** Retratos pintados (Gemini) en public/art/heroes; los ids disponibles están en el manifiesto de `art/painted.ts`. */
export const portrait = (d: HeroDef) => hasPainted(`heroes/${d.id}`)
  ? `<img class="portrait painted" src="${import.meta.env.BASE_URL}art/heroes/${d.id}.webp" alt="${esc(d.name)}" loading="lazy" decoding="async">`
  : (heroIds as readonly string[]).includes(d.id)
  ? `<span class="ptw">${artPortrait(d.id as HeroId)}</span>`
  : `<svg class="portrait ${d.branch}" viewBox="0 0 48 48" role="img" aria-label="${esc(d.name)}"><circle class="bg" cx="24" cy="24" r="23"/><circle class="head" cx="24" cy="18" r="8"/><path class="body" d="M8 42c1-9 8-13 16-13s15 4 16 13a23 23 0 0 1-32 0Z"/><path class="wreath" d="M15 14c2-6 16-6 18 0" fill="none"/></svg>`

function talentList(d: HeroDef, r: HeroRecord) {
  const pts = talentPoints(r)
  const tree = (b: HeroBranch) => {
    const rows = talents.filter(t => t.tree === b).map(t => {
      const known = r.talents.includes(t.id)
      const open = !t.req || r.talents.includes(t.req)
      const state = known ? T.learned : !open ? T.locked : ''
      const btn = known ? '' : act(T.learn, 'hero-talent', `${r.id}/${t.id}`, 'quiet', !open || pts < 1)
      const path = t.path ? `<small class="tag">${pathNames[t.path]}</small>` : ''
      return `<li class="talent t${t.tier} ${known ? 'known' : open ? 'open' : 'locked'}"><div><strong>${t.name}</strong> ${path}<p>${t.text}</p>${state ? `<small>${state}</small>` : ''}</div>${btn}</li>`
    }).join('')
    return `<h4>${treeNames[b]}${d.branch === b ? ' ★' : ''}</h4><ul class="talents">${rows}</ul>`
  }
  return `<div class="talent-tree"><p class="muted">${T.points(pts)}</p>${(['military', 'government', 'politics'] as const).map(tree).join('')}</div>`
}

const branchTag = (d: HeroDef) => `${T.branch[d.branch]}${d.path ? ` · ${T.pathLabel[d.path]}` : ''}`
const frame = (d: HeroDef, level?: number) => `<div class="hx-portrait hx-${d.branch}">${portrait(d)}${level ? `<span class="hx-lv" aria-label="${T.level} ${level}">${level}</span>` : ''}</div>`
const roleIcon: Record<HeroRole, Icon> = { general: 'eagle', governor: 'city', magistrate: 'scroll', idle: 'hourglass' }

function card(d: HeroDef, r: HeroRecord, env: HeroEnv, active?: number) {
  const need = xpFor(r.level)
  const maxed = r.level >= heroRules.maxLevel
  const roles = (['general', 'governor', 'magistrate', 'idle'] as HeroRole[]).map(role =>
    `<button type="button" class="hx-role${role === r.role ? ' on' : ''}" data-action="hero-role" data-value="${r.id}/${role}" aria-pressed="${role === r.role}"><i aria-hidden="true">${icon(roleIcon[role])}</i><span>${heroUi.roles[role]}</span></button>`).join('')
  const list = r.role === 'general' ? env.targets?.general : r.role === 'governor' ? env.targets?.governor : undefined
  const dest = r.role === 'general' || r.role === 'governor'
    ? `<div class="hx-targets"><small>${heroUi.assignTo}</small>${list?.length
      ? list.map(t => `<button type="button" class="hx-chip${t.id === r.assignment ? ' on' : ''}" data-action="hero-role" data-value="${r.id}/${r.role}/${t.id}" aria-pressed="${t.id === r.assignment}">${esc(t.label)}</button>`).join('')
      : `<span class="muted">${r.role === 'general' ? heroUi.noTargets : '—'}</span>`}</div>` : ''
  const mods = modLines(roleMods(r, r.role))
  const ready = r.cooldown === 0
  const age = heroAge(d, env.year)
  const pct = maxed ? 100 : Math.round(100 * r.xp / need)
  return `<article class="hx-card hx-${d.branch}${r.role !== 'idle' ? ' on-duty' : ''}" data-hero="${r.id}">
    <div class="hx-top">${frame(d, r.level)}
      <div class="hx-id"><h3>${d.name}</h3><p class="muted">${branchTag(d)}${age !== undefined && !d.legendary ? ` · ${age}` : ''}</p><p class="muted">${life(d)}</p>
        <div class="hx-xp" role="img" aria-label="${heroUi.xp}"><i style="--w:${pct}%"></i></div>
        <small>${maxed ? heroUi.maxLevel : `${heroUi.xp} ${r.xp} / ${need}`}</small></div></div>
    <p class="hx-trait">${d.trait}</p>
    <div class="hx-roles" role="group" aria-label="${heroUi.roles.general}">${roles}</div>
    <p class="hx-roledesc">${heroUi.roleHint[r.role]}</p>${dest}
    ${mods.length ? `<div class="hx-bonus"><small>${heroUi.bonuses}</small><ul class="hx-chips">${mods.map(m => `<li>${m}</li>`).join('')}</ul></div>` : ''}
    <div class="hx-ability${active ? ' live' : ''}"><div><strong>${d.ability.name}</strong><p>${d.ability.text}</p>${active ? `<p class="hx-live">${heroUi.active(active)}</p>` : ''}</div>
      <button type="button" class="primary" data-action="hero-ability" data-value="${r.id}" ${ready ? '' : 'disabled'}><span>${ready ? heroUi.useAbility : heroUi.cooling(r.cooldown)}</span></button></div>
    ${act(env.open === r.id ? T.hideTalents : `${T.talents} · ${T.points(talentPoints(r))}`, 'hero-open', r.id, 'quiet wide')}
    ${env.open === r.id ? talentList(d, r) : ''}</article>`
}

/** Por qué no se puede reclutar ahora (vacío = se puede). */
function gateReason(env: HeroEnv, s: HeroesState, cost: number) {
  if (env.statue && env.statue.level < 1) return heroUi.needStatue
  if (env.statue && s.recruited.length >= env.statue.cap) return heroUi.full(env.statue.cap)
  return env.glory < cost ? heroUi.lack(cost - env.glory) : ''
}
function availableCard(d: HeroDef, env: HeroEnv, s: HeroesState) {
  const why = gateReason(env, s, d.glory)
  return `<article class="hx-card hx-${d.branch} cand"><div class="hx-top">${frame(d)}<div class="hx-id"><h3>${d.name}</h3>
    <p class="muted">${branchTag(d)}</p><p class="muted">${life(d)}</p></div></div>
    <p class="hx-trait">${d.trait}</p><div class="hx-ability"><div><strong>${d.ability.name}</strong><p>${d.ability.text}</p></div></div>
    <button type="button" class="primary wide" data-action="hero-recruit" data-value="${d.id}" ${why ? 'disabled' : ''}><span>${heroUi.recruit} · ${heroUi.cost(d.glory)}</span></button>
    ${why ? `<p class="hx-why">${why}</p>` : ''}</article>`
}
function reviveCard(id: string, level: number | undefined, env: HeroEnv, s: HeroesState) {
  const d = heroById[id]
  const cost = reviveCost(d, env.statue?.level ?? 1)
  const why = gateReason(env, s, cost)
  const back = Math.max(1, Math.ceil((level ?? 1) * heroRules.statue.reviveLevelKept))
  return `<article class="hx-card hx-${d.branch} cand fallen-card"><div class="hx-top">${frame(d)}<div class="hx-id"><h3>${d.name}</h3>
    <p class="muted">${heroUi.died.battle}</p><p class="muted">${heroUi.reviveNote(back)}</p></div></div>
    <button type="button" class="primary wide" data-action="hero-revive" data-value="${id}" ${why ? 'disabled' : ''}><span>${heroUi.revive} · ${heroUi.cost(cost)}</span></button>
    ${why ? `<p class="hx-why">${why}</p>` : ''}</article>`
}

const banner = (s: HeroesState, env: HeroEnv) => {
  const st = env.statue
  const dots = st ? Array.from({ length: Math.max(st.cap, s.recruited.length) }, (_, i) => `<i class="${i < s.recruited.length ? 'full' : ''}"></i>`).join('') : ''
  return `<header class="hx-banner"><div class="hx-seal" aria-hidden="true"></div>
    <div><span class="overline">${heroUi.statue}</span><h2>${T.title}</h2><p class="muted">${heroUi.subtitle}</p></div>
    <div class="hx-stats"><span class="hx-glory"><small>${T.glory}</small><b>${env.glory}</b></span>
      ${st ? `<span class="hx-cap" title="${heroUi.statueHint(st.level, st.cap)}"><small>${heroUi.statue} ${st.level}</small><b>${heroUi.capacity(s.recruited.length, st.cap)}</b><span class="hx-dots">${dots}</span></span>` : ''}</div>
    ${st && st.level < 1 ? buildNotice('statue', gateText.noStatue, 'Construir la Estatua del héroe') : st ? `<p class="hx-hint">${heroUi.statueHint(st.level, st.cap)}</p>` : ''}</header>`
}

export function heroesPanel(s: HeroesState, env: HeroEnv): string {
  const section = (title: string, body: string, cls = '') => `<section class="hx-section ${cls}"><h3 class="hx-h">${title}</h3>${body}</section>`
  const served = s.recruited.map(r => card(heroById[r.id], r, env, s.active.find(a => a.heroId === r.id)?.years)).join('')
  const avail = s.available.map(id => availableCard(heroById[id], env, s)).join('')
  const back = revivable(s, env.year)
  const backIds = new Set(back.map(d => d.id))
  const fallen = s.dead.filter(x => !backIds.has(x.id))
  const fallenList = fallen.length ? `<ul class="fallen">${fallen.map(x => `<li>${heroById[x.id].name} · ${yearLabel(x.year)} · ${x.cause === 'battle' ? T.battle : T.age}</li>`).join('')}</ul>` : ''
  return `<div class="hx">${banner(s, env)}
    ${section(T.service, served ? `<div class="hx-grid">${served}</div>` : `<p class="muted">${env.statue && env.statue.level < 1 ? heroUi.noServiceStatue : heroUi.noService}</p>`)}
    ${back.length ? section(heroUi.revivable, `<div class="hx-grid">${back.map(d => reviveCard(d.id, d.level, env, s)).join('')}</div>`) : ''}
    ${section(heroUi.available, avail ? `<div class="hx-grid">${avail}</div>` : `<p class="muted">${heroUi.empty}</p>`)}
    ${fallenList ? section(heroUi.fallen, fallenList) : ''}</div>`
}

/** Gestiona los data-action `hero-*`. `spent` = gloria gastada. `open` = héroe a desplegar. */
export function handleHeroAction(s: HeroesState, command: string, value: string, env: HeroEnv): HeroResult & { open?: string } {
  const [id, a, b] = value.split('/')
  switch (command) {
    case 'hero-recruit': return recruit(s, id, env.glory, env.statue)
    case 'hero-revive': return revive(s, id, env.glory, env.statue ?? { level: 1, cap: 99 }, env.year)
    case 'hero-role': return assign(s, id, a as HeroRole, b)
    case 'hero-ability': return useAbility(s, id)
    case 'hero-talent': return learnTalent(s, id, a)
    case 'hero-open': return { ok: true, slice: s, message: '', open: env.open === id ? undefined : id }
    default: return { ok: false, slice: s, message: '' }
  }
}
