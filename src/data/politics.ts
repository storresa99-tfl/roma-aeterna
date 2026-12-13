// Datos de política (§10) y diplomacia (§11): facciones por época, reglas de votación, misiones del Senado,
// rivales políticos y actores diplomáticos. Años: a. C. en negativo, sin año 0.
import type { Era, FactionId, Mods, RegionId } from '../game/contracts'

export type SenateFactionId =
  | 'ancianos' | 'familias' | 'patricios' | 'plebeyos' | 'caballeros' | 'optimates' | 'populares'
  | 'senado' | 'ejercito' | 'pretorianos' | 'plebe' | 'corte' | 'obispos'

export const senateFactionNames: Record<SenateFactionId, [string, string]> = {
  ancianos: ['Ancianos', 'Los ancianos del Senado primitivo, guardianes de la costumbre.'],
  familias: ['Familias', 'Las grandes familias de Roma, ligadas al rey por clientela.'],
  patricios: ['Patricios', 'La aristocracia de sangre que controla el Senado.'],
  plebeyos: ['Plebeyos', 'Artesanos y campesinos que reclaman derechos políticos.'],
  caballeros: ['Caballeros', 'Los ricos publicanos y comerciantes del orden ecuestre.'],
  optimates: ['Optimates', 'Los defensores del Senado y de la aristocracia tradicional.'],
  populares: ['Populares', 'Los políticos que apelan a la plebe y a las asambleas.'],
  senado: ['Senado', 'Los senadores: prestigio y riqueza, poca fuerza en armas.'],
  ejercito: ['Ejército', 'Las legiones: quien las paga, las gobierna.'],
  pretorianos: ['Pretorianos', 'La guardia imperial: decide quién reina si se siente desatendida.'],
  plebe: ['Plebe', 'El pueblo de Roma: pan, juegos y calma.'],
  corte: ['Corte', 'Los funcionarios y cortesanos del palacio.'],
  obispos: ['Obispos', 'Los líderes de la Iglesia, cada vez más influyentes.'],
}

/** Facciones de cada época: peso en las votaciones y simpatía inicial (§10.1). */
export const eraFactions: Record<Era, { id: SenateFactionId; weight: number; start: number }[]> = {
  0: [{ id: 'ancianos', weight: 1, start: 10 }, { id: 'familias', weight: 1, start: 0 }],
  1: [{ id: 'patricios', weight: 1.2, start: 10 }, { id: 'plebeyos', weight: 1, start: 0 }],
  2: [{ id: 'patricios', weight: 1.3, start: 10 }, { id: 'plebeyos', weight: 0.9, start: 0 }, { id: 'caballeros', weight: 0.7, start: 0 }],
  3: [{ id: 'optimates', weight: 1.2, start: 0 }, { id: 'populares', weight: 1, start: 0 }, { id: 'caballeros', weight: 0.8, start: 0 }],
  4: [{ id: 'senado', weight: 0.8, start: 10 }, { id: 'ejercito', weight: 1.2, start: 10 }, { id: 'pretorianos', weight: 1, start: 10 }, { id: 'plebe', weight: 0.8, start: 5 }],
  5: [{ id: 'senado', weight: 0.6, start: 0 }, { id: 'ejercito', weight: 1.4, start: 0 }, { id: 'pretorianos', weight: 1, start: 0 }, { id: 'plebe', weight: 0.6, start: 0 }],
  6: [{ id: 'senado', weight: 0.6, start: 0 }, { id: 'ejercito', weight: 1.2, start: 0 }, { id: 'corte', weight: 1, start: 5 }, { id: 'obispos', weight: 0.8, start: 0 }, { id: 'plebe', weight: 0.6, start: 0 }],
}

export const senateRules = {
  maxSympathy: 100, threshold: 0.5, decreeThreshold: 0.4,
  /** Peso de la simpatía y de la inclinación de la ley en la intención de voto de cada facción. */
  sympathyWeight: 0.4, leanWeight: 60,
  /** Cada punto de influencia gastado suma esta fracción de voto, hasta `influenceCap`. */
  influencePerPoint: 0.012, influenceCap: 0.35, noise: 0.08, retryYears: 3,
  incomeByEra: [1, 1, 2, 2, 3, 3, 3] as number[], driftToZero: 1, maxInfluence: 999,
  startInfluence: 10, failRefund: 0, failSympathy: -3,
  missionEvery: [5, 9] as [number, number], firstMissionYear: 8,
  moodSympathyStep: 2,
}

