import { num } from './numbers'
// Textos de la pantalla de héroes y de sus efectos en batalla (castellano).
import type { ModKey, Mods } from '../game/contracts'

export const modLabel: Partial<Record<ModKey, string>> = {
  'attack.infantry': 'ataque de infantería', 'attack.cavalry': 'ataque de caballería', 'attack.ranged': 'ataque a distancia',
  'attack.siege': 'ataque de asedio', 'attack.naval': 'ataque naval', defense: 'defensa', cityDefense: 'defensa de la ciudad',
  morale: 'moral', scouting: 'exploración', recruitCost: 'coste de reclutar', upkeep: 'mantenimiento', armySize: 'tamaño del ejército',
  taxes: 'impuestos', happiness: 'felicidad', influence: 'influencia', loyalty: 'lealtad', diplomacy: 'diplomacia', growth: 'población',
  tradeIncome: 'ingresos comerciales', tradeCapacity: 'capacidad comercial', tradeRisk: 'riesgo comercial', culture: 'cultura',
  buildTime: 'tiempo de obra', storage: 'almacén', inflation: 'inflación', research: 'investigación', builders: 'constructores',
  'production.wheat': 'trigo', 'production.wood': 'madera', 'production.stone': 'piedra', 'production.iron': 'hierro', 'production.coins': 'denarios',
}
const flat = new Set<ModKey>(['morale', 'happiness', 'loyalty', 'influence', 'tradeCapacity', 'builders'])
/** «+6 % ataque de infantería», «+3 moral». */
export const modLines = (mods: Mods): string[] => (Object.entries(mods) as [ModKey, number][])
  .filter(([, v]) => v)
  .map(([k, v]) => {
    const n = flat.has(k) ? Math.round(v * 10) / 10 : Math.round(v * 1000) / 10
    return `${n > 0 ? '+' : '−'}${num(Math.abs(n))}${flat.has(k) ? '' : ' %'} ${modLabel[k] ?? k}`
  })

export const heroUi = {
  title: 'Héroes', subtitle: 'Generales y estadistas al servicio de Roma',
  glory: 'Gloria', statue: 'Estatua', capacity: (used: number, max: number) => `${num(used)} / ${num(max)} héroes`,
  noStatue: 'Sin estatua no puedes reclutar héroes. Levanta una Estatua en la ciudad: su nivel marca cuántos héroes puedes tener.',
  statueHint: (level: number, max: number) => `Estatua de nivel ${num(level)}: hasta ${num(max)} ${max === 1 ? 'héroe' : 'héroes'}. Súbela de nivel para tener más y abaratar la resurrección.`,
  full: (max: number) => `La estatua solo admite ${num(max)} ${max === 1 ? 'héroe' : 'héroes'}. Mejórala para reclutar más.`,
  needStatue: 'Necesitas una Estatua para reclutar.',
  recruit: 'Reclutar', revive: 'Resucitar', lack: (n: number) => `Te faltan ${num(n)} de gloria.`, cost: (n: number) => `${num(n)} de gloria`,
  service: 'A tu servicio', available: 'Esperan en Roma', fallen: 'Caídos', revivable: 'Pueden volver', empty: 'Nadie espera ahora. Llegarán nuevos personajes con las épocas.',
  noService: 'Todavía no sirve ningún héroe. Recluta uno entre los que esperan en Roma.',
  noServiceStatue: 'Todavía no sirve ningún héroe. Recluta uno cuando tengas una Estatua.',
  level: 'Nivel', xp: 'Experiencia', maxLevel: 'Nivel máximo',
  roles: { general: 'General', governor: 'Gobernador', magistrate: 'Magistrado', idle: 'Reserva' },
  roleHint: {
    general: 'Manda un ejército: sus talentos y su nivel mejoran la batalla.',
    governor: 'Gobierna una provincia: aporta gobierno.', magistrate: 'Ayuda al gobierno de Roma y a la política.', idle: 'Descansa en Roma.',
  },
  assignTo: 'Destino', noTargets: 'Forma un ejército o una flota para darle un general.', bonuses: 'Bonos que aporta',
  ability: 'Habilidad', useAbility: 'Usar habilidad', cooling: (n: number) => `Recarga: ${num(n)} ${n === 1 ? 'año' : 'años'}`, active: (n: number) => `Activa ${num(n)} ${n === 1 ? 'año' : 'años'} más`,
  talents: 'Talentos', hideTalents: 'Ocultar talentos',
  died: { age: 'Murió de viejo', battle: 'Cayó en batalla' },
  reviveNote: (level: number) => `Vuelve con el nivel ${num(level)}, sin talentos.`,
  commands: 'Manda', commandsNone: 'Sin mando', idleHere: 'En reserva', inBattle: 'Bonos del general',
  successor: (hero: string, army: string) => `${hero} releva al general caído y toma el mando de «${army}».`,
  fellNews: (hero: string, region: string) => `${hero} cae al frente de sus tropas en ${region}.`,
  capturedNews: (hero: string) => `${hero} ha sido capturado por el enemigo.`,
  levelUp: (hero: string, level: number) => `${hero} sube al nivel ${num(level)}.`,
  peaceNews: (enemy: string) => `La Paz de Numa detiene al ejército de ${enemy}: Roma no será atacada.`,
}

/** Descripción corta de lo que aporta cada efecto «contra X» en batalla. */
export const edgeText = {
  vs: (label: string, pct: number) => `+${num(pct)} % de ataque contra ${label}`,
  loot: (pct: number) => `+${num(pct)} % de botín`,
  siege: (pct: number) => `asedios ${num(pct)} % más cortos`,
  corvus: (pct: number) => `+${num(pct)} % de ataque naval al abordar`,
  weaken: (pct: number) => `enemigo ${num(pct)} % más débil`,
}
