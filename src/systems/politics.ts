import '../ui/politics.css'
// Integración del sistema «politics»: diplomacia (30), Senado (40) y héroes (50) más sus tres páginas.
// Fuente única de la influencia: `state.influence` (SenateState.influence se sincroniza al entrar y al salir).
// La gloria vive en `state.glory`: reclutar héroes la gasta y las misiones del Senado la dan.
import { factions } from '../data/factions'
import { heroById, succession, type Named } from '../data/heroes'
import { senateRules, type MissionGoal } from '../data/politics'
import { curveAt, regions } from '../data/regions'
import { dipText, uiText } from '../data/text-politics'
import { allUnits, armyPower, countUnits, legacyTroops, type ArmyState, type Force } from '../game/army'
import { buildingLevel, hasBuilding, heroCap, storageCaps } from '../game/city'
import { factionIds, type Era, type FactionId, type Mods, type RegionId } from '../game/contracts'
import {
  actorsOf, atWar, dipAction, diplomacyMods, ensureActors, isNegotiable, normalizeDiplomacy, peaceConditions, pactKinds, registerBattle, relationOf, renewTreaty, resolveDiplomacyYear, sendEmbassy, startDiplomacy, treatyKinds, validateDiplomacy, warMandate,
  type DiplomacyState, type World,
} from '../game/diplomacy'
import {
  activeKeys, emptyHeroes, gainXp, hasKey, heroFell, heroMods, recordOf, resolveHeroesYear, startHeroes, validateHeroes,
  type HeroesState, type HeroResult,
} from '../game/heroes'
import {
  applyHeroEffect, resolveSenateYear, senateKeys, senateMods, startSenate, validateSenate,
  type Facts, type SenateResult, type SenateState,
} from '../game/senate'
import type { State } from '../game/types'
import { gateText } from '../data/text-buildings'
import { buildNotice } from '../ui/building-gate'
import { diplomacyPanel, handleDiploAction, type DipEnv, type DipView } from '../ui/diplomacy-panel'
import { handleHeroAction, heroesPanel, type HeroEnv } from '../ui/heroes-panel'
import { reconcileGenerals } from '../game/generals'
import { handleSenateAction, senatePanel, type SenateEnv } from '../ui/senate-panel'
import { applyEventEffects, attackRequest, campaignStrength, worldOf } from './world'
import { rebuildCity, restoreProvince } from '../game/hero-city'
import { syncSubjects } from './trade'
import {
  eraIndex, globalMods, registerPage, registerSystem, seededRoll, sliceOf, withSlice,
  type BattleOutcome, type PageResult, type UiContext,
} from './registry'

/* ───────────── Utilidades ───────────── */

const has = (state: State, key: string) => state.systems[key] !== undefined
const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
const lastYear = (state: State) => state.journal.at(-1)?.year
const intInfluence = (n: number) => Math.max(0, Math.min(senateRules.maxInfluence, Math.floor(n)))
const regionName = (id: string) => regions[id as RegionId]?.name ?? id

/** Suma denarios al almacén respetando el límite de los almacenes (y sin bajar de 0). */
function addCoins(state: State, delta: number): State {
  if (!delta) return state
  const coins = Math.max(0, Math.min(storageCaps(state).coins, Math.floor(state.stock.coins + delta)))
  return { ...state, stock: { ...state.stock, coins } }
}

/* ───────────── Lectura defensiva de otros sistemas ───────────── */

