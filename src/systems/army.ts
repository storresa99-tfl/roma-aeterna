import '../ui/army.css'
// Integración del sistema «army»: ejército, flota y batalla en el motor (páginas `army` y `battle`).
// Contrato de batalla: quien la origina guarda un `BattleRequest` en `ui.view.battleRequest` y devuelve `{ open: { page: 'battle' } }`.
import { factions } from '../data/factions'
import { heroById } from '../data/heroes'
import { regions } from '../data/regions'
import { resources, type Stock } from '../data/rules'
import { requiredIds } from '../data/units'
import { outcomeText, systemUi } from '../data/text-army'
import {
  addUnits, applyLosses, countUnits, emptyArmy, legacyTroops, population, resolveArmyYear, validateArmy,
  type ArmyState, type Caps, type Force, type GeneralInfo, type Generals, type Units,
} from '../game/army'
import { forceFromStrength, applyBattleResult, type BattleResult, type Composition, type Side, type StanceWeights } from '../game/combat'
import { storageCaps } from '../game/city'
import { sumMods, type Era, type Mods } from '../game/contracts'
import { generalBonus } from '../game/heroes'
import type { HeroesState } from '../game/heroes'
import type { State } from '../game/types'
import { armyPanel, handleArmyAction, initialArmyView, type ArmyEnv, type ArmyView } from '../ui/army-panel'
import { btn } from '../ui/format'
import { battlePanel, handleBattleAction, startBattle, type BattleEnv, type BattleFlow } from '../ui/battle-panel'
import {
  applyBattle, globalMods, registerPage, registerSystem, withSlice,
  type BattleOutcome, type BattleRequest, type PageResult, type UiContext,
} from './registry'
import { armyUnlockedIds, hasTech } from './research'

/* ───────────── Lectura de otros sistemas (defensiva: sus slices pueden no existir) ───────────── */

const army = (state: State): ArmyState => (state.systems.army as ArmyState | undefined) ?? emptyArmy()
const heroesOf = (state: State) => state.systems.heroes as HeroesState | undefined
/** Tecnologías que exigen las unidades y que ya están investigadas (ids del ejército, p. ej. «military.maniple»). */
const unitTechs = (state: State): string[] => requiredIds.techs.filter(id => hasTech(state, id))

/** Generales disponibles: héroes reclutados con el papel de general. */
function generalsOf(state: State): Generals {
  const heroes = heroesOf(state)
  const out: Generals = {}
  for (const record of heroes?.recruited ?? []) {
    if (record.role !== 'general') continue
    const bonus = generalBonus(heroes!, record.id)
    out[record.id] = { id: record.id, name: heroById[record.id]?.name, level: record.level, charisma: bonus.morale ?? 0, scouting: bonus.scouting ?? 0 } satisfies GeneralInfo
  }
  return out
}
/** Tácticas y talentos desbloqueados: tecnologías hechas + talentos del general que manda. */
function unlockedOf(state: State, generalId?: string): string[] {
  const talents = generalId ? heroesOf(state)?.recruited.find(r => r.id === generalId)?.talents ?? [] : []
  return [...armyUnlockedIds(state), ...talents.map(t => `talent.${t}`)]
}

/**
 * Niveles de edificios militares. Los cuarteles, establos, campos de tiro, talleres y astilleros aún no existen
 * como edificios del juego: mientras tanto se da por construido un nivel base que crece con la época (2·época + 1),
 * así que todas las unidades de la época en curso son reclutables (en 753 a. C. ya se reclutan guerreros de la curia,
 * guardia a caballo y honderos). Si algún día existen los edificios, manda el nivel real cuando es mayor.
 */
const militaryBuildings = ['barracks', 'stables', 'range', 'siegeWorkshop', 'shipyard']
function capsOf(state: State, era: Era): Caps {
  const base = 2 * era + 1
  const buildings: Record<string, number> = Object.fromEntries(militaryBuildings.map(id => [id, base]))
  for (const b of state.buildings) if (b.kind in buildings || militaryBuildings.includes(b.kind)) buildings[b.kind] = Math.max(buildings[b.kind] ?? 0, b.level)
  const militia = state.warriors + state.cavalry + state.garrison
  const freePeople = Math.max(0, state.people - militia - population(army(state)))
  return { era, buildings, techs: unitTechs(state), freePeople }
}
const armyEnv = (state: State, ui: UiContext): ArmyEnv => ({
  era: ui.era, caps: capsOf(state, ui.era), stock: state.stock, mods: globalMods(state), generals: generalsOf(state),
  militia: { warriors: state.warriors, cavalry: state.cavalry, garrison: state.garrison },
})

