import { describe, expect, it } from 'vitest'
import { compact, compactDelta, num, numFixed, yearSlug } from './numbers'

describe('formato de cifras', () => {
  it('separa miles siempre, también en cuatro cifras', () => {
    expect(num(1290)).toBe('1.290')
    expect(num(9895)).toBe('9.895')
    expect(num(582305)).toBe('582.305')
    expect(num(1165992)).toBe('1.165.992')
  })
  it('no enseña decimales de coma flotante', () => {
    expect(num(75104.17)).toBe('75.104')
    expect(num(405.5)).toBe('406')
    expect(num(12.5)).toBe('13')
    expect(num(0.2)).toBe('0,2')
    expect(num(1.25)).toBe('1,25')
    expect(num(-0.001)).toBe('0')
    expect(num(Number.NaN)).toBe('—')
  })
  it('numFixed fija los decimales', () => {
    expect(numFixed(1.5, 2)).toBe('1,50')
    expect(numFixed(1234.567, 1)).toBe('1.234,6')
  })
  it('compact: completa hasta 9.999 y luego k / M', () => {
    expect(compact(480)).toBe('480')
    expect(compact(9895)).toBe('9.895')
    expect(compact(19150)).toBe('19,2\u202fk')
    expect(compact(12345)).toBe('12,3\u202fk')
    expect(compact(210692)).toBe('211\u202fk')
    expect(compact(99_960)).toBe('100\u202fk')
    expect(compact(999_999)).toBe('1,00\u202fM')
    expect(compact(1165992)).toBe('1,17\u202fM')
    expect(compact(12_345_678)).toBe('12,3\u202fM')
    expect(compact(-19150)).toBe('−19,2\u202fk')
  })
  it('nunca pasa de 7 caracteres en la cabecera', () => {
    for (const n of [0, 9, 99, 999, 9999, 10_000, 99_949, 99_950, 100_000, 999_499, 999_999, 1_000_000, 9_999_999, 99_999_999, 123_456_789])
      expect(compact(n).length, String(n)).toBeLessThanOrEqual(7)
  })
  it('variación con signo y año de archivo', () => {
    expect(compactDelta(-19150)).toBe('−19,2\u202fk')
    expect(compactDelta(12)).toBe('+12')
    expect(compactDelta(0)).toBe('0')
    expect(yearSlug(-21)).toBe('21aC')
    expect(yearSlug(-753)).toBe('753aC')
    expect(yearSlug(235)).toBe('235dC')
  })
})
