import { veteranBonus, type Experience } from './experience'
// Resolución de combate (§8.3), terrestre y naval. Pura y determinista: toda la aleatoriedad entra por `roll()`.
import { chronicleLine, siegeChronicle } from '../data/text-army'
import { combat, stances, stanceTerrain, tacticFit, tacticIds, tactics, terrainMods, type OutcomeId, type TacticFit, type TacticId } from '../data/tactics'
import { defaultUnit, factionRoster, units } from '../data/units'
import type { EquipmentId } from '../data/armory'
import { equipmentMods } from './armory'
import type { Stock } from '../data/rules'
import { factions } from '../data/factions'
import type { Chronicle, Era, FactionId, ModKey, Mods, Stance, Terrain, UnitCategory } from './contracts'
import { applyLosses, armyPower, countUnits, type ArmyState, type GeneralInfo, type Units } from './army'

export type Side = { units: Units; morale: number; general?: GeneralInfo; mods?: Mods; name?: string; experience?: Experience; equipment?: readonly EquipmentId[] }
export type Composition = Record<UnitCategory, number>
export type StanceWeights = Record<Stance, number>
export type GeneralFate = 'safe' | 'dead' | 'captured'
export type BattleInput = {
  player: Side
  enemy: Side
  tactic: TacticId
  /** Postura real del enemigo (se saca con pickStance al empezar la batalla). */
  stance: Stance
  terrain: Terrain
  /** Nivel de muralla de la ciudad defensora (0 = campo abierto). */
  walls?: number
  playerDefends?: boolean
  /** Ventajas de héroes: multiplicador del botín y de la duración del asedio por hambre (por omisión 1). */
  lootFactor?: number
  siegeFactor?: number
  roll: () => number
  rounds?: { force: number; ownLoss: number; enemyLoss: number; pursuit?: boolean }
}
export type BattleMods = { triangle: number; enemyTriangle: number; tactic: number; general: number; morale: number; terrain: number; walls: number; random: number }
export type BattleResult = {
  tactic: TacticId
  stance: Stance
  fit: TacticFit
  riskFailed: boolean
  outcome: OutcomeId
  ratio: number
  playerForce: number
  enemyForce: number
  mods: BattleMods
  ownLossPct: number
  enemyLossPct: number
  playerLosses: Units
  enemyLosses: Units
  loot: Partial<Stock>
  xp: number
  moraleDelta: number
  generalFate: GeneralFate
  /** Años que dura el asedio por hambre (0 si se lucha). */
  years: number
  chronicle: Chronicle
  rout?: Rout
}
export type BattleSetup = {
  /** Fuerza enemiga estimada [mín, máx]: la misma cifra que muestran las noticias, la amenaza y la ficha de región. */
  estimateError?: number
  estimate?: readonly [number, number]
  armyId: string
  enemyName: string
  enemy: Side
  stanceWeights: StanceWeights
  terrain: Terrain
  walls: number
  playerDefends: boolean
  naval: boolean
}

const triangleCats = ['infantry', 'cavalry', 'ranged'] as const
const beats: Record<string, UnitCategory> = { infantry: 'cavalry', cavalry: 'ranged', ranged: 'infantry' }
const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n))
const lerp = (range: readonly [number, number] | readonly number[], t: number) => range[0] + (range[1] - range[0]) * t

export function composition(u: Units): Composition {
  const out: Composition = { infantry: 0, cavalry: 0, ranged: 0, siege: 0, naval: 0 }
  const total = countUnits(u)
  if (total === 0) return out
  for (const [id, n] of Object.entries(u)) out[units[id].category] += n / total
  return out
}
/** Multiplicador del triángulo para una categoría contra la composición enemiga (×1,30 / ×0,80 / ×1). */
export function triangleFactor(category: UnitCategory, foe: Composition) {
  if (!triangleCats.includes(category as typeof triangleCats[number])) return 1
  const total = triangleCats.reduce((s, c) => s + foe[c], 0)
  if (total === 0) return 1
  return triangleCats.reduce((s, c) => s + foe[c] / total * (beats[category] === c ? combat.triangle.beats : beats[c] === category ? combat.triangle.beaten : 1), 0)
}
/** mod_triangle de una composición contra otra: media de los factores ponderada por el ataque de cada unidad. */
export function triangleMod(own: Units, foe: Units) {
  const comp = composition(foe)
  let weight = 0
  let sum = 0
  for (const [id, n] of Object.entries(own)) {
    const w = units[id].attack * n
    weight += w
    sum += w * triangleFactor(units[id].category, comp)
  }
  return weight ? sum / weight : 1
}
const moraleMod = (side: Side) => combat.morale.base + combat.morale.slope * clamp(side.morale + (side.mods?.morale ?? 0), 0, 100)
export const generalMod = (side: Side, penalize: boolean) =>
  side.general ? 1 + side.general.level * combat.general.perLevel + (side.general.bonus ?? 0) : penalize ? combat.noGeneral : 1
