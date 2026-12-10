// Caminos de la ciudad (unidades del mundo: x este, z sur). Son sendas de tierra que enlazan los solares y los
// barrios; la escena las dibuja como trazos pintados sobre el terreno y los paseantes y carros las recorren.
// Un camino se dibuja cuando todos los barrios de `needs` están desbloqueados. Las sendas de un barrio que
// salen hacia otro acaban en un ramal más allá de la muralla; el tramo siguiente (`*-link`) las une al desbloquear.
import type { District, Point } from './districts'

/** `bridge`: el camino cruza el río sobre un puente (scene/bridge.ts); no se pinta sobre el terreno. */
export type Lane = { id: string; needs: readonly District[]; width: number; points: readonly Point[]; bridge?: boolean }

export const lanes: readonly Lane[] = [
  // Palatino: la plaza del Foro, una senda al sur (puerta principal), otra al norte y otra al este.
  { id: 'pal-south', needs: ['palatine'], width: 2.0, points: [[-0.1, 6.2], [-0.8, 9.4], [0.3, 14.2], [0.9, 19.0], [0.2, 22.4], [-0.6, 25.0]] },
  { id: 'pal-west', needs: ['palatine'], width: 1.8, points: [[-0.1, 6.2], [-3.6, 6.8], [-5.9, 3.8], [-5.6, -2.0], [-4.6, -7.2], [-2.6, -11.6], [-1.6, -15.0], [-2.0, -18.6], [-2.7, -23.2]] },
  { id: 'pal-east', needs: ['palatine'], width: 1.8, points: [[-0.1, 6.2], [3.7, 6.7], [6.0, 3.8], [5.8, -2.0], [5.4, -6.4], [7.8, -9.6], [12.2, -10.8], [16.0, -11.4], [19.0, -11.8], [22.0, -12.6], [24.0, -12.9]] },
  // Enlaces entre barrios.
  { id: 'for-link', needs: ['palatine', 'forum'], width: 2.0, points: [[-2.7, -23.2], [-3.4, -24.0]] },
  { id: 'sub-link', needs: ['palatine', 'subura'], width: 2.0, points: [[24.0, -12.9], [27.0, -13.4]] },
  { id: 'ave-link', needs: ['palatine', 'aventine'], width: 2.0, points: [[-0.6, 25.0], [-1.8, 27.0], [-3.2, 28.4]] },
  // Foro.
  { id: 'for-main', needs: ['forum'], width: 2.0, points: [[-3.4, -24.0], [-2.4, -29.0], [-4.2, -34.0], [-7.4, -39.6], [-11.2, -45.0]] },
  { id: 'for-cap', needs: ['forum', 'capitoline'], width: 1.8, points: [[-3.4, -24.0], [-8.0, -25.2], [-12.6, -27.0], [-14.6, -28.0], [-18.5, -30.2]] },
  { id: 'for-sub', needs: ['forum', 'subura'], width: 1.8, points: [[-3.4, -24.0], [2.0, -22.8], [8.0, -19.6], [14.0, -16.2], [22.0, -12.6]] },
  // Capitolio: senda de la colina.
  { id: 'cap-up', needs: ['capitoline'], width: 1.6, points: [[-18.5, -30.2], [-21.1, -26.8], [-24.7, -27.8], [-26.5, -31.0]] },
  // Aventino.
  { id: 'ave-main', needs: ['aventine'], width: 2.0, points: [[-3.2, 28.4], [-6.8, 32.4], [-11.4, 35.2], [-16.0, 37.0], [-21.0, 38.4], [-26.0, 39.8]] },
  { id: 'ave-north', needs: ['aventine'], width: 1.6, points: [[-3.2, 28.4], [1.4, 30.2], [3.6, 33.0], [8.0, 35.6], [14.0, 37.8]] },
  // Subura.
  { id: 'sub-main', needs: ['subura'], width: 2.0, points: [[27.0, -13.4], [33.0, -14.2], [38.0, -16.0], [44.0, -16.8], [50.5, -18.4]] },
  { id: 'sub-north', needs: ['subura'], width: 1.6, points: [[22.0, -12.6], [21.2, -17.4], [22.6, -22.4], [23.4, -28.4], [24.2, -35.6]] },
  // Campo de Marte.
  { id: 'field-main', needs: ['forum', 'field'], width: 2.0, points: [[-11.2, -45.0], [-13.0, -49.0], [-15.0, -52.4], [-19.0, -55.6]] },
  { id: 'field-east', needs: ['field'], width: 1.6, points: [[-13.0, -49.0], [-8.4, -51.6], [-3.8, -54.6]] },
  // Puente (Pons Sublicius): del final del camino del Aventino a la otra orilla del Tíber; solo existe con Trastevere abierto.
  { id: 'pons-sublicius', needs: ['aventine', 'trastevere'], width: 2.4, bridge: true, points: [[-26.0, 39.8], [-29.6, 40.3], [-33.2, 40.5], [-36.8, 40.0], [-40.3, 39.2]] },
  // Trastevere: la senda de la orilla que sube desde el puente, la calle mayor y el muelle del río.
  { id: 'tra-link', needs: ['trastevere'], width: 2.0, points: [[-40.3, 39.2], [-41.6, 34.2], [-42.2, 28.0], [-43.8, 21.4], [-45.6, 15.8], [-46.8, 11.8]] },
  { id: 'tra-main', needs: ['trastevere'], width: 2.0, points: [[-46.8, 11.8], [-49.4, 6.0], [-51.0, 0.4], [-52.2, -5.8], [-51.4, -11.0], [-49.2, -14.0]] },
  { id: 'tra-quay', needs: ['trastevere'], width: 1.6, points: [[-51.0, 0.4], [-46.2, 1.4], [-41.6, 1.4]] },
  // Ostia: la Vía Ostiense sigue la orilla desde el puente hasta el puerto, y una calle y un muelle dentro.
  { id: 'via-ostiensis', needs: ['trastevere', 'ostia'], width: 2.0, points: [[-40.3, 39.2], [-41.0, 42.4], [-43.2, 45.0], [-46.0, 46.6]] },
  { id: 'ost-main', needs: ['ostia'], width: 2.0, points: [[-46.0, 46.6], [-50.2, 49.4], [-54.6, 51.8], [-58.8, 54.0]] },
  { id: 'ost-quay', needs: ['ostia'], width: 1.6, points: [[-50.2, 49.4], [-51.0, 54.0], [-52.4, 57.4]] },
]

