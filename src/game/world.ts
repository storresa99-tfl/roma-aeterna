// Mundo: dueños y estatus de las regiones, ejércitos extranjeros y la IA sencilla de las potencias (§11, §14.1).
// Puro y determinista: la aleatoriedad solo sale de `ctx.roll()`. Lo que pertenece a otros sistemas entra por `WorldFacts`.
import type { Chronicle, Era, FactionId, RegionId, YearContext, YearOutcome } from './contracts'
import { regionIds } from './contracts'
import type { Effects } from '../data/events'
import { factionList, factionStrength, factions, isActive } from '../data/factions'
import { isRelevant, landLinks, ord, ownerAt, regions, seaLinks, strengthAt, type Owner } from '../data/regions'
import { rules } from '../data/rules'
import { canSack } from './ending'
import { wt } from '../data/text-world'
import type { Signal } from './types'
import { settlementPlan, type SettlementChoice, type SettlementPlan, type Settling, type Truces } from './settlement'

/** Estatus de una región (§9.2). `capital` solo para Roma. Los ids coinciden con los de subjects.ts. */
export type Status = 'independent' | 'ally' | 'province' | 'colony' | 'municipium' | 'capital'
export type RegionState = { owner: Owner; status: Status; strength: number; /** Lealtad inicial al entrar como ciudad sometida (la fija la salida elegida tras vencer). */ loyalty?: number }
export type ForeignArmy = {
  id: number
  faction: FactionId
  name?: string
  strength: number
  at: RegionId
  /** Región del jugador que quiere atacar; `null` si está acampado. */
  target: RegionId | null
  /** Regiones que le quedan por recorrer hasta el objetivo. */
  path: RegionId[]
  origin: RegionId
  since: number
  /** Años que lleva asediando su objetivo (0 = todavía en marcha). */
  siege: number
  /** Creado por un esdeveniment: no se disuelve cuando su potencia deja de actuar. */
  event: boolean
}
export type WorldState = {
  regions: Record<RegionId, RegionState>
  armies: ForeignArmy[]
  nextArmy: number
  /** Último año en que cada potencia avisó de su malestar (para no repetirse). */
  warned: Partial<Record<FactionId, number>>
  campaignNews?: Chronicle[]
  /** Plazas vencidas a la espera de decidir su destino (provincia, cliente, saqueo…). */
  settling?: Settling[]
  /** Ordinal del año (`ord`) hasta el que cada potencia vencida no te ataca (clientes y rehenes). */
  truce?: Truces
  lostProvinces?: RegionId[]
  scouted?: RegionId[]
  /** Año en que Roma sobrevivió a su primer saqueo (red de seguridad de las primeras eras; ver `safetyNet`). */
  sacked?: number
  /** Cansancio de guerra (0–100): lo suben las ofensivas y lo baja el tiempo (ver `game/expansion`). */
  weariness?: number
  /** Ofensivas abiertas en el año en curso (estación de campaña). */
  offensives?: { year: number; n: number }
}
/** Lo que el motor aporta a la IA (los sistemas dueños de esos datos están fuera de este módulo). */
export type WorldFacts = {
  levy?:Partial<Record<FactionId,number>>
  levyCost?:number
  /** Fuerza total del ejército del jugador, en las mismas unidades que la fuerza de las regiones. */
  armyPower: number
  /** Actitud hacia ti de cada potencia: −100 hostil … +100 aliada. Por omisión 0. */
  attitude: Partial<Record<FactionId, number>>
  /** Potencias ligadas por un pacto vigente. */
  pacts?: ReadonlySet<FactionId>
  /** Regiones donde el jugador tiene flota. */
  fleets?: readonly RegionId[]
  /** Fuerza de la guarnición del jugador en cada región suya. */
  garrisons?: Partial<Record<RegionId, number>>
  /** 0 Plebeyo · 1 Senador · 2 César. */
  difficulty?: 0 | 1 | 2 | 3
  civilWar?: boolean
  coordination?: Set<FactionId>
  league?: Set<FactionId>
  fronts?: number
  mobilized?: number
  pressure?:number
  exposed?: RegionId[]
  /** Exploración propia (mod `scouting`): fija el margen de la fuerza estimada que cuentan las noticias. */
  scouting?: number
}
export type WorldOutcome = YearOutcome<WorldState> & { lost: RegionId[]; spawned: ForeignArmy[]; arrived: ForeignArmy[] }

