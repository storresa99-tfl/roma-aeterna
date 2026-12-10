import { buildings } from '../data/buildings'
import { districts } from '../data/districts'
import { resources, rules, taxBands } from '../data/rules'
import { stopText } from '../data/text'
import { duration, fits, GameError, storageCaps } from './city'
import type { Slot, State } from './types'
import { initSystems, validateSystems } from '../systems/registry'

const version = 3
const object = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value)
const int = (value: unknown, min = 0, max = Number.MAX_SAFE_INTEGER): value is number =>
  typeof value === 'number' && Number.isSafeInteger(value) && value >= min && value <= max
const flag = (value: unknown) => typeof value === 'boolean'
const year = (value: unknown) => int(value, rules.firstYear, rules.lastYear) && value !== 0
const district = (value: unknown) => districts.some(d => d.id === value)
const stock = (value: unknown, signed = false) => object(value) &&
  resources.every(r => int(value[r], signed ? -Number.MAX_SAFE_INTEGER : 0))
const buildingKind = (value: unknown) => typeof value === 'string' && Object.hasOwn(buildings, value)

export const encode = (state: State) => JSON.stringify({ version, state }, null, 2)

function report(value: unknown) {
  return object(value) && year(value.year) && stock(value.gross) && stock(value.delta, true) &&
    stock(value.wasted) && stock(value.unmet) &&
    (value.chronicle === undefined || (Array.isArray(value.chronicle) && value.chronicle.every(c => object(c) && typeof c.text === 'string'))) &&
    int(value.population, -Number.MAX_SAFE_INTEGER) && int(value.populationAfter) &&
    int(value.happiness, -100, 100) && int(value.happinessAfter, 0, 100) &&
    ['taxes', 'upkeep', 'grain'].every(k => int(value[k])) &&
    Array.isArray(value.unlocked) && value.unlocked.every(district) && Array.isArray(value.stops) &&
    value.stops.every(s => {
      if (!object(s) || typeof s.kind !== 'string' || !Object.hasOwn(stopText, s.kind)) return false
      if (s.kind === 'construction') return buildingKind(s.building) && int(s.level, 1, rules.buildingLevelLimit)
      if (s.kind === 'zero' || s.kind === 'full') return resources.some(r => r === s.resource)
      return true
    })
}
export function decode(text: string): State {
  let save: unknown
  try { save = JSON.parse(text) } catch { throw new GameError('invalidSave') }
  if (!object(save) || !int(save.version, 1) || !object(save.state)) throw new GameError('invalidSave')
  if (save.version > version) throw new GameError('newerSave')
  const s = save.state
  if (save.version === 1) {
    s.fastLimit ??= rules.fastYears
    s.garrison ??= 0
  }
  if (save.version < 3) {
    s.glory ??= 0
    s.systems ??= {}
  }
  if (!year(s.year) || !int(s.seed, 0, 0xffffffff) || !stock(s.stock) ||
    !['people', 'warriors', 'cavalry', 'garrison', 'influence', 'glory'].every(k => int(s[k])) || !object(s.systems) ||
    !flag(s.foodDeficit) || !flag(s.revolt) || !int(s.tax, 0, taxBands.length - 1) ||
    !int(s.fastLimit, 1, rules.fastYears) || !int(s.nextId, 1) || !object(s.relief) ||
    !int(s.relief.value, -rules.repressionPenalty, rules.reliefBonus) || !int(s.relief.years, 0, rules.reliefYears) ||
    !Array.isArray(s.districts) || !s.districts.includes(rules.firstDistrict) || !s.districts.every(district) ||
    new Set(s.districts).size !== s.districts.length ||
    !Array.isArray(s.buildings) || !Array.isArray(s.works) || !Array.isArray(s.journal) ||
    s.journal.length > rules.lastYear - rules.firstYear || !s.journal.every(report)) throw new GameError('invalidSave')
  const state = s as State
  if (state.buildings.length > districts.reduce((n, d) => n + d.columns * d.rows, 0) ||
    !state.buildings.every(b => object(b) && buildingKind(b.kind) && int(b.id, 1, state.nextId - 1) &&
      int(b.level, 0, rules.buildingLevelLimit) && int(b.variant, 0, 2) && int(b.x) && int(b.z)) ||
    new Set(state.buildings.map(b => b.id)).size !== state.buildings.length ||
    state.buildings.filter(b => b.kind === 'forum' && b.level > 0).length !== 1 ||
    state.buildings.filter(b => b.kind === 'forum').length !== 1 ||
    !state.buildings.every(b => fits(state, b.kind, b, b.id)) ||
    state.works.length > rules.builders + 5 || new Set(state.works.map(w => w?.building)).size !== state.works.length ||
    !state.works.every(w => {
      if (!object(w)) return false
      const building = state.buildings.find(b => b.id === w.building)
      return building && w.target === building.level + 1 && int(w.target, 1, rules.buildingLevelLimit) &&
        int(w.years, 1, duration(building.kind, w.target))
    }) ||
    state.buildings.some(b => b.level === 0 && !state.works.some(w => w.building === b.id)) ||
    resources.some(r => state.stock[r] > storageCaps(state)[r])) throw new GameError('invalidSave')
  const full = initSystems(state)
  if (!validateSystems(full)) throw new GameError('invalidSave')
  return full
}

