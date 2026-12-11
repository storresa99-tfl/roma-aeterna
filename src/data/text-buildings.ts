// Textos del catálogo «Construir»: grupos, qué desbloquea cada edificio y avisos de requisitos.
import type { ModKey } from '../game/contracts'
import type { BuildingGroup, BuildingKind } from './buildings'

export const groupText: Record<Exclude<BuildingGroup, 'basic'>, readonly [title: string, note: string]> = {
  economy: ['Economía', 'Producción, almacenes y comercio.'],
  military: ['Militar', 'Defensa de la ciudad y adiestramiento de tropas.'],
  civic: ['Cívico', 'Gobierno, saber, fe y vida de la ciudad.'],
}

/** Una línea: qué abre o mejora cada edificio. */
export const unlockText: Record<BuildingKind, string> = {
  forum: 'Fija el nivel máximo del resto de edificios y el aforo de los almacenes.',
  house: 'Da cobijo a los habitantes; sin viviendas la ciudad no crece.',
  farm: 'Produce el trigo que come el pueblo y el ejército.',
  sawmill: 'Produce madera para construir y reclutar.',
  quarry: 'Produce piedra para construir.',
  granary: 'Amplía el almacén de trigo para los años de escasez.',
  wall: 'Refuerza la defensa de la ciudad frente a los asedios.',
  market: 'Abre la compraventa y las rutas comerciales por tierra; cada nivel mejora los precios.',
  port: 'Abre las rutas por mar y las flotas; solo se puede levantar en Ostia.',
  barracks: 'Abre el reclutamiento de infantería y arqueros; cada nivel añade unidades más avanzadas.',
  stables: 'Abre el reclutamiento de caballería; cada nivel añade jinetes más avanzados.',
  smithy: 'Abre el adiestramiento de máquinas de asedio y el reentrenamiento de tropas; sube el ataque y la defensa.',
  curia: 'Abre el Senado: influencia cada año, misiones y leyes. Cargos y facciones, con la República.',
  academy: 'Abre la Academia: investigaciones; cada nivel acelera la investigación.',
  library: 'Da cultura, acelera la investigación y, con nivel 10, una segunda investigación a la vez.',
  temple: 'Da felicidad y cultura al pueblo.',
  statue: 'Abre el reclutamiento de héroes; cada dos niveles cabe un héroe más en servicio.',
  baths: 'Da felicidad y frena las plagas.',
  aqueduct: 'Acelera el crecimiento de la población y frena las plagas; abre las Termas.',
}

/** Efectos globales por nivel (`perLevel`): nombre y si se muestran como porcentaje o como cifra suelta. */
export const effectText: Partial<Record<ModKey, readonly [label: string, kind: 'pct' | 'flat']>> = {
  tradeIncome: ['Ingresos del comercio', 'pct'], tradeRisk: ['Riesgo del comercio', 'pct'],
  armySize: ['Tamaño del ejército', 'pct'], recruitCost: ['Coste de reclutar', 'pct'],
  'attack.infantry': ['Ataque de la infantería', 'pct'], 'attack.ranged': ['Ataque a distancia', 'pct'], 'attack.cavalry': ['Ataque de la caballería', 'pct'],
  defense: ['Defensa de las tropas', 'pct'], influence: ['Influencia al año', 'flat'], diplomacy: ['Diplomacia', 'pct'],
  culture: ['Cultura', 'pct'], happiness: ['Felicidad', 'flat'], morale: ['Moral', 'flat'], growth: ['Crecimiento de la población', 'pct'], plague: ['Plagas', 'pct'],
}

export const gateText = {
  era: (era: string) => `Disponible en la época: ${era}.`,
  needs: (name: string, level: number) => `Requiere ${name}, nivel ${level}.`,
  forum: (level: number) => `Requiere Foro de nivel ${level}.`,
  unlocks: 'Qué abre',
  ready: 'Disponible',
  noCurie: 'Construye la Curia para gobernar con el Senado.',
  noAcademy: 'Construye la Academia para investigar.',
  noStatue: 'Construye la Estatua del héroe para reclutar héroes.',
  noMarket: 'Construye el Mercado para comerciar.',
  noPort: 'Construye el Puerto en Ostia para comerciar por mar.',
  heroCap: (n: number) => `La Estatua del héroe solo admite ${n} ${n === 1 ? 'héroe' : 'héroes'} en servicio; mejórala.`,
  noSmithy: 'Construye la Herrería para reentrenar tropas.',
} as const