export const worldRules = {
  /** Fracción de la distancia a su fuerza «objetivo» que recupera cada región al año. */
  growth: 0.1,
  campaign: { strengthScale: 6.5, annualGrowth: 0.002, growthCap: 3, crisisPressure: 1.10, latePressure: 1.20, walls: 3 },
  /** Años de asedio tras los cuales, si nadie responde, la plaza se resuelve sola. */
  siegeYears: 2,
  /** Un ejército sin objetivo se disuelve tras tantos años. */
  idleYears: 10,
  /** Probabilidad anual base de enviar un ejército, según tendencia (§11). */
  base: { aggressive: 0.12, merchant: 0.02, defensive: 0.01 },
  hostility: 0.25,
  weakBonus: 0.08,
  /** Multiplica la probabilidad si el jugador es mucho más fuerte (> 2,5×). */
  deterrence: 0.85,
  /** Actitud a partir de la cual una potencia no ataca. */
  friendly: 50,
  maxChance: 0.6,
  reach: { land: 3, sea: 5 },
  army: { min: 0.45, spread: 0.3 },
  fastChance: 0.35,
  maxSpawnsPerYear: 2,
  warnEvery: 10,
  warnAttitude: 30,
  estimateError: 0.3,
  difficulty: [{ chance: 0.7, strength: 0.8 }, { chance: 1, strength: 1 }, { chance: 1.4, strength: 1.25 }, { chance: 1.78, strength: 1.52 }],
  terrain: { city: 1.25, mountain: 1.2, hills: 1.1, river: 1.1, forest: 1.05, coast: 1, plain: 1, desert: 1 },
} as const
const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n))
/** Pueblo asociado al territorio en esta fecha, incluso si la región aún figura como independiente. */
export function nominalFaction(region: RegionId, year: number): FactionId | undefined {
  const owner = ownerAt(region, year)
  return owner !== 'rome' && owner !== 'free' && isActive(owner, year) ? owner : undefined
}

/** Puntos de ataque por unidad de fuerza de los datos (regiones, potencias, esdeveniments) en un año: escala × crecimiento con el tiempo. */
export const campaignUnit = (year: number) =>
  worldRules.campaign.strengthScale * (year >= 284 ? worldRules.campaign.latePressure : year >= 235 ? worldRules.campaign.crisisPressure : 1) * Math.min(worldRules.campaign.growthCap, 1 + Math.max(0, year - rules.firstYear) * worldRules.campaign.annualGrowth)
const diff = (facts: Pick<WorldFacts, 'difficulty'>) => worldRules.difficulty[facts.difficulty ?? 1]

// ── Caminos ─────────────────────────────────────────────────────────────────
const around = (id: RegionId, sea: boolean): readonly RegionId[] => (sea ? [...landLinks[id], ...seaLinks[id]] : landLinks[id])
/** Camino más corto (sin incluir el origen). `[]` si ya está allí; `null` si no hay camino. Con `sea` se usan los enlaces marítimos. */
export function route(from: RegionId, to: RegionId, sea = false, passable: (region: RegionId) => boolean = () => true): RegionId[] | null {
  if (from === to) return []
  const prev = new Map<RegionId, RegionId>([[from, from]])
  const queue: RegionId[] = [from]
  for (let i = 0; i < queue.length; i++) {
    for (const n of around(queue[i], sea)) {
      if (prev.has(n) || !passable(n)) continue
      prev.set(n, queue[i])
      if (n === to) {
        const path = [to]
        while (prev.get(path[0]) !== from) path.unshift(prev.get(path[0])!)
        return path
      }
      queue.push(n)
    }
  }
  return null
}
export const distance = (from: RegionId, to: RegionId, sea = false) => route(from, to, sea)?.length ?? Infinity
export const isSeaStep = (from: RegionId, to: RegionId) => !landLinks[from].includes(to) && seaLinks[from].includes(to)
export const visibleRegions = (era: Era) => regionIds.filter(id => isRelevant(id, era))

