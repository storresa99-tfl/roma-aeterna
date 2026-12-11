// Textos de las pantallas de batalla «consejo de guerra» (castellano).
import type { Stance, Terrain } from '../game/contracts'

export const warUi = {
  steps: ['Consejo', 'Táctica', 'Resultado'],
  council: 'Consejo de guerra · Informe de exploradores', yourArmy: 'Tu ejército', theirArmy: 'Enemigo', vs: 'frente a frente',
  force: 'Fuerza', troops: 'efectivos', estimate: 'estimada', foeForce: 'Fuerza enemiga estimada', generalLabel: 'Bono de general', noGeneralShort: 'sin general (−20 %)',
  verdict: ['Superioridad clara', 'Ligera ventaja', 'Combate igualado', 'En desventaja'] as const,
  verdictHint: [
    'Tus tropas superan con holgura al enemigo.', 'Tienes ventaja, pero la táctica decidirá las bajas.',
    'Todo depende de la táctica y del azar.', 'El enemigo es más fuerte: elige bien o retírate.',
  ] as const,
  terrainNote: (terrain: string) => `Terreno: ${terrain}`,
  terrainFlat: 'No favorece ni perjudica a ninguna tropa.',
  wallsNote: (n: number) => `Muralla de nivel ${n}`,
  hero: 'Tu general', noHero: 'Sin general: −20 % de fuerza. Asigna un héroe general desde Héroes.',
  heroLevel: (n: number) => `Nivel ${n}`, heroBonus: 'Bonos que aporta', heroEdges: 'Habilidades activas', noBonus: 'Sin talentos militares todavía.',
  counterTitle: 'Qué le gana a cada postura', counterLikely: 'más probable',
  counterFor: (stance: string) => `Si espera ${stance}`,
  fit: { good: 'Contrarresta su postura probable', neutral: 'Sin ventaja sobre su postura probable', bad: 'Le deja ventaja si ataca como se espera' },
  beats: 'Vence a', losesTo: 'Cae ante', all: 'cualquiera', none: '—',
  chosen: 'Táctica elegida', choose: 'Elige una táctica',
  orderGiven: 'Se ejecuta la orden', skip: 'Saltar',
  phases: ['Escaramuza', 'Carga', 'Cuerpo a cuerpo', 'Persecución'],
  ownLosses: 'Bajas propias', foeLosses: 'Bajas enemigas',
  stamp: 'Provincia de Roma', lootTitle: 'Botín', noLoot: 'Sin botín', lootLost: 'Parte del botín se perdió: los almacenes están llenos.',
  generalTitle: 'El general', xpGain: (n: number) => `+${n} de experiencia`, levelUp: (n: number) => `¡Sube al nivel ${n}!`,
  heroFell: 'Ha caído en combate', heroCaptured: 'Ha sido capturado', heroSuccessor: 'Releva el mando',
  tacticUsed: 'Táctica empleada', back: 'Volver al mapa',
}
export const terrainNote: Record<Terrain, string> = {
  plain: 'Llanura: la caballería carga con ventaja.', hills: 'Colinas: favorecen a los arqueros y estorban a la caballería.',
  forest: 'Bosque: la caballería casi no maniobra y la emboscada rinde más.', mountain: 'Montaña: la caballería sufre y la emboscada rinde más.',
  river: 'Río: cruzarlo castiga a todos, sobre todo a la caballería.', city: 'Ciudad: los arqueros ganan altura; la caballería apenas entra.',
  coast: 'Costa: batalla naval.', desert: 'Desierto: cansa a la infantería; caballería y arqueros se mueven mejor.',
}
export const stanceShort: Record<Stance, string> = { charge: 'Carga', ambush: 'Emboscada', phalanx: 'Falange' }
