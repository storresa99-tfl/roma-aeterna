import { num } from './numbers'
// Textos en castellano del mapa, las potencias, los esdeveniments y el final. Solo texto: sin lógica de juego.
// Fechas históricas solo las de DISSENY §20. Lo legendario va marcado «según la tradición». Sin citas inventadas.
import type { ModKey, RegionId, Stance, Terrain, GoodId } from '../game/contracts'
import type { Status } from '../game/world'
import type { Tendency } from './factions'
import { nightEntries } from './events-night'
import { nightThreatCopy } from './threats-night'
import { regions } from './regions'
import { agree } from './agree'

/** Nombre en castellano de una región: única fuente para el mapa, el comercio y las provincias. */
export const regionName = (id: RegionId): string => regions[id]?.name ?? id

export const wt = {
  terrain: { plain: 'Llanura', hills: 'Colinas', forest: 'Bosque', mountain: 'Montaña', river: 'Valle fluvial', city: 'Ciudad', coast: 'Costa', desert: 'Desierto' } as Record<Terrain, string>,
  terrainNote: {
    plain: 'La caballería rinde mejor.', hills: 'Terreno quebrado, favorece la defensa.', forest: 'Favorece la emboscada; la caballería sufre.',
    mountain: 'Favorece la emboscada; la caballería sufre.', river: 'Los cruces de río frenan al atacante.', city: 'Plaza amurallada: el asalto pierde fuerza sin máquinas de asedio.',
    coast: 'Abierta al mar: llegan flotas y comerciantes.', desert: 'Marchas duras y poca agua.',
  } as Record<Terrain, string>,
  good: { wine: 'Vino', oil: 'Aceite', garum: 'Garum', marble: 'Mármol', silk: 'Seda', spices: 'Especias', tin: 'Estaño', silver: 'Plata' } as Record<GoodId, string>,
  resource: { wheat: 'Trigo', wood: 'Madera', stone: 'Piedra', iron: 'Hierro', coins: 'Denarios' },
  owner: { free: 'Independiente', rome: 'Roma (tuya)' },
  status: { independent: 'Sin sojuzgar', ally: 'Aliada', province: 'Provincia', colony: 'Colonia', municipium: 'Municipio', capital: 'Capital' } as Record<Status, string>,
  stance: { charge: 'Carga', ambush: 'Emboscada', phalanx: 'Falange' } as Record<Stance, string>,
  tendency: { aggressive: 'Agresivo', merchant: 'Comerciante', defensive: 'Defensivo' } as Record<Tendency, string>,
  mod: {
    'production.wheat': 'Producción de trigo', 'production.wood': 'Producción de madera', 'production.stone': 'Producción de piedra',
    'production.iron': 'Producción de hierro', ironIncome: 'Hierro anual de la mina', wallDiscount: 'Descuento de murallas', aqueductDiscount: 'Descuento de acueductos', landTradeBonus: 'Rutas terrestres', 'production.coins': 'Producción de denarios', taxes: 'Impuestos', happiness: 'Felicidad',
    growth: 'Crecimiento', research: 'Investigación', builders: 'Constructores', buildTime: 'Tiempo de obra', storage: 'Almacén',
    culture: 'Cultura', influence: 'Influencia al año', loyalty: 'Lealtad', diplomacy: 'Diplomacia', 'attack.infantry': 'Ataque de infantería',
    'attack.cavalry': 'Ataque de caballería', 'attack.ranged': 'Ataque a distancia', 'attack.siege': 'Ataque de asedio',
    'attack.naval': 'Ataque naval', defense: 'Defensa', morale: 'Moral', scouting: 'Exploración', recruitCost: 'Coste de reclutamiento',
    upkeep: 'Mantenimiento', armySize: 'Tamaño de los ejércitos', tradeIncome: 'Beneficio comercial', tradeRisk: 'Riesgo comercial',
    tradeCapacity: 'Capacidad comercial', inflation: 'Inflación', plague: 'Riesgo de peste', cityDefense: 'Defensa de la ciudad',
  } as Record<ModKey, string>,
  /** Modificadores «planos» (suma directa); el resto son fracciones y se muestran en %. */
  flatMods: ['ironIncome', 'happiness', 'builders', 'influence', 'loyalty', 'morale', 'tradeCapacity'] as readonly ModKey[],
  noPassive: 'Sin pasivo propio',
  // Mapa
  map: {
    title: 'Mapa del mundo', owner: 'Dueño', status: 'Estatus', strength: 'Fuerza estimada', terrain: 'Terreno', good: 'Bien de comercio',
    resource: 'Recurso base', passive: 'Pasivo al sojuzgarla', neighbours: 'Conexiones', armies: 'Ejércitos', attack: 'Atacar', move: 'Mover ejército',
    info: 'Ver detalles', close: 'Cerrar', yours: 'Tuya', sea: 'por mar', land: 'por tierra', tendency: 'Tendencia', stance: 'Postura probable',
    unknown: 'Sin noticias', zoomIn: 'Acercar', zoomOut: 'Alejar', center: 'Centrar en Roma', ariaMap: 'Mapa estilizado del Mediterráneo',
    perYear: 'al año', yearRange: (a: number, b: number) => `${a}–${b}`, hostile: 'Ejército enemigo', garrison: 'Fuerza propia',
    estimate: (lo: number, hi: number) => (lo === hi ? `${num(lo)}` : `${num(lo)}–${num(hi)}`), noArmies: 'Sin ejércitos a la vista',
    sieging: 'asedia', marching: 'en marcha hacia', idle: 'acampado',
  },
  // Mensajes de la IA
  ai: {
    warn: (faction: string, region: string) => `${faction} ${agree(faction, 've', 'ven')} con malos ojos tu flota en ${region}.`,
    depart: (faction: string, target: string, lo: number, hi: number) => `${faction} ${agree(faction, 'envía', 'envían')} un ejército de fuerza estimada ${lo === hi ? num(lo) : `${num(lo)}–${num(hi)}`} puntos contra ${target}.`,
    withdrawTruce: (faction: string) => `${faction} ${agree(faction, 'retira', 'retiran')} su ejército por el pacto vigente.`,
    arrive: (faction: string, target: string) => `El ejército de ${faction} llega a ${target}. Si no actúas, la plaza caerá.`,
    lost: (faction: string, region: string) => `${faction} ${agree(faction, 'toma', 'toman')} ${region}.`,
    weary: (happiness: number) => `El pueblo está cansado de tantas campañas: la felicidad baja ${Math.abs(happiness)}. Descansa unos años.`,
    repelled: (faction: string, region: string) => `Los defensores de ${region} rechazan al ejército de ${faction}.`,
    capital: (faction: string) => `${faction} ${agree(faction, 'ha tomado', 'han tomado')} Roma.`,
    sacked: (faction: string) => `${faction} saquea Roma, pero la ciudad resiste. Se pierden muchos hombres, grano y denarios.`,
    freed: (region: string) => `${region} queda sin dueño.`,
    retreat: (faction: string) => `El ejército de ${faction} se retira: ya no tiene objetivo.`,
    claimed: (region: string) => `${region} pasa a tu dominio.`,
  },
  // Decisiones y consecuencias
  effect: {
    happiness: 'Felicidad', influence: 'Influencia', people: 'Población', army: 'Tropas', years: (n: number) => `${n} ${n === 1 ? 'año' : 'años'}`,
    spawn: (faction: string, region: string) => `Ejército de ${faction} en ${region}`, conquer: (region: string) => `Conquistas ${region}`,
    release: (region: string) => `${region} queda libre`, dismiss: (faction: string) => `Se disuelven los ejércitos de ${faction}`,
    price: (good: string, pct: number, years: number) => `Precio de ${good} ${pct > 0 ? '+' : '−'}${Math.round(Math.abs(pct) * 100)} % durante ${years} ${years === 1 ? 'año' : 'años'}`,
    unlock: 'Se desbloquea', none: 'Sin consecuencias directas',
  },
  event: {
    legend: 'Según la tradición', historic: 'Contexto histórico', random: 'Ficción del juego', choose: 'Elige', adapted: 'La historia ya ha cambiado',
    cantAfford: 'No te alcanza', pending: 'Decisión pendiente', read: 'Entendido', year: 'Año',
  },
  // Final (§15)
  end: {
    title: 'Final de la partida', victory: 'Historia alternativa', defeat: 'Roma ha caído', score: 'Puntuación', rank: 'Rango',
    breakdown: { territory: 'Territorio', population: 'Población', culture: 'Cultura', glory: 'Gloria', happiness: 'Felicidad media', objectives: 'Objetivos de época' },
    ranks: ['Aspirante', 'Plebeyo ilustre', 'Senador', 'Cónsul', 'Triunviro', 'Princeps', 'Eterno'],
    era: ['Monarquía', 'República temprana', 'Guerras púnicas', 'República tardía', 'Alto Imperio', 'Crisis del siglo III', 'Bajo Imperio'],
  },
} as const

