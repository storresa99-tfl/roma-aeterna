// Héroes (generales y políticos), árboles de talentos, título del gobernante y sucesión.
// Fechas: años del juego (a. C. en negativo, sin año 0). Fuente: DISSENY.md §12.2 y §20.
// Los reyes legendarios van marcados «legendary» (según la tradición); donde §20 no confirma la fecha, `uncertain: true`.
import type { Era, Mods } from '../game/contracts'

export type HeroBranch = 'military' | 'government' | 'politics'
export type MilitaryPath = 'infantry' | 'cavalry' | 'ranged'
export type HeroRole = 'general' | 'governor' | 'magistrate' | 'idle'

/** Efectos con nombre que aplica el motor (o senate.ts / diplomacy.ts cuando se indica). */
export const effectKeys = [
  'peace', 'cheapWalls', 'freeArmy', 'rebuildCity', 'landRoutes', 'antiElephant', 'corvus', 'cunctator', 'halfSiege',
  'loyalArmy', 'twoBattles', 'fleetBoost', 'cheapAqueducts', 'vsGermans', 'loot', 'frontiers', 'legionPay',
  'restoreProvince', 'tetrarchy', 'constantinople', 'foederatiTroops', 'catalaunian', 'safeSeas',
  // los resuelve senate.ts (applyHeroEffect):
  'sympathyAll', 'warSympathy', 'agrarianLaw', 'eliminateRival', 'cancelConspiracy', 'stability',
] as const
export type EffectKey = typeof effectKeys[number]
export type Named = { key: EffectKey; arg?: number }
/** `years` 0 = efecto instantáneo; si no, `mods` y `keys` están activos esos años. */
export type AbilityEffect = { years: number; mods?: Mods; keys?: Named[] }
export type Ability = { name: string; text: string; cooldown: number; effect: AbilityEffect }

export type HeroDef = {
  id: string; name: string; era: Era; born?: number; died: number; appears: number
  legendary?: boolean; uncertain?: boolean; exactDeath?: boolean
  branch: HeroBranch; second?: HeroBranch; path?: MilitaryPath | 'naval'
  glory: number; trait: string; ability: Ability
}

/** Suma `n` años saltando el año 0 (no existe). */
export const shiftYear = (year: number, n: number) => {
  const z = year + n
  return year < 0 && z >= 0 ? z + 1 : year > 0 && z <= 0 ? z - 1 : z
}
/** Años transcurridos entre dos años del juego. */
export const yearsBetween = (a: number, b: number) => b - a - (a < 0 && b > 0 ? 1 : 0) + (a > 0 && b < 0 ? 1 : 0)
export const adultAge = 25

type Spec = Omit<HeroDef, 'appears' | 'glory'> & { appears?: number; glory?: number }
const def = (s: Spec): HeroDef => ({
  ...s,
  appears: s.appears ?? shiftYear(s.born!, adultAge),
  glory: s.glory ?? 25 + s.era * 15,
})
const ab = (name: string, text: string, cooldown: number, years: number, mods?: Mods, keys?: Named[]): Ability =>
  ({ name, text, cooldown, effect: { years, mods, keys } })

