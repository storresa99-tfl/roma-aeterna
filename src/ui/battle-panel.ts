// Pantalla de batalla: informe de exploradores → táctica → resultado. HTML en cadenas; acciones con prefijo `battle-`.
import type { Stock } from '../data/rules'
import type { Era, Stance } from '../game/contracts'
import { availableTactics, tactics, type TacticId } from '../data/tactics'
import { battleUi, categoryText, fitText, lockText, navalStanceText, outcomeText, stanceText, tacticText, terrainText, unitText } from '../data/text-army'
import { units } from '../data/units'
import { armyPower, countUnits, hasNaval, isNaval, type Units } from '../game/army'
import { overwhelmingOdds, pickStance, resolveBattle, scoutReport, type BattleResult, type BattleSetup, type ScoutReport, type Side } from '../game/combat'
import { resources } from '../data/rules'
import { btn, num, res } from './format'
import { outcomeArt, tacticArt as artTactic } from './art'

export type BattleStep = 'scout' | 'tactic' | 'result'
/** Estado de la pantalla; es serializable (la postura real queda oculta hasta el resultado). */
export type BattleFlow = { step: BattleStep; setup: BattleSetup; player: Side; stance: Stance; report: ScoutReport; tactic?: TacticId; result?: BattleResult; error?: string; credited?: Partial<Stock>; conquered?: string }
export type BattleEnv = { era: Era; /** Tecnologías y talentos desbloqueados. */ unlocked: readonly string[]; roll: () => number }

export function startBattle(setup: BattleSetup, player: Side, env: BattleEnv): BattleFlow {
  const stance = pickStance(setup.stanceWeights, env.roll)
  return { step: 'scout', setup, player, stance, report: scoutReport(setup.enemy.units, setup.stanceWeights, player.mods ?? {}, env.roll, player.general) }
}