const wallFactor = (walls: number) => 1 + combat.wallDefense.perLevel * Math.min(walls, combat.wallDefense.maxLevels)

type Frame = { foe: Units; attacking: boolean; walls: number; terrain: Terrain; stance?: Stance; boarding: boolean }
/** Σ (ataque × cantidad × triángulo × asedio × mods por categoría × terreno), sin táctica, general, moral ni azar. */
function baseForce(side: Side, f: Frame) {
  const comp = composition(f.foe)
  let total = 0
  let terrainWeighted = 0
  for (const [id, n] of Object.entries(side.units)) {
    const u = units[id]
    let a = u.attack * n * (1 + (side.mods?.[`attack.${u.category}` as ModKey] ?? 0)) * triangleFactor(u.category, comp)
    if (f.attacking && f.walls > 0) a *= u.category === 'siege' ? combat.siege.walls : combat.assaultWithoutSiege
    else if (f.attacking && u.category === 'siege') a *= combat.siege.open
    if (f.boarding && u.corvus) a *= combat.corvus
    total += a
    const kit = side.equipment ? equipmentMods(u.category, side.equipment) : {}
    const equipmentFactor = 1 + (kit[`attack.${u.category}`] ?? 0) + (!f.attacking ? kit.defense ?? 0 : 0) + (kit.morale ?? 0) / 140
    terrainWeighted += a * terrainMods[f.terrain][u.category] * (1 + (u.terrain[f.terrain] ?? 0)) * (1 + (u.morale - 60) / 300) * equipmentFactor * veteranBonus(side.experience?.[id] ?? 0)
  }
  const terrain = total ? terrainWeighted / total * (f.stance ? stanceTerrain[f.terrain]?.[f.stance] ?? 1 : 1) : 1
  return { total, terrain }
}

/** Reparte bajas (fracción del total) entre tipos de unidad por mayor resto: la suma es round(total × pct). */
export function scaleLosses(u: Units, pct: number): Units {
  const entries = Object.entries(u).map(([id, n]) => ({ id, exact: n * pct, floor: Math.floor(n * pct), frac: n * pct - Math.floor(n * pct) }))
  let rest = Math.round(entries.reduce((s, e) => s + e.exact, 0)) - entries.reduce((s, e) => s + e.floor, 0)
  for (const e of [...entries].sort((a, b) => b.frac - a.frac)) if (rest-- > 0) e.floor++
  return Object.fromEntries(entries.filter(e => e.floor > 0).map(e => [e.id, e.floor]))
}
const pickBand = (ratio: number) => combat.bands.find(b => ratio >= b.from)!

export type Rout = { side: 'own' | 'enemy'; unit: string; fled: number; chased: number }

function routOf(side: Side, losses: Units, enemyWon: boolean, pursuit: boolean, moraleShock: number): Rout | undefined {
  const unitsLeft = Object.entries(side.units).map(([id, n]) => ({ id, n: n - (losses[id] ?? 0) }))
    .filter(unit => unit.n >= 4).sort((a, b) => units[a.id].morale - units[b.id].morale)
  const unit = unitsLeft[0]
  if (!unit || side.morale + (side.mods?.morale ?? 0) + (units[unit.id].morale - 60) / 2 - moraleShock >= 45) return
  const fled = Math.max(1, Math.floor(unit.n * 0.33))
  return { side: enemyWon ? 'own' : 'enemy', unit: unit.id, fled, chased: pursuit ? Math.max(1, Math.floor(fled * 0.35)) : 0 }
}

