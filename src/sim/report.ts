// Informes del simulador: CSV de curvas y tablas Markdown por época. Funciones puras (sin ficheros).
import { eras } from '../data/rules'
import type { CampaignResult, YearRow } from './campaign'

export const eraNames = ['Monarquía', 'República primeriza', 'Guerras Púnicas', 'República tardía', 'Alto Imperio', 'Crisis del s. III', 'Bajo Imperio']
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0)
const mean = (xs: number[]) => (xs.length ? sum(xs) / xs.length : 0)
const median = (xs: number[]) => { const s = [...xs].sort((a, b) => a - b); return s.length ? s[Math.floor(s.length / 2)] : 0 }
const fmt = (n: number, d = 0) => (Number.isFinite(n) ? n.toLocaleString('es-ES', { maximumFractionDigits: d, minimumFractionDigits: d }) : '–')

export const columns = Object.keys({
  year: 0, era: 0, wheat: 0, wood: 0, stone: 0, iron: 0, coins: 0, wheatCap: 0, coinsCap: 0, people: 0, housing: 0, happiness: 0, tax: 0, soldiers: 0,
  ownPower: 0, hostilePower: 0, hostileCount: 0, weakestTarget: 0, medianTarget: 0, territories: 0, battlesWon: 0, battlesLost: 0, eventsResolved: 0,
  actions: 0, idle: 0, wastedWheat: 0, wastedCoins: 0, grain: 0, taxes: 0, upkeep: 0, foodDeficit: 0, revolt: 0, buildingLevels: 0, forum: 0, score: 0,
}) as (keyof YearRow)[]

export const toCsv = (rows: YearRow[]) => [columns.join(','), ...rows.map(r => columns.map(c => r[c]).join(','))].join('\n') + '\n'

/** Curva media por año de varias campañas de la misma política. */
export function meanCurve(results: CampaignResult[]): YearRow[] {
  const byYear = new Map<number, YearRow[]>()
  for (const r of results) for (const row of r.rows) byYear.set(row.year, [...(byYear.get(row.year) ?? []), row])
  return [...byYear.entries()].sort((a, b) => (a[0] > 0 ? a[0] - 1 : a[0]) - (b[0] > 0 ? b[0] - 1 : b[0])).map(([year, rows]) => {
    const out = { year } as Record<string, number>
    for (const c of columns) if (c !== 'year') out[c] = Math.round(mean(rows.map(r => r[c])) * 100) / 100
    return out as unknown as YearRow
  })
}

export type EraSummary = {
  era: number
  years: number
  people: number
  peopleEnd: number
  coins: number
  coinsFullShare: number
  wheatFullShare: number
  happiness: number
  soldiers: number
  ownPower: number
  hostileMax: number
  targetWeakest: number
  targetMedian: number
  battles: number
  winRate: number
  territoriesEnd: number
  idleShare: number
  maxIdle: number
  actionsPerYear: number
  wastedWheatPerYear: number
  deficitShare: number
  revolts: number
  scoreEnd: number
}

/** Resumen por época de una lista de campañas (media sobre semillas). */
export function eraSummary(results: CampaignResult[]): EraSummary[] {
  return eras.map((_, era) => {
    const per = results.map(r => ({ r, rows: r.rows.filter(x => x.era === era) })).filter(x => x.rows.length)
    if (!per.length) return undefined
    const all = per.flatMap(x => x.rows)
    const battles = per.flatMap(x => x.r.battles.filter(b => eras.findLastIndex(e => b.year >= e) === era))
    const idleRuns = per.map(({ rows }) => {
      let best = 0
      let run = 0
      for (const row of rows) { run = row.idle ? run + 1 : 0; best = Math.max(best, run) }
      return best
    })
    return {
      era,
      years: mean(per.map(x => x.rows.length)),
      people: mean(all.map(r => r.people)),
      peopleEnd: mean(per.map(x => x.rows.at(-1)!.people)),
      coins: median(all.map(r => r.coins)),
      coinsFullShare: mean(all.map(r => (r.coins >= r.coinsCap * 0.9 ? 1 : 0))),
      wheatFullShare: mean(all.map(r => (r.wheat >= r.wheatCap * 0.9 ? 1 : 0))),
      happiness: mean(all.map(r => r.happiness)),
      soldiers: mean(all.map(r => r.soldiers)),
      ownPower: mean(all.map(r => r.ownPower)),
      hostileMax: Math.max(0, ...all.map(r => r.hostilePower)),
      targetWeakest: mean(all.map(r => r.weakestTarget)),
      targetMedian: mean(all.map(r => r.medianTarget)),
      battles: battles.length / per.length,
      winRate: battles.length ? battles.filter(b => b.won).length / battles.length : NaN,
      territoriesEnd: mean(per.map(x => x.rows.at(-1)!.territories)),
      idleShare: mean(all.map(r => r.idle)),
      maxIdle: Math.max(...idleRuns),
      actionsPerYear: mean(all.map(r => r.actions)),
      wastedWheatPerYear: mean(all.map(r => r.wastedWheat)),
      deficitShare: mean(all.map(r => r.foodDeficit)),
      revolts: per.reduce((n, x) => n + x.rows.reduce((m, r) => m + r.revolt, 0), 0) / per.length,
      scoreEnd: mean(per.map(x => x.rows.at(-1)!.score)),
    } satisfies EraSummary
  }).filter((x): x is EraSummary => !!x)
}

