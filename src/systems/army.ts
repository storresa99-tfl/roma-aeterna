import { counterStance, counterPlan, empire } from '../game/imperium'
import { scenario,run as campaignRun,plus as campaignPlus } from '../game/timeline'
import { num } from '../data/numbers'
import { strategyOf } from '../game/strategy'
import { landLinks } from '../data/regions'
import { enemyCommander } from '../data/enemy-commanders'
import { mergeExperience } from '../game/experience'
import '../ui/army.css'
// Integración del sistema «army»: ejército, flota y batalla en el motor (páginas `army` y `battle`).
// Contrato de batalla: quien la origina guarda un `BattleRequest` en `ui.view.battleRequest` y devuelve `{ open: { page: 'battle' } }`.
import { factions } from '../data/factions'
import { heroById } from '../data/heroes'
import { regionName } from '../data/text-world'
import { resourceText } from '../data/text'
import { appianRoadBuilt } from '../data/map-sites'
import { regions } from '../data/regions'
import { resources, type Stock } from '../data/rules'
import { requiredIds } from '../data/units'
import { outcomeText, systemUi } from '../data/text-army'
import {
  addUnits, applyLosses, detachment, maxSize, recordBattleExperience, countUnits, relocateForce, emptyArmy, legacyTroops, marchItinerary, militaryPassage, population, resolveArmyYear, validateArmy,
  type ArmyState, type Caps, type Force, type GeneralInfo, type Generals, type Units,
} from '../game/army'
import { resolveBattle, applyBattleResult, enemyUnitsFor, scaleLosses, intelligenceSeed, navalEnemyStrength, type BattleResult, type BattleSetup, type Side, type StanceWeights } from '../game/combat'
import { equipment, equipmentIds } from '../data/armory'
import { forge } from '../game/armory'
import { generalMove, weatherAt } from '../game/battle-rounds'
import { buildingLevel, storageCaps } from '../game/city'
import { sumMods, type Era, type Mods } from '../game/contracts'
import { assign, battleEdges, generalBonus, generalSummary, hasKey, recordOf, xpFor, type BattleEdges, type GeneralSummary, type HeroesState } from '../game/heroes'
import { reconcileGenerals, succeedGenerals } from '../game/generals'
import { heroUi } from '../data/heroes-text'
import { distance, estimateErrorFor, strengthEstimate, worldRules, type WorldState } from '../game/world'
import type { Chronicle } from '../game/contracts'
import type { State } from '../game/types'
import { armyPanel, handleArmyAction, initialArmyView, type ArmyEnv, type ArmyView } from '../ui/army-panel'
import { btn } from '../ui/format'
import { animateResult, battlePanel, CLASH_MS, handleBattleAction, haptic, playClash, startBattle, type BattleEnv, type BattleFlow, type HeroGain } from '../ui/battle-panel'
import {
  applyBattle, globalMods, registerPage, registerSystem, withSlice,
  seededRoll, type BattleOutcome, type BattleRequest, type PageResult, type UiContext,
} from './registry'
import { armyUnlockedIds, hasTech } from './research'
import { openGate } from './attack-gate'
import { seaChoice } from './sea-transport'
import { afterAttack, canAttackNow, landForceHtml, marchToBorder, paceNotes, seasonBlock } from './conquest'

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
    if (record.role !== 'general'||empire(state).captives.includes(record.id)) continue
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
 * Niveles de edificios militares: salen de los edificios terminados.
 *  - barracks (Cuartel) -> infantería y arqueros («range»); stables (Cuadras) -> caballería;
 *  - smithy (Herrería) -> máquinas de asedio («siegeWorkshop») y reentrenamiento de tropas;
 *  - port (Puerto, solo en Ostia) -> flota («shipyard»).
 * Sin el edificio no se reclutan esas tropas (la milicia inicial de la ciudad no lo necesita).
 */