/** Modificador legible: «+10 %» o «+3» si es plano. */
export const modLine = (key: ModKey, value: number) => {
  const sign = value > 0 ? '+' : '−'
  const flat = (wt.flatMods as readonly string[]).includes(key)
  return `${wt.mod[key]} ${sign}${flat ? Math.abs(value) : `${Math.round(Math.abs(value) * 100)} %`}`
}

export type EventCopy = {
  title: string
  text: string
  /** Texto de la variante «la historia ya cambió». */
  adapt?: string
  options?: Record<string, readonly [label: string, detail: string]>
}
export const eventText: Record<string, EventCopy> = {
  'camillus-pay': { title: 'La paga del ejército', text: 'Según la tradición, la guerra contra Veyes impulsó la paga militar. ¿Cómo compensar a quienes dejan sus campos?',
    options: { pay: ['Aprobar la soldada', 'Mejora la moral militar durante 18 años. Sube el mantenimiento.'], levy: ['Mantener la leva', 'Aumenta la influencia y baja la felicidad.'] } },
  'manipular-reform': { title: 'La reforma manipular', text: 'En el siglo IV a. C., la legión se organiza en manípulos. Tus mandos proponen ensayar tres líneas en terreno quebrado.',
    options: { reorganize: ['Ensayar la nueva formación', 'La infantería gana ataque y exploración durante 28 años.'], keep: ['Mantener la formación cerrada', 'Mejora la defensa durante 12 años.'] } },
  'marian-mules': { title: 'Los soldados de Mario', text: 'Mario recluta voluntarios, muchos sin propiedades. ¿Cómo organizarás a los nuevos soldados?',
    options: { professional: ['Profesionalizar el ejército', 'Crece la capacidad de los ejércitos y baja el mantenimiento durante 25 años.'], seasonal: ['Mantener la leva estacional', 'Ganas un poco de influencia y felicidad.'] } },

  ...nightThreatCopy,
  ...Object.fromEntries(nightEntries.map(item => [item.event.id, item.copy])),
  'fire-watch': { title: 'La guardia del fuego', text: 'Después del incendio, los vecinos piden que Roma organice una guardia estable.',
    options: { found: ['Pagar una guardia', 'Reduce el mantenimiento y mejora la felicidad durante quince años.'],
      volunteers: ['Depender de voluntarios', 'La preocupación resta felicidad durante seis años.'] } },
  'river-banks': { title: 'Los diques del Tíber', text: 'Tras la crecida, los agricultores han traído un plan para proteger los campos y las reservas.',
    options: { reinforce: ['Reforzar los diques', 'Mejora el crecimiento demográfico y la producción de trigo durante doce años.'],
      repair: ['Reparar lo imprescindible', 'La producción de trigo sufre durante cinco años.'] } },
  // Época 1
  'sabine-women': { title: 'El rapto de las sabinas', text: 'Según la tradición, los primeros romanos carecían de mujeres y las tomaron de sus vecinos sabinos durante unas fiestas. Los sabinos piden cuentas.',
    adapt: 'Según la tradición, Roma tomó mujeres sabinas en sus primeros años. En tu historia la Sabina ya es tuya y el relato queda como mito fundacional.',
    options: { reparation: ['Ofrecer reparación y alianza', 'Los sabinos aceptan un trato; ambos pueblos se funden poco a poco.'], keep: ['Mantener lo hecho', 'Los sabinos marchan contra Roma para recuperar a sus mujeres.'] } },
  'alba-longa': { title: 'Guerra con Alba Longa', text: 'Según la tradición, Roma y la vecina Alba Longa se enfrentan por el dominio del Lacio y deciden cómo zanjar la disputa.',
    adapt: 'Según la tradición, Roma y Alba Longa rivalizaron por el Lacio. En tu historia el Lacio ya es tuyo.',
    options: { duel: ['Resolverlo con un duelo de campeones', 'Cada ciudad elige a sus campeones; se evita la guerra abierta.'], war: ['Guerra abierta', 'Los latinos marchan contra Roma.'] } },
  cloaca: { title: 'La Cloaca Máxima', text: 'La tradición atribuye a Tarquinio Prisco la gran cloaca que drena el valle del Foro. Sanearlo exige piedra y mucho trabajo.',
    options: { build: ['Construir la cloaca', 'Costosa, pero reduce el riesgo de peste durante décadas.'], postpone: ['Aplazar la obra', 'Se ahorran materiales; el valle sigue encharcado.'] } },
  'tarquin-exile': { title: 'Expulsión de Tarquinio el Soberbio (509 a. C.)', text: 'La tradición cuenta que el último rey es expulsado y que Roma deja de tener reyes. Los nobles piden cónsules; los etruscos del rey caído no se resignan.',
    options: { republic: ['Proclamar la República', 'Dos cónsules anuales. El pueblo celebra y el Senado gana peso.'], monarchy: ['Sostener la monarquía', 'El pueblo se enfurece y los etruscos de Veyes ven una oportunidad.'] } },
  // Época 2
  'plebs-secession': { title: 'Secesión de la plebe (494 a. C.)', text: 'Según la tradición, los plebeyos, abrumados por las deudas, abandonan la ciudad y se retiran a las afueras. Sin ellos, Roma no puede defenderse ni trabajar.',
    options: { tribunes: ['Conceder los tribunos de la plebe', 'La plebe vuelve. Tendrá magistrados propios que la protejan.'], repress: ['Reprimir el movimiento', 'Se impone el orden por la fuerza; el rencor queda.'] } },
  'twelve-tables': { title: 'Las Doce Tablas (451–450 a. C.)', text: 'La plebe exige leyes escritas que todos conozcan. Una comisión redacta las primeras leyes romanas y las expone en el Foro.',
    options: { approve: ['Aprobar las Doce Tablas', 'Las leyes quedan escritas para todos. Más orden y más confianza.'], delay: ['Aplazar el código', 'La plebe se impacienta.'] } },
  veii: { title: 'Asedio de Veyes (396 a. C.)', text: 'Veyes, la gran ciudad etrusca vecina, resiste desde hace años. Según la tradición, Camilo propone un asedio sostenido y un túnel bajo las murallas.',
    adapt: 'En tu historia Veyes ya es romana. Los vecinos celebran el triunfo sobre los etruscos.',
    options: { siege: ['Asedio y túnel', 'Cuesta trigo y madera, y algunas bajas. Veyes será tuya.'], delay: ['Aplazar', 'Veyes seguirá en pie, amenazando tu frontera.'] } },
  'gaul-sack': { title: 'Saqueo galo de Roma (390 a. C. según la tradición)', text: 'Una gran hueste gala llega del norte y avanza hacia Roma. El saqueo de la ciudad quedó en la memoria romana durante siglos.',
    adapt: 'Los galos de la Cisalpina ya son tuyos: ninguna hueste gala puede llegar del norte hacia Roma.',
    options: { ransom: ['Pagar un rescate', 'Los galos se retiran a cambio de oro. Humillante.'], resist: ['Resistir', 'Tus defensas se preparan; la hueste gala avanza hacia ti.'] } },
  'caudine-forks': { title: 'Las Horcas Caudinas (321 a. C.)', text: 'Un ejército romano queda atrapado por los samnitas en un desfiladero y debe aceptar un tratado humillante.',
    adapt: 'El Samnio ya es romano: la trampa del desfiladero nunca se cerró sobre tus legiones.',
    options: { accept: ['Aceptar el tratado', 'Se evita la masacre, pero Roma sale humillada.'], reject: ['Rechazarlo y seguir la guerra', 'Los samnitas, furiosos, salen a campaña.'] } },
  pyrrhus: { title: 'Pirro de Epiro (281/280 a. C.)', text: 'Tarento pide ayuda a Pirro, rey del Epiro, que desembarca con elefantes y una gran hueste. Es la primera vez que Roma se mide con un ejército helenístico.',
    adapt: 'Tarento ya es tuya: Pirro no tiene excusa para desembarcar en Italia.',
    options: { fight: ['Plantarle batalla', 'Pirro desembarca en Tarento con un ejército temible.'], pact: ['Negociar y pagar', 'Un pacto caro que irrita a muchos.'] } },
  'pyrrhus-end': { title: 'Pirro abandona Italia (275 a. C.)', text: 'Tras la batalla de Benevento, Pirro, agotado por sus propias victorias, se retira de Italia. Roma queda como la gran potencia de la península.' },
  // Época 3
  'punic-war-1': { title: 'Comienza la Primera Guerra Púnica (264 a. C.)', text: 'Un conflicto en Mesina lleva a Roma y a Cartago a enfrentarse por Sicilia. Será una guerra larga y, sobre todo, naval.',
    options: { sicily: ['Intervenir en Sicilia', 'Cuesta trigo y madera; Cartago responde con un ejército en la isla.'], neutral: ['Mantener la neutralidad', 'Evitas la guerra, pero la gente murmura.'] } },
  mylae: { title: 'Mílae y el corvus (260 a. C.)', text: 'Roma construye su primera gran flota y vence a los cartagineses en Mílae gracias al corvus, una pasarela de abordaje. Duilio es el héroe del día.' },
  'punic-war-1-end': { title: 'Fin de la Primera Guerra Púnica (241 a. C.)', text: 'Cartago pide la paz tras veintitrés años de guerra y se compromete a pagar una indemnización.' },
  'hannibal-alps': { title: 'Aníbal cruza los Alpes (218 a. C.)', text: 'El general cartaginés llega a Italia desde los Alpes con un ejército curtido y elefantes. Roma nunca había enfrentado algo igual.',
    adapt: 'Con tantos territorios bajo tu mando, Aníbal duda y renuncia a la gran marcha sobre Italia.',
    options: { legions: ['Reforzar las legiones y salir al encuentro', 'Costoso, pero llegas con las tropas dispuestas.'], wait: ['Esperar en el interior', 'Defensa reforzada, pero el pueblo teme una invasión.'] } },
  fabius: { title: 'Fabio Máximo, dictador (217 a. C.)', text: 'Tras el desastre del Trasimeno, Roma nombra dictador a Quinto Fabio Máximo. ¿Se debe evitar el choque y desgastar a Aníbal, o buscar la batalla decisiva?',
    options: { attrition: ['Guerra de desgaste', 'Sin batallas campales; la gente critica la prudencia.'], battle: ['Buscar la batalla', 'Tus tropas rinden más, a costa de bajas.'] } },
  cannae: { title: 'El desastre de Cannas (216 a. C.)', text: 'Aníbal envuelve y destruye un enorme ejército romano. Es una de las peores derrotas de la historia de Roma. Hay que reaccionar.',
    options: { levy: ['Levas extraordinarias', 'Más soldados, pero el pueblo sufre.'], allies: ['Reforzar la alianza con los socios', 'Cuesta denarios y concesiones.'] } },
  zama: { title: 'Zama (202 a. C.)', text: 'Escipión, tras llevar la guerra a África, enfrenta a Aníbal en Zama. Cartago, derrotada, tendrá que aceptar la paz.',
    adapt: 'África ya es tuya: no hay batalla decisiva que dar en Zama.',
    options: { africa: ['Invadir África', 'Cartago reúne un último ejército en su tierra.'], peace: ['Aceptar la paz', 'Cartago paga y cesa la guerra.'] } },
  'carthage-corinth': { title: 'Destrucción de Cartago y Corinto (146 a. C.)', text: 'Roma arrasa Cartago y Corinto y pone fin a sus rivales en África y Grecia. Escipión Emiliano dirige la caída de Cartago.',
    adapt: 'Cartago ya forma parte de tu dominio: no hay nada que arrasar.',
    options: { raze: ['Arrasarlas, como en 146 a. C.', 'Botín y poder, a costa de la reputación.'], spare: ['Perdonar las ciudades', 'Prestigio, sin botín.'] } },
  // Época 4
  gracchi: { title: 'Los Gracos (133 a. C.)', text: 'Tiberio Graco propone repartir tierras públicas entre ciudadanos pobres. Los grandes propietarios se oponen con dureza.',
    options: { reform: ['Apoyar la reforma agraria', 'Más campesinos y más población; el Senado se enfada.'], oppose: ['Oponerte con el Senado', 'El Senado te respalda; el pueblo no.'] } },
  arausio: { title: 'Cimbrios y teutones: Arausio (105 a. C.)', text: 'Una enorme migración germánica derrota a Roma en Arausio y amenaza Galia e Italia. Hace falta reorganizar el ejército.',
    options: { marian: ['Reclutar entre los ciudadanos sin tierras', 'Un ejército más numeroso y barato; los generales ganan poder.'], traditional: ['Mantener las levas tradicionales', 'Menos tropas, pero sin cambios políticos.'] } },
  vercellae: { title: 'Vercelas (101 a. C.)', text: 'Los romanos vencen a los cimbrios en Vercelas y acaban con la amenaza germánica sobre Italia.' },
  'social-war': { title: 'Guerra Social (91–88/87 a. C.)', text: 'Los aliados itálicos, que combaten en las legiones sin ser ciudadanos, se alzan para exigir la ciudadanía romana.',
    options: { citizenship: ['Conceder la ciudadanía', 'Italia se integra; los senadores protestan.'], force: ['Reprimir por la fuerza', 'Las armas decidirán; los samnitas vuelven a levantarse.'] } },
  spartacus: { title: 'Espartaco (73–71 a. C.)', text: 'Un gladiador rebelde reúne a miles de esclavos y derrota a varias fuerzas romanas. La rebelión incendia el sur de Italia.',
    options: { legions: ['Enviar legiones', 'Se sofoca la revuelta, a costa de recursos.'], ignore: ['Dejarlo en manos de los gobernadores', 'Los campos del sur sufren y el pueblo se alarma.'] } },
  'lex-gabinia': { title: 'Pompeyo contra los piratas (67 a. C.)', text: 'La Lex Gabinia concede un mando extraordinario contra los piratas, que estrangulan el comercio del Mediterráneo.',
    adapt: 'Cilicia ya es tuya: los piratas han perdido su refugio.',
    options: { command: ['Aprobar el mando extraordinario', 'Los piratas son barridos del mar y el comercio respira.'], refuse: ['Rechazarlo', 'El Senado teme a un general demasiado poderoso. Las rutas siguen en riesgo.'] } },
  rubicon: { title: 'César cruza el Rubicón (49 a. C.)', text: 'Julio César cruza con sus legiones el río que marca el límite de su provincia. Es la guerra civil.',
    options: { cross: ['Aceptar la guerra civil', 'Roma toma partido; el pueblo se divide.'], legal: ['Defender la legalidad republicana', 'Cuesta denarios y apoyos.'] } },
  'ides-march': { title: 'Los idus de marzo (44 a. C.)', text: 'César es asesinado en el Senado por un grupo de conjurados. Roma queda sacudida.',
    options: { avenge: ['Perseguir a los conjurados', 'Venganza, sangre y divisiones.'], concord: ['Buscar la concordia', 'Un pacto frágil que calma al pueblo.'] } },
  actium: { title: 'Accio (31 a. C.)', text: 'La flota de Agripa derrota en Accio a las fuerzas de Antonio y Cleopatra. Egipto queda a merced de Roma.',
    adapt: 'Egipto ya es tuyo: Accio no es más que una fecha en el calendario.',
    options: { fleet: ['Enviar la flota de Agripa', 'Victoria naval y fin del poder ptolemaico.'], wait: ['Mantener la prudencia', 'Evitas riesgos, pero pierdes la oportunidad.'] } },
  // Época 5
  teutoburg: { title: 'Teutoburgo (9 d. C.)', text: 'Varias legiones romanas caen en una emboscada en los bosques de Germania.',
    adapt: 'Germania ya es tuya: no hay bosque de Teutoburgo donde caer en una emboscada.',
    options: { rhine: ['Fortificar la frontera del Rin', 'Defensa más fuerte, pero se renuncia a Germania.'], punish: ['Enviar una campaña de castigo', 'Germánico marcha al otro lado del Rin; los germanos esperan.'] } },
  'fire-rome': { title: 'Incendio de Roma (64 d. C.)', text: 'Un gran incendio arrasa buena parte de Roma. Hay que decidir cómo se reconstruye.',
    options: { plan: ['Reconstruir con calles anchas y normas', 'Más caro, pero la ciudad es más segura y sana.'], quick: ['Reconstruir deprisa', 'Más barato; la ciudad vuelve a levantarse apretada.'] } },
  'four-emperors': { title: 'El año de los cuatro emperadores (69 d. C.)', text: 'Cuatro emperadores se disputan el poder en un solo año. Todos pretenden el apoyo de Roma.',
    options: { legions: ['Apoyar al candidato de las legiones', 'Ganas influencia entre los soldados.'], senate: ['Apoyar al candidato del Senado', 'Cuesta denarios y no es popular.'] } },
  vesuvius: { title: 'Erupción del Vesubio (79 d. C.)', text: 'El Vesubio entierra Pompeya, Herculano y otras ciudades de Campania. Miles de personas lo pierden todo.',
    options: { relief: ['Enviar socorros', 'Trigo y denarios para los supervivientes.'], ignore: ['Dejarlo en manos de los vecinos', 'Ahorras recursos y pierdes el aprecio del pueblo.'] } },
  trajan: { title: 'Trajano: máxima extensión del Imperio (117 d. C.)', text: 'Con Trajano, el Imperio alcanza su mayor extensión. Roma vive su cima de gloria.',
    adapt: 'Tu imperio supera ya el de Trajano en extensión. Roma vive su cima de gloria.' },
  'antonine-plague': { title: 'La peste antonina (desde 165 d. C.)', text: 'Una epidemia llegada de Oriente con las legiones se extiende por el Imperio durante años.',
    options: { quarantine: ['Cuarentena y socorros', 'Cuesta recursos, pero salva vidas.'], endure: ['Dejar que siga su curso', 'La población se resiente mucho.'] } },
  // Época 6
  valerian: { title: 'Valeriano, prisionero de Sapor (260 d. C.)', text: 'El emperador Valeriano es capturado por el rey sasánida Sapor. Es un golpe sin precedentes al prestigio del Imperio.',
    options: { defense: ['Reorganizar la defensa de Oriente', 'Cuesta denarios y atrae la atención de los sasánidas.'], ransom: ['Intentar el rescate del emperador', 'Cuesta mucho y es incierto.'] } },
  'gallic-empire': { title: 'Imperio galo (260–274 d. C.)', text: 'Galia, Britania e Hispania se separan bajo un gobernante propio. El Imperio queda partido.',
    adapt: 'Galia ya es tuya: ningún usurpador puede alzar un imperio allí.',
    options: { reconquer: ['Reconquistar las Galias', 'Un ejército galo sale a tu encuentro.'], tolerate: ['Tolerar el imperio galo', 'Pierdes ingresos de impuestos mientras dure.'] } },
  palmyra: { title: 'Expansión de Palmira (270 d. C.)', text: 'Palmira, independiente de hecho desde 267/270, se extiende por Oriente y reta al poder romano.',
    adapt: 'Siria ya es tuya: Palmira no puede levantarse.',
    options: { march: ['Marchar contra Palmira', 'Una campaña dura en el desierto.'], tolerate: ['Tolerarla de momento', 'Pierdes algo de recaudación.'] } },
  'aurelian-walls': { title: 'Las murallas aurelianas (271 d. C.)', text: 'Ante la amenaza de las invasiones, se levanta una nueva muralla alrededor de Roma.',
    options: { build: ['Construir las murallas', 'Cuesta mucha piedra, pero la defensa de la ciudad mejora durante siglos.'], skip: ['No construirlas', 'Ahorras; la ciudad queda abierta.'] } },
  'palmyra-end': { title: 'Última revuelta de Palmira (273 d. C.)', text: 'Tras la derrota de Zenobia, Roma sofoca otra revuelta en Palmira.' },
  'gallic-empire-end': { title: 'Fin del Imperio galo (274 d. C.)', text: 'El Imperio galo vuelve al control romano tras catorce años de separación.' },
  // Época 7
  tetrarchy: { title: 'La tetrarquía (293 d. C.)', text: 'Dioclecio reparte el gobierno entre cuatro gobernantes para defender mejor el Imperio.',
    options: { accept: ['Aceptar la tetrarquía', 'Más lealtad, menos poder personal.'], single: ['Mantener el poder único', 'Más influencia, pero se arriesgan usurpaciones.'] } },
  'price-edict': { title: 'Edicto de precios máximos (301 d. C.)', text: 'Dioclecio fija por decreto los precios máximos para frenar la inflación. El mercado protesta.',
    options: { decree: ['Decretar el edicto', 'La inflación baja, pero el comercio se resiente.'], free: ['Dejar los precios libres', 'Sin efectos nuevos.'] } },
  'milvian-bridge': { title: 'Puente Milvio (312 d. C.)', text: 'Constantino vence a Majencio en el Puente Milvio. Según la tradición cristiana, vio antes un signo en el cielo.',
    options: { adopt: ['Adoptar el signo cristiano', 'Gana el favor de una comunidad creciente.'], traditional: ['Mantener los dioses tradicionales', 'La vieja aristocracia respira, pero pierdes empuje.'] } },
  'edict-milan': { title: 'Edicto de Milán (313 d. C.)', text: 'Se reconoce la libertad de culto en el Imperio, también para los cristianos.' },
  constantinople: { title: 'Constantinopla (330 d. C.)', text: 'Constantino inaugura una nueva capital en Bizancio, el 11 de mayo de 330. El centro de gravedad del Imperio se desplaza al Este.',
    options: { found: ['Fundar la nueva capital', 'Una gran obra que da cultura al Imperio, pero resta influencia a Roma.'], keep: ['Mantener la capital en Roma', 'Roma sigue siendo el centro; el Senado lo agradece.'] } },
  adrianople: { title: 'Adrianópolis (378 d. C.)', text: 'Los godos aplastan a un ejército romano en Adrianópolis y el emperador Valente muere en el campo de batalla.',
    options: { fight: ['Presentar batalla a los godos', 'Más bajas y un ejército godo en Tracia.'], tribute: ['Pagarles tributo', 'Se evita la guerra, pero se pierde prestigio.'] } },
  division: { title: 'División del Imperio (395 d. C.)', text: 'Tras la muerte de Teodosio, el Imperio queda dividido definitivamente entre Oriente y Occidente.' },
  alaric: { title: 'Saqueo de Alarico (410 d. C.)', text: 'Alarico y sus godos se plantan ante Roma. Roma no veía a un enemigo saquear sus calles desde la invasión gala.',
    options: { ransom: ['Pagar un rescate', 'Cuesta una fortuna y hiere el orgullo.'], gates: ['Cerrar las puertas', 'Tus defensas aguantan o caen en el combate.'] } },
  catalaunian: { title: 'Campos Cataláunicos (451 d. C.)', text: 'Aecio reúne a romanos y aliados para frenar a los hunos en la Galia.',
    options: { aetius: ['Apoyar a Aecio', 'Cuesta recursos, pero detiene a los hunos.'], stay: ['No intervenir', 'Los hunos entran en la Galia.'] } },
  'vandal-sack': { title: 'Saqueo vándalo (455 d. C.)', text: 'Los vándalos llegan por mar ante Roma. La ciudad no ofrece una resistencia segura.',
    options: { negotiate: ['Negociar para evitar la matanza', 'Cuesta denarios y orgullo.'], resist: ['Resistir', 'Su flota llega a la costa.'] } },
  'romulus-augustulus': { title: 'Rómulo Augústulo (476 d. C.)', text: 'El 4 de septiembre de 476 se depone a Rómulo Augústulo, el último emperador de Occidente. Para la historia, es el final del Imperio romano de Occidente.',
    adapt: 'En la historia real, el 4 de septiembre de 476 se depone a Rómulo Augústulo y cae el Imperio de Occidente. En la tuya, Roma resiste.' },
  // Aleatorios
  plague: { title: 'Peste', text: 'Una enfermedad se extiende por los barrios más pobres de la ciudad.',
    options: { isolate: ['Aislar a los enfermos', 'Cuesta denarios y salva vidas.'], pray: ['Rezar a los dioses', 'La peste sigue su curso.'] } },
  fire: { title: 'Incendio', text: 'Un incendio estalla entre las casas de madera.',
    options: { rebuild: ['Reconstruir de inmediato', 'Cuesta madera y piedra.'], leave: ['Dejar que la gente se las arregle', 'La población sufre y se enfada.'] } },
  flood: { title: 'Inundación del Tíber', text: 'El Tíber se desborda y anega los barrios bajos.',
    options: { evacuate: ['Evacuar y reforzar las riberas', 'Cuesta trigo y denarios.'], wait: ['Esperar a que baje', 'Se pierden reservas y la gente protesta.'] } },
  'harvest-good': { title: 'Buena cosecha', text: 'El año ha sido generoso: los graneros rebosan y el trigo se abarata.' },
  drought: { title: 'Sequía', text: 'Apenas llueve y el trigo escasea. Los precios suben.',
    options: { granaries: ['Abrir los graneros', 'Cuesta trigo.'], import: ['Comprar trigo fuera', 'Cuesta denarios.'] } },
  prodigy: { title: 'Prodigio', text: 'Se ha visto algo raro en el cielo y los sacerdotes piden consultar los augurios.',
    options: { augurs: ['Consultar a los augures', 'Cuesta denarios; el pueblo se tranquiliza.'], dismiss: ['Restar importancia', 'Algunos se inquietan.'] } },
  embassy: { title: 'Embajada', text: 'Una embajada extranjera llega a Roma con regalos y propuestas.',
    options: { welcome: ['Recibirla con honores', 'Cuesta denarios; mejora tu diplomacia.'], refuse: ['Rechazarla', 'Se enfría la relación con los vecinos.'] } },
  scandal: { title: 'Escándalo de un senador', text: 'Un senador es sorprendido en un asunto poco decoroso.',
    options: { prosecute: ['Procesarlo', 'Cuesta influencia, pero gusta al pueblo.'], cover: ['Encubrirlo', 'Ganas influencia entre los senadores; el pueblo se indigna.'] } },
  pirates: { title: 'Piratas', text: 'Los piratas hostigan tus rutas de comercio.',
    options: { patrol: ['Armar patrullas', 'Cuesta madera y denarios; baja el riesgo.'], ransom: ['Pagar rescate', 'Cuesta denarios; el riesgo sube después.'] } },
  mine: { title: 'Descubrimiento de una mina', text: 'Unos pastores descubren una veta de mineral cerca de tus tierras.',
    options: { exploit: ['Explotar la mina', 'Costea una explotación que aporta hierro durante veinte años.'], sell: ['Vender los derechos', 'Ingresos inmediatos.'] } },
  strike: { title: 'Agitación de la plebe', text: 'La plebe amenaza con abandonar el trabajo hasta que se atiendan sus quejas.',
    options: { concede: ['Atender sus quejas', 'Cuesta trigo; la plebe se calma.'], repress: ['Reprimir', 'El orden vuelve, el rencor también.'] } },
  vestal: { title: 'Vestal acusada', text: 'Una vestal es acusada de faltar a sus votos. La ciudad espera una decisión.',
    options: { trial: ['Juicio público', 'El Senado gana peso; la ciudad queda alterada.'], absolve: ['Absolverla', 'Se calma la ciudad; el Senado protesta.'] } },
  philosopher: { title: 'Un filósofo griego llega a Roma', text: 'Un filósofo griego llega a Roma y da lecciones a la juventud.',
    options: { welcome: ['Acogerlo', 'Sube la investigación y la cultura durante años.'], ignore: ['Ignorarlo', 'Sin consecuencias.'] } },
}