export type MissionGoal =
  | { kind: 'conquer'; region: RegionId }
  | { kind: 'build'; building: string; level: number }
  | { kind: 'send'; troops: number; region: RegionId }
  | { kind: 'treaty'; faction: FactionId; treaty: 'peace' | 'alliance' }
export type MissionDef = {
  id: string; era: Era; goal: MissionGoal; years: number
  reward: { influence: number; glory: number; coins: number }
  penalty: { influence: number; sympathy: number }
}
const ms = (id: string, era: Era, goal: MissionGoal, years: number, reward: [number, number, number], penalty: [number, number]): MissionDef =>
  ({ id, era, goal, years, reward: { influence: reward[0], glory: reward[1], coins: reward[2] }, penalty: { influence: penalty[0], sympathy: penalty[1] } })
export const missions: MissionDef[] = [
  ms('m0-sabina', 0, { kind: 'conquer', region: 'sabina' }, 12, [8, 15, 150], [6, 4]),
  ms('m0-latium', 0, { kind: 'conquer', region: 'latium' }, 14, [8, 15, 150], [6, 4]),
  ms('m0-wall', 0, { kind: 'build', building: 'wall', level: 3 }, 10, [6, 10, 120], [5, 3]),
  ms('m0-granary', 0, { kind: 'build', building: 'granary', level: 2 }, 8, [5, 8, 100], [4, 3]),
  ms('m1-veii', 1, { kind: 'conquer', region: 'veii' }, 10, [10, 20, 200], [8, 5]),
  ms('m1-etruria', 1, { kind: 'conquer', region: 'etruria' }, 15, [12, 25, 250], [8, 5]),
  ms('m1-samnium', 1, { kind: 'send', troops: 300, region: 'samnium' }, 6, [8, 15, 150], [6, 4]),
  ms('m1-peace', 1, { kind: 'treaty', faction: 'latins', treaty: 'alliance' }, 8, [8, 10, 100], [5, 3]),
  ms('m2-hispania', 2, { kind: 'send', troops: 2000, region: 'citerior' }, 6, [12, 25, 300], [10, 6]),
  ms('m2-sicilia', 2, { kind: 'conquer', region: 'sicilia' }, 12, [14, 30, 350], [10, 6]),
  ms('m2-aqueduct', 2, { kind: 'build', building: 'aqueduct', level: 1 }, 10, [10, 15, 250], [8, 5]),
  ms('m2-africa', 2, { kind: 'conquer', region: 'africa' }, 20, [18, 40, 500], [12, 7]),
  ms('m3-achaea', 3, { kind: 'conquer', region: 'achaea' }, 12, [14, 30, 400], [10, 6]),
  ms('m3-narbonensis', 3, { kind: 'conquer', region: 'narbonensis' }, 12, [14, 30, 400], [10, 6]),
  ms('m3-gallia', 3, { kind: 'send', troops: 4000, region: 'gallia' }, 8, [16, 35, 450], [10, 6]),
  ms('m3-aqueduct', 3, { kind: 'build', building: 'aqueduct', level: 2 }, 10, [10, 15, 300], [8, 5]),
  ms('m4-britannia', 4, { kind: 'conquer', region: 'britannia' }, 15, [14, 40, 500], [10, 6]),
  ms('m4-dacia', 4, { kind: 'conquer', region: 'dacia' }, 15, [14, 40, 500], [10, 6]),
  ms('m4-parthia', 4, { kind: 'treaty', faction: 'parthia', treaty: 'peace' }, 10, [12, 25, 350], [8, 5]),
  ms('m4-forum', 4, { kind: 'build', building: 'forum', level: 12 }, 12, [10, 20, 350], [8, 5]),
  ms('m5-pannonia', 5, { kind: 'send', troops: 5000, region: 'pannonia' }, 5, [12, 30, 300], [10, 8]),
  ms('m5-wall', 5, { kind: 'build', building: 'wall', level: 10 }, 8, [10, 20, 300], [8, 8]),
  ms('m5-goths', 5, { kind: 'treaty', faction: 'goths', treaty: 'peace' }, 6, [10, 20, 250], [8, 8]),
  ms('m5-gallia', 5, { kind: 'conquer', region: 'gallia' }, 12, [16, 40, 500], [10, 8]),
  ms('m6-huns', 6, { kind: 'treaty', faction: 'huns', treaty: 'peace' }, 6, [10, 25, 300], [8, 8]),
  ms('m6-goths', 6, { kind: 'treaty', faction: 'goths', treaty: 'alliance' }, 8, [12, 25, 300], [8, 8]),
  ms('m6-gallia', 6, { kind: 'send', troops: 5000, region: 'gallia' }, 5, [12, 30, 350], [10, 8]),
  ms('m6-wall', 6, { kind: 'build', building: 'wall', level: 15 }, 10, [10, 20, 350], [8, 8]),
  ms('n0-farm', 0, { kind: 'build', building: 'farm', level: 2 }, 9, [5, 6, 70], [3, 2]),
  ms('n0-watch', 0, { kind: 'build', building: 'barracks', level: 1 }, 11, [6, 8, 85], [4, 3]),
  ms('n1-picenum', 1, { kind: 'conquer', region: 'picenum' }, 12, [9, 18, 140], [5, 4]),
  ms('n1-umbria', 1, { kind: 'conquer', region: 'umbria' }, 14, [9, 16, 125], [6, 3]),
  ms('n1-stables', 1, { kind: 'build', building: 'stables', level: 2 }, 10, [7, 9, 110], [4, 3]),
  ms('n2-port', 2, { kind: 'build', building: 'port', level: 2 }, 14, [9, 12, 180], [6, 4]),
  ms('n2-sardinia', 2, { kind: 'conquer', region: 'sardinia' }, 16, [11, 25, 235], [7, 5]),
  ms('n3-smithy', 3, { kind: 'build', building: 'smithy', level: 4 }, 14, [9, 14, 220], [6, 4]),
  ms('n3-lusitania', 3, { kind: 'conquer', region: 'lusitania' }, 18, [12, 25, 260], [8, 5]),
  ms('n4-library', 4, { kind: 'build', building: 'library', level: 5 }, 15, [10, 14, 270], [6, 5]),
  ms('n4-river', 4, { kind: 'send', troops: 160, region: 'raetia' }, 12, [10, 21, 300], [7, 4]),
  ms('n5-grain', 5, { kind: 'build', building: 'granary', level: 9 }, 14, [9, 12, 275], [8, 4]),
  ms('n5-sassanids', 5, { kind: 'treaty', faction: 'sassanids', treaty: 'peace' }, 11, [12, 24, 325], [8, 5]),
  ms('n6-royal', 6, { kind: 'build', building: 'curia', level: 10 }, 16, [11, 20, 350], [8, 6]),
  ms('n6-port', 6, { kind: 'build', building: 'port', level: 8 }, 16, [11, 18, 330], [8, 5]),
]