const storeName = 'partidas'
const namespace = 'roma-aeterna'
const key = (slot: Slot) => `${namespace}:partida:${slot}`
type Database = Pick<IDBDatabase, 'transaction'>
export type StorageStatus = 'saved' | 'fallback' | 'memory'

export class Saves {
  private db?: Promise<Database | undefined>
  private readonly statusBySlot = new Map<Slot, StorageStatus>()
  private readonly cache = new Map<Slot, string>()
  private readonly pending = new Map<Slot, Promise<StorageStatus>>()

  private database() {
    this.db ??= new Promise(resolve => {
      try {
        const request = indexedDB.open(namespace, 1)
        request.onupgradeneeded = () => request.result.createObjectStore(storeName)
        request.onsuccess = () => {
          request.result.onversionchange = () => request.result.close()
          resolve(request.result)
        }
        request.onerror = request.onblocked = () => resolve(undefined)
      } catch { resolve(undefined) }
    })
    return this.db
  }

  private localValue(name: string) {
    try { return localStorage.getItem(name) ?? undefined } catch { return undefined }
  }

  active(): Slot {
    const n = Number(this.localValue(`${namespace}:ranura`))
    return rules.slots.find(s => s === n) ?? rules.slots[0]
  }
  select(slot: Slot) {
    this.selected = slot
    try { localStorage.setItem(`${namespace}:ranura`, String(slot)) } catch { /* Session selection still works. */ }
  }
  selected = this.active()

  status(slot: Slot): StorageStatus {
    return this.statusBySlot.get(slot) ?? (this.localValue(key(slot)) ? 'fallback' : 'saved')
  }

  async read(slot: Slot): Promise<State | undefined> {
    await this.pending.get(slot)
    const cached = this.cache.get(slot)
    if (cached) return decode(cached)
    // Keep a fallback marker only when the most recent write could not reach IndexedDB.
    const fallback = this.localValue(key(slot))
    const db = await this.database()
    if (fallback) return decode(fallback)
    if (!db) return
    const text = await new Promise<string | undefined>(resolve => {
      try {
        const query = db.transaction(storeName).objectStore(storeName).get(slot)
        query.onsuccess = () => resolve(typeof query.result === 'string' ? query.result : undefined)
        query.onerror = () => resolve(undefined)
      } catch { resolve(undefined) }
    })
    if (text) return decode(text)
  }

  write(slot: Slot, state: State): Promise<StorageStatus> {
    const text = encode(state)
    this.cache.set(slot, text)
    const task = (this.pending.get(slot) ?? Promise.resolve()).then(async (): Promise<StorageStatus> => {
      const db = await this.database()
      if (db && await new Promise<boolean>(resolve => {
        try {
          const transaction = db.transaction(storeName, 'readwrite')
          transaction.oncomplete = () => resolve(true)
          transaction.onabort = transaction.onerror = () => resolve(false)
          transaction.objectStore(storeName).put(text, slot)
        } catch { resolve(false) }
      })) {
        try { localStorage.removeItem(key(slot)) } catch { /* Local storage may be unavailable. */ }
        return 'saved'
      }
      try {
        localStorage.setItem(key(slot), text)
        return 'fallback'
      } catch { return 'memory' }
    })
    const tracked = task.then(status => {
      this.statusBySlot.set(slot, status)
      return status
    })
    this.pending.set(slot, tracked)
    return tracked
  }
}
