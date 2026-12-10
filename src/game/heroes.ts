import {
  heroById, heroDefs, heroRules, keyMods, keyTargets, shiftYear, talentById, yearsBetween,
  type AbilityEffect, type HeroBranch, type HeroDef, type HeroRole, type Named,
} from '../data/heroes'
import { edgeText, heroUi, modLines } from '../data/heroes-text'
import { heroText } from '../data/text-politics'
import { sumMods, type Chronicle, type FactionId, type Mods, type YearContext, type YearOutcome } from './contracts'
import type { Signal } from './types'

export type HeroRecord = {
  id: string; level: number; xp: number; talents: string[]; role: HeroRole
  assignment?: string; cooldown: number; deathYear: number
}
export type ActiveEffect = { heroId: string; years: number; effect: AbilityEffect }
export type HeroesState = {
  available: string[]
  recruited: HeroRecord[]
  dead: { id: string; year: number; cause: 'age' | 'battle'; /** Nivel que tenía al caer (para resucitarlo). */ level?: number }[]
  /** Año de muerte decidido al aparecer (fecha histórica ±5 años). */
  fates: Record<string, number>
  active: ActiveEffect[]
}
export type HeroResult = { ok: boolean; slice: HeroesState; message: string; spent?: number; effect?: AbilityEffect }

export const emptyHeroes = (): HeroesState => ({ available: [], recruited: [], dead: [], fates: {}, active: [] })
export const xpFor = (level: number) => heroRules.xpBase + heroRules.xpPerLevel * level
export const heroAge = (def: HeroDef, year: number) => def.born === undefined ? undefined : yearsBetween(def.born, year)
export const talentPoints = (r: HeroRecord) => r.level - 1 - r.talents.length
export const recordOf = (s: HeroesState, id: string) => s.recruited.find(r => r.id === id)

const scale = (m: Mods, f: number): Mods => Object.fromEntries(Object.entries(m).map(([k, v]) => [k, v * f]))
const fail = (slice: HeroesState, message: string): HeroResult => ({ ok: false, slice, message })
const replace = (s: HeroesState, r: HeroRecord): HeroesState => ({ ...s, recruited: s.recruited.map(x => x.id === r.id ? r : x) })

function fateOf(def: HeroDef, roll: () => number) {
  if (def.exactDeath) return def.died
  const spread = heroRules.deathSpread
  return Math.max(shiftYear(def.died, Math.floor(roll() * (2 * spread + 1)) - spread), shiftYear(def.appears, heroRules.minLife))
}

/** Heroes que aparecen hasta `year` (se llama al empezar la partida y cada año). */
function appear(s: HeroesState, year: number, roll: () => number) {
  const seen = new Set([...s.available, ...s.recruited.map(r => r.id), ...s.dead.map(d => d.id)])
  const added: HeroDef[] = []
  let out = s
  for (const def of heroDefs) {
    if (seen.has(def.id) || def.appears > year) continue
    const fate = fateOf(def, roll)
    if (fate <= year) out = { ...out, dead: [...out.dead, { id: def.id, year: fate, cause: 'age' }], fates: { ...out.fates, [def.id]: fate } }
    else {
      out = { ...out, available: [...out.available, def.id], fates: { ...out.fates, [def.id]: fate } }
      added.push(def)
    }
  }
  return { slice: out, added }
}
export const startHeroes = (year: number, roll: () => number) => appear(emptyHeroes(), year, roll).slice

export function gainXp(s: HeroesState, id: string, amount: number): HeroesState {
  const r = recordOf(s, id)
  if (!r || amount <= 0) return s
  let { level, xp } = r
  xp += amount
  while (level < heroRules.maxLevel && xp >= xpFor(level)) { xp -= xpFor(level); level++ }
  if (level >= heroRules.maxLevel) xp = 0
  return replace(s, { ...r, level, xp })
}

