// Textos del ejército, la flota y el combate (todo en castellano). Sin citas inventadas de autores antiguos.
import type { Stance, Terrain, UnitCategory } from '../game/contracts'
import type { OutcomeId, TacticFit, TacticId, TacticLock } from './tactics'

export const unitText: Record<string, [name: string, description: string]> = {
  servianLevy: ['Leva censitaria', 'Infantes ciudadanos con equipo más ligero que la falange.'],
  hastati: ['Hastados', 'Primera línea del manípulo, armada con jabalinas y espada.'],
  principes: ['Príncipes', 'Segunda línea con mejor protección y disciplina.'],
  triarii: ['Triarios', 'Veteranos con lanza que sostienen la última línea.'],
  socii: ['Aliados itálicos', 'Contingente de los pueblos aliados de Italia.'],
  balearicSlingers: ['Honderos baleares', 'Tiradores capaces de hostigar desde una ladera.'],
  auxiliaryCohort: ['Cohorte auxiliar', 'Infantería del Principado reclutada fuera de las legiones.'],
  clibanarius: ['Clibanarios', 'Jinetes pesados cubiertos de armadura.'],
  bireme: ['Birreme', 'Nave ligera de dos órdenes de remos.'],
  phalangites: ['Falangitas', 'Infantes helenísticos con picas largas.'],
  warElephants: ['Elefantes de guerra', 'Quiebran las líneas abiertas pero sufren en terreno cerrado.'],
  britishChariots: ['Carros britanos', 'Vehículos rápidos para hostigar y llevar guerreros al combate.'],
  parthianCataphracts: ['Catafractos partos', 'Caballería pesada con lanza y protección para jinete y caballo.'],
  parthianArchers: ['Arqueros partos a caballo', 'Jinetes que disparan mientras se retiran.'],
  gallicWarband: ['Guerreros galos', 'Infantería de choque con espadas y escudos largos.'],
  germanFramea: ['Lanceros de framea', 'Guerreros germánicos con lanza corta y escudo.'],
  hunnicArchers: ['Arqueros hunos', 'Escuadrones montados de arquería rápida.'],
  scythedChariots: ['Carros falcados', 'Carros pesados para abrir el frente.'],
  punicInfantry: ['Infantería púnica', 'Formación cartaginesa de lanzas y grandes escudos.'],
  numidianHorsemen: ['Jinetes númidas', 'Caballería ligera con jabalinas.'],
  dacianFalx: ['Portadores de falx', 'Infantes dacios con cuchilla curva de dos manos.'],
  iberianScutarii: ['Escutarios íberos', 'Infantería peninsular con escudo largo.'],
  sassanidClibanarii: ['Clibanarios sasánidas', 'Caballería acorazada de las fuerzas sasánidas.'],
  gothicSpears: ['Lanceros godos', 'Infantes con lanzas y escudos redondos.'],
  curiaWarrior: ['Guerreros de las curias', 'Ciudadanos armados que acuden a la llamada de cada curia.'],
  celeres: ['Jinetes céleres', 'La escolta montada del rey: pocos, rápidos y caros.'],
  slinger: ['Honderos', 'Pastores con honda: baratos y letales de lejos.'],
  phalanxServian: ['Falange serviana', 'Hoplitas organizados por riqueza según el censo de Servio Tulio.'],
  manipularLegion: ['Legión manipular', 'Hastados, príncipes y triarios en líneas que se relevan.'],
  equites: ['Équites', 'Caballería de los ciudadanos más acomodados.'],
  velites: ['Vélites', 'Tiradores ligeros que hostigan antes del choque.'],
  ram: ['Ariete', 'Máquina para derribar puertas y murallas.'],
  veteranManiple: ['Legión manipular veterana', 'Soldados curtidos en las campañas del sur.'],
  numidianCavalry: ['Jinetes númidas aliados', 'Caballería ligera aportada por una alianza.'],
  cretanArchers: ['Arqueros cretenses', 'Mercenarios de largo alcance.'],
  ballista: ['Balista', 'Lanza piedras y saetas pesadas contra filas y muros.'],
  siegeTower: ['Torre de asedio', 'Plataforma móvil para asaltar las murallas.'],
  cohortLegionary: ['Legionarios de cohorte', 'La legión reformada por Mario: cohortes de soldados profesionales.'],
  gallicAuxCavalry: ['Caballería auxiliar gala', 'Jinetes reclutados entre los pueblos galos.'],
  sagittarii: ['Sagitarios', 'Arqueros organizados en unidades regulares.'],
  scorpion: ['Escorpión', 'Ballesta de torsión precisa y de gran alcance.'],
  onager: ['Onagro', 'Catapulta de torsión que arroja grandes proyectiles.'],
  imperialLegionary: ['Legionarios imperiales', 'El núcleo profesional del ejército del Principado.'],
  praetorian: ['Pretorianos', 'La guardia del emperador: bien pagada y temible.'],
  alaeAuxiliary: ['Alas auxiliares', 'Caballería provincial en unidades regulares.'],
  syrianArcher: ['Arqueros auxiliares sirios', 'Arqueros compuestos reclutados en Oriente.'],
  vexillation: ['Vexilaciones legionarias', 'Destacamentos de legión que se mueven donde hace falta.'],
  mobileCavalry: ['Caballería móvil', 'Reserva montada que acude a cada frente.'],
  horseArcher: ['Arqueros a caballo', 'Tiradores montados al estilo oriental.'],
  comitatensis: ['Comitatenses', 'El ejército de campaña del Bajo Imperio.'],
  limitaneus: ['Limitanei', 'Tropas fronterizas, más baratas y defensivas.'],
  cataphract: ['Catafractos', 'Jinetes con armadura completa, también llamados clibanarios.'],
  lateArcher: ['Arqueros del Bajo Imperio', 'Arqueros reclutados para el ejército de campaña.'],
  foederati: ['Foederati', 'Guerreros federados bajo mando propio: fuertes pero poco disciplinados.'],
  trireme: ['Trirreme', 'Galera ágil de tres filas de remos.'],
  quinquereme: ['Quinquerreme', 'Nave pesada con corvus, una pasarela para el abordaje.'],
  liburna: ['Liburna', 'Nave ligera y rápida, de origen ilirio.'],
}
export const categoryText: Record<UnitCategory, string> = {
  infantry: 'Infantería', cavalry: 'Caballería', ranged: 'Distancia', siege: 'Asedio', naval: 'Naval',
}
export const stanceText: Record<Stance, [name: string, description: string]> = {
  charge: ['Carga', 'Se lanza al choque frontal sin esperar.'],
  ambush: ['Emboscada', 'Espera oculto y golpea por sorpresa.'],
  phalanx: ['Falange', 'Cierra filas y avanza como un muro de lanzas.'],
}
export const navalStanceText: Record<Stance, [name: string, description: string]> = {
  charge: ['Embestida', 'Las naves se lanzan al espolonazo.'],
  ambush: ['Maniobra', 'Las naves buscan los flancos y las popas.'],
  phalanx: ['Línea cerrada', 'Las naves forman una línea compacta.'],
}
export const tacticText: Record<TacticId, [name: string, description: string]> = {
  testudo: ['Testudo (línea firme)', 'Escudos cerrados: aguanta cargas, pero sufre ante emboscadas.'],
  triplexAcies: ['Triplex acies (reserva)', 'Tres líneas que se relevan: desbarata emboscadas, pero choca con la falange.'],
  cavalryFlank: ['Flanqueo de caballería', 'Rodea la falange, pero una carga te arrolla.'],
  feignedRetreat: ['Retirada fingida', 'Atrae la carga enemiga y la castiga. Neutral con las demás posturas.'],
  starvationSiege: ['Asedio por hambre', 'No se lucha: se cierra el cerco. Cuesta años, pero apenas hay bajas.'],
  nightAssault: ['Asalto nocturno', 'Bonus fijo, pero con riesgo de que la noche se vuelva contra ti.'],
  encirclement: ['Encerramiento', 'Cannas a la inversa: exige superioridad de caballería y vale contra todo.'],
  ram: ['Embestida', 'Los espolones rompen líneas cerradas, pero las maniobras los esquivan.'],
  boarding: ['Abordaje', 'Convierte el mar en tierra: con corvus, aún más. Débil ante embestidas.'],
  maneuver: ['Maniobra', 'Esquiva embestidas, pero no rompe una línea cerrada.'],
}
export const terrainText: Record<Terrain, string> = {
  plain: 'Llanura', hills: 'Colinas', forest: 'Bosque', mountain: 'Montaña', river: 'Río', city: 'Ciudad', coast: 'Costa', desert: 'Desierto',
}
export const fitText: Record<TacticFit, string> = { good: 'Acierto', neutral: 'Sin ventaja', bad: 'Error' }
export const outcomeText: Record<OutcomeId, [title: string, subtitle: string]> = {
  crushing: ['Victoria aplastante', 'El enemigo ha sido barrido del campo.'],
  victory: ['Victoria', 'El campo es nuestro, a un precio asumible.'],
  defeat: ['Derrota', 'Hay que retirarse y reorganizar las filas.'],
  disaster: ['Desastre', 'El ejército está deshecho.'],
}
export const orderText: Record<string, string> = { stay: 'En guarnición', march: 'En marcha', siege: 'En asedio', patrol: 'De patrulla' }
export const lockText: Record<TacticLock, string> = {
  unlock: 'Requiere tecnología o talento', era: 'Aún no disponible en esta época', cavalry: 'Requiere superioridad de caballería',
  walls: 'Solo contra ciudades amuralladas', forces: 'No hay fuerzas adecuadas', noCavalry: 'Necesitas caballería propia',
}
export const errorText: Record<string, string> = {
  unknown: 'Unidad desconocida', count: 'Cantidad no válida', building: 'Falta el edificio necesario', tech: 'Falta la tecnología necesaria',
  era: 'Aún no disponible en esta época', stock: 'No hay recursos suficientes', people: 'No hay habitantes libres suficientes',
  units: 'No hay tantas unidades disponibles', naval: 'Una flota solo admite naves', land: 'Un ejército no admite naves',
  size: 'Supera el tamaño máximo para este general', notFound: 'No se encuentra ese ejército', general: 'Ese general ya manda otro ejército',
  location: 'Deben estar en la misma región', noUpgrade: 'No hay mejora para esta unidad', busy: 'Ese ejército está en campaña', trainingFull: 'La cola de este edificio está llena.',
}

