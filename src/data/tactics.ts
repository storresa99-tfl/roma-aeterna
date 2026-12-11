// Tácticas, posturas y constantes de combate (§8). Los textos viven en data/text-army.ts.
import type { Stance, Terrain, UnitCategory } from '../game/contracts'

export const stances: readonly Stance[] = ['charge', 'ambush', 'phalanx']
export type TacticId =
  | 'testudo' | 'triplexAcies' | 'cavalryFlank'
  | 'feignedRetreat' | 'starvationSiege' | 'nightAssault' | 'encirclement'
  | 'ram' | 'boarding' | 'maneuver'
export type TacticFit = 'good' | 'neutral' | 'bad'
export type TacticReq = {
  /** Basta una de estas claves (tecnología o talento del general). */
  any?: string[]
  era?: number
  /** Caballería propia ≥ n × caballería enemiga (Cannas a la inversa). */
  cavalryRatio?: number
  /** Solo contra ciudades amuralladas. */
  walls?: boolean
  /** Exige tener caballería propia. */
  ownCavalry?: boolean
}
export type TacticData = {
  id: TacticId
  naval: boolean
  base: boolean
  good: readonly Stance[]
  bad: readonly Stance[]
  /** Multiplicador fijo añadido (asalto nocturno). */
  bonus?: number
  /** Riesgo: con esta probabilidad el plan sale mal y se aplica `mult`. */
  risk?: { chance: number; mult: number }
  /** Asedio por hambre: no se lucha, cuesta años y apenas hay bajas. */
  siege?: boolean
  req: TacticReq
}

export const tactics: Record<TacticId, TacticData> = {
  testudo: { id: 'testudo', naval: false, base: true, good: ['charge'], bad: ['ambush'], req: {} },
  triplexAcies: { id: 'triplexAcies', naval: false, base: true, good: ['ambush'], bad: ['phalanx'], req: {} },
  cavalryFlank: { id: 'cavalryFlank', naval: false, base: true, good: ['phalanx'], bad: ['charge'], req: { ownCavalry: true } },
  feignedRetreat: { id: 'feignedRetreat', naval: false, base: false, good: ['charge'], bad: ['ambush'], risk: { chance: 0.2, mult: 0.8 }, req: { any: ['tactics.feignedRetreat', 'talent.feignedRetreat'] } },
  starvationSiege: { id: 'starvationSiege', naval: false, base: false, good: [], bad: [], siege: true, req: { any: ['siege.circumvallation', 'talent.starvationSiege'], walls: true, era: 1 } },
  nightAssault: { id: 'nightAssault', naval: false, base: false, good: [], bad: [], bonus: 1.2, risk: { chance: 0.3, mult: 0.7 }, req: { any: ['tactics.nightAssault', 'talent.nightAssault'] } },
  encirclement: { id: 'encirclement', naval: false, base: false, good: ['charge', 'ambush', 'phalanx'], bad: [], req: { any: ['tactics.encirclement', 'talent.encirclement'], cavalryRatio: 1.5 } },
  ram: { id: 'ram', naval: true, base: true, good: ['phalanx'], bad: ['ambush'], req: {} },
  boarding: { id: 'boarding', naval: true, base: true, good: ['ambush'], bad: ['charge'], req: {} },
  maneuver: { id: 'maneuver', naval: true, base: true, good: ['charge'], bad: ['phalanx'], req: {} },
}
export const tacticIds = Object.keys(tactics) as TacticId[]
export const baseTactics = tacticIds.filter(id => tactics[id].base && !tactics[id].naval)
export const navalTactics = tacticIds.filter(id => tactics[id].naval)

