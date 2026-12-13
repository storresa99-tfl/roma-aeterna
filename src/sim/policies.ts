import {destiny,decide} from "../game/destiny"
import { enact, empire, mandate } from '../game/imperium'
// Tres políticas sencillas para jugar campañas enteras: constructor, belicista y equilibrada.
// Cada política decide con lo que vería un jugador (almacén, economía, informe de exploradores) y actúa con las mismas funciones del juego.
import { embarkable } from '../game/army'
import { chapter,govern,scenario,run } from '../game/timeline'
import { buildings, type BuildingKind } from '../data/buildings'
import { buildingMaintenance, cost, forumLevel, requirements, workError } from '../game/city'
import { economy, morale } from '../game/year'
import { campaignUnit, distance, heldRegions, worldRules } from '../game/world'
import { factionList, factionStrength, isActive } from '../data/factions'
import type { Effects } from '../data/events'
import type { Sim } from './harness'

export type PolicyId = 'builder' | 'warmonger' | 'balanced'
export type Policy = {
  id: PolicyId
  label: string
  /** Soldados objetivo como fracción de la población. */
  armyShare: number
  /** Razón esperada mínima para atacar (null = nunca). */
  attackRatio: number | null
  /** Ataques máximos por turno y cada cuántos años se intenta. */
  attacksPerTurn: number
  attackEvery: number
  /** Razón mínima para defender una plaza asediada. */
  defendRatio: number
  /** Años de gasto militar y de obras que se dejan siempre en caja. */
  reserveYears: number
  /** Felicidad que intenta mantener el control de impuestos. */
  moodTarget: number
  /** Ramas de investigación preferidas, de más a menos. */
  research: readonly string[]
  /** Mezcla de reclutamiento. */
  mix: { infantry: number; cavalry: number; ranged: number }
  /** Peso del edificio defensivo. */
  wall: number
}

export const policies: Record<PolicyId, Policy> = {
  builder: {
    id: 'builder', label: 'Constructor', armyShare: 0.05, attackRatio: 1.7, attacksPerTurn: 1, attackEvery: 6, defendRatio: 0.8,
    reserveYears: 2, moodTarget: 62, research: ['economy', 'engineering', 'civic', 'trade', 'religion', 'military'],
    mix: { infantry: 0.7, cavalry: 0.2, ranged: 0.1 }, wall: 3,
  },
  warmonger: {
    id: 'warmonger', label: 'Belicista', armyShare: 0.22, attackRatio: 1.1, attacksPerTurn: 2, attackEvery: 1, defendRatio: 0.7,
    reserveYears: 1, moodTarget: 45, research: ['military', 'engineering', 'economy', 'civic', 'trade', 'religion'],
    mix: { infantry: 0.55, cavalry: 0.3, ranged: 0.15 }, wall: 1,
  },
  balanced: {
    id: 'balanced', label: 'Equilibrada', armyShare: 0.1, attackRatio: 1.3, attacksPerTurn: 1, attackEvery: 3, defendRatio: 0.8,
    reserveYears: 2, moodTarget: 55, research: ['economy', 'military', 'engineering', 'civic', 'trade', 'religion'],
    mix: { infantry: 0.6, cavalry: 0.25, ranged: 0.15 }, wall: 2,
  },
}

/** Valor aproximado de las consecuencias de una decisión de esdeveniment. */
export function optionValue(fx: Effects, unit = 1): number {
  let v = 0
  const price = { wheat: 0.6, wood: 0.4, stone: 0.5, iron: 1.2, coins: 1 }
  for (const [r, n] of Object.entries(fx.stock ?? {})) v += (price[r as keyof typeof price] ?? 1) * (n ?? 0)
  v += (fx.happiness ?? 0) * 12 + (fx.influence ?? 0) * 3 + (fx.people ?? 0) * 400 + (fx.army ?? 0) * 150
  for (const m of fx.mods ?? []) v += m.years * 4
  v -= (fx.spawn ?? []).reduce((n, s) => n + s.strength * unit / 4, 0)
  v += (fx.conquer?.length ?? 0) * 150 - (fx.release?.length ?? 0) * 60
  for (const p of Object.values(fx.prices ?? {})) if (p) v -= Math.abs(p.pct) * 0.2
  return v
}

