// Textos en castellano de la campaña, las cadenas de transición de época, la gloria y los informes. Solo texto.
// Lo legendario va marcado «según la tradición». Fechas: las de DISSENY §20 y las ya usadas en los esdeveniments.

export const goalText: Record<string, [title: string, hint: string]> = {
  'found-city': ['Funda la ciudad', 'Levanta diez edificios en Roma.'],
  'unify-latium': ['Unifica el Lacio', 'Somete el Lacio y la Sabina.'],
  'five-hundred': ['Quinientos vecinos', 'Alcanza 500 habitantes.'],
  'forum-two': ['Un Foro mayor', 'Mejora el Foro al nivel 2.'],
  'expel-kings': ['Expulsa a los reyes', 'Decide el destino de Tarquinio en el 509 a. C.'],
  'conquer-veii': ['Vence a Veyes', 'Conquista Veyes, la rival etrusca.'],
  'give-laws': ['Leyes para el pueblo', 'Aprueba las XII Tablas o los tribunos de la plebe.'],
  'central-italy': ['Italia central', 'Domina ocho regiones.'],
  'whole-italy': ['Toda Italia', 'Somete las catorce regiones de la península.'],
  sicily: ['Cruza el estrecho', 'Conquista Sicilia.'],
  'survive-hannibal': ['Sobrevive a Aníbal', 'Resiste desde el 218 hasta el 201 a. C.'],
  'defeat-carthage': ['Derrota a Cartago', 'Conquista África, el corazón de Cartago.'],
  hispania: ['Las Hispanias', 'Conquista Hispania Citerior y Ulterior.'],
  greece: ['Señora de Grecia', 'Conquista Macedonia y Acaya.'],
  'mare-nostrum': ['Domina el Mediterráneo', 'Domina veinte regiones.'],
  'civil-peace': ['Fin de las guerras civiles', 'Cierra la cadena de guerras civiles.'],
  'conquer-gaul': ['Las Galias', 'Conquista la Galia Narbonense y la Galia.'],
  egypt: ['El granero del Nilo', 'Conquista Egipto.'],
  'new-regime': ['Un nuevo régimen', 'Resuelve el año 27 a. C.'],
  'pax-romana': ['La paz romana', 'Llega hasta el año 100 d. C.'],
  'max-extent': ['La mayor extensión', 'Domina treinta regiones.'],
  'imperial-rome': ['Roma imperial', 'Lleva el Foro al nivel 5.'],
  'survive-crisis': ['Sobrevive a la crisis del siglo III', 'Resiste desde el 235 hasta el 284.'],
  'aurelian-walls': ['Murallas de Aureliano', 'Lleva la Muralla al nivel 3.'],
  'keep-treasury': ['Un tesoro a salvo', 'Reúne 500 denarios.'],
  'reconquer-east-west': ['Oriente y Occidente', 'Domina la Galia y Siria.'],
  'empire-decision': ['El rumbo del Imperio', 'Decide con Diocleciano en el 284.'],
  reunified: ['Un solo Imperio', 'Reunifica el Imperio con Constantino.'],
  'eight-provinces': ['Ocho provincias', 'Conserva ocho regiones.'],
  'hold-476': ['Resiste hasta 476', 'Mantén Roma hasta el último año.'],
}

