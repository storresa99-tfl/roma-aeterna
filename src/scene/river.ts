// River centre line (x as a function of z). Shared by the terrain, water, life, reeds and the wall perimeter.
export const riverZ = (z: number) => -34 + 7 * Math.sin(z / 15) + 4 * Math.cos(z / 26)
export const waterLevel = -0.6
/**
 * Ostia harbour cove: the Ostian pier (port model at layout.port[0]) runs south-east from its plot and ends
 * here; the terrace of the district would otherwise leave this corner as sand. Terrain.ts digs it down to the water
 * and the quay reaches it, so the ships float. Changing the port plot means moving this too.
 */
export const harbourCove = { x: -38.7, z: 54.6, inner: 3.2, outer: 5.8, floor: -1.35 }
