// Línea de órdenes del simulador (se carga desde scripts/sim.mjs). Escribe CSV y Markdown en docs/sim/.
import { mkdirSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { playCampaign, type CampaignResult, type Cadence } from '../src/sim/campaign'
import type { FastReason } from '../src/game/year'
import { policies, type PolicyId } from '../src/sim/policies'
import { rules, taxBands, storage, initialStock } from '../src/data/rules'
import { combat } from '../src/data/tactics'
import { worldRules } from '../src/game/world'

/** Experimentos: `--set rules.growth=0.014,combat.defender=1.2` cambia constantes en memoria (no toca los ficheros). */
function applyOverrides(spec: string | undefined) {
  if (!spec) return
  const roots: Record<string, unknown> = { rules, combat, worldRules, taxBands, storage, initialStock }
  for (const item of spec.split(',')) {
    const [path, raw] = item.split('=')
    const keys = path.split('.')
    let node = roots as Record<string, unknown>
    for (const key of keys.slice(0, -1)) node = node[key] as Record<string, unknown>
    node[keys.at(-1)!] = Number(raw)
  }
}
import { eraNames, eraTableMarkdown, meanCurve, openingSummary, pressSummary, surplusSummary, toCsv } from '../src/sim/report'

const flag = (args: string[], name: string, fallback?: string) => {
  const at = args.indexOf(`--${name}`)
  return at >= 0 ? args[at + 1] ?? 'true' : fallback
}

type Run = { id: PolicyId; cadence: Cadence; reasons?: readonly FastReason[]; name: string; title: string; list: CampaignResult[] }
const pct = (n: number) => `${Math.round(n * 100)} %`
const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0)