export const armyUi = {
  militia: 'Milicia de Roma', militiaWarriors: 'Guerreros de las curias', militiaCavalry: 'Jinetes céleres', militiaGarrison: 'Guardia de la ciudad',
  militiaNote: 'Las tropas con que nace Roma. Defienden la ciudad y cuentan en tu fuerza total.',
  title: 'Ejército', recruit: 'Reclutar', fleet: 'Flota', garrison: 'Guarnición de Roma', armies: 'Ejércitos', fleets: 'Flotas',
  queue: 'En entrenamiento', noUnits: 'No hay unidades.', noArmies: 'Aún no hay ejércitos formados.', noFleets: 'Aún no hay flotas.',
  upkeep: 'Mantenimiento anual', power: 'Fuerza', people: 'Población ocupada', total: 'Total', years: (n: number) => n === 1 ? '1 año' : `${n} años`,
  morale: 'Moral', general: 'General', noGeneral: 'Sin general (−20 %)', assign: 'Asignar general', location: 'Ubicación',
  size: 'Tamaño', max: 'máx.', form: 'Formar ejército', formFleet: 'Formar flota', dissolve: 'Disolver', merge: 'Fusionar con',
  split: 'Dividir', disband: 'Licenciar', retrain: 'Reentrenar', train: 'Reclutar', trainTo: 'Se entrena en', orders: 'Órdenes',
  select: 'Seleccionar', back: 'Volver', army: 'Ejército', newArmyName: (n: number) => `Ejército ${n}`, newFleetName: (n: number) => `Flota ${n}`,
  attack: 'Ataque', defense: 'Defensa', life: 'Vida', cost: 'Coste', needs: 'Requiere', level: 'nivel', locked: 'Bloqueado',
  more: 'Aumentar', less: 'Reducir', none: 'Ninguno', cohesion: 'Moral', trained: (n: number, name: string) => `${n} × ${name}`,
  moraleBands: ['Motín inminente', 'Descontenta', 'Firme', 'Entusiasta'] as const,
  chronicle: {
    trained: (n: number, name: string) => `Termina el entrenamiento: ${n} × ${name} se suman a la guarnición de Roma.`,
    unpaid: (pct: number) => `La paga no llega completa (se cubre el ${pct} %) y la tropa lo nota.`,
    mutiny: (name: string, lost: number) => `Motín en «${name}»: ${lost} soldados desertan y la disciplina queda quebrada.`,
    oversize: (name: string) => `«${name}» excede lo que su general puede mandar y se resiente la disciplina.`,
    empty: (name: string) => `«${name}» se ha quedado sin tropas y se disuelve.`,
  },
}