// Epílogo (§15). Se compone con los hechos de la partida; cada tramo tiene una variante por nivel.
export const epilogueText = {
  victoryTitle: 'Roma sigue en pie',
  defeatTitle: 'La caída de Roma',
  victory: 'Es el año 476. En la historia real, el 4 de septiembre de este año se depone a Rómulo Augústulo y cae el Imperio romano de Occidente. En la tuya, Roma sigue en pie y la historia sigue otro camino.',
  defeat: (year: string) => `En el año ${year}, Roma cae en manos de sus enemigos. La ciudad que nació en el Palatino queda ya solo en la memoria de otros pueblos.`,
  /** [mínimo de regiones, texto]; se usa el último cuyo mínimo se alcanza. */
  size: [
    [0, (n: number, names: string) => `Tu dominio se reduce a ${n === 1 ? 'una sola región' : `${n} regiones`}${names}.`],
    [2, (n: number, names: string) => `Gobiernas una ciudad-estado con ${n} regiones${names}.`],
    [6, (n: number, names: string) => `Eres una potencia regional: ${n} regiones${names} reconocen tu autoridad.`],
    [14, (n: number, names: string) => `Tu imperio domina buena parte del Mediterráneo: ${n} regiones${names}.`],
    [30, (n: number, names: string) => `Tu imperio abarca casi todo el mundo conocido: ${n} regiones${names}.`],
  ] as readonly (readonly [number, (n: number, names: string) => string])[],
  population: (people: string) => `Roma cuenta con ${people} habitantes.`,
  happiness: [
    [0, 'El pueblo vive entre el hambre y el descontento; los motines son parte de la vida diaria.'],
    [40, 'El pueblo lleva una vida difícil, pero soporta su suerte.'],
    [60, 'Roma vive una paz razonable: panem et circenses, con más pan que circo.'],
    [80, 'Pocas ciudades antiguas fueron tan felices: el pueblo bendice tu nombre.'],
  ] as readonly (readonly [number, string])[],
  faith: [
    [0, 'Los templos languidecen.'],
    [40, 'Los dioses reciben su parte de sacrificios.'],
    [70, 'La devoción es grande y los sacerdotes gozan de respeto.'],
  ] as readonly (readonly [number, string])[],
  senate: [
    [0, 'El Senado es una sombra, sin voz ni peso.'],
    [40, 'El Senado conserva su prestigio, aunque ya no manda.'],
    [70, 'El Senado vive una edad dorada de influencia.'],
  ] as readonly (readonly [number, string])[],
  flags: {
    'empire-holds': 'El Imperio de Occidente supera la fecha en que, en la historia real, se deshizo.',
    'christian-sign': 'La nueva fe se ha abierto paso en el Imperio.',
    constantinople: 'El Este tiene una nueva capital, Constantinopla.',
    'lex-gabinia': 'Los piratas fueron barridos del mar, como en tiempos de Pompeyo.',
    razed: 'Cartago fue arrasada y su recuerdo se convirtió en advertencia.',
    republic: 'Roma fue república antes que imperio.',
    'citizenship-italics': 'Italia entera fue romana por derecho propio desde la Guerra Social.',
  } as Record<string, string>,
  score: (n: number) => `${new Intl.NumberFormat('es-ES').format(n)} puntos`,
}