function capsOf(state: State, era: Era): Caps {
  const barracks = buildingLevel(state, 'barracks')
  const buildings: Record<string, number> = {
    barracks, stables: buildingLevel(state, 'stables'), range: barracks,
    siegeWorkshop: buildingLevel(state, 'smithy'), smithy: buildingLevel(state, 'smithy'), shipyard: buildingLevel(state, 'port'),
  }
  const militia = state.warriors + state.cavalry + state.garrison
  const freePeople = Math.max(0, state.people - militia - population(army(state)))
  return { era, year: state.year, buildings, techs: unitTechs(state), freePeople }
}
const armory = (state: State, era: Era) => ({
  era, stock: state.stock, smithy: buildingLevel(state, 'smithy'),
  known: equipmentIds.map(id => equipment[id].tech).filter(tech => hasTech(state, tech)),
})
const armyEnv = (state: State, ui: UiContext): ArmyEnv => ({
  armory: armory(state, ui.era),
  arrival: (force, fleet) => {
    const world = state.systems.world as WorldState | undefined
    return world && marchItinerary(force, world, state.year, fleet, !fleet && appianRoadBuilt(state), militaryPassage(state)).arrival
  },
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

/** Paz de Numa: mientras está activa, ningún ejército enemigo sigue su marcha contra Roma. */
function applyPeace(state: State): { state: State; lines: Chronicle[] } {
  const heroes = heroesOf(state)
  const world = state.systems.world as WorldState | undefined
  if (!heroes || !world || !hasKey(heroes, 'peace')) return { state, lines: [] }
  const stopped = world.armies.filter(a => a.target === 'roma')
  if (!stopped.length) return { state, lines: [] }
  return {
    state: withSlice(state, 'world', { ...world, armies: world.armies.filter(a => a.target !== 'roma') }),
    lines: stopped.map(a => ({ text: heroUi.peaceNews(factions[a.faction].name), tone: 'good' as const })),
  }
}

/* ───────────── Sistema ───────────── */

registerSystem({
  key: 'army',
  order: 60,
  init: () => emptyArmy(),
  validate: value => validateArmy(value),
  soldiers: state => population(army(state)),
  year: (before, ctx) => {
    // Un general que murió de viejo es relevado por el mejor héroe en reserva; después se sincronizan los mandos.
    const relieved = succeedGenerals(before)
    const peace = applyPeace(relieved.state)
    const state = reconcileGenerals(peace.state)
    const slice = army(state)
    const out = resolveArmyYear(ctx, slice, generalsOf(state))
    const stock = payStock(state.stock, Object.fromEntries(resources.map(r => [r, -(out.stock?.[r] ?? 0)])))
    return { state: withSlice({ ...state, stock }, 'army', out.slice), chronicle: [...relieved.lines, ...peace.lines, ...out.chronicle], signals: out.signals }
  },
})

/* ───────────── Página del ejército ───────────── */

/** Al elegir general en la pantalla del ejército, el héroe queda asignado a esa fuerza (y el anterior, en reserva). */
function syncHeroCommand(state: State, before: ArmyState, value: string): State {
  let heroes = heroesOf(state)
  if (!heroes) return state
  const [forceId, heroId] = value.split(':')
  const prev = [...before.armies, ...before.fleets].find(f => f.id === forceId)?.general
  if (prev && prev !== heroId && recordOf(heroes, prev)?.assignment === forceId) heroes = assign(heroes, prev, 'idle').slice
  if (heroId && heroId !== 'none') heroes = assign(heroes, heroId, 'general', forceId).slice
  return withSlice(state, 'heroes', heroes)
}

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
    if (action === 'army-forge') {
      const result = forge(slice, value, armory(state, ui.era))
      if (!result) return { toast: { message: 'La mejora aún no está disponible.', kind: 'error' } }
      const stock = payStock(state.stock, result.cost)
      return { state: withSlice({ ...state, stock }, 'army', result.slice),
        toast: { message: `Mejora instalada · ${result.title}`, kind: 'ok' } }
    }
    if (action === 'army-campaign') {
      const force = [...slice.armies, ...slice.fleets].find(item => item.id === value)
      if (!force) return { toast: { message: systemUi.noTroops, kind: 'error' } }
      ui.view.preferredCampaignForce = force.id
      return { open: { page: 'map', value: force.location } }
    }
    const res = handleArmyAction(slice, viewOf(ui), action, value, armyEnv(state, ui))
    if (!res) return undefined
    ui.view.army = res.view
    if (res.error) return { toast: { message: res.error, kind: 'error' } }
    if (res.slice === slice) return {}
    const stock = payStock(state.stock, res.spend)
    let next = withSlice({ ...state, stock, people: state.people + (res.released ?? 0) }, 'army', res.slice)
    if (action === 'army-general') next = syncHeroCommand(next, slice, value)
    // Un general en reserva sin destino toma el mando de la fuerza recién formada.
    next = reconcileGenerals(next)
    return { state: next, toast: res.message ? { message: res.message, kind: 'ok' } : undefined }
  },
})