const payStock = (stock: Stock, spend: Partial<Stock> = {}, gain: Partial<Stock> = {}, caps?: Stock): Stock => {
  const next = { ...stock }
  for (const r of resources) {
    const value = next[r] - (spend[r] ?? 0) + (gain[r] ?? 0)
    next[r] = Math.max(0, caps ? Math.min(value, Math.max(caps[r], stock[r])) : value)
  }
  return next
}

/* ───────────── Sistema ───────────── */

registerSystem({
  key: 'army',
  order: 60,
  init: () => emptyArmy(),
  validate: value => validateArmy(value),
  soldiers: state => population(army(state)),
  year: (state, ctx) => {
    const slice = army(state)
    const out = resolveArmyYear(ctx, slice, generalsOf(state))
    const stock = payStock(state.stock, Object.fromEntries(resources.map(r => [r, -(out.stock?.[r] ?? 0)])))
    return { state: withSlice({ ...state, stock }, 'army', out.slice), chronicle: out.chronicle, signals: out.signals }
  },
})

/* ───────────── Página del ejército ───────────── */

const viewOf = (ui: UiContext) => (ui.view.army as ArmyView | undefined) ?? initialArmyView()

registerPage({
  id: 'army',
  title: () => 'Ejército',
  prefixes: ['army-'],
  render: (state, _value, ui) => {
    const slice = army(state)
    return armyPanel(slice, viewOf(ui), armyEnv(state, ui))
  },
  click: (action, value, state, ui): PageResult | undefined => {
    const slice = army(state)
    const res = handleArmyAction(slice, viewOf(ui), action, value, armyEnv(state, ui))
    if (!res) return undefined
    ui.view.army = res.view
    if (res.error) return { toast: { message: res.error, kind: 'error' } }
    if (res.slice === slice) return {}
    const stock = payStock(state.stock, res.spend)
    const next = withSlice({ ...state, stock, people: state.people + (res.released ?? 0) }, 'army', res.slice)
    return { state: next, toast: res.message ? { message: res.message, kind: 'ok' } : undefined }
  },
})

/* ───────────── Página de batalla ───────────── */

type Combatant = { forceId: string; kind: 'force' | 'garrison' }
type BattleSession = { flow: BattleFlow; request: BattleRequest; combatant: Combatant; generalId?: string }
const sessionOf = (ui: UiContext) => ui.view.battle as BattleSession | undefined
const battleEnv = (state: State, ui: UiContext, session?: BattleSession): BattleEnv =>
  ({ era: ui.era, unlocked: unlockedOf(state, session?.generalId), roll: ui.roll })

/** Fuerza propia a la que se refiere la petición: id de texto ('a1'), o número (n → 'a<n>' / 'f<n>' si es naval). */
function findForce(slice: ArmyState, request: BattleRequest): Force | undefined {
  if (request.force === undefined) return undefined
  const id = typeof request.force === 'string' ? request.force : `${request.naval ? 'f' : 'a'}${request.force}`
  return [...slice.armies, ...slice.fleets].find(f => f.id === id)
}
const wallLevel = (state: State) => state.buildings.filter(b => b.kind === 'wall').reduce((m, b) => Math.max(m, b.level), 0)
const defaultMix = { infantry: 0.7, cavalry: 0.2, ranged: 0.1 }