// ── Estado ──────────────────────────────────────────────────────────────────
const prevYear = (year: number) => (year === 1 ? -1 : year - 1)
const validOwner = (owner: Owner, year: number): Owner => (owner === 'rome' || owner === 'free' || isActive(owner, year) ? owner : 'free')
export function initWorld(year = -753): WorldState {
  const entries = regionIds.map((id): [RegionId, RegionState] => [id, {
    owner: id === 'roma' ? 'rome' : validOwner(ownerAt(id, year), year),
    status: id === 'roma' ? 'capital' : 'independent',
    strength: strengthAt(id, year),
  }])
  return { regions: Object.fromEntries(entries) as Record<RegionId, RegionState>, armies: [], nextArmy: 1, warned: {} }
}
export const heldRegions = (world: WorldState) => regionIds.filter(id => world.regions[id].owner === 'rome')
export const armiesAt = (world: WorldState, id: RegionId) => world.armies.filter(a => a.at === id)
const nearestHeld = (world: WorldState, from: RegionId, sea: boolean) => {
  let best: { id: RegionId; path: RegionId[] } | undefined
  for (const id of heldRegions(world)) {
    const path = route(from, id, sea)
    if (path && (!best || path.length < best.path.length)) best = { id, path }
  }
  return best
}
const newArmy = (world: WorldState, faction: FactionId, strength: number, at: RegionId, year: number, target: RegionId | null, event: boolean, name?: string): ForeignArmy => {
  const goal = target && world.regions[target].owner === 'rome' ? { id: target, path: route(at, target, factions[faction].navy) } : nearestHeld(world, at, factions[faction].navy)
  const army: ForeignArmy = { id: world.nextArmy++, faction, strength: Math.max(1, Math.round(strength * campaignUnit(year))), at, target: goal?.path ? goal.id : null, path: goal?.path ?? [],
    origin: at, since: year, siege: 0, event, ...(name ? { name } : {}) }
  if (army.target && !army.path.length) army.siege = 1
  world.armies.push(army)
  return army
}

/** El jugador se hace con una región (conquista o diplomacia). Devuelve un mundo nuevo. */
export function claimRegion(world: WorldState, id: RegionId, status: Status = 'province', loyalty?: number): WorldState {
  const next = structuredClone(world)
  next.regions[id] = { ...next.regions[id], owner: 'rome', status: id === 'roma' ? 'capital' : status, ...(loyalty !== undefined ? { loyalty } : {}) }
  if (next.settling) next.settling = next.settling.filter(item => item.region !== id)
  if (next.lostProvinces) next.lostProvinces = next.lostProvinces.filter(region => region !== id)
  next.armies = next.armies.filter(a => a.at !== id || a.target === null)
  return next
}
/** Una plaza vencida espera la decisión del jugador. */
export function queueSettlement(world: WorldState, item: Settling): WorldState {
  if (world.regions[item.region].owner === 'rome') return world
  return { ...world, settling: [...(world.settling ?? []).filter(s => s.region !== item.region), item] }
}
/** Aplica la salida elegida a una plaza en espera. Devuelve el mundo nuevo y el plan (botín, gloria…) para que el sistema lo cobre. */
export function settleRegion(world: WorldState, region: RegionId, choice: SettlementChoice, year: number, nominal?: FactionId): { world: WorldState; plan: SettlementPlan } | undefined {
  const item = world.settling?.find(s => s.region === region)
  if (!item || world.regions[region].owner === 'rome') return undefined
  const st = world.regions[region]
  const plan = settlementPlan(choice, st.strength)
  let next: WorldState
  if (plan.held) next = claimRegion(world, region, plan.status, plan.startLoyalty)
  else {
    next = structuredClone(world)
    const owner = st.owner
    next.regions[region] = { ...st, owner: plan.becomesFree ? 'free' : owner, status: 'independent', strength: Math.max(1, Math.round(st.strength * plan.strengthFactor)) }
    next.armies = next.armies.filter(a => a.at !== region || a.target !== null)
    const opponent = owner === 'free' ? nominal : owner === 'rome' ? undefined : owner
    if (plan.truceYears && opponent) {
      const expires = Math.max(next.truce?.[opponent] ?? -Infinity, ord(year) + plan.truceYears)
      next.truce = { ...next.truce, [opponent]: expires }
    }
  }
  next.settling = (next.settling ?? []).filter(s => s.region !== region)
  return { world: next, plan }
}
export const setStatus = (world: WorldState, id: RegionId, status: Status): WorldState =>
  ({ ...world, regions: { ...world.regions, [id]: { ...world.regions[id], status } } })
