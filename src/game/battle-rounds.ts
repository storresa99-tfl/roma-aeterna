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
  hold: 'Aguanta el choque. Contrarresta la carga enemiga.',
  charge: 'Golpe de frente y persecución. Flojo si el enemigo también carga; mal con lluvia, calor o viento.',
  flank: 'Rodea al enemigo. Contrarresta la falange cerrada; mal con niebla, bosque o montaña.',
  reserve: 'Tropas de refresco al choque. Contrarresta la emboscada.',
  withdraw: 'Abandona el campo sin combatir: pierdes fuerza, no hay batalla.',
}
const navalHints: Record<RoundOrder, string> = {
  hold: 'Mantiene la formación. Contrarresta una flota que acelera.',
  charge: 'Embiste con los espolones. Flojo si el enemigo también acelera.',
  flank: 'Gana el viento y rodea. Contrarresta una flota que mantiene la línea; mal con niebla.',
  reserve: 'Lanza las pasarelas y aborda. Contrarresta a quien evita el centro.',
  withdraw: 'Rompe el contacto sin combatir.',
}
export const roundOrderHints = (naval: boolean) => naval ? navalHints : landHints

const counters: Record<Stance, RoundOrder> = { charge: 'hold', ambush: 'reserve', phalanx: 'flank' }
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
export type Round = { order: RoundOrder; response: Stance; value: number; loss: number; text: string; talent?: string }

export function playRound(initial: Stance, at: number, order: RoundOrder, naval: boolean, terrain: Terrain, weather: Weather, talent?: GeneralMove): Round {
  const response = responses[initial][at] ?? initial
  const prepared = counters[response] === order
  const hazard = (weather === 'fog' && order === 'flank') ||
    ((weather === 'rain' || weather === 'heat' || weather === 'wind') && order === 'charge') ||
    ((terrain === 'mountain' || terrain === 'forest') && order === 'flank')
  const solid = order === 'hold' || order === 'reserve'
  const value = order === 'withdraw' ? 0.9 : 1 + (prepared ? 0.12 : response === 'charge' && !solid ? -0.07 : 0) -
    (hazard ? 0.06 : 0) + (talent ? 0.14 : 0)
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
  return { tactic, force, ownLoss, enemyLoss, pursuit: !naval && (last === 'charge' || last === 'flank') }
}
