import { lineState, commitWing } from '../game/battle-rounds'
import { averageExperience } from '../game/experience'
// Pantalla de batalla «consejo de guerra»: informe de exploradores → táctica → choque animado → resultado.
// HTML en cadenas; acciones con prefijo `battle-`. El choque y los números que suben los anima `playClash` / `animateResult`
// (las llama la página desde `mount`); con movimiento reducido todo se muestra ya en su estado final.
import './battle.css'
import type { Stock } from '../data/rules'
import { resources } from '../data/rules'
import type { Era, FactionId, Stance, Terrain, UnitCategory } from '../game/contracts'
import { availableTactics, tacticFit, tactics, terrainMods, type TacticId } from '../data/tactics'
import { battleUi, categoryText, fitText, lockText, navalStanceText, outcomeText, routText, stanceText, tacticText, terrainText, unitText } from '../data/text-army'
import { terrainNote, warUi } from '../data/battle-text'
import { heroById } from '../data/heroes'
import { units } from '../data/units'
import { armyPower, countUnits, hasNaval, isNaval, type Units } from '../game/army'
import { composition, generalMod, overwhelmingOdds, pickStance, resolveBattle, scoutReport, type BattleResult, type BattleSetup, type ScoutReport, type Side } from '../game/combat'
import { generalMove, orders, playRound, roundModifiers, roundNames, roundOrderHints, roundOrderNames, weatherNames, type Round, type RoundOrder, type Weather } from '../game/battle-rounds'
import { icon, tacticMark, unitMark, type Icon } from './icons'
import { noEdges, type BattleEdges, type GeneralSummary } from '../game/heroes'
import { sumMods } from '../game/contracts'
import { btn, delta, num, res } from './format'
import { numFixed } from '../data/numbers'
import { outcomeArt, painted, portrait as factionPortrait, tacticArt as artTactic, unitArt } from './art'
import { battleBackdrop } from './battle-art'
import { portrait } from './heroes-panel'
import { powerSaver } from './settings-power'

export type BattleStep = 'scout' | 'tactic' | 'result'
export type BattleMeta = { faction?: FactionId; regionName?: string; era: Era }
/** Lo que ganó (o perdió) el general en esta batalla, para la pantalla de resultado. */
export type HeroGain = { name: string; xp: number; levelBefore: number; levelAfter: number; xpBefore: number; xpAfter: number; need: number; fate?: 'dead' | 'captured'; successor?: string }
/** Estado de la pantalla; es serializable (la postura real queda oculta hasta el resultado). */
export type BattleFlow = {
  depth?:number; mode3d?:boolean; adapted?:boolean; wing?:number; focus?:number; step: BattleStep; setup: BattleSetup; player: Side; stance: Stance; report: ScoutReport; tactic?: TacticId; result?: BattleResult; error?: string
  transport?: string; credited?: Partial<Stock>; conquered?: string
  meta?: BattleMeta; edges?: BattleEdges; hero?: GeneralSummary; gain?: HeroGain
  commander?: { id: string; name: string; style: string; faction: FactionId }; rounds?: Round[]; weather?: Weather; fatigue?: number; specialReady?: boolean
}
export type BattleEnv = {
  era: Era; /** Tecnologías y talentos desbloqueados. */ unlocked: readonly string[]; roll: () => number
  meta?: BattleMeta; edges?: BattleEdges; hero?: GeneralSummary
  commander?: BattleFlow['commander']; weather?: Weather; fatigue?: number; specialReady?: boolean
}

export function startBattle(setup: BattleSetup, player: Side, env: BattleEnv): BattleFlow {
  const stance = pickStance(setup.stanceWeights, env.roll)
  return {
    step: 'scout', setup, player, stance, report: scoutReport(setup.enemy.units, setup.stanceWeights, player.mods ?? {}, env.roll, player.general),
    commander: env.commander, meta: env.meta ?? { era: env.era }, edges: env.edges, hero: env.hero, weather: env.weather, fatigue: env.fatigue, specialReady: env.specialReady,
  }
}

/** Vibración corta (solo si el dispositivo la tiene y no se pide movimiento reducido). */
export const haptic = (ms = 12) => {
  try {
    if (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches) return
    if(navigator.userActivation?.hasBeenActive)navigator.vibrate?.(ms)
  } catch { /* sin vibración */ }
}

// ---------- Piezas ----------
const frame = (svg: string, cls = '') => `<div class="art-frame ${cls}">${svg}</div>`
export const tacticArt = (id: TacticId) => frame(artTactic(id))
const stanceName = (setup: BattleSetup, s: Stance) => (setup.naval ? navalStanceText : stanceText)[s][0]
const cavalryOf = (u: Units) => Object.entries(u).reduce((s, [id, n]) => s + (units[id]?.category === 'cavalry' ? n : 0), 0)
const sumOf = (u: Units) => Object.values(u).reduce((s, n) => s + n, 0)
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;')
const mainCategory = (u: Units): UnitCategory => {
  const w: Partial<Record<UnitCategory, number>> = {}
  for (const [id, n] of Object.entries(u)) if (units[id]) w[units[id].category] = (w[units[id].category] ?? 0) + units[id].attack * n
  return (Object.entries(w).sort((a, b) => b[1] - a[1])[0]?.[0] ?? 'infantry') as UnitCategory
}
const forceArt = (troops: Units, era: Era, faction?: FactionId) => {
  const preferred = Object.entries(troops).filter(([id]) => units[id])
    .sort(([a, x], [b, y]) => y * units[b].attack - x * units[a].attack)[0]?.[0]
  const exact = preferred ? painted(`units/unit-${preferred}`, unitText[preferred]?.[0] ?? '') : undefined
  if (exact) return exact
  const crest = faction && painted(`factions/${faction}`, '', 'war-emblem painted')
  return unitArt(mainCategory(troops), era, faction ? { faction } : {}) + (crest ?? '')
}
const pctBar = (label: string, pct: number, cls = '') => `<div class="war-bar ${cls}"><span>${label}</span><div class="war-track" role="img" aria-label="${num(pct)} %"><i style="--w:${Math.min(100, pct)}%"></i></div><b>${num(pct)} %</b></div>`
const unitList = (u: Units) => Object.keys(u).length ?
  `<ul class="war-list">${Object.entries(u).map(([id, n]) => `<li><span>${unitMark(id)} ${unitText[id]?.[0] ?? id}</span><b>${num(n)}</b></li>`).join('')}</ul>` : `<p class="empty">${battleUi.none}</p>`
