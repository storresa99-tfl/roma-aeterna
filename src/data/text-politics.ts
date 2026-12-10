// Textos del jugador (castellano) de héroes, Senado y diplomacia. Los nombres, rasgos y habilidades de héroes,
// leyes, rivales y misiones viven junto a sus datos (data/heroes.ts, laws.ts, politics.ts).
import type { FactionId, RegionId } from '../game/contracts'
import type { HeroRole } from './heroes'
import type { MissionGoal, RivalAction, RivalResponse, SenateFactionId } from './politics'

export const yearLabel = (y: number) => y < 0 ? `${-y} a. C.` : `${y} d. C.`

export const regionName: Record<RegionId, string> = {
  roma: 'Roma', latium: 'Lacio', sabina: 'Sabina', veii: 'Veyes', etruria: 'Etruria', umbria: 'Umbría', picenum: 'Piceno',
  samnium: 'Samnio', campania: 'Campania', apulia: 'Apulia', lucania: 'Lucania', bruttium: 'Bruttium', tarentum: 'Tarento',
  cisalpina: 'Galia Cisalpina', liguria: 'Liguria', sicilia: 'Sicilia', sardinia: 'Cerdeña', illyria: 'Iliria',
  citerior: 'Hispania Citerior', ulterior: 'Hispania Ulterior', lusitania: 'Lusitania', africa: 'África', numidia: 'Numidia',
  mauretania: 'Mauritania', macedonia: 'Macedonia', achaea: 'Acaya', epirus: 'Epiro', asia: 'Asia', pontus: 'Ponto',
  cappadocia: 'Capadocia', cilicia: 'Cilicia', syria: 'Siria', judaea: 'Judea', aegyptus: 'Egipto', cyrenaica: 'Cirenaica',
  narbonensis: 'Galia Narbonense', gallia: 'Galia', germania: 'Germania', britannia: 'Britania', raetia: 'Recia',
  pannonia: 'Panonia', dacia: 'Dacia', thracia: 'Tracia', armenia: 'Armenia', mesopotamia: 'Mesopotamia', arabia: 'Arabia',
}
const buildingName: Record<string, string> = {
  wall: 'la muralla', granary: 'el granero', forum: 'el Foro', house: 'las casas', farm: 'la granja', aqueduct: 'un acueducto',
}
export const goalText = (g: MissionGoal) =>
  g.kind === 'conquer' ? `Conquista ${regionName[g.region]}`
    : g.kind === 'build' ? `Mejora ${buildingName[g.building] ?? g.building} hasta el nivel ${g.level}`
      : g.kind === 'send' ? `Envía ${g.troops.toLocaleString('es-ES')} hombres a ${regionName[g.region]}`
        : g.treaty === 'peace' ? `Firma la paz con ${dipText.actor[g.faction]}` : `Pacta una alianza con ${dipText.actor[g.faction]}`

export const heroText = {
  notAvailable: 'Este personaje todavía no ha llegado a Roma.',
  noGlory: (n: number) => `Hacen falta ${n} de gloria para reclutarlo.`,
  recruited: (n: string) => `${n} entra al servicio de Roma.`,
  notRecruited: 'No está a tu servicio.',
  assigned: (n: string, r: HeroRole) => r === 'idle' ? `${n} queda en reserva.` : `${n} es ahora ${uiText.role[r].toLowerCase()}.`,
  known: 'Ya conoce ese talento.',
  noPoints: 'No le quedan puntos de talento: gana un nivel.',
  needs: (n: string) => `Antes necesita «${n}».`,
  learned: (n: string) => `Aprende el talento «${n}».`,
  cooling: (n: number) => `La habilidad se recarga en ${n} ${n === 1 ? 'año' : 'años'}.`,
  used: (n: string) => `Habilidad usada: ${n}.`,
  fell: (n: string) => `${n} cae en batalla.`,
  died: (n: string) => `${n} muere de viejo. Roma guarda luto.`,
  appeared: (n: string, legendary?: boolean) => legendary ? `Según la tradición, ${n} aparece en la historia de Roma.` : `${n} se hace notar en Roma y puede ser reclutado.`,
}

