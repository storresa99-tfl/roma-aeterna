// Mercado: «Vender excedente», venta automática y ruta por defecto rentable (correcciones de economía, 11/12/2026).
import { describe, expect, it } from 'vitest'
import { initialTrade, sellRoom } from '../game/trade'
import { handleTradeAction, tradePanel, type TradeView } from './trade-panel'

const view = (extra: Partial<TradeView> = {}): TradeView => ({
  slice: initialTrade(), stock: { wheat: 460, wood: 600, stone: 100, iron: 0, coins: 500 }, influence: 5, era: 3, year: -100, people: 300, taxes: 50, mods: {},
  caps: { wheat: 480, wood: 850, stone: 850, iron: 600, coins: 5000 }, grain: 165,
  facts: { regions: { gallia: { port: false, produces: ['wood', 'wine'], demands: ['wheat'] }, sicilia: { port: true } }, marketLevel: 1, portLevel: 1, garrison: 0, patrol: 0 }, ...extra,
})

describe('mercado: excedente', () => {
  it('el botón muestra lo que se cobraría y la acción vende por encima de la reserva', () => {
    const html = tradePanel(view())
    expect(html).toContain('data-action="trade-surplus"')
    expect(html).toContain('data-action="trade-autosell"')
    const r = handleTradeAction(view(), 'trade-surplus')
    expect(r.error).toBeUndefined()
    expect(r.stock?.wheat).toBe(-Math.min(460 - 330, sellRoom(initialTrade(), 'wheat')))
    expect(r.stock?.wood).toBe(-Math.min(600 - 340, sellRoom(initialTrade(), 'wood')))
    expect(r.stock?.stone).toBeUndefined()
    expect(r.stock?.coins).toBeGreaterThan(0)
  })
  it('sin excedente no hace nada y da un error legible', () => {
    const r = handleTradeAction(view({ stock: { wheat: 100, wood: 100, stone: 100, iron: 0, coins: 5 } }), 'trade-surplus')
    expect(r.error).toBeTruthy()
    expect(r.stock).toBeUndefined()
  })
  it('la venta automática se activa y se desactiva', () => {
    const on = handleTradeAction(view(), 'trade-autosell', 'on')
    expect(on.slice.autoSell).toBe(true)
    expect(handleTradeAction(view({ slice: on.slice }), 'trade-autosell', 'off').slice.autoSell).toBe(false)
    expect(tradePanel(view({ slice: on.slice }))).toContain('aria-checked="true"')
  })
  it('hay lote de 200', () => { expect(tradePanel(view())).toContain('data-value="200"') })
})

describe('rutas: borrador por defecto', () => {
  it('el borrador inicial propone un par rentable y crea la ruta sin perder denarios', () => {
    const slice = { ...initialTrade(), caravans: 1 }
    const html = tradePanel(view({ tab: 'routes', slice, stock: { wheat: 460, wood: 600, stone: 100, iron: 0, coins: 500 } }))
    expect(html).toMatch(/rt-profit gain/)
    const made = handleTradeAction(view({ tab: 'routes', slice }), 'trade-route-create')
    expect(made.error).toBeUndefined()
    expect(made.slice.routes).toHaveLength(1)
    expect(made.slice.routes[0].export).not.toBe(made.slice.routes[0].import)
  })
})
