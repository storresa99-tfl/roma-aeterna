import { num } from './numbers'
// Textos del jugador (castellano) de héroes, Senado y diplomacia. Los nombres, rasgos y habilidades de héroes,
// leyes, rivales y misiones viven junto a sus datos (data/heroes.ts, laws.ts, politics.ts).
import type { FactionId, RegionId } from '../game/contracts'
import type { HeroRole } from './heroes'
import { agree as ag } from './agree'
import type { MissionGoal, RivalAction, RivalResponse, SenateFactionId } from './politics'
import { landLinks } from './regions'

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
  barracks: 'el cuartel', stables: 'las cuadras', smithy: 'la herrería', port: 'el puerto',
  library: 'la biblioteca', curia: 'la curia',
}
/** Regiones a las que no se llega por tierra desde Roma: islas y costas lejanas (hace falta Puerto y flota). */
const byLand = (() => {
  const seen = new Set<string>(['roma'])
  for (const id of seen) for (const next of landLinks[id as RegionId] ?? []) seen.add(next)
  return seen
})()
export const overseas = (region: RegionId) => !byLand.has(region)
export const goalText = (g: MissionGoal) =>
  g.kind === 'conquer' ? `Conquista ${regionName[g.region]}${overseas(g.region) ? ' · por mar: hace falta un Puerto y una flota' : ''}`
    : g.kind === 'build' ? `Mejora ${buildingName[g.building] ?? g.building} hasta el nivel ${g.level}`
      : g.kind === 'send' ? `Envía ${g.troops.toLocaleString('es-ES')} hombres a ${regionName[g.region]}`
        : g.treaty === 'peace' ? `Firma la paz con ${dipText.actor[g.faction]}` : `Pacta una alianza con ${dipText.actor[g.faction]}`

