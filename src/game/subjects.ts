// Ciudades sometidas (§9): cultura y límite de ciudades, estatus, tributo, guarnición, lealtad y revueltas.
// Lógica pura. Cultura, guarniciones, gobernadores y datos de región entran como parámetros (SubjectsFacts).
import { validTown, type Town } from './towns'
import type { Stock } from '../data/rules'
import { tt, type SubjectErrorCode } from '../data/text-trade'
import type { Chronicle, Mods, RegionId, YearContext, YearOutcome } from './contracts'
import { sumMods } from './contracts'
import type { Signal } from './types'

export class SubjectFault extends Error {
  constructor(public readonly code: SubjectErrorCode) { super(code) }
}

export const statusOrder = ['ally', 'province', 'colony', 'municipium'] as const
export type SubjectStatus = typeof statusOrder[number]
export type TributeLevel = 0 | 1 | 2
export type Subject = {
  region: RegionId
  status: SubjectStatus
  /** 0–100. */
  loyalty: number
  /** Años en el estatus actual. */
  years: number
  tribute: TributeLevel
  governor?: string
  upgrade?: { to: SubjectStatus; years: number }
  /** Habitantes de Roma enviados como colonos (informativo). */
  colonists: number
  town?: Town
  romanization?: number
}
export type Rebel = { region: RegionId; year: number; troops: number }
export type SubjectsState = { cities: Subject[]; rebels: Rebel[] }
export const initialSubjects = (): SubjectsState => ({ cities: [], rebels: [] })

export const subjectRules = {
  /** Puntos de cultura para el nivel 2 y crecimiento del coste de cada nivel siguiente (estilo Grepolis). */
  culture: { base: 80, growth: 1.5 },
  start: { conquest: 45, diplomacy: 70 },
  /** `tribute` y `passive` son multiplicadores; `revolt` multiplica la probabilidad de revuelta; `drift` es la lealtad anual propia del estatus. */
  status: {
    ally: { tribute: 0.4, passive: 0.5, drift: 0.4, revolt: 1, garrison: 0.5, levies: 1, entry: 0 },
    province: { tribute: 1, passive: 1, drift: -0.6, revolt: 1.4, garrison: 1, levies: 0.3, entry: -8 },
    colony: { tribute: 0.6, passive: 0.8, drift: 0.8, revolt: 0.5, garrison: 0.7, levies: 0.5, entry: 12 },
    municipium: { tribute: 0.8, passive: 1.3, drift: 1.5, revolt: 0.2, garrison: 0.5, levies: 1.5, entry: 15 },
  },
  /** Coste, duración y requisitos de pasar a cada estatus. */
  upgrade: {
    province: { coins: 300, years: 2, minYears: 3, minLoyalty: 40, colonists: 0 },
    colony: { coins: 600, years: 4, minYears: 5, minLoyalty: 50, colonists: 80 },
    municipium: { coins: 1200, years: 5, minYears: 8, minLoyalty: 60, colonists: 0 },
  },
  upgradePerCity: 0.1,
  tributeLevels: [{ rate: 0.5, loyalty: 1 }, { rate: 1, loyalty: 0 }, { rate: 1.6, loyalty: -3 }],
  baseTribute: 40,
  loyalty: {
    garrisonOk: 2, garrisonShort: 8,
    /** Hasta este cociente de guarnición no hay castigo; por debajo crece hasta `garrisonShort`. */
    garrisonTolerance: 0.6,
    /** Años de pacificación tras someter una plaza, y fracción del castigo por guarnición corta que se aplica durante ellos. */
    pacifyYears: 8, pacifyFactor: 0.35, timeMax: 20, timePerYear: 0.05, governor: 3, corrupt: -2, local: 0.7, localMax: 3, overextended: -1.5,
    revoltBelow: 25, revoltBase: 0.08, revoltPerPoint: 0.012, revoltGarrisonFactor: 0.5,
  },
  corruption: 0.15,
  /** Parte de los soldados de regiones vecinas y de la guarnición de Roma que cuenta como guarnición local. */
  nearShare: 0.5, homeShare: 0.3,
  /** La guarnición de Roma cubre como mucho esta fracción de lo que pide cada ciudad: el resto exige tropas allí. */
  homeCap: 0.5,
  rebelTroops: 1.5, minRebelTroops: 20,
} as const