export const senateText = {
  unknownLaw: 'Esa ley no existe.',
  lawBlocked: {
    enacted: 'Esa ley ya está aprobada.', early: 'Todavía no es el momento histórico de esta ley.',
    retry: 'El Senado acaba de rechazarla: espera unos años.', needs: 'Antes hay que aprobar otra ley.',
    veto: 'Un rival ha vetado las votaciones por ahora.',
  },
  noInfluence: (n: number) => `Hacen falta ${n} de influencia.`,
  lawPassed: (n: string, v: number) => `${n}: aprobada con un ${v} % a favor.`,
  lawFailed: (n: string, v: number, need: number) => `${n}: rechazada (${v} % a favor, hacía falta ${need} %).`,
  noRival: 'No hay ningún rival al que responder.',
  responseNotNow: 'Esa respuesta no es posible en esta época.',
  responseFailed: (n: string, r: RivalResponse) => `${uiText.responseFail[r]} ${n} sale reforzado.`,
  responseDone: (n: string, r: RivalResponse) => `${n}: ${uiText.responseOk[r]}`,
  conspiracy: 'Pero corre el rumor de una conspiración contra ti.',
  heroSympathy: (n: number) => `Todas las facciones ganan ${n} de simpatía.`,
  heroWar: 'El Senado está más dispuesto a declarar la guerra.',
  heroAgrarian: 'La plebe te aplaude; la aristocracia te mira con recelo.',
  heroEliminate: (n: string) => `${n} desaparece de la vida política.`,
  heroConspiracy: 'La conspiración queda desbaratada.',
  heroNoConspiracy: 'No había ninguna conspiración en marcha.',
  noHeirYet: 'Todavía no hay sucesión que ordenar.',
  hasHeir: 'Ya has designado heredero.',
  heirNamed: (n: string) => `Designas como heredero a tu ${n.toLowerCase()}.`,
  noCoins: 'Indica una cantidad de denarios.',
  noGuard: 'En esta época no hay guardia que pagar.',
  donative: (n: number) => `Donativo de ${n} denarios a la guardia y las legiones.`,
  handover: (why: 'death' | 'coup', heir: string | undefined, crisis: boolean) =>
    why === 'coup' ? `La guardia te derriba. ${heir ? `Continúa tu ${heir.toLowerCase()}, entre disturbios.` : 'Un nuevo gobernante es aclamado entre disturbios.'}`
      : heir ? `El gobernante muere. Le sucede su ${heir.toLowerCase()}${crisis ? ', pero el ejército no lo respalda: hay crisis.' : ' sin sobresaltos.'}`
        : 'El gobernante muere sin heredero. Se abre un interregno y se pierde influencia.',
  designateHeir: 'Envejeces y no tienes heredero: conviene designar uno.',
  threat: (n: string, a: RivalAction) => `${n} ${uiText.threatText[a]}`,
  threatLanded: (n: string, a: RivalAction) => `${n}: ${uiText.threatEffect[a]}`,
  missionNew: (g: MissionGoal, years: number) => `El Senado te encarga: ${goalText(g).toLowerCase()} en ${years} años.`,
  missionDone: (g: MissionGoal, r: { influence: number; glory: number; coins: number }) =>
    `Misión cumplida (${goalText(g).toLowerCase()}): +${r.influence} de influencia, +${r.glory} de gloria y ${r.coins} denarios.`,
  missionFailed: (g: MissionGoal, p: { influence: number; sympathy: number }) =>
    `Misión fallida (${goalText(g).toLowerCase()}): −${p.influence} de influencia y las facciones te miran peor.`,
  newEra: (ids: SenateFactionId[]) => `Cambia el reparto de fuerzas: ${ids.map(i => uiText.faction[i]).join(', ')}.`,
}