export type RivalAction = 'veto' | 'trial' | 'sabotage' | 'buyVotes' | 'raiseArmy' | 'usurp'
export type RivalResponse = 'pact' | 'buy' | 'discredit' | 'send' | 'exile' | 'eliminate'
export type RivalDef = {
  id: string; name: string; era: Era; from: number; to: number; power: number
  actions: RivalAction[]; text: string; uncertain?: boolean
}
export const rivals: RivalDef[] = [
  { id: 'tarquinio', name: 'Tarquinio el Soberbio', era: 0, from: -534, to: -509, power: 55, uncertain: true,
    actions: ['veto', 'buyVotes', 'raiseArmy'], text: 'Último rey de Roma, según la tradición; conspira para conservar el trono.' },
  { id: 'coriolano', name: 'Coriolano', era: 1, from: -493, to: -488, power: 50, uncertain: true,
    actions: ['trial', 'raiseArmy'], text: 'Patricio orgulloso que, según la tradición, se pasó a los volscos.' },
  { id: 'caton-rival', name: 'Catón el Viejo', era: 2, from: -190, to: -149, power: 60,
    actions: ['trial', 'veto'], text: 'Fiscal implacable de las grandes figuras de la República.' },
  { id: 'catilina', name: 'Catilina', era: 3, from: -66, to: -62, power: 50,
    actions: ['raiseArmy', 'buyVotes'], text: 'Senador arruinado que conspira contra la República.' },
  { id: 'clodio', name: 'Clodio', era: 3, from: -62, to: -52, power: 55,
    actions: ['trial', 'sabotage', 'buyVotes'], text: 'Tribuno populista con bandas armadas en las calles.' },
  { id: 'craso', name: 'Craso', era: 3, from: -70, to: -53, power: 70,
    actions: ['buyVotes', 'veto'], text: 'El hombre más rico de Roma: compra votos y favores.' },
  { id: 'pompeyo-rival', name: 'Pompeyo', era: 3, from: -60, to: -48, power: 75,
    actions: ['veto', 'raiseArmy'], text: 'General con ejércitos y clientelas propias.' },
  { id: 'sejano', name: 'Sejano', era: 4, from: 15, to: 31, power: 65, uncertain: true,
    actions: ['trial', 'buyVotes', 'usurp'], text: 'Prefecto del pretorio con enorme poder en la corte de Tiberio.' },
  { id: 'usurpador', name: 'General usurpador', era: 5, from: 235, to: 284, power: 60,
    actions: ['raiseArmy', 'usurp'], text: 'Un general al que las legiones aclaman como emperador.' },
  { id: 'eunucos', name: 'Eunucos de la corte', era: 6, from: 284, to: 400, power: 45,
    actions: ['trial', 'sabotage', 'veto'], text: 'Cortesanos que gobiernan desde la sombra del palacio.' },
  { id: 'ricimero', name: 'Ricimero', era: 6, from: 456, to: 472, power: 75,
    actions: ['veto', 'raiseArmy', 'usurp'], text: 'General de origen bárbaro que hace y deshace emperadores de Occidente.' },
]

