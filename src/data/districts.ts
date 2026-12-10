export const districts = [
  { id: 'palatine', population: 0, columns: 4, rows: 4, x: -7.6, z: -6.4, height: 2.45 },
  { id: 'forum', population: 350, columns: 4, rows: 3, x: -8, z: -22, height: 0.8 },
  { id: 'capitoline', population: 650, columns: 3, rows: 4, x: -23, z: -23, height: 3.2 },
  { id: 'aventine', population: 1000, columns: 4, rows: 3, x: -12, z: 12, height: 2.6 },
  { id: 'subura', population: 1550, columns: 4, rows: 4, x: 8.5, z: -18, height: 1.3 },
  { id: 'field', population: 2200, columns: 4, rows: 4, x: -28, z: -41, height: 0.5 },
  { id: 'trastevere', population: 3400, columns: 4, rows: 4, x: -53, z: -8, height: 1 },
  { id: 'ostia', population: 5200, columns: 4, rows: 4, x: -47, z: 36, height: 0.55 },
] as const
export type District = typeof districts[number]['id']
export const tileSize = 3.65
