#!/usr/bin/env node
// Una campaña completa (política + llavor) amb les mètriques d'economia: població, caixa, puntuació, fam, revoltes i nivells d'edifici.
// Ús: node scripts/sim-metriques.mjs --policy builder --seed 1   (escriu una línia JSON). Es llança en paral·lel amb xargs.
import { createServer } from 'vite'
import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const args = process.argv.slice(2)
const flag = (n, d) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : d }
const stubCss = { name: 'stub', enforce: 'pre', resolveId: id => (id.endsWith('.css') ? '\0stub.css' : undefined), load: id => (id === '\0stub.css' ? 'export default {}' : undefined) }
const server = await createServer({ root, plugins: [stubCss], logLevel: 'error', server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom', optimizeDeps: { noDiscovery: true } })
try {
  const { playCampaign } = await server.ssrLoadModule('/src/sim/campaign.ts')
  const policy = flag('policy', 'balanced'); const seed = Number(flag('seed', '1'))
  const routeLimit = Number(flag('route-limit', '5'))
  if (!Number.isSafeInteger(routeLimit) || routeLimit < 0) throw new Error('El límit de rutes ha de ser un enter no negatiu.')
  const r = playCampaign(policy, seed, { routeLimit, cadence: 'turn', keepHistory: !!flag('save'), until: Number(flag('until', '476')) })
  if (flag('save')) {
    const { encode, decode } = await server.ssrLoadModule('/src/game/save.ts')
    const { writeFileSync } = await import('node:fs')
    writeFileSync(flag('save'), encode(decode(encode(r.state))))
  }
  const rows = r.rows; const last = rows.at(-1)
  const at = y => rows.find(x => x.year >= y) ?? last
  const kinds = {}
  for (const b of r.state.buildings) (kinds[b.kind] ??= []).push(b.level)
  const sum = k => rows.reduce((n, x) => n + x[k], 0)
  const out = { full: rows.filter(x=>x.wheat>=x.wheatCap).length, near:rows.filter(x=>x.wheat>=.95*x.wheatCap).length, years: rows.length, empty: sum('idle'), early: rows.slice(0,60).filter(x=>x.idle).length, uses:r.counters, policy, seed, finalYear: r.finalYear, romeFell: r.romeFell, routeLimit: r.routeLimit, error: r.error ? r.error.split('\n')[0] : undefined,
    people: last.people, housing: last.housing, peak: Math.max(...rows.map(x => x.people)),
    pop: Object.fromEntries([-700, -500, -264, 0, 200, 400].map(y => [y, at(y).people])),
    coins: Math.round(last.coins), minCoins: Math.round(Math.min(...rows.map(x => x.coins))), score: Math.round(last.score), terr: last.territories,
    famine: sum('foodDeficit'), revolts: sum('revolt'), idle: Math.round(sum('idle') / rows.length * 100), wastedWheat: Math.round(sum('wastedWheat') / rows.length),
    happiness: Math.round(sum('happiness') / rows.length), forum: last.forum, forum2: rows.find(x => x.forum >= 2)?.year, kinds }
  console.log(JSON.stringify(out))
} finally { await server.close() }