export const responses: Record<RivalResponse, {
  cost: number; success: number; eras: Era[]; powerFactor: number
  /** Efecto sobre el rival si triunfa. */
  effect: 'allied' | 'weakened' | 'away' | 'removed'
  senateOnFail: number; senateOnSuccess: number; happiness: number; conspiracy: number
}> = {
  pact: { cost: 15, success: 0.75, eras: [0, 1, 2, 3, 4, 5, 6], powerFactor: 0.004, effect: 'allied', senateOnFail: 0, senateOnSuccess: 0, happiness: 0, conspiracy: 0 },
  buy: { cost: 25, success: 0.85, eras: [0, 1, 2, 3, 4, 5, 6], powerFactor: 0.004, effect: 'weakened', senateOnFail: 0, senateOnSuccess: 0, happiness: 0, conspiracy: 0 },
  discredit: { cost: 10, success: 0.55, eras: [0, 1, 2, 3, 4, 5, 6], powerFactor: 0.003, effect: 'weakened', senateOnFail: -5, senateOnSuccess: 0, happiness: 0, conspiracy: 0 },
  send: { cost: 20, success: 0.7, eras: [1, 2, 3, 4, 5, 6], powerFactor: 0.004, effect: 'away', senateOnFail: -3, senateOnSuccess: 0, happiness: 0, conspiracy: 0 },
  exile: { cost: 35, success: 0.6, eras: [0, 1, 2, 3], powerFactor: 0.005, effect: 'removed', senateOnFail: -8, senateOnSuccess: -6, happiness: -2, conspiracy: 0 },
  eliminate: { cost: 30, success: 0.8, eras: [4, 5, 6], powerFactor: 0.004, effect: 'removed', senateOnFail: -15, senateOnSuccess: -10, happiness: -3, conspiracy: 0.25 },
}
export const rivalRules = {
  baseChance: 0.05, powerChance: 0.0015, minGapYears: 2, answerYears: 2, alliedYears: 10, awayYears: 8, weakenBy: 25, buyVotesLoss: 8,
  trialLoss: 12, trialInfluence: 10, vetoYears: 2, sabotageYears: 3, sabotageMods: { tradeIncome: -0.15 } as Mods,
  conspiracyMods: { loyalty: -8 } as Mods, conspiracyYears: 3, sympathyDecayBelow: -60,
}

