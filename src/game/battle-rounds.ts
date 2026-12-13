import type { Stance, Terrain } from './contracts'
import type { TacticId } from '../data/tactics'

export const orders = ['hold', 'charge', 'flank', 'reserve', 'withdraw'] as const
export type RoundOrder = typeof orders[number]
export type Weather = 'clear' | 'rain' | 'fog' | 'heat' | 'wind'
export const weatherNames: Record<Weather, string> = { clear: 'Despejado', rain: 'Lluvia', fog: 'Niebla', heat: 'Calor', wind: 'Viento fuerte' }

export const weatherAt = (seed: number, naval: boolean, terrain: Terrain): Weather => {
  const pattern = seed % 7
  if (pattern === 0) return naval ? 'wind' : 'rain'
  if (pattern === 1) return 'fog'
  if (pattern === 2 || terrain === 'desert') return 'heat'
  return 'clear'
}

const landResponses = { charge: 'El enemigo aprieta el frente', ambush: 'El enemigo se cubre y busca huecos', phalanx: 'El enemigo cierra escudos' }
const navalResponses = { charge: 'La flota enemiga acelera', ambush: 'La flota enemiga evita el centro', phalanx: 'La flota enemiga mantiene la línea' }
const landNames = { hold: 'Mantener', charge: 'Cargar', flank: 'Flanquear', reserve: 'Usar la reserva', withdraw: 'Retirarse' }
const navalNames = { hold: 'Mantener la línea', charge: 'Espolonear', flank: 'Ganar el viento', reserve: 'Abordar', withdraw: 'Retirarse' }
const phases = ['Maniobra', 'Choque', 'Persecución'] as const
const navalPhases = ['Aproximación', 'Combate naval', 'Persecución'] as const
export const roundNames = (naval: boolean) => naval ? navalPhases : phases
export const roundOrderNames = (naval: boolean) => naval ? navalNames : landNames
/** Una línea por orden: qué hace y a qué postura enemiga contrarresta. */
const landHints: Record<RoundOrder, string> = {
  hold: 'Frena la carga; rinde más con infantería o en terreno accidentado.',
  charge: 'Rinde con caballería en campo abierto y al perseguir. La lluvia y el calor la frenan.',
  flank: 'Abre una falange cerrada. La caballería ayuda; la niebla y el bosque dificultan el rodeo.',
  reserve: 'Contiene la emboscada. Los triarios mejoran la reserva; útil después de maniobrar.',
  withdraw: 'Termina el combate antes del choque. El enemigo conserva la plaza.',
}
const navalHints: Record<RoundOrder, string> = {
  hold: 'Mantiene la formación. Contrarresta una flota que acelera.',
  charge: 'Embiste con los espolones. Flojo si el enemigo también acelera.',
  flank: 'Gana el viento y rodea. Contrarresta una flota que mantiene la línea; mal con niebla.',
  reserve: 'Lanza las pasarelas y aborda. Contrarresta a quien evita el centro.',
  withdraw: 'Rompe el contacto sin combatir.',
}
export const roundOrderHints = (naval: boolean) => naval ? navalHints : landHints

export const counters: Readonly<Record<Stance, RoundOrder>> = { charge: 'hold', ambush: 'reserve', phalanx: 'flank' }
const responses: Record<Stance, readonly Stance[]> = {
  charge: ['charge', 'phalanx', 'ambush'], ambush: ['ambush', 'charge', 'phalanx'], phalanx: ['phalanx', 'ambush', 'charge'],
}
type GeneralMove = { id: string; label: string; phase: number; order: RoundOrder; cooldown: number }
const heroMoves: Record<string, GeneralMove> = {
  fabio: { id: 'fabio', label: 'Fabio · Dilatar el choque', phase: 0, order: 'hold', cooldown: 4 },
  escipionAfricano: { id: 'escipionAfricano', label: 'Escipión · Envolver', phase: 1, order: 'flank', cooldown: 5 },
  cesar: { id: 'cesar', label: 'César · Carga final', phase: 2, order: 'charge', cooldown: 5 },
}
export const generalMove = (id?: string) => id ? heroMoves[id] : undefined
export type Round = { wing?:number; order: RoundOrder; response: Stance; value: number; loss: number; text: string; talent?: string }

