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
    text: 'Soy Rómulo. Vas a guiar a Roma desde su fundación, en el 753 a. C. Cada turno es un año: tú decides y el tiempo avanza.',
  },
  {
    id: 'resources', target: ['.resources'], title: 'Tus recursos',
    text: 'Trigo, madera, piedra, hierro y denarios, más la felicidad del pueblo. El número pequeño de debajo es lo que ganas o pierdes cada año.',
  },
  {
    id: 'upkeep', target: ['.resource[data-value="coins"]', '.resource[data-value="wheat"]'], title: 'Producción y mantenimiento',
    text: 'Cada edificio y cada soldado cuestan denarios y trigo todos los años. Toca un recurso para abrir su desglose: producción, mantenimiento y previsión del año.',
  },
  {
    id: 'build', target: ['.dock-nav [data-action="catalog"]'], title: 'Construir',
    text: 'Empieza con una cantera desde Construir. Toca un edificio en el paisaje o en Ciudad para abrir su ficha y mejorarlo. El Foro limita el nivel y las copias.',
  },
  {
    id: 'taxes', target: ['.dock-nav [data-action="overview"]', '.resource[data-value="happiness"]'], title: 'Impuestos y felicidad',
    text: 'Abre Ciudad y toca Impuestos: cuanto más cobras, más recaudas, pero más se enfada la plebe. Una felicidad baja reduce la producción y puede provocar una revuelta.',
  },
  {
    id: 'turns', target: ['.dock-turns'], title: 'Año siguiente o Avanzar',
    text: '«Año siguiente» avanza un solo año. «Avanzar ▸▸» encadena varios y se detiene ante decisiones, peligros o al alcanzar el límite previsto. Tras cada año, el Diario te cuenta qué ha ocurrido.',
  },
  {
    id: 'war', target: ['.dock-nav [data-action="map"]', '.dock-nav [data-action="army"]'], title: 'Ejército y Mapa',
    text: 'La milicia de Roma defiende la ciudad, y en Ejército puedes reclutar más tropas. En el Mapa eliges la región y el ejército que atacará. La conquista da botín, gloria y un nuevo territorio.',
  },
  {
    id: 'more', target: ['.dock-nav [data-action="more"]'], title: 'Más secciones', icon: 'more',
    text: 'Consulta las reglas o repite este tutorial en Más → Cómo se juega. Construye los edificios para abrir sus secciones.',
  },
  {
    id: 'unlock-learning', title: 'Investiga y legisla', icon: 'academy',
    text: 'Construye la Academia para investigar. La Curia abre el Senado, donde votas leyes y aceptas misiones.',
  },
  {
    id: 'unlock-trade', title: 'Abre nuevas rutas', icon: 'market',
    text: 'El Mercado permite comprar y vender. Construye un Puerto para abrir rutas marítimas y reclutar barcos.',
  },
  {
    id: 'unlock-heroes', title: 'Pon un general al mando', icon: 'statue',
    text: 'La Estatua del héroe permite gastar Gloria en héroes. Asigna un general en Ejército para dirigir tus tropas.',
  },
  {
    id: 'recruitment', title: 'Forma tus tropas', icon: 'barracks',
    text: 'Recluta en el Cuartel y las Cuadras. La Herrería equipa a tus tropas y prepara máquinas de asedio.',
  },
  {
    id: 'queues', title: 'Consulta las colas', target: ['.queue-bar'], icon: 'hourglass',
    text: 'Toca la barra sobre los turnos para ver plazos y costes. Reordena obras en espera o cancélalas para recuperar el 80 %.',
  },
  {
    id: 'reports', title: 'Abre tus informes', target: ['.report-fab'], icon: 'reportBattle',
    text: 'El botón flotante de Informes reúne combates, obras y comercio. Ábrelo para leer cada informe y volver a su sección.',
  },
  {
    id: 'battery', title: 'Ahorra batería', target: ['.settings-button'], icon: 'settings',
    text: 'Activa el modo de ahorro en Ajustes para reducir la resolución de la ciudad y limitar la animación.',
  },
  {
    id: 'objective', target: ['.objective'], title: 'Tu objetivo',
    text: 'Mantén Roma con vida hasta el 476 d. C. y mejora tu puntuación con territorios, población, cultura, gloria y felicidad. Las épocas cambian con el calendario. La barra señala qué hacer ahora y cuándo vence cada misión.',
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