const buildKinds = Object.keys(buildings) as BuildingKind[]

/** Puntúa una obra (construir o mejorar) con lo que ve el jugador en pantalla. Los edificios nuevos se puntúan por su nombre y datos. */
function workScore(sim: Sim, policy: Policy, kind: BuildingKind, level: number, eco: ReturnType<typeof economy>) {
  const s = sim.state
  const people = s.people
  const food = eco.wheatPotential - eco.grain
  const crowd = people / Math.max(1, eco.housing)
  const caps = eco.caps
  const mood = morale(s).score
  const military = policy.armyShare > 0
  switch (kind as string) {
    case 'forum': return 11
    case 'farm': return s.foodDeficit || food < eco.grain * 0.1 ? 12 + Math.min(4, -food / 120) : food < eco.grain * 0.3 ? 7 : 2.2
    case 'house': return crowd > 0.7 ? 6 + Math.min(5, (crowd - 0.7) * 25) : level > 1 ? 0.8 : 1.4
    case 'sawmill': return s.stock.wood < 200 ? 6 : s.stock.wood > caps.wood * 0.6 ? 0.2 : 1.8
    case 'quarry': return s.stock.stone < 160 ? 6 : s.stock.stone > caps.stone * 0.6 ? 0.2 : 1.8
    case 'granary': return policy.id === 'warmonger' && caps.wheat < eco.grain * .65 ? 8 : s.stock.wheat > caps.wheat * 0.85 ? 6 : level > 2 ? 0.2 : 0.8
    case 'wall': return level <= 4 ? policy.wall : policy.wall * 0.3
    case 'barracks': return military ? (level <= 1 ? 10 : level < 4 ? 3 : 1) : 0
    case 'stables': return military ? (level <= 1 ? 7 : 1) : 0
    case 'smithy': return military ? (level <= 1 ? 5 : 1.2) : 0
    case 'temple': return mood < policy.moodTarget + 6 ? 6 : level <= 2 ? 2 : 1
    case 'baths': return mood < policy.moodTarget + 6 ? 5 : 1.5
    case 'aqueduct': return 3.5
    case 'statue': return 1.5
    case 'academy': return level <= 3 ? 4 : 1.5
    case 'library': return 3
    case 'curia': return 3
    case 'market': return 2
    default: return 0
  }
}

/** Obras del turno: puntúa todas las que se pueden pagar y empieza las mejores mientras queden constructores. */
export function planWorks(sim: Sim, policy: Policy) {
  for (let guard = 0; guard < 4; guard++) {
    const s = sim.state
    const eco = economy(s)
    const flow = eco.netTaxes - eco.upkeep + eco.gross.coins
    const reserve = Math.max(40, policy.reserveYears * eco.upkeep)
    // Para subir el Foro hacen falta otros edificios al nivel anterior: el jugador los ve en la ficha y los mejora primero.
    const forumNeeds = new Set<string>(requirements(s, forumLevel(s) + 1).buildings.filter(b => !b.met).map(b => b.kind))
    type Candidate = { score: number; run: () => boolean }
    const list: Candidate[] = []
    // Sin cantera no hay piedra: mientras no exista, ninguna otra obra puede gastar la piedra que cuesta levantarla (el jugador, guiado por el tutorial, empieza por ella).
    const quarryStone = s.buildings.some(b => b.kind === 'quarry') ? 0 : cost('quarry', 1).stone
    const keepsQuarry = (kind: BuildingKind, level: number) => kind === 'quarry' || s.stock.stone - cost(kind, level, s).stone >= quarryStone
    for (const kind of buildKinds) {
      if (kind === 'forum') continue
      if (keepsQuarry(kind, 1) && !workError(s, kind, 1)) list.push({ score: workScore(sim, policy, kind, 1, eco), run: () => sim.act({ kind: 'build', building: kind as Exclude<BuildingKind, 'forum'> }) })
    }
    for (const b of s.buildings) {
      if (b.level < 1 || !keepsQuarry(b.kind, b.level + 1) || workError(s, b.kind, b.level + 1, b)) continue
      const extra = buildingMaintenance(b.kind, b.level + 1) - buildingMaintenance(b.kind, b.level)
      const score = Math.max(workScore(sim, policy, b.kind, b.level + 1, eco), forumNeeds.has(b.kind) ? 10 : 0) - (flow - extra < 4 && b.kind !== 'forum' ? 5 : 0)
      list.push({ score, run: () => sim.act({ kind: 'upgrade', id: b.id }) })
    }
    const affordable = list.filter(c => c.score > 1)
    affordable.sort((a, b) => b.score - a.score)
    let ran = false
    for (const c of affordable) {
      // Respeta la reserva de denarios (no se queda a cero comprando obras).
      if (s.stock.coins < reserve && c.score < 9) continue
      if (c.run()) { ran = true; break }
    }
    if (!ran) return
  }
}