export const heroText = {
  notAvailable: 'Este personaje todavía no ha llegado a Roma.',
  noGlory: (n: number) => `Hacen falta ${num(n)} de gloria para reclutarlo.`,
  recruited: (n: string) => `${n} entra al servicio de Roma.`,
  notRecruited: 'No está a tu servicio.',
  assigned: (n: string, r: HeroRole) => r === 'idle' ? `${n} queda en reserva.` : `${n} es ahora ${uiText.role[r].toLowerCase()}.`,
  known: 'Ya conoce ese talento.',
  noPoints: 'No le quedan puntos de talento: gana un nivel.',
  needs: (n: string) => `Antes necesita «${n}».`,
  learned: (n: string) => `Aprende el talento «${n}».`,
  cooling: (n: number) => `La habilidad se recarga en ${num(n)} ${n === 1 ? 'año' : 'años'}.`,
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
  noInfluence: (n: number) => `Hacen falta ${num(n)} de influencia.`,
  lawPassed: (n: string, v: number) => `${n}: aprobada con un ${v} % a favor.`,
  lawFailed: (n: string, v: number, need: number) => `${n}: rechazada (${v} % a favor, hacía falta ${need} %).`,
  noRival: 'No hay ningún rival al que responder.',
  responseNotNow: 'Esa respuesta no es posible en esta época.',
  responseFailed: (n: string, r: RivalResponse) => `${uiText.responseFail[r]} ${n} sale reforzado.`,
  responseDone: (n: string, r: RivalResponse) => `${n}: ${uiText.responseOk[r]}`,
  conspiracy: 'Pero corre el rumor de una conspiración contra ti.',
  heroSympathy: (n: number) => `Todas las facciones ganan ${num(n)} de simpatía.`,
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
  donative: (n: number) => `Donativo de ${num(n)} denarios a la guardia y las legiones.`,
  handover: (why: 'death' | 'coup', heir: string | undefined, crisis: boolean) =>
    why === 'coup' ? `La guardia te derriba. ${heir ? `Continúa tu ${heir.toLowerCase()}, entre disturbios.` : 'Un nuevo gobernante es aclamado entre disturbios.'}`
      : heir ? `El gobernante muere. Le sucede su ${heir.toLowerCase()}${crisis ? ', pero el ejército no lo respalda: hay crisis.' : ' sin sobresaltos.'}`
        : 'El gobernante muere sin heredero. Se abre un interregno y se pierde influencia.',
  designateHeir: 'Envejeces y no tienes heredero: conviene designar uno.',
  threat: (n: string, a: RivalAction) => `${n} ${uiText.threatText[a]}`,
  threatLanded: (n: string, a: RivalAction) => `${n}: ${uiText.threatEffect[a]}`,
  missionNew: (g: MissionGoal, years: number, p?: { influence: number }) => `El Senado te encarga: ${goalText(g).toLowerCase()} en ${years} años.${p ? ` Si fallas: −${num(p.influence)} de influencia.` : ''}`,
  missionWithdrawn: (g: MissionGoal) => `El Senado retira la misión (${goalText(g).toLowerCase()}): ya no es viable. Sin penalización.`,
  missionWarn: (g: MissionGoal, p: { influence: number }) => `Queda un año para la misión del Senado (${goalText(g).toLowerCase()}). Si fallas: −${num(p.influence)} de influencia.`,
  missionDone: (g: MissionGoal, r: { influence: number; glory: number; coins: number }) =>
    `Misión cumplida (${goalText(g).toLowerCase()}): +${num(r.influence)} de influencia, +${num(r.glory)} de gloria y ${num(r.coins)} denarios.`,
  missionFailed: (g: MissionGoal, p: { influence: number; sympathy: number }) =>
    `Misión fallida (${goalText(g).toLowerCase()}): −${num(p.influence)} de influencia y las facciones te miran peor.`,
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
  noCoins: (n: number) => `Hacen falta ${num(n)} denarios.`,
  atWar: 'Estáis en guerra.', alreadyWar: 'Ya estáis en guerra.', notAtWar: 'No estáis en guerra: no hay paz que firmar.',
  embassyRecent: 'Ya enviaste una embajada este año.',
  already: 'Ya existe ese acuerdo.', allied: 'No puedes exigir tributo a un aliado.', covered: 'Ya hay un pacto más fuerte.',
  needsEsteem: (n: number) => `Necesita una estima de al menos ${num(n)}.`,
  needsRatio: 'Solo se somete quien te ve mucho más fuerte.',
  peaceNeeds: 'Con tan mala estima solo aceptan la paz con tributo o rehenes.',
  peaceOnly: 'Solo aceptan paz o rescate.',
  marriageEra: 'Los matrimonios políticos llegan con el Imperio.',
  noAnnex: 'Hace falta una lealtad de 90 o más.', noTreaty: 'Ese tratado ya no existe.',
  embassy: (n: string, g: number) => `Tu embajada es bien recibida por ${n}: estima +${g}.`,
  embassyCalm: (n: string, g: number) => `Tu embajada calma a ${n}: se enfrían los rumores (estima +${g}).`,
  refused: (n: string, a: string) => `${n} ${ag(n, 'rechaza', 'rechazan')} tu propuesta (${uiText.dipAction[a] ?? a}).`,
  signed: (n: string, k: string) => `${n} ${ag(n, 'acepta', 'aceptan')}: ${uiText.treaty[k] ?? k}.`,
  peace: (n: string, c: string) => `Paz con ${n}${c === 'weTribute' ? ' pagándole tributo' : c === 'theyTribute' ? ', con tributo a tu favor' : c === 'hostages' ? ', con rehenes' : ''}.`,
  tributeIn: (n: string, a: number) => `${n} ${ag(n, 'acepta', 'aceptan')} pagarte ${num(a)} denarios al año.`,
  tributeOut: (n: string, a: number) => `Pagarás a ${n} ${num(a)} denarios al año.`,
  client: (n: string, a: number) => `${n} ${ag(n, 'se somete', 'se someten')} como ${ag(n, 'cliente', 'clientes')}: ${ag(n, 'te paga', 'te pagan')} ${num(a)} denarios al año y ${ag(n, 'te da', 'te dan')} tropas.`,
  annexed: (n: string) => `${n} ${ag(n, 'pasa a ser provincia romana', 'pasan a ser provincia romana')}.`,
  war: (n: string, loss: number) => `Declaras la guerra a ${n}.${loss ? ` Rompes pactos: Fides −${num(loss)}.` : ''}`,
  broke: (n: string, k: string, loss: number) => `Rompes ${uiText.treaty[k] ?? k} con ${n}: Fides −${num(loss)}.`,
  brokeTribute: (n: string, loss: number) => `Dejas de pagar a ${n}: es la guerra. Fides −${num(loss)}.`,
  released: (n: string, k: string) => `Se acaba ${uiText.treaty[k] ?? k} con ${n}.`,
  fidesLost: (n: string, loss: number) => `Atacas a ${n} rompiendo vuestros pactos: Fides −${num(loss)}.`,
  fidesLevel: (l: string) => l === 'low' ? 'Tu Fides es baja: nadie se fía de la palabra de Roma.' : l === 'high' ? 'Tu Fides es alta: Roma cumple su palabra.' : 'Tu Fides vuelve a ser normal.',
  temperShift: (n: string, d: number) => d > 0 ? `${n} ${ag(n, 'sale envalentonado: más belicoso', 'salen envalentonados: más belicosos')}.` : `${n} ${ag(n, 'sale escarmentado: menos belicoso', 'salen escarmentados: menos belicosos')}.`,
  leader: (n: string, key: string, d: number) => key === 'temper'
    ? `${n} ${ag(n, 'tiene', 'tienen')} un nuevo cabecilla: ${d > 0 ? ag(n, 'más belicoso', 'más belicosos') : ag(n, 'menos belicoso', 'menos belicosos')}.` : `${n} ${ag(n, 'tiene', 'tienen')} un nuevo cabecilla: ${d > 0 ? ag(n, 'más leal', 'más leales') : ag(n, 'menos fiable', 'menos fiables')}.`,
  noDemand: 'Esa exigencia ya no existe.', noRequest: 'Esa petición ya no existe.',
  refusedWar: (n: string) => `Rechazas la exigencia de ${n} y su respuesta es la guerra.`,
  demandRefused: (n: string) => `Rechazas la exigencia de ${n}: su estima baja.`,
  expired: (n: string, k: string) => `Se acaba el acuerdo con ${n}: ${uiText.treaty[k] ?? k}.`,
  expiring: (n: string, k: string) => `El acuerdo con ${n} (${uiText.treaty[k] ?? k}) caduca en 1 año.`,
  rumor: (n: string, other?: string) => other ? `Rumores: ${n} ${ag(n, 'habla', 'hablan')} con ${other}.` : `Rumores: ${n} ${ag(n, 'intriga', 'intrigan')} contra Roma.`,
  betrayal: (n: string) => `${n} ${ag(n, 'traiciona el pacto y te declara', 'traicionan el pacto y te declaran')} la guerra.`,
  aiWar: (n: string) => `${n} ${ag(n, 'te declara', 'te declaran')} la guerra.`,
  demand: (n: string, a: number) => `${n} ${ag(n, 've tu debilidad y exige', 'ven tu debilidad y exigen')} ${num(a)} denarios al año.`,
  clientRevolt: (n: string) => `${n} ${ag(n, 'se rebela contra Roma y deja de ser cliente', 'se rebelan contra Roma y dejan de ser clientes')}.`,
  clientWarn: (n: string, l: number) => `Lealtad de ${n}: ${num(l)}. Puede rebelarse.`,
  clientAnnex: (n: string, l: number) => `Lealtad de ${n}: ${num(l)}. Ya puedes anexionarlo.`,
  helpAsk: (n: string, against?: string) => `${n} ${ag(n, 'te pide', 'te piden')} ayuda${against ? ` contra ${against}` : ''}.`,
  helpYes: (n: string) => `Ayudas a ${n}: Fides +5 y su estima sube.`,
  helpNo: (n: string) => `Ignoras a ${n}: Fides −10.`,
  helpBreak: (n: string) => `Ignoras a ${n} y rompe la alianza. Fides −10.`,
  more: (n: number) => `+${num(n)} noticias de diplomacia.`,
  blocForm: (a: string, b: string) => `Nuevo bloque: ${a} y ${b} se unen.`,
  blocBreak: (a: string, b: string) => `Se rompe el bloque de ${a} y ${b}.`,
  rivalForm: (a: string, b: string) => `${a} y ${b} se declaran enemigos.`,
  joinWar: (n: string, ally: string) => `${n} ${ag(n, 'se une', 'se unen')} a la guerra de ${ally} contra Roma.`,
  offer: (n: string, tribute: number, hostages: boolean) => `${n} ${ag(n, 'pide', 'piden')} la paz${tribute || hostages ? `: ${ag(n, 'ofrece', 'ofrecen')} ${[tribute ? `${num(tribute)} denarios al año` : '', hostages ? 'rehenes' : ''].filter(Boolean).join(' y ')}` : ''}.`,
  offerYes: (n: string, tribute: number, hostages: boolean) => `Paz con ${n}${tribute ? `: ${ag(n, 'te pagará', 'te pagarán')} ${num(tribute)} denarios al año` : ''}${hostages ? `${tribute ? ' y' : ':'} ${ag(n, 'entrega', 'entregan')} rehenes` : ''}.`,
  offerNo: (n: string) => `Rechazas la paz de ${n}: la guerra sigue.`,
  offerExpired: (n: string) => `La oferta de paz de ${n} caduca sin respuesta.`,
  noOffer: 'Esa oferta ya no existe.', noArrear: 'Ese impago ya no existe.',
  arrear: (n: string, a: number) => `${n} ${ag(n, 'no paga', 'no pagan')} su tributo (${num(a)} denarios).`,
  arrearLapsed: (n: string) => `Dejas pasar el impago de ${n}.`,
  arrearPaid: (n: string, a: number) => `${n} ${ag(n, 'paga', 'pagan')} lo que debía: ${num(a)} denarios.`,
  arrearRefused: (n: string) => `${n} ${ag(n, 'se niega a pagar y rompe', 'se niegan a pagar y rompen')} el tributo: su estima baja.`,
  arrearWar: (n: string) => `Declaras la guerra a ${n} por el tributo impagado.`,
  arrearForgiven: (n: string) => `Perdonas la deuda de ${n}: su estima sube.`,
  missed: (n: string, loss: number) => `No puedes pagar el tributo a ${n}: Fides −${num(loss)}.`,
  missedWar: (n: string, loss: number) => `Dejas de pagar a ${n} otra vez: ${ag(n, 'rompe el trato y te declara', 'rompen el trato y te declaran')} la guerra. Fides −${num(loss)}.`,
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
    embassy: 'Embajada', nap: 'No agresión', alliance: 'Alianza', peace: 'Paz', demandTribute: 'Exigir tributo', payTribute: 'Pagar tributo',
    client: 'Vasallaje', exchange: 'Intercambio', marriage: 'Matrimonio', declareWar: 'Declarar guerra', annex: 'Anexionar',
  } as Record<string, string>,
  treaty: {
    peace: 'paz', nap: 'no agresión', alliance: 'alianza', tributeIn: 'tributo a tu favor', tributeOut: 'tributo que pagas',
    client: 'cliente', marriage: 'matrimonio',
  } as Record<string, string>,
  stance: { aggressive: 'Agresivo', trader: 'Comerciante', defensive: 'Defensivo' } as Record<string, string>,
  peaceCondition: { none: 'Paz simple', weTribute: 'Pagando tributo', theyTribute: 'Con tributo a tu favor', hostages: 'Con rehenes' } as Record<string, string>,
  heirKind: { adopted: 'Hijo adoptivo', son: 'Hijo de sangre', general: 'General afín' } as Record<string, string>,
  heroes: {
    title: 'Héroes', glory: 'Gloria', available: 'Disponibles', service: 'Al servicio de Roma', fallen: 'Caídos',
    recruit: 'Reclutar', level: 'Nivel', ability: 'Habilidad', ready: 'Lista', talents: 'Talentos', hideTalents: 'Ocultar talentos',
    points: (n: number) => `${num(n)} ${n === 1 ? 'punto' : 'puntos'} de talento`, learn: 'Aprender', learned: 'Aprendido',
    locked: 'Bloqueado', legendary: 'Según la tradición', empty: 'Aún no hay héroes disponibles.', noService: 'No tienes héroes a tu servicio.',
    cooldown: (n: number) => `Recarga: ${num(n)} ${n === 1 ? 'año' : 'años'}`, active: (n: number) => `Activa: ${num(n)} ${n === 1 ? 'año' : 'años'}`,
    battle: 'caído en batalla', age: 'de viejo', cost: (n: number) => `${num(n)} de gloria`, uncertain: 'Fechas aproximadas',
    branch: { military: 'Militar', government: 'Gobierno', politics: 'Política' },
    pathLabel: { infantry: 'Infantería', cavalry: 'Caballería', ranged: 'Distancia', naval: 'Naval' } as Record<string, string>,
  },
  senate: {
    title: 'Senado', influence: 'Influencia', income: (n: number) => `+${num(n)} al año`, factions: 'Facciones', laws: 'Leyes',
    mission: 'Misión del Senado', noMission: 'El Senado no te pide nada por ahora.', deadline: (y: number) => `Plazo: año ${y < 0 ? `${-y} a. C.` : `${y} d. C.`}`,
    reward: 'Recompensa', penalty: 'Si fallas', rivals: 'Rivales políticos', noRivals: 'No hay rivales activos.', propose: 'Proponer',
    proposeSpend: (n: number) => `Proponer con +${num(n)}`, forecast: (p: number) => `Previsión: ${p} % a favor`, chance: (p: number) => `Éxito ${p} %`,
    needed: (p: number) => `hacen falta ${num(p)} %`, cost: (n: number) => `Coste ${n}`, enacted: 'Aprobada', ruler: 'Gobierno', age: (n: number) => `${n} años de edad`,
    heir: 'Heredero', noHeir: 'Sin heredero designado', designate: 'Designar heredero', donative: 'Donativo', donativeBtn: (n: number) => `Donativo ${num(n)}`,
    crisis: (n: number) => `En crisis ${num(n)} ${n === 1 ? 'año' : 'años'}`, status: { early: 'Aún no', veto: 'Vetada', retry: 'Rechazada hace poco', needs: 'Falta otra ley' } as Record<string, string>,
    threat: 'Amenaza', power: 'Poder', away: 'Lejos de Roma', allied: 'Pactado', answerBy: (y: number) => `Responde antes del ${y < 0 ? `${-y} a. C.` : `${y} d. C.`}`,
    uncertain: 'Fecha aproximada', progress: 'Progreso', respond: 'Respuesta',
    monarchy: 'Ahora, con el rey, la Curia te da influencia cada año, te encarga misiones y vota alguna ley, como la reforma del censo (hacia 578 a. C.). Los cargos y las facciones de la República llegan hacia 509 a. C., con la caída de Tarquinio.',
    factionsHint: 'Simpatía hacia Roma, de −100 a +100. Con 0 es neutral. Pesa en las votaciones de leyes.',
    noLawsYet: 'Todavía no hay leyes que votar. La reforma del censo se podrá proponer hacia 578 a. C.',
    mood: { ally: 'Afín', good: 'Favorable', neutral: 'Neutral', wary: 'Recelosa', hostile: 'Hostil' },
    tabs: { state: 'Estado', laws: 'Leyes', rivals: 'Rivales', ruler: 'Gobierno' } as Record<string, string>,
  },
  diplo: {
    title: 'Diplomacia', attitude: 'Estima', strength: 'Fuerza', weaker: 'Más débil que tú', similar: 'Parecida a ti', stronger: 'Más fuerte que tú',
    war: 'En guerra', demands: 'Exigencias', requests: 'Peticiones de ayuda', accept: 'Aceptar', refuse: 'Rechazar', empty: 'Ningún pueblo a la vista.', coins: 'Denarios',
    chance: (p: number) => `${num(p)} %`, tribute: (n: number) => `${n} denarios/año`, until: (y: number) => `hasta ${y < 0 ? `${-y} a. C.` : `${y} d. C.`}`,
    demandText: (n: string, a: number) => `${n} exige ${num(a)} denarios al año.`, peaceWith: 'Paz con condiciones', troops: (n: number) => `${n} soldados`,
    declareWar: 'Declarar la guerra', confirmWar: '¿Seguro? Confirmar la guerra', confirmBreak: 'Confirmar', cancel: 'Cancelar', back: 'Volver',
    warWarning: (n: string) => `Declarar la guerra a ${n} no se puede deshacer.`,
    warFides: (n: number) => `Romperás pactos: tu Fides bajará ${num(n)} puntos.`,
    why: '¿Por qué?', hideWhy: 'Ocultar', more: 'Más', pacts: 'Pactos', rumor: 'Rumores de traición',
    rumorNote: 'Corren rumores de traición. Una embajada puede calmarlos.', unlikely: 'Poco probable', ransom: 'Pagar rescate',
    fides: 'Fides', fidesTitle: 'Fides de Roma', fidesText: 'Lo que vale la palabra de Roma: sube al cumplir pactos y ayudar a tus aliados; baja al romperlos o fallar a un aliado. Cambia la estima de todos los pueblos, sus ganas de pactar y de traicionarte.',
    fidesLevel: { high: 'Alta', normal: 'Normal', low: 'Baja' } as Record<string, string>,
    loyalty: ['Traidor', 'Voluble', 'Fiable', 'Leal', 'Fiel'], temper: ['Pacífico', 'Sereno', 'Firme', 'Belicoso', 'Feroz'],
    loyaltyHint: 'Lealtad: ¿cumplirá su palabra?', temperHint: 'Temperamento: ¿ataca por iniciativa propia?',
    stage: { hostile: 'Hostil', wary: 'Recelosa', neutral: 'Indiferente', friendly: 'Amistosa', allied: 'Aliada' } as Record<string, string>,
    reason: {
      character: 'Carácter del pueblo', pact: 'Pactos vigentes', embassy: 'Embajadas recientes', power: 'Fuerza de Roma',
      border: 'Tu ejército en su frontera', recent: 'Hechos recientes', fides: 'Fides de Roma', commonEnemy: 'Enemigo común',
    } as Record<string, string>,
    offers: 'Ofertas de paz', offer: 'Oferta de paz', offerText: (n: string, tribute: number, hostages: boolean) =>
      `${n} ${ag(n, 'pide', 'piden')} la paz${tribute || hostages ? `: ${ag(n, 'ofrece', 'ofrecen')} ${[tribute ? `${num(tribute)} denarios al año` : '', hostages ? 'rehenes' : ''].filter(Boolean).join(' y ')}` : ''}.`,
    arrears: 'Tributo impagado', arrearText: (n: string, a: number) => `${n} ${ag(n, 'no ha pagado', 'no han pagado')} su tributo (${num(a)} denarios).`,
    demandArrear: 'Reclamar', warArrear: 'Guerra', forgive: 'Perdonar',
    bloc: (names: string) => `Bloque: ${names}`, rivals: (names: string) => `Enemigo de ${names}`,
    blocHint: 'Los pueblos se alían entre sí: si uno entra en guerra con Roma, sus aliados pueden seguirlo.',
    breakTreaty: (k: string) => `Romper ${k}`, release: 'Liberar', annex: 'Anexionar', clientLoyalty: (n: number) => `Lealtad ${n}`,
    helpText: (n: string, against?: string) => `${n} ${ag(n, 'pide', 'piden')} ayuda${against ? ` contra ${against}` : ''}.`, helpBtn: (n: number) => `Ayudar · ${n}`, ignoreBtn: 'Ignorar',
  },
}
