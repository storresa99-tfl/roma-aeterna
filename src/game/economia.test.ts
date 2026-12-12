// Correcciones de economía (11/12/2026): almacén del Foro, crecimiento inicial, venta del excedente, desgaste por tamaño y puntuación.
import { describe, expect, it } from 'vitest'
import { buildings, levelUnits } from '../data/buildings'
import { baseGoods } from '../data/goods'
import { rules, storage } from '../data/rules'
import { endRules, eraScore, rankIndex, type EraStats } from './ending'
import type { Era } from './contracts'
import { startGame, storageBonus, storageCaps } from './city'
import { buildingPanel } from '../ui/panels'
import { initialTrade, quote, sellOverflow, sellRoom, sellSurplus, surplusKeep, tradeGoods, validateTrade, type TradeState } from './trade'
import { advanceYear, economy, morale, soldierUpkeep } from './year'
import type { State } from './types'

const withForum = (level: number): State => {
  const state = startGame(1)
  state.buildings.find(b => b.kind === 'forum')!.level = level
  return state
}
const market = (state: State, level = 1): State => ({ ...state, buildings: [...state.buildings, { id: 99, kind: 'market', district: 'palatine', x: 0, z: 0, level, variant: 0 }] })
const withTrade = (state: State, slice: Partial<TradeState> = {}): State => ({ ...state, systems: { ...state.systems, trade: { ...initialTrade(), luxuryHappiness: 0, culture: 0, ...slice } } })

describe('almacén del Foro', () => {
  it('cada nivel del Foro amplía el almacén (antes el nivel 2 no daba nada)', () => {
    const caps = [1, 2, 3, 4, 5].map(level => storageCaps(withForum(level)))
    for (let i = 1; i < caps.length; i++) for (const r of ['wood', 'stone', 'iron', 'coins'] as const) expect(caps[i][r]).toBeGreaterThan(caps[i - 1][r])
    expect(caps[1].wood - caps[0].wood).toBe(storageBonus('forum', buildings.forum.storage!.wood!, 2) - buildings.forum.storage!.wood!)
    expect(storageBonus('forum', 135, 2)).toBeGreaterThan(135)
  })
  it('el Granero y el resto siguen creciendo por nivel', () => {
    // Un solo granero: a nivel 3 rinde como 3 × n(3) graneros de nivel 1 (n = copias equivalentes).
    expect(storageBonus('granary', 405, 3)).toBe(Math.round(405 * levelUnits('granary', 3)))
    expect(storageBonus('granary', 405, 3)).toBe(1725)
    expect(storageCaps(startGame(1)).coins).toBe(storage.coins + buildings.forum.storage!.coins!)
  })
})

describe('ficha del Foro', () => {
  it('muestra la mejora real del almacén (antes «135 → 135»)', () => {
    const state = startGame(1)
    const html = buildingPanel(state, state.buildings.find(b => b.kind === 'forum')!.id, false)
    const next = storageBonus('forum', 135, 2)
    expect(next).toBeGreaterThan(135)
    expect(html).toContain(`135 → ${next}`)
    expect(html).not.toContain('135 → 135')
  })
})

describe('principio de partida', () => {
  it('la ciudad pequeña crece más deprisa y llega al Foro 2 mucho antes de 10 años', () => {
    let state = startGame(3)
    let year = 0
    while (state.people < rules.forumSecondLevelPopulation && year < 30) { state = advanceYear(state); year++ }
    expect(year).toBeLessThanOrEqual(8)
    expect(year).toBeGreaterThan(0)
  })
  it('el bono desaparece al crecer: una ciudad grande crece al ritmo normal', () => {
    const big = startGame(3)
    big.people = rules.earlyGrowthUntil
    big.stock.wheat = 5000
    const grown = advanceYear(big).people - big.people
    expect(grown).toBeLessThanOrEqual(Math.round(big.people * rules.growth * 2))
  })
})

describe('desgaste por tamaño', () => {
  it('el descontento y la corrupción suben con la población; el soldado cuesta más en épocas tardías', () => {
    const small = startGame(1)
    const large = { ...startGame(1), people: 40000 }
    expect(morale(large, 40000).extra).toBeLessThan(morale(small, 300).extra)
    expect(economy(large).corruption / economy(large).taxes).toBeGreaterThan(economy(small).corruption / Math.max(1, economy(small).taxes))
    expect(soldierUpkeep(400)).toBeGreaterThan(soldierUpkeep(-700) * 2)
    expect(economy({ ...startGame(1), year: 400 }).upkeep).toBeGreaterThan(economy(startGame(1)).upkeep)
  })
})