export const heroDefs: HeroDef[] = [
  // Época 1 · Monarquía (reyes legendarios, según la tradición)
  def({ id: 'romulo', name: 'Rómulo', era: 0, died: -716, appears: -753, legendary: true, branch: 'military', path: 'infantry',
    trait: 'Fundador legendario de Roma, según la tradición.',
    ability: ab('Fundación', 'Más población y más defensa de la ciudad durante 10 años.', 30, 10, { growth: 0.15, defense: 0.1, cityDefense: 0.2 }) }),
  def({ id: 'numa', name: 'Numa Pompilio', era: 0, died: -673, appears: -715, legendary: true, uncertain: true, branch: 'politics',
    trait: 'Segundo rey legendario, ordenador del culto, según la tradición.',
    ability: ab('Paz de Numa', 'Ningún ejército enemigo ataca Roma durante 10 años y el favor divino da felicidad.', 40, 10, { happiness: 5 }, [{ key: 'peace' }]) }),
  def({ id: 'servio', name: 'Servio Tulio', era: 0, died: -535, appears: -578, legendary: true, uncertain: true, branch: 'government',
    trait: 'Rey legendario al que la tradición atribuye el censo y la muralla.',
    ability: ab('Censo', 'Más impuestos y murallas a mitad de precio durante 10 años.', 30, 10, { taxes: 0.25 }, [{ key: 'cheapWalls', arg: 0.5 }]) }),
  // Época 2 · República primeriza
  def({ id: 'bruto', name: 'Lucio Junio Bruto', era: 1, died: -509, appears: -515, uncertain: true, exactDeath: true, branch: 'politics',
    trait: 'Según la tradición, encabeza la expulsión de los reyes. Muere en 509 a. C.',
    ability: ab('Expulsión de los reyes', 'Todas las facciones del Senado ganan simpatía hacia ti.', 30, 0, undefined, [{ key: 'sympathyAll', arg: 20 }]) }),
  def({ id: 'cincinato', name: 'Cincinato', era: 1, born: -519, died: -430, uncertain: true, branch: 'military', path: 'infantry',
    trait: 'Dictador en 458 a. C. durante 16 días, según la tradición.',
    ability: ab('Dictador de 16 días', 'Reclutar no cuesta nada durante un año.', 25, 1, undefined, [{ key: 'freeArmy' }]) }),
  def({ id: 'camilo', name: 'Marco Furio Camilo', era: 1, born: -447, died: -365, uncertain: true, branch: 'military', path: 'infantry',
    trait: 'Conquistador de Veyes (396 a. C.) y segundo fundador de Roma tras el saqueo galo.',
    ability: ab('Segundo fundador', 'Termina una obra ordinaria y mejora el crecimiento y la felicidad durante 5 años.', 40, 5, { growth: 0.1, happiness: 3 }, [{ key: 'rebuildCity' }]) }),
  def({ id: 'apio', name: 'Apio Claudio el Ciego', era: 1, born: -340, died: -273, appears: -312, uncertain: true, branch: 'government',
    trait: 'Censor en 312 a. C. Las fechas de su vida son aproximadas.', // [VALIDAR] límites biográficos
    ability: ab('Vía Apia', 'Más ingresos y capacidad comercial durante 10 años. Las calzadas rinden más y son más seguras.', 30, 10, { tradeIncome: 0.1, tradeCapacity: 2 }, [{ key: 'landRoutes', arg: 0.5 }]) }),
  def({ id: 'curio', name: 'Manio Curio Dentato', era: 1, died: -270, appears: -290, uncertain: true, branch: 'military', path: 'infantry',
    trait: 'Vencedor de Pirro en Benevento (275 a. C.).',
    ability: ab('Benevento', 'Más ataque de infantería y +30 % de ataque contra ejércitos con elefantes durante 5 años.', 20, 5, { 'attack.infantry': 0.2 }, [{ key: 'antiElephant', arg: 0.3 }]) }),
  // Época 3 · Guerras Púnicas
  def({ id: 'duilio', name: 'Cayo Duilio', era: 2, died: -230, appears: -260, uncertain: true, branch: 'military', path: 'naval',
    trait: 'Vencedor naval en Milas en 260 a. C. Fechas vitales aproximadas.', // [VALIDAR] límites biográficos
    ability: ab('Corvus', 'El abordaje rinde un 50 % más en las batallas navales durante 3 años.', 20, 3, undefined, [{ key: 'corvus', arg: 0.5 }]) }),
  def({ id: 'fabio', name: 'Quinto Fabio Máximo', era: 2, born: -280, died: -203, uncertain: true, branch: 'military', path: 'infantry',
    trait: 'Dictador tras el Trasimeno (217 a. C.), el «Cunctator».',
    ability: ab('Cunctator', 'El enemigo llega desgastado: un 10 % menos de fuerza en las batallas durante 5 años.', 25, 5, undefined, [{ key: 'cunctator', arg: 0.1 }]) }),
  def({ id: 'escipionAfricano', name: 'Escipión el Africano', era: 2, born: -236, died: -183, uncertain: true, branch: 'military', path: 'cavalry',
    trait: 'Vencedor de Aníbal en Zama (202 a. C.).',
    ability: ab('Zama', 'La caballería cuenta doble en una batalla.', 20, 1, { 'attack.cavalry': 1 }) }),
  def({ id: 'caton', name: 'Catón el Viejo', era: 2, born: -234, died: -149, branch: 'politics',
    trait: 'Censor y adversario de los Escipiones; defensor de destruir Cartago.',
    ability: ab('Carthago delenda est', 'Más apoyo del Senado para declarar la guerra a Cartago.', 25, 0, undefined, [{ key: 'warSympathy', arg: 25 }]) }),
  def({ id: 'escipionEmiliano', name: 'Escipión Emiliano', era: 2, born: -185, died: -129, uncertain: true, branch: 'military', path: 'infantry',
    trait: 'Cónsul en 147 a. C., destructor de Cartago en 146 a. C. y de Numancia en 133 a. C.',
    ability: ab('Asedio total', 'Más ataque de asedio y los asedios por hambre duran la mitad durante 5 años.', 25, 5, { 'attack.siege': 0.3 }, [{ key: 'halfSiege', arg: 0.5 }]) }),
  // Época 4 · República tardía
  def({ id: 'gracos', name: 'Tiberio y Cayo Graco', era: 3, born: -163, died: -121, branch: 'politics',
    trait: 'Tribunos reformistas (133 y 123–121 a. C.). Se muestran como un solo personaje.',
    ability: ab('Ley agraria', 'Más felicidad de la plebe durante 10 años; los patricios te miran peor.', 30, 10, { happiness: 6 }, [{ key: 'agrarianLaw', arg: 20 }]) }),
  def({ id: 'mario', name: 'Cayo Mario', era: 3, born: -157, died: -86, branch: 'military', path: 'infantry',
    trait: 'Cónsul en 107 a. C.; reformador del ejército.',
    ability: ab('Reformas', 'Reclutar cuesta un 30 % menos y los ejércitos tienen +5 de moral durante 10 años.', 25, 10, { recruitCost: -0.3 }, [{ key: 'loyalArmy' }]) }),
  def({ id: 'sila', name: 'Sila', era: 3, born: -138, died: -78, branch: 'politics',
    trait: 'Dictador; sus proscripciones ensangrentaron Roma.',
    ability: ab('Proscripciones', 'Elimina a un rival político.', 30, 0, undefined, [{ key: 'eliminateRival' }]) }),
  def({ id: 'pompeyo', name: 'Pompeyo', era: 3, born: -106, died: -48, branch: 'military', path: 'cavalry',
    trait: 'Limpió el Mediterráneo de piratas con la Lex Gabinia (67 a. C.).',
    ability: ab('Guerra contra los piratas', 'Rutas marítimas sin riesgo durante 5 años.', 20, 5, { tradeRisk: -1 }, [{ key: 'safeSeas' }]) }),
  def({ id: 'ciceron', name: 'Cicerón', era: 3, born: -106, died: -43, branch: 'politics',
    trait: 'Orador y cónsul; denunció la conjura de Catilina.',
    ability: ab('Catilinarias', 'Anula una conspiración en marcha.', 25, 0, undefined, [{ key: 'cancelConspiracy' }]) }),
  def({ id: 'cesar', name: 'Julio César', era: 3, born: -100, died: -44, branch: 'military', path: 'infantry',
    trait: 'Conquistador de la Galia; cruzó el Rubicón en 49 a. C.',
    ability: ab('Veni, vidi, vici', 'Campaña fulminante: +8 de moral y un 25 % más de botín durante 1 año.', 20, 1, { morale: 8 }, [{ key: 'twoBattles', arg: 0.25 }]) }),
  def({ id: 'agripa', name: 'Marco Vipsanio Agripa', era: 3, born: -63, died: -12, uncertain: true, branch: 'military', second: 'government', path: 'naval',
    trait: 'Almirante de Augusto en Accio (31 a. C.) y gran constructor.',
    ability: ab('Accio', 'La flota rinde un 50 % más y los acueductos cuestan un 30 % menos durante 10 años.', 25, 10, undefined, [{ key: 'fleetBoost', arg: 0.5 }, { key: 'cheapAqueducts', arg: 0.3 }]) }),
  // Época 5 · Alto Imperio
  def({ id: 'augusto', name: 'Augusto', era: 4, born: -63, died: 14, branch: 'government',
    trait: 'Primer emperador; recibe el título de Augusto en 27 a. C.',
    ability: ab('Pax Augusta', 'Más felicidad y comercio durante 20 años.', 40, 20, { happiness: 6, tradeIncome: 0.15 }) }),
  def({ id: 'germanico', name: 'Germánico', era: 4, born: -15, died: 19, uncertain: true, branch: 'military', path: 'cavalry',
    trait: 'General que vengó la derrota de Teutoburgo (9 d. C.).',
    ability: ab('Venganza de Teutoburgo', 'Más ataque de infantería y +30 % de ataque contra germanos durante 5 años.', 20, 5, { 'attack.infantry': 0.15 }, [{ key: 'vsGermans', arg: 0.3 }]) }),
  def({ id: 'trajano', name: 'Trajano', era: 4, born: 53, died: 117, uncertain: true, branch: 'military', path: 'infantry',
    trait: 'Emperador de la máxima extensión del Imperio (117).',
    ability: ab('Optimus princeps', 'Un 50 % más de botín de conquista durante 10 años.', 25, 10, undefined, [{ key: 'loot', arg: 0.5 }]) }),
  def({ id: 'adriano', name: 'Adriano', era: 4, born: 76, died: 138, branch: 'government',
    trait: 'Emperador viajero; levantó su muro en Britania (122).',
    ability: ab('Muro de Adriano', 'Más defensa de la ciudad y de las guarniciones durante 10 años.', 30, 10, { cityDefense: 0.15, defense: 0.1 }, [{ key: 'frontiers', arg: 0.3 }]) }),
  def({ id: 'marcoAurelio', name: 'Marco Aurelio', era: 4, born: 121, died: 180, branch: 'politics',
    trait: 'Emperador filósofo; reinó durante la peste antonina (165).',
    ability: ab('Emperador filósofo', 'Menos corrupción y más estabilidad durante 10 años.', 30, 10, { taxes: 0.08, loyalty: 8 }, [{ key: 'stability', arg: 0.5 }]) }),
  def({ id: 'septimioSevero', name: 'Septimio Severo', era: 4, born: 145, died: 211, uncertain: true, branch: 'military', path: 'cavalry',
    trait: 'Emperador soldado, fundador de la dinastía severa.',
    ability: ab('Paga a las legiones', 'Más moral, pero cuesta denarios, durante 5 años.', 20, 5, { morale: 10, taxes: -0.1 }, [{ key: 'legionPay' }]) }),
  // Época 6 · Crisis del siglo III
  def({ id: 'aureliano', name: 'Aureliano', era: 5, born: 214, died: 275, uncertain: true, branch: 'military', path: 'cavalry',
    trait: 'Emperador que reunificó el Imperio y levantó las murallas de Roma (271).',
    ability: ab('Restitutor orbis', 'Recupera la última provincia perdida y mejora la lealtad y la moral durante 5 años.', 30, 5, { loyalty: 6, morale: 5 }, [{ key: 'restoreProvince' }]) }),
  // Época 7 · Bajo Imperio
  def({ id: 'diocleciano', name: 'Diocleciano', era: 6, born: 242, died: 311, uncertain: true, branch: 'government',
    trait: 'Creó la tetrarquía (293) y el edicto de precios (301).',
    ability: ab('Tetrarquía', 'Ejércitos un 20 % más grandes y edicto de precios durante 10 años.', 30, 10, { inflation: -0.2 }, [{ key: 'tetrarchy' }]) }),
  def({ id: 'constantino', name: 'Constantino', era: 6, born: 272, died: 337, uncertain: true, branch: 'politics',
    trait: 'Vencedor en el Puente Milvio (312); fundó Constantinopla (330).',
    ability: ab('Puente Milvio', 'Más lealtad y comercio durante 10 años.', 30, 10, { loyalty: 10, tradeIncome: 0.15 }, [{ key: 'constantinople' }]) }),
  def({ id: 'teodosio', name: 'Teodosio I', era: 6, born: 347, died: 395, uncertain: true, branch: 'politics',
    trait: 'Emperador de Oriente desde 379. Murió en 395.', // [VALIDAR] nacimiento hacia 346–347
    ability: ab('Unidad', 'Menos riesgo de guerra civil durante 10 años.', 30, 10, { loyalty: 8 }, [{ key: 'stability', arg: 0.6 }]) }),
  def({ id: 'estilicon', name: 'Estilicón', era: 6, born: 359, died: 408, uncertain: true, branch: 'military', path: 'cavalry',
    trait: 'Generalísimo de Occidente, hijo de un oficial vándalo.',
    ability: ab('Medio vándalo', 'Ejércitos un 25 % más grandes con tropas federadas durante 10 años.', 25, 10, undefined, [{ key: 'foederatiTroops', arg: 0.25 }]) }),
  def({ id: 'aecio', name: 'Flavio Aecio', era: 6, born: 391, died: 454, uncertain: true, branch: 'military', path: 'cavalry',
    trait: 'Vencedor de Atila en los Campos Cataláunicos (451).',
    ability: ab('Campos Cataláunicos', 'Más ataque de caballería y +25 % contra los hunos durante 5 años.', 25, 5, { 'attack.cavalry': 0.15 }, [{ key: 'catalaunian', arg: 0.25 }]) }),
]
export const heroById: Record<string, HeroDef> = Object.fromEntries(heroDefs.map(h => [h.id, h]))