const armyOf = (state: State): Partial<ArmyState> | undefined => {
  const a = state.systems.army
  return isObject(a) ? a as Partial<ArmyState> : undefined
}
const forcesOf = (state: State): Force[] => {
  const a = armyOf(state)
  return [...(Array.isArray(a?.armies) ? a.armies : []), ...(Array.isArray(a?.fleets) ? a.fleets : [])]
}
/** Regiones en manos de Roma según el sistema world; si no existe, solo Roma. */
function ownedRegions(state: State): RegionId[] {
  const w = state.systems.world
  if (!isObject(w) || !isObject(w.regions)) return ['roma']
  const map = w.regions as Record<string, { owner?: string } | undefined>
  const held = (Object.keys(map) as RegionId[]).filter(id => map[id]?.owner === 'rome')
  return held.length ? held : ['roma']
}
function troopsSent(state: State): Partial<Record<RegionId, number>> {
  const out: Partial<Record<RegionId, number>> = {}
  for (const f of forcesOf(state)) {
    if (!f?.units || !f.location) continue
    out[f.location] = (out[f.location] ?? 0) + countUnits(f.units)
  }
  return out
}
function buildingLevels(state: State): Record<string, number> {
  const out: Record<string, number> = {}
  for (const b of state.buildings) out[b.kind] = Math.max(out[b.kind] ?? 0, b.level)
  return out
}
function treatiesOf(state: State): Facts['treaties'] {
  const d = state.systems.diplomacy
  if (!isObject(d) || !isObject(d.relations)) return []
  const out: { faction: FactionId; kind: 'peace' | 'alliance' }[] = []
  for (const [f, r] of Object.entries(normalizeDiplomacy(d as unknown as DiplomacyState).relations) as [FactionId, DiplomacyState['relations'][FactionId]][]) {
    for (const t of r?.treaties ?? []) {
      if (t.kind === 'peace') out.push({ faction: f, kind: 'peace' })
      else if (t.kind === 'alliance') out.push({ faction: f, kind: 'alliance' })
    }
  }
  return out
}

/** Hechos que el Senado necesita para sus misiones y la sucesión. */
export function senateFacts(state: State): Facts {
  const heroes = state.systems.heroes
  const stability = isObject(heroes)
    ? activeKeys(heroes as HeroesState).filter(k => k.key === 'stability').reduce((n, k) => Math.max(n, k.arg ?? 0), 0) : 0
  return {
    owned: ownedRegions(state), buildingLevels: buildingLevels(state), troopsSent: troopsSent(state),
    treaties: treatiesOf(state), stability: stability || undefined,
    canDo: goal => missionIsRealistic(state, goal),
  }
}

/** ¿Tiene sentido encargar esta misión ahora? Evita conquistas sin ejército, contra un aliado o fuera de alcance. */
export function missionIsRealistic(state: State, goal: MissionGoal): boolean {
  if (!isObject(state.systems.world)) return true
  const era = eraIndex(state.year)
  const d = has(state, 'diplomacy') ? normalizeDiplomacy(sliceOf<DiplomacyState>(state, 'diplomacy')) : undefined
  const a = armyOf(state)
  const soldiers = a && isObject(a.garrison) ? countUnits(allUnits(a as ArmyState)) : state.warriors + state.cavalry + state.garrison
  if (goal.kind === 'conquer') {
    const request = attackRequest(state, goal.region)
    if (!request || request.naval) return false
    const target = diplomaticTarget(state, goal.region, request.enemy.faction)
    // No se encarga atacar a un pueblo con quien Roma tiene un pacto.
    if (target && d && relationOf(d, target).treaties.some(t => pactKinds.includes(t.kind) || t.kind === 'client')) return false
    return dipWorld(state, globalMods(state)).ourPower >= 0.6 * campaignStrength(state, goal.region)
  }
  if (goal.kind === 'send') return soldiers >= 0.6 * goal.troops
  if (goal.kind === 'treaty' && d) {
    const rel = relationOf(d, goal.faction)
    return goal.treaty === 'peace' ? rel.war : !rel.war && actorsOf(era).includes(goal.faction)
  }
  return true
}

