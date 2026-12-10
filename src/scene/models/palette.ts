import { eras } from '../../data/rules'

// Eras 0-6 follow DISSENY.md §3. Eras 0 and 1 are fully detailed; later eras
// already swap colours and a few feature flags so buildings read differently.
export type EraId = 0 | 1 | 2 | 3 | 4 | 5 | 6
export type RoofKind = 'thatch' | 'tile'
export type Palette = {
  walls: readonly [number, number, number]
  roofKinds: readonly [RoofKind, RoofKind, RoofKind]
  thatch: readonly [number, number, number]
  tiles: readonly [number, number, number]
  timber: number
  plank: number
  plinth: number
  stone: number
  stoneLight: number
  marble: number
  door: number
  accent: number
  gold: number
  paving: number
  soil: number
  crops: readonly [number, number, number]
  cloth: readonly [number, number, number, number]
  /** Colour saturation multiplier (crisis / decline eras fade). */
  sat: number
  /** Timber-frame walls (otherwise plastered masonry). */
  frame: boolean
  /** Wall is a wooden palisade (otherwise stone). */
  palisade: boolean
  /** Forum gets a real colonnade and pediment. */
  colonnade: boolean
}

const monarchy: Palette = {
  walls: [0xe2caa0, 0xd8ab72, 0xcdb086],
  roofKinds: ['thatch', 'tile', 'thatch'],
  thatch: [0xdcb85e, 0xc89d46, 0xd2a850],
  tiles: [0xc8623a, 0xb85532, 0xd0744a],
  timber: 0x6b4a33, plank: 0xb4854f,
  plinth: 0xb0a794, stone: 0xa8a393, stoneLight: 0xd2c9b2, marble: 0xeee5d0,
  door: 0x4d3a2c, accent: 0xa6402f, gold: 0xe0b246, paving: 0xd3bf92, soil: 0x86603f,
  crops: [0xdbb458, 0xc2ad52, 0x9aa957],
  cloth: [0xb04030, 0xeee2c6, 0x4f7c92, 0xd9a23c],
  sat: 1, frame: true, palisade: true, colonnade: false,
}
const palettes: Record<EraId, Palette> = {
  0: monarchy,
  1: { ...monarchy, walls: [0xe3d2b0, 0xdcb98c, 0xd2a97f], roofKinds: ['tile', 'tile', 'tile'],
    tiles: [0xc4582e, 0xb94d2a, 0xd0703f], plinth: 0xaaa497, palisade: false, accent: 0xa8402c },
  2: { ...monarchy, walls: [0xe9ddc2, 0xe2c89c, 0xdcb98c], roofKinds: ['tile', 'tile', 'tile'],
    tiles: [0xc4582e, 0xb94d2a, 0xd0703f], frame: false, palisade: false, colonnade: true },
  3: { ...monarchy, walls: [0xeee4cc, 0xe5cfa4, 0xdfc08f], roofKinds: ['tile', 'tile', 'tile'],
    tiles: [0xbf5632, 0xb04b2b, 0xca6c3e], frame: false, palisade: false, colonnade: true, marble: 0xf0eadb },
  4: { ...monarchy, walls: [0xf2eadb, 0xe9d9b6, 0xe2c9a0], roofKinds: ['tile', 'tile', 'tile'],
    tiles: [0xb8502e, 0xa9452a, 0xc46438], frame: false, palisade: false, colonnade: true,
    marble: 0xf6f1e4, accent: 0x8f2a24 },
  5: { ...monarchy, walls: [0xcdbfa3, 0xc2ad88, 0xb9a583], roofKinds: ['tile', 'tile', 'tile'],
    tiles: [0xa8583a, 0x9a4e33, 0xb06644], sat: 0.7, frame: false, palisade: false, colonnade: true },
  6: { ...monarchy, walls: [0xb9ae98, 0xaea087, 0xa59a86], roofKinds: ['tile', 'tile', 'tile'],
    tiles: [0x95604a, 0x8a5743, 0x9d6c52], plinth: 0x8c8a82, stone: 0x86847c, sat: 0.55,
    frame: false, palisade: false, colonnade: true },
}
export const paletteFor = (era: EraId) => palettes[era]
export function eraAt(year: number): EraId {
  let era = 0
  eras.forEach((start, i) => { if (year >= start) era = i })
  return era as EraId
}

/** Multiply the brightness of a 0xRRGGBB colour. */
export function mix(hex: number, f: number) {
  const ch = (shift: number) => Math.min(255, Math.round(((hex >> shift) & 255) * f))
  return (ch(16) << 16) | (ch(8) << 8) | ch(0)
}
