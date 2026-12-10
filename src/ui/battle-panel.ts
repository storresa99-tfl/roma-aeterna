// Pantalla de batalla: informe de exploradores → táctica → resultado. HTML en cadenas; acciones con prefijo `battle-`.
import type { Era, Stance } from '../game/contracts'
import { availableTactics, tactics, type TacticId } from '../data/tactics'
import { battleUi, categoryText, fitText, lockText, navalStanceText, outcomeText, stanceText, tacticText, terrainText, unitText } from '../data/text-army'
import { units } from '../data/units'
import { armyPower, countUnits, hasNaval, isNaval, type Units } from '../game/army'
import { pickStance, resolveBattle, scoutReport, type BattleResult, type BattleSetup, type ScoutReport, type Side } from '../game/combat'
import { btn, num, stockString } from './format'

export type BattleStep = 'scout' | 'tactic' | 'result'
/** Estado de la pantalla; es serializable (la postura real queda oculta hasta el resultado). */
export type BattleFlow = { step: BattleStep; setup: BattleSetup; player: Side; stance: Stance; report: ScoutReport; tactic?: TacticId; result?: BattleResult; error?: string }
export type BattleEnv = { era: Era; /** Tecnologías y talentos desbloqueados. */ unlocked: readonly string[]; roll: () => number }

export function startBattle(setup: BattleSetup, player: Side, env: BattleEnv): BattleFlow {
  const stance = pickStance(setup.stanceWeights, env.roll)
  return { step: 'scout', setup, player, stance, report: scoutReport(setup.enemy.units, setup.stanceWeights, player.mods ?? {}, env.roll, player.general) }
}

// ---------- Ilustraciones por táctica (SVG simple, 240 × 120) ----------
const blocks = (x: number, y: number, cols: number, rows: number, cls: 'us' | 'them', gap = 9) =>
  Array.from({ length: cols * rows }, (_, i) => `<rect class="${cls}" x="${x + (i % cols) * gap}" y="${y + Math.floor(i / cols) * gap}" width="6" height="6" rx="1"/>`).join('')