// ── Cultura y límite de ciudades ───────────────────────────────────────────────
export const cultureCost = (level: number) => Math.round(subjectRules.culture.base * subjectRules.culture.growth ** (level - 1))
/** Nivel de cultura (1 = inicio): puntos acumulados necesarios para el nivel n+1 = Σ cultureCost(1..n). */
export function cultureLevel(points: number) {
  let level = 1
  let spent = 0
  while (points >= spent + cultureCost(level)) spent += cultureCost(level++)
  return { level, into: points - spent, needed: cultureCost(level), next: spent + cultureCost(level) }
}
export const maxCities = (points: number) => cultureLevel(points).level

// ── Datos de entrada ───────────────────────────────────────────────────────────
export type SubjectRegion = {
  /** Pasivo de la región (§9.3) en forma de Mods: Sicilia {'production.wheat': 0.1}… */
  mods?: Mods
  /** Producción plana anual adicional (p. ej. Egipto: trigo). */
  yield?: Partial<Stock>
  /** Tributo base en denarios al año (por defecto 40). */
  tribute?: number
  /** Reclutas anuales que aporta con estatus aliado o municipio. */
  levies?: number
  /** Coste anual de administrar la región (denarios): crece con la distancia a Roma (ver `game/expansion`). */
  admin?: number
}
export type GovernorInfo = { skill: number; corrupt?: boolean; mods?: Mods }
export type SubjectsFacts = {
  /** Puntos de cultura acumulados. */
  culture: number
  regions: Partial<Record<RegionId, SubjectRegion>>
  /** Guarnición necesaria y presente (tropas) en cada ciudad. */
  garrisons: Partial<Record<RegionId, { required: number; present: number }>>
  /** Héroes disponibles como gobernador, por id. */
  governors?: Record<string, GovernorInfo>
  /** Pérdida anual de lealtad: propaganda enemiga, derrotas cercanas. */
  mandate?:number
  unrest?: Partial<Record<RegionId, number>>
  /** Templos y acueductos locales (número de edificios). */
  local?: Partial<Record<RegionId, number>>
  integration?: Partial<Record<RegionId, number>>
  /** Investigada la Guerra Social o la Constitutio Antoniniana: permite municipios. */
  citizenship?: boolean
}
export type SubjectsWallet = { coins: number; people: number }

const rules = subjectRules
const clamp = (n: number, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, n))
const find = (slice: SubjectsState, region: RegionId) => slice.cities.find(c => c.region === region)
const patch = (slice: SubjectsState, region: RegionId, change: Partial<Subject>): SubjectsState =>
  ({ ...slice, cities: slice.cities.map(c => c.region === region ? { ...c, ...change } : c) })
export const nextStatus = (status: SubjectStatus): SubjectStatus | undefined => statusOrder[statusOrder.indexOf(status) + 1]
/** Soldados que pide una plaza de la fuerza dada (los mismos datos que usa `subjectFacts`). */
export const requiredGarrison = (strength: number, status: SubjectStatus, romanization = 0, share = 0.06) =>
  Math.max(5, Math.round(strength * share * rules.status[status].garrison * (1 - romanization / 250)))
/** ¿Sigue la plaza en pacificación (castigo suave por guarnición corta)? */
export const pacifying = (city: Pick<Subject, 'years'>) => city.years < rules.loyalty.pacifyYears
export const garrisonRatio = (facts: SubjectsFacts, region: RegionId) => {
  const g = facts.garrisons[region]
  return g && g.required > 0 ? g.present / g.required : 1
}

