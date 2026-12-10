// GENERADO por scripts/build-geo.mjs a partir de Natural Earth (dominio público). No editar a mano.
// Proyección cónica conforme de Lambert (paralelos 33° y 47°, origen 40° N 20° E) al lienzo del mapa.
export const mapSize = { w: 1000, h: 702 } as const
const D = Math.PI / 180
const N = 0.6444004559
const F = 1.929094519
const RHO0 = 1.179902024
const X0 = -0.4468599972
const Y0 = -0.3531774121
const K = 1130.452551
/** lon, lat (grados) → unidades del lienzo. */
export const projectUnits = (lon: number, lat: number): [number, number] => {
  const r = F / Math.tan(Math.PI / 4 + lat * D / 2) ** N
  const t = N * (lon - 20) * D
  return [(r * Math.sin(t) - X0) * K, (-(RHO0 - r * Math.cos(t)) - Y0) * K]
}