/** Poder romano (el mayor entre el sistema army y la milicia heredada) y poder de cada pueblo según su curva histórica. */
export function dipWorld(state: State, mods: Mods = {}): World {
  const a = armyOf(state)
  const army = a && isObject(a.garrison) ? armyPower(allUnits(a as ArmyState), mods) : 0
  const legacy = armyPower(legacyTroops(state.warriors, state.cavalry, state.garrison), mods)
  const power: Partial<Record<FactionId, number>> = {}
  for (const f of Object.keys(factions) as FactionId[]) {
    const v = Math.round(curveAt(factions[f].strength, state.year))
    if (v > 0) power[f] = v
  }
  // Frontera: pueblos en cuya región hay un ejército romano; «lejos»: ejército fuera de tus regiones.
  const w = state.systems.world
  const owners = isObject(w) && isObject(w.regions) ? w.regions as Record<string, { owner?: string } | undefined> : {}
  const mine = new Set(ownedRegions(state))
  const border: Partial<Record<FactionId, boolean>> = {}
  let abroad = false
  for (const f of forcesOf(state)) {
    if (!f?.location) continue
    const owner = owners[f.location]?.owner
    if (owner && owner !== 'rome' && owner !== 'free') border[owner as FactionId] = true
    if (!mine.has(f.location)) abroad = true
  }
  return { ourPower: Math.max(1, Math.round(Math.max(army, legacy))), power, border, abroad }
}

/** Efectos con nombre de héroes activos y de leyes, para que otros sistemas (ejército, mundo, comercio) los lean. */
export const activeHeroKeys = (state: State): (Named & { heroId: string; years: number })[] =>
  has(state, 'heroes') ? activeKeys(sliceOf<HeroesState>(state, 'heroes')) : []
export const heroKeyActive = (state: State, key: Named['key']) => has(state, 'heroes') && hasKey(sliceOf<HeroesState>(state, 'heroes'), key)
export const lawKeys = (state: State): Named[] => has(state, 'senate') ? senateKeys(sliceOf<SenateState>(state, 'senate')) : []
/** Pueblo al que afecta un ataque a `region`: el enemigo declarado o, si la region esta «libre» pero su pueblo tiene pacto con Roma, ese pueblo. */
export function diplomaticTarget(state: State, region: RegionId, faction?: FactionId): FactionId | undefined {
  if (faction || !has(state, 'diplomacy')) return faction
  const owner = worldOf(state).regions[region]?.owner
  if (owner && owner !== 'free' && owner !== 'rome') return owner as FactionId
  if (owner !== 'free') return undefined
  const d = normalizeDiplomacy(sliceOf<DiplomacyState>(state, 'diplomacy'))
  return factionIds.find(f => factions[f].home.includes(region) && relationOf(d, f).treaties.some(t => pactKinds.includes(t.kind) || t.kind === 'client'))
}
export const isAtWar = (state: State, faction: FactionId) => has(state, 'diplomacy') && atWar(sliceOf<DiplomacyState>(state, 'diplomacy'), faction)
export const attitudeTo = (state: State, faction: FactionId) =>
  has(state, 'diplomacy') ? relationOf(sliceOf<DiplomacyState>(state, 'diplomacy'), faction).attitude : 0

/* ───────────── Sistemas ───────────── */

registerSystem({
  key: 'diplomacy', order: 30,
  init: state => startDiplomacy(eraIndex(state.year)),
  validate: v => { try { return isObject(v) && validateDiplomacy(v as DiplomacyState).length === 0 } catch { return false } },
  mods: state => diplomacyMods(sliceOf<DiplomacyState>(state, 'diplomacy')),
  year: (state, ctx) => {
    const out = resolveDiplomacyYear(ctx, ensureActors(sliceOf<DiplomacyState>(state, 'diplomacy'), ctx.era), dipWorld(state, ctx.mods))
    return { state: addCoins(withSlice(state, 'diplomacy', out.slice), out.stock?.coins ?? 0), chronicle: out.chronicle, signals: out.signals }
  },
  onBattle: (state, outcome) => {
    const f = diplomaticTarget(state, outcome.region, outcome.enemy.faction)
    if (!f || outcome.settlement) return state
    return withSlice(state, 'diplomacy', registerBattle(sliceOf<DiplomacyState>(state, 'diplomacy'), f, outcome.kind, outcome.won, state.year))
  },
  pending: state => {
    const y = lastYear(state)
    const d = normalizeDiplomacy(sliceOf<DiplomacyState>(state, 'diplomacy'))
    return [
      ...d.demands.filter(x => x.year === y).map(x => ({ page: 'diplomacy', value: x.from, label: `${uiText.diplo.demands}: ${x.amount}` })),
      ...d.requests.filter(x => x.year === y).map(x => ({ page: 'diplomacy', value: x.from, label: uiText.diplo.requests })),
      ...d.offers.filter(x => x.year === y).map(x => ({ page: 'diplomacy', value: x.from, label: `${uiText.diplo.offer}: ${dipText.actor[x.from]}` })),
      ...d.arrears.filter(x => x.year === y).map(x => ({ page: 'diplomacy', value: x.from, label: `${uiText.diplo.arrears}: ${dipText.actor[x.from]}` })),
    ]
  },
})