export const dipText = {
  actor: {
    etruscans: 'Etruscos', latins: 'Latinos', sabines: 'Sabinos', volsci: 'Volscos', samnites: 'Samnitas', gauls: 'Galos',
    italiots: 'Griegos del sur', epirus: 'Epiro (Pirro)', carthage: 'Cartago', macedon: 'Macedonia', seleucids: 'Imperio seléucida',
    ptolemies: 'Egipto ptolemaico', numidians: 'Numidia', iberians: 'Íberos', lusitanians: 'Lusitanos', illyrians: 'Ilirios',
    pontus: 'Ponto', parthia: 'Partia', germans: 'Germanos', britons: 'Britanos', dacians: 'Dacios', sassanids: 'Persia sasánida',
    goths: 'Godos', alamanni: 'Alamanes', franks: 'Francos', vandals: 'Vándalos', huns: 'Hunos', palmyra: 'Palmira',
    gallicEmpire: 'Imperio galo', eastRome: 'Imperio de Oriente', pirates: 'Piratas',
  } as Record<FactionId, string>,
  noCoins: (n: number) => `Hacen falta ${n} denarios.`,
  atWar: 'Estáis en guerra.', alreadyWar: 'Ya estáis en guerra.', notAtWar: 'No estáis en guerra: no hay paz que firmar.',
  embassyRecent: 'Acabas de enviar una embajada: espera un par de años.',
  already: 'Ya existe ese acuerdo.', allied: 'No puedes exigir tributo a un aliado.',
  needsAttitude: (n: number) => `Necesita una actitud de al menos ${n}.`,
  marriageEra: 'Los matrimonios políticos llegan con la República tardía.',
  federateEra: 'Solo en el Bajo Imperio se acepta a pueblos como federados.',
  embassy: (n: string, g: number) => `Tu embajada es bien recibida por ${n}: actitud +${g}.`,
  refused: (n: string, a: string) => `${n} rechaza tu propuesta (${uiText.dipAction[a] ?? a}).`,
  signed: (n: string, k: string) => `${n} acepta: ${uiText.treaty[k] ?? k}.`,
  peace: (n: string, c: string) => `Paz con ${n}${c === 'weTribute' ? ' a cambio de pagarle tributo' : c === 'theyTribute' ? ', con tributo a tu favor' : c === 'hostages' ? ', con intercambio de rehenes' : ''}.`,
  tributeIn: (n: string, a: number) => `${n} acepta pagarte ${a} denarios al año.`,
  tributeOut: (n: string, a: number) => `Pagarás a ${n} ${a} denarios al año.`,
  war: (n: string) => `Declaras la guerra a ${n}. Se rompen todos los acuerdos.`,
  noDemand: 'Esa exigencia ya no existe.',
  refusedWar: (n: string) => `Rechazas la exigencia de ${n} y su respuesta es la guerra.`,
  demandRefused: (n: string) => `Rechazas la exigencia de ${n}: su actitud empeora.`,
  expired: (n: string, k: string) => `Se acaba el acuerdo con ${n}: ${uiText.treaty[k] ?? k}.`,
  foederatiRevolt: (n: string) => `Los federados ${n.toLowerCase()} se rebelan contra Roma.`,
  aiWar: (n: string) => `${n} te declara la guerra.`,
  demand: (n: string, a: number) => `${n} ve con malos ojos tu debilidad y exige ${a} denarios al año.`,
}