// ── Acciones ───────────────────────────────────────────────────────────────────
export function validateAnnex(slice: SubjectsState, region: RegionId, facts: SubjectsFacts): SubjectErrorCode | null {
  if (region === 'roma' || !facts.regions[region]) return 'subjectRegion'
  if (find(slice, region)) return 'subjectOwned'
  if (slice.cities.length >= maxCities(facts.culture)) return 'subjectCap'
  return null
}
/** Incorpora una ciudad: por conquista entra como provincia; por diplomacia, como aliada con más lealtad. */
export function addSubject(slice: SubjectsState, region: RegionId, via: 'conquest' | 'diplomacy', facts: SubjectsFacts): SubjectsState {
  const error = validateAnnex(slice, region, facts)
  if (error) throw new SubjectFault(error)
  const city: Subject = {
    region, status: via === 'conquest' ? 'province' : 'ally', loyalty: rules.start[via], years: 0, tribute: 1, colonists: 0,
  }
  return { cities: [...slice.cities, city], rebels: slice.rebels.filter(r => r.region !== region) }
}
export const upgradeCost = (slice: SubjectsState, to: Exclude<SubjectStatus, 'ally'>) => {
  const u = rules.upgrade[to]
  return { coins: Math.round(u.coins * (1 + rules.upgradePerCity * slice.cities.length)), years: u.years, colonists: u.colonists }
}
export function validateUpgrade(slice: SubjectsState, region: RegionId, facts: SubjectsFacts, wallet: SubjectsWallet): SubjectErrorCode | null {
  const city = find(slice, region)
  if (!city) return 'subjectMissing'
  const to = nextStatus(city.status)
  if (!to || to === 'ally') return 'subjectMax'
  if (city.upgrade) return 'subjectUpgrading'
  const u = rules.upgrade[to]
  if (city.years < u.minYears) return 'subjectYears'
  if (city.loyalty < u.minLoyalty) return 'subjectLoyalty'
  if (to === 'municipium' && !facts.citizenship) return 'subjectCitizenship'
  const cost = upgradeCost(slice, to)
  if (wallet.coins < cost.coins) return 'coins'
  if (wallet.people < cost.colonists) return 'subjectPeople'
  return null
}
/** Inicia el cambio de estatus: cobra denarios y, para colonia, descuenta los colonos de la población. */
export function startUpgrade(slice: SubjectsState, region: RegionId, facts: SubjectsFacts, wallet: SubjectsWallet) {
  const error = validateUpgrade(slice, region, facts, wallet)
  if (error) throw new SubjectFault(error)
  const city = find(slice, region)!
  const to = nextStatus(city.status) as Exclude<SubjectStatus, 'ally'>
  const cost = upgradeCost(slice, to)
  return {
    slice: patch(slice, region, { upgrade: { to, years: cost.years }, colonists: city.colonists + cost.colonists }),
    stock: { coins: -cost.coins } as Partial<Stock>,
    people: -cost.colonists,
  }
}
export function setTribute(slice: SubjectsState, region: RegionId, tribute: TributeLevel): SubjectsState {
  if (!find(slice, region)) throw new SubjectFault('subjectMissing')
  return patch(slice, region, { tribute })
}
/** Nombra (o retira, con `undefined`) al gobernador. Un héroe solo gobierna una ciudad. */
export function setGovernor(slice: SubjectsState, region: RegionId, hero: string | undefined, facts?: SubjectsFacts): SubjectsState {
  if (!find(slice, region)) throw new SubjectFault('subjectMissing')
  if (hero && slice.cities.some(c => c.governor === hero && c.region !== region)) throw new SubjectFault('governorBusy')
  if (hero && facts?.governors && !facts.governors[hero]) throw new SubjectFault('governorMissing')
  return patch(slice, region, { governor: hero })
}

// ── Cálculos anuales ───────────────────────────────────────────────────────────
const loyaltyFactor = (loyalty: number) => loyalty >= 50 ? 1 : 0.5 + loyalty / 100
export const romanizationOf = (city: Subject) =>
  city.romanization ?? clamp((city.status === 'ally' ? 8 : city.status === 'province' ? 15 : city.status === 'colony' ? 35 : 55) + Math.min(city.years / 3, 25))