/** Lo que la Estatua del héroe permite: `level` (0 = no hay) y `cap` = héroes a la vez (lo calcula `heroCap` de game/city.ts). */
export type StatueGate = { level: number; cap: number }
/** Gloria que cuesta resucitar a un caído en batalla: más barato cuanto mayor es la Estatua. */
export const reviveCost = (def: HeroDef, level: number) => {
  const r = heroRules.statue.revive
  return Math.ceil(def.glory * Math.max(r.min, r.base - r.perLevel * level))
}
/** Caídos en batalla que aún podrían vivir (su año histórico de muerte no ha llegado). */
export const revivable = (s: HeroesState, year: number) =>
  s.dead.filter(d => d.cause === 'battle' && (s.fates[d.id] ?? -Infinity) > year && !s.recruited.some(r => r.id === d.id))

/** `statue` = Estatua del héroe; si no se indica no se aplica el límite (solo para pruebas). */
export function recruit(s: HeroesState, id: string, glory: number, statue?: StatueGate): HeroResult {
  const def = heroById[id]
  if (!def || !s.available.includes(id)) return fail(s, heroText.notAvailable)
  if (statue) {
    if (statue.level < 1) return fail(s, heroUi.needStatue)
    if (s.recruited.length >= statue.cap) return fail(s, heroUi.full(statue.cap))
  }
  if (glory < def.glory) return fail(s, heroText.noGlory(def.glory))
  const rec: HeroRecord = { id, level: 1, xp: 0, talents: [], role: 'idle', cooldown: 0, deathYear: s.fates[id] }
  return { ok: true, spent: def.glory, message: heroText.recruited(def.name),
    slice: { ...s, available: s.available.filter(x => x !== id), recruited: [...s.recruited, rec] } }
}

/** Resucita a un héroe caído en batalla: vuelve con la mitad de su nivel y sin talentos. */
export function revive(s: HeroesState, id: string, glory: number, statue: StatueGate, year: number): HeroResult {
  const def = heroById[id]
  const dead = s.dead.find(d => d.id === id && d.cause === 'battle')
  if (!def || !dead || !revivable(s, year).includes(dead)) return fail(s, heroText.notAvailable)
  if (statue.level < 1) return fail(s, heroUi.needStatue)
  if (s.recruited.length >= statue.cap) return fail(s, heroUi.full(statue.cap))
  const cost = reviveCost(def, statue.level)
  if (glory < cost) return fail(s, heroText.noGlory(cost))
  const level = Math.max(1, Math.ceil((dead.level ?? 1) * heroRules.statue.reviveLevelKept))
  const rec: HeroRecord = { id, level, xp: 0, talents: [], role: 'idle', cooldown: 0, deathYear: s.fates[id] }
  return { ok: true, spent: cost, message: `${def.name} vuelve a Roma. ${heroUi.reviveNote(level)}`,
    slice: { ...s, dead: s.dead.filter(d => d !== dead), recruited: [...s.recruited, rec] } }
}

/** El mejor candidato en reserva para relevar a un general caído: rama militar y nivel alto. */
export function successorFor(s: HeroesState): string | undefined {
  const idle = s.recruited.filter(r => r.role === 'idle')
  idle.sort((a, b) => Number(heroById[b.id].branch === 'military') - Number(heroById[a.id].branch === 'military') || b.level - a.level)
  return idle[0]?.id
}

export function assign(s: HeroesState, id: string, role: HeroRole, assignment?: string): HeroResult {
  const r = recordOf(s, id)
  if (!r) return fail(s, heroText.notRecruited)
  const key = role === 'general' || role === 'governor' ? assignment ?? '' : undefined
  const clash = (x: HeroRecord) => x.id !== id && x.role === role && (role === 'magistrate' || (role !== 'idle' && (x.assignment ?? '') === key))
  const next = s.recruited.map(x => x.id === id ? { ...x, role, assignment: role === 'idle' || role === 'magistrate' ? undefined : assignment }
    : clash(x) ? { ...x, role: 'idle' as HeroRole, assignment: undefined } : x)
  return { ok: true, slice: { ...s, recruited: next }, message: heroText.assigned(heroById[id].name, role) }
}

