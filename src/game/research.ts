import { eras } from '../data/rules'
import { researchText, techText } from '../data/text-research'
import { researchRules, techFromYear, techIds, techs, type TechData, type TechId, type Unlocks } from '../data/techs'
import { sumMods, type Era, type Mods, type YearContext, type YearOutcome } from './contracts'

/** `done`: nivel alcanzado por tecnología. `queue`: ids en orden. `progress`: puntos acumulados en el nivel en curso. */
export type ResearchState = { done: Record<string, number>; queue: string[]; progress: Record<string, number> }
export type ResearchInputs = { academy: number; library: number; bonus?: number }
export type ResearchErrorCode = keyof typeof researchText.errors
export type TechStatus =
  | { ok: true }
  | { ok: false; reason: 'maxed' }
  | { ok: false; reason: 'era'; era: Era }
  | { ok: false; reason: 'date'; from: number }
  | { ok: false; reason: 'requires'; missing: string[] }

export class ResearchError extends Error {
  constructor(readonly code: ResearchErrorCode) { super(researchText.errors[code]) }
}

const byId: Readonly<Record<string, TechData>> = techs
const known = (id: unknown): id is string => typeof id === 'string' && Object.hasOwn(byId, id)
const level = (slice: ResearchState, id: string) => slice.done[id] ?? 0

export const initResearch = (): ResearchState => ({ done: {}, queue: [], progress: {} })

/** Años que faltan para la época siguiente (Infinity en la última). No existe el año 0. */
export function yearsToNextEra(year: number) {
  const next = eras.find(start => start > year)
  return next === undefined ? Infinity : next - year - (year < 0 && next > 0 ? 1 : 0)
}

export const researchSlots = (library: number) => researchRules.slots + (library >= researchRules.libraryLevelForSecondSlot ? 1 : 0)
export const researchPoints = ({ academy, library, bonus = 0 }: ResearchInputs, mods: Mods = {}) =>
  Math.max(0, (researchRules.baseYearly + academy * researchRules.perAcademyLevel + library * researchRules.perLibraryLevel + bonus) * (1 + (mods.research ?? 0)))

/** Coste del nivel indicado de una tecnología. */
export const techCost = (id: string, lvl: number = 1) => Math.round(byId[id].cost * researchRules.levelGrowth ** (lvl - 1))

/** `year` (opcional): con él, tampoco se puede investigar lo que históricamente aún no existe (techFrom). */
export function techStatus(slice: ResearchState, id: string, era: Era, yearsAhead = Infinity, year?: number): TechStatus {
  const tech = byId[id]
  if (level(slice, id) >= tech.levels) return { ok: false, reason: 'maxed' }
  if (tech.era > era + (yearsAhead <= researchRules.aheadYears ? 1 : 0)) return { ok: false, reason: 'era', era: tech.era }
  if (year !== undefined && year < techFromYear(id as TechId)) return { ok: false, reason: 'date', from: techFromYear(id as TechId) }
  const missing = tech.requires.filter(r => level(slice, r) < 1)
  return missing.length ? { ok: false, reason: 'requires', missing } : { ok: true }
}

/** Tecnologías que se pueden investigar ahora mismo (época y requisitos cumplidos, sin estar ya en cola). */
export const availableTechs = (slice: ResearchState, era: Era, yearsAhead = Infinity, year?: number) =>
  techIds.filter(id => !slice.queue.includes(id) && techStatus(slice, id, era, yearsAhead, year).ok).map(id => byId[id])

/** Por qué no se puede poner en cola (o undefined si se puede). Un requisito ya en cola cuenta como futuro. */
export function queueError(slice: ResearchState, id: string, era: Era, yearsAhead = Infinity, year?: number): ResearchErrorCode | undefined {
  if (!known(id)) return 'unknown'
  if (slice.queue.includes(id)) return 'queued'
  const status = techStatus(slice, id, era, yearsAhead, year)
  if (!status.ok && status.reason !== 'requires') return status.reason
  if (slice.queue.length >= researchRules.queueMax) return 'full'
  if (!status.ok && status.missing.some(r => !slice.queue.includes(r))) return 'requires'
}
export function queueTech(slice: ResearchState, id: string, era: Era, yearsAhead = Infinity, year?: number): ResearchState {
  const error = queueError(slice, id, era, yearsAhead, year)
  if (error) throw new ResearchError(error)
  return { ...slice, queue: [...slice.queue, id] }
}