export function tributeOf(city: Subject, facts: SubjectsFacts, mods: Mods = {}) {
  const base = facts.regions[city.region]?.tribute ?? rules.baseTribute
  const integration = facts.integration?.[city.region] === undefined ? 1 : 0.87 + romanizationOf(city) * 0.0026
  const gross = integration * base * rules.status[city.status].tribute * rules.tributeLevels[city.tribute].rate * loyaltyFactor(city.loyalty) * Math.max(0, 1 + (mods.taxes ?? 0))
  const corrupt = city.governor && facts.governors?.[city.governor]?.corrupt ? Math.round(gross * rules.corruption) : 0
  return { net: Math.round(gross) - corrupt, corrupt }
}
/** Variación anual de lealtad con su desglose (para la interfaz). */
export function loyaltyChange(city: Subject, facts: SubjectsFacts, overextended = false) {
  const l = rules.loyalty
  const ratio = garrisonRatio(facts, city.region)
  const gov = city.governor ? facts.governors?.[city.governor] : undefined
  const parts = {
    status: rules.status[city.status].drift,
    garrison: ratio >= 1 ? l.garrisonOk : ratio >= l.garrisonTolerance ? 0
      : -((l.garrisonTolerance - ratio) / l.garrisonTolerance) * l.garrisonShort * (pacifying(city) ? l.pacifyFactor : 1),
    time: Math.min(city.years, l.timeMax) * l.timePerYear,
    tribute: rules.tributeLevels[city.tribute].loyalty,
    governor: gov ? gov.skill * l.governor + (gov.corrupt ? l.corrupt : 0) : 0,
    local: Math.min(facts.local?.[city.region] ?? 0, l.localMax) * l.local,
    overextended: overextended ? l.overextended : 0,
    mandate:facts.mandate??0,
    unrest: -(facts.unrest?.[city.region] ?? 0),
  }
  return { parts, total: Object.values(parts).reduce((a, b) => a + b, 0) }
}
export const revolt = (city: Subject, facts: SubjectsFacts) => {
  const l = rules.loyalty
  if (city.loyalty >= l.revoltBelow) return 0
  const base = (l.revoltBase + (l.revoltBelow - city.loyalty) * l.revoltPerPoint) * rules.status[city.status].revolt
  const integration = facts.integration?.[city.region] === undefined ? 1 : 1.15 - romanizationOf(city) * 0.0065
  return clamp((garrisonRatio(facts, city.region) >= 1 ? base * l.revoltGarrisonFactor : base) * integration, 0, 0.9)
}
/** Pasivos regionales (§9.3) escalados por estatus, más las bonificaciones de los gobernadores. */
export function subjectMods(slice: SubjectsState, facts: SubjectsFacts): Mods {
  const all: Mods[] = []
  for (const city of slice.cities) {
    const scale = rules.status[city.status].passive
    all.push(Object.fromEntries(Object.entries(facts.regions[city.region]?.mods ?? {}).map(([k, v]) => [k, v * scale])))
    if (city.governor && facts.governors?.[city.governor]?.mods) all.push(facts.governors[city.governor].mods!)
  }
  return sumMods(...all)
}
export const levies = (slice: SubjectsState, facts: SubjectsFacts) =>
  Math.round(slice.cities.reduce((sum, c) => sum + (facts.regions[c.region]?.levies ?? 0) * rules.status[c.status].levies, 0))

export type SubjectsOutcome = YearOutcome<SubjectsState> & {
  /** Variación de habitantes causada por los colonos (negativa solo al iniciar colonias; 0 al resolver el año). */
  people: number
  /** Tributo neto: lo cobrado menos el coste de administrar las provincias. */
  tribute: number
  /** Coste de administración ya descontado del tributo. */
  admin: number
  levies: number
  revolts: RegionId[]
  /** Pasivos regionales vigentes tras resolver el año. */
  mods: Mods
}