export const heroRules = {
  maxLevel: 30, xpBase: 50, xpPerLevel: 25, deathSpread: 5, minLife: 3,
  xpPerYear: { magistrate: 4, governor: 3, general: 1, idle: 0 } as Record<HeroRole, number>,
  offBranchFactor: 0.5,
  /** Estatua (edificio `statue`): su nivel marca cuántos héroes puedes tener (`heroCap` en game/city.ts) y lo que cuesta resucitar a uno caído en batalla. */
  statue: { revive: { base: 1.6, perLevel: 0.1, min: 0.75 }, reviveLevelKept: 0.5 },
  perLevel: { military: { 'attack.infantry': 0.004, 'attack.cavalry': 0.004, 'attack.ranged': 0.004 }, government: { taxes: 0.003, 'production.coins': 0.003 }, politics: { influence: 0.05, diplomacy: 0.003 } } as Record<HeroBranch, Mods>,
} as const

export type Talent = { id: string; name: string; text: string; tree: HeroBranch; path?: MilitaryPath; tier: 1 | 2 | 3; req?: string; mods: Mods }
const tl = (id: string, tree: HeroBranch, tier: 1 | 2 | 3, name: string, text: string, mods: Mods, req?: string, path?: MilitaryPath): Talent =>
  ({ id, tree, tier, name, text, mods, req, path })