const dl = (rows: [string, string][]) => `<dl class="war-dl">${rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>`
const eraOf = (flow: BattleFlow): Era => flow.meta?.era ?? 0

function head(flow: BattleFlow, kicker: string, title: string, step: number) {
  const { setup } = flow
  return `<header class="war-head"><ol class="war-steps" aria-label="Fases">${warUi.steps.map((s, i) => `<li class="${i === step ? 'on' : i < step ? 'done' : ''}"><i>${i + 1}</i><span>${s}</span></li>`).join('')}</ol>
    <span class="overline">${kicker}</span><h2>${esc(title)}</h2>
    <p class="war-tags"><span>${flow.meta?.regionName ? `${esc(flow.meta.regionName)} · ` : ''}${setup.naval ? battleUi.naval : terrainText[setup.terrain]}</span>${setup.walls > 0 ? `<span>${battleUi.walls} ${num(setup.walls)}</span>` : ''}<span>${setup.playerDefends ? battleUi.defending : battleUi.attacking}</span></p></header>`
}

const army = (cls: 'own' | 'foe', name: string, art: string, count: number, power: number, max: number, shown = num(power)) => `<article class="war-army ${cls}">
  <div class="war-art">${art}</div>
  <strong>${esc(name)}</strong><span class="war-count">${num(count)} ${warUi.troops}</span>
  <div class="war-power" role="img" aria-label="${warUi.force} ${shown}"><i style="--w:${Math.max(6, Math.min(100, power / max * 100))}%"></i></div>
  <b class="war-num"><small>${warUi.force}</small> ${shown}</b></article>`

const verdictOf = (own: number, foe: number) => {
  const r = own / Math.max(1, foe)
  return r >= 1.5 ? 0 : r >= 1 ? 1 : r >= 0.7 ? 2 : 3
}

function heroCard(flow: BattleFlow) {
  const h = flow.hero
  if (!h) return `<section class="war-card war-nohero"><h3>${warUi.hero}</h3><p>${warUi.noHero}</p></section>`
  const def = heroById[h.id]
  const notes = flow.edges?.notes ?? []
  return `<section class="war-card war-hero"><div class="war-hero-top">${def ? portrait(def) : ''}<div><h3>${esc(h.name)}</h3>
    <p class="muted">${warUi.heroLevel(h.level)}${h.maxed ? '' : ` · ${num(h.xp)} / ${num(h.need)} XP`}</p></div></div>
    ${h.maxed ? '' : `<div class="war-xp" role="img" aria-label="XP"><i style="--w:${Math.round(100 * h.xp / h.need)}%"></i></div>`}
    <h4>${warUi.heroBonus}</h4>${h.bonus.length ? `<ul class="war-chips">${h.bonus.map(b => `<li>${b}</li>`).join('')}</ul>` : `<p class="muted">${warUi.noBonus}</p>`}
    ${notes.length ? `<h4>${warUi.heroEdges}</h4><ul class="war-chips edge">${notes.map(n => `<li title="${esc(n.ability)}">${esc(heroById[n.heroId]?.name ?? '')}: ${n.text}</li>`).join('')}</ul>` : ''}</section>`
}

const orderIcons: Record<RoundOrder, Icon> = { hold: 'shield', charge: 'sword', flank: 'pilum', reserve: 'reserve', withdraw: 'back' }

const orderButton = (order: RoundOrder, label: string, hint: string) =>
  `<button type="button" class="quiet ${order === 'withdraw' ? '' : 'order-attack'} has-hint" data-action="battle-round" data-value="${order}">${icon(orderIcons[order])}<span>${label}<small class="order-hint">${hint}</small></span></button>`

function roundProfile(flow: BattleFlow) {
  const count = Math.max(1, countUnits(flow.player.units))
  const mix = composition(flow.player.units)
  const defense = Object.entries(flow.player.units).reduce((sum, [id, n]) => sum + units[id].defense * n, 0)
  return { cavalry: mix.cavalry, infantry: mix.infantry, defense: Math.min(1, defense / (count * 30)),
    reserve: (flow.player.units.triarii ?? 0) / count, general: flow.player.general?.level ?? 0 }
}