registerSystem({
  key: 'senate', order: 40,
  init: state => ({ ...startSenate(state.year, eraIndex(state.year)), influence: intInfluence(state.influence) }),
  validate: v => { try { return isObject(v) && validateSenate(v as SenateState).length === 0 } catch { return false } },
  mods: state => senateMods(sliceOf<SenateState>(state, 'senate')),
  year: (state, ctx) => {
    const slice = { ...sliceOf<SenateState>(state, 'senate'), influence: intInfluence(state.influence) }
    const out = resolveSenateYear(ctx, slice, senateFacts(state))
    const next: State = { ...withSlice(state, 'senate', out.slice), influence: intInfluence(out.slice.influence), glory: state.glory + Math.max(0, Math.floor(out.glory)) }
    return { state: addCoins(next, out.stock?.coins ?? 0), chronicle: out.chronicle, signals: out.signals }
  },
  pending: state => {
    const s = sliceOf<SenateState>(state, 'senate')
    const y = lastYear(state)
    const list: { page: string; value?: string; label: string }[] = []
    for (const t of s.threats.filter(x => x.year === y)) list.push({ page: 'senate', value: 'rivals', label: `${uiText.senate.threat}: ${t.rival}` })
    const imperial = eraIndex(state.year) >= succession.fromEra
    if (imperial && ((s.ruler.age === succession.designateFrom && !s.ruler.heir) || s.ruler.crisis === succession.crisisYears))
      list.push({ page: 'senate', value: 'ruler', label: uiText.senate.ruler })
    return list
  },
})

registerSystem({
  key: 'heroes', order: 50,
  init: state => startHeroes(state.year, seededRoll(state.seed ^ 0x5bd1e995).roll),
  validate: v => { try { return isObject(v) && validateHeroes(v as HeroesState).length === 0 } catch { return false } },
  mods: state => heroMods(sliceOf<HeroesState>(state, 'heroes')),
  year: (state, ctx) => {
    const out = resolveHeroesYear(ctx, sliceOf<HeroesState>(state, 'heroes'))
    return { state: withSlice(state, 'heroes', out.slice), chronicle: out.chronicle, signals: out.signals }
  },
  pending: state => {
    const y = lastYear(state)
    if (heroCap(state) <= sliceOf<HeroesState>(state, 'heroes').recruited.length) return []
    return sliceOf<HeroesState>(state, 'heroes').available.filter(id => heroById[id]?.appears === y && state.glory >= heroById[id].glory)
      .map(id => ({ page: 'heroes', value: '', label: heroById[id].name }))
  },
  onBattle: (state: State, outcome: BattleOutcome) => {
    if (!outcome.general) return state
    let slice = sliceOf<HeroesState>(state, 'heroes')
    if (!recordOf(slice, outcome.general)) return state
    if (outcome.generalFate === 'dead') slice = heroFell(slice, outcome.general, state.year).slice
    else if (outcome.xp) slice = gainXp(slice, outcome.general, outcome.xp)
    return withSlice(state, 'heroes', slice)
  },
})

/* ───────────── Páginas ───────────── */

const view = <T extends object>(ui: UiContext, key: string, init: T): T => (ui.view[key] ??= init) as T
const toast = (message: string, kind: boolean | 'info'): PageResult =>
  message ? { toast: { message, kind: kind === 'info' ? 'info' : kind ? 'ok' : 'error' } } : {}

