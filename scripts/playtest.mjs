#!/usr/bin/env node
// Simulador de campañas sin interfaz (motor real, sin DOM). Uso:
//   node scripts/sim.mjs [--seeds 6] [--out docs/sim] [--only balanced] [--quiet]
// Carga src/sim/cli.ts con el transformador de Vite (SSR), igual que Vitest, y escribe CSV y Markdown en docs/sim/.
import { createServer } from 'vite'
import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
// Las hojas de estilo no hacen falta sin interfaz: se sustituyen por un módulo vacío.
const stubCss = { name: 'sim-stub-css', enforce: 'pre', resolveId: id => (id.endsWith('.css') ? '\0stub.css' : undefined), load: id => (id === '\0stub.css' ? 'export default {}' : undefined) }
const server = await createServer({ root, plugins: [stubCss], logLevel: 'error', server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom', optimizeDeps: { noDiscovery: true } })
try {
  const cli = await server.ssrLoadModule('/scripts/playtest.ts')
  await cli.main(process.argv.slice(2), root)
} finally {
  await server.close()
}