/** Prepara la batalla a partir de la petición; undefined si no hay tropas. */
function buildSession(state: State, ui: UiContext, request: BattleRequest): BattleSession | undefined {
  const slice = army(state)
  const force = findForce(slice, request)
  const militia = legacyTroops(state.warriors, state.cavalry, state.garrison)
  const own: Units = force ? force.units : addUnits(slice.garrison, militia)
  if (countUnits(own) === 0) return undefined
  const generals = generalsOf(state)
  const general = force?.general ? generals[force.general] : undefined
  const mods: Mods = sumMods(globalMods(state), general ? generalBonus(heroesOf(state)!, general.id) : {})
  const faction = request.enemy.faction ? factions[request.enemy.faction] : undefined
  const naval = !!request.naval
  const composition: Partial<Composition> = naval ? { naval: 1 } : faction?.mix ?? defaultMix
  let enemyUnits = forceFromStrength(request.enemy.strength, composition, ui.era)
  if (countUnits(enemyUnits) === 0) enemyUnits = forceFromStrength(request.enemy.strength, defaultMix, ui.era)
  const player: Side = { units: own, morale: force?.morale ?? 60, general, mods, name: force?.name ?? systemUi.garrisonName }
  const stanceWeights: StanceWeights = faction ? { ...faction.stance } : { charge: 1, ambush: 1, phalanx: 1 }
  const defends = request.kind === 'defend'
  const setup = {
    armyId: force?.id ?? 'garrison',
    enemyName: request.enemy.name ?? faction?.name ?? (naval ? systemUi.enemyFleet : systemUi.enemyDefault),
    enemy: { units: enemyUnits, morale: 60 } satisfies Side,
    stanceWeights,
    terrain: naval ? 'coast' as const : regions[request.region].terrain,
    walls: defends && request.region === 'roma' ? wallLevel(state) : 0,
    playerDefends: defends,
    naval,
  }
  const session: BattleSession = {
    flow: undefined as unknown as BattleFlow, request, generalId: general?.id,
    combatant: force ? { forceId: force.id, kind: 'force' } : { forceId: 'garrison', kind: 'garrison' },
  }
  session.flow = startBattle(setup, player, battleEnv(state, ui, session))
  return session
}
/** Devuelve la sesión en curso; una petición nueva sustituye a la anterior. */
function ensureSession(state: State, ui: UiContext): BattleSession | undefined {
  const request = ui.view.battleRequest as BattleRequest | undefined
  if (request) {
    delete ui.view.battleRequest
    const session = buildSession(state, ui, request)
    ui.view.battleEmpty = !session
    if (session) ui.view.battle = session
    else delete ui.view.battle
  }
  return sessionOf(ui)
}

/** Reparte las bajas de la guarnición entre las unidades del estado y la milicia inicial (state.warriors…). */
function applyGarrisonLosses(state: State, losses: Units): State {
  const slice = army(state)
  const fromPool: Units = {}
  const left: Units = { ...losses }
  for (const [id, n] of Object.entries(losses)) {
    const taken = Math.min(n, slice.garrison[id] ?? 0)
    if (taken > 0) fromPool[id] = taken
    left[id] = n - taken
  }
  let { warriors, cavalry, garrison } = state
  const infantryLeft = left.curiaWarrior ?? 0
  const fromWarriors = Math.min(infantryLeft, warriors)
  warriors -= fromWarriors
  garrison -= Math.min(infantryLeft - fromWarriors, garrison)
  cavalry -= Math.min(left.celeres ?? 0, cavalry)
  const pool = Object.keys(fromPool).length ? applyLosses(slice, 'garrison', fromPool) : slice
  return withSlice({ ...state, warriors: Math.max(0, warriors), cavalry: Math.max(0, cavalry), garrison: Math.max(0, garrison) }, 'army', pool)
}

/** Cierra la batalla: bajas, botín, resultado para el resto de sistemas. */
function finishBattle(state: State, ui: UiContext, session: BattleSession): PageResult {
  const result = session.flow.result as BattleResult
  let next = session.combatant.kind === 'garrison' ? applyGarrisonLosses(state, result.playerLosses)
    : withSlice(state, 'army', applyBattleResult(army(state), session.combatant.forceId, result))
  next = { ...next, stock: payStock(next.stock, {}, result.loot, storageCaps(next)) }
  const won = result.outcome === 'crushing' || result.outcome === 'victory'
  const outcome: BattleOutcome = {
    ...session.request,
    result: result.outcome,
    won,
    general: session.flow.player.general?.id,
    generalFate: session.flow.player.general ? (result.generalFate === 'safe' && !won ? 'wounded' : result.generalFate) : undefined,
    xp: result.xp,
    loot: result.loot,
  }
  next = applyBattle(next, outcome)
  delete ui.view.battle
  delete ui.view.battleRequest
  return { state: next, close: true, toast: { message: outcomeText[result.outcome][0], kind: won ? 'ok' : 'error' } }
}

registerPage({
  id: 'battle',
  title: () => systemUi.battleTitle,
  prefixes: ['battle-'],
  render: (state, _value, ui) => {
    const session = ensureSession(state, ui)
    if (!session) return `<div class="battle"><p class="empty">${ui.view.battleEmpty ? systemUi.noTroops : systemUi.noBattle}</p><div class="battle-actions">${btn(systemUi.closeBattle, 'battle-close', '', 'quiet')}</div></div>`
    return battlePanel(session.flow, battleEnv(state, ui, session))
  },
  click: (action, _value, state, ui): PageResult | undefined => {
    const session = ensureSession(state, ui)
    if (!session) return action === 'battle-close' ? { close: true } : undefined
    const res = handleBattleAction(session.flow, action, _value, battleEnv(state, ui, session))
    if (!res) return undefined
    const updated = { ...session, flow: res.flow }
    ui.view.battle = updated
    return res.done && res.flow.result ? finishBattle(state, ui, updated) : {}
  },
})
