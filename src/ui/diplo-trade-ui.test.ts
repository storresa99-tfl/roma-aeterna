import { describe, expect, it } from 'vitest'
import { factionIds } from '../game/contracts'
import { esteemOf, startDiplomacy, type DiplomacyState, type World } from '../game/diplomacy'
import { initialTrade } from '../game/trade'
import { diplomacyPanel, shownFactions, type DipEnv } from './diplomacy-panel'
import { distanceOf, nearnessOf, sortFactions, threatOf } from './diplo-sort'
import { initialDraft, tradePanel, type TradeView } from './trade-panel'

const world: World = { ourPower: 60 }
const dip = (_s: DiplomacyState, extra: Partial<DipEnv> = {}): DipEnv => ({ era: 1, year: -400, coins: 500, world, roll: () => 0.5, ...extra })

describe('diplomacia: orden de la lista', () => {
  const s = startDiplomacy(1)
  const list = shownFactions(s, 1)
  it('amistad ordena de mayor a menor estima', () => {
    const sorted = sortFactions(list, 'friend', s, -400, world)
    expect(new Set(sorted)).toEqual(new Set(list))
    const e = (f: typeof list[number]) => esteemOf(s, f, -400, world).total
    for (let i = 1; i < sorted.length; i++) expect(e(sorted[i - 1])).toBeGreaterThanOrEqual(e(sorted[i]))
  })
  it('cercania ordena por distancia a Roma', () => {
    const sorted = sortFactions(list, 'near', s, -400, world)
    for (let i = 1; i < sorted.length; i++) expect(distanceOf(sorted[i - 1])).toBeLessThanOrEqual(distanceOf(sorted[i]))
  })
  it('amenaza ordena de mayor a menor y todos los pueblos tienen valores de 1 a 5', () => {
    const sorted = sortFactions(list, 'threat', s, -400, world)
    for (let i = 1; i < sorted.length; i++) expect(threatOf(s, sorted[i - 1], world)).toBeGreaterThanOrEqual(threatOf(s, sorted[i], world))
    for (const f of factionIds) { expect(nearnessOf(f)).toBeGreaterThanOrEqual(1); expect(nearnessOf(f)).toBeLessThanOrEqual(5); expect(threatOf(startDiplomacy(6), f, world)).toBeGreaterThanOrEqual(1) }
  })
  it('prioridad respeta el orden recibido', () => { expect(sortFactions(list, 'priority', s, -400, world)).toEqual(list) })
})

describe('diplomacia: panel', () => {
  const s = startDiplomacy(1)
  it('la lista pinta una tarjeta por pueblo con sellos de caracter y medidor', () => {
    const html = diplomacyPanel(s, dip(s))
    for (const f of shownFactions(s, 1)) expect(html).toContain(`data-faction="${f}"`)
    expect(html).toContain('class="esteem')
    expect(html).toContain('data-action="diplo-sort"')
    expect(html).toContain('data-action="diplo-fides"')
  })
  it('la ficha muestra acciones con probabilidad y la guerra pide confirmacion', () => {
    const f = shownFactions(s, 1)[0]
    const html = diplomacyPanel(s, dip(s, { open: f }))
    expect(html).toContain('data-action="diplo-negotiate"')
    expect(html).toContain(`data-value="${f}/ask"`)
    const confirm = diplomacyPanel(s, dip(s, { open: f, confirmWar: f }))
    expect(confirm).toContain(`data-value="${f}/yes"`)
    expect(confirm).toContain('war-confirm')
  })
  it('un rumor de traicion sale como aviso dramatico', () => {
    const f = shownFactions(s, 1)[0]
    const rumor: DiplomacyState = { ...s, warnings: { [f]: -400 } }
    expect(diplomacyPanel(rumor, dip(rumor))).toContain('alert-card betrayal')
  })
})

describe('comercio: panel', () => {
  const view = (extra: Partial<TradeView> = {}): TradeView => ({
    slice: initialTrade(), stock: { wheat: 100, wood: 100, stone: 100, iron: 100, coins: 500 }, influence: 5, era: 3, year: -100, people: 200, taxes: 50, mods: {},
    facts: { regions: { gallia: { port: false }, sicilia: { port: true } }, marketLevel: 1, portLevel: 1, garrison: 0, patrol: 0 }, ...extra,
  })
  it('el mercado pinta una tarjeta con grafico por cada bien y botones de lote', () => {
    const html = tradePanel(view())
    expect((html.match(/class="mk-card/g) ?? []).length).toBe(12)
    expect((html.match(/<svg class="tspark /g) ?? []).length).toBe(12)
    expect(html).toContain('data-action="trade-buy"')
    expect(html).toContain('data-action="trade-lot"')
  })
  it('las rutas dibujan el mapa y el formulario con selectores visuales', () => {
    const slice = { ...initialTrade(), caravans: 1, routes: [{ id: 1, to: 'gallia' as const, kind: 'land' as const, export: 'wheat' as const, import: 'wine' as const, capacity: 10 }], nextRoute: 2 }
    const html = tradePanel(view({ tab: 'routes', slice, draft: initialDraft() }))
    expect(html).toContain('class="route-map')
    expect(html).toContain('data-value="kind:sea"')
    expect(html).toContain('data-value="export:wine"')
    expect(html).toContain('data-action="trade-route-remove"')
  })
  it('la politica muestra annona, collegia y moneda', () => {
    const html = tradePanel(view({ tab: 'policy' }))
    expect(html).toContain('trade-annona')
    expect(html).toContain('trade-found')
    expect(html).toContain('trade-debase')
  })
})