/** Recorridos de paseantes y carros: tramos de caminos encadenados. Se activan con sus barrios. */
export const walks: readonly { id: string; needs: readonly District[]; lanes: readonly string[] }[] = [
  { id: 'palatine-ns', needs: ['palatine'], lanes: ['pal-south', 'pal-west'] },
  { id: 'palatine-east', needs: ['palatine'], lanes: ['pal-east'] },
  { id: 'forum-way', needs: ['palatine', 'forum'], lanes: ['pal-west', 'for-link', 'for-main'] },
  { id: 'subura-way', needs: ['palatine', 'subura'], lanes: ['pal-east', 'sub-link', 'sub-main'] },
  { id: 'aventine-way', needs: ['palatine', 'aventine'], lanes: ['pal-south', 'ave-link', 'ave-main'] },
  // Con Trastevere abierto, la gente y los carros cruzan el puente; con Ostia, siguen por la Vía Ostiense.
  { id: 'trastevere-way', needs: ['palatine', 'aventine', 'trastevere'], lanes: ['ave-main', 'pons-sublicius', 'tra-link', 'tra-main'] },
  { id: 'ostia-way', needs: ['aventine', 'trastevere', 'ostia'], lanes: ['pons-sublicius', 'via-ostiensis', 'ost-main'] },
]

/** Caminos que se ven con esos barrios abiertos. */
export const openLanes = (open: readonly District[]) => lanes.filter(l => l.needs.every(id => open.includes(id)))

/** Punto más cercano de cualquier camino al punto dado. */
export function nearestLanePoint(x: number, z: number, only?: readonly Lane[]) {
  let best = { x, z, d: Infinity }
  for (const lane of only ?? lanes) {
    for (let i = 1; i < lane.points.length; i++) {
      const [ax, az] = lane.points[i - 1]
      const [bx, bz] = lane.points[i]
      const dx = bx - ax
      const dz = bz - az
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)))
      const px = ax + dx * t
      const pz = az + dz * t
      const d = Math.hypot(x - px, z - pz)
      if (d < best.d) best = { x: px, z: pz, d }
    }
  }
  return best
}