/** Pestaña: el valor con el que se abre la página se aplica una vez; después manda la pestaña pulsada. */
function tabOf(v: { tab?: string; seen?: string }, value: string, fallback: string) {
  if (value !== (v.seen ?? '')) { v.seen = value; if (value) v.tab = value }
  return v.tab ?? fallback
}

/* — Héroes — */
type HeroView = { open?: string }
const heroEnv = (state: State, v: HeroView): HeroEnv => ({
  year: state.year, glory: state.glory, open: v.open, statue: { level: buildingLevel(state, 'statue'), cap: heroCap(state) },
  targets: {
    general: forcesOf(state).map(f => ({ id: f.id, label: f.name })),
    governor: ownedRegions(state).filter(id => id !== 'roma').map(id => ({ id, label: regionName(id) })),
  },
})
/** Habilidades que pertenecen al Senado: se aplican al usarlas. El resto actúa por `mods` y `activeHeroKeys`. */
const senateAbilityKeys = new Set(['sympathyAll', 'warSympathy', 'agrarianLaw', 'eliminateRival', 'cancelConspiracy'])

function abilityResult(state: State, r: HeroResult): PageResult {
  let next = withSlice(state, 'heroes', r.slice)
  let message = r.message
  for (const effect of r.effect?.keys ?? []) {
    if (effect.key === 'rebuildCity') {
      const result = rebuildCity(next)
      next = result.state
      message += ` ${result.message}`
    }
    if (effect.key === 'restoreProvince' && has(state, 'world')) {
      const result = restoreProvince(worldOf(next))
      next = withSlice(next, 'world', result.world)
      if (has(state, 'subjects')) next = withSlice(next, 'subjects', syncSubjects(next))
      message += ` ${result.message}`
    }
  }
  if (has(state, 'senate')) {
    for (const k of (r.effect?.keys ?? []).filter(x => senateAbilityKeys.has(x.key))) {
      const e = applyHeroEffect({ ...sliceOf<SenateState>(next, 'senate'), influence: intInfluence(next.influence) }, k)
      if (!e.ok) return toast(e.message, false)
      next = withSlice(next, 'senate', e.slice)
      message = `${message} ${e.message}`.trim()
    }
  }
  return { state: next, ...toast(message, true) }
}

registerPage({
  id: 'heroes', prefixes: ['hero-'],
  title: () => uiText.heroes.title,
  render: (state, _value, ui) => {
    // La pantalla de héroes muestra por sí misma el aviso de la Estatua y deshabilita reclutar/resucitar sin ella o con el cupo lleno.
    return heroesPanel(sliceOf<HeroesState>(state, 'heroes') ?? emptyHeroes(), heroEnv(state, view<HeroView>(ui, 'heroes', {})))
  },
  click: (action, value, state, ui) => {
    if (!has(state, 'heroes')) return undefined
    const v = view<HeroView>(ui, 'heroes', {})
    if (action === 'hero-recruit') {
      const cap = heroCap(state)
      if (cap === 0) return toast(gateText.noStatue, false)
      if (sliceOf<HeroesState>(state, 'heroes').recruited.length >= cap) return toast(gateText.heroCap(cap), false)
    }
    const r = handleHeroAction(sliceOf<HeroesState>(state, 'heroes'), action, value, heroEnv(state, v))
    if (action === 'hero-open') { v.open = r.open; return {} }
    if (!r.ok) return toast(r.message, false)
    if (action === 'hero-ability') return abilityResult(state, r)
    // El rol de general sincroniza el mando de los ejércitos (game/generals.ts).
    return { state: reconcileGenerals({ ...withSlice(state, 'heroes', r.slice), glory: state.glory - (r.spent ?? 0) }), ...toast(r.message, true) }
  },
})

/* — Senado — */
type SenateView = { tab?: string; seen?: string }
const senateEnv = (state: State, ui: UiContext, tab: string): SenateEnv =>
  ({ era: eraIndex(state.year) as Era, year: state.year, facts: senateFacts(state), coins: state.stock.coins, roll: ui.roll, tab })

