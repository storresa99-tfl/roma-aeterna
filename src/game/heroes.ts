import {
  heroById, heroDefs, heroRules, shiftYear, talentById, yearsBetween,
  type AbilityEffect, type HeroBranch, type HeroDef, type HeroRole, type Named,
} from '../data/heroes'
import { heroText } from '../data/text-politics'
import { sumMods, type Chronicle, type Mods, type YearContext, type YearOutcome } from './contracts'
import type { Signal } from './types'

export type HeroRecord = {
  id: string; level: number; xp: number; talents: string[]; role: HeroRole
  assignment?: string; cooldown: number; deathYear: number
}
export type ActiveEffect = { heroId: string; years: number; effect: AbilityEffect }
export type HeroesState = {
  available: string[]
  recruited: HeroRecord[]
  dead: { id: string; year: number; cause: 'age' | 'battle' }[]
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

export function recruit(s: HeroesState, id: string, glory: number): HeroResult {
  const def = heroById[id]
  if (!def || !s.available.includes(id)) return fail(s, heroText.notAvailable)
  if (glory < def.glory) return fail(s, heroText.noGlory(def.glory))
  const rec: HeroRecord = { id, level: 1, xp: 0, talents: [], role: 'idle', cooldown: 0, deathYear: s.fates[id] }
  return { ok: true, spent: def.glory, message: heroText.recruited(def.name),
    slice: { ...s, available: s.available.filter(x => x !== id), recruited: [...s.recruited, rec] } }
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
      dead: [...s.dead, { id, year, cause: 'battle' }] } }
}

const treeMods = (r: HeroRecord, trees: HeroBranch[], main: HeroBranch): Mods[] =>
  r.talents.map(t => talentById[t]).filter(t => t && trees.includes(t.tree))
    .map(t => t.tree === main ? t.mods : scale(t.mods, heroRules.offBranchFactor))
const levelMods = (branch: HeroBranch, level: number, own: boolean): Mods =>
  scale(heroRules.perLevel[branch], (level - 1) * (own ? 1 : heroRules.offBranchFactor))

/** Modificadores globales: habilidades activas + héroes magistrados (gobierno y política) y gobernadores (gobierno). */
export function heroMods(s: HeroesState): Mods {
  const out: Mods[] = s.active.map(a => a.effect.mods ?? {})
  for (const r of s.recruited) {
    const main = heroById[r.id].branch
    if (r.role === 'magistrate') {
      out.push(...treeMods(r, ['government', 'politics'], main))
      for (const b of ['government', 'politics'] as const) out.push(levelMods(b, r.level, main === b))
    } else if (r.role === 'governor') {
      out.push(...treeMods(r, ['government'], main), levelMods('government', r.level, main === 'government'))
    }
  }
  return sumMods(...out)
}

/** Bono del general al ejército que manda (talentos militares y nivel; no incluye habilidades activas, que van en heroMods). */
export function generalBonus(s: HeroesState, heroId: string): Mods {
  const r = recordOf(s, heroId)
  if (!r || r.role !== 'general') return {}
  const main = heroById[heroId].branch
  return sumMods(...treeMods(r, ['military'], main), levelMods('military', r.level, main === 'military'))
}

/** Efectos con nombre activos ahora (los aplica el motor). */
export const activeKeys = (s: HeroesState): (Named & { heroId: string; years: number })[] =>
  s.active.flatMap(a => (a.effect.keys ?? []).map(k => ({ ...k, heroId: a.heroId, years: a.years })))
export const hasKey = (s: HeroesState, key: Named['key']) => s.active.some(a => a.effect.keys?.some(k => k.key === key))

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
      dead: [...slice.dead, ...old.map(r => ({ id: r.id, year: ctx.year, cause: 'age' as const }))] }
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
