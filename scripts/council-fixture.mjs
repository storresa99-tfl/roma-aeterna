// Desat sintètic per comprovar el Consell, les províncies, els comandaments i un setge.
import { createServer } from 'vite'
import { writeFileSync } from 'node:fs'
const server = await createServer({ server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom', optimizeDeps: { noDiscovery: true } })
try {
  await server.ssrLoadModule('/src/systems/index.ts')
  const { startGame, storageCaps } = await server.ssrLoadModule('/src/game/city.ts')
  const { encode, decode } = await server.ssrLoadModule('/src/game/save.ts')
  const { claimRegion } = await server.ssrLoadModule('/src/game/world.ts')
  const { syncSubjects } = await server.ssrLoadModule('/src/systems/trade.ts')
  const { recruit, assign } = await server.ssrLoadModule('/src/game/heroes.ts')
  const state = startGame(1)
  const s = state.systems
  for (const id of ['latium','sabina']) s.world = claimRegion(s.world, id)
  s.subjects = syncSubjects(state)
  s.heroes = assign(recruit(s.heroes,'romulo',1000).slice,'romulo','general','a1').slice
  s.army.armies = [{ id:'a1', name:'Primera', units:{curiaWarrior:30}, general:'romulo', morale:60, location:'roma', orders:'siege', target:'veii', campaignYears:2 }]
  s.army.nextId = 2
  s.sieges.active = [{ target:'veii', force:'a1', elapsed:2, supplies:30, breach:10, method:'blockade' }]
  state.buildings.find(b => b.kind === 'forum').level = 2
  s.strategy.victories.romulo = 1
  s.strategy.difficulty = 2
  state.stock.coins = storageCaps(state).coins
  writeFileSync(process.argv[2] ?? '/tmp/roma-council.json', encode(decode(encode(state))))
} finally {
  await server.close()
}