describe('vender el excedente', () => {
  const keep = { wheat: 100, wood: 100, stone: 100, iron: 100 }
  const stock = { wheat: 1000, wood: 500, stone: 100, iron: 0, coins: 10 }
  it('vende lo que supera la reserva y deja el resto', () => {
    const r = sellSurplus(initialTrade(), stock, keep, {}, 1)
    expect(r.stock.wheat).toBe(-Math.min(900, sellRoom(initialTrade(), 'wheat')))
    expect(r.stock.wood).toBe(-Math.min(400, sellRoom(initialTrade(), 'wood')))
    expect(r.stock.stone).toBeUndefined()
    expect(r.coins).toBeGreaterThan(0)
    expect(r.stock.coins).toBe(r.coins)
    expect(r.slice.prices.wheat).toBeLessThan(initialTrade().prices.wheat)
  })
  it('sin Mercado o sin excedente da error', () => {
    expect(() => sellSurplus(initialTrade(), stock, keep, {}, 0)).toThrow()
    expect(() => sellSurplus(initialTrade(), { ...stock, wheat: 50, wood: 50 }, keep, {}, 1)).toThrow()
  })
  it('vender de golpe hunde el precio: el segundo lote paga menos que el primero', () => {
    const small = { wheat: 200, wood: 0, stone: 0, iron: 0, coins: 0 }
    const first = sellSurplus(initialTrade(), small, keep, {}, 1)
    const again = sellSurplus(first.slice, small, keep, {}, 1)
    expect(again.coins).toBeLessThan(first.coins * 0.8)
  })
  it('el mercado se satura: pasado el suelo de precio las unidades que sobran no pagan nada y el excedente anual no es una mina de denarios', () => {
    const room = sellRoom(initialTrade(), 'wheat')
    expect(room).toBeGreaterThan(50)
    expect(room).toBeLessThan(400)
    const edge = quote(initialTrade(), 'wheat', -room).coins
    expect(quote(initialTrade(), 'wheat', -(room + 500)).coins - edge).toBeLessThan(4)
    // Tras vaciar el mercado, la repetición anual (el precio solo recupera un 8 % del hueco) paga una fracción.
    let slice = tradeGoods(initialTrade(), 'wheat', -room, { wheat: 99999, wood: 0, stone: 0, iron: 0, coins: 0 }).slice
    expect(sellRoom(slice, 'wheat')).toBeLessThan(2)
    const next = { ...slice, prices: { ...slice.prices, wheat: slice.prices.wheat + (4 - slice.prices.wheat) * 0.08 } }
    slice = next
    expect(sellRoom(slice, 'wheat')).toBeLessThan(room / 5)
  })
  it('la reserva del trigo cubre dos años de consumo', () => {
    expect(surplusKeep('wheat', 480, 400)).toBe(800)
    expect(surplusKeep('wheat', 480, 10)).toBe(120)
    expect(surplusKeep('wood', 1000)).toBe(400)
    expect(baseGoods).toContain('wheat')
  })
})

describe('venta automática del desbordamiento', () => {
  const full = (autoSell: boolean): State => {
    const state = withTrade(market(startGame(5)), { autoSell })
    state.stock.wheat = storageCaps(state).wheat
    state.stock.coins = 50
    return state
  }
  it('con la opción activa el trigo que desborda se vende; sin ella se pierde', () => {
    const off = advanceYear(full(false)).journal.at(-1)!
    const on = advanceYear(full(true)).journal.at(-1)!
    expect(off.wasted.wheat).toBeGreaterThan(0)
    expect(on.wasted.wheat).toBe(0)
    expect(on.delta.coins).toBeGreaterThan(off.delta.coins)
    expect(on.chronicle?.some(c => /Venta automática/.test(c.text))).toBe(true)
  })
  it('sin Mercado no se vende nada aunque esté activada', () => {
    const state = withTrade(startGame(5), { autoSell: true })
    state.stock.wheat = storageCaps(state).wheat
    expect(advanceYear(state).journal.at(-1)!.wasted.wheat).toBeGreaterThan(0)
  })
  it('sellOverflow no hace nada sin Mercado y la validación acepta el campo opcional', () => {
    expect(sellOverflow(initialTrade(), { wheat: 100 }, {}, 0).coins).toBe(0)
    expect(validateTrade({ ...initialTrade(), autoSell: true })).toEqual([])
    expect(validateTrade(initialTrade())).toEqual([])
    expect(validateTrade({ ...initialTrade(), autoSell: 'yes' as unknown as boolean })).toContain('autoSell')
  })
})