/* ───────────── Página de batalla ───────────── */

type Combatant = { forceId: string; kind: 'force' | 'garrison' }
type BattleSession = { flow: BattleFlow; request: BattleRequest; combatant: Combatant; generalId?: string; playbackUntil?: number; edges?: BattleEdges; hero?: GeneralSummary; flown?: boolean }
const sessionOf = (ui: UiContext) => ui.view.battle as BattleSession | undefined
const battleEnv = (state: State, ui: UiContext, session?: BattleSession, resolution = false): BattleEnv =>
  ({ era: ui.era, unlocked: unlockedOf(state, session?.generalId), edges: session?.edges, hero: session?.hero,
    meta: session ? { era: ui.era, faction: session.request.enemy.faction, regionName: regionName(session.request.region) } : undefined,
    roll: session
    ? seededRoll(intelligenceSeed(state.seed, state.year, session.request.region, session.request.kind === 'defend') ^ (resolution ? 0x7f4a7c15 : 0)).roll
    : ui.roll })

/** Fuerza propia a la que se refiere la petición: id de texto ('a1'), o número (n → 'a<n>' / 'f<n>' si es naval). */
function findForce(slice: ArmyState, request: BattleRequest): Force | undefined {
  if (request.force === undefined) return undefined
  const id = typeof request.force === 'string' ? request.force : `${request.naval ? 'f' : 'a'}${request.force}`
  return [...slice.armies, ...slice.fleets].find(f => f.id === id)
}
const wallLevel = (state: State) => state.buildings.filter(b => b.kind === 'wall').reduce((m, b) => Math.max(m, b.level), 0)