function senateOutcome(state: State, r: SenateResult): PageResult {
  if (!r.ok) return toast(r.message, false)
  let slice = r.slice
  // La felicidad de responder a un rival se aplica como efecto temporal que sale por `mods` del Senado.
  if (r.happiness) slice = { ...slice, effects: [...slice.effects, { flag: 'happiness', years: 3, mods: { happiness: r.happiness } }] }
  let next: State = { ...withSlice(state, 'senate', slice), influence: intInfluence(slice.influence) }
  if (r.cost?.coins) next = addCoins(next, -r.cost.coins)
  return { state: next, ...toast(r.message, r.passed === false ? 'info' : true) }
}

registerPage({
  id: 'senate', prefixes: ['senate-'],
  title: () => uiText.senate.title,
  render: (state, value, ui) => {
    const v = view<SenateView>(ui, 'senate', {})
    const s = { ...sliceOf<SenateState>(state, 'senate'), influence: state.influence }
    const lock = hasBuilding(state, 'curia') ? '' : buildNotice('curia', gateText.noCurie, 'Construir la Curia')
    return lock + senatePanel(s, senateEnv(state, ui, tabOf(v, value, 'state')))
  },
  click: (action, value, state, ui) => {
    if (!has(state, 'senate')) return undefined
    const v = view<SenateView>(ui, 'senate', {})
    if (action === 'senate-tab') { v.tab = value; return {} }
    if (!hasBuilding(state, 'curia')) return toast(gateText.noCurie, false)
    const slice = { ...sliceOf<SenateState>(state, 'senate'), influence: intInfluence(state.influence) }
    return senateOutcome(state, handleSenateAction(slice, action, value, senateEnv(state, ui, v.tab ?? 'state')))
  },
})

/* — Diplomacia — */
const envoys = (state: State) => {
  const diplomacy = sliceOf<DiplomacyState>(state, 'diplomacy')
  return (sliceOf<HeroesState>(state, 'heroes')?.recruited ?? [])
    .filter(hero => hero.role === 'idle' && !diplomacy.embassies?.some(mission => mission.envoy === hero.id))
    .flatMap(hero => { const def = heroById[hero.id]; return def ? [{ id: hero.id, name: def.name, level: hero.level }] : [] })
}
const dipEnv = (state: State, ui: UiContext, v: DipView): DipEnv => {
  const mods = globalMods(state)
  return { ...v, era: eraIndex(state.year) as Era, year: state.year, coins: state.stock.coins, influence: state.influence, world: dipWorld(state, mods), roll: ui.roll, mods, envoys: envoys(state) }
}