export const talents: Talent[] = [
  // Militar: núcleo + tres sendas (infantería, caballería, distancia)
  tl('m-drill', 'military', 1, 'Disciplina', '+3 de moral del ejército.', { morale: 3 }),
  tl('m-campaign', 'military', 2, 'Logística de campaña', '−5 % de mantenimiento y +10 % de exploración.', { upkeep: -0.05, scouting: 0.1 }, 'm-drill'),
  tl('m-legion', 'military', 1, 'Legión', '+6 % de ataque de infantería.', { 'attack.infantry': 0.06 }, 'm-drill', 'infantry'),
  tl('m-shield', 'military', 2, 'Muro de escudos', '+4 % de ataque de infantería y +6 % de defensa.', { 'attack.infantry': 0.04, defense: 0.06 }, 'm-legion', 'infantry'),
  tl('m-charge', 'military', 1, 'Carga', '+6 % de ataque de caballería.', { 'attack.cavalry': 0.06 }, 'm-drill', 'cavalry'),
  tl('m-flank', 'military', 2, 'Flanqueo', '+5 % de ataque de caballería y +8 % de exploración.', { 'attack.cavalry': 0.05, scouting: 0.08 }, 'm-charge', 'cavalry'),
  tl('m-volley', 'military', 1, 'Descarga', '+6 % de ataque a distancia.', { 'attack.ranged': 0.06 }, 'm-drill', 'ranged'),
  tl('m-skirmish', 'military', 2, 'Hostigamiento', '+5 % de ataque a distancia y +3 % de defensa.', { 'attack.ranged': 0.05, defense: 0.03 }, 'm-volley', 'ranged'),
  // Gobierno
  tl('g-admin', 'government', 1, 'Administración', '+3 % de impuestos.', { taxes: 0.03 }),
  tl('g-granary', 'government', 1, 'Graneros ordenados', '+4 % de producción de trigo.', { 'production.wheat': 0.04 }),
  tl('g-works', 'government', 2, 'Obras públicas', '−5 % de tiempo de obra.', { buildTime: -0.05 }, 'g-admin'),
  tl('g-yards', 'government', 2, 'Canteras y talleres', '+4 % de madera y de piedra.', { 'production.wood': 0.04, 'production.stone': 0.04 }, 'g-granary'),
  tl('g-trade', 'government', 2, 'Comercio', '+5 % de ingresos comerciales.', { tradeIncome: 0.05 }, 'g-admin'),
  tl('g-roads', 'government', 3, 'Caminos seguros', '+1 de capacidad comercial y −5 % de riesgo.', { tradeCapacity: 1, tradeRisk: -0.05 }, 'g-trade'),
  tl('g-games', 'government', 2, 'Fiestas públicas', '+2 de felicidad.', { happiness: 2 }, 'g-granary'),
  tl('g-treasury', 'government', 3, 'Erario', '+5 % de denarios y +5 % de almacén.', { 'production.coins': 0.05, storage: 0.05 }, 'g-works'),
  // Política
  tl('p-oratory', 'politics', 1, 'Oratoria', '+1 de influencia al año.', { influence: 1 }),
  tl('p-clients', 'politics', 1, 'Clientela', '+2 de lealtad.', { loyalty: 2 }),
  tl('p-envoy', 'politics', 2, 'Enviado', '+8 % de diplomacia.', { diplomacy: 0.08 }, 'p-oratory'),
  tl('p-patron', 'politics', 2, 'Mecenazgo', '+5 % de cultura.', { culture: 0.05 }, 'p-clients'),
  tl('p-intrigue', 'politics', 2, 'Intriga', '+1 de influencia y +4 % de diplomacia.', { influence: 1, diplomacy: 0.04 }, 'p-oratory'),
  tl('p-jurist', 'politics', 3, 'Jurista', '+1 de influencia al año.', { influence: 1 }, 'p-intrigue'),
  tl('p-peace', 'politics', 3, 'Arte de la paz', '+10 % de diplomacia.', { diplomacy: 0.1 }, 'p-envoy'),
  tl('p-auctoritas', 'politics', 3, 'Auctoritas', '+2 de influencia y +3 de lealtad.', { influence: 2, loyalty: 3 }, 'p-patron'),
]
export const talentById: Record<string, Talent> = Object.fromEntries(talents.map(t => [t.id, t]))
export const treeNames: Record<HeroBranch, string> = { military: 'Militar', government: 'Gobierno', politics: 'Política' }
export const pathNames: Record<MilitaryPath, string> = { infantry: 'Infantería', cavalry: 'Caballería', ranged: 'Distancia' }