const arrow = (d: string, dashed = false) => `<path class="arrow" d="${d}" ${dashed ? 'stroke-dasharray="4 3"' : ''} marker-end="url(#ah)"/>`
const ship = (x: number, y: number, cls: 'us' | 'them') => `<path class="${cls}" d="M${x} ${y}h22l-4 8h-14z"/><path class="mast" d="M${x + 11} ${y}v-12m0 2 6 4h-6"/>`
const art: Record<TacticId, string> = {
  testudo: `${blocks(40, 40, 5, 4, 'us', 8)}<rect class="shield" x="36" y="36" width="44" height="36" rx="4"/>${blocks(180, 28, 3, 6, 'them', 9)}${arrow('M176 42 L86 48')}${arrow('M176 58 L86 56')}${arrow('M176 72 L86 64')}`,
  triplexAcies: `${blocks(30, 30, 2, 6, 'us')}${blocks(60, 30, 2, 6, 'us')}${blocks(90, 30, 2, 6, 'us')}${blocks(170, 66, 4, 3, 'them')}${arrow('M180 14 L110 40')}${arrow('M200 14 L124 44')}`,
  cavalryFlank: `${blocks(40, 46, 4, 3, 'us')}${blocks(170, 40, 3, 4, 'them')}${arrow('M70 44 C90 6 160 6 172 34')}${arrow('M70 76 C90 114 160 114 172 82')}`,
  feignedRetreat: `${blocks(90, 46, 4, 3, 'us')}${blocks(190, 40, 3, 4, 'them', 9)}${arrow('M84 56 L28 56', true)}${arrow('M26 70 C60 100 120 100 150 70')}${arrow('M186 56 L130 56')}`,
  starvationSiege: `<rect class="wall" x="92" y="36" width="56" height="48" rx="3"/><path class="wall" d="M92 36h8v-6h8v6h8v-6h8v6h8v-6h8v6h8v-6h8v6"/>${Array.from({ length: 14 }, (_, i) => {
    const a = i / 14 * Math.PI * 2
    return `<rect class="us" x="${(120 + Math.cos(a) * 56 - 3).toFixed(1)}" y="${(60 + Math.sin(a) * 44 - 3).toFixed(1)}" width="6" height="6" rx="1"/>`
  }).join('')}`,
  nightAssault: `<circle class="moon" cx="200" cy="26" r="12"/><circle class="star" cx="150" cy="18" r="1.6"/><circle class="star" cx="110" cy="30" r="1.6"/><circle class="star" cx="60" cy="14" r="1.6"/>${blocks(30, 70, 4, 2, 'us')}${blocks(170, 70, 3, 3, 'them')}${arrow('M80 80 L164 82', true)}`,
  encirclement: `${blocks(106, 48, 3, 3, 'them')}${arrow('M30 20 C70 20 100 30 112 46')}${arrow('M210 20 C170 20 140 30 128 46')}${arrow('M30 100 C70 100 100 90 112 74')}${arrow('M210 100 C170 100 140 90 128 74')}`,
  ram: `${ship(40, 64, 'us')}${ship(70, 84, 'us')}${ship(150, 64, 'them')}${ship(180, 84, 'them')}${arrow('M66 72 L146 72')}<path class="wave" d="M10 104q12-6 24 0t24 0t24 0t24 0t24 0t24 0t24 0t24 0"/>`,
  boarding: `${ship(60, 70, 'us')}${ship(130, 70, 'them')}<path class="plank" d="M82 72 L132 72"/>${blocks(88, 60, 3, 1, 'us')}${blocks(110, 60, 3, 1, 'them')}<path class="wave" d="M10 104q12-6 24 0t24 0t24 0t24 0t24 0t24 0t24 0t24 0"/>`,
  maneuver: `${ship(150, 62, 'them')}${ship(40, 84, 'us')}${arrow('M66 86 C100 112 190 112 196 82')}${arrow('M196 78 C190 50 170 44 164 52', true)}<path class="wave" d="M10 108q12-6 24 0t24 0t24 0t24 0t24 0t24 0t24 0t24 0"/>`,
}
export const tacticArt = (id: TacticId) => `<svg class="tactic-art" viewBox="0 0 240 120" role="img" aria-label="${tacticText[id][0]}">
  <defs><marker id="ah" viewBox="0 0 6 6" refX="5" refY="3" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0 6 3 0 6z" fill="currentColor"/></marker></defs>
  <rect class="ground" x="0" y="0" width="240" height="120" rx="6"/>${art[id]}</svg>`

// ---------- Pantallas ----------
const stanceName = (setup: BattleSetup, s: Stance) => (setup.naval ? navalStanceText : stanceText)[s][0]
const bar = (label: string, pct: number) => `<div class="bar-row"><span>${label}</span><div class="bar" role="img" aria-label="${pct} %"><i style="width:${Math.min(100, pct)}%"></i></div><b>${num(pct)} %</b></div>`
const unitList = (u: Units) => Object.keys(u).length ?
  `<ul class="result-list">${Object.entries(u).map(([id, n]) => `<li><span>${unitText[id]?.[0] ?? id}</span><b>${num(n)}</b></li>`).join('')}</ul>` : `<p class="empty">${battleUi.none}</p>`