function roundControls(flow: BattleFlow) {
  const history = flow.rounds ?? []
  const phase = history.length
  const naval = flow.setup.naval
  const special = flow.specialReady && !naval ? generalMove(flow.player.general?.id) : undefined
  const labels = roundOrderNames(naval)
  const hints = roundOrderHints(naval)
  const wing=flow.wing??1,focus=flow.focus??1
  const lines=lineState(history,flow.player.morale,focus)
  const predicted = (order: RoundOrder) => {
    const raw=playRound(flow.report.likely, phase, order, naval, flow.setup.terrain, flow.weather ?? 'clear', undefined, roundProfile(flow))
    return naval?raw:commitWing(raw,history,flow.player.morale,wing,focus,flow.depth)
  }
  const hint = (order: RoundOrder) => {
    if (order === 'withdraw') return hints[order]+(phase&&!flow.setup.playerDefends?' Termina la campaña del año.':'')
    const chance = Math.round((predicted(order).value - 1) * 100)
    return `${hints[order]} Si se mantiene la postura prevista (antes de fatiga por repetir tres veces): ${chance > 0 ? '+' : ''}${num(chance)} % de fuerza.`
  }
  return `<section class="war-round" aria-label="Órdenes de batalla">
    <h3>${roundNames(naval)[phase]} <small>${num(phase + 1)} de 3</small></h3>
    ${flow.adapted&&!history.length?'<p class="war-round-log">El enemigo recuerda tu táctica y prepara una respuesta. Alterna tus órdenes.</p>':''}
    ${flow.commander && !history.length ? `<div class="war-commander">${painted(`commanders/${flow.commander.id}`, `Retrato de ${flow.commander.name}`) ?? factionPortrait(flow.commander.faction)}
      <p><strong>${esc(flow.commander.name)}</strong><small>${esc(flow.commander.style)}</small></p></div>` : ''}
    ${history.length ? `<p class="war-round-log" role="status">${esc(history[phase - 1].text.split('. ')[0])+'. Movimientos enemigos por confirmar.'}</p>` : ''}
    <div class="war-chips"><span>${icon('happy')} Moral ${num(flow.player.morale)}</span><span>${icon('time')} Marcha ${num(flow.fatigue ?? 0)} años</span><span>${icon('training')} Experiencia ${num(Math.round(averageExperience(flow.player.units, flow.player.experience)))}</span>
      <span>${icon('map')} ${terrainText[flow.setup.terrain]}</span><span>${icon('weather')} ${weatherNames[flow.weather ?? 'clear']}</span></div>
    ${!naval?`<div class="imp-wing"><p>${phase?'Dirige la siguiente orden':'Despliegue · refuerza un sector'}</p><div>
      ${lines.map((unit,i)=>`<button type="button" class="${i===wing?'primary':'quiet'}" data-action="battle-wing" data-value="${i}" aria-pressed="${i===wing}">${unit.name}<small>${unit.morale} M · ${unit.fatigue} F</small></button>`).join('')}</div>
      <div class="depth">${['Replegar','En línea','Adelantar'].map((name,i)=>`<button type="button" class="${i===(flow.depth??1)?'primary':'quiet'}" data-action="battle-depth" data-value="${i}" aria-pressed="${i===(flow.depth??1)}">${name}</button>`).join('')}</div>
      <small>${['Replegar favorece mantener y reduce bajas.','En línea no altera las órdenes.','Adelantar favorece la carga y aumenta las bajas.'][flow.depth??1]} Moral y fatiga · Las alas flanquean mejor. El centro resiste. La reserva recupera un sector una vez.</small></div>`:''}
    <div class="war-round-actions">${orders.filter(o=>naval||o!=='reserve'||!history.some(r=>r.order==='reserve')).map(order => orderButton(order, labels[order], hint(order))).join('')}
    ${special?.phase === phase ? btn(special.label, 'battle-round', 'general', 'primary', 'eagle') : ''}</div>
  </section>`
}

function scoutScreen(flow: BattleFlow) {
  const { setup, report, player } = flow
  // «Fuerza» propia = ataque de las tropas × general (o −20 % sin él), igual que en combat.ts.
  const gMod = generalMod(player, true)
  const ownPower = Math.round(armyPower(player.units, player.mods ?? {}) * gMod)
  const [foeLo, foeHi] = setup.estimate ?? [report.low, report.high]
  const foeMid = setup.estimate ? (foeLo + foeHi) / 2 : report.strength
  const max = Math.max(ownPower, foeHi, 1)
  const verdict = verdictOf(ownPower, foeMid)
  const e = eraOf(flow)
  const faction = flow.meta?.faction
  const terrain = setup.naval ? 'coast' : setup.terrain
  const comp = (Object.keys(report.composition) as (keyof typeof report.composition)[]).filter(k => ['infantry', 'cavalry', 'ranged'].includes(k) || report.composition[k] > 0)
  const present = [...new Set(Object.keys(player.units).map(id => units[id]?.category))].filter((c): c is UnitCategory => !!c)
  const tm = terrainMods[terrain]
  const effects = present.filter(c => Math.abs(tm[c] - 1) > 0.001).map(c => `${categoryText[c]} ${tm[c] > 1 ? '+' : '−'}${num(Math.round(Math.abs(tm[c] - 1) * 100))} %`)
  return `<div class="battle war war-scout" data-terrain="${terrain}">
    ${head(flow, warUi.council, setup.enemyName, 0)}
    <div class="war-stage"><div class="war-backdrop">${battleBackdrop(terrain)}</div>
      <div class="war-face">
        ${army('own', player.name ?? warUi.yourArmy, forceArt(player.units, e), countUnits(player.units), ownPower, max)}
        <div class="war-vs" aria-hidden="true"><span>VS</span></div>
        ${army('foe', setup.enemyName, forceArt(setup.enemy.units, e, faction), countUnits(setup.enemy.units), foeMid, max, `≈ ${foeLo === foeHi ? num(foeLo) : `${num(foeLo)}–${num(foeHi)}`}`)}
      </div></div>
    <div class="war-body">
      ${ownPower<foeMid*.82?'<p role="alert" class="blocked"><strong>Riesgo alto de derrota.</strong> La cifra enemiga estima fuerza, no soldados. Puedes retirarte antes de la última orden.</p>':''}
      <section class="war-verdict v${verdict}"><strong>${warUi.verdict[verdict]}</strong><span>${warUi.verdictHint[verdict]}</span>
        <small>${warUi.foeForce}: ${num(foeLo)} – ${num(foeHi)} · ${battleUi.margin} ±${num(Math.round((setup.estimateError ?? report.error) * 100))} %</small></section>
      ${roundControls(flow)}
      <section class="war-card"><h3>${battleUi.composition}</h3>${comp.map(k => pctBar(categoryText[k], report.composition[k], `c-${k}`)).join('')}</section>
      <section class="war-card"><h3>${battleUi.probableStance}: <strong>${stanceName(setup, report.likely)}</strong></h3>
        ${(['charge', 'ambush', 'phalanx'] as const).map(s => pctBar(stanceName(setup, s), report.stances[s], s === report.likely ? 'likely' : '')).join('')}</section>
      <section class="war-card"><h3>${warUi.terrainNote(setup.naval ? battleUi.naval : terrainText[setup.terrain])}</h3>
        <p>${terrainNote[terrain]}</p>
        ${effects.length ? `<ul class="war-chips">${effects.map(x => `<li>${x}</li>`).join('')}</ul>` : `<p class="muted">${warUi.terrainFlat}</p>`}
        ${setup.walls > 0 ? `<p class="muted">${warUi.wallsNote(setup.walls)}</p>` : ''}</section>
      ${heroCard(flow)}
      <section class="war-card"><h3>${battleUi.yours}${player.name ? ` · ${esc(player.name)}` : ''}</h3>
        ${dl([[battleUi.troops, num(countUnits(player.units))], [battleUi.power, num(ownPower)], [warUi.generalLabel, player.general ? `×${numFixed(gMod, 2)}` : warUi.noGeneralShort], [battleUi.morale, num(player.morale)]])}</section>
    </div>
    <div class="war-actions">${btn('Batalla 3D','battle-3d','','primary','map')}${btn('Resolución rápida · mantener, reserva y carga', 'battle-auto', '', 'quiet', 'time')}${btn('Tácticas avanzadas', 'battle-next', '', 'quiet', 'tactics')}</div></div>`
}

