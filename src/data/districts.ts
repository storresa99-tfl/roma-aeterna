// Barrios de Roma: zonas de desbloqueo con forma irregular (no hay parcelas cuadradas). Cada barrio es un
// contorno suave (`area`, polígono en unidades del mundo: x este, z sur) alrededor de su centro (x, z) y a la
// altura (`height`) a la que el terreno se aplana dentro de él. Los solares concretos están en layout.ts y los
// caminos en lanes.ts. El orden y los umbrales de población no cambian.
export type Point = readonly [x: number, z: number]

/** Contorno orgánico: elipse rotada con un borde ondulado (determinista, sin azar). */
function blob(cx: number, cz: number, rx: number, rz: number, turn: number, seed: number): Point[] {
  const points: Point[] = []
  const n = 14
  for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI * 2
    const wobble = 1 + 0.13 * Math.sin(a * 3 + seed) + 0.08 * Math.sin(a * 5 + seed * 2.3)
    const x = Math.cos(a) * rx * wobble
    const z = Math.sin(a) * rz * wobble
    points.push([+(cx + x * Math.cos(turn) - z * Math.sin(turn)).toFixed(2), +(cz + x * Math.sin(turn) + z * Math.cos(turn)).toFixed(2)])
  }
  return points
}

export const districts = [
  // Primer núcleo: la colina junto al meandro del Tíber.
  { id: 'palatine', population: 0, x: 0, z: 2, height: 2.45, area: blob(0, 2, 18.5, 19, 0.2, 0.4) },
  // Valle del Foro, a los pies del Palatino.
  { id: 'forum', population: 350, x: 2, z: -29, height: 0.8, area: blob(2, -29, 12.5, 10, -0.15, 1.7) },
  // Colina sagrada, entre el Foro y el río.
  { id: 'capitoline', population: 650, x: -20.5, z: -31, height: 3.2, area: blob(-20.5, -31, 10, 10, 0.5, 2.9) },
  // Aventino: colina residencial al sur, hacia el río.
  { id: 'aventine', population: 1000, x: -8, z: 34, height: 2.6, area: blob(-8, 34, 16, 11.5, 0.1, 4.1) },
  // Subura: barrio denso y ruidoso al este.
  { id: 'subura', population: 1550, x: 30, z: -13, height: 1.3, area: blob(30, -13, 14.5, 14, 0.6, 5.3) },
  // Campo de Marte: llanura junto al río, al norte.
  { id: 'field', population: 2200, x: -14, z: -52, height: 0.5, area: blob(-14, -52, 14.5, 9.5, 0.2, 6.2) },
  // Al otro lado del Tíber.
  { id: 'trastevere', population: 3400, x: -50, z: 0, height: 1, area: blob(-50, 0, 11, 14, 0.3, 7.4) },
  // Lejos, en la desembocadura.
  { id: 'ostia', population: 5200, x: -52, z: 50, height: 0.55, area: blob(-52, 50, 12, 9, -0.2, 8.6) },
] as const
export type District = typeof districts[number]['id']

/** Distancia (en unidades) desde el punto al contorno del barrio; negativa si está dentro. */
export function areaDistance(area: readonly Point[], x: number, z: number) {
  let inside = false
  let best = Infinity
  for (let i = 0, j = area.length - 1; i < area.length; j = i++) {
    const [ax, az] = area[j]
    const [bx, bz] = area[i]
    if ((az > z) !== (bz > z) && x < (bx - ax) * (z - az) / (bz - az) + ax) inside = !inside
    const dx = bx - ax
    const dz = bz - az
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)))
    best = Math.min(best, Math.hypot(x - (ax + dx * t), z - (az + dz * t)))
  }
  return inside ? -best : best
}
export const districtOf = (id: District) => districts.find(d => d.id === id)!
