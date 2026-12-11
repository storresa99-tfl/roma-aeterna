#!/usr/bin/env node
// Mide el ritmo de la conquista (equilibrio): regiones en mano en cada fecha, batallas, razón, revueltas, caja, puntuación y si Roma cae.
// Uso: node scripts/sim-equilibri.mjs --policy warmonger --seeds 5 [--out fichero.json] [--neglect]
import { createServer } from 'vite'
import { writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const args = process.argv.slice(2)
const flag = (n, d) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : d }
const stubCss = { name: 'stub', enforce: 'pre', resolveId: id => (id.endsWith('.css') ? '\0stub.css' : undefined), load: id => (id === '\0stub.css' ? 'export default {}' : undefined) }
const server = await createServer({ root, plugins: [stubCss], logLevel: 'error', server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom', optimizeDeps: { noDiscovery: true } })
try {
  const { Sim } = await server.ssrLoadModule('/src/sim/harness.ts')
  const { playCampaign } = await server.ssrLoadModule('/src/sim/campaign.ts')
  const seeds = Number(flag('seeds', '5'))
  const policy = flag('policy', 'warmonger')
  const marks = [-500, -300, -150, -30, 100, 300, 476]
  // Jugador descuidado: elige la salida pero no deja nunca guarnición en lo conquistado.
  if (args.includes('--neglect')) Sim.prototype.settle = function (region, choice = 'province') {
    if (this.world.settling?.some(item => item.region === region)) this.click('settle', 'settle-choose', `${region}/${choice}`)
  }
  const original = Sim.prototype.step
  let revolts = 0
  Sim.prototype.step = function () {
    original.call(this)
    const last = this.state.journal.at(-1)
    for (const line of last?.chronicle ?? []) if (/se rebela/.test(line.text)) revolts++
  }
  const out = []
  for (let seed = 1; seed <= seeds; seed++) {
    revolts = 0
    const t = Date.now()
    const r = playCampaign(policy, seed, { cadence: 'turn' })
    const at = m => (r.rows.find(x => x.year >= m) ?? r.rows.at(-1))?.territories
    const held = Object.fromEntries(marks.map(m => [m, at(m)]))
    const attacks = r.battles.filter(b => b.kind === 'attack')
    const defs = r.battles.filter(b => b.kind === 'defend')
    const mean = attacks.length ? attacks.reduce((a, b) => a + b.ratio, 0) / attacks.length : 0
    const last = r.rows.at(-1)
    const first = m => r.rows.find(x => x.territories >= m)?.year
    const row = { seed, finalYear: r.finalYear, held, peak: Math.max(...r.rows.map(x => x.territories)), finalHeld: last?.territories, first10: first(10), first20: first(20), first29: first(29),
      revolts, lostRegions: r.counters.lostRegions, attacksWon: attacks.filter(b => b.won).length, attacksLost: attacks.filter(b => !b.won).length,
      defWon: defs.filter(b => b.won).length, defLost: defs.filter(b => !b.won).length, meanRatio: Number(mean.toFixed(2)),
      coins: Math.round(last?.coins ?? 0), minCoins: Math.round(Math.min(...r.rows.map(x => x.coins))), score: Math.round(last?.score ?? 0),
      romeFell: r.finalYear < 476 || last?.territories === 0, error: r.error }
    out.push(row)
    console.log(policy, JSON.stringify(row), `${((Date.now() - t) / 1000).toFixed(0)}s`)
  }
  const file = flag('out')
  if (file) writeFileSync(file, JSON.stringify({ policy, rows: out }, null, 1))
} finally { await server.close() }
