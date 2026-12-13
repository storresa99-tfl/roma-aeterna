#!/usr/bin/env node
// node scripts/nexus.mjs [índice de bloque] [total de bloques] > resultados.csv
// Prueba de campaña y carga con semilla reproducible.
import { createServer } from 'vite'
import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
// Las hojas de estilo no hacen falta sin interfaz: se sustituyen por un módulo vacío.
const stubCss = { name: 'sim-stub-css', enforce: 'pre', resolveId: id => (id.endsWith('.css') ? '\0stub.css' : undefined), load: id => (id === '\0stub.css' ? 'export default {}' : undefined) }
const server = await createServer({ root, plugins: [stubCss], logLevel: 'error', server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom', optimizeDeps: { noDiscovery: true } })
try {
  const cli = await server.ssrLoadModule('/src/sim/nexus.ts')
  await cli.main(Number(process.argv[2]??0),Number(process.argv[3]??1))
} finally {
  await server.close()
}