// Diplomacia (§11)
export type DipStance = 'aggressive' | 'trader' | 'defensive'
export type Actor = { stance: DipStance; attitude: number; strength: number; eras: Era[] }
export const actors: Partial<Record<FactionId, Actor>> = {
  etruscans: { stance: 'trader', attitude: -10, strength: 55, eras: [0, 1] },
  latins: { stance: 'defensive', attitude: 15, strength: 40, eras: [0, 1] },
  sabines: { stance: 'aggressive', attitude: -10, strength: 35, eras: [0, 1] },
  volsci: { stance: 'aggressive', attitude: -15, strength: 40, eras: [1] },
  samnites: { stance: 'aggressive', attitude: -20, strength: 55, eras: [1] },
  gauls: { stance: 'aggressive', attitude: -25, strength: 60, eras: [1, 2, 3] },
  italiots: { stance: 'trader', attitude: 5, strength: 40, eras: [1] },
  epirus: { stance: 'aggressive', attitude: -15, strength: 65, eras: [1] },
  carthage: { stance: 'trader', attitude: -5, strength: 85, eras: [2] },
  macedon: { stance: 'aggressive', attitude: -15, strength: 70, eras: [2] },
  seleucids: { stance: 'trader', attitude: 0, strength: 80, eras: [1, 2, 3] },
  ptolemies: { stance: 'trader', attitude: 10, strength: 70, eras: [2] },
  numidians: { stance: 'defensive', attitude: 5, strength: 45, eras: [2] },
  pontus: { stance: 'aggressive', attitude: -20, strength: 65, eras: [3] },
  germans: { stance: 'aggressive', attitude: -25, strength: 60, eras: [3, 4] },
  pirates: { stance: 'aggressive', attitude: -30, strength: 40, eras: [3] },
  parthia: { stance: 'defensive', attitude: -10, strength: 80, eras: [3, 4] },
  dacians: { stance: 'aggressive', attitude: -20, strength: 55, eras: [4] },
  britons: { stance: 'defensive', attitude: -10, strength: 40, eras: [4] },
  sassanids: { stance: 'aggressive', attitude: -25, strength: 85, eras: [5] },
  goths: { stance: 'aggressive', attitude: -20, strength: 65, eras: [5, 6] },
  alamanni: { stance: 'aggressive', attitude: -25, strength: 50, eras: [5] },
  palmyra: { stance: 'trader', attitude: 0, strength: 55, eras: [5] },
  gallicEmpire: { stance: 'defensive', attitude: -5, strength: 60, eras: [5] },
  vandals: { stance: 'aggressive', attitude: -25, strength: 60, eras: [6] },
  huns: { stance: 'aggressive', attitude: -30, strength: 80, eras: [6] },
  franks: { stance: 'defensive', attitude: -5, strength: 50, eras: [6] },
  eastRome: { stance: 'trader', attitude: 10, strength: 80, eras: [6] },
}

