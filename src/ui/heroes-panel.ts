import { heroById, heroRules, pathNames, talents, treeNames, type HeroBranch, type HeroDef, type HeroRole } from '../data/heroes'
import { uiText, yearLabel } from '../data/text-politics'
import { heroIds, portrait as artPortrait, type HeroId } from './art'
import {
  assign, heroAge, learnTalent, recruit, talentPoints, useAbility, xpFor,
  type HeroesState, type HeroRecord, type HeroResult,
} from '../game/heroes'

const T = uiText.heroes
export type HeroEnv = {
  year: number; glory: number
  /** Destinos posibles para generales y gobernadores (ejércitos y regiones); si faltan, destino único. */
  targets?: { general?: { id: string; label: string }[]; governor?: { id: string; label: string }[] }
  /** Héroe con el árbol de talentos desplegado. */
  open?: string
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
/** Retratos pintados (Gemini) en public/art/heroes. */
const painted = new Set(['romulo', 'numa', 'servio', 'bruto', 'cincinato', 'camilo', 'escipionAfricano', 'cesar', 'augusto'])
export const portrait = (d: HeroDef) => painted.has(d.id)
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

function card(d: HeroDef, r: HeroRecord, env: HeroEnv, active?: number) {
  const need = xpFor(r.level)
  const maxed = r.level >= heroRules.maxLevel
  const roles = (['general', 'governor', 'magistrate', 'idle'] as HeroRole[]).map(role =>
    act(uiText.role[role], 'hero-role', `${r.id}/${role}`, role === r.role ? 'primary role' : 'quiet role')).join('')
  const targets = r.role === 'general' ? env.targets?.general : r.role === 'governor' ? env.targets?.governor : undefined
  const dest = targets?.length ? `<div class="targets">${targets.map(t => act(esc(t.label), 'hero-role', `${r.id}/${r.role}/${t.id}`, t.id === r.assignment ? 'primary' : 'quiet')).join('')}</div>` : ''
  const ready = r.cooldown === 0
  const age = heroAge(d, env.year)
  return `<article class="card hero-card" data-hero="${r.id}">
    <header>${portrait(d)}<div><h3>${d.name}</h3>
      <p class="muted">${T.branch[d.branch]}${d.path ? ` · ${T.pathLabel[d.path]}` : ''} · ${T.level} ${r.level}${age !== undefined && !d.legendary ? ` · ${age}` : ''}</p>
      <p class="muted">${life(d)}</p></div></header>
    <p>${d.trait}</p>
    <div class="xp" aria-label="XP">${maxed ? '' : `<div class="meter"><i style="--pct:${Math.round(100 * r.xp / need)}%"></i></div><small>${r.xp} / ${need}</small>`}</div>
    <div class="roles">${roles}</div>${dest}
    <div class="ability"><strong>${d.ability.name}</strong><p>${d.ability.text}</p>${active ? `<p class="muted">${T.active(active)}</p>` : ''}
      ${act(ready ? T.ability : T.cooldown(r.cooldown), 'hero-ability', r.id, 'primary', !ready)}</div>
    ${act(env.open === r.id ? T.hideTalents : `${T.talents} · ${T.points(talentPoints(r))}`, 'hero-open', r.id, 'quiet wide')}
    ${env.open === r.id ? talentList(d, r) : ''}</article>`
}

function availableCard(d: HeroDef, env: HeroEnv) {
  const afford = env.glory >= d.glory
  return `<article class="card hero-card"><header>${portrait(d)}<div><h3>${d.name}</h3>
    <p class="muted">${T.branch[d.branch]}${d.path ? ` · ${T.pathLabel[d.path]}` : ''}</p><p class="muted">${life(d)}</p></div></header>
    <p>${d.trait}</p><p><strong>${d.ability.name}</strong>: ${d.ability.text}</p>
    ${act(`${T.recruit} · ${T.cost(d.glory)}`, 'hero-recruit', d.id, 'primary wide', !afford)}</article>`
}

export function heroesPanel(s: HeroesState, env: HeroEnv): string {
  const section = (title: string, body: string) => `<section><h2>${title}</h2>${body}</section>`
  const served = s.recruited.map(r => card(heroById[r.id], r, env, s.active.find(a => a.heroId === r.id)?.years)).join('')
  const avail = s.available.map(id => availableCard(heroById[id], env)).join('')
  const fallen = s.dead.length ? `<ul class="fallen">${s.dead.map(x => `<li>${heroById[x.id].name} · ${yearLabel(x.year)} · ${x.cause === 'battle' ? T.battle : T.age}</li>`).join('')}</ul>` : ''
  return `<div class="heroes"><header class="panel-head"><h2>${T.title}</h2><p class="muted">${T.glory}: <strong>${env.glory}</strong></p><p>Gana gloria con victorias y misiones del Senado. Los héroes disponibles esperan hasta que puedas pagar su reclutamiento.</p></header>
    ${section(T.service, served || `<p class="muted">${T.noService}</p>`)}
    ${section(T.available, avail || `<p class="muted">${T.empty}</p>`)}
    ${fallen ? section(T.fallen, fallen) : ''}</div>`
}

/** Gestiona los data-action `hero-*`. `spent` = gloria gastada. `open` = héroe a desplegar. */
export function handleHeroAction(s: HeroesState, command: string, value: string, env: HeroEnv): HeroResult & { open?: string } {
  const [id, a, b] = value.split('/')
  switch (command) {
    case 'hero-recruit': return recruit(s, id, env.glory)
    case 'hero-role': return assign(s, id, a as HeroRole, b)
    case 'hero-ability': return useAbility(s, id)
    case 'hero-talent': return learnTalent(s, id, a)
    case 'hero-open': return { ok: true, slice: s, message: '', open: env.open === id ? undefined : id }
    default: return { ok: false, slice: s, message: '' }
  }
}