registerPage({
  id: 'diplomacy', prefixes: ['diplo-'],
  title: () => uiText.diplo.title,
  render: (state, value, ui) => {
    const v = view<DipView>(ui, 'diplomacy', {})
    // Una noticia abre la ficha del pueblo (el valor con el que se abre la página se aplica una vez).
    if (value !== (v.seen ?? '')) { v.seen = value; if (value) { v.open = value as FactionId; v.why = v.more = false } }
    const slice = ensureActors(sliceOf<DiplomacyState>(state, 'diplomacy'), eraIndex(state.year))
    return diplomacyPanel(slice, dipEnv(state, ui, v))
  },
  click: (action, value, state, ui) => {
    if (!has(state, 'diplomacy')) return undefined
    const v = view<DipView>(ui, 'diplomacy', {})
    if (action === 'diplo-open') { v.open = (value || undefined) as FactionId | undefined; v.why = v.more = false; v.confirmWar = v.confirmBreak = v.embassy = undefined; v.negotiation = undefined; return {} }
    if (action === 'diplo-why') { v.why = !v.why; return {} }
    if (action === 'diplo-more') { v.more = !v.more; return {} }
    if (action === 'diplo-fides') { v.fides = !v.fides; return {} }
    if (action === 'diplo-sort') { v.sort = value as DipView['sort']; return {} }
    const [f, step, third] = value.split('/')
    const faction = factionIds.find(id => id === f)
    if (action === 'diplo-embassy-cancel') { v.embassy = undefined; return {} }
    if (action === 'diplo-embassy-ask' && faction) { v.embassy = faction; return {} }
    if (action === 'diplo-embark' && faction && v.embassy === faction) {
      const env = dipEnv(state, ui, v)
      const envoy = env.envoys?.find(hero => hero.id === step)
      if (step && !envoy) return toast('Este embajador no está disponible.', false)
      const out = sendEmbassy(sliceOf<DiplomacyState>(state, 'diplomacy'), faction, env, envoy)
      if (!out.ok) return toast(out.message, false)
      v.embassy = undefined
      return { state: addCoins(withSlice(state, 'diplomacy', out.slice), -(out.cost?.coins ?? 0)), ...toast(out.message, true) }
    }
    if (action === 'diplo-negotiate' && faction && isNegotiable(step)) {
      v.negotiation = { faction, action: step, condition: peaceConditions.find(condition => condition === third) ?? 'none', round: 0 }
      return {}
    }
    if (action === 'diplo-negotiate-cancel') { v.negotiation = undefined; return {} }
    if (action === 'diplo-negotiate-next' && v.negotiation?.faction === faction && v.negotiation) {
      v.negotiation.round = Math.min(2, v.negotiation.round + 1)
      return {}
    }
    let command = action, val = value
    let mandate: ReturnType<typeof warMandate> | undefined
    if (action === 'diplo-war' || (action === 'diplo-act' && step === 'declareWar')) {
      // Declarar la guerra se confirma en dos pasos: primero se pide, luego se confirma.
      v.confirmBreak = undefined
      if (action === 'diplo-act' || step === 'ask') { v.confirmWar = f as FactionId; return {} }
      const confirmed = v.confirmWar === faction
      v.confirmWar = undefined
      if (step !== 'yes' || !faction || !confirmed) return {}
      mandate = warMandate(normalizeDiplomacy(sliceOf<DiplomacyState>(state, 'diplomacy')), faction, dipEnv(state, ui, v))
      if (mandate.influence && (state.influence < mandate.influence || mandate.votes < 50)) return toast('El Senado no autoriza la guerra.', false)
      command = 'diplo-act'; val = `${f}/declareWar`
    } else if (action === 'diplo-break') {
      v.confirmWar = undefined
      if (third === 'ask') { v.confirmBreak = `${f}/${step}`; return {} }
      v.confirmBreak = undefined
      if (third !== 'yes') return {}
    } else { v.confirmWar = v.confirmBreak = undefined }
    const slice = ensureActors(sliceOf<DiplomacyState>(state, 'diplomacy'), eraIndex(state.year))
    const env = dipEnv(state, ui, v)
    const draft = v.negotiation
    const kind = treatyKinds.find(kind => kind === step)
    let r
    if (command === 'diplo-negotiate-send' && draft && draft.faction === faction) {
      const salt = factionIds.indexOf(draft.faction) * 34133 + draft.action.charCodeAt(0) * 71
      r = dipAction(slice, draft.faction, draft.action, { ...env, roll: seededRoll(salt ^ state.year ^ state.seed).roll },
        draft.condition, { round: draft.round })
      if (r.ok) v.negotiation = undefined
    } else if (command === 'diplo-renew' && faction && kind) {
      r = renewTreaty(slice, faction, kind, env)
    } else {
      r = handleDiploAction(slice, command, val, env)
    }
    if (!r.ok) return toast(r.message, false)
    const diplomacy = mandate ? { ...r.slice, fides: Math.max(0, r.slice.fides - mandate.loss) } : r.slice
    let next = addCoins(withSlice(state, 'diplomacy', diplomacy), (r.gain?.coins ?? 0) - (r.cost?.coins ?? 0))
    if (mandate) next = { ...next, influence: intInfluence(next.influence - mandate.influence) }
    // Anexionar un cliente: sus regiones pasan a ser provincias romanas.
    if (r.annexed) {
      const owned = Object.entries((next.systems.world as { regions?: Record<string, { owner?: string }> } | undefined)?.regions ?? {})
        .filter(([, st]) => st.owner === r.annexed).map(([id]) => id as RegionId)
      if (owned.length) next = applyEventEffects(next, { conquer: owned })
    }
    return { state: next, ...toast(r.message, r.accepted ? true : 'info') }
  },
})