/** Título del jugador por época (§3). */
export const rulerTitles: Record<Era, { title: string; latin?: string; government: string }> = {
  0: { title: 'Rey', latin: 'Rex', government: 'Rey y Senado de ancianos' },
  1: { title: 'Cónsul', government: 'Dos cónsules, Senado y tribunos de la plebe' },
  2: { title: 'Cónsul / Dictador en guerra', government: 'Senado fuerte y aristocracia' },
  3: { title: 'Cónsul / Triunviro', government: 'Facciones y generales con ejércitos propios' },
  4: { title: 'Emperador', latin: 'Princeps', government: 'Emperador, Senado decorativo y guardia pretoriana' },
  5: { title: 'Emperador (amenazado)', government: 'Emperadores soldados y usurpadores' },
  6: { title: 'Dominus / Emperador de Occidente', latin: 'Dominus', government: 'Tetrarquía, corte y obispos' },
}

/** Sucesión (§10.6): a partir de la época 5 (índice 4). */
export type HeirKind = 'adopted' | 'son' | 'general'
export const succession = {
  fromEra: 4 as Era, startAge: 40, designateFrom: 50, mortalFrom: 58, deathChancePerYear: 0.04, heirAge: 25,
  coupBelow: -55, coupChance: 0.12, interregnumInfluenceLoss: 0.5, crisisYears: 3, crisisMods: { loyalty: -10, happiness: -4 } as Mods,
  heirs: {
    adopted: { name: 'Hijo adoptivo', text: 'Un sucesor elegido por mérito, como hicieron los emperadores romanos.', cost: 20, sympathy: { senado: 10, ejercito: 0 } },
    son: { name: 'Hijo de sangre', text: 'La sangre da legitimidad ante el ejército, pero el Senado desconfía.', cost: 10, sympathy: { senado: -8, ejercito: 8 } },
    general: { name: 'General afín', text: 'Un general querido por las legiones: gana al ejército, pierde al Senado.', cost: 15, sympathy: { senado: -4, ejercito: 15 } },
  } as Record<HeirKind, { name: string; text: string; cost: number; sympathy: Record<string, number> }>,
}