/** Constantes de la fórmula §8.3 (todo ajustable aquí). */
export const combat = {
  tactic: { good: 1.35, neutral: 1, bad: 0.85 } as Record<TacticFit, number>,
  triangle: { beats: 1.3, beaten: 0.8 },
  /** Asedio: ×3 contra muralla, ×0,5 en campo abierto. */
  siege: { walls: 3, open: 0.5 },
  /** Asaltar una muralla sin máquinas: la infantería pierde empuje. */
  assaultWithoutSiege: 0.7,
  /** Defensor: +6 % por nivel de muralla (máx. 15 niveles). */
  wallDefense: { perLevel: 0.06, maxLevels: 15 },
  noGeneral: 0.8,
  /** Ventaja de jugar en casa: quien defiende su plaza (campo propio, no en el mar) multiplica su fuerza. Calibrado el 11/12/2026. */
  defender: 1.15,
  general: { perLevel: 0.01 },
  /** mod_moral = base + pendiente × moral (moral 50 → ×1,0). */
  morale: { base: 0.8, slope: 0.004 },
  random: { min: 0.9, max: 1.1 },
  /** Corvus: bonus de las naves con corvus al abordar. */
  corvus: 1.25,
  scoutError: 0.3,
  scoutMinError: 0.05,
  /** Desenlaces: umbral inferior del cociente, bajas propias y enemigas (fracciones). */
  bands: [
    { id: 'crushing', from: 1.8, own: [0.05, 0.1], enemy: [0.6, 0.9], morale: 15, xp: 40 },
    { id: 'victory', from: 1, own: [0.15, 0.3], enemy: [0.4, 0.6], morale: 8, xp: 25 },
    { id: 'defeat', from: 0.7, own: [0.4, 0.6], enemy: [0.2, 0.4], morale: -10, xp: 8 },
    { id: 'disaster', from: 0, own: [0.6, 0.9], enemy: [0, 0], morale: -25, xp: 3 },
  ] as const,
  /** Desastre: probabilidad de morir / ser capturado el general. */
  generalFate: { dead: 0.2, captured: 0.2 },
  /** Asedio por hambre: bajas propias y cociente mínimo para que funcione. */
  starvation: { own: [0.01, 0.03], minRatio: 0.5, yearsPerWall: 3 },
  loot: { coins: 0.25, wheat: 0.12, iron: 0.06 },
  /** Flota que defiende una costa: fracción de la fuerza terrestre de la región, con suelo y techo (una flota no es un ejército). */
  navalEnemy: { share: 0.12, min: 60, max: 900 },
} as const
export type OutcomeId = typeof combat.bands[number]['id']

/** Multiplicador de terreno por categoría de tropa (región, §8.3). */
export const terrainMods: Record<Terrain, Record<UnitCategory, number>> = {
  plain: { infantry: 1, cavalry: 1.15, ranged: 1, siege: 1, naval: 1 },
  hills: { infantry: 1, cavalry: 0.9, ranged: 1.1, siege: 0.9, naval: 1 },
  forest: { infantry: 1, cavalry: 0.8, ranged: 0.9, siege: 0.8, naval: 1 },
  mountain: { infantry: 0.95, cavalry: 0.7, ranged: 1.05, siege: 0.7, naval: 1 },
  river: { infantry: 0.95, cavalry: 0.9, ranged: 1, siege: 0.9, naval: 1 },
  city: { infantry: 1, cavalry: 0.8, ranged: 1.1, siege: 1, naval: 1 },
  coast: { infantry: 1, cavalry: 1, ranged: 1, siege: 1, naval: 1 },
  desert: { infantry: 0.9, cavalry: 1.05, ranged: 1.05, siege: 0.9, naval: 1 },
}
/** La postura de emboscada rinde más en bosque y montaña. */
export const stanceTerrain: Partial<Record<Terrain, Partial<Record<Stance, number>>>> = {
  forest: { ambush: 1.1 }, mountain: { ambush: 1.1 }, hills: { ambush: 1.05 }, plain: { charge: 1.05 },
}

export const tacticFit = (id: TacticId, stance: Stance): TacticFit =>
  tactics[id].good.includes(stance) ? 'good' : tactics[id].bad.includes(stance) ? 'bad' : 'neutral'
/** Multiplicador de la táctica frente a una postura (sin riesgo ni bonus fijo). */
export const tacticMultiplier = (id: TacticId, stance: Stance) => combat.tactic[tacticFit(id, stance)] * (tactics[id].bonus ?? 1)

export type TacticContext = {
  era: number
  /** Tecnologías y talentos desbloqueados (ids de texto). */
  unlocked: readonly string[]
  playerUnits: Record<string, number>
  enemyCavalry: number
  walls: number
  naval: boolean
}
export type TacticLock = 'unlock' | 'era' | 'cavalry' | 'walls' | 'forces' | 'noCavalry'
export type TacticAvailability = { id: TacticId; ok: boolean; lock?: TacticLock }
/** Ids de tecnología y talento que otros sistemas deben conocer. */
export const requiredIds = [...new Set(Object.values(tactics).flatMap(t => t.req.any ?? []))].sort()

export function availableTactics(ctx: TacticContext, cavalryOf: (units: Record<string, number>) => number): TacticAvailability[] {
  return tacticIds.filter(id => tactics[id].naval === ctx.naval).map(id => {
    const r = tactics[id].req
    const lock: TacticLock | undefined =
      r.any && !r.any.some(k => ctx.unlocked.includes(k)) ? 'unlock'
        : r.era !== undefined && ctx.era < r.era ? 'era'
          : r.walls && ctx.walls <= 0 ? 'walls'
            : r.cavalryRatio !== undefined && cavalryOf(ctx.playerUnits) < Math.max(1, ctx.enemyCavalry) * r.cavalryRatio ? 'cavalry'
                : r.ownCavalry && cavalryOf(ctx.playerUnits) <= 0 ? 'noCavalry'
                  : undefined
    return { id, ok: !lock, lock }
  })
}