function tacticScreen(flow: BattleFlow, env: BattleEnv) {
  const { setup, player, report } = flow
  const list = availableTactics({ era: env.era, unlocked: env.unlocked, playerUnits: player.units, enemyCavalry: cavalryOf(setup.enemy.units), walls: setup.walls, naval: setup.naval }, cavalryOf)
    .map(a => {
      const wrongForces = setup.naval ? !hasNaval(player.units) : isNaval(player.units)
      return wrongForces ? { ...a, ok: false, lock: 'forces' as const } : a
    })
  const names = (arr: readonly Stance[]) => arr.length === 3 ? warUi.all : arr.map(s => stanceName(setup, s)).join(', ') || warUi.none
  const card = (a: typeof list[number]) => {
    const t = tactics[a.id]
    const fit = tacticFit(a.id, report.likely)
    const chosen = flow.tactic === a.id
    return `<button type="button" class="war-tactic fit-${fit}" data-action="battle-pick" data-value="${a.id}" aria-pressed="${chosen}" ${a.ok ? '' : 'disabled'}>
      <span class="war-tactic-art">${artTactic(a.id)}${a.ok ? `<span class="war-fit fit-${fit}">${warUi.fit[fit]}</span>` : ''}${chosen ? '<span class="war-picked" aria-hidden="true">✓</span>' : ''}</span>
      <span class="war-tactic-body"><strong>${tacticMark(a.id)} ${tacticText[a.id][0]}</strong><small>${tacticText[a.id][1]}</small>
      <span class="war-rps"><span class="beats"><em>${warUi.beats}</em> ${names(t.good)}</span><span class="loses"><em>${warUi.losesTo}</em> ${names(t.bad)}</span></span>
      ${t.risk ? `<span class="war-risk">Riesgo de fallo: ${num(Math.round(t.risk.chance * 100))} %</span>` : ''}
      ${a.lock ? `<span class="war-lock">${battleUi.locked}: ${lockText[a.lock]}</span>` : ''}</span></button>`
  }
  // Qué táctica contrarresta cada postura enemiga (piedra-papel-tijera)
  const counters = (['charge', 'ambush', 'phalanx'] as const).map(s => {
    const best = list.filter(a => a.ok && tacticFit(a.id, s) === 'good').map(a => tacticText[a.id][0].replace(/ \(.*/, ''))
    return `<li class="${s === report.likely ? 'likely' : ''}"><b>${stanceName(setup, s)}</b><i>${report.stances[s]} %</i><span>${best.join(' · ') || warUi.none}</span></li>`
  }).join('')
  return `<div class="battle war war-tactic-step" data-terrain="${setup.naval ? 'coast' : setup.terrain}">
    ${head(flow, battleUi.tacticTitle, setup.enemyName, 1)}
    <div class="war-body">
      <section class="war-card war-counter"><h3>${warUi.counterTitle}</h3><ul>${counters}</ul>
        <p class="hint">${battleUi.probableStance}: <strong>${stanceName(setup, report.likely)}</strong> · ${warUi.counterLikely}</p></section>
      <div class="war-tactics">${list.map(card).join('')}</div>
      ${overwhelmingOdds(setup, player) ? '<p class="war-note">La victoria está asegurada con cualquier táctica; la elección aún puede afectar a las bajas.</p>' : ''}
      ${flow.error ? `<p class="war-error" role="alert">${flow.error}</p>` : ''}
    </div>
    <div class="war-actions sticky"><p class="war-chosen">${flow.tactic ? `${warUi.chosen}: <strong>${tacticText[flow.tactic][0]}</strong>` : warUi.choose}</p>
      <button type="button" class="primary" data-action="battle-confirm" ${flow.tactic ? '' : 'disabled'}><span>${battleUi.confirm}</span></button>${btn(battleUi.back, 'battle-back', '', 'quiet')}</div></div>`
}

function heroResult(g: HeroGain | undefined) {
  if (!g) return ''
  const pct = (xp: number) => Math.round(100 * Math.min(1, xp / g.need))
  if (g.fate) return `<section class="war-card war-gain bad"><h3>${warUi.generalTitle}: ${esc(g.name)}</h3><p class="blocked">${g.fate === 'dead' ? warUi.heroFell : warUi.heroCaptured}</p>
    ${g.successor ? `<p>${warUi.heroSuccessor}: <strong>${esc(g.successor)}</strong></p>` : ''}</section>`
  const levelled = g.levelAfter > g.levelBefore
  return `<section class="war-card war-gain ${levelled ? 'up' : ''}"><h3>${warUi.generalTitle}: ${esc(g.name)}</h3>
    <p class="war-xp-line"><b data-count="${g.xp}" data-prefix="+">+${num(g.xp)}</b> XP · ${warUi.heroLevel(g.levelAfter)}</p>
    <div class="war-xp" role="img" aria-label="XP"><i data-from="${pct(g.xpBefore)}" data-to="${levelled ? 100 : pct(g.xpAfter)}" style="--w:${levelled ? 100 : pct(g.xpAfter)}%"></i></div>
    ${levelled ? `<p class="war-levelup">${warUi.levelUp(g.levelAfter)}</p>` : ''}</section>`
}

function resultScreen(flow: BattleFlow) {
  const r = flow.result!
  const { setup } = flow
  const [title, subtitle] = outcomeText[r.outcome]
  const m = r.mods
  const won = r.outcome === 'crushing' || r.outcome === 'victory'
  const rows: [string, string][] = [
    [battleUi.ratio, numFixed(r.ratio, 2)],
    [`${battleUi.tactic} (${stanceName(setup, r.stance)})`, `${fitText[r.fit]} ${battleUi.mult(m.tactic)}${r.riskFailed ? ` · ${battleUi.riskFailed}` : ''}`],
    [battleUi.triangle, `${battleUi.mult(m.triangle)} / ${battleUi.mult(m.enemyTriangle)}`],
    [battleUi.generalMod, battleUi.mult(m.general)], [battleUi.moraleMod, battleUi.mult(m.morale)],
    [battleUi.terrainMod, battleUi.mult(m.terrain)], ...(m.walls !== 1 ? [[battleUi.siegeMod, battleUi.mult(m.walls)] as [string, string]] : []),
    [battleUi.luck, battleUi.mult(m.random)],
  ]
  const loot = flow.credited ?? r.loot
  const lootChips = resources.filter(key => loot[key]).map(key => res(key, loot[key]!, { label: true, css: 'war-loot-chip' })).join('')
  const lostLoot = flow.credited && Object.keys(r.loot).some(key => r.loot[key as keyof Stock] !== flow.credited![key as keyof Stock])
  const ownN = sumOf(r.playerLosses), foeN = sumOf(r.enemyLosses)
  const factors = [
    { label: 'la táctica', factor: m.tactic }, { label: 'el mando', factor: m.general },
    { label: 'la moral', factor: m.morale }, { label: 'el terreno', factor: m.terrain },
    { label: 'la muralla', factor: flow.setup.playerDefends ? m.walls : 1 / m.walls },
  ]
  factors.push({label:'el azar',factor:m.random})
  const important=factors.filter(f=>Math.abs(f.factor-1)>.01).sort((a,b)=>Math.abs(b.factor-1)-Math.abs(a.factor-1)).slice(0,2)
  const reasons=important.map(f=>f.label+' '+(f.factor>1?'favoreció a Roma':'penalizó a Roma')+' (×'+numFixed(f.factor,2)+')').join(' · ')
  const explanation = `${won ? 'Roma se impone' : 'Roma cede terreno'} con ${num(Math.round(r.playerForce))} frente a ${num(Math.round(r.enemyForce))} puntos.`
  return `<div class="battle war war-result out-${r.outcome} ${won ? 'won' : 'lost'}">
    <figure class="war-hero-img">${outcomeArt(r.outcome)}<span class="war-shade"></span>
      <figcaption><span class="overline">${battleUi.resultTitle}</span><h2 class="outcome outcome-${r.outcome}">${title}</h2><p>${subtitle}</p></figcaption>
      ${flow.conquered ? `<div class="war-stamp" role="img" aria-label="${esc(flow.conquered)}: ${warUi.stamp}"><small>${warUi.stamp}</small><b>${esc(flow.conquered)}</b></div>` : ''}</figure>
    <div class="war-body">
      <p class="chronicle">${explanation}<br>${reasons}<br>Bajas: ${num(ownN)} de Roma y ${num(foeN)} del enemigo.</p>
      ${flow.transport ? `<p class="war-note">${esc(flow.transport)}</p>` : ''}
      ${r.rout ? `<p class="war-note">${routText(r.rout)}</p>` : ''}
      ${flow.conquered ? `<p class="war-note">${esc(flow.conquered)} ha sido vencida. Al cerrar decides su destino y su guarnición.</p>` : ''}
      ${r.years ? `<p class="war-note">${battleUi.years(r.years)}</p>` : ''}
      <section class="war-card war-loot"><h3>${warUi.lootTitle}</h3><div class="war-loot-row">${lootChips || `<span class="muted">${warUi.noLoot}</span>`}</div>
        ${lostLoot ? `<p class="hint">${warUi.lootLost}</p>` : ''}</section>
      <div class="war-losses">
        <section class="war-card own"><h3>${warUi.ownLosses}</h3><p class="war-big"><b data-count="${ownN}">${num(ownN)}</b><small>${num(Math.round(ownN * 100 / Math.max(1,sumOf(flow.player.units))))} %</small></p>${unitList(r.playerLosses)}</section>
        <section class="war-card foe"><h3>${warUi.foeLosses}</h3><p class="war-big"><b data-count="${foeN}">${num(foeN)}</b><small>${num(Math.round(foeN * 100 / Math.max(1,sumOf(setup.enemy.units))))} %</small></p>${unitList(r.enemyLosses)}</section>
      </div>
      ${heroResult(flow.gain)}
      <section class="war-card war-used">${flow.rounds?.length?'<h3>Órdenes ejecutadas</h3><ol>'+flow.rounds.map(o=>'<li>'+esc(o.talent??roundOrderNames(setup.naval)[o.order])+'</li>').join('')+'</ol>':'<h3>'+warUi.tacticUsed+': '+tacticText[r.tactic][0]+'</h3>'+tacticArt(r.tactic)}
        ${dl([[battleUi.moraleChange, delta(r.moraleDelta)]])}</section>
      <details class="war-card"><summary>${battleUi.breakdown}</summary>${dl(rows)}</details>
    </div>
    <div class="war-actions sticky">${btn(flow.conquered ? warUi.back : battleUi.close, 'battle-close', '', 'primary')}</div></div>`
}

/** Secuencia del choque (3–5 s): escaramuza → carga → cuerpo a cuerpo → persecución. La anima `playClash`. */
export const CLASH_MS = 4400
const clashArt = ['clash-skirmish', 'clash-charge', 'clash-melee', 'clash-pursuit'] as const
export function clashScreen(terrain: Terrain, won: boolean, own: number, foe: number, naval = false, reportId?: number) {
  const fig = (n: number) => Array.from({ length: n }, (_, i) => `<i style="--k:${i % 7};--r:${Math.floor(i / 7)}"></i>`).join('')
  return `<div class="battle war war-clash ${won ? 'won' : 'lost'}" data-phase="0" data-own="${own}" data-foe="${foe}" data-naval="${naval}">
    <div class="clash-stage"><div class="war-backdrop">${battleBackdrop(terrain)}${(naval ? [] : clashArt).map((id, i) => {
        const image = painted(`battle/${id}`)
        return image ? `<div class="clash-paint" data-clash-paint="${i}">${image}</div>` : ''
      }).join('')}</div>
      <div class="clash-field" aria-hidden="true">
        <div class="clash-line own">${fig(naval ? 7 : 21)}</div><div class="clash-line foe">${fig(naval ? 7 : 21)}</div>
        ${Array.from({ length: 6 }, (_, i) => `<s class="arrow a${i % 2 ? 'r' : 'l'}" style="--d:${(i * 0.13).toFixed(2)}s"></s>`).join('')}
        ${Array.from({ length: 7 }, (_, i) => `<b class="spark" style="--d:${(1.9 + i * 0.19).toFixed(2)}s;--x:${(i * 37) % 60 - 30}px;--y:${(i * 23) % 40 - 10}px"></b>`).join('')}
      </div>
      <div class="clash-hud"><p class="clash-phase" role="status" aria-live="polite"><strong>${warUi.orderGiven}</strong><span>${warUi.phases[0]}</span></p>
        <div class="clash-loss"><span class="own">${warUi.ownLosses}<b>…</b></span><span class="foe">${warUi.foeLosses}<b>…</b></span></div></div>
    </div>
    <div class="war-actions">${reportId === undefined ? btn(warUi.skip, 'battle-skip', '', 'quiet') : btn('Volver al informe', 'reports-view', String(reportId), 'quiet', 'back')}</div></div>`
}

export function battlePanel(flow: BattleFlow, env: BattleEnv, playback = false) {
  if(flow.mode3d)return bellumPanel(flow)
  if (playback && flow.result) {
    const { outcome, playerLosses, enemyLosses } = flow.result
    return clashScreen(flow.setup.naval ? 'coast' : flow.setup.terrain, outcome === 'victory' || outcome === 'crushing',
      sumOf(playerLosses), sumOf(enemyLosses), flow.setup.naval)
  }
  if (flow.step === 'scout' && flow.rounds?.length)
    return `<div class="battle war">${head(flow, warUi.council, flow.setup.enemyName, 1)}${roundControls(flow)}</div>`
  return flow.step === 'scout' ? scoutScreen(flow) : flow.step === 'tactic' ? tacticScreen(flow, env) : resultScreen(flow)
}

// ---------- Animación (DOM vivo) ----------
const reduced = () => typeof matchMedia !== 'function' || matchMedia('(prefers-reduced-motion: reduce)').matches
const ease = (t: number) => 1 - Math.pow(1 - t, 3)
const countTo = (el: HTMLElement, to: number, ms: number, prefix = '') => {
  if (reduced() || ms <= 0) { el.textContent = prefix + num(to); return () => {} }
  const t0 = performance.now()
  let raf = 0
  const step = (now: number) => {
    const t = Math.min(1, (now - t0) / ms)
    el.textContent = prefix + num(Math.round(to * ease(t)))
    if (t < 1) raf = requestAnimationFrame(step)
  }
  raf = requestAnimationFrame(step)
  return () => cancelAnimationFrame(raf)
}

/** Dirige las fases y los contadores del choque. Devuelve la limpieza. */
export function playClash(root: HTMLElement): () => void {
  const node = root.querySelector<HTMLElement>('.war-clash')
  if (!node) return () => {}
  const phase = node.querySelector<HTMLElement>('.clash-phase span')!
  const losses = [...node.querySelectorAll<HTMLElement>('.clash-loss b')]
  const total = (el: HTMLElement) => Number(el.parentElement!.classList.contains('own') ? node.dataset.own : node.dataset.foe)
  if (reduced()) {
    node.dataset.phase = '3'
    phase.textContent = warUi.phases[3]
    losses.forEach(el => { el.textContent = num(total(el)) })
    return () => {}
  }
  const start = performance.now()
  const timers = [0, 1000, 1900, 3400].map((at, i) => setTimeout(() => {
    node.dataset.phase = String(i)
    phase.textContent = warUi.phases[i]
    phase.style.animation = 'none'
    void phase.offsetWidth
    phase.style.animation = ''
    if (i === 2) haptic(30)
  }, at))
  const stops: (() => void)[] = []
  timers.push(setTimeout(() => losses.forEach(el => { stops.push(countTo(el, total(el), 1900)) }), 1900))
  const stage = node.querySelector<HTMLElement>('.clash-stage')
  let closed = false
  let stopDiorama: (() => void) | undefined
  if (stage && node.dataset.naval !== 'true' && !powerSaver.get() && navigator.hardwareConcurrency >= 4 &&
      !stage.querySelector('.clash-paint')) {
    void import('../scene/clash').then(({ mountClash }) => {
      if (!closed && stage.isConnected) stopDiorama = mountClash(stage, node.classList.contains('won'), start, CLASH_MS)
    }).catch(() => { /* Conserva la animación dibujada si WebGL no está disponible. */ })
  }
  return () => { closed = true; timers.forEach(clearTimeout); stops.forEach(stop => stop()); stopDiorama?.() }
}

/** Números que suben, barra de experiencia y botín que vuela hasta la cabecera. Devuelve la limpieza. */
export function animateResult(root: HTMLElement, flyLoot: boolean): () => void {
  const node = root.querySelector<HTMLElement>('.war-result')
  if (!node) return () => {}
  const stops: (() => void)[] = []
  for (const el of node.querySelectorAll<HTMLElement>('[data-count]')) stops.push(countTo(el, Number(el.dataset.count), 900, el.dataset.prefix ?? ''))
  const bar = node.querySelector<HTMLElement>('.war-xp i[data-to]')
  if (bar && !reduced()) {
    bar.style.setProperty('--w', `${bar.dataset.from}%`)
    const t = setTimeout(() => bar.style.setProperty('--w', `${bar.dataset.to}%`), 500)
    stops.push(() => clearTimeout(t))
  }
  if (flyLoot && !reduced() && typeof Element.prototype.animate === 'function') {
    const host = node.closest('dialog') ?? document.body
    const timer = setTimeout(() => {
      for (const chip of node.querySelectorAll<HTMLElement>('.war-loot-chip')) {
        const resource = [...chip.classList].find(c => c.startsWith('res-') && c !== 'res-name')?.slice(4)
        const target = resource ? document.querySelector<HTMLElement>(`.resources .resource[data-value="${resource}"]`) : null
        if (!target) continue
        const a = chip.getBoundingClientRect(), b = target.getBoundingClientRect()
        const clone = chip.cloneNode(true) as HTMLElement
        clone.classList.add('war-fly')
        Object.assign(clone.style, { position: 'fixed', left: `${a.left}px`, top: `${a.top}px`, margin: '0', zIndex: '60', pointerEvents: 'none' })
        host.appendChild(clone)
        chip.style.opacity = '0.25'
        const dx = b.left + b.width / 2 - (a.left + a.width / 2), dy = b.top + b.height / 2 - (a.top + a.height / 2)
        const anim = clone.animate([
          { transform: 'translate(0,0) scale(1)', opacity: 1 },
          { transform: `translate(${dx * 0.4}px, ${dy * 0.4 - 36}px) scale(1.18)`, opacity: 1, offset: 0.35 },
          { transform: `translate(${dx}px, ${dy}px) scale(.45)`, opacity: 0.2 },
        ], { duration: 950, easing: 'cubic-bezier(.5,.1,.3,1)', delay: 250, fill: 'forwards' })
        anim.onfinish = () => { clone.remove(); chip.style.opacity = ''; target.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.14)' }, { transform: 'scale(1)' }], { duration: 320 }) }
      }
    }, 600)
    stops.push(() => clearTimeout(timer))
  }
  return () => { stops.forEach(s => s()); document.querySelectorAll('.war-fly').forEach(n => n.remove()) }
}

export type BattleActionResult = { flow: BattleFlow; /** true al cerrar el resultado: el motor aplica `flow.result` con applyBattleResult y cobra el botín. */ done?: boolean }
export function handleBattleAction(flow: BattleFlow, action: string, value: string, env: BattleEnv): BattleActionResult | undefined {
  if (!action.startsWith('battle-')) return undefined
  switch (action) {
    case 'battle-3d': case 'battle-2d':return flow.step==='scout'?{flow:{...flow,mode3d:action==='battle-3d'}}:undefined
    case 'battle-depth': {
      if(flow.step!=='scout'||flow.setup.naval||!['0','1','2'].includes(value))return
      return {flow:{...flow,depth:Number(value)}}
    }
    case 'battle-wing': {
      const wing=Number(value)
      if(flow.step!=='scout'||flow.setup.naval||!['0','1','2'].includes(value))return
      return {flow:{...flow,wing,focus:flow.rounds?.length?flow.focus:wing}}
    }
    case 'battle-auto': {
      if(flow.step!=='scout'||flow.rounds?.length)return
      let updated:BattleActionResult={flow}
      for(const order of ['hold','reserve','charge']){
        const next=handleBattleAction(updated.flow,'battle-round',order,env)
        if(!next)return
        updated=next
      }
      return updated
    }
    case 'battle-round': {
      if (value === 'withdraw') return { flow, done: true }
      const history = flow.rounds ?? []
      if (flow.step !== 'scout' || history.length >= 3) return undefined
      const special = value === 'general' && flow.specialReady && !flow.setup.naval ? generalMove(flow.player.general?.id) : undefined
      const active = special?.phase === history.length ? special : undefined
      const order = active?.order ?? value as RoundOrder
      if (!orders.includes(order)) return undefined
      if(!flow.setup.naval&&order==='reserve'&&history.some(r=>r.order==='reserve'))return
      const uncertain=history.length>0&&Math.max(...Object.values(flow.report.stances))<100
      const responds=uncertain&&((env.roll()+history.length*.381966)%1)<.35
      const raw = playRound(responds?pickStance(flow.setup.stanceWeights,env.roll):flow.stance, history.length, order, flow.setup.naval, flow.setup.terrain, flow.weather ?? 'clear', active, roundProfile(flow))
      const record=flow.setup.naval?raw:commitWing(raw,history,flow.player.morale,flow.wing??1,flow.focus??1,flow.depth)
      const rounds = [...history, record]
      if (rounds.length < 3) return { flow: { ...flow, rounds } }
      const { tactic, ...factors } = roundModifiers(rounds, flow.setup.naval, cavalryOf(flow.player.units) > 0)
      const edges = env.edges ?? flow.edges ?? noEdges()
      const player = tactic === 'boarding' && edges.corvus
        ? { ...flow.player, mods: sumMods(flow.player.mods ?? {}, { 'attack.naval': edges.corvus }) } : flow.player
      const result = resolveBattle({ player, enemy: flow.setup.enemy, tactic, stance: rounds[1].response,
        terrain: flow.setup.terrain, walls: flow.setup.walls, playerDefends: flow.setup.playerDefends,
        lootFactor: edges.lootFactor, siegeFactor: edges.siegeFactor, roll: env.roll, rounds: factors })
      return { flow: { ...flow, rounds, tactic, step: 'result', result } }
    }
    case 'battle-next': return flow.rounds?.length?undefined:{ flow: { ...flow, step: 'tactic', error: undefined } }
    case 'battle-back': return { flow: { ...flow, step: 'scout', error: undefined } }
    case 'battle-pick': {
      const known = availableTactics({ era: env.era, unlocked: env.unlocked, playerUnits: flow.player.units,
        enemyCavalry: cavalryOf(flow.setup.enemy.units), walls: flow.setup.walls, naval: flow.setup.naval }, cavalryOf)
      return known.some(t => t.id === value && t.ok) ? { flow: { ...flow, tactic: value as TacticId, error: undefined } }
        : { flow: { ...flow, error: 'Esta táctica no está disponible.' } }
    }
    case 'battle-confirm': {
      if (!flow.tactic || flow.step !== 'tactic') return { flow: { ...flow, error: 'Elige una táctica antes de dar la orden.' } }
      const edges = env.edges ?? flow.edges ?? noEdges()
      // El corvus de Duilio solo cuenta al abordar.
      const player = flow.tactic === 'boarding' && edges.corvus
        ? { ...flow.player, mods: sumMods(flow.player.mods ?? {}, { 'attack.naval': edges.corvus }) } : flow.player
      const result = resolveBattle({
        player, enemy: flow.setup.enemy, tactic: flow.tactic, stance: flow.stance, terrain: flow.setup.terrain,
        walls: flow.setup.walls, playerDefends: flow.setup.playerDefends, roll: env.roll,
        lootFactor: edges.lootFactor, siegeFactor: edges.siegeFactor, rounds:{force:1.05,ownLoss:1,enemyLoss:1,pursuit:false},
      })
      return { flow: { ...flow, step: 'result', result, error: undefined } }
    }
    case 'battle-close': return { flow, done: true }
    default: return undefined
  }
}

function bellumPanel(flow:BattleFlow){
 const naval=flow.setup.naval
 return `<section class="war imp"><header><small>Bellum · ${naval?'Flota':flow.setup.walls?'Asedio':terrainText[flow.setup.terrain]} · ${weatherNames[flow.weather??'clear']}</small>
 <h3>${flow.result?'Repetición':roundNames(naval)[flow.rounds?.length??0]}</h3>
 <p>Roma en rojo · ${esc(flow.setup.enemyName)} en azul</p></header>
 <canvas class="bellum" style="width:100%;height:clamp(195px,32vh,370px);touch-action:none;border-radius:12px" aria-label="Vista de la batalla en tres dimensiones"></canvas>
 <div class="cc-row"><button type="button" class="quiet" data-bell-play>Pausa</button><button type="button" class="quiet" data-bell-rate>×1</button><input data-bell-zoom aria-label="Zoom" type="range" min="75" max="170" value="100" style="width:35%"></div>
 <div class="cc-row"><button type="button" class="quiet" data-bell-home>Vista inicial</button><button type="button" class="quiet" data-bell-top>Vista superior</button></div>
 ${flow.result&&flow.rounds?.length?`<div class="cc-row">${flow.rounds.map((_,i)=>`<button class="quiet" data-phase="${i}">${roundNames(naval)[i]}</button>`).join('')}</div><p data-replay-note role="status"></p>`:''}
 <small>Arrastra para girar. Las figuras representan formaciones. La pausa detiene la animación.</small>
 ${flow.result?resultScreen(flow):roundControls(flow)+btn('Vista táctica','battle-2d','','quiet')}</section>`
}
