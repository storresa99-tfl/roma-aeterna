import type { Era } from '../game/contracts'
import type { Effects, EventDef, EventOption } from './events'
import type { EventCopy } from './text-world'

type Choice = [id: string, label: string, detail: string, effects: Effects, followup?: EventOption['followup']]
type Entry = { event: EventDef; copy: EventCopy; followupOnly: boolean }
function entry(id: string, era: Era, tag: string, title: string, text: string, options: Choice[], mode?: number | 'followup'): Entry {
  const historical = typeof mode === 'number'
  return {
    event: {
      id, kind: historical ? 'historic' : 'random', tag, year: historical ? mode : 0,
      ...(!historical ? { when: { minEra: era, maxEra: era }, weight: 1 } : {}),
      options: options.map(([key, , , effects, followup]) => ({ id: key, effects, followup })),
    },
    copy: { title, text, options: Object.fromEntries(options.map(([key, label, detail]) => [key, [label, detail]])) },
    followupOnly: mode === 'followup',
  }
}
const timed = (mods: NonNullable<Effects['mods']>[number]['mods'], years: number): Effects => ({ mods: [{ mods, years }] })
const then = (id: string, years: number) => ({ id, years })

// Fuentes y ventanas de juego en docs/REVISIO-HISTORICA-REFINAR.md. El resto son situaciones ficticias, fechadas por la partida.
export const nightEntries: readonly Entry[] = [
  entry('potters-kiln', 0, 'work', 'El horno de los alfareros', 'Los alfareros quieren cocer en común lejos de las viviendas.', [
    ['fund', 'Levantar un horno', 'Una inversión reduce el mantenimiento de los talleres.', { stock: { wood: -18, coins: -12 }, ...timed({ upkeep: -0.07 }, 6) }, then('potters-water', 3)],
    ['open', 'Mantener los hornos dispersos', 'Los talleres pierden tiempo; baja la felicidad.', { happiness: -2 }],
  ]),
  entry('potters-water', 0, 'work', 'Agua para el horno', 'El horno común agota el agua del pozo en los días de cocción.', [
    ['well', 'Abrir un segundo pozo', 'Los vecinos recuperan el acceso al agua.', { stock: { stone: -15 }, happiness: 4, ...timed({ growth: 0.04 }, 7) }],
    ['hours', 'Repartir los turnos', 'Los artesanos ceden horas de producción.', { happiness: 1, ...timed({ 'production.wood': -0.04 }, 4) }],
  ], 'followup'),
  entry('seed-flood', 0, 'weather', 'Semilla bajo el barro', 'Una avenida se lleva la semilla de los huertos bajos.', [
    ['seed', 'Repartir la reserva', 'Consume trigo y protege la cosecha siguiente.', { stock: { wheat: -22 }, ...timed({ 'production.wheat': 0.08 }, 4) }],
    ['buy', 'Esperar a los mercaderes', 'El trigo se encarece durante dos años.', { happiness: -3, prices: { wheat: { pct: 0.14, years: 2 } } }],
  ]),
  entry('night-oracle', 0, 'omen', 'El sueño del guardián', 'Un guardián del recinto sagrado asegura haber visto a Roma rodeada de humo.', [
    ['ritual', 'Celebrar un rito público', 'El gasto calma a los vecinos.', { stock: { coins: -12 }, happiness: 3 }],
    ['work', 'Revisar braseros y hogares', 'Cede madera, reduce costes por daños.', { stock: { wood: -10 }, ...timed({ upkeep: -0.05 }, 4) }],
  ]),
  entry('ancient-shrine', 0, 'religion', 'El recinto del Capitolio', 'En la Roma del siglo VI a. C. se levanta el templo de Júpiter. En esta escena, los sacerdotes piden una ofrenda.', [
    ['offer', 'Costear la ofrenda', 'La ceremonia gana el favor del pueblo.', { stock: { stone: -14, coins: -18 }, happiness: 5 }],
    ['defer', 'Posponer la ceremonia', 'Se conserva la reserva, con una pérdida de influencia.', { influence: -1 }],
  ], -520),
  entry('weighing-stones', 1, 'trade', 'Pesas del mercado', 'Los compradores acusan a varios puestos de usar pesas falsas.', [
    ['standards', 'Encargar pesas públicas', 'Mejora los intercambios si Roma vigila las balanzas.', { stock: { iron: -15, coins: -10 }, ...timed({ tradeIncome: 0.08 }, 6) }, then('weighing-visits', 3)],
    ['fines', 'Imponer multas', 'Entra dinero y se resiente la actividad comercial.', { stock: { coins: 20 }, ...timed({ tradeIncome: -0.07 }, 4) }],
  ]),
  entry('weighing-visits', 1, 'trade', 'La visita del inspector', 'Algunos puestos que pagaron las pesas vuelven a falsear la medida.', [
    ['renew', 'Inspeccionar cada feria', 'La vigilancia refuerza el comercio.', { stock: { coins: -16 }, happiness: 2, ...timed({ tradeIncome: 0.10 }, 7) }],
    ['withdraw', 'Ceder a los puestos', 'Pierdes influencia por abandonar la inspección.', { influence: -2 }],
  ], 'followup'),
  entry('fallow-fields', 1, 'harvest', 'Surcos en barbecho', 'El trigo crece débil en las parcelas más explotadas.', [
    ['rotate', 'Reservar un campo', 'Cede trigo hoy y mejora la producción siguiente.', { stock: { wheat: -28 }, ...timed({ 'production.wheat': 0.11 }, 6) }],
    ['press', 'Sembrar de nuevo', 'Hay trigo ahora, pero el suelo se resiente.', { stock: { wheat: 23 }, ...timed({ 'production.wheat': -0.08 }, 4) }],
  ]),
  entry('open-senate', 1, 'scandal', 'Listas alteradas', 'Una denuncia acusa a un magistrado de cambiar los nombres de varios deudores.', [
    ['audit', 'Abrir los registros al público', 'La investigación cuesta denarios y devuelve confianza.', { stock: { coins: -23 }, influence: 3, happiness: 2 }],
    ['hide', 'Cerrar la investigación', 'La denuncia sigue circulando y cae la influencia.', { influence: -3, happiness: -2 }],
  ]),
  entry('market-fever', 1, 'health', 'Fiebre en los puestos', 'Varios tenderos caen enfermos durante la misma feria.', [
    ['space', 'Separar los puestos', 'Cae el comercio durante la cuarentena.', { ...timed({ tradeIncome: -0.09 }, 3), happiness: 1 }],
    ['wait', 'Abrir la feria completa', 'La enfermedad reduce la población.', { people: -0.02, happiness: -3 }],
  ]),
  entry('appian-stones', 1, 'works', 'Piedras para la vía Apia', 'Apio Claudio propone llevar una vía firme hacia el sur.', [
    ['build', 'Pagar las cuadrillas', 'Durante veinte años, las rutas terrestres tienen menos riesgo.', { stock: { stone: -28, coins: -23 }, unlock: ['via-appia'], ...timed({ landTradeBonus: 0.1 }, 20) }],
    ['delay', 'Conservar los caminos viejos', 'Se aplaza la obra y se pierde influencia.', { influence: -2 }],
  ], -312),
  entry('convoy-sicily', 2, 'shipping', 'Convoy de Sicilia', 'Los armadores se niegan a salir juntos si Roma no comparte el coste.', [
    ['convoy', 'Pagar la salida conjunta', 'Reduce el riesgo comercial y prepara una segunda travesía.', { stock: { coins: -35, wood: -20 }, ...timed({ tradeRisk: -0.12 }, 7) }, then('convoy-return', 3)],
    ['separate', 'Enviar barcos separados', 'El trigo se encarece si los mercados reciben menos grano.', { prices: { wheat: { pct: 0.16, years: 4 } } }],
  ]),
  entry('convoy-return', 2, 'shipping', 'Una travesía de regreso', 'La escolta vuelve con un cargamento útil, pero hay daños en varios cascos.', [
    ['repair', 'Reparar los cascos', 'Mantiene rutas seguras durante más años.', { stock: { wood: -24 }, ...timed({ tradeRisk: -0.1 }, 9) }],
    ['sell', 'Vender la carga en el muelle', 'Cobras denarios y dejas el convoy sin renovar.', { stock: { coins: 38 } }],
  ], 'followup'),
  entry('veterans-ration', 2, 'army', 'Ración de los veteranos', 'Las tropas que vuelven de campaña reclaman una parte de las reservas.', [
    ['pay', 'Conceder el reparto', 'El trigo entregado mejora la moral.', { stock: { wheat: -45 }, ...timed({ morale: 4 }, 8) }],
    ['wait', 'Aplazar hasta la cosecha', 'Se conserva el grano y baja la moral.', { ...timed({ morale: -4 }, 5) }],
  ]),
  entry('cato-scrolls', 2, 'culture', 'Libros llegados de Grecia', 'Unos senadores quieren abrir una escuela griega. Otros temen perder las costumbres romanas.', [
    ['open', 'Abrir la escuela', 'Aumentan la investigación y la cultura durante doce años.', { stock: { coins: -41 }, ...timed({ culture: 0.10, research: 0.08 }, 12) }],
    ['custom', 'Respaldar a Catón', 'Refuerza la influencia de quienes defienden las costumbres.', { influence: 3, happiness: -1 }],
  ], -155),
  entry('bronze-levy', 2, 'trade', 'Bronce requisado', 'Los talleres navales acaparan metal y los vendedores elevan el precio.', [
    ['inventory', 'Abrir las reservas', 'Se entrega hierro a cambio de estabilizar su precio.', { stock: { iron: -22 }, prices: { iron: { pct: -0.10, years: 3 } } }],
    ['bid', 'Dejar competir a los compradores', 'Gana dinero la ciudad, pero el hierro se encarece.', { stock: { coins: 34 }, prices: { iron: { pct: 0.15, years: 4 } } }],
  ]),
  entry('shipyard-leak', 2, 'work', 'Cascos que hacen agua', 'Los carpinteros prueban un casco nuevo y descubren una junta defectuosa.', [
    ['inspect', 'Inspeccionar los astilleros', 'Reduce pérdidas en las rutas a cambio de madera.', { stock: { wood: -41 }, ...timed({ tradeRisk: -0.08 }, 8) }],
    ['reuse', 'Reutilizar los materiales', 'Aumenta la reserva de madera y sube el riesgo marítimo.', { stock: { wood: 24 }, ...timed({ tradeRisk: 0.1 }, 5) }],
  ]),
  entry('debt-register', 3, 'scandal', 'El registro de deudas', 'Las tablillas de un prestamista revelan cargos duplicados.', [
    ['judge', 'Nombrar árbitros', 'La investigación cuesta dinero y calma a los vecinos.', { stock: { coins: -45 }, happiness: 4 }, then('debt-hearing', 2)],
    ['ignore', 'Cerrar el caso', 'Los barrios pobres pierden confianza.', { happiness: -5, influence: -3 }],
  ]),
  entry('debt-hearing', 3, 'scandal', 'Audiencia de los acreedores', 'Los árbitros proponen revisar las deudas sin cancelar los préstamos legítimos.', [
    ['accept', 'Anular cargos dobles', 'Menor recaudación temporal; mejora la lealtad.', { happiness: 4, ...timed({ taxes: -0.06, loyalty: 2 }, 8) }],
    ['reject', 'Mantener el registro antiguo', 'Se conservan los ingresos y baja la influencia.', { influence: -4 }],
  ], 'followup'),
  entry('legion-eagle', 3, 'army', 'El estandarte de la legión', 'Los mandos proponen concentrar los estandartes bajo un águila común.', [
    ['eagle', 'Adoptar el águila', 'Mejora la moral durante una generación de soldados.', { stock: { iron: -32, coins: -45 }, unlock: ['aquila-legionis'], ...timed({ morale: 4 }, 22) }],
    ['standards', 'Conservar los estandartes', 'Las unidades conservan su autonomía; Roma gana influencia.', { influence: 2 }],
  ], -104), // Plinio, Historia natural X.16, segundo consulado de Mario
  entry('tenement-fire', 3, 'fire', 'Fuego en una ínsula', 'Un brasero vuelca y el humo bloquea la escalera de una vivienda.', [
    ['rebuild', 'Reconstruir en piedra', 'Reparar cuesta piedra y reduce el mantenimiento futuro.', { stock: { stone: -33 }, ...timed({ upkeep: -0.07 }, 10) }],
    ['rents', 'Alojar a las familias', 'Paga alojamiento y evita que las familias se marchen.', { stock: { coins: -28 }, happiness: 2 }],
    ['leave', 'Dejar la finca vacía', 'Parte de la población abandona el barrio.', { people: -0.01, happiness: -4 }],
  ]),
  entry('italian-roll', 3, 'citizenship', 'El censo de los aliados', 'Municipios itálicos solicitan registrar a sus familias como ciudadanos.', [
    ['grant', 'Abrir el censo', 'Acepta la ciudadanía itálica y mejora la lealtad.', { stock: { coins: -40 }, unlock: ['citizenship-italics'], ...timed({ loyalty: 3 }, 12) }],
    ['close', 'Cerrar los registros', 'Los aliados retiran su apoyo a Roma.', { influence: -4, ...timed({ loyalty: -3 }, 8) }],
  ], -89),
  entry('annona-ships', 4, 'supply', 'Retraso de la flota del grano', 'La flota que abastece a Roma no llega en la fecha acordada.', [
    ['sicily', 'Fletar barcos de Sicilia', 'Roma compra tiempo y revisará las reservas el año siguiente.', { stock: { coins: -47 }, happiness: 2 }, then('annona-audit', 2)],
    ['ration', 'Reducir la ración', 'El trigo sube de precio y aumenta el malestar.', { happiness: -5, prices: { wheat: { pct: 0.17, years: 4 } } }, then('annona-audit', 2)],
  ]),
  entry('annona-audit', 4, 'supply', 'Recuento de los graneros', 'Los encargados constatan que parte del cereal almacenado se ha echado a perder.', [
    ['reserve', 'Renovar la reserva', 'El grano destinado a Roma abarata el mercado y calma a la plebe.', { stock: { wheat: -38, coins: -25 }, happiness: 4, prices: { wheat: { pct: -0.13, years: 5 } } }],
    ['seal', 'Cerrar los graneros dañados', 'Se pierde el grano sin mejorarlo en el mercado.', { stock: { wheat: -55 }, happiness: -2 }],
  ], 'followup'),
  entry('military-treasury', 4, 'reform', 'El erario militar', 'Augusto plantea un fondo estable para sostener a los veteranos.', [
    ['fund', 'Fundar el erario militar', 'Eleva el respaldo del ejército y modifica el coste de sus campañas durante veinte años.', { stock: { coins: -80 }, unlock: ['aerarium-militare'], ...timed({ upkeep: -0.06, morale: 3 }, 20) }],
    ['annual', 'Mantener las pagas anuales', 'Roma conserva el tesoro a costa de la moral militar.', { ...timed({ morale: -3 }, 8) }],
  ], 6),
  entry('baths-roof', 4, 'work', 'El tejado de las termas', 'Las vigas de una sala pública empiezan a ceder.', [
    ['restore', 'Cambiar las vigas', 'El mantenimiento de las termas mejora durante varios años.', { stock: { wood: -31, iron: -19 }, ...timed({ upkeep: -0.07, happiness: 2 }, 9) }],
    ['close', 'Cerrar la sala', 'Se recupera madera, pero cae la felicidad mientras está cerrada.', { stock:{wood:8}, ...timed({ happiness: -3 }, 6) }],
  ]),
  entry('night-watch', 4, 'health', 'Ronda nocturna en el barrio alto', 'Dos incendios en pocas semanas cuestionan la vigilancia de los barrios.', [
    ['equip', 'Equipar a los vigiles', 'La inversión reduce costes de vigilancia y daños.', { stock: { wood: -26, coins: -36 }, ...timed({ upkeep: -0.06 }, 10) }],
    ['rotations', 'Rotar las patrullas', 'Cede hombres del ejército para cubrir la ronda.', { army: -0.02, happiness: 1 }],
  ]),
  entry('aqueduct-silt', 4, 'water', 'Sedimentos en el acueducto', 'El agua ha perdido caudal a la entrada de Roma.', [
    ['workers', 'Contratar a los limpiadores', 'Mejora temporalmente la felicidad y el crecimiento.', { stock: { coins: -49 }, ...timed({ growth: 0.08, happiness: 2 }, 9) }],
    ['limit', 'Limitar las fuentes', 'Afecta a los baños y al bienestar de la ciudad.', { happiness: -4 }],
  ]),
  entry('silver-withdrawn', 5, 'currency', 'Moneda retirada de los puestos', 'Los vendedores guardan las monedas de mejor ley y rechazan las nuevas.', [
    ['test', 'Probar el metal en el mercado', 'La inspección limita la inflación y abre una revisión.', { stock: { coins: -38 }, ...timed({ inflation: -0.07 }, 7) }, then('silver-audit', 3)],
    ['force', 'Obligar a aceptar la moneda', 'El mercado pierde confianza y sube la inflación.', { happiness: -3, ...timed({ inflation: 0.06 }, 7) }],
  ]),
  entry('silver-audit', 5, 'currency', 'Pesaje de la nueva moneda', 'Los cambistas reúnen monedas para una prueba pública.', [
    ['replace', 'Retirar las peores piezas', 'Cuesta dinero y reduce la inflación.', { stock: { coins: -50 }, ...timed({ inflation: -0.09 }, 12) }],
    ['tolerate', 'Tolerar dos calidades', 'El mercado se acostumbra a un recargo temporal.', { ...timed({ inflation: 0.05, tradeIncome: -0.08 }, 6) }],
  ], 'followup'),
  entry('winter-danube', 5, 'weather', 'Invierno del Danubio', 'La crecida helada destruye embarcaderos y deja a varios puestos sin trigo.', [
    ['deliver', 'Enviar grano de Roma', 'El suministro protege la defensa de la frontera.', { stock: { wheat: -65 }, ...timed({ defense: 0.08 }, 8) }],
    ['abandon', 'Cerrar los embarcaderos', 'Sin suministros desertan algunos soldados.', { army: -0.03, happiness: -2 }],
  ]),
  entry('frontier-post', 5, 'army', 'Relevo en la frontera', 'La tropa de un puesto fronterizo exige que llegue su relevo.', [
    ['pay', 'Adelantar las pagas', 'Sostiene la moral de los destacamentos.', { stock: { coins: -52 }, ...timed({ morale: 5 }, 6) }],
    ['move', 'Abandonar el puesto', 'Perder la posición reduce la defensa.', { ...timed({ defense: -0.08 }, 8) }],
  ]),
  entry('aurelian-coin', 5, 'currency', 'La reforma de Aureliano', 'La ceca pide cambiar la moneda y sellar las piezas de ley reconocible.', [
    ['reform', 'Abrir la reforma', 'La reforma cuesta denarios y reduce la presión sobre el precio.', { stock: { coins: -85 }, unlock: ['coin-aurelian'], ...timed({ inflation: -0.08 }, 18) }],
    ['keep', 'Seguir con las piezas antiguas', 'La incertidumbre encarece los intercambios.', { ...timed({ tradeIncome: -0.1, inflation: 0.05 }, 8) }],
  ], 274),
  entry('grain-riot', 5, 'food', 'Cola ante el granero', 'Al agotarse un reparto, la multitud toma el acceso al almacén.', [
    ['distribute', 'Repartir el grano disponible', 'El reparto consume trigo y reduce el malestar.', { stock: { wheat: -55 }, happiness: 4 }],
    ['guard', 'Cerrar el acceso', 'Las reservas quedan intactas y baja la felicidad.', { happiness: -5, influence: -2 }],
  ]),
  entry('migrant-winter', 6, 'social', 'Campamentos al otro lado del río', 'Familias que huyen de la guerra solicitan pasar el invierno en tierra romana.', [
    ['settle', 'Aceptar a las familias', 'Cede grano; llegan colonos y tendrás que negociar su situación.', { stock: { wheat: -60 }, people: 0.02 }, then('migrant-terms', 3)],
    ['refuse', 'Cerrar los vados', 'Los vecinos temen una incursión y cae la felicidad.', { happiness: -4, ...timed({ defense: 0.04 }, 5) }],
  ]),
  entry('migrant-terms', 6, 'social', 'El pacto de los nuevos colonos', 'Los colonos ofrecen cuidar un paso para que Roma reconozca su asentamiento.', [
    ['accord', 'Firmar el pacto', 'Las patrullas mejoran la defensa y la lealtad.', { influence: -3, ...timed({ loyalty: 3, defense: 0.07 }, 12) }],
    ['refuse', 'Revocar el permiso', 'Algunas familias abandonan la región.', { people: -0.02, happiness: -4 }],
  ], 'followup'),
  entry('frontier-roll', 6, 'reform', 'Tropas de frontera y de campaña', 'Durante el reinado de Constantino se consolida la distinción entre tropas fronterizas y móviles. ¿Cómo organizarás las tuyas?', [
    ['separate', 'Separar las unidades', 'Aumenta la defensa y mejora la capacidad de campaña.', { stock: { coins: -75 }, unlock: ['limitanei-comitatenses'], ...timed({ defense: 0.10, armySize: 0.08 }, 20) }],
    ['unify', 'Conservar una sola fuerza', 'El mando ahorra dinero a costa de defensa.', { ...timed({ upkeep: -0.05, defense: -0.06 }, 9) }],
  ], 324),
  entry('cult-council', 6, 'religion', 'Acuerdo entre cultos', 'Dos comunidades reclaman el uso de la misma plaza de mercado en días festivos.', [
    ['share', 'Repartir los días', 'Los cultos comparten el espacio y baja la tensión.', { happiness: 4, ...timed({ loyalty: 2 }, 7) }],
    ['favor', 'Reservar la plaza a una comunidad', 'Una parte de la ciudad se siente excluida.', { influence: 2, happiness: -4 }],
  ]),
  entry('lavinium-books', 6, 'culture', 'El archivo del camino', 'Los copistas piden trasladar sus registros a Roma antes de que se pierdan.', [
    ['move', 'Proteger los archivos', 'La Academia gana puntos con las copias recuperadas.', { stock: { coins: -37 }, ...timed({ research: 0.13 }, 13) }],
    ['local', 'Dejar copias en la región', 'Favorece el intercambio cultural local.', { ...timed({ culture: 0.10 }, 8) }],
  ]),
  entry('road-clearance', 6, 'work', 'Piedras en la calzada', 'Un derrumbe corta la ruta de los cargamentos al interior.', [
    ['repair', 'Reparar el tramo', 'Restablece el paso y mejora el comercio terrestre.', { stock: { stone: -28, coins: -38 }, ...timed({ landTradeBonus: 0.10 }, 10) }],
    ['detour', 'Habilitar un desvío', 'El transporte se encarece durante unos años.', { ...timed({ tradeRisk: 0.10 }, 5) }],
    ['rest', 'Suspender los envíos', 'Cae el comercio y se mantienen las reservas.', { ...timed({ tradeIncome: -0.12 }, 6) }],
  ]),
]
