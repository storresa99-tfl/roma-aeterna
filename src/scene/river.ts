// River centre line (x as a function of z). Shared by the terrain, water, life, reeds and the wall perimeter.
export const riverZ = (z: number) => -34 + 7 * Math.sin(z / 15) + 4 * Math.cos(z / 26)
export const waterLevel = -0.6
