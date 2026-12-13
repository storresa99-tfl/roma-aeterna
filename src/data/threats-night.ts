import type { EventDef, EventOption } from './events'
import type { EventCopy } from './text-world'

const choices = (options: EventOption[]) => options
// Fuentes en docs/REVISIO-HISTORICA-REFINAR.md. Los avisos se anticipan un turno por diseño.
export const nightThreats: EventDef[] = [
  { id: 'scouts-brennus', kind: 'historic', year: -391, tag: 'threat', when: { free: ['cisalpina'] }, auto: {}, options: [] },
  { id: 'scouts-pyrrhus', kind: 'historic', year: -281, tag: 'threat', when: { free: ['tarentum'] }, auto: {}, options: [] },
  { id: 'scouts-hannibal', kind: 'historic', year: -219, tag: 'threat', auto: {}, options: [] },
  { id: 'scouts-cimbri', kind: 'historic', year: -114, tag: 'threat', auto: {}, options: [] },
  { id: 'scouts-spartacus', kind: 'historic', year: -74, tag: 'threat', auto: {}, options: [] },
  { id: 'scouts-marcomanni', kind: 'historic', year: 165, tag: 'threat', auto: {}, options: [] },
  { id: 'danube-offensive', kind: 'historic', year: 166, tag: 'threat', options: choices([
    { id: 'reinforce', effects: { stock: { iron: -20, wheat: -42 }, mods: [{ mods: { defense: 0.1 }, years: 10 }], spawn: [{ faction: 'germans', name: 'Hueste marcomana', strength: 420, at: 'pannonia' }] } },
    { id: 'withdraw', effects: { happiness: -4, influence: -3, spawn: [{ faction: 'germans', name: 'Hueste marcomana', strength: 520, at: 'pannonia' }] } },
  ]) },
  { id: 'scouts-third-century', kind: 'historic', year: 267, tag: 'threat', auto: {}, options: [] },
  { id: 'two-frontiers', kind: 'historic', year: 268, tag: 'threat', options: choices([
    { id: 'danube', effects: { stock: { coins: -90 }, spawn: [{ faction: 'goths', name: 'Hueste goda', at: 'thracia', strength: 430 }, { faction: 'alamanni', name: 'Hueste alamana', at: 'raetia', strength: 320 }], mods: [{ mods: { defense: 0.08 }, years: 8 }] } },
    { id: 'italy', effects: { happiness: -3, spawn: [{ faction: 'goths', name: 'Hueste goda', at: 'thracia', strength: 350 }, { faction: 'alamanni', name: 'Hueste alamana', at: 'raetia', strength: 410 }], mods: [{ mods: { cityDefense: 0.12 }, years: 8 }] } },
  ]) },
  { id: 'scouts-alaric', kind: 'historic', year: 409, tag: 'threat', auto: {}, options: [] },
  { id: 'scouts-attila', kind: 'historic', year: 450, tag: 'threat', auto: {}, options: [] },
]
export const nightThreatCopy: Record<string, EventCopy> = {
  'scouts-brennus': { title: 'Aviso de los exploradores galos', text: 'Una hueste dirigida por Breno baja hacia Italia. Las vías del norte quedan vigiladas.' },
  'scouts-pyrrhus': { title: 'Naves frente a Tarento', text: 'Tarento ha pedido ayuda a Pirro. Los vigías cuentan naves y divisaron elefantes al otro lado del mar.' },
  'scouts-hannibal': { title: 'Informes de los Alpes', text: 'Los puestos de montaña avisan de los preparativos de Aníbal. Roma tiene un turno para reorganizar sus fuerzas.' },
  'scouts-cimbri': { title: 'Carros al norte', text: 'Mercaderes y refugiados advierten de la llegada de cimbrios y teutones.' },
  'scouts-spartacus': { title: 'Fugitivos de Capua', text: 'Corre el rumor de una huida en la escuela de gladiadores. Los magistrados piden vigilar las rutas de Campania.' },
  'scouts-marcomanni': { title: 'Mensajero del Danubio', text: 'Los puestos romanos avisan de que se concentran guerreros marcomanos al otro lado del río.' },
  'danube-offensive': { title: 'La ofensiva marcomana', text: 'Una hueste avanza por Panonia. Las guarniciones piden trigo y refuerzos.',
    options: { reinforce: ['Abastecer el frente', 'Refuerza la defensa frente a la hueste que parte de Panonia.'], withdraw: ['Abandonar los puestos', 'La hueste parte con más fuerza. Baja la felicidad y la influencia.'] } },
  'scouts-third-century': { title: 'Dos fronteras en peligro', text: 'Los informes anuncian incursiones en Tracia y Recia. El mando pide decidir qué frente reforzar.' },
  'two-frontiers': { title: 'Godos y alamanes', text: 'Este escenario reúne en un turno las amenazas de varios años. ¿Dónde concentrarás las legiones?',
    options: { danube: ['Reforzar el Danubio', 'Paga refuerzos y mejora la defensa general.'], italy: ['Cerrar los pasos de Italia', 'Mejora la defensa de Roma a costa del orden en la capital.'] } },
  'scouts-alaric': { title: 'Alarico se acerca', text: 'Los caminos del Lacio se llenan de refugiados. La siguiente decisión afectará a las puertas de Roma.' },
  'scouts-attila': { title: 'Jinetes al oeste', text: 'Los espías advierten de que Atila prepara una campaña en la Galia.' },
}
