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
  { id: 'build', target: ['.dock-nav [data-action="catalog"]'], title: 'Tu primer año', text: 'En Construir, busca Cantera y pulsa Construir. Necesitas piedra para las próximas obras.' },
  { id: 'resources', target: ['.resources'], title: 'Revisa tus reservas', text: 'De izquierda a derecha verás trigo, madera, piedra, hierro, denarios y felicidad. Toca cada cifra para ver su origen.' },
  { id: 'queues', target: ['.year-info'], title: 'El año de un vistazo', text: 'Aquí verás avisos, plazos y el saldo previsto de trigo y denarios. Toca el resumen para actuar.' },
  { id: 'turns', target: ['.end-turn'], title: 'Cierra el año', text: 'Con la cantera en marcha, pulsa Año siguiente. Lee las noticias y resuelve las decisiones pendientes.' },
  { id: 'upgrade', target: ['.dock-nav [data-action="catalog"]'], title: 'Mejora tus edificios', text: 'En Construir, busca la fila de la Cantera. Si no puedes mejorarla, mira el requisito en rojo. El Foro limita su nivel.' },
  { id: 'taxes', target: ['.resource[data-value="happiness"]'], title: 'Vigila la felicidad', text: 'Toca la felicidad para ver qué la reduce. Unos impuestos altos pueden causar revueltas.' },
  { id: 'war', target: ['.dock-nav [data-action="map"]'], title: 'Mira alrededor', text: 'Abre el Mapa y toca una región vecina de Roma. Verás quién la controla y su defensa estimada.' },
  { id: 'recruitment', target: ['.dock-nav [data-action="army"]'], title: 'Defiende Roma', text: 'Recluta en Ejército cuando tengas cuartel. Reserva trigo y denarios para mantener a las tropas.' },
  { id: 'council', target: ['.dock-nav [data-action="more"]'], title: 'Consejo de Roma', text: 'En Más, abre el Consejo de Roma. Te guía hacia los asuntos pendientes y te avisa de las nuevas opciones.' },
  { id: 'more', target: ['.dock-nav [data-action="more"]'], title: 'Vuelve a consultar la guía', text: 'En Más → Cómo se juega puedes repetir este tutorial y consultar las reglas.' },
  { id: 'objective', target: ['.objective'], title: 'Tu objetivo', text: 'Sigue el objetivo de la cabecera. La partida completa acaba en el 476 d. C. Las campañas cortas tienen su propio plazo.' },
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