export function resolveBattle(input: BattleInput): BattleResult {
  const { player, enemy, tactic, stance, roll } = input
  const t = tactics[tactic]
  const naval = t.naval
  const terrain: Terrain = naval ? 'coast' : input.terrain
  const walls = naval ? 0 : input.walls ?? 0
  const defends = input.playerDefends ?? false
  const fit = tacticFit(tactic, stance)

  const random = lerp([combat.random.min, combat.random.max], roll())
  const riskFailed = t.risk ? roll() < t.risk.chance : false
  const tacticMod = combat.tactic[fit] * (t.bonus ?? 1) * (riskFailed ? t.risk!.mult : 1)

  const mine = baseForce(player, { foe: enemy.units, attacking: !defends, walls, terrain, boarding: tacticIsBoarding(tactic) })
  const theirs = baseForce(enemy, { foe: player.units, attacking: defends, walls, terrain, stance, boarding: false })
  const wallsMod = walls > 0 ? (defends ? wallFactor(walls) + (player.mods?.cityDefense ?? 0) : 1) : 1
  const enemyWalls = walls > 0 && !defends ? wallFactor(walls) : 1
  const general = generalMod(player, true)
  const morale = moraleMod(player)
  const defendBonus = defends ? 1 + (player.mods?.defense ?? 0) : 1
  const home = naval ? 1 : combat.defender
  const playerForce = mine.total * tacticMod * general * morale * mine.terrain * wallsMod * defendBonus * (defends ? home : 1) * random * (input.rounds?.force ?? 1)
  const enemyForce = Math.max(1e-6, theirs.total * generalMod(enemy, false) * moraleMod(enemy) * theirs.terrain * enemyWalls * (defends ? 1 : home))
  const mods: BattleMods = {
    triangle: triangleMod(player.units, enemy.units), enemyTriangle: triangleMod(enemy.units, player.units), tactic: tacticMod,
    general, morale, terrain: mine.terrain * (defends ? home : 1), walls: defends ? wallsMod : enemyWalls, random,
  }
  const rawRatio = playerForce / enemyForce

  // Asedio por hambre: sin batalla, años de cerco y bajas mínimas.
  if (t.siege && rawRatio >= combat.starvation.minRatio) {
    const ownLossPct = lerp(combat.starvation.own, roll())
    const years = Math.max(1, Math.ceil((Math.ceil(walls / combat.starvation.yearsPerWall) + 1) * (input.siegeFactor ?? 1)))
    const playerLosses = scaleLosses(player.units, ownLossPct)
    const virtual = scaleLosses(enemy.units, 0.4)
    return {
      tactic, stance, fit: 'neutral', riskFailed: false, outcome: 'victory', ratio: rawRatio, playerForce, enemyForce, mods, ownLossPct, enemyLossPct: 0,
      playerLosses, enemyLosses: {}, loot: lootOf(virtual, input.lootFactor), xp: Math.round(combat.bands[1].xp * 0.8), moraleDelta: combat.bands[1].morale, generalFate: 'safe', years,
      chronicle: { text: siegeChronicle(years), tone: 'good' },
    }
  }

  const band = pickBand(rawRatio)
  let ownLossPct = clamp(lerp(band.own, roll()) * (input.rounds?.ownLoss ?? 1), 0, 1)
  let enemyLossPct = clamp(lerp(band.enemy, roll()) * (input.rounds?.enemyLoss ?? 1), 0, 1)
  const playerLosses = scaleLosses(player.units, ownLossPct)
  const enemyLosses = scaleLosses(enemy.units, enemyLossPct)
  let generalFate: GeneralFate = 'safe'
  if (band.id === 'disaster' && player.general) {
    const r = roll()
    generalFate = r < combat.generalFate.dead ? 'dead' : r < combat.generalFate.dead + combat.generalFate.captured ? 'captured' : 'safe'
  }
  const won = band.id === 'crushing' || band.id === 'victory'
  const rout = input.rounds?.pursuit !== undefined && !naval
    ? routOf(won ? enemy : player, won ? enemyLosses : playerLosses, !won, won ? input.rounds.pursuit : stance === 'charge',
      band.id === 'crushing' || band.id === 'disaster' ? 21 : 8) : undefined
  if (rout?.chased) {
    const losses = won ? enemyLosses : playerLosses
    losses[rout.unit] = (losses[rout.unit] ?? 0) + rout.chased
    if (won) enemyLossPct = countUnits(losses) / Math.max(1, countUnits(enemy.units))
    else ownLossPct = countUnits(losses) / Math.max(1, countUnits(player.units))
  }
  const variant = Math.floor(roll() * 2)
  return {
    tactic, stance, fit, riskFailed, outcome: band.id, ratio: rawRatio, playerForce, enemyForce, mods, ownLossPct, enemyLossPct, playerLosses, enemyLosses, rout,
    loot: won ? lootOf(enemyLosses, input.lootFactor) : {}, xp: Math.round(band.xp * clamp(1 / rawRatio, 0.5, 2)), moraleDelta: band.morale, generalFate, years: 0,
    chronicle: { text: chronicleLine(tactic, fit, band.id, terrain, variant, riskFailed), tone: won ? 'good' : 'bad' },
  }
}
const tacticIsBoarding = (id: TacticId) => id === 'boarding'
function lootOf(enemyLosses: Units, factor = 1): Partial<Stock> {
  const value = Object.entries(enemyLosses).reduce((s, [id, n]) => s + units[id].attack * n, 0)
  return Object.fromEntries(([['coins', combat.loot.coins], ['wheat', combat.loot.wheat], ['iron', combat.loot.iron]] as const)
    .map(([r, k]) => [r, Math.round(value * k * factor)]).filter(([, v]) => (v as number) > 0))
}

/** Aplica el resultado a la fuerza propia: bajas, moral y destino del general. */
export const applyBattleResult = (slice: ArmyState, forceId: string, result: BattleResult): ArmyState =>
  applyLosses(slice, forceId, result.playerLosses, result.moraleDelta, result.generalFate)

