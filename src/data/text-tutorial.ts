// Textos del tutorial guiado y de los consejos de primera visita. Todo en castellano, corto y concreto.

import type { Icon } from '../ui/icons'

export const tutorialUi = {
  guide: 'Rómulo', aria: 'Tutorial de Roma Aeterna', next: 'Siguiente', back: 'Atrás', skip: 'Saltar tutorial',
  finish: '¡A gobernar!', stepOf: (n: number, total: number) => `${n} de ${total}`,
  howto: 'Cómo se juega', howtoNote: 'Consulta las reglas y el significado de cada recurso.',
  tip: 'Consejo', gotIt: 'Entendido',
} as const

export type TutorialStep = {
  id: string
  /** Selectores CSS de lo que se ilumina. Con varios, se ilumina la zona que los abarca. Sin ellos, el aviso va centrado. */
  target?: string[]
  title: string
  icon?: Icon
  text: string
  /** Líneas cortas con viñeta (paso final). */
  list?: string[]
}

export const tutorialSteps: TutorialStep[] = [
  {
    id: 'welcome', title: '¡Ave, gobernante!',
    text: 'Soy Rómulo. Guiarás a Roma desde el 753 a. C. Cada turno es un año.',
  },
  {
    id: 'resources', target: ['.resources'], title: 'Tus recursos',
    text: 'Trigo, madera, piedra, hierro y denarios, más la felicidad. Debajo, lo que ganas o pierdes al año.',
  },
  {
    id: 'upkeep', target: ['.resource[data-value="coins"]', '.resource[data-value="wheat"]'], title: 'Mantenimiento',
    text: 'Edificios y soldados cuestan denarios y trigo cada año. Toca un recurso para ver su desglose.',
  },
  {
    id: 'build', target: ['.dock-nav [data-action="catalog"]'], title: 'Construir',
    text: 'Aquí está la lista de obras: cada edificio muestra su nivel, su coste y los requisitos que le faltan. Empieza con una cantera.',
  },
  {
    id: 'taxes', target: ['.resource[data-value="happiness"]'], title: 'Impuestos y felicidad',
    text: 'Más impuestos dan más denarios, pero la plebe se enfada. Con poca felicidad hay revueltas. Se ajustan en Ciudad.',
  },
  {
    id: 'turns', target: ['.dock-turns'], title: 'Año siguiente o Avanzar',
    text: '«Año siguiente» avanza un año. «Avanzar» encadena varios y para ante decisiones o peligros.',
  },
  {
    id: 'war', target: ['.dock-nav [data-action="map"]', '.dock-nav [data-action="army"]'], title: 'Ejército y Mapa',
    text: 'En Ejército reclutas tropas. En Mapa eliges dónde atacar: la conquista da botín, gloria y territorio.',
  },
  {
    id: 'more', target: ['.dock-nav [data-action="more"]'], title: 'Más secciones', icon: 'more',
    text: 'Las reglas están en Más → Cómo se juega. Allí también: Diario, partidas y ajustes.',
  },
  {
    id: 'unlock-learning', target: ['.dock-nav [data-action="more"]'], title: 'Investiga y legisla', icon: 'academy',
    text: 'La Academia permite investigar. La Curia abre el Senado, con leyes y misiones. Los verás en Más.',
  },
  {
    id: 'unlock-trade', target: ['.dock-nav [data-action="more"]'], title: 'Abre nuevas rutas', icon: 'market',
    text: 'El Mercado abre el Comercio: compra, vende y crea rutas. El Puerto añade barcos. Búscalo en Más.',
  },
  {
    id: 'unlock-heroes', target: ['.dock-nav [data-action="army"]'], title: 'Pon un general al mando', icon: 'statue',
    text: 'La Estatua permite gastar Gloria en héroes. Asigna un general desde Ejército.',
  },
  {
    id: 'recruitment', target: ['.dock-nav [data-action="army"]'], title: 'Forma tus tropas', icon: 'barracks',
    text: 'Recluta en Ejército: el Cuartel da infantería, las Cuadras caballería y la Herrería equipo.',
  },
  {
    id: 'queues', title: 'Consulta las colas', target: ['.queue-bar'], icon: 'hourglass',
    text: 'Con obras, tropas o estudios en marcha, verás sobre los turnos cuánto falta. Tócalo para reordenar o cancelar.',
  },
  {
    id: 'reports', title: 'Abre tus informes', target: ['.report-fab'], icon: 'reportBattle',
    text: 'El botón de Informes reúne combates, obras y comercio. El número indica los que no has leído.',
  },
  {
    id: 'battery', title: 'Ahorra batería', target: ['.settings-button'], icon: 'settings',
    text: 'En Ajustes, el modo ahorro reduce la resolución y las animaciones.',
  },
  {
    id: 'objective', target: ['.objective'], title: 'Tu objetivo',
    text: 'Mantén Roma hasta el 476 d. C. y suma puntos con territorios, población, cultura y gloria. Esta barra dice qué hacer ahora.',
  },
]

/** Consejo de primera visita de cada página registrada (se muestra una sola vez). */
export const tipText: Record<string, string> = {
  academy: 'Invierte puntos de investigación de la Academia para desbloquear edificios, tropas y tácticas.',
  senate: 'En el Senado se debaten las leyes y se mide el peso de cada facción. Cada decisión tiene un coste de influencia y deja huella en Roma.',
  diplomacy: 'Aquí tratas con otros pueblos: tratados, alianzas y embajadas. Una buena relación te ahorra guerras.',
  trade: 'Compra y vende mercancías por rutas comerciales. Es la forma de conseguir lo que tus campos no producen.',
  provinces: 'Los territorios conquistados se gobiernan desde aquí. Si descuidas una ciudad sometida, puede rebelarse.',
  heroes: 'Los héroes de Roma te ayudan como cónsules o como generales. Reclútalos y mejóralos con el tiempo.',
  army: 'Tu milicia defiende Roma. Recluta tropas nuevas (cuestan recursos y mantenimiento) y reúnelas en ejércitos con un general.',
  map: 'El mapa muestra a Roma y sus vecinos. Toca una región para ver sus datos. Selecciona tu ejército para trazar una marcha y consultar cuándo llegará.',
  battle: 'Antes de luchar eliges una táctica. Cada una rinde mejor frente a una forma de combatir del enemigo, así que fíjate en cómo plantea la batalla.',
}