// Ilustraciones: biblioteca de arte (src/ui/art). El marco fija el ancho al de la columna.
const frame = (svg: string, cls = '') => `<div class="art-frame ${cls}">${svg}</div>`
export const tacticArt = (id: TacticId) => frame(artTactic(id))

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
      <p class="hint">Puntos de ataque comparables con tu fuerza. La estimación permanece estable durante este año.</p><p class="hint">${num(report.low)} – ${num(report.high)} · ${battleUi.margin} ±${Math.round(report.error * 100)} %</p></section>
    <section class="card"><h3>${battleUi.composition}</h3>${comp.map(k => bar(categoryText[k], report.composition[k])).join('')}</section>
    <section class="card"><h3>${battleUi.probableStance}: <strong>${stanceName(setup, report.likely)}</strong></h3>
      ${(['charge', 'ambush', 'phalanx'] as const).map(s => bar(stanceName(setup, s), report.stances[s])).join('')}</section>
    <section class="card"><h3>${battleUi.yours}${player.name ? ` · ${player.name}` : ''}</h3>
      ${dl([[battleUi.troops, num(countUnits(player.units))], [battleUi.power, num(Math.round(armyPower(player.units)))], [battleUi.morale, num(player.morale)],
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
      ${t.risk ? `<span class="blocked">Riesgo de fallo: ${Math.round(t.risk.chance * 100)} %</span>` : ''}
      <span class="fits"><span class="good">${battleUi.good}: ${names(t.good)}</span><span class="bad">${battleUi.bad}: ${names(t.bad)}</span></span>
      ${a.lock ? `<span class="blocked">${battleUi.locked}: ${lockText[a.lock]}</span>` : ''}</button>`
  }
  return `<div class="battle"><div class="panel-top"><span class="overline">${battleUi.tacticTitle}</span><h2>${setup.enemyName}</h2></div>
    <p class="hint">${battleUi.probableStance}: <strong>${stanceName(setup, report.likely)}</strong> (${report.stances[report.likely]} %)</p>
    <div class="tactic-list">${list.map(card).join('')}</div>
    ${overwhelmingOdds(setup, player) ? '<p class="notice">La victoria está asegurada con cualquier táctica; la elección aún puede afectar a las bajas.</p>' : ''}
    ${flow.error ? `<p class="blocked" role="alert">${flow.error}</p>` : ''}
    <div class="battle-actions sticky"><button type="button" class="primary" data-action="battle-confirm" ${flow.tactic ? '' : 'disabled'}>${battleUi.confirm}</button>${btn(battleUi.back, 'battle-back', '', 'quiet')}</div></div>`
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
    ${frame(outcomeArt(r.outcome), 'outcome-art')}
    ${tacticArt(r.tactic)}
    <p class="chronicle">${r.chronicle.text}</p>
    ${flow.conquered ? `<p class="notice">${flow.conquered} pasa a ser provincia de Roma.</p>` : ''}
    ${r.years ? `<p class="notice">${battleUi.years(r.years)}</p>` : ''}
    <div class="result-grid">
      <section class="card"><h3>${battleUi.losses} · ${num(Math.round(r.ownLossPct * 100))} %</h3>${unitList(r.playerLosses)}</section>
      <section class="card"><h3>${battleUi.enemyLosses} · ${num(Math.round(r.enemyLossPct * 100))} %</h3>${unitList(r.enemyLosses)}</section>
    </div>
    <section class="card"><h3>${battleUi.loot}</h3><div class="costs">${Object.keys(flow.credited ?? r.loot).length ? resources.filter(key => (flow.credited ?? r.loot)[key]).map(key => res(key, (flow.credited ?? r.loot)[key]!, { label: true })).join('') : battleUi.none}
      ${flow.credited && Object.keys(r.loot).some(key => r.loot[key as keyof Stock] !== flow.credited![key as keyof Stock]) ? '<p>Parte del botín se perdió al superar la capacidad de los almacenes.</p>' : ''}</div>
      ${dl([[battleUi.xp, `+${num(r.xp)}`], [battleUi.moraleChange, `${r.moraleDelta > 0 ? '+' : r.moraleDelta < 0 ? '−' : ''}${Math.abs(r.moraleDelta)}`]])}
      ${battleUi.fate[r.generalFate] ? `<p class="blocked">${battleUi.fate[r.generalFate]}</p>` : ''}</section>
    <details class="card"><summary>${battleUi.breakdown}</summary>${dl(rows)}</details>
    <div class="battle-actions">${btn(battleUi.close, 'battle-close', '', 'primary')}</div></div>`
}

export function battlePanel(flow: BattleFlow, env: BattleEnv, playback = false) {
  if (playback && flow.result) return `<div class="battle playback" aria-live="polite">
    <strong>Se ejecuta la orden</strong><div class="playback-frames">${tacticArt(flow.result.tactic)}
      ${frame(outcomeArt(flow.result.outcome), 'outcome-art')}</div></div>`
  return flow.step === 'scout' ? scoutScreen(flow) : flow.step === 'tactic' ? tacticScreen(flow, env) : resultScreen(flow)
}

export type BattleActionResult = { flow: BattleFlow; /** true al cerrar el resultado: el motor aplica `flow.result` con applyBattleResult y cobra el botín. */ done?: boolean }
export function handleBattleAction(flow: BattleFlow, action: string, value: string, env: BattleEnv): BattleActionResult | undefined {
  if (!action.startsWith('battle-')) return undefined
  switch (action) {
    case 'battle-next': return { flow: { ...flow, step: 'tactic', error: undefined } }
    case 'battle-back': return { flow: { ...flow, step: 'scout', error: undefined } }
    case 'battle-pick': {
      const known = availableTactics({ era: env.era, unlocked: env.unlocked, playerUnits: flow.player.units,
        enemyCavalry: cavalryOf(flow.setup.enemy.units), walls: flow.setup.walls, naval: flow.setup.naval }, cavalryOf)
      return known.some(t => t.id === value && t.ok) ? { flow: { ...flow, tactic: value as TacticId, error: undefined } }
        : { flow: { ...flow, error: 'Esta táctica no está disponible.' } }
    }
    case 'battle-confirm': {
      if (!flow.tactic || flow.step !== 'tactic') return { flow: { ...flow, error: 'Elige una táctica antes de dar la orden.' } }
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
