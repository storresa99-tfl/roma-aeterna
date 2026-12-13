import { buildings } from '../data/buildings'
import { districts } from '../data/districts'
import { layout } from '../data/layout'
import { resources, rules, taxBands } from '../data/rules'
import { stopText } from '../data/text'
import { duration, fits, GameError, nextSlot, plotOf, storageCaps } from './city'
import { mergeCopies } from './single-building'
import type { Slot, State } from './types'
import { registeredSystems, initSystems, validateSystems } from '../systems/registry'

const version = 5
const object = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value)
const int = (value: unknown, min = 0, max = Number.MAX_SAFE_INTEGER): value is number =>
  typeof value === 'number' && Number.isSafeInteger(value) && value >= min && value <= max
const flag = (value: unknown) => typeof value === 'boolean'
const year = (value: unknown) => int(value, rules.firstYear, rules.lastYear) && value !== 0
const district = (value: unknown) => districts.some(d => d.id === value)
const stock = (value: unknown, signed = false) => object(value) &&
  resources.every(r => int(value[r], signed ? -Number.MAX_SAFE_INTEGER : 0))
const buildingKind = (value: unknown) => typeof value === 'string' && Object.hasOwn(buildings, value)

// Se conserva la serie completa (población, ingresos, gastos, avisos e hitos).
// Las noticias recientes siguen íntegras. Las antiguas ya tienen un resumen numérico
// por año en el diario. No se toca la partida viva ni la memoria de las decisiones.
export const detailedYears = 32
function snapshot(state: State) {
  const cutoff = state.journal.length - detailedYears
  if (cutoff <= 0) return { version, state }
  const journal = state.journal.map((entry,i) => {
    if (i >= cutoff || (!entry.news && !entry.chronicle)) return entry
    const copy = { ...entry }
    delete copy.news
    delete copy.chronicle
    return copy
  })
  return { version, state: { ...state, journal } }
}
export const encode = (state: State) => JSON.stringify(snapshot(state))
export const encodePretty = (state: State) => JSON.stringify(snapshot(state), null, 2)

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
/**
 * Solares de la v4: casillas de la cuadrícula de cada barrio, en el mismo orden que layout[kind] actual
 * (el índice de cada lista es el número de copia). v4 -> v5 cambia cada casilla por el solar del mismo índice.
 */