/** Resultado de un combate contra un ejército extranjero, calculado por el sistema de combate. */
export function resolveBattle(world: WorldState, armyId: number, result: 'won' | 'lost', year?: number): WorldState {
  const army = world.armies.find(a => a.id === armyId)
  if (!army) return world
  const next = structuredClone(world)
  next.armies = next.armies.filter(a => a.id !== armyId)
  if(year!==undefined&&!army.event)next.truce={...next.truce,[army.faction]:Math.max(next.truce?.[army.faction]??-Infinity,ord(year)+15)}
  if (result === 'lost' && army.target && army.at === army.target) {
    if (army.at === 'roma' && year !== undefined && canSack(year, next.sacked !== undefined)) next.sacked = year
    else takeRegion(next, army)
  }
  return next
}
export function recordProvinceLoss(world: WorldState, id: RegionId): RegionId[] {
  const records = (world.lostProvinces ?? []).filter(region => region !== id)
  return id === 'roma' || world.regions[id].owner !== 'rome' ? world.lostProvinces ?? [] : [...records, id]
}
function takeRegion(world: WorldState, army: ForeignArmy) {
  world.lostProvinces = recordProvinceLoss(world, army.at)
  world.regions[army.at] = { owner: army.faction, status: 'independent', strength: Math.round(army.strength * 0.6) }
  world.armies = world.armies.filter(a => a.id !== army.id)
}

/** Aplica a un mundo los efectos de un esdeveniment que le conciernen (`spawn`, `conquer`, `release`, `dismiss`). */
export function applyWorldEffects(world: WorldState, fx: Effects, year: number, difficulty: 0 | 1 | 2 | 3 = 1): WorldState {
  let next = structuredClone(world)
  for (const id of fx.conquer ?? []) next = claimRegion(next, id)
  for (const id of fx.release ?? []) if (next.regions[id].owner !== 'rome') next.regions[id] = { ...next.regions[id], owner: 'free' }
  for (const f of fx.dismiss ?? []) next.armies = next.armies.filter(a => a.faction !== f)
  for (const s of fx.spawn ?? []) newArmy(next, s.faction, s.strength * worldRules.difficulty[difficulty].strength, s.at, year, s.target ?? null, true, s.name)
  return next
}

/** Margen de error de la estimación según la exploración propia (misma fórmula en mapa, amenazas, noticias y consejo de guerra). */
export const estimateErrorFor = (scouting = 0) => clamp(worldRules.estimateError * (1 - clamp(scouting, 0, 0.8)), 0.05, 1)

/** Fuerza aproximada que ven tus exploradores (§8.1): ±30 % por omisión; menos con tecnología (`error` menor). */
export function strengthEstimate(strength: number, error: number = worldRules.estimateError): readonly [lo: number, hi: number] {
  const step = strength > 400 ? 50 : strength > 100 ? 10 : 5
  const snap = (n: number) => Math.max(0, Math.round(n / step) * step)
  return [snap(strength * (1 - error)), snap(strength * (1 + error))]
}

