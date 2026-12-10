// Escenarios de combate puntuales con el motor real: sirven para calibrar y para las pruebas.
import { baseTactics, stances, type TacticId } from '../data/tactics'
import { legacyTroops } from '../game/army'
import { forceFromStrength, resolveBattle, type BattleResult, type Side } from '../game/combat'
import type { Stance, Terrain } from '../game/contracts'
import { rules } from '../data/rules'

export type Duel = { tactic: TacticId; stance: Stance; roll: number; result: BattleResult }
/** La milicia inicial (50 guerreros + 10 jinetes, sin general, moral 60) contra un enemigo de `strength` puntos de ataque. */
export function militiaVsEnemy(strength: number, options: { terrain?: Terrain; mix?: { infantry: number; cavalry: number; ranged: number }; defends?: boolean } = {}): Duel[] {
  const player: Side = { units: legacyTroops(rules.initialArmy.warriors, rules.initialArmy.cavalry, 0), morale: 60 }
  const enemy: Side = { units: forceFromStrength(strength, options.mix ?? { infantry: 0.7, cavalry: 0.2, ranged: 0.1 }, 0), morale: 60 }
  const out: Duel[] = []
  for (const tactic of baseTactics) for (const stance of stances) for (const roll of [0.1, 0.5, 0.9]) {
    const result = resolveBattle({ player, enemy, tactic, stance, terrain: options.terrain ?? 'plain', playerDefends: options.defends ?? false, roll: () => roll })
    out.push({ tactic, stance, roll, result })
  }
  return out
}
export const outcomeCounts = (duels: Duel[]) => duels.reduce<Record<string, number>>((n, d) => ({ ...n, [d.result.outcome]: (n[d.result.outcome] ?? 0) + 1 }), {})
export const ratioRange = (duels: Duel[]) => {
  const ratios = duels.map(d => d.result.ratio)
  return { min: Math.min(...ratios), max: Math.max(...ratios), mean: ratios.reduce((a, b) => a + b, 0) / ratios.length }
}