export const battleUi = {
  scoutTitle: 'Informe de exploradores', tacticTitle: 'Elige la táctica', resultTitle: 'Resultado',
  strength: 'Fuerza enemiga estimada', margin: 'margen de error', composition: 'Composición', probableStance: 'Postura probable',
  terrain: 'Terreno', walls: 'Muralla', yours: 'Tu ejército', enemy: 'Enemigo', next: 'Elegir táctica', confirm: 'Dar la orden',
  retreat: 'Retirarse', back: 'Volver al informe', close: 'Cerrar', good: 'Buena contra', bad: 'Mala contra', neutral: 'Neutra con las demás',
  locked: 'Bloqueada', losses: 'Bajas propias', enemyLosses: 'Bajas enemigas', loot: 'Botín', xp: 'Experiencia del general',
  moraleChange: 'Moral del ejército', ratio: 'Cociente de fuerzas', years: (n: number) => n === 1 ? 'Dura 1 año' : `Dura ${n} años`,
  fate: { safe: '', dead: 'El general ha caído en combate.', captured: 'El general ha sido capturado.' } as Record<string, string>,
  breakdown: 'Desglose', triangle: 'Triángulo de tropas', tactic: 'Táctica', generalMod: 'General', moraleMod: 'Moral',
  terrainMod: 'Terreno', siegeMod: 'Muralla', luck: 'Azar', mult: (n: number) => `×${n.toFixed(2).replace('.', ',')}`,
  naval: 'Combate naval', defending: 'Defiendes', attacking: 'Atacas', riskFailed: 'El riesgo se ha cumplido.',
  none: 'Ninguna', all: 'todas', troops: 'Efectivos', power: 'Fuerza', morale: 'Moral', general: 'General', noGeneral: 'sin general (−20 %)',
  probability: (pct: number) => `${pct} %`, about: (n: number) => `≈ ${n}`,
}