/** Quita una tecnología de la cola y, en cadena, las que dependían de ella. El progreso parcial se conserva. */
export function dequeueTech(slice: ResearchState, id: string): ResearchState {
  if (!slice.queue.includes(id)) return slice
  const removed = new Set([id])
  for (let changed = true; changed;) {
    changed = false
    for (const q of slice.queue) {
      if (!removed.has(q) && byId[q].requires.some(r => removed.has(r))) { removed.add(q); changed = true }
    }
  }
  return { ...slice, queue: slice.queue.filter(q => !removed.has(q)) }
}

/** Las primeras `slots` tecnologías de la cola cuyos requisitos ya están completados. */
export const activeTechs = (slice: ResearchState, slots: number = researchRules.slots) =>
  slice.queue.filter(id => byId[id].requires.every(r => level(slice, r) >= 1)).slice(0, slots)

/** Un año de investigación: reparte los puntos entre las activas; lo que sobra pasa a la siguiente. */
export function resolveResearchYear(_ctx: YearContext, slice: ResearchState, points: number, slots: number = researchRules.slots): YearOutcome<ResearchState> {
  const next = structuredClone(slice)
  const outcome: YearOutcome<ResearchState> = { slice: next, chronicle: [], signals: [] }
  for (let pool = points; pool > 1e-9;) {
    const active = activeTechs(next, slots)
    if (!active.length) break
    const share = pool / active.length
    pool = 0
    for (const id of active) {
      const lvl = level(next, id) + 1
      const total = (next.progress[id] ?? 0) + share
      const cost = techCost(id, lvl)
      if (total < cost) { next.progress[id] = total; continue }
      next.done[id] = lvl
      delete next.progress[id]
      pool += total - cost
      next.queue = next.queue.filter(q => q !== id)
      outcome.chronicle.push({ text: researchText.finished(techText[id as TechId][0], lvl, byId[id].levels), tone: 'good' })
    }
  }
  if (outcome.chronicle.length) outcome.signals.push('research')
  return outcome
}

/** Suma de los modificadores de todas las tecnologías completadas, multiplicados por su nivel. */
export const researchMods = (slice: ResearchState): Mods =>
  sumMods(...Object.entries(slice.done).filter(([id]) => known(id)).map(([id, lvl]) =>
    Object.fromEntries(Object.entries(byId[id].mods).map(([k, v]) => [k, v * lvl])) as Mods))

export function researchUnlocks(slice: ResearchState): Required<Unlocks> {
  const out: Required<Unlocks> = { buildings: [], units: [], tactics: [], laws: [] }
  for (const id of techIds) {
    if (level(slice, id) < 1) continue
    for (const kind of Object.keys(out) as (keyof Unlocks)[]) {
      for (const item of byId[id].unlocks?.[kind] ?? []) if (!out[kind].includes(item)) out[kind].push(item)
    }
  }
  return out
}

const object = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value)
const int = (value: unknown, min: number, max: number): value is number =>
  typeof value === 'number' && Number.isSafeInteger(value) && value >= min && value <= max

/** Validación estricta para cargar partidas: ids conocidos, niveles dentro de rango y estructura coherente. */
export function validateResearch(value: unknown): value is ResearchState {
  if (!object(value) || Object.keys(value).length !== 3) return false
  const { done, queue, progress } = value
  if (!object(done) || !Array.isArray(queue) || !object(progress)) return false
  if (!Object.entries(done).every(([id, lvl]) => known(id) && int(lvl, 1, byId[id].levels))) return false
  const slice = { done, queue, progress } as ResearchState
  if (!Object.keys(done).every(id => byId[id].requires.every(r => level(slice, r) >= 1))) return false
  if (queue.length > researchRules.queueMax || new Set(queue).size !== queue.length) return false
  if (!queue.every(id => known(id) && level(slice, id) < byId[id].levels)) return false
  return Object.entries(progress).every(([id, p]) =>
    known(id) && level(slice, id) < byId[id].levels && typeof p === 'number' && Number.isFinite(p) && p >= 0 && p < techCost(id, level(slice, id) + 1))
}
