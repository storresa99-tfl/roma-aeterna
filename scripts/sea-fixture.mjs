// Desat per reproduir el viatge per mar al navegador. No modifica cap partida del jugador.
import { createServer } from 'vite'
import { writeFileSync } from 'node:fs'
const server = await createServer({ server: { middlewareMode:true, hmr:false, ws:false }, appType:'custom', optimizeDeps:{ noDiscovery:true } })
try {
  await server.ssrLoadModule('/src/systems/index.ts')
  const { startGame } = await server.ssrLoadModule('/src/game/city.ts')
  const { withBuildings } = await server.ssrLoadModule('/src/game/test-state.ts')
  const { encode, decode } = await server.ssrLoadModule('/src/game/save.ts')
  const { attackRequest } = await server.ssrLoadModule('/src/systems/world.ts')
  const s = withBuildings(startGame(7),'market',['port',2])
  s.year = -250
  s.stock.coins = 2500
  s.systems.world.scouted = ['sicilia']
  const force = (id,name,units) => ({ id,name,units,morale:95,location:'roma',orders:'stay',campaignYears:0 })
  Object.assign(s.systems.army, { nextId:3, fleets:[force('f2','Flota de Ostia',{quinquereme:40})],
    armies:[force('a1','Primera',{curiaWarrior:100})] })
  if (!attackRequest(s,'sicilia')?.naval) throw Error('Cal un objectiu naval')
  writeFileSync(process.argv[2] ?? '/tmp/roma-sea.json', encode(decode(encode(s))))
} finally { await server.close() }