const gridSlots: Record<string, readonly (readonly [district: string, x: number, z: number])[]> = {
  forum: [['palatine', 1, 1]],
  house: [['palatine', 0, 0], ['palatine', 0, 1], ['palatine', 0, 2], ['palatine', 0, 3], ['palatine', 1, 0], ['palatine', 2, 0],
    ['aventine', 0, 0], ['aventine', 1, 0], ['aventine', 2, 0], ['aventine', 3, 0], ['subura', 0, 0], ['subura', 1, 0], ['subura', 2, 0], ['subura', 3, 0]],
  farm: [['palatine', 3, 0], ['palatine', 3, 3], ['forum', 0, 2], ['forum', 3, 2], ['aventine', 0, 2], ['aventine', 1, 2], ['aventine', 2, 2], ['field', 0, 0], ['field', 1, 0]],
  sawmill: [['palatine', 3, 2], ['forum', 0, 0], ['capitoline', 2, 3], ['aventine', 3, 2], ['subura', 0, 3], ['subura', 1, 3], ['field', 0, 3]],
  quarry: [['palatine', 3, 1], ['forum', 1, 0], ['capitoline', 0, 3], ['capitoline', 1, 3], ['aventine', 3, 1], ['subura', 2, 3], ['subura', 3, 3]],
  granary: [['palatine', 2, 3], ['forum', 2, 0], ['capitoline', 0, 2], ['aventine', 0, 1], ['subura', 3, 1], ['field', 3, 0]],
  wall: [['palatine', 1, 3]],
}
/** v4 -> v5: cada edificio pasa de su casilla de la cuadrícula al solar del mismo número del plano orgánico. */
function toWorld(s: Record<string, unknown>) {
  if (!Array.isArray(s.buildings)) return
  for (const b of s.buildings) {
    if (!object(b) || !buildingKind(b.kind)) continue
    const index = gridSlots[b.kind as string]?.findIndex(([d, x, z]) => d === b.district && x === b.x && z === b.z)
    const slot = index === undefined || index < 0 ? undefined : layout[b.kind as keyof typeof layout][index]
    if (slot) Object.assign(b, { district: slot.district, x: slot.x, z: slot.z })
  }
}
/** v3 -> v4: recoloca cada edificio en los solares fijos de su tipo, por orden de id (conserva ids, niveles y obras). */
function reseat(s: Record<string, unknown>) {
  if (!Array.isArray(s.buildings) || !Array.isArray(s.districts)) return
  const list = s.buildings.filter((b): b is Record<string, unknown> => object(b) && buildingKind(b.kind) && int(b.id))
  const taken = new Set<unknown>()
  for (const b of [...list].sort((a, c) => (a.id as number) - (c.id as number))) {
    const slots = layout[b.kind as keyof typeof layout]
    const free = slots.find(p => !taken.has(p) && (s.districts as unknown[]).includes(p.district))
    if (!free) continue
    taken.add(free)
    Object.assign(b, { district: free.district, x: free.x, z: free.z })
  }
}
export function decode(text: string): State {
  let save: unknown
  if(text.length>12_000_000)throw new GameError('invalidSave')
  try { save = JSON.parse(text.replace(/^\uFEFF/,'')) } catch { throw new GameError('invalidSave') }
  if (!object(save) || !int(save.version, 1) || !object(save.state)) throw new GameError('invalidSave')
  if (save.version > version) throw new GameError('newerSave')
  const check=(v:unknown,depth:number):void=>{
    if(depth>40)throw new GameError('invalidSave')
    if(!v||typeof v!=='object')return
    for(const [key,value] of Object.entries(v)){
      if(key==='__proto__'||key==='constructor'||key==='prototype'||(key==='name'&&(typeof value!=='string'||value.length>150||/[<>"]/.test(value)||Array.from(value).some(c=>c.charCodeAt(0)<32))))throw new GameError('invalidSave')
      check(value,depth+1)
    }
  }
  check(save,0)
  const s = save.state
  if(save.version===5)for(const k of ['world','army','heroes']){
    if(registeredSystems().some(sys=>sys.key===k)&&(!object(s.systems)||!object(s.systems[k])))throw new GameError('invalidSave')
  }
  if (save.version === 1) {
    s.fastLimit ??= rules.fastYears
    s.garrison ??= 0
  }
  if (save.version < 3) {
    s.glory ??= 0
    s.systems ??= {}
  }
  if (save.version < 4) reseat(s)
  else if (save.version < 5) toWorld(s)
  if (!year(s.year) || !int(s.seed, 0, 0xffffffff) || !stock(s.stock) ||
    !['people', 'warriors', 'cavalry', 'garrison', 'influence', 'glory'].every(k => int(s[k],0,100_000_000)) || !object(s.systems) ||
    !flag(s.foodDeficit) || !flag(s.revolt) || !int(s.tax, 0, taxBands.length - 1) ||
    !int(s.fastLimit, 1, rules.fastYears) || !int(s.nextId, 1) || !object(s.relief) ||
    !int(s.relief.value, -rules.repressionPenalty, rules.reliefBonus) || !int(s.relief.years, 0, rules.reliefYears) ||
    !Array.isArray(s.districts) || !s.districts.includes(rules.firstDistrict) || !s.districts.every(district) ||
    new Set(s.districts).size !== s.districts.length ||
    !Array.isArray(s.buildings) || !Array.isArray(s.works) || !Array.isArray(s.journal) ||
    s.journal.length > rules.lastYear - rules.firstYear || !s.journal.every(report)) throw new GameError('invalidSave')
  const state = s as State
  if (state.buildings.length > Object.values(layout).reduce((n, list) => n + list.length, 0) ||
    !state.buildings.every(b => object(b) && buildingKind(b.kind) && int(b.id, 1, state.nextId - 1) &&
      int(b.level, 0, rules.buildingLevelLimit) && int(b.variant, 0, 2) && typeof b.x === 'number' && typeof b.z === 'number') ||
    new Set(state.buildings.map(b => b.id)).size !== state.buildings.length ||
    state.buildings.filter(b => b.kind === 'forum' && b.level > 0).length !== 1 ||
    state.buildings.filter(b => b.kind === 'forum').length !== 1 ||
    !state.buildings.every(b => fits(state, b.kind, b, b.id)) ||
    state.works.length > rules.maxBuilders + rules.workQueueLimit || new Set(state.works.map(w => w?.building)).size !== state.works.length ||
    !state.works.every(w => {
      if (!object(w)) return false
      const building = state.buildings.find(b => b.id === w.building)
      return (w.ordered===undefined||year(w.ordered)) && (w.waiting === undefined || flag(w.waiting)) && (w.paid === undefined || stock(w.paid)) && building && w.target === building.level + 1 && int(w.target, 1, rules.buildingLevelLimit) &&
        int(w.years, 1, duration(building.kind, w.target))
    }) ||
    state.works.filter(w => w.waiting).length > rules.workQueueLimit ||
    state.buildings.some(b => b.level === 0 && !state.works.some(w => w.building === b.id)) ||
    resources.some(r => state.stock[r] > storageCaps(state)[r])) throw new GameError('invalidSave')
  // Las primeras pruebas v5 del Consejo no guardaban los repartos ni las entregas.
  const strategy = state.systems.strategy
  if (object(strategy)) state.systems.strategy = { reserve: 0, saveGrain: true, delivered: [], ...strategy }
  const senate=state.systems.senate
  if(object(senate)){
    if(senate.vetoUntil==null)senate.vetoUntil=rules.firstYear-1
    for(const k of ['nextMission','vetoUntil'])if(senate[k]===0)senate[k]=1
    if(object(senate.mission)&&senate.mission.deadline===0)senate.mission.deadline=1
    if(Array.isArray(senate.threats))for(const t of senate.threats)if(object(t)&&t.deadline===0)t.deadline=1
  }
  // JSON serializa -Infinity como null. Conserva el null de las partidas antiguas.
  const diplomacy=state.systems.diplomacy
  if(object(diplomacy)&&object(diplomacy.relations))for(const r of Object.values(diplomacy.relations)){
    if(object(r)&&r.lastEmbassy==null)r.lastEmbassy=null
  }

  const full = initSystems(state)
  if (!validateSystems(full)) throw new GameError('invalidSave')
  // Un solo edificio por tipo: las copias de partidas anteriores se funden en una (equivalente en capacidad).
  mergeCopies(full)
  const research = full.systems.research
  if ((save.version<5 || (full.year===rules.firstYear&&!full.journal.length)) && object(research) && Array.isArray(research.queue) && research.queue.length &&
    !full.buildings.some(b => b.kind === 'academy' && b.level > 0)) {
    const unfinished = full.buildings.find(b => b.kind === 'academy')
    if (unfinished) {
      unfinished.level = 1
      full.works = full.works.filter(w => w.building !== unfinished.id)
    } else {
      const slot = nextSlot(full, 'academy')
      if (slot) full.buildings.push({ ...plotOf(slot), id: full.nextId++, kind: 'academy', level: 1, variant: 0 })
    }
  }
  return full
}

const storeName = 'partidas'
const namespace = 'roma-aeterna'
const key = (slot: Slot) => `${namespace}:partida:${slot}`
type Database = Pick<IDBDatabase, 'transaction'>
export type StorageStatus = 'conflict' | 'saved' | 'fallback' | 'memory'

export class Saves {
  private db?: Promise<Database | undefined>
  private readonly statusBySlot = new Map<Slot, StorageStatus>()
  private readonly baseline=new Map<Slot,string>()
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
    const text = await this.readText(slot)
    return text === undefined ? undefined : decode(text)
  }

  /** Devuelve el original sin migrarlo. Permite recuperar incluso partidas de una versión posterior. */
  async readText(slot: Slot): Promise<string | undefined> {
    await this.pending.get(slot)
    const cached = this.cache.get(slot)
    if (cached !== undefined) return cached
    const fallback = this.localValue(key(slot))
    if (fallback !== undefined) {this.baseline.set(slot,fallback);return fallback}
    const db = await this.database()
    if (!db) return
    return new Promise<string | undefined>((resolve, reject) => {
      const query = db.transaction(storeName).objectStore(storeName).get(slot)
      query.onsuccess = () => {
        if (typeof query.result === 'string' || query.result === undefined) {if(query.result!==undefined)this.baseline.set(slot,query.result);resolve(query.result)}
        else reject(new GameError('invalidSave'))
      }
      query.onerror = () => reject(query.error)
    })
  }

  write(slot: Slot, state: State): Promise<StorageStatus> {
    const text = encode(state)
    this.cache.set(slot, text)
    const task = (this.pending.get(slot) ?? Promise.resolve()).then(async (): Promise<StorageStatus> => {
      const commit=async():Promise<StorageStatus>=>{
        const expected=this.baseline.get(slot)
        const local=this.localValue(key(slot))
        if(local!==undefined&&local!==expected)return 'conflict'
        const db=await this.database()
        if(db){
          const status=await new Promise<StorageStatus>(resolve=>{
            try{
              const tx=db.transaction(storeName,'readwrite')
              const store=tx.objectStore(storeName)
              let conflict=false
              tx.oncomplete=()=>resolve(conflict?'conflict':'saved')
              tx.onabort=()=>resolve('memory')
              const read=store.get(slot)
              read.onsuccess=()=>{
                if((this.localValue(key(slot))??read.result)!==expected){conflict=true;return}
                store.put(text,slot)
              }
            }catch{resolve('memory')}
          })
          if(status==='conflict')return status
          if(status==='saved'){
            try{localStorage.removeItem(key(slot))}catch{/* optional */}
            return status
          }
          // Never shadow a persistent version after an unsuccessful transaction.
          if(local===undefined)return 'memory'
        }
        try{
          if(this.localValue(key(slot))!==expected)return 'conflict'
          localStorage.setItem(key(slot),text)
          return 'fallback'
        }catch{return 'memory'}
      }
      try{
        return typeof navigator!=='undefined'&&navigator.locks?
          await navigator.locks.request(key(slot),commit):await commit()
      }catch{return 'memory'}
    })
    const tracked=task.then(status=>{
      if(status==='saved'||status==='fallback')this.baseline.set(slot,text)
      this.statusBySlot.set(slot,status)
      return status
    })
    this.pending.set(slot, tracked)
    return tracked
  }
}