export async function main(args: string[], root: string) {
  applyOverrides(flag(args, 'set'))
  if (args[0] === 'scenario') {
    const { militiaVsEnemy, outcomeCounts, ratioRange } = await import('../src/sim/scenarios')
    for (const strength of [300, 410, 600]) {
      const duels = militiaVsEnemy(strength)
      console.log(`milicia 60 (640 pts) contra ${strength}:`, JSON.stringify(outcomeCounts(duels)), JSON.stringify(ratioRange(duels)))
    }
    return
  }
  const seeds = Number(flag(args, 'seeds', '4'))
  const outDir = resolve(root, flag(args, 'out', 'docs/sim')!)
  const tag = flag(args, 'tag', '')!
  const only = flag(args, 'only')
  const quiet = args.includes('--quiet')
  const until = Number(flag(args, 'until', '476'))
  mkdirSync(outDir, { recursive: true })
  const ids = (only ? [only] : Object.keys(policies)) as PolicyId[]
  const plan: Omit<Run, 'list'>[] = ids.map(id => ({ id, cadence: 'turn' as Cadence, name: id, title: policies[id].label }))
  if (!args.includes('--no-fast') && (!only || only === 'balanced')) {
    plan.push({ id: 'balanced', cadence: 'fast', reasons: [], name: 'balanced-avance-actual', title: 'Equilibrada · «Avanzar ▸▸» actual (sin pausa por obras)' })
    plan.push({ id: 'balanced', cadence: 'fast', reasons: ['work'], name: 'balanced-avance-actuar', title: 'Equilibrada · «Avanzar ▸▸» que se para al poder actuar' })
  }
  const runs: Run[] = []
  for (const item of plan) {
    const list: CampaignResult[] = []
    for (let seed = 1; seed <= seeds; seed++) {
      const started = Date.now()
      const result = playCampaign(item.id, seed, { classic: args.includes('--classic'), cadence: item.cadence, until, fastReasons: item.reasons })
      list.push(result)
      if (args.includes('--checkpoints')) {
        for (const m of [-700, -600, -509, -400, -264, -133, -27, 100, 235, 300, 400, 476]) {
          const r = result.rows.find(x => x.year >= m)
          if (r) console.log(`  ${String(r.year).padStart(5)} pob ${String(r.people).padStart(6)} caja ${String(r.coins).padStart(7)} neto ${String(r.taxes - r.upkeep).padStart(6)} trigo ${String(r.wheat).padStart(6)} sold ${String(r.soldiers).padStart(5)} fuerza ${String(r.ownPower).padStart(6)} hostil ${String(r.hostilePower).padStart(6)} terr ${r.territories} lv ${r.buildingLevels} fel ${r.happiness} imp ${r.tax}`)
        }
      }
      if (!quiet) console.log(`${item.name} semilla ${seed}: ${result.finalYear} ${result.finished ? 'fin' : 'INCOMPLETA'} · ${result.rows.at(-1)?.territories} terr. · ${result.rows.at(-1)?.people} hab. · ${result.counters.battlesWon}-${result.counters.battlesLost} · pactos ${result.counters.deals} (contraofertas ${result.counters.countersAccepted}, territorios ${result.counters.transfers}), obras ${result.counters.projects}, rutas ${result.counters.routes}, entregas ${result.counters.contracts} · ${((Date.now() - started) / 1000).toFixed(1)} s${result.error ? ` · ERROR ${result.error}` : ''}`)
    }
    runs.push({ ...item, list })
    const name = `${item.name}${tag}`
    writeFileSync(join(outDir, `curva-${name}.csv`), toCsv(meanCurve(list)))
    writeFileSync(join(outDir, `partida-${name}-semilla1.csv`), toCsv(list[0].rows))
    writeFileSync(join(outDir, `batallas-${name}.csv`), ['semilla,año,tipo,región,fuerza propia,fuerza enemiga,razón,resultado,bajas propias %,táctica',
      ...list.flatMap(r => r.battles.map(b => [r.seed, b.year, b.kind, b.region, Math.round(b.own), Math.round(b.enemy), b.ratio.toFixed(2), b.outcome, Math.round(b.ownLossPct * 100), b.tactic].join(',')))].join('\n') + '\n')
  }
  const md = [`# Simulación de campañas${tag ? ` (${tag})` : ''}`, '',
    `Generado con \`node scripts/sim.mjs\` (${seeds} semillas por política, 753 a. C. → ${until > 0 ? `${until} d. C.` : `${-until} a. C.`}). Cifras medias sobre las semillas; las curvas año a año están en los CSV de esta carpeta.`,
    flag(args, 'set') ? `Constantes cambiadas en memoria para este experimento: \`${flag(args, 'set')}\`.` : '', '',
    '## Resumen', '', '| Corrida | Completas | Puntos | Territorios | Habitantes | Batallas ganadas–perdidas | Regiones perdidas | Años sin acción | Pulsaciones por año |', '| --- | --- | --- | --- | --- | --- | --- | --- | --- |']
  for (const { title, list, cadence } of runs) {
    const years = avg(list.map(r => r.rows.length))
    md.push(`| ${title} | ${list.filter(r => r.finished).length}/${list.length} | ${Math.round(avg(list.map(r => r.rows.at(-1)?.score ?? 0)))} | ${avg(list.map(r => r.rows.at(-1)?.territories ?? 0)).toFixed(1)} | ${Math.round(avg(list.map(r => r.rows.at(-1)?.people ?? 0)))} | ${Math.round(avg(list.map(r => r.counters.battlesWon)))}–${Math.round(avg(list.map(r => r.counters.battlesLost)))} | ${avg(list.map(r => r.counters.lostRegions)).toFixed(1)} | ${pct(avg(list.flatMap(r => r.rows.map(x => x.idle))))} | ${cadence === 'turn' ? '1,00' : (avg(list.map(r => r.presses.length)) / Math.max(1, years)).toFixed(2)} |`)
  }
  md.push('')
  for (const { title, list, cadence } of runs) {
    const open = openingSummary(list)
    const sur = surplusSummary(list)
    md.push(`## ${title}`, '',
      `Campañas completas: ${list.filter(r => r.finished).length}/${list.length}.`, '',
      `- Primeros ${open.years} años: ${pct(open.idleShare)} de turnos sin acción útil (racha máxima ${open.maxIdle}), ${open.actions.toFixed(1)} acciones por turno, ${Math.round(open.peopleEnd)} habitantes y ${Math.round(open.coinsEnd)} denarios al final, hambre ${pct(open.hunger)} de los años.`,
      `- Excedentes desde la república primeriza: caja mediana = ${sur.coinsYearsMedian.toFixed(1)} años de ingresos netos; caja al tope ${pct(sur.coinsFull)} de los años, trigo al tope ${pct(sur.wheatFull)}; se pierden de media ${Math.round(sur.wastedCoins)} denarios y ${Math.round(sur.wastedWheat)} de trigo al año.`, '',
      eraTableMarkdown(list), '')
    if (cadence === 'fast') {
      const p = pressSummary(list)
      md.push('### Años que avanza cada pulsación', '', `Pulsaciones: ${p.total}. Media ${p.mean.toFixed(2)} años, mediana ${p.median}.`, '',
        '| Época | Pulsaciones | Media | Mediana | % de 1 año | % por límite |', '| --- | --- | --- | --- | --- | --- |',
        ...p.byEra.filter(e => e.count).map(e => `| ${eraNames[e.era]} | ${e.count} | ${e.mean.toFixed(2)} | ${e.median} | ${Math.round(e.one * 100)} | ${Math.round(e.limit * 100)} |`), '',
        '| Motivo de parada | Veces |', '| --- | --- |', ...Object.entries(p.reasons).sort((a, b) => b[1] - a[1]).map(([k, v]) => `| ${k} | ${v} |`), '')
    }
  }
  writeFileSync(join(outDir, `RESUM${tag}.md`), md.join('\n') + '\n')
  console.log(`Escrito en ${outDir}`)
  if (!quiet) console.log(md.join('\n'))
}
