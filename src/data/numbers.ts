// Formato de cifras de TODA la interfaz (castellano): una sola fuente para que ningún panel muestre «1290», «582305» ni «75.104,17».
// - Separador de miles siempre (también en 4 cifras: «9.895»; `es-ES` por defecto lo omite).
// - Sin decimales de coma flotante: se redondea. Solo los valores pequeños no enteros (multiplicadores, ratios) conservan hasta 2.
// - `compact`: cabecera y espacios estrechos («12,3 k», «1,17 M»); el valor completo se ve al tocar.

const whole = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 0, useGrouping: 'always' })
const fine = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 2, useGrouping: 'always' })
const decimals = [0, 1, 2].map(d => new Intl.NumberFormat('es-ES', { minimumFractionDigits: d, maximumFractionDigits: d, useGrouping: 'always' }))

/** «-0» → «0» y signo menos tipográfico. */
const clean = (text: string) => (/^[-−]?0$/.test(text) ? '0' : text.replace(/^-/, '−'))

/** Cifra entera con miles («75.104»). Los no enteros menores de 10 conservan hasta 2 decimales («1,25»). */
export function num(n: number): string {
  if (!Number.isFinite(n)) return '—'
  if (Math.abs(n) < 10 && !Number.isInteger(n)) return clean(fine.format(n))
  return clean(whole.format(n))
}
/** Cifra con un número de decimales fijo (0–2), para tasas y multiplicadores que sí los necesitan. */
export function numFixed(n: number, digits: 0 | 1 | 2): string {
  return Number.isFinite(n) ? clean(decimals[digits].format(n)) : '—'
}
/** Cifra compacta para la cabecera: hasta 9.999 completa; después «12,3 k», «211 k», «1,17 M», «12,3 M». */
export function compact(n: number): string {
  if (!Number.isFinite(n)) return '—'
  const sign = n < 0 ? '−' : ''
  const a = Math.abs(Math.round(n))
  if (a < 10_000) return clean(`${sign}${whole.format(a)}`)
  const k = a / 1000
  if (k < 99.95) return `${sign}${numFixed(Math.round(k * 10) / 10, 1)}\u202fk`
  if (Math.round(k) < 1000) return `${sign}${numFixed(Math.round(k), 0)}\u202fk`
  const m = a / 1_000_000
  return `${sign}${m < 9.995 ? numFixed(Math.round(m * 100) / 100, 2) : m < 99.95 ? numFixed(Math.round(m * 10) / 10, 1) : numFixed(Math.round(m), 0)}\u202fM`
}
/** Variación con signo (+/−) y cifra compacta. */
export const compactDelta = (n: number) => (n > 0 ? '+' : n < 0 ? '−' : '') + compact(Math.abs(n))
/** Año para nombres de archivo: -21 → «21aC», 235 → «235dC». */
export const yearSlug = (year: number) => (year < 0 ? `${-year}aC` : `${year}dC`)