/** Textos de las páginas del sistema «world» (mapa, amenazas, esdeveniments, final). */
export const worldUi = {
  eventTitle: 'Suceso', noEvent: 'No hay decisiones pendientes.',
  chosen: (title: string, label: string) => `${title}: ${label}.`,
  cantAfford: 'No tienes recursos para esa opción.',
  noBattle: 'El campo de batalla todavía no está preparado.',
  noArmyPage: 'La gestión de ejércitos todavía no está disponible.',
  badTarget: 'Esa región no se puede atacar.',
  badRequest: 'Ese ejército ya no está en el mapa.',
  threat: {
    title: 'Ejército enemigo', kicker: 'Plaza asediada',
    text: (faction: string, region: string, lo: number, hi: number, men?: number, siege = true) =>
      `El ejército de ${faction}, de fuerza estimada ${lo === hi ? num(lo) : `${num(lo)}–${num(hi)}`}${men ? ` (unos ${men} soldados)` : ''}, ${siege ? 'asedia' : 'amenaza'} ${region}.`,
    auto: 'Si no actúas, tu guarnición resistirá por su cuenta y el resultado quedará en manos del azar.',
    defend: 'Defender la plaza', ignore: 'Dejar que se resuelva solo',
  },
  region: { title: 'Ficha de región', back: 'Volver al mapa', garrison: 'Defensa estimada' },
  ending: {
    kicker: 'Epílogo', close: 'Cerrar', noMore: 'El calendario de la partida llega hasta el año 476; la historia ya no avanza más.',
    rank: 'Rango', lines: 'Desglose',
  },
} as const