/** Impuestos: baja si el pueblo está descontento, sube si sobra felicidad o falta caja. */
export function planTax(sim: Sim, policy: Policy) {
  const s = sim.state
  if (s.revolt) return
  const score = morale(s).score
  const eco = economy(s)
  const flow = eco.netTaxes - eco.upkeep
  const poor = flow < 0 || s.stock.coins < eco.upkeep
  if (poor && score > 35 && s.tax < 4) sim.setTax(s.tax + 1)
  else if (score < policy.moodTarget - 6 && s.tax > 0 && !(poor && score > 40)) sim.setTax(s.tax - 1)
  else if (score > policy.moodTarget + 10 && s.tax < 4) sim.setTax(s.tax + 1)
}

/** Ejército enemigo más fuerte que podría presentarse: el que ya está en el mapa o el que levantaría una potencia al alcance. */
export function expectedThreat(sim: Sim) {
  const year = sim.state.year
  const held = heldRegions(sim.world)
  const unit = typeof campaignUnit === 'function' ? campaignUnit(year) : 1
  let top = Math.max(0, ...sim.world.armies.filter(a => a.target !== null).map(a => a.strength))
  for (const f of factionList) {
    if (!isActive(f.id, year)) continue
    const reach = f.navy ? worldRules.reach.sea : worldRules.reach.land
    const near = f.home.some(h => held.some(r => distance(h, r, f.navy) <= reach))
    if (near) top = Math.max(top, factionStrength(f.id, year) * (worldRules.army.min + worldRules.army.spread) * unit)
  }
  return top
}

/** Recluta hacia el objetivo de soldados (y de fuerza) sin hundir la economía. */
export function planRecruit(sim: Sim, policy: Policy) {
  const s = sim.state
  const eco = economy(s)
  const flow = eco.netTaxes - eco.upkeep
  const power = sim.power()
  const needPower = expectedThreat(sim) * (policy.id === 'builder' ? 1.1 : 1.35)
  const target = Math.max(Math.round(s.people * policy.armyShare), 0)
  const have = sim.soldiers()
  const secure = power >= needPower
  // Con hambre solo se recluta si la seguridad lo exige y el almacén aguanta.
  const wheatOk = !s.foodDeficit && eco.gross.wheat >= eco.grain * 0.9 || s.stock.wheat > eco.grain * 3
  if (!wheatOk && secure) return
  if (secure && have >= target) return
  if (flow < 4 && secure) return
  const queued = (sim.army.queue ?? []).reduce((n, q) => n + q.count, 0)
  const perSoldier = Math.max(8, power / Math.max(1, have))
  const wanted = Math.max(target - have, Math.ceil((needPower - power) / perSoldier)) - queued
  const need = Math.min(wanted, Math.max(4, Math.round(s.people * 0.04)))
  if (need <= 0) return
  for (const [category, share] of Object.entries(policy.mix) as ['infantry' | 'cavalry' | 'ranged', number][]) {
    const count = Math.max(0, Math.round(need * share))
    if (!count) continue
    const unit = sim.bestRecruitable(category)
    if (!unit) continue
    // Si no alcanza el almacén se baja a la mitad hasta que cabe.
    for (let n = count; n >= 1; n = Math.floor(n / 2)) if (sim.recruit(unit, n)) break
  }
}