/** Prepara la batalla a partir de la petición; undefined si no hay tropas. */
function buildSession(state: State, ui: UiContext, request: BattleRequest): BattleSession | undefined {
  const slice = army(state)
  const force = findForce(slice, request)
  if ((request.force !== undefined && !force) || (request.naval && !force)) return undefined
  const militia = legacyTroops(state.warriors, state.cavalry, state.garrison)
  // La guarnición solo sale en destacamento: nunca más que el tope de un ejército sin general.
  const own: Units = force ? force.units : detachment(addUnits(slice.garrison, militia), maxSize('army', undefined, globalMods(state)))
  if (countUnits(own) === 0) return undefined
  const generals = generalsOf(state)
  const general = force?.general ? generals[force.general] : undefined
  const naval = !!request.naval
  const edges = battleEdges(heroesOf(state), { faction: request.enemy.faction, naval })
  const mods: Mods = sumMods(globalMods(state), general ? generalBonus(heroesOf(state)!, general.id) : {}, edges.mods)
  const faction = request.enemy.faction ? factions[request.enemy.faction] : undefined
  // Una flota no es un ejército: la defensa naval es una fracción acotada de la fuerza terrestre de la región.
  // En las campañas de Sicilia la defensa insular se limita al equivalente de 16 trirremes.
  const navalLimit = scenario(state)?.target === request.region
    ? (request.region === 'sicilia' ? 192 : 228) : Infinity
  const shownStrength = naval && request.kind === 'attack' ? Math.min(navalLimit,navalEnemyStrength(request.enemy.strength)) : request.enemy.strength
  const enemyStrength = shownStrength * (1 - edges.enemyWeaken)
  const enemyUnits = enemyUnitsFor(enemyStrength, request.enemy.faction, ui.era, naval)
  const fresh = request.kind === 'attack' && strategyOf(state).surveys[request.region]?.year === state.year
  const estimateError = fresh ? 0.05 : estimateErrorFor(globalMods(state).scouting ?? 0)
  const player: Side = { units: own, morale: Math.max(0, (force?.morale ?? 60) - (force?.general && empire(state).rivalry === force.general ? 12 : 0)), general, mods, equipment: slice.equipment,
    experience: force ? force.experience : mergeExperience(slice.garrison, militia, own, slice.garrisonExperience), name: force?.name ?? systemUi.garrisonName }
  const stanceWeights: StanceWeights = faction ? { ...faction.stance } : { charge: 1, ambush: 1, phalanx: 1 }
  const learned = counterStance(state, request.enemy.faction)
  if (learned && !naval) stanceWeights[learned] += 0.45 * (counterPlan(state, request.enemy.faction)?.wins ?? 0)
  const commander = enemyCommander(request.enemy.faction, request.enemy.name, request.region, state.year)
  if (commander && !naval) stanceWeights[commander.posture] += 0.8
  const defends = request.kind === 'defend'
  const setup: BattleSetup = {
    estimateError, estimate: strengthEstimate(shownStrength, estimateError),
    armyId: force?.id ?? 'garrison',
    enemyName: request.enemy.name ?? faction?.name ?? (naval ? systemUi.enemyFleet : systemUi.enemyDefault),
    enemy: { units: enemyUnits, morale: 60 + (learned && !naval ? 5 : 0) } satisfies Side,
    stanceWeights,
    terrain: naval ? 'coast' as const : regions[request.region].terrain,
    walls: request.walls ?? (defends && request.region === 'roma' ? wallLevel(state) : !defends && !naval && regions[request.region].terrain === 'city' ? worldRules.campaign.walls : 0),
    playerDefends: defends,
    naval,
  }
  const session: BattleSession = {
    flow: undefined as unknown as BattleFlow, request, generalId: general?.id, edges,
    hero: general ? generalSummary(heroesOf(state), general.id) : undefined,
    combatant: force ? { forceId: force.id, kind: 'force' } : { forceId: 'garrison', kind: 'garrison' },
  }
  const heroState = heroesOf(state)
  const heroRecord = general && heroState ? recordOf(heroState, general.id) : undefined
  session.flow = startBattle(setup, player, { ...battleEnv(state, ui, session),
    commander, weather: weatherAt(intelligenceSeed(state.seed, state.year, request.region, defends), naval, setup.terrain),
    fatigue: force?.campaignYears, specialReady: heroRecord?.cooldown === 0 })
  if(learned&&!naval)session.flow.adapted=true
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
  next = withSlice(next, 'army', recordBattleExperience(army(next), session.combatant.forceId, won))
  const outcome: BattleOutcome = {
    ...session.request,
    result: result.outcome,
    won,
    general: session.flow.player.general?.id,
    generalFate: session.flow.player.general ? (result.generalFate === 'safe' && !won ? 'wounded' : result.generalFate) : undefined,
    xp: result.xp,
    loot: result.loot,
    details: {
      tactic: result.tactic, playerForce: result.playerForce, enemyForce: result.enemyForce, ownLossPct: result.ownLossPct, enemyLossPct: result.enemyLossPct,
      playerLosses: result.playerLosses, enemyLosses: result.enemyLosses, rout: result.rout,
      prisoners: won && !session.request.naval ? Math.min(120, Math.floor(
        (countUnits(session.flow.setup.enemy.units) - countUnits(result.enemyLosses)) * (result.outcome === 'crushing' ? 0.25 : 0.08))) : 0,
      rounds: session.flow.rounds?.map(round => round.text),
    },
  }
  const credited = Object.fromEntries(resources.flatMap(r => next.stock[r] > state.stock[r] ? [[r, next.stock[r] - state.stock[r]]] : []))
  outcome.loot = credited
  const heroesBefore = heroesOf(next)
  const heroId = session.flow.player.general?.id
  const before = heroId && heroesBefore ? recordOf(heroesBefore, heroId) : undefined
  const move = generalMove(session.flow.rounds?.find(round => round.talent)?.talent)
  if (move && heroesBefore && before)
    next = withSlice(next, 'heroes', { ...heroesBefore, recruited: heroesBefore.recruited.map(record =>
      record.id === heroId ? { ...record, cooldown: move.cooldown } : record) })
  let landing=''
  if(won&&outcome.kind==='attack'&&outcome.naval&&outcome.region==='sicilia'&&scenario(state)?.year===-264){
    const contingent=army(next).armies.find(f=>f.id===outcome.embark)
    if(!contingent||!countUnits(contingent.units)){
      outcome.landingFailed=true
      landing='Victoria naval sin ocupación. Embarca un ejército para disputar Sicilia.'
    }else{
      const ground=resolveBattle({
        player:{units:contingent.units,morale:contingent.morale,mods:globalMods(next),experience:contingent.experience},
        enemy:{units:enemyUnitsFor(Math.min(1700,Math.round(outcome.enemy.strength*.55)),outcome.enemy.faction,ui.era,false),morale:65},
        terrain:regions.sicilia.terrain,tactic:'triplexAcies',stance:'phalanx',
        roll:seededRoll(state.seed^state.year^0x534943).roll
      })
      next=withSlice(next,'army',applyBattleResult(army(next),contingent.id,ground))
      outcome.landingFailed=ground.outcome==='disaster'||ground.outcome==='defeat'
      landing='Desembarco en Sicilia · '+(outcome.landingFailed?'la guarnición resiste':'plaza tomada')+' · bajas propias '+countUnits(ground.playerLosses)+' · rivales '+countUnits(ground.enemyLosses)+'.'
    }
  }
  next = applyBattle(next, outcome)
  if (!won && !outcome.naval && typeof outcome.force === 'string') {
    const world = next.systems.world as WorldState
    const unit = army(next).armies.find(f => f.id === outcome.force)
    const retreat = unit && world.regions[unit.location].owner !== 'rome' &&
      landLinks[unit.location].find(id => world.regions[id].owner === 'rome' && !world.armies.some(a => a.at === id))
    if (retreat) next = withSlice(next, 'army', relocateForce(army(next), outcome.force, retreat))
  }
  // El general cae o es capturado: sale del mando y el mejor héroe en reserva lo releva.
  const lines: Chronicle[] = []
  let gain: HeroGain | undefined
  if (heroId && before) {
    const heroesNow = heroesOf(next)
    const after = heroesNow ? recordOf(heroesNow, heroId) : undefined
    const name = heroById[heroId]?.name ?? heroId
    const fate = !after ? 'dead' as const : outcome.generalFate === 'captured' ? 'captured' as const : undefined
    if (fate === 'captured' && heroesNow) next = withSlice(next, 'heroes', assign(heroesNow, heroId, 'idle').slice)
    let successor: string | undefined
    if (fate && session.combatant.kind === 'force') {
      const rel = succeedGenerals(next, [session.combatant.forceId])
      next = rel.state
      lines.push(...rel.lines)
      successor = (rel.state.systems.army as ArmyState).armies.concat((rel.state.systems.army as ArmyState).fleets).find(f => f.id === session.combatant.forceId)?.general
      successor = successor ? heroById[successor]?.name : undefined
    }
    next = reconcileGenerals(next)
    const level = after?.level ?? before.level
    gain = { name, xp: fate === 'dead' ? 0 : result.xp, levelBefore: before.level, levelAfter: level, xpBefore: before.xp, xpAfter: after?.xp ?? before.xp, need: xpFor(level), fate, successor }
    if (fate === 'dead') lines.unshift({ text: heroUi.fellNews(name, regionName(outcome.region)), tone: 'bad' })
    else if (fate === 'captured') lines.unshift({ text: heroUi.capturedNews(name), tone: 'bad' })
    else if (level > before.level) lines.unshift({ text: heroUi.levelUp(name, level), tone: 'good' })
  }
  const conquered = won && !outcome.landingFailed && outcome.kind === 'attack'
  if (conquered && session.combatant.kind === 'force') {
    next = withSlice(next, 'army', relocateForce(army(next), session.combatant.forceId, outcome.region))
  }
  // Transporte por mar: el ejército embarcado desembarca con la victoria o comparte las bajas de la flota.
  const carried = session.request.embark ? army(next).armies.find(a => a.id === session.request.embark) : undefined
  let transport: string | undefined
  if (carried && session.request.naval) {
    if (conquered) {
      next = withSlice(next, 'army', relocateForce(army(next), carried.id, outcome.region))
      transport = `«${carried.name}» desembarca en ${regionName(outcome.region)} y guarnece la plaza.`
      lines.push({ text: transport, tone: 'good' })
    } else if (!won) {
      const losses = scaleLosses(carried.units, result.ownLossPct)
      transport = `«${carried.name}» regresa al puerto. Bajas a bordo: ${num(countUnits(losses))}.`
      next = withSlice(next, 'army', applyLosses(army(next), carried.id, losses, result.moraleDelta))
      lines.push({ text: transport, tone: 'bad' })
    }
  }
  if(landing){
    transport=landing
    lines.push({text:landing,tone:outcome.landingFailed?'bad':'good'})
  }
  if(result.years>0){
    next=withSlice(next,'timeline',{...campaignRun(next),busyUntil:campaignPlus(next.year,result.years)})
    lines.push({text:'Cerco · sin nuevas ofensivas durante '+result.years+' años.',tone:'bad'})
  }
  if(!won){
    const dip=next.systems.diplomacy as {fides:number}|undefined
    const loss=result.outcome==='disaster'?4:2
    if(dip)next=withSlice(next,'diplomacy',{...dip,fides:Math.max(0,dip.fides-loss)})
    next={...next,glory:Math.max(0,next.glory-loss)}
    lines.push({text:'La derrota erosiona la reputación. Hasta −'+loss+' de gloria y Fides.',tone:'bad'})
  }
  if (won) next = { ...next, glory: next.glory + (result.outcome === 'crushing' ? 8 : 5) }
  const b = next.systems.world as WorldState | undefined
  if (b) {
    const loot = resources.flatMap(r => credited[r] ? [`${num(credited[r]!)} ${resourceText[r].toLowerCase()}`] : []).join(' · ')
    const line = `${outcomeText[result.outcome][0]} en ${regionName(outcome.region)}${loot ? `. Botín ingresado: ${loot}` : ''}.`
    next = withSlice(next, 'world', { ...b, campaignNews: [...(b.campaignNews ?? []), { text: line, tone: won ? 'good' : 'bad' }, ...lines] })
  }
  ui.view.battle = { ...session, flow: { ...session.flow, transport, credited, gain, conquered: conquered ? regionName(outcome.region) : undefined },
    playbackUntil: session.flow.mode3d || typeof matchMedia !== 'function' || matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : Date.now() + CLASH_MS + 150 }
  return { state: next }
}