/** Reglas de la diplomacia (DIPLOMACIA.md §3–§5). Todo lo numérico vive aquí. */
export const dipRules = {
  embassyBase: 40, embassyPerEra: 20, embassyGain: [3, 6] as [number, number], embassyCooldown: 1,
  nap: { years: 10, minEsteem: 0 },
  alliance: { years: 20, minEsteem: 40, cost: 100 },
  peace: { years: 10, minEsteem: -40 },
  tribute: { years: 10, base: 40 },
  hostages: { cost: 30 },
  client: { minRatio: 1.5, troops: 400, start: 60, revoltBelow: 25, annexAt: 90, tributeShare: 0.6 },
  marriage: { minEsteem: 30, fromEra: 4 as Era, cost: 200, immuneYears: 15 },
  war: { esteem: -40 },
  tradeMod: 0.05, diplomacyMod: 0.04, ratioRange: [0.5, 2] as [number, number],
  /** Estima (−100…100): suma de motivos que se recalcula cada año. */
  esteem: {
    temper: [10, 5, 0, -5, -10] as number[], nap: 5, peace: 5, alliance: 15, marriage: 25, hostages: 5,
    power: 10, powerSlope: 20, border: -10, fides: 10, commonEnemy: 10, stages: [-60, -20, 20, 60] as number[],
  },
  /** Hechos recientes: efecto sobre la estima, que se diluye linealmente en `years`. */
  events: {
    compensated: {delta:25,years:8}, defied:{delta:-30,years:8}, contract: { delta: 8, years: 6 }, embassy: { delta: 3, years: 5 }, signed: { delta: 8, years: 5 }, paid: { delta: 5, years: 5 }, helped: { delta: 10, years: 10 },
    attack: { delta: -15, years: 10 }, broke: { delta: -20, years: 10 }, ignored: { delta: -10, years: 10 },
    refused: { delta: -3, years: 3 }, demanded: { delta: -10, years: 5 }, forgave: { delta: 6, years: 5 },
  },
  /** Fides de Roma (0–100). */
  fides: { start: 60, keepPerYear: 2, recoverPerYear: 1, helpAlly: 5, payDemand: 2, breakPact: 15, breakEarly: 25, earlyYears: 10, ignoreAlly: 10,
    breakTribute: 8, loyalFactor: 1.5, low: 35, high: 70, estimateSpan: 50 },
  /** Probabilidad anual de traición por lealtad (1…5), antes de los factores de contexto. */
  betray: { base: [0.08, 0.04, 0.015, 0.005, 0.001] as number[], weak: 2, lowFides: 1.5, marriage: 0.3, calmed: 0.5, calmYears: 2, weakRatio: 0.8 },
  /** Probabilidad anual de declarar la guerra por temperamento (1…5), con estima < `esteemBelow`. */
  aiWar: { base: [0, 0.01, 0.03, 0.06, 0.1] as number[], esteemBelow: -20, weak: 2, weakRatio: 0.8 },
  demand: { chance: 0.06, esteemBelow: -15, years: 3, fromTemper: 3 },
  help: { chancePerYear: [0.25, 0.33] as [number, number], loyalFrom: 4, years: 3, costBase: 30, esteem: 10 },
  pacifist: { max: 2, bonus: 0.2 },
  /** Apoyo a la guarnición de Roma: fracción por aliado / cliente, con tope. */
  support: { alliance: 0.08, client: 0.04, cap: 0.3 },
  /** Cabecillas que cambian el carácter de un pueblo en un año concreto [VALIDAR fechas]. */
  leaders: [
    { faction: 'carthage', year: -221, temper: 1 }, { faction: 'numidians', year: -112, loyalty: -1 },
    { faction: 'dacians', year: 87, temper: 1 }, { faction: 'goths', year: 376, temper: 1 }, { faction: 'huns', year: 434, temper: 1 },
  ] as { faction: FactionId; year: number; temper?: 1 | -1; loyalty?: 1 | -1 }[],
  /** Bloques entre pueblos (§5): pocos, pequeños y deterministas con la tirada del juego. */
  blocs: {
    maxMembers: 3, maxBlocs: 3, maxRivalries: 4,
    /** Probabilidad anual de alianza = formChance × puntos (enemigo común +3, afinidad +1). */
    formChance: 0.05, sharedEnemy: 3, kinship: 1,
    /** Probabilidad anual de que una alianza entre pueblos se rompa, por la menor lealtad (1…5). */
    breakBase: [0.12, 0.08, 0.04, 0.02, 0.01] as number[],
    /** Enemistad: región de origen compartida, o uno pactado con Roma y el otro en guerra con ella. */
    rivalChance: 0.05, rivalYears: 15,
    /** Un aliado en guerra con Roma arrastra al pueblo sin pacto con Roma (probabilidad anual según temperamento 1…5). */
    joinWar: [0, 0.05, 0.12, 0.2, 0.3] as number[],
  },
  /** Ofertas de paz de la IA cuando pierde. */
  offer: { years: 2, cooldown: 4, winWindow: 6, wins: 2, collapseRatio: 1.6, chance: 0.5, hostagesWins: 2, pacifistFactor: 1.4, ferociousFactor: 0.4 },
  /** Tributos: impago de la IA (por lealtad 1…5) y respuesta de Roma. */
  arrears: { base: [0.12, 0.08, 0.04, 0.02, 0.005] as number[], weak: 2, years: 2, demandBase: 0.35, demandSlope: 0.4 },
  /** Impagos seguidos de Roma que acaban en guerra. */
  missedWar: 2,
  maxNews: 6,
  /** Pueblos que solo aceptan paz y rescate (sin pactos, aliados ni clientes). */
  paceOnly: ['pirates'] as FactionId[],
}