export type RoundProfile = { cavalry: number; infantry: number; reserve: number; defense: number; general: number }
export function playRound(initial: Stance, at: number, order: RoundOrder, naval: boolean, terrain: Terrain, weather: Weather, talent?: GeneralMove, profile?: RoundProfile): Round {
  const response = responses[initial][at] ?? initial
  const prepared = counters[response] === order
  const hazard = (weather === 'fog' && order === 'flank') ||
    ((weather === 'rain' || weather === 'heat' || weather === 'wind') && order === 'charge') ||
    ((terrain === 'mountain' || terrain === 'forest') && order === 'flank')
  const solid = order === 'hold' || order === 'reserve'
  const open = terrain === 'plain' || terrain === 'desert'
  const rugged = terrain === 'hills' || terrain === 'mountain' || terrain === 'forest'
  const mounted = profile?.cavalry ?? 0
  const foot = profile?.infantry ?? 0
  const command = Math.min(0.035, (profile?.general ?? 0) * 0.002)
  const role = {
    hold: naval ? 0 : (rugged ? 0.035 : 0) + foot * 0.028 + (profile?.defense ?? 0) * 0.025,
    charge: naval ? at === 1 ? 0.045 : 0 : (open ? mounted * 0.14 : mounted * 0.06) + (at === 2 ? 0.055 : 0),
    flank: naval ? at === 0 && weather !== 'fog' ? 0.035 : 0 : mounted * 0.09 + command + (at === 0 ? 0.025 : 0),
    reserve: (at === 0 ? -0.035 : 0.018) + (naval ? 0 : (profile?.reserve ?? 0) * 0.11) + command,
    withdraw: 0,
  }[order]
  const value = order === 'withdraw' ? 0.9 : 1 + (prepared ? 0.13 : response === 'charge' && !solid ? -0.07 : 0) -
    (hazard ? 0.10 : 0) + role + (talent ? 0.14 : 0)
  const loss = solid ? 0.94 : order === 'charge' && hazard ? 1.12 : 1
  const names = roundOrderNames(naval)
  const enemy = naval ? navalResponses : landResponses
  const effect = prepared ? 'La orden gana terreno' : hazard ? 'Las condiciones frenan la orden' : solid ? 'La formación conserva efectivos' : 'La línea sigue disputada'
  return { order, response, value, loss, text: `${roundNames(naval)[at]} · ${talent?.label ?? names[order]}. ${enemy[response]}. ${effect}.`,
    ...(talent ? { talent: talent.id } : {}) }
}

/** `hasCavalry`: sin caballería propia, «Flanquear» lo hace la infantería (triple línea), no un flanqueo de jinetes. */
export function roundModifiers(rounds: readonly Round[], naval: boolean, hasCavalry = true) {
  const middle = rounds[1]?.order
  const last = rounds[2]?.order
  const tactic: TacticId = naval ? middle === 'charge' ? 'ram' : middle === 'reserve' ? 'boarding' : 'maneuver'
    : middle === 'hold' ? 'testudo' : middle === 'flank' && hasCavalry ? 'cavalryFlank' : 'triplexAcies'
  const force = rounds.reduce((factor, round) => factor * round.value, 1)
  const ownLoss = rounds.reduce((factor, round) => factor * round.loss, 1)
  const enemyLoss = last === 'charge' ? 1.1 : last === 'hold' || last === 'reserve' ? 0.88 : 1
  const repeat=rounds.length===3&&rounds.every(r=>r.order===rounds[0].order)
  return { tactic, force:force*(repeat?.82:1), ownLoss:ownLoss*(repeat?1.12:1), enemyLoss, pursuit: !naval && (last === 'charge' || last === 'flank') }
}

export const sectors=['Izquierda','Centro','Derecha']
export function lineState(history:readonly Round[],initial:number,focus=1){
 const clamp=(n:number)=>Math.max(0,Math.min(100,n))
 const line=sectors.map((name,i)=>({name,morale:clamp(initial+(i===focus?6:-3)),fatigue:0}))
 for(const r of history){
   const wing=r.wing??1
   line.forEach((unit,i)=>{
     if(i!==wing){unit.fatigue=Math.max(0,unit.fatigue-9);return}
     const fresh=r.order==='reserve'
     unit.morale=clamp(unit.morale+(fresh?10:r.value>=1.1?5:r.value<1?-16:-6))
     unit.fatigue=clamp(unit.fatigue+(fresh?-28:r.order==='hold'?12:27))
   })
 }
 return line
}
export function commitWing(record:Round,history:readonly Round[],initial:number,wing:number,focus:number,depth=1){
 const unit=lineState(history,initial,focus)[wing]
 const posture=depth===0?(record.order==='hold'?.085:-.045):depth===2?(record.order==='charge'?.09:-.055):0
 const strength=posture+(unit.morale-initial)*.002-unit.fatigue*.002+(wing===focus?.035:-.015)
   +(record.order==='flank'&&wing!==1?.045:record.order==='hold'&&wing===1?.025:0)
 return {...record,wing,value:record.value*(1+strength),loss:record.loss*(1-strength/2)*(depth===0?.955:depth===2?1.06:1),text:unit.name+' · '+record.text}
}