describe('avisos de almacén lleno', () => {
  it('no se repite el aviso en los cuatro años siguientes', () => {
    let state = startGame(7)
    state.stock.wood = storageCaps(state).wood - 1
    state = advanceYear(state)
    expect(state.journal.at(-1)!.stops.some(s => s.kind === 'full' && s.resource === 'wood')).toBe(true)
    for (let i = 0; i < 2; i++) {
      state.stock.wood = storageCaps(state).wood - 1
      state = advanceYear(state)
      expect(state.journal.at(-1)!.stops.some(s => s.kind === 'full' && s.resource === 'wood')).toBe(false)
    }
  })
})

describe('puntuación', () => {
  const stats = (over: object): EraStats => ({ era: 6 as Era, regions: 2, people: 45000, culture: 94, glory: 3300, happiness: 78, objectives: 13, ...over })
  it('el constructor, el belicista y el equilibrado quedan a menos de un 15 % entre sí', () => {
    const builder = eraScore(stats({})).total
    const warmonger = eraScore(stats({ people: 33000, glory: 14000 })).total
    const balanced = eraScore(stats({ people: 39000, glory: 4800 })).total
    const all = [builder, warmonger, balanced]
    expect(Math.max(...all) / Math.min(...all)).toBeLessThan(1.15)
  })
  it('la gloria ya no domina la puntuación y los rangos siguen ordenados', () => {
    const score = eraScore(stats({ glory: 14000 }))
    expect(score.glory).toBeLessThan(score.total * 0.3)
    expect(endRules.ranks).toEqual([...endRules.ranks].sort((a, b) => a - b))
    expect(rankIndex(eraScore(stats({})).total)).toBeGreaterThanOrEqual(4)
  })
})

describe('planificación de la cosecha', () => {
  const capital = () => {
    const state = withForum(15)
    state.year = 300
    state.people = 3200
    state.buildings.find(b => b.kind === 'farm')!.level = 15
    state.buildings.find(b => b.kind === 'house')!.level = 12
    return state
  }

  it('evita recoger el trigo que no se podrá usar y mantiene la venta automática disponible', () => {
    const state = withTrade(market(capital()), { autoSell: true })
    state.stock.wheat = storageCaps(state).wheat
    const plan = economy(state)
    expect(plan.wheatPotential).toBeGreaterThan(plan.gross.wheat)
    expect(plan.wheatForMarket).toBe(sellRoom(initialTrade(), 'wheat'))
    expect(plan.gross.wheat - plan.wheatForMarket).toBeGreaterThanOrEqual(Math.ceil(plan.grain * 2 / 3))
    const report = advanceYear(state).journal.at(-1)!
    expect(report.gross.wheat).toBe(plan.gross.wheat)
    expect(report.wasted.wheat).toBe(0)
    expect(report.chronicle?.some(item => item.text.includes('Venta automática'))).toBe(true)
  })

  it('en una cosecha corta se recoge todo el trigo incluso con el granero lleno', () => {
    const state = capital()
    state.buildings.find(b => b.kind === 'farm')!.level = 1
    state.stock.wheat = storageCaps(state).wheat
    const plan = economy(state)
    expect(plan.wheatPotential).toBeLessThan(plan.grain)
    expect(plan.gross.wheat).toBe(plan.wheatPotential)
  })

  it('un granero lleno libera espacio sin frenar el crecimiento ni desperdiciar la reserva', () => {
    const state = capital()
    state.stock.wheat = storageCaps(state).wheat
    const plan = economy(state)
    expect(plan.gross.wheat).toBeLessThan(plan.grain)
    expect(plan.gross.wheat).toBeGreaterThanOrEqual(Math.ceil(plan.grain * 2 / 3))
    const next = advanceYear(state)
    expect(next.people).toBeGreaterThan(state.people)
    expect(next.stock.wheat).toBe(plan.caps.wheat + plan.gross.wheat - plan.grain)
    expect(next.journal.at(-1)?.wasted.wheat).toBe(0)
  })
})