type StepCopy = { kicker: string; title: string; text: string; options: Record<string, [label: string, detail: string]> }
export const chainText: Record<string, { name: string; era: string; steps: Record<string, StepCopy> }> = {
  'fall-of-monarchy': {
    name: 'La caída de la monarquía', era: 'De la Monarquía a la República',
    steps: {
      consuls: {
        kicker: 'Tradición · 509 a. C.', title: 'Los primeros cónsules',
        text: 'Tarquinio ha sido expulsado. Según la tradición, el poder del rey pasa a dos magistrados anuales. ¿Cómo gobernará la nueva República?',
        options: {
          'two-consuls': ['Dos cónsules cada año', 'Ninguno manda solo y todos rinden cuentas al salir.'],
          dictator: ['Un dictador en tiempos de guerra', 'Un solo mando firme durante seis meses, si hace falta.'],
        },
      },
      'king-holds': {
        kicker: 'Tradición · 509 a. C.', title: 'El rey sigue en palacio',
        text: 'Tarquinio resiste y los patricios dudan. Puedes ceder poder al Senado o apretar las riendas.',
        options: {
          reform: ['Ceder poder al Senado', 'Abres la puerta a una república.'],
          harden: ['Endurecer la corona', 'Gobiernas con mano de hierro y el pueblo lo nota.'],
        },
      },
      porsena: {
        kicker: 'Tradición · 508 a. C.', title: 'Porsena ante las puertas',
        text: 'El rey etrusco Porsena marcha sobre Roma para devolver el trono a Tarquinio. Según la tradición, un puente sobre el Tíber decidirá la jornada.',
        options: {
          bridge: ['Defender el puente', 'Unos pocos aguantan mientras se derriba la pasarela.'],
          tribute: ['Negociar y pagar', 'Porsena se retira a cambio de grano y plata.'],
        },
      },
      'latin-league': {
        kicker: 'Tradición · 496–493 a. C.', title: 'La Liga Latina',
        text: 'Las ciudades latinas se alzan contra Roma. Puedes pactar con ellas como iguales o imponerte en el campo de batalla.',
        options: {
          treaty: ['Un tratado de igualdad', 'Roma y el Lacio se prometen ayuda mutua.'],
          war: ['Vencer en el campo', 'Una victoria deja claro quién manda en el Lacio.'],
        },
      },
    },
  },
  'civil-wars': {
    name: 'Las guerras civiles', era: 'De la República tardía al Principado',
    steps: {
      sulla: {
        kicker: '88 a. C.', title: 'Sila marcha sobre Roma',
        text: 'Por primera vez un general romano entra en la ciudad al frente de sus legiones. Debes elegir bando entre Sila y Mario.',
        options: {
          sulla: ['Apoyar a Sila', 'El Senado gana peso, pero la ciudad queda marcada por el miedo.'],
          marius: ['Apoyar a Mario', 'El pueblo y los veteranos te respaldan.'],
        },
      },
      triumvirate: {
        kicker: '60 a. C.', title: 'Tres hombres, un pacto',
        text: 'Pompeyo, César y Craso se reparten el poder fuera de las leyes. Te ofrecen un lugar en el acuerdo.',
        options: {
          join: ['Entrar en el pacto', 'Cobras favores, pero cargas con su fama.'],
          oppose: ['Oponerte desde el Senado', 'Ganas respeto entre los viejos senadores.'],
        },
      },
      proscriptions: {
        kicker: '43 a. C.', title: 'Las proscripciones',
        text: 'Tras la muerte de César, los vencedores publican listas de enemigos. Sus bienes irán al Estado, y sus cabezas a sus verdugos.',
        options: {
          lists: ['Confiscar los bienes', 'Llenas las arcas con sangre y miedo.'],
          clemency: ['Frenar las listas', 'Te enemistas con los vengativos y ganas a los moderados.'],
        },
      },
      peace: {
        kicker: '30 a. C.', title: 'El fin de las guerras',
        text: 'Egipto ha caído y la guerra civil se acaba. Roma pide descanso y los soldados esperan su recompensa.',
        options: {
          amnesty: ['Una amnistía general', 'Se perdona a los vencidos y se cierra el pasado.'],
          veterans: ['Colonias para los veteranos', 'Los soldados reciben tierras y Roma sigue armada.'],
        },
      },
    },
  },
  principate: {
    name: 'El Principado', era: 'De la República al Imperio',
    steps: {
      powers: {
        kicker: '27 a. C.', title: 'El Senado te ofrece los poderes',
        text: 'Octavio devuelve los poderes extraordinarios al Senado, que le concede el título de Augusto. Roma te mira a ti: ¿monarca disfrazado o restaurador de la República?',
        options: {
          princeps: ['Aceptar el Principado', 'Primer ciudadano con mando sobre las legiones.'],
          restore: ['Restaurar la República', 'El Senado vuelve a mandar y tú te quedas en segundo plano.'],
        },
      },
      pax: {
        kicker: '13 a. C.', title: 'Una paz que hay que mostrar',
        text: 'Tras décadas de guerra, el pueblo quiere paz. Puedes consagrar un altar a la paz o reforzar las fronteras.',
        options: {
          altar: ['Altar de la Paz', 'Un monumento y fiestas para todo el pueblo.'],
          frontier: ['Reforzar las fronteras', 'Más fortines y legiones en el Rin y el Danubio.'],
        },
      },
      succession: {
        kicker: '14 d. C.', title: 'La sucesión de Augusto',
        text: 'El primer princeps envejece. Debes decidir si el poder pasa a su familia o al más capaz.',
        options: {
          dynasty: ['Heredero de la familia', 'Una transición ordenada, sin más competencia.'],
          'adopt-best': ['Adoptar al mejor', 'El cargo premia el mérito, no la sangre.'],
        },
      },
    },
  },
  crisis: {
    name: 'La crisis del siglo III', era: 'De la paz a la crisis',
    steps: {
      'soldier-emperors': {
        kicker: '235 d. C.', title: 'Los emperadores soldado',
        text: 'Cae Alejandro Severo y las legiones empiezan a proclamar a sus favoritos. Los emperadores se suceden con rapidez.',
        options: {
          donative: ['Pagar un donativo', 'Compras lealtad con denarios.'],
          discipline: ['Imponer disciplina', 'Pocos aplausos, pero más orden en los cuarteles.'],
        },
      },
      debasement: {
        kicker: '249 d. C.', title: 'La moneda se devalúa',
        text: 'Las guerras cuestan más de lo que Roma recauda. La plata de los denarios escasea y las arcas se vacían.',
        options: {
          debase: ['Rebajar la plata', 'Dinero ahora, precios altos después.'],
          honest: ['Mantener la ley de la moneda', 'La confianza se conserva a costa del tesoro.'],
        },
      },
      claudius: {
        kicker: '268–269 d. C.', title: 'Una oportunidad en la frontera',
        text: 'Cae Galieno y llega Claudio, un general capaz. Los godos amenazan los Balcanes y el Imperio está a punto de partirse.',
        options: {
          naissus: ['Atacar a los godos', 'Una gran victoria que devuelve la moral a las legiones.'],
          hold: ['Resistir a la defensiva', 'Se refuerzan las líneas sin arriesgar el ejército.'],
        },
      },
    },
  },
  dominate: {
    name: 'El Dominado', era: 'Del Principado al Dominado',
    steps: {
      diocletian: {
        kicker: '284 d. C.', title: 'Diocleciano',
        text: 'Un nuevo emperador pone fin a medio siglo de caos. Pide ceremonia, corte y mando absoluto. ¿Aceptas el Dominado?',
        options: {
          dominate: ['Aceptar el Dominado', 'El emperador es señor, no primer ciudadano.'],
          'keep-principate': ['Conservar el Principado', 'El Senado mantiene sus formas y su orgullo.'],
        },
      },
      provinces: {
        kicker: '297 d. C.', title: 'Reforma de las provincias',
        text: 'Las provincias son demasiado grandes y los gobernadores demasiado poderosos. Hay que dividirlas y medir bien lo que se cobra.',
        options: {
          census: ['Un censo y nuevos tributos', 'Más ingresos y más descontento.'],
          'local-rule': ['Confiar en las élites locales', 'Más lealtad, menos recaudación.'],
        },
      },
      constantine: {
        kicker: '324 d. C.', title: 'Constantino, único emperador',
        text: 'Tras años de guerras entre augustos, un solo hombre puede reunir el Imperio. Pide recursos y legiones.',
        options: {
          reunify: ['Reunificar el Imperio', 'Un solo mando para Oriente y Occidente.'],
          divide: ['Repartir el mando', 'Cada parte se gobierna por separado.'],
        },
      },
    },
  },
}