// ── Año ─────────────────────────────────────────────────────────────────────
export function resolveWorldYear(ctx: YearContext, previous: WorldState, facts: WorldFacts): WorldOutcome {
  const world = structuredClone(previous)
  const chronicle: Chronicle[] = []
  const signals: Signal[] = []
  const lost: RegionId[] = []
  const spawned: ForeignArmy[] = []
  const arrived: ForeignArmy[] = []
  const { year, roll } = ctx
  const rules = worldRules
  const name = (f: FactionId) => factions[f].name
  const raise = (signal: Signal) => { if (!signals.includes(signal)) signals.push(signal) }
  const hasTruce = (f: FactionId) => facts.pacts?.has(f) || (world.truce?.[f] ?? -Infinity) > ord(year)
  const localDefense = (id: RegionId) => (facts.garrisons?.[id] ?? facts.armyPower * 0.4) *
    (1 + (ctx.mods.cityDefense ?? 0) + (ctx.mods.defense ?? 0)) * rules.terrain[regions[id].terrain]

  // 1. Las potencias que dejan de actuar sueltan sus regiones y disuelven sus ejércitos; los periodos cambian de dueño.
  const before = prevYear(year)
  for (const id of regionIds) {
    const st = world.regions[id]
    if (st.owner === 'rome') continue
    const was = ownerAt(id, before)
    const now = ownerAt(id, year)
    if (!(ctx.state?.systems?.universalis as {mode?:number}|undefined)?.mode && was !== now && (st.owner === was || st.owner === 'free')) st.owner = validOwner(now, year)
    if (st.owner !== 'free' && st.owner !== 'rome' && !isActive(st.owner, year)) st.owner = 'free'
  }
  world.armies = world.armies.filter(a => a.event || isActive(a.faction, year))

  // 2. Las regiones recuperan (o pierden) fuerza hacia su curva.
  for (const id of regionIds) {
    const st = world.regions[id]
    if (st.owner === 'rome') continue
    const target = strengthAt(id, year) * diff(facts).strength
    st.strength = Math.round(st.strength + (target - st.strength) * rules.growth)
  }

  // 3. Mueven los ejércitos y se resuelven los asedios que nadie ha atendido.
  for (const a of [...world.armies]) {
    if(a.event&&hasTruce(a.faction)&&a.siege===0&&a.path.length&&ord(year)%3===0){
      chronicle.push({text:'El tratado retrasa un año el avance de '+name(a.faction)+'.',tone:'good'})
      continue
    }
    if (!a.event && hasTruce(a.faction)) {
      world.armies = world.armies.filter(x => x.id !== a.id)
      chronicle.push({ text: wt.ai.withdrawTruce(name(a.faction)), tone: 'good' })
      continue
    }
    const sea = factions[a.faction].navy
    if (a.target && world.regions[a.target].owner !== 'rome') {
      const goal = nearestHeld(world, a.at, sea)
      a.target = goal?.id ?? null
      a.path = goal?.path ?? []
      a.siege = 0
      if (!goal) chronicle.push({ text: wt.ai.retreat(name(a.faction)), tone: 'good' })
    }
    if (!a.target) {
      if (ord(year) - ord(a.since) > rules.idleYears) world.armies = world.armies.filter(x => x.id !== a.id)
      continue
    }
    if (a.siege > 0) {
      if (++a.siege < rules.siegeYears) continue
      const defense = localDefense(a.target) * (0.85 + 0.3 * roll())
      const place = regions[a.target].name
      if (a.strength > defense && a.target === 'roma' && canSack(year, world.sacked !== undefined)) {
        // Red de seguridad: Roma es saqueada pero resiste (la pérdida de tropas y población la aplica el sistema world).
        world.sacked = year
        world.armies = world.armies.filter(x => x.id !== a.id)
        raise('hostileArmy')
        chronicle.push({ text: wt.ai.sacked(name(a.faction)), tone: 'bad' })
      } else if (a.strength > defense) {
        takeRegion(world, a)
        lost.push(a.target)
        raise('hostileArmy')
        chronicle.push({ text: a.target === 'roma' ? wt.ai.capital(name(a.faction)) : wt.ai.lost(name(a.faction), place), tone: 'bad' })
      } else {
        world.armies = world.armies.filter(x => x.id !== a.id)
        chronicle.push({ text: wt.ai.repelled(name(a.faction), place), tone: 'good' })
      }
      continue
    }
    const fast = roll() < rules.fastChance
    let steps = factions[a.faction].speed === 2 || fast ? 2 : 1
    while (steps-- > 0 && a.path.length) {
      const next = a.path.shift()!
      const crossing = isSeaStep(a.at, next)
      a.at = next
      if (crossing) break
    }
    if (a.at === a.target) {
      a.siege = 1
      arrived.push(a)
      raise('hostileArmy')
      chronicle.push({ text: wt.ai.arrive(name(a.faction), regions[a.target].name), tone: 'bad' })
    }
  }

  // 4. Nuevos ejércitos: cada potencia activa y sin ejército evalúa su fuerza relativa, su actitud y su tendencia.
  const held = heldRegions(world)
  for (const f of factionList) {
    if (spawned.length >= rules.maxSpawnsPerYear) break
    if (!held.length || !isActive(f.id, year) || world.armies.some(a => a.faction === f.id && !a.event)) continue
    if (hasTruce(f.id) || (facts.levy?.[f.id]??Infinity)<(facts.levyCost??0)) continue
    const attitude = facts.attitude[f.id] ?? 0
    if (attitude >= rules.friendly) continue
    const coalition = facts.league?.has(f.id)
    const power = factionStrength(f.id, year) * (coalition ? 1.12 : 1)
    const powerPoints = power * campaignUnit(year)
    const expected = Math.max(1, powerPoints * (rules.army.min + rules.army.spread / 2) * diff(facts).strength)
    const origins = regionIds.filter(id => world.regions[id].owner !== 'rome' && (world.regions[id].owner === f.id || (f.nomad && f.home.includes(id))))
    let best: { origin: RegionId; target: RegionId; score: number } | undefined
    for (const target of held) {
      const defenseRatio = localDefense(target) / expected
      // Si una plaza está bajo otro asedio, defiende la misma guarnición; el atacante aprovecha la concentración romana.
      const divided = world.armies.some(a => a.target !== target && a.siege > 0) ? 0.1 : 0
      if (defenseRatio > 1.8 + divided) continue
      for (const origin of origins) {
        const path = route(origin, target, f.navy)
        if (!path || path.length > (f.navy ? rules.reach.sea : rules.reach.land)) continue
        const coordinated = facts.coordination?.has(f.id) && world.armies.some(a => a.target === target)
        const score = path.length + defenseRatio * (0.45 + (facts.difficulty ?? 1) * 0.4) - (coordinated ? 1.3 : 0) - (facts.exposed?.includes(target) && (coalition || (facts.fronts ?? 0) > 1) ? 1.2 : 0)
        if (!best || score < best.score) best = { origin, target, score }
      }
    }
    if (!best) continue
    const relative = facts.armyPower / Math.max(1, powerPoints)
    let chance = rules.base[f.tendency] + rules.hostility * Math.max(0, -attitude) / 100
    chance = relative < 0.6 ? chance + rules.weakBonus : relative > 2.5 ? chance * rules.deterrence : chance
    if (facts.civilWar) chance += 0.08
    if (coalition) chance += 0.016 * Math.min(3, 1 + (facts.fronts ?? 0))
    if (facts.coordination?.has(f.id)) chance += 0.035
    chance = clamp(chance * diff(facts).chance * (1 - clamp(ctx.mods.diplomacy ?? 0, 0, 0.8)), 0, rules.maxChance)
    if (roll() >= chance) continue
    const strength = power * (rules.army.min + rules.army.spread * roll()) * diff(facts).strength
    if (strength * campaignUnit(year) < localDefense(best.target) * 0.5) continue
    const army = newArmy(world, f.id, strength, best.origin, year, best.target, false)
    if(held.length>5){
      // A succession of victories gives opponents a reason to commit reserves.
      // Losses, peace, civil war and the introductory difficulty all provide relief.
      const resolve=facts.difficulty===0?0:(facts.mobilized??0)
      const muster=Math.min(army.strength*(2.1+resolve*1.15),facts.armyPower*(.26+roll()*.35+resolve*.27))
      army.strength=Math.round(Math.max(army.strength,muster*(.84+.16*(facts.pressure??1))))
    }
    spawned.push(army)
    raise('hostileArmy')
    chronicle.push({ text: wt.ai.depart(f.name, regions[best.target].name, ...strengthEstimate(army.strength, estimateErrorFor(facts.scouting))), tone: 'bad' })
  }

  // 5. Avisos: una potencia marítima que ve tu flota junto a sus costas lo comunica (como mucho uno al año).
  for (const fleet of facts.fleets ?? []) {
    const f = factionList.find(f => f.navy && isActive(f.id, year) && (facts.attitude[f.id] ?? 0) < rules.warnAttitude
      && ord(year) - ord(world.warned[f.id] ?? -9999) >= rules.warnEvery
      && [fleet, ...landLinks[fleet], ...seaLinks[fleet]].some(id => world.regions[id].owner === f.id))
    if (!f) continue
    world.warned[f.id] = year
    chronicle.push({ text: wt.ai.warn(f.name, regions[fleet].name), tone: 'bad' })
    break
  }
  return { slice: world, chronicle, signals, lost, spawned, arrived }
}