export function learnTalent(s: HeroesState, id: string, talentId: string): HeroResult {
  const r = recordOf(s, id), t = talentById[talentId]
  if (!r || !t) return fail(s, heroText.notRecruited)
  if (r.talents.includes(talentId)) return fail(s, heroText.known)
  if (talentPoints(r) < 1) return fail(s, heroText.noPoints)
  if (t.req && !r.talents.includes(t.req)) return fail(s, heroText.needs(talentById[t.req].name))
  return { ok: true, slice: replace(s, { ...r, talents: [...r.talents, talentId] }), message: heroText.learned(t.name) }
}

export function useAbility(s: HeroesState, id: string): HeroResult {
  const r = recordOf(s, id), def = heroById[id]
  if (!r || !def) return fail(s, heroText.notRecruited)
  if (r.cooldown > 0) return fail(s, heroText.cooling(r.cooldown))
  const effect = def.ability.effect
  const active = effect.years > 0 ? [...s.active.filter(a => a.heroId !== id), { heroId: id, years: effect.years, effect }] : s.active
  return { ok: true, effect, message: heroText.used(def.ability.name),
    slice: { ...replace(s, { ...r, cooldown: def.ability.cooldown }), active } }
}

/** Un héroe cae en batalla (lo llama el motor de combate). */
export function heroFell(s: HeroesState, id: string, year: number): HeroResult {
  const r = recordOf(s, id)
  if (!r) return fail(s, heroText.notRecruited)
  return { ok: true, message: heroText.fell(heroById[id].name),
    slice: { ...s, recruited: s.recruited.filter(x => x.id !== id), active: s.active.filter(a => a.heroId !== id),
      dead: [...s.dead, { id, year, cause: 'battle', level: r.level }] } }
}

const treeMods = (r: HeroRecord, trees: HeroBranch[], main: HeroBranch): Mods[] =>
  r.talents.map(t => talentById[t]).filter(t => t && trees.includes(t.tree))
    .map(t => t.tree === main ? t.mods : scale(t.mods, heroRules.offBranchFactor))
const levelMods = (branch: HeroBranch, level: number, own: boolean): Mods =>
  scale(heroRules.perLevel[branch], (level - 1) * (own ? 1 : heroRules.offBranchFactor))

/** Lo que aporta un héroe en un papel concreto (talentos del árbol del papel y nivel). Las habilidades activas van aparte, en heroMods. */
export function roleMods(r: HeroRecord, role: HeroRole): Mods {
  const main = heroById[r.id].branch
  if (role === 'magistrate') return sumMods(...treeMods(r, ['government', 'politics'], main), ...(['government', 'politics'] as const).map(b => levelMods(b, r.level, main === b)))
  if (role === 'governor') return sumMods(...treeMods(r, ['government'], main), levelMods('government', r.level, main === 'government'))
  if (role === 'general') return sumMods(...treeMods(r, ['military'], main), levelMods('military', r.level, main === 'military'))
  return {}
}

/** Modificadores globales: habilidades activas + héroes magistrados (gobierno y política) y gobernadores (gobierno). */
export function heroMods(s: HeroesState): Mods {
  const out: Mods[] = s.active.map(a => a.effect.mods ?? {})
  for (const k of activeKeys(s)) out.push(keyMods[k.key]?.(k.arg) ?? {})
  for (const r of s.recruited) if (r.role === 'magistrate' || r.role === 'governor') out.push(roleMods(r, r.role))
  return sumMods(...out)
}

/** Bono del general al ejército que manda (talentos militares y nivel; no incluye habilidades activas, que van en heroMods). */
export function generalBonus(s: HeroesState, heroId: string): Mods {
  const r = recordOf(s, heroId)
  return r && r.role === 'general' ? roleMods(r, 'general') : {}
}