// ---------- Informe de exploradores ----------
export type ScoutReport = {
  /** Fuerza enemiga estimada (Σ ataque) y rango en el que cae la real. */
  strength: number
  low: number
  high: number
  /** Margen de error (0,30 = ±30 %). */
  error: number
  composition: Composition
  /** Probabilidad (en %) de cada postura según los exploradores. */
  stances: StanceWeights
  likely: Stance
}
export const scoutError = (mods: Mods = {}, general?: GeneralInfo) =>
  Math.max(combat.scoutMinError, combat.scoutError * (1 - (mods.scouting ?? 0) - (general?.scouting ?? 0)))
export function scoutReport(enemy: Units, weights: StanceWeights, mods: Mods, roll: () => number, general?: GeneralInfo): ScoutReport {
  const error = scoutError(mods, general)
  const truth = armyPower(enemy)
  const strength = Math.round(truth * (1 + error * (2 * roll() - 1)))
  const comp = composition(enemy)
  const total = stances.reduce((s, k) => s + weights[k], 0) || 1
  const accuracy = clamp(0.6 + 0.8 * (mods.scouting ?? 0), 0, 1)
  const probs = Object.fromEntries(stances.map(k => [k, Math.round(100 * (accuracy * weights[k] / total + (1 - accuracy) / stances.length))])) as StanceWeights
  return {
    strength, error, low: Math.round(strength / (1 + error)), high: Math.round(strength / (1 - error)),
    composition: Object.fromEntries(Object.entries(comp).map(([k, v]) => [k, Math.round(v * 100)])) as Composition,
    stances: probs, likely: stances.reduce((best, k) => probs[k] > probs[best] ? k : best, stances[0]),
  }
}
/** Elige la postura real del enemigo según los pesos de su pueblo. */
export function pickStance(weights: StanceWeights, roll: () => number): Stance {
  const total = stances.reduce((s, k) => s + Math.max(0, weights[k]), 0)
  let r = roll() * total
  for (const k of stances) { r -= Math.max(0, weights[k]); if (r < 0) return k }
  return stances[stances.length - 1]
}
/** Fuerza enemiga abstracta a partir de una fuerza total y una composición (para facciones y regiones). */
export function forceFromStrength(strength: number, comp: Partial<Composition>, era: Era, faction?: keyof typeof factionRoster): Units {
  const out: Units = {}
  for (const [cat, share] of Object.entries(comp) as [UnitCategory, number][]) {
    const localId = faction && factionRoster[faction]?.[cat]
    const local = localId ? units[localId] : undefined
    const u = local && local.era <= era ? local : defaultUnit(cat, era)
    const n = u ? Math.round(strength * share / u.attack) : 0
    if (n > 0) out[u.id] = n
  }
  return out
}

/** Fuerza de la flota que defiende una costa a partir de la fuerza terrestre de la región (misma regla en el consejo y en los avisos). */
export const navalEnemyStrength = (landStrength: number) =>
  Math.round(clamp(landStrength * combat.navalEnemy.share, combat.navalEnemy.min, combat.navalEnemy.max))

/** Semilla estable por campaña, año, plaza y tipo de combate. No consume tiradas de la interfaz. */
export function intelligenceSeed(seed: number, year: number, location: string, defense: boolean) {
  let hash = (seed ^ year ^ (defense ? 0x9e3779b9 : 0)) >>> 0
  for (const character of location) hash = Math.imul(hash ^ character.charCodeAt(0), 16777619) >>> 0
  return hash
}

/** Límite conservador: incluso la peor táctica terrestre y el azar mínimo producen victoria. */
export function overwhelmingOdds(setup: BattleSetup, player: Side) {
  const available = tacticIds.filter(id => tactics[id].naval === setup.naval)
  return available.every(tactic => stances.every(stance => resolveBattle({
    player, enemy: setup.enemy, tactic, stance, terrain: setup.terrain, walls: setup.walls,
    playerDefends: setup.playerDefends, roll: () => 0,
  }).ratio >= 1))
}

const defaultMix = { infantry: 0.7, cavalry: 0.2, ranged: 0.1 }
/** Tropas enemigas para una fuerza dada: las usan el consejo de guerra y la tarjeta de amenaza (mismo número de efectivos). */
export function enemyUnitsFor(strength: number, faction: FactionId | undefined, era: Era, naval: boolean): Units {
  const composition: Partial<Composition> = naval ? { naval: 1 } : (faction ? factions[faction]?.mix : undefined) ?? defaultMix
  const out = forceFromStrength(strength, composition, era, faction)
  return countUnits(out) === 0 ? forceFromStrength(strength, defaultMix, era) : out
}