/** Quién sufre cada efecto «contra X» de las habilidades (pueblos de `data/factions.ts`). */
export const keyTargets = {
  antiElephant: { factions: ['carthage', 'epirus', 'seleucids', 'numidians'], label: 'ejércitos con elefantes' },
  vsGermans: { factions: ['germans', 'alamanni', 'franks', 'goths', 'vandals'], label: 'germanos' },
  catalaunian: { factions: ['huns'], label: 'los hunos' },
} as const

/** Efectos con nombre que actúan como modificadores globales (los lee todo el motor vía `heroMods`). */
export const keyMods: Partial<Record<EffectKey, (arg: number | undefined) => Mods>> = {
  cheapWalls: arg => ({ wallDiscount: arg ?? 0.5 }),
  cheapAqueducts: arg => ({ aqueductDiscount: arg ?? 0.3 }),
  landRoutes: arg => ({ landTradeBonus: arg ?? 0.5 }),
  freeArmy: () => ({ recruitCost: -1 }),
  loyalArmy: () => ({ morale: 5 }),
  fleetBoost: arg => ({ 'attack.naval': arg ?? 0.5 }),
  tetrarchy: () => ({ armySize: 0.2 }),
  foederatiTroops: arg => ({ armySize: arg ?? 0.25 }),
}