registerPage({
  id: 'battle',
  title: () => systemUi.battleTitle,
  prefixes: ['battle-'],
  render: (state, _value, ui) => {
    const session = ensureSession(state, ui)
    if (!session) return `<div class="battle"><p class="empty">${ui.view.battleEmpty ? systemUi.noTroops : systemUi.noBattle}</p><div class="battle-actions">${btn(systemUi.closeBattle, 'battle-close', '', 'quiet')}</div></div>`
    return battlePanel(session.flow, battleEnv(state, ui, session), !!session.playbackUntil && Date.now() < session.playbackUntil)
  },
  mount: (root, _state, _value, ui, done) => {
    const session = sessionOf(ui)
    if(session?.flow.mode3d&&root.querySelector("canvas.bellum")){
      let gone=false,stop:(()=>void)|undefined
      void import("../scene/bellum").then(m=>{if(!gone)stop=m.field(root,session.flow)}).catch(()=>{if(!gone){session.flow.mode3d=false;done({toast:{message:"Vista táctica activada."}})}})
      return ()=>{gone=true;stop?.()}
    }
    if (!session?.flow.result) return
    const left = (session.playbackUntil ?? 0) - Date.now()
    if (left > 0) {
      const stop = playClash(root)
      const timer = setTimeout(() => done({}), left + 20)
      return () => { clearTimeout(timer); stop() }
    }
    const first = !session.flown
    session.flown = true
    return animateResult(root, first)
  },
  click: (action, _value, state, ui): PageResult | undefined => {
    const session = ensureSession(state, ui)
    if (!session) return action === 'battle-close' ? { close: true } : undefined
    if (session.flow.result) {
      if (action === 'battle-skip') { ui.view.battle = { ...session, playbackUntil: 0 }; return {} }
      if (action !== 'battle-close') return undefined
      delete ui.view.battle
      return session.request.kind === 'attack' ? afterAttack(state, session.request.region) : { close: true }
    }
    if (action === 'battle-close') {
      delete ui.view.battle
      return session.request.kind === 'attack' ? afterAttack(state, session.request.region) : { close: true }
    }
    if ((action === 'battle-confirm'||action==='battle-auto'||(action==='battle-round'&&_value!=='withdraw')) && session.request.kind === 'attack' && !session.flow.result) {
      const block = seasonBlock(state)
      if (block) return { toast: { message: block, kind: 'error' } }
    }
    if (action === 'battle-pick') haptic(8)
    if (action === 'battle-confirm') haptic(25)
    const res = handleBattleAction(session.flow, action, _value, battleEnv(state, ui, session, true))
    if (!res) return undefined
    if (res.done && session.flow.rounds?.length && session.request.kind==='attack'){
      delete ui.view.battle
      const next=withSlice(state,'timeline',{...campaignRun(state),busyUntil:campaignPlus(state.year,1)})
      return {...afterAttack(next,session.request.region),state:next,toast:{message:'Retirada · campaña cerrada hasta el año próximo.'}}
    }
    if (res.done) {
      delete ui.view.battle
      return session.request.kind === 'attack' ? afterAttack(state, session.request.region) : { close: true }
    }
    const updated = { ...session, flow: res.flow }
    ui.view.battle = updated
    return res.flow.result ? finishBattle(state, ui, updated) : {}
  },
})