export const uiText = {
  faction: Object.fromEntries(([
    ['ancianos', 'Ancianos'], ['familias', 'Familias'], ['patricios', 'Patricios'], ['plebeyos', 'Plebeyos'],
    ['caballeros', 'Caballeros'], ['optimates', 'Optimates'], ['populares', 'Populares'], ['senado', 'Senado'],
    ['ejercito', 'Ejército'], ['pretorianos', 'Pretorianos'], ['plebe', 'Plebe'], ['corte', 'Corte'], ['obispos', 'Obispos'],
  ] as [SenateFactionId, string][])) as Record<SenateFactionId, string>,
  role: { general: 'General', governor: 'Gobernador', magistrate: 'Magistrado', idle: 'En reserva' } as Record<HeroRole, string>,
  responseOk: {
    pact: 'pacta contigo y deja de hostigarte.', buy: 'acepta tu dinero y pierde fuerza.', discredit: 'queda desacreditado.',
    send: 'parte hacia una provincia lejana.', exile: 'es desterrado de Roma.', eliminate: 'es eliminado.',
  } as Record<RivalResponse, string>,
  responseFail: {
    pact: 'Rechaza tu pacto.', buy: 'Rechaza el soborno.', discredit: 'Tu acusación no prospera.',
    send: 'Se niega a marchar.', exile: 'El destierro fracasa.', eliminate: 'El golpe falla.',
  } as Record<RivalResponse, string>,
  responseName: {
    pact: 'Pactar', buy: 'Comprar', discredit: 'Desacreditar', send: 'Enviar lejos', exile: 'Desterrar', eliminate: 'Eliminar',
  } as Record<RivalResponse, string>,
  threatText: {
    veto: 'prepara un veto contra tus leyes.', trial: 'te prepara un juicio.', sabotage: 'trama sabotear tus rutas comerciales.',
    buyVotes: 'compra votos en el Senado.', raiseArmy: 'levanta un ejército contra ti.', usurp: 'conspira para proclamarse emperador.',
  } as Record<RivalAction, string>,
  threatEffect: {
    veto: 'su veto paraliza las votaciones.', trial: 'sales malparado del juicio: pierdes influencia y apoyo.',
    sabotage: 'sus agentes sabotean tu comercio.', buyVotes: 'sus sobornos enfrían a las facciones.',
    raiseArmy: 'estalla la guerra civil.', usurp: 'se proclama emperador y se abre una crisis.',
  } as Record<RivalAction, string>,
  dipAction: {
    embassy: 'Embajada', allyMilitary: 'Alianza militar', allyCommercial: 'Alianza comercial', peace: 'Paz',
    demandTribute: 'Exigir tributo', payTribute: 'Pagar tributo', hostages: 'Rehenes', marriage: 'Matrimonio político',
    declareWar: 'Declarar guerra', federate: 'Federar',
  } as Record<string, string>,
  treaty: {
    allianceMilitary: 'alianza militar', allianceCommercial: 'alianza comercial', peace: 'paz', tributeIn: 'tributo a tu favor',
    tributeOut: 'tributo que pagas', hostages: 'intercambio de rehenes', marriage: 'matrimonio político', foederati: 'federados',
  } as Record<string, string>,
  stance: { aggressive: 'Agresivo', trader: 'Comerciante', defensive: 'Defensivo' } as Record<string, string>,
  peaceCondition: { none: 'Paz simple', weTribute: 'Paz pagando tributo', theyTribute: 'Paz con tributo a tu favor', hostages: 'Paz con rehenes' } as Record<string, string>,
  heirKind: { adopted: 'Hijo adoptivo', son: 'Hijo de sangre', general: 'General afín' } as Record<string, string>,
  heroes: {
    title: 'Héroes', glory: 'Gloria', available: 'Disponibles', service: 'Al servicio de Roma', fallen: 'Caídos',
    recruit: 'Reclutar', level: 'Nivel', ability: 'Habilidad', ready: 'Lista', talents: 'Talentos', hideTalents: 'Ocultar talentos',
    points: (n: number) => `${n} ${n === 1 ? 'punto' : 'puntos'} de talento`, learn: 'Aprender', learned: 'Aprendido',
    locked: 'Bloqueado', legendary: 'Según la tradición', empty: 'Aún no hay héroes disponibles.', noService: 'No tienes héroes a tu servicio.',
    cooldown: (n: number) => `Recarga: ${n} ${n === 1 ? 'año' : 'años'}`, active: (n: number) => `Activa: ${n} ${n === 1 ? 'año' : 'años'}`,
    battle: 'caído en batalla', age: 'de viejo', cost: (n: number) => `${n} de gloria`, uncertain: 'Fechas aproximadas',
    branch: { military: 'Militar', government: 'Gobierno', politics: 'Política' },
    pathLabel: { infantry: 'Infantería', cavalry: 'Caballería', ranged: 'Distancia', naval: 'Naval' } as Record<string, string>,
  },
  senate: {
    title: 'Senado', influence: 'Influencia', income: (n: number) => `+${n} al año`, factions: 'Facciones', laws: 'Leyes',
    mission: 'Misión del Senado', noMission: 'El Senado no te pide nada por ahora.', deadline: (y: number) => `Plazo: año ${y < 0 ? `${-y} a. C.` : `${y} d. C.`}`,
    reward: 'Recompensa', penalty: 'Si fallas', rivals: 'Rivales políticos', noRivals: 'No hay rivales activos.', propose: 'Proponer',
    proposeSpend: (n: number) => `Proponer con +${n}`, forecast: (p: number) => `Previsión: ${p} % a favor`, chance: (p: number) => `Éxito ${p} %`,
    needed: (p: number) => `hacen falta ${p} %`, cost: (n: number) => `Coste ${n}`, enacted: 'Aprobada', ruler: 'Gobierno', age: (n: number) => `${n} años de edad`,
    heir: 'Heredero', noHeir: 'Sin heredero designado', designate: 'Designar heredero', donative: 'Donativo', donativeBtn: (n: number) => `Donativo ${n}`,
    crisis: (n: number) => `En crisis ${n} ${n === 1 ? 'año' : 'años'}`, status: { early: 'Aún no', veto: 'Vetada', retry: 'Rechazada hace poco', needs: 'Falta otra ley' } as Record<string, string>,
    threat: 'Amenaza', power: 'Poder', away: 'Lejos de Roma', allied: 'Pactado', answerBy: (y: number) => `Responde antes del ${y < 0 ? `${-y} a. C.` : `${y} d. C.`}`,
    uncertain: 'Fecha aproximada', progress: 'Progreso', respond: 'Respuesta',
    tabs: { state: 'Estado', laws: 'Leyes', rivals: 'Rivales', ruler: 'Gobierno' } as Record<string, string>,
  },
  diplo: {
    title: 'Diplomacia', attitude: 'Actitud', strength: 'Fuerza', weaker: 'Más débil', similar: 'Parecida', stronger: 'Más fuerte',
    war: 'En guerra', demands: 'Exigencias', accept: 'Aceptar', refuse: 'Rechazar', empty: 'Ningún pueblo a la vista.', coins: 'Denarios',
    chance: (p: number) => `${p} %`, tribute: (n: number) => `${n} denarios/año`, until: (y: number) => `hasta ${y < 0 ? `${-y} a. C.` : `${y} d. C.`}`,
    demandText: (n: string, a: number) => `${n} exige ${a} denarios al año.`, peaceWith: 'Paz con condiciones', troops: (n: number) => `${n} soldados`,
    declareWar: 'Declarar la guerra', confirmWar: '¿Seguro? Confirmar la guerra', cancel: 'Cancelar',
    warWarning: (n: string) => `Declarar la guerra a ${n} rompe todos los tratados y no se puede deshacer.`,
  },
}
