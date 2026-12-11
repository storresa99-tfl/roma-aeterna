#!/usr/bin/env node
// Mide la conquista: regiones en mano a lo largo del tiempo, revueltas y razón de batalla. Uso: node scripts/sim-conquesta.mjs [--seeds 3] [--out fichero.json] [--only warmonger]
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
  const seeds = Number(flag('seeds', '3'))
  const only = flag('only')
  const marks = [-700, -600, -500, -400, -300, -200, -100, 0, 100, 200, 300, 400, 476]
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
  const out = {}
  for (const policy of (only ? [only] : ['warmonger', 'balanced'])) {
    out[policy] = []
    for (let seed = 1; seed <= seeds; seed++) {
      revolts = 0
      const t = Date.now()
      const r = playCampaign(policy, seed, { cadence: 'turn' })
      const held = Object.fromEntries(marks.map(m => [m, (r.rows.find(x => x.year >= m) ?? r.rows.at(-1))?.territories]))
      const attacks = r.battles.filter(b => b.kind === 'attack')
      const ratios = attacks.map(b => b.ratio)
      const mean = ratios.length ? ratios.reduce((a, b) => a + b, 0) / ratios.length : 0
      const peak = Math.max(...r.rows.map(x => x.territories))
      const row = { seed, finalYear: r.finalYear, held, peak, finalHeld: r.rows.at(-1)?.territories, revolts, lostRegions: r.counters.lostRegions,
        attacksWon: attacks.filter(b => b.won).length, attacksLost: attacks.filter(b => !b.won).length, meanRatio: Number(mean.toFixed(2)), error: r.error }
      out[policy].push(row)
      console.log(policy, JSON.stringify(row), `${((Date.now() - t) / 1000).toFixed(0)}s`)
    }
  }
  const file = flag('out')
  if (file) writeFileSync(file, JSON.stringify(out, null, 1))
} finally { await server.close() }