export const campaignUi = {
  title: 'Campaña',
  goals: 'Hitos de la época',
  progress: 'Avance',
  claimed: 'Cumplido',
  reward: 'Recompensa',
  era: 'Época',
  summary: (done: number, total: number) => `${done} de ${total} hitos cumplidos`,
  chain: 'Transición de época',
  chainState: { waiting: 'Aún no ha llegado', pending: 'Espera tu decisión', running: 'En marcha', done: 'Resuelta', skipped: 'No ha ocurrido' },
  step: (n: number, total: number) => `Paso ${n} de ${total}`,
  decide: 'Decide',
  open: 'Ver la campaña',
  score: 'Puntuación',
  scoreTitle: 'Fin de la campaña',
  scoreLive: 'Puntuación provisional',
  rank: 'Rango',
  total: 'Total',
  byEra: 'Por época',
  goalsDone: 'Hitos',
  none: 'Sin hitos cumplidos todavía.',
  close: 'Cerrar',
  claimedLine: (title: string, reward: string) => `Hito cumplido: ${title}.${reward ? ` ${reward}` : ''}`,
  chainLine: (title: string, label: string) => `${title}: ${label}.`,
  stepPending: (title: string) => `${title}: espera tu decisión.`,
  stepBanner: 'Un momento decisivo',
  noStep: 'Esta decisión ya no está pendiente.',
  chosen: (title: string, label: string) => `${title}: ${label}`,
  cantAfford: 'No hay recursos para esta opción.',
  decisions: 'Decisiones tomadas',
  noDecisions: 'Todavía no has tomado ninguna.',
  chips: { glory: 'Gloria', influence: 'Influencia' },
  chipTitle: 'Objetivos del año',
  chipEmpty: 'Sin objetivos a la vista.',
  chipMission: 'Misión del Senado',
  chipGo: 'Ver la campaña',
  chipOpen: 'Mostrar los objetivos',
  chipClose: 'Ocultar los objetivos',
}