/** Ataques del turno. */
export function planAttacks(sim: Sim, policy: Policy) {
  if (policy.attackRatio === null || Math.abs(sim.state.year) % policy.attackEvery !== 0) return
  // Nunca se deja Roma abierta: con la defensa justa no se sale a atacar.
  if (sim.power() < expectedThreat(sim) * 1.3) return
  let done = 0
  const tried = new Set<string>()
  const targets=sim.targets()
  const goal=scenario(sim.state)?.target
  if(goal)targets.sort((a,b)=>Number(b.id===goal)-Number(a.id===goal))
  for (const target of targets) {
    if (done >= policy.attacksPerTurn) break
    if(target.id===goal&&target.request.naval){
      const fleet=sim.army.fleets.find(f=>f.orders==='stay'&&distance(f.location,target.id,true)<Infinity)
      if(!fleet)continue
      const escort=embarkable(sim.army,fleet)[0]
      if(sim.fight({...target.request,force:fleet.id,embark:escort?.id},target.id==='sicilia'&&run(sim.state).start===-264?Math.min(1,policy.attackRatio):policy.attackRatio)) done++
      continue
    }
    if (target.request.naval || distance('roma', target.id) === Infinity || tried.has(target.id)) continue
    if (!sim.hasBorder(target.request)) continue
    // Solo los vecinos accesibles a las dos fuerzas más débiles: el jugador mira los más baratos del mapa.
    tried.add(target.id)
    if (tried.size > 4) break
    const plan = sim.prepare(target.request)
    if (!('request' in plan)) { if (plan.marching) done++; continue }
    const log = sim.fight(plan.request, policy.attackRatio)
    if (log) done++
    if (sim.soldiers() === 0) break
  }
}

/** Todo lo que hace un jugador en un turno, en el orden en que lo haría. */
export function playTurn(sim: Sim, policy: Policy, classic = false) {
  sim.resolveRevolt()
  const unit = typeof campaignUnit === 'function' ? campaignUnit(sim.state.year) : 1
  sim.resolveEvents(o => optionValue(o.effects, unit))
  for (const army of sim.threats()) {
    if (sim.soldiers() > 0) sim.defend(army, policy.defendRatio)
  }
  if(chapter(sim.state.year)&&!run(sim.state).plan){
    const next=govern(sim.state,policy.id==='builder'?2:1)
    if(next){sim.state=next;sim.turnActions++}
  }
  const x=empire(sim.state)
  if(!classic&&destiny(sim.state).demand)sim.state=decide(sim.state,"reply",sim.state.stock.coins>900?"1":"2")??sim.state
  if(!classic){
    if(!x.path)sim.state=enact(sim.state,'path',policy.id==='builder'?5:policy.id==='warmonger'?1:6)??sim.state
    if(!mandate(sim.state))sim.state=enact(sim.state,'policy',policy.id==='warmonger'?2:1)??sim.state
    if(x.rivalry)sim.state=enact(sim.state,'rival',sim.state.influence>=12?1:2)??sim.state
    if(x.wear>=60)sim.state=enact(sim.state,'repair',0)??sim.state
    if(x.standards&&sim.state.influence>=45)sim.state=enact(sim.state,'recover',0)??sim.state
  }
  planTax(sim, policy)
  sim.enableAutoSell()
  planWorks(sim, policy)
  sim.research(policy.research)
  planRecruit(sim, policy)
  planAttacks(sim, policy)
  if (!classic) sim.planExternal(policy.id)
  // Fiesta cuando el pueblo está de mal humor y sobra caja.
  const s = sim.state
  if (morale(s).score < 50 && s.stock.coins > 400 && !s.revolt) sim.click('festival', 'festival-celebrate')
}