/** Fuerzas aptas desde su ubicación actual. La guarnición solo hace salidas terrestres desde Roma. */
export function campaignForces(state: State, request: BattleRequest) {
  const slice = army(state)
  const forces = (request.naval ? slice.fleets : slice.armies).filter(force =>
    countUnits(force.units) > 0 && distance(force.location, request.region, request.naval) < Infinity)
  // Las campañas terrestres las ordena `conquest` (frontera, marcha, tope de destacamento); aquí solo queda la flota.
  const home = countUnits(addUnits(slice.garrison, legacyTroops(state.warriors, state.cavalry, state.garrison)))
  return {
    forces,
    garrison: !request.naval && distance('roma', request.region) < Infinity && home > 0 ? home : 0,
  }
}

registerPage({
  id: 'battle-force',
  title: () => 'Elegir fuerza de ataque',
  prefixes: ['campaign-'],
  render: (state, _value, ui) => {
    const request = ui.view.battleRequest as BattleRequest | undefined
    if (!request) return ''
    const { forces, garrison } = campaignForces(state, request)
    const land = request.naval ? undefined : landForceHtml(state, request, ui.view.preferredCampaignForce as string | undefined)
    const faction = request.enemy.faction
    const rel = faction ? (state.systems.diplomacy as { relations?: Record<string, { attitude?: number; treaties?: unknown[] }> } | undefined)?.relations?.[faction] : undefined
    const warning = faction && ((rel?.attitude ?? 0) > 15 || (rel?.treaties?.length ?? 0) > 0)
    return `<div class="battle"><h3>${regionName(request.region)}</h3>
      ${paceNotes(state, request)}
      ${request.naval&&request.region==='sicilia'&&scenario(state)?.year===-264?'<p>La flota disputa el mar. Solo el ejército embarcado puede ocupar Sicilia tras un segundo combate terrestre automático.</p>':''}
      ${warning ? '<p class="notice">Atacar a este pueblo deteriorará las relaciones y romperá los pactos vigentes.</p>' : ''}
      ${land ? land.html : `${forces.map(force => btn(`${force.name} · ${countUnits(force.units)} efectivos · ${regionName(force.location)}`, 'campaign-send', force.id, force.id === ui.view.preferredCampaignForce ? 'primary' : 'quiet', 'army')).join('')}
      ${garrison ? btn(`${systemUi.garrisonName} · ${garrison} efectivos`, 'campaign-send', 'garrison', 'quiet', 'wall') : ''}`}
      ${!request.naval && land?.siege ? btn('Organizar un asedio', 'siege-open', request.region, 'quiet', 'wall') : ''}
      ${request.naval && !forces.length ? '<p>Prepara una flota para una campaña marítima.</p>' : ''}
      <div class="button-row">${btn('Gestionar el ejército', 'army', '', 'quiet', 'army')}${btn('Volver al mapa', 'map-open', request.region, 'quiet', 'map')}</div></div>`
  },
  click: (action, value, state, ui) => {
    if (action === 'campaign-march') {
      const request = ui.view.battleRequest as BattleRequest | undefined
      if (!request || request.naval) return
      const [id, rush] = value.split(':')
      const sent = marchToBorder(state, id, request.region, rush === '1')
      delete ui.view.battleRequest
      return 'error' in sent ? { toast: { message: sent.error, kind: 'error' } }
        : { state: sent.state, toast: { message: sent.message, kind: 'ok' }, open: { page: 'map', value: request.region } }
    }
    if (action !== 'campaign-send') return
    const request = ui.view.battleRequest as BattleRequest | undefined
    if (!request) return
    const { forces } = campaignForces(state, request)
    if (!(request.naval ? forces.some(f => f.id === value) : canAttackNow(state, request, value)))
      return { toast: { message: systemUi.noTroops, kind: 'error' } }
    if (request.naval && value !== 'garrison') { const sea = seaChoice(state, ui, request, value); if (sea) return sea }
    delete ui.view.preferredCampaignForce
    ui.view.battleRequest = { ...request, force: value === 'garrison' ? undefined : value }
    // Atacar a un pueblo con tratos (o sin guerra declarada en la República): aviso y voto antes de la batalla.
    return openGate(state, ui, request.region, request.enemy.faction, { page: 'battle' }) ?? { open: { page: 'battle' } }
  },
})