export function eraTableMarkdown(results: CampaignResult[]): string {
  const rows = eraSummary(results)
  const head = '| Época | Años | Pobl. final | Felic. | Soldados | Fuerza propia | Objetivo más débil | Enemigo mediano | Ejército hostil máx. | Batallas/camp. | % victorias | Territorios | Caja mediana | % años caja llena | % años trigo lleno | Años sin acción (máx. racha) | Acciones/año | Hambre % | Revueltas |'
  const sep = '|' + ' --- |'.repeat(19)
  const body = rows.map(r => `| ${eraNames[r.era]} | ${fmt(r.years)} | ${fmt(r.peopleEnd)} | ${fmt(r.happiness)} | ${fmt(r.soldiers)} | ${fmt(r.ownPower)} | ${fmt(r.targetWeakest)} | ${fmt(r.targetMedian)} | ${fmt(r.hostileMax)} | ${fmt(r.battles, 1)} | ${Number.isNaN(r.winRate) ? '–' : fmt(r.winRate * 100)} | ${fmt(r.territoriesEnd, 1)} | ${fmt(r.coins)} | ${fmt(r.coinsFullShare * 100)} | ${fmt(r.wheatFullShare * 100)} | ${fmt(r.idleShare * 100)} % (${r.maxIdle}) | ${fmt(r.actionsPerYear, 1)} | ${fmt(r.deficitShare * 100)} | ${fmt(r.revolts, 1)} |`)
  return [head, sep, ...body].join('\n')
}

/** Estadística del avance rápido: años por pulsación, por época, y motivos de parada. */
export function pressSummary(results: CampaignResult[]) {
  const presses = results.flatMap(r => r.presses)
  const byEra = eras.map((_, era) => {
    const list = presses.filter(p => p.era === era)
    return { era, count: list.length, mean: mean(list.map(p => p.years)), median: median(list.map(p => p.years)), one: list.filter(p => p.years === 1).length / Math.max(1, list.length), limit: list.filter(p => p.reason === 'limit').length / Math.max(1, list.length) }
  })
  const reasons: Record<string, number> = {}
  for (const p of presses) reasons[p.reason] = (reasons[p.reason] ?? 0) + 1
  return { total: presses.length, mean: mean(presses.map(p => p.years)), median: median(presses.map(p => p.years)), byEra, reasons }
}

/** Los primeros años de la partida: ¿hay algo útil que hacer casi cada turno? */
export function openingSummary(results: CampaignResult[], years = 60) {
  const per = results.map(r => r.rows.slice(0, years))
  const rows = per.flat()
  const streaks = per.map(list => { let best = 0; let run = 0; for (const r of list) { run = r.idle ? run + 1 : 0; best = Math.max(best, run) } return best })
  return {
    years, idleShare: mean(rows.map(r => r.idle)), maxIdle: Math.max(0, ...streaks), actions: mean(rows.map(r => r.actions)),
    peopleEnd: mean(per.map(l => l.at(-1)?.people ?? 0)), coinsEnd: mean(per.map(l => l.at(-1)?.coins ?? 0)),
    hunger: mean(rows.map(r => r.foodDeficit)), wasted: mean(rows.map(r => r.wastedWheat + r.wastedCoins)),
  }
}
/** Excedentes: años de ingresos netos guardados en caja (mediana) y % de años con algún almacén al tope, desde una época. */
export function surplusSummary(results: CampaignResult[], fromEra = 1) {
  const rows = results.flatMap(r => r.rows.filter(x => x.era >= fromEra))
  const yearsOfIncome = rows.map(r => r.coins / Math.max(1, r.taxes - r.upkeep))
  return {
    coinsYearsMedian: median(yearsOfIncome),
    coinsFull: mean(rows.map(r => (r.coins >= r.coinsCap * 0.9 ? 1 : 0))),
    wheatFull: mean(rows.map(r => (r.wheat >= r.wheatCap * 0.9 ? 1 : 0))),
    wastedCoins: mean(rows.map(r => r.wastedCoins)),
    wastedWheat: mean(rows.map(r => r.wastedWheat)),
  }
}