/** Efectos con nombre activos ahora (los aplica el motor). */
export const activeKeys = (s: HeroesState): (Named & { heroId: string; years: number })[] =>
  s.active.flatMap(a => (a.effect.keys ?? []).map(k => ({ ...k, heroId: a.heroId, years: a.years })))
export const hasKey = (s: HeroesState, key: Named['key']) => s.active.some(a => a.effect.keys?.some(k => k.key === key))

/** Ventajas que dan las habilidades activas en una batalla concreta (las lee el sistema del ejército). */
export type BattleEdges = {
  /** Modificadores de ataque contra este enemigo (se suman a los de Side.mods). */
  mods: Mods
  /** Multiplicador del botín (1 = sin cambio). */
  lootFactor: number
  /** Multiplicador de la duración del asedio por hambre (1 = sin cambio). */
  siegeFactor: number
  /** Bono de ataque naval al abordar (0 = sin bono). */
  corvus: number
  /** Fracción de fuerza que pierde el enemigo antes de combatir. */
  enemyWeaken: number
  notes: { heroId: string; ability: string; text: string }[]
}
export const noEdges = (): BattleEdges => ({ mods: {}, lootFactor: 1, siegeFactor: 1, corvus: 0, enemyWeaken: 0, notes: [] })
const pct = (n: number) => Math.round(n * 100)

export function battleEdges(s: HeroesState | undefined, ctx: { faction?: FactionId; naval?: boolean }): BattleEdges {
  const out = noEdges()
  if (!s) return out
  const mods: Mods[] = []
  const note = (heroId: string, text: string) => out.notes.push({ heroId, ability: heroById[heroId].ability.name, text })
  for (const a of s.active) {
    const name = heroById[a.heroId]?.ability.name
    if (!name) continue
    for (const k of a.effect.keys ?? []) {
      const arg = k.arg
      const target = keyTargets[k.key as keyof typeof keyTargets]
      if (target) {
        const bonus = arg ?? 0.25
        if (ctx.faction && (target.factions as readonly string[]).includes(ctx.faction)) {
          mods.push(k.key === 'catalaunian' ? { 'attack.cavalry': bonus } : { 'attack.infantry': bonus, 'attack.cavalry': bonus, 'attack.ranged': bonus })
          note(a.heroId, edgeText.vs(target.label, pct(bonus)))
        }
      } else if (k.key === 'loot' || k.key === 'twoBattles') { out.lootFactor += arg ?? 0; note(a.heroId, edgeText.loot(pct(arg ?? 0))) }
      else if (k.key === 'halfSiege') { out.siegeFactor *= 1 - (arg ?? 0.5); note(a.heroId, edgeText.siege(pct(arg ?? 0.5))) }
      else if (k.key === 'corvus' && ctx.naval) { out.corvus = Math.max(out.corvus, arg ?? 0.5); note(a.heroId, edgeText.corvus(pct(arg ?? 0.5))) }
      else if (k.key === 'cunctator') { out.enemyWeaken = Math.min(0.5, out.enemyWeaken + (arg ?? 0.1)); note(a.heroId, edgeText.weaken(pct(arg ?? 0.1))) }
    }
  }
  out.mods = sumMods(...mods)
  return out
}

export type GeneralSummary = { id: string; name: string; level: number; xp: number; need: number; maxed: boolean; talents: string[]; mods: Mods; bonus: string[] }
/** Lo que aporta un héroe general a su ejército (talentos militares y nivel), para mostrarlo en la batalla y en la pantalla del ejército. */
export function generalSummary(s: HeroesState | undefined, heroId: string | undefined): GeneralSummary | undefined {
  const r = heroId && s ? recordOf(s, heroId) : undefined
  if (!r || !s) return undefined
  const mods = roleMods(r, 'general')
  return {
    id: r.id, name: heroById[r.id].name, level: r.level, xp: r.xp, need: xpFor(r.level), maxed: r.level >= heroRules.maxLevel,
    talents: r.talents.map(t => talentById[t]?.name).filter((x): x is string => !!x), mods, bonus: modLines(mods),
  }
}