/** Problemas de coherencia del estado del mundo; vacío si está bien. */
export function knownRegions(world: WorldState, contacts: readonly RegionId[] = []) {
  const held = heldRegions(world)
  return new Set<RegionId>(['roma', ...held, ...held.flatMap(id => landLinks[id]),
    ...(world.scouted ?? []), ...(world.lostProvinces ?? []), ...contacts,
    ...world.armies.flatMap(army => army.target && world.regions[army.target].owner === 'rome' ? [army.at] : [])])
}

export function validateWorld(world: WorldState): string[] {
  if (world.sacked !== undefined && !Number.isInteger(world.sacked)) return ['Año de saqueo inválido']
  if (world.lostProvinces !== undefined && (!Array.isArray(world.lostProvinces) ||
    new Set(world.lostProvinces).size !== world.lostProvinces.length ||
    world.lostProvinces.some(id => id === 'roma' || !regionIds.includes(id)))) return ['Historial de provincias inválido']
  if (world.campaignNews !== undefined && (!Array.isArray(world.campaignNews) ||
    !world.campaignNews.every(item => item && typeof item.text === 'string' && ['good', 'bad', 'neutral'].includes(item.tone ?? 'neutral'))))
    return ['Crónica de campaña inválida']
  if (world.scouted !== undefined && (!Array.isArray(world.scouted) || world.scouted.some(id => !regionIds.includes(id)) ||
      new Set(world.scouted).size !== world.scouted.length)) return ['Regiones exploradas inválidas']
  if (world.settling !== undefined && (!Array.isArray(world.settling) || world.settling.some(item => !item || !regionIds.includes(item.region) || !Number.isFinite(item.year))))
    return ['Plazas por decidir inválidas']
  if (world.weariness !== undefined && !(world.weariness >= 0 && world.weariness <= 100)) return ['Cansancio de guerra inválido']
  if (world.offensives !== undefined && !(Number.isFinite(world.offensives.year) && Number.isInteger(world.offensives.n) && world.offensives.n >= 0)) return ['Ofensivas del año inválidas']
  if (world.truce !== undefined && (typeof world.truce !== 'object' || world.truce === null || Object.values(world.truce).some(n => !Number.isFinite(n))))
    return ['Treguas inválidas']
  const problems: string[] = []
  const known = new Set<string>(regionIds)
  for (const id of regionIds) {
    const st = world.regions[id]
    if (!st) { problems.push(`falta la región ${id}`); continue }
    if (!(st.strength >= 0) || !Number.isFinite(st.strength)) problems.push(`fuerza inválida en ${id}`)
    if (st.owner !== 'rome' && st.owner !== 'free' && !(st.owner in factions)) problems.push(`dueño desconocido en ${id}: ${st.owner}`)
    if (st.owner !== 'rome' && st.status !== 'independent') problems.push(`${id} tiene estatus ${st.status} sin ser tuya`)
  }
  if (world.regions.roma?.owner === 'rome' && world.regions.roma.status !== 'capital') problems.push('Roma debe ser capital')
  const ids = new Set<number>()
  for (const a of world.armies) {
    if (ids.has(a.id)) problems.push(`ejército duplicado ${a.id}`)
    ids.add(a.id)
    if (a.id >= world.nextArmy) problems.push(`nextArmy atrasado respecto al ejército ${a.id}`)
    if (!(a.faction in factions)) problems.push(`potencia desconocida en el ejército ${a.id}`)
    if (!known.has(a.at) || (a.target && !known.has(a.target))) problems.push(`ejército ${a.id} fuera del mapa`)
    if (!(a.strength > 0)) problems.push(`ejército ${a.id} sin fuerza`)
    let at = a.at
    for (const step of a.path) {
      if (!around(at, true).includes(step)) problems.push(`camino roto del ejército ${a.id} en ${at}→${step}`)
      at = step
    }
    if (a.target && a.path.length && at !== a.target) problems.push(`el camino del ejército ${a.id} no llega a su objetivo`)
  }
  return problems
}
