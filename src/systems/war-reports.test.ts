import { describe, expect, it } from 'vitest'
import './index'
import { startGame } from '../game/city'
import { decode, encode } from '../game/save'
import { activeTimedMods } from './world'
import { applyBattle, pageById, type UiContext } from './registry'
import { reportsOf, resolveWarReward } from './reports'

const context: UiContext = { year: -753, era: 0, view: {}, roll: () => 0 }
const victory = () => applyBattle(startGame(9), { kind: 'defend', region: 'roma', enemy: { strength: 450, name: 'Hueste latina' }, won: true, result: 'crushing',
  details: { playerForce: 1000, enemyForce: 450, prisoners: 15, playerLosses: {}, enemyLosses: { curiaWarrior: 6 },
    rounds: ['Maniobra · Mantener', 'Choque · Cargar', 'Persecución · Flanquear'] } })

describe('informes de una victoria', () => {
  it('repite un choque guardado con sus datos y puede volver al informe', () => {
    const saved = decode(encode(victory()))
    const item = reportsOf(saved).items[0]
    const page = pageById('reports')!
    expect(page.render(saved, `r:${item.id}`, context)).toContain('Repetir el choque')
    expect(page.render(saved, `replay:${item.id}`, context)).toContain('data-foe="6"')
    expect(page.render(saved, `replay:${item.id}`, context)).toContain('Volver al informe')
  })

  it('permite escoger el destino de los prisioneros y paga cada recompensa una sola vez', () => {
    const before = victory()
    const id = reportsOf(before).items[0].id
    const ransom = resolveWarReward(before, id, 'ransom')?.state
    expect(ransom?.stock.coins).toBe(before.stock.coins + 45)
    expect(resolveWarReward(ransom!, id, 'work')).toBeUndefined()
    const work = resolveWarReward(before, id, 'work')?.state
    expect(activeTimedMods(work!)['production.stone']).toBeGreaterThan(0)
    const parade = resolveWarReward(ransom!, id, 'triumph')?.state
    expect(parade?.glory).toBe(before.glory + 12)
    expect(resolveWarReward(parade!, id, 'triumph')).toBeUndefined()
  })
})
