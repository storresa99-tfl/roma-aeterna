// Banco de pruebas jugado: una partida real de 50 años con la política equilibrada. Si una publicación rompe la economía
// (NaN, recursos negativos, guardado que no vuelve igual, caja descontrolada o turnos muertos), esta prueba falla.
import { describe, expect, it } from 'vitest'
import { decode, encode } from '../game/save'
import { storageCaps } from '../game/city'
import { resources } from '../data/rules'
import { playCampaign } from './campaign'

const FIFTY = -704

describe('banco de pruebas jugado (50 años, política equilibrada)', () => {
  const result = playCampaign('balanced', 11, { until: FIFTY })

  it('juega los 50 años sin excepciones', () => {
    expect(result.error).toBeUndefined()
    expect(result.rows).toHaveLength(50)
    expect(result.finalYear).toBe(FIFTY)
  })

  it('no hay NaN ni recursos negativos y el almacén respeta su tope', () => {
    const caps = storageCaps(result.state)
    for (const row of result.rows) {
      for (const value of Object.values(row)) expect(Number.isFinite(value)).toBe(true)
      for (const key of ['wheat', 'wood', 'stone', 'iron', 'coins', 'people', 'soldiers'] as const) expect(row[key]).toBeGreaterThanOrEqual(0)
      expect(row.happiness).toBeGreaterThanOrEqual(0)
      expect(row.happiness).toBeLessThanOrEqual(100)
    }
    for (const r of resources) expect(result.state.stock[r]).toBeLessThanOrEqual(caps[r])
  })

  it('el guardado vuelve igual: codificar, decodificar y volver a codificar', () => {
    const text = encode(result.state)
    const back = decode(text)
    expect(JSON.parse(encode(back))).toEqual(JSON.parse(text))
  })

  it('es determinista: la misma semilla da las mismas curvas', () => {
    const again = playCampaign('balanced', 11, { until: -724 })
    expect(again.rows).toEqual(result.rows.slice(0, 30))
  })

  it('la economía se queda dentro de bandas sensatas', () => {
    const last = result.rows.at(-1)!
    const idle = result.rows.filter(r => r.idle).length / result.rows.length
    expect(last.people).toBeGreaterThan(400)
    expect(last.people).toBeLessThan(3000)
    // Sin caja descontrolada: nunca más de 12 años de ingresos netos guardados, ni el tope lleno.
    for (const row of result.rows) {
      expect(row.coins).toBeLessThan(row.coinsCap * 0.5)
      expect(row.foodDeficit).toBeLessThanOrEqual(1)
    }
    const hunger = result.rows.filter(r => r.foodDeficit).length / result.rows.length
    expect(hunger).toBeLessThan(0.2)
    // Una decisión útil casi cada turno, y nunca más de tres turnos muertos seguidos.
    expect(idle).toBeLessThan(0.3)
    let streak = 0
    for (const row of result.rows) {
      streak = row.idle ? streak + 1 : 0
      expect(streak).toBeLessThanOrEqual(3)
    }
    const happiness = result.rows.reduce((n, r) => n + r.happiness, 0) / result.rows.length
    expect(happiness).toBeGreaterThan(35)
    expect(happiness).toBeLessThan(85)
  })

  it('Roma sigue en pie y no queda ninguna revuelta sin resolver', () => {
    expect(result.state.revolt).toBe(false)
    expect(result.rows.at(-1)!.territories).toBeGreaterThanOrEqual(1)
  })
})

it('conserva una campaña equilibrada de 1.229 años, incluida la exportación final', () => {
  const full = playCampaign('balanced', 1)
  expect(full.error).toBeUndefined()
  expect(full.finished).toBe(true)
  expect(full.rows).toHaveLength(1229)
  expect(full.finalYear).toBe(476)
  for (const row of full.rows) {
    for (const value of Object.values(row)) expect(Number.isFinite(value)).toBe(true)
    for (const key of resources) expect(row[key]).toBeGreaterThanOrEqual(0)
  }
  const transfer = encode(full.state)
  expect(() => decode(transfer)).not.toThrow()
  const restored = decode(transfer)
  expect(restored.year).toBe(full.state.year)
  expect(restored.stock).toEqual(full.state.stock)
  expect(restored.systems.trade).toEqual(full.state.systems.trade)
}, 90000)