export function resolveSubjectsYear(ctx: YearContext, slice: SubjectsState, facts: SubjectsFacts): SubjectsOutcome {
  const chronicle: Chronicle[] = []
  const signals: Signal[] = []
  const stock: Partial<Stock> = {}
  const revolts: RegionId[] = []
  const overextended = slice.cities.length > maxCities(facts.culture)
  const rebels = [...slice.rebels]
  let tribute = 0
  let admin = 0
  let risk = false
  const cities: Subject[] = []
  for (const original of slice.cities) {
    let city: Subject = { ...original, years: original.years + 1 }
    const integration = facts.integration?.[city.region]
    if (integration !== undefined) city.romanization = clamp(romanizationOf(original) + integration)
    const t = tributeOf(city, facts, ctx.mods)
    tribute += t.net
    const region = facts.regions[city.region]
    admin += region?.admin ?? 0
    for (const [k, v] of Object.entries(region?.yield ?? {}) as [keyof Stock, number][])
      stock[k] = (stock[k] ?? 0) + Math.round(v * rules.status[city.status].passive)
    city.loyalty = clamp(city.loyalty + loyaltyChange(city, facts, overextended).total)
    const short = garrisonRatio(facts, city.region)
    if (short < rules.loyalty.garrisonTolerance && original.loyalty >= 45 && city.loyalty < 45) {
      const g = facts.garrisons[city.region]
      chronicle.push({ text: tt.garrisonShort(city.region, Math.max(1, (g?.required ?? 0) - (g?.present ?? 0))), tone: 'bad' })
    }
    if (t.corrupt) chronicle.push({ text: tt.corrupt(city.region, t.corrupt), tone: 'bad' })
    if (city.upgrade) {
      const years = city.upgrade.years - 1
      if (years > 0) city = { ...city, upgrade: { ...city.upgrade, years } }
      else {
        const { to } = city.upgrade
        city = { ...city, status: to, years: 0, upgrade: undefined, loyalty: clamp(city.loyalty + rules.status[to].entry) }
        chronicle.push({ text: tt.upgraded(city.region, to), tone: 'good' })
      }
    }
    if (ctx.roll() < revolt(city, facts)) {
      const troops = Math.max(rules.minRebelTroops, Math.round((facts.garrisons[city.region]?.required ?? 0) * rules.rebelTroops))
      rebels.push({ region: city.region, year: ctx.year, troops })
      revolts.push(city.region)
      chronicle.push({ text: tt.revolt(city.region, troops), tone: 'bad' })
      continue
    }
    if (city.loyalty < rules.loyalty.revoltBelow) {
      risk = true
      if (original.loyalty >= rules.loyalty.revoltBelow) chronicle.push({ text: tt.unrest(city.region), tone: 'bad' })
    }
    cities.push(city)
  }
  if (overextended) chronicle.push({ text: tt.overextended, tone: 'bad' })
  tribute -= admin
  if (tribute !== 0) stock.coins = (stock.coins ?? 0) + tribute
  if (tribute > 0) chronicle.push({ text: tt.tributeLine(tribute), tone: 'good' })
  else if (tribute < 0) chronicle.push({ text: tt.adminLine(-tribute), tone: 'bad' })
  if (risk || revolts.length) signals.push('subjectRevolt')
  const next = { cities, rebels }
  return { slice: next, stock, chronicle, signals, people: 0, tribute, admin, levies: levies(next, facts), revolts, mods: subjectMods(next, facts) }
}

/** Comprueba la coherencia del estado. `facts` opcional añade el control del límite de cultura. */
export function validateSubjects(slice: SubjectsState, facts?: SubjectsFacts): string[] {
  const bad: string[] = []
  const seen = new Set<string>()
  const governors = new Set<string>()
  for (const c of slice.cities) {
    if (seen.has(c.region)) bad.push(`dup.${c.region}`)
    seen.add(c.region)
    if (!statusOrder.includes(c.status)) bad.push(`status.${c.region}`)
    if (!(c.loyalty >= 0 && c.loyalty <= 100)) bad.push(`loyalty.${c.region}`)
    if (![0, 1, 2].includes(c.tribute)) bad.push(`tribute.${c.region}`)
    if (c.romanization !== undefined && !(c.romanization >= 0 && c.romanization <= 100)) bad.push(`romanization.${c.region}`)
    if (c.town !== undefined && !validTown(c.town)) bad.push(`town.${c.region}`)
    if (c.years < 0 || c.colonists < 0) bad.push(`counters.${c.region}`)
    if (c.upgrade && nextStatus(c.status) !== c.upgrade.to) bad.push(`upgrade.${c.region}`)
    if (c.governor) {
      if (governors.has(c.governor)) bad.push(`governor.${c.governor}`)
      governors.add(c.governor)
    }
  }
  if (slice.rebels.some(r => seen.has(r.region))) bad.push('rebels')
  if (facts && slice.cities.length > maxCities(facts.culture)) bad.push('cap')
  return bad
}