export const honourText = {
  title: 'Gloria e influencia',
  glory: {
    name: 'Gloria', what: 'La fama de Roma. Cuenta como puntos al final de la partida y paga el reclutamiento de héroes.',
    earn: ['Victorias en batalla: +5 gloria (+8 si es aplastante).', 'Misiones del Senado cumplidas.', 'Hitos de la campaña y decisiones de las transiciones de época.'],
    spend: (cost: number) => [`Reclutar héroes: desde ${cost} de gloria cada uno.`, 'No se gasta sola: la gloria que no uses cuenta como puntos al final.'],
  },
  influence: {
    name: 'Influencia', what: 'Tu peso en el Senado. Se gana despacio y se gasta en leyes y favores.',
    earn: (income: number) => [`Rentas del Senado: ${income} por año en esta época.`, 'Misiones del Senado y algunas decisiones.', 'Hitos de la campaña.'],
    spend: (concession: number) => ['Proponer leyes en el Senado (cada punto sube el voto un poco).', `Conceder a la plebe en una revuelta: ${concession} de influencia.`, 'Fundar colegios y otros favores del comercio.'],
  },
  earn: 'Cómo se gana',
  spend: 'Cómo se gasta',
  now: 'Ahora',
  perYear: (n: number) => `${n} al año`,
  openSenate: 'Ir al Senado',
  openHeroes: 'Ir a los héroes',
  openCampaign: 'Ver la campaña',
}

export const reportText = {
  title: 'Informes',
  open: 'Informes',
  empty: 'Aún no hay informes. Termina un año y aparecerán aquí.',
  emptyFilter: 'No hay informes de este tipo.',
  unread: (n: number) => (n === 1 ? '1 informe sin leer' : `${n} informes sin leer`),
  allRead: 'Todo leído',
  markAll: 'Marcar todo como leído',
  markRead: 'Marcar como leído',
  markUnread: 'Marcar como no leído',
  back: 'Volver a la lista',
  goto: 'Abrir',
  year: (y: string) => `Año ${y}`,
  filters: {
    all: 'Todos', unread: 'Sin leer', battle: 'Batallas', build: 'Obras', unit: 'Tropas', research: 'Saber', diplomacy: 'Diplomacia', trade: 'Comercio',
    city: 'Ciudad', event: 'Sucesos',
  } as Record<string, string>,
  kind: {
    battle: 'Informe de batalla', build: 'Obra terminada', unit: 'Tropas', research: 'Investigación', diplomacy: 'Diplomacia', trade: 'Comercio',
    city: 'Ciudad', event: 'Suceso', campaign: 'Campaña',
  } as Record<string, string>,
  battle: {
    kindAttack: 'Ataque', kindDefend: 'Defensa', region: 'Lugar', enemy: 'Enemigo', result: 'Resultado', general: 'General', tactic: 'Táctica',
    own: 'Tus bajas', foe: 'Bajas del enemigo', loot: 'Botín', none: 'Ninguna', forces: 'Fuerzas',
    fate: { safe: 'Indemne', wounded: 'Herido', captured: 'Prisionero', dead: 'Muerto' } as Record<string, string>,
    result_: { crushing: 'Victoria aplastante', victory: 'Victoria', defeat: 'Derrota', disaster: 'Desastre' } as Record<string, string>,
    lossPct: (n: number) => `${n} %`,
    vs: (a: number, b: number) => `${a} contra ${b}`,
    title: (won: boolean, region: string, kind: 'attack' | 'defend') =>
      won ? (kind === 'attack' ? `Victoria en ${region}` : `${region} resiste`) : (kind === 'attack' ? `Derrota en ${region}` : `Se pierde ${region}`),
  },
}