/**
 * Auditoría de los efectos con nombre: quién los aplica.
 * - `mods`: la habilidad aporta además modificadores globales (o `keyMods`) que ya lee todo el motor.
 * - `battle`: los aplica el sistema del ejército al preparar y resolver la batalla (`battleEdges`).
 * - `world`: los aplica el sistema del ejército sobre el mapa (`systems/army.ts`).
 * - `senate`: los resuelve senate.ts (`applyHeroEffect`) o `senateFacts`.
 * - `pending`: aún no los lee ningún sistema; la habilidad aplica solo sus `mods` y el texto lo dice así.
 */
export const effectStatus: Record<EffectKey, 'mods' | 'battle' | 'world' | 'senate' | 'pending'> = {
  peace: 'world', cheapWalls: 'mods', freeArmy: 'mods', rebuildCity: 'world', landRoutes: 'mods', antiElephant: 'battle',
  corvus: 'battle', cunctator: 'battle', halfSiege: 'battle', loyalArmy: 'mods', twoBattles: 'battle', fleetBoost: 'mods',
  cheapAqueducts: 'mods', vsGermans: 'battle', loot: 'battle', frontiers: 'mods', legionPay: 'mods', restoreProvince: 'world',
  tetrarchy: 'mods', constantinople: 'mods', foederatiTroops: 'mods', catalaunian: 'battle', safeSeas: 'mods',
  sympathyAll: 'senate', warSympathy: 'senate', agrarianLaw: 'senate', eliminateRival: 'senate', cancelConspiracy: 'senate', stability: 'senate',
}