export function resolveHeroesYear(ctx: YearContext, s: HeroesState): YearOutcome<HeroesState> {
  const chronicle: Chronicle[] = [], signals: Signal[] = []
  let slice: HeroesState = {
    ...s,
    recruited: s.recruited.map(r => ({ ...r, cooldown: Math.max(0, r.cooldown - 1) })),
    active: s.active.map(a => ({ ...a, years: a.years - 1 })).filter(a => a.years > 0),
  }
  for (const r of slice.recruited) slice = gainXp(slice, r.id, heroRules.xpPerYear[r.role])
  const old = slice.recruited.filter(r => r.deathYear <= ctx.year)
  if (old.length) {
    for (const r of old) chronicle.push({ text: heroText.died(heroById[r.id].name), tone: 'bad' })
    signals.push('heroDied')
    slice = { ...slice,
      recruited: slice.recruited.filter(r => !old.includes(r)),
      active: slice.active.filter(a => !old.some(r => r.id === a.heroId)),
      dead: [...slice.dead, ...old.map(r => ({ id: r.id, year: ctx.year, cause: 'age' as const, level: r.level }))] }
  }
  const gone = slice.available.filter(id => slice.fates[id] <= ctx.year)
  if (gone.length) slice = { ...slice, available: slice.available.filter(id => !gone.includes(id)),
    dead: [...slice.dead, ...gone.map(id => ({ id, year: ctx.year, cause: 'age' as const }))] }
  const found = appear(slice, ctx.year, ctx.roll)
  slice = found.slice
  for (const def of found.added) chronicle.push({ text: heroText.appeared(def.name, def.legendary), tone: 'good' })
  if (found.added.length) signals.push('heroAppeared')
  return { slice, chronicle, signals }
}

export function validateHeroes(s: HeroesState): string[] {
  const errors: string[] = []
  const ids = [...s.available, ...s.recruited.map(r => r.id), ...s.dead.map(d => d.id)]
  for (const id of ids) if (!heroById[id]) errors.push(`héroe desconocido: ${id}`)
  if (new Set(ids).size !== ids.length) errors.push('héroe repetido en varias listas')
  for (const id of [...s.available, ...s.recruited.map(r => r.id)]) if (typeof s.fates[id] !== 'number') errors.push(`sin año de muerte: ${id}`)
  for (const r of s.recruited) {
    if (!Number.isInteger(r.level) || r.level < 1 || r.level > heroRules.maxLevel) errors.push(`nivel fuera de rango: ${r.id}`)
    if (r.xp < 0 || (r.level < heroRules.maxLevel && r.xp >= xpFor(r.level))) errors.push(`experiencia incoherente: ${r.id}`)
    if (r.cooldown < 0) errors.push(`recarga negativa: ${r.id}`)
    if (new Set(r.talents).size !== r.talents.length) errors.push(`talento repetido: ${r.id}`)
    if (r.talents.length > r.level - 1) errors.push(`demasiados talentos: ${r.id}`)
    for (const t of r.talents) {
      if (!talentById[t]) errors.push(`talento desconocido: ${t}`)
      else if (talentById[t].req && !r.talents.includes(talentById[t].req!)) errors.push(`talento sin requisito: ${t}`)
    }
  }
  const magistrates = s.recruited.filter(r => r.role === 'magistrate')
  if (magistrates.length > 1) errors.push('más de un magistrado')
  for (const role of ['general', 'governor'] as const) {
    const keys = s.recruited.filter(r => r.role === role).map(r => r.assignment ?? '')
    if (new Set(keys).size !== keys.length) errors.push(`dos héroes con el mismo destino (${role})`)
  }
  return errors
}