/** Primera frase de la crónica según táctica y acierto: [bueno, neutro, malo]. */
const opening: Record<TacticId, [string, string, string]> = {
  testudo: [
    'Las legiones cerraron escudos en testudo y la carga enemiga se estrelló contra un muro que no cedía.',
    'Los escudos se alzaron en testudo y la línea aguantó el choque sin perder terreno.',
    'El testudo quedó inmóvil mientras los golpes llegaban desde los flancos: la emboscada halló huecos entre los escudos.',
  ],
  triplexAcies: [
    'Hastados, príncipes y triarios se relevaron a su tiempo y la reserva frenó la emboscada antes de que cerrase.',
    'La triple línea fue relevándose por turnos, sin que ningún bando lograse una ventaja clara.',
    'La triple línea se enredó contra la falange cerrada: las filas de atrás no encontraron hueco por donde entrar.',
  ],
  cavalryFlank: [
    'La caballería rodeó el flanco y cayó sobre la retaguardia de la falange.',
    'Los jinetes hostigaron los flancos, pero el enemigo supo cerrar filas a tiempo.',
    'Los jinetes se lanzaron contra una carga en pleno avance y fueron arrollados antes de poder rodear.',
  ],
  feignedRetreat: [
    'Una retirada fingida atrajo la carga enemiga hasta el terreno elegido, y allí se dio la vuelta contra ella.',
    'Las tropas retrocedieron en orden para recomponer la línea; el enemigo no mordió el anzuelo.',
    'La retirada fingida pareció una huida de verdad y la línea se rompió.',
  ],
  starvationSiege: [
    'Se cerró el cerco y se dejó trabajar al hambre: los defensores fueron cediendo mes tras mes.',
    'Se cerró el cerco y se dejó trabajar al hambre: los defensores fueron cediendo mes tras mes.',
    'Los defensores hicieron una salida y deshicieron el cerco.',
  ],
  nightAssault: [
    'La columna avanzó de noche, en silencio, y cayó sobre el campamento antes del amanecer.',
    'La columna avanzó de noche, en silencio, y cayó sobre el campamento antes del amanecer.',
    'El asalto nocturno se desorientó en la oscuridad y hubo hombres que lucharon contra sus propias filas.',
  ],
  encirclement: [
    'Las alas de caballería se cerraron como una tenaza y el enemigo quedó cercado por los cuatro costados.',
    'Las alas de caballería se cerraron como una tenaza y el enemigo quedó cercado por los cuatro costados.',
    'Las alas de caballería llegaron tarde y el cerco quedó abierto.',
  ],
  ram: [
    'Los espolones de bronce abrieron brechas en la línea cerrada y las naves enemigas quedaron a la deriva.',
    'Las naves chocaron de frente, proa contra proa, con un resultado incierto.',
    'Desbordadas por maniobras rápidas, las naves no lograron alinear el espolón.',
  ],
  boarding: [
    'Los corvus cayeron sobre las cubiertas y el mar se volvió campo de infantería.',
    'Las pasarelas de abordaje cayeron sobre las cubiertas y el combate se decidió cuerpo a cuerpo.',
    'Las naves fueron embestidas antes de poder lanzar las pasarelas de abordaje.',
  ],
  maneuver: [
    'Maniobras rápidas esquivaron las embestidas y las naves tomaron al enemigo por el costado.',
    'Las naves se perseguían sin llegar a trabar combate decisivo.',
    'La línea cerrada enemiga no dejó huecos y las maniobras se estrellaron contra ella.',
  ],
}
const closing: Record<OutcomeId, [string, string]> = {
  crushing: ['El enemigo se deshizo en una huida desordenada y el campo quedó cubierto de armas abandonadas.', 'Apenas quedó resistencia: el enemigo ya no podrá reunir fuerzas durante años.'],
  victory: ['Tras un duro choque, el enemigo cedió el campo y se retiró.', 'La victoria costó sangre, pero el enemigo abandonó la posición.'],
  defeat: ['La línea se quebró y hubo que retirarse en orden, dejando atrás muertos y heridos.', 'No se pudo mantener el campo: el ejército se retira a reorganizarse.'],
  disaster: ['La retirada se convirtió en desbandada y el ejército quedó casi destruido.', 'Fue un día negro: pocos volverán a casa.'],
}
const terrainNote: Partial<Record<Terrain, string>> = {
  forest: 'El bosque estrechó el combate.', mountain: 'La montaña dificultó cada maniobra.', river: 'El río condicionó el avance.',
  hills: 'Las colinas dieron ventaja a quien las ocupaba.', desert: 'El calor y la sed pesaron sobre las tropas.',
}
export const chronicleLine = (tactic: TacticId, fit: TacticFit, outcome: OutcomeId, terrain: Terrain, variant: number, riskFailed = false) => {
  const first = riskFailed ? opening[tactic][2] : opening[tactic][fit === 'good' ? 0 : fit === 'neutral' ? 1 : 2]
  const note = terrainNote[terrain]
  return `${first} ${closing[outcome][variant % 2 === 0 ? 0 : 1]}${note ? ` ${note}` : ''}`
}
export const siegeChronicle = (years: number) =>
  `Tras ${years === 1 ? 'un año' : `${years} años`} de cerco, el hambre obligó a la ciudad a rendirse sin combate abierto.`

/** Textos de la integración del ejército y la batalla en el motor (páginas `army` y `battle`). */
export const systemUi = {
  battleTitle: 'Batalla', noBattle: 'No hay ninguna batalla pendiente.', noTroops: 'No tienes tropas para librar esta batalla.',
  enemyDefault: 'Enemigo', enemyFleet: 'Flota enemiga', garrisonName: 'Guarnición de Roma', closeBattle: 'Cerrar',
  toastLoot: (loot: string) => `Botín: ${loot}`,
}

export const routText = (rout: import('../game/combat').Rout) =>
  `Desbandada ${rout.side === 'own' ? 'romana' : 'enemiga'} · ${unitText[rout.unit]?.[0] ?? 'Tropa'}: huyen ${rout.fled}${rout.chased ? `, caen ${rout.chased} en la persecución` : ''}.`
