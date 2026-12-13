import type { RegionId } from '../game/contracts'

type Site = { region: RegionId; lon: number; lat: number; name: string; rank: 'village' | 'town' | 'city' | 'capital'; from?: number }

// Emplazamientos y ventanas de representación aproximados [VALIDAR].
export const mapSites: readonly Site[] = [
  { region: 'roma', lon: 12.29, lat: 41.76, name: 'Ostia', rank: 'town' },
  { region: 'latium', lon: 12.68, lat: 41.75, name: 'Alba Longa', rank: 'village' },
  { region: 'latium', lon: 13.42, lat: 41.65, name: 'Fregelas', rank: 'town', from: -328 },
  { region: 'campania', lon: 14.25, lat: 40.85, name: 'Neápolis', rank: 'city', from: -470 },
  { region: 'campania', lon: 14.25, lat: 41.09, name: 'Capua', rank: 'city' },
  { region: 'africa', lon: 10.32, lat: 36.85, name: 'Cartago', rank: 'capital' },
  { region: 'africa', lon: 10.06, lat: 37.06, name: 'Útica', rank: 'town' },
  { region: 'achaea', lon: 23.73, lat: 37.97, name: 'Atenas', rank: 'capital' },
  { region: 'achaea', lon: 22.88, lat: 37.91, name: 'Corinto', rank: 'city' },
  { region: 'aegyptus', lon: 29.91, lat: 31.20, name: 'Alejandría', rank: 'capital', from: -331 },
  { region: 'aegyptus', lon: 31.25, lat: 29.85, name: 'Menfis', rank: 'city' },
  { region: 'sicilia', lon: 15.29, lat: 37.06, name: 'Siracusa', rank: 'city' },
  { region: 'sicilia', lon: 13.58, lat: 37.31, name: 'Agrigento', rank: 'town', from: -580 },
]
export const mapPasses = [
  { name: 'Paso del Montgenèvre', lon: 6.72, lat: 44.93 },
  { name: 'Paso de los Pirineos', lon: -1.32, lat: 43.02 },
  { name: 'Termópilas', lon: 22.54, lat: 38.80 },
] as const

// Referencias de trazado y origen de la vía Apia a partir de 312 a. C. (UNESCO). [VALIDAR] recorrido dibujado.
export const viaAppia = { edges: ['roma', 'latium', 'campania'] as const, places: [[12.50, 41.89], [12.69, 41.73], [13.25, 41.29], [13.61, 41.26], [14.25, 41.09]] as const }
export const appianRoadBuilt = (state: { year: number; systems: Record<string, unknown> }) =>
  state.year >= -312 && !!(state.systems.events as { flags?: string[] } | undefined)?.flags?.includes('via-appia')