const dl = (rows: [string, string][]) => `<dl class="breakdown">${rows.map(([k, v]) => `<div class="line"><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>`
const cavalryOf = (u: Units) => Object.entries(u).reduce((s, [id, n]) => s + (units[id]?.category === 'cavalry' ? n : 0), 0)

function scoutScreen(flow: BattleFlow) {
  const { setup, report, player } = flow
  const comp = (Object.keys(report.composition) as (keyof typeof report.composition)[]).filter(k => ['infantry', 'cavalry', 'ranged'].includes(k) || report.composition[k] > 0)
  return `<div class="battle"><div class="panel-top"><span class="overline">${battleUi.scoutTitle}</span><h2>${setup.enemyName}</h2></div>
    <p class="battle-tags"><span>${setup.naval ? battleUi.naval : terrainText[setup.terrain]}</span>${setup.walls > 0 ? `<span>${battleUi.walls} ${setup.walls}</span>` : ''}<span>${setup.playerDefends ? battleUi.defending : battleUi.attacking}</span></p>
    <section class="card"><h3>${battleUi.strength}</h3>
      <p class="big">${battleUi.about(report.strength)}</p>
      <p class="hint">${num(report.low)} – ${num(report.high)} · ${battleUi.margin} ±${Math.round(report.error * 100)} %</p></section>
    <section class="card"><h3>${battleUi.composition}</h3>${comp.map(k => bar(categoryText[k], report.composition[k])).join('')}</section>
    <section class="card"><h3>${battleUi.probableStance}: <strong>${stanceName(setup, report.likely)}</strong></h3>
      ${(['charge', 'ambush', 'phalanx'] as const).map(s => bar(stanceName(setup, s), report.stances[s])).join('')}</section>
    <section class="card"><h3>${battleUi.yours}</h3>
      ${dl([[battleUi.troops, num(countUnits(player.units))], [battleUi.power, num(Math.round(armyPower(player.units, player.mods)))], [battleUi.morale, num(player.morale)],
        [battleUi.general, player.general ? `${player.general.name ?? player.general.id} (${player.general.level})` : battleUi.noGeneral]])}</section>
    <div class="battle-actions">${btn(battleUi.next, 'battle-next', '', 'primary')}${btn(battleUi.retreat, 'battle-close', '', 'quiet')}</div></div>`
}

function tacticScreen(flow: BattleFlow, env: BattleEnv) {
  const { setup, player, report } = flow
  const list = availableTactics({ era: env.era, unlocked: env.unlocked, playerUnits: player.units, enemyCavalry: cavalryOf(setup.enemy.units), walls: setup.walls, naval: setup.naval }, cavalryOf)
    .map(a => {
      const wrongForces = setup.naval ? !hasNaval(player.units) : isNaval(player.units)
      return wrongForces ? { ...a, ok: false, lock: 'forces' as const } : a
    })
  const card = (a: typeof list[number]) => {
    const t = tactics[a.id]
    const names = (arr: readonly Stance[]) => arr.length === 3 ? battleUi.all : arr.map(s => stanceName(setup, s)).join(', ') || '—'
    return `<button type="button" class="tactic-card" data-action="battle-pick" data-value="${a.id}" aria-pressed="${flow.tactic === a.id}" ${a.ok ? '' : 'disabled'}>
      ${tacticArt(a.id)}<strong>${tacticText[a.id][0]}</strong><small>${tacticText[a.id][1]}</small>
      <span class="fits"><span class="good">${battleUi.good}: ${names(t.good)}</span><span class="bad">${battleUi.bad}: ${names(t.bad)}</span></span>
      ${a.lock ? `<span class="blocked">${battleUi.locked}: ${lockText[a.lock]}</span>` : ''}</button>`
  }
  return `<div class="battle"><div class="panel-top"><span class="overline">${battleUi.tacticTitle}</span><h2>${setup.enemyName}</h2></div>
    <p class="hint">${battleUi.probableStance}: <strong>${stanceName(setup, report.likely)}</strong> (${report.stances[report.likely]} %)</p>
    <div class="tactic-list">${list.map(card).join('')}</div>
    ${flow.error ? `<p class="blocked">${flow.error}</p>` : ''}
    <div class="battle-actions sticky">${btn(battleUi.confirm, 'battle-confirm', '', 'primary')}${btn(battleUi.back, 'battle-back', '', 'quiet')}</div></div>`
}

function resultScreen(flow: BattleFlow) {
  const r = flow.result!
  const { setup } = flow
  const [title, subtitle] = outcomeText[r.outcome]
  const m = r.mods
  const rows: [string, string][] = [
    [battleUi.ratio, r.ratio.toFixed(2).replace('.', ',')],
    [`${battleUi.tactic} (${stanceName(setup, r.stance)})`, `${fitText[r.fit]} ${battleUi.mult(m.tactic)}${r.riskFailed ? ` · ${battleUi.riskFailed}` : ''}`],
    [battleUi.triangle, `${battleUi.mult(m.triangle)} / ${battleUi.mult(m.enemyTriangle)}`],
    [battleUi.generalMod, battleUi.mult(m.general)], [battleUi.moraleMod, battleUi.mult(m.morale)],
    [battleUi.terrainMod, battleUi.mult(m.terrain)], ...(m.walls !== 1 ? [[battleUi.siegeMod, battleUi.mult(m.walls)] as [string, string]] : []),
    [battleUi.luck, battleUi.mult(m.random)],
  ]
  return `<div class="battle"><div class="panel-top"><span class="overline">${battleUi.resultTitle}</span><h2 class="outcome outcome-${r.outcome}">${title}</h2><p>${subtitle}</p></div>
    ${tacticArt(r.tactic)}
    <p class="chronicle">${r.chronicle.text}</p>
    ${r.years ? `<p class="notice">${battleUi.years(r.years)}</p>` : ''}
    <div class="result-grid">
      <section class="card"><h3>${battleUi.losses} · ${num(Math.round(r.ownLossPct * 100))} %</h3>${unitList(r.playerLosses)}</section>
      <section class="card"><h3>${battleUi.enemyLosses} · ${num(Math.round(r.enemyLossPct * 100))} %</h3>${unitList(r.enemyLosses)}</section>
    </div>
    <section class="card"><h3>${battleUi.loot}</h3><div class="costs">${Object.keys(r.loot).length ? stockString(r.loot) : battleUi.none}</div>
      ${dl([[battleUi.xp, `+${num(r.xp)}`], [battleUi.moraleChange, `${r.moraleDelta > 0 ? '+' : r.moraleDelta < 0 ? '−' : ''}${Math.abs(r.moraleDelta)}`]])}
      ${battleUi.fate[r.generalFate] ? `<p class="blocked">${battleUi.fate[r.generalFate]}</p>` : ''}</section>
    <details class="card"><summary>${battleUi.breakdown}</summary>${dl(rows)}</details>
    <div class="battle-actions">${btn(battleUi.close, 'battle-close', '', 'primary')}</div></div>`
}

export function battlePanel(flow: BattleFlow, env: BattleEnv) {
  return flow.step === 'scout' ? scoutScreen(flow) : flow.step === 'tactic' ? tacticScreen(flow, env) : resultScreen(flow)
}

export type BattleActionResult = { flow: BattleFlow; /** true al cerrar el resultado: el motor aplica `flow.result` con applyBattleResult y cobra el botín. */ done?: boolean }
export function handleBattleAction(flow: BattleFlow, action: string, value: string, env: BattleEnv): BattleActionResult | undefined {
  if (!action.startsWith('battle-')) return undefined
  switch (action) {
    case 'battle-next': return { flow: { ...flow, step: 'tactic', error: undefined } }
    case 'battle-back': return { flow: { ...flow, step: 'scout', error: undefined } }
    case 'battle-pick': return { flow: { ...flow, tactic: value as TacticId, error: undefined } }
    case 'battle-confirm': {
      if (!flow.tactic) return { flow: { ...flow, error: battleUi.tacticTitle } }
      const result = resolveBattle({
        player: flow.player, enemy: flow.setup.enemy, tactic: flow.tactic, stance: flow.stance, terrain: flow.setup.terrain,
        walls: flow.setup.walls, playerDefends: flow.setup.playerDefends, roll: env.roll,
      })
      return { flow: { ...flow, step: 'result', result, error: undefined } }
    }
    case 'battle-close': return { flow, done: true }
    default: return undefined
  }
}
