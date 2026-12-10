import { actors, dipRules } from '../data/politics'
import { dipText, uiText } from '../data/text-politics'
import { factionIds, type Era, type FactionId, type Mods } from '../game/contracts'
import {
  actionCost, actorsOf, answerDemand, blocked, chanceFor, dipAction, powerRatio, relationOf,
  type DipAction, type DiplomacyState, type DipResult, type PeaceCondition, type World,
} from '../game/diplomacy'
import { portrait as artPortrait } from './art'
import { act, meter } from './heroes-panel'

const T = uiText.diplo
export type DipEnv = { era: Era; year: number; coins: number; world: World; roll: () => number; mods?: Mods
  /** Pueblo al que se va a declarar la guerra, pendiente de confirmar (segundo paso). */
  confirmWar?: FactionId }

const strengthLabel = (ratio: number) => ratio >= 1.25 ? T.weaker : ratio <= 0.8 ? T.stronger : T.similar
const attitudeWord = (n: number) => n <= -60 ? 'Hostil' : n <= -20 ? 'Recelosa' : n < 20 ? 'Neutral' : n < 60 ? 'Amistosa' : 'Aliada'
const actionsFor = (era: Era): DipAction[] => ['embassy', 'allyMilitary', 'allyCommercial', 'hostages', 'demandTribute', 'payTribute',
  ...(era >= dipRules.marriage.fromEra ? ['marriage' as const] : []), ...(era === dipRules.foederati.era ? ['federate' as const] : [])]

function card(s: DiplomacyState, f: FactionId, env: DipEnv) {
  const r = relationOf(s, f)
  const stance = actors[f]?.stance ?? 'defensive'
  const ratio = powerRatio(env.world, f)
  const chips = r.treaties.map(t => `<span class="chip">${uiText.treaty[t.kind]}${t.amount && t.kind.startsWith('tribute') ? ` · ${T.tribute(t.amount)}` : t.kind === 'foederati' ? ` · ${T.troops(t.amount ?? 0)}` : ''}${t.until !== undefined ? ` · ${T.until(t.until)}` : ''}</span>`).join('')
  const ctx = { year: env.year, era: env.era, coins: env.coins }
  const button = (a: DipAction, cond?: PeaceCondition, label?: string) => {
    const why = blocked(s, f, a, ctx)
    const cost = actionCost(a, env.era)
    const p = Math.round(100 * chanceFor(s, f, a, env.world, cond))
    const text = `${label ?? uiText.dipAction[a]}${cost ? ` · ${cost}` : ''}${a === 'embassy' || a === 'declareWar' ? '' : ` · ${T.chance(p)}`}`
    if (a === 'declareWar') return act(`${T.declareWar}`, 'diplo-war', `${f}/ask`, 'quiet danger', !!why, why)
    return act(text, 'diplo-act', `${f}/${a}${cond ? `/${cond}` : ''}`, 'quiet', !!why, why)
  }
  const war = env.confirmWar === f
    ? `<p class="blocked">${T.warWarning(dipText.actor[f])}</p><div class="button-row">${act(T.confirmWar, 'diplo-war', `${f}/yes`, 'primary danger')}${act(T.cancel, 'diplo-war', `${f}/no`, 'quiet')}</div>`
    : `<div class="button-row">${button('declareWar')}</div>`
  const peace = r.war ? `<h4>${T.peaceWith}</h4><div class="button-row">${(['none', 'weTribute', 'theyTribute', 'hostages'] as PeaceCondition[]).map(c => button('peace', c, uiText.peaceCondition[c])).join('')}</div>` : ''
  const buttons = r.war ? '' : `<div class="button-row">${actionsFor(env.era).map(a => button(a)).join('')}</div>`
  return `<article class="card actor ${r.war ? 'war' : ''}" data-faction="${f}"><header><span class="ptw">${artPortrait(f)}</span><h3>${dipText.actor[f]}</h3><span class="tag">${uiText.stance[stance]}</span></header>
    <div class="row"><span>${T.attitude}: ${attitudeWord(r.attitude)}</span><strong>${r.attitude}</strong></div>${meter(r.attitude, true, T.attitude)}
    <p class="muted">${T.strength}: ${strengthLabel(ratio)}</p>
    <div class="chips">${r.war ? `<span class="chip bad">${T.war}</span>` : ''}${chips}</div>
    ${peace}${buttons}
    ${r.war ? '' : war}</article>`
}

export function diplomacyPanel(s: DiplomacyState, env: DipEnv): string {
  const shown = factionIds.filter(f => actorsOf(env.era).includes(f) || (s.relations[f] && (s.relations[f]!.war || s.relations[f]!.treaties.length)))
  const demands = s.demands.map(d => `<article class="card demand alert"><p>${T.demandText(dipText.actor[d.from], d.amount)}</p>
    <div class="button-row">${act(T.accept, 'diplo-answer', `${d.id}/yes`, 'primary')}${act(T.refuse, 'diplo-answer', `${d.id}/no`, 'quiet danger')}</div></article>`).join('')
  return `<div class="diplo"><header class="panel-head"><h2>${uiText.diplo.title}</h2><p class="muted">${T.coins}: <strong>${Math.floor(env.coins)}</strong></p></header>
    ${demands ? `<section><h2>${T.demands}</h2>${demands}</section>` : ''}
    <section>${shown.map(f => card(s, f, env)).join('') || `<p class="muted">${T.empty}</p>`}</section></div>`
}

/** Gestiona los data-action `diplo-*`. El motor descuenta `cost.coins` del resultado. */
export function handleDiploAction(s: DiplomacyState, command: string, value: string, env: DipEnv): DipResult {
  const [a, b, c] = value.split('/')
  switch (command) {
    case 'diplo-act': return dipAction(s, a as FactionId, b as DipAction, env, (c as PeaceCondition) ?? 'none')
    case 'diplo-answer': return answerDemand(s, Number(a), b === 'yes', env)
    default: return { ok: false, accepted: false, slice: s, message: '' }
  }
}
