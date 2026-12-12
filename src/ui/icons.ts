/*
 * Roma Aeterna · icon set. One coherent family: 24 × 24 grid, 1.75 stroke, round caps and joins,
 * drawn in `currentColor` so every surface can tint it; resource icons (wheat, wood, stone, iron, coins, happy) are multi-colour pictograms (see `pictograms`). Add new icons here; never inline ad-hoc SVG in panels.
 * Usage: icon('wheat') → string of <svg>. Size comes from CSS tokens --ic-xs…--ic-2xl (default --ic-md = 20 px; .icon-sm/.icon-lg/.icon-xl helpers in style.css). Never hard-code rem sizes.
 */
import { hasPainted } from './art/painted'

import { tacticGlyphs, unitGlyphs } from './military-icons'
import type { TacticId } from '../data/tactics'

const paths = {
  inspectArt: '<path d="M3 9V4h5m8 0h5v5M3 15v5h5m8 0h5v-5M8 16l4-7 4 7z"/><circle cx="16" cy="8" r="1" fill="currentColor"/>',
  atlas: '<path d="M3 19 9 4l6 10 2-4 5 9ZM6.5 10.5 9 12l2-2"/><circle cx="17.5" cy="5.5" r="2"/>',
  // brand / places
  laurel: '<path d="M10 21Q1 14 6 5m8 16q9-7 4-16"/><path fill="currentColor" stroke="none" d="M5 10Q2 4 9 2Q9 7 5 10M5 15Q0 14 1 8Q6 10 5 15M8 19Q3 21 1 15Q6 15 8 19M6 14Q6 9 11 8Q11 13 6 14M19 10Q22 4 15 2Q15 7 19 10M19 15Q24 14 23 8Q18 10 19 15M16 19Q21 21 23 15Q18 15 16 19M18 14Q18 9 13 8Q13 13 18 14"/>',
  city: '<path d="M3 9.5 12 4l9 5.5H3Z"/><path d="M5.5 12v6m4.5-6v6m4-6v6m4.5-6v6M3.5 20.5h17M4.5 18h15"/>',
  house: '<path d="m3 11 9-7 9 7"/><path d="M5.5 9.5V20h13V9.5M10 20v-6h4v6"/>',
  wall: '<path d="M4 20V5.5h3.5v3h2.2v-3h4.6v3h2.2v-3H20V20H4Z"/><path d="M10 20v-4.5a2 2 0 0 1 4 0V20"/>',
  market: '<path d="M4 9.5 5.5 4h13L20 9.5c0 1.4-1.1 2.5-2.5 2.5S15 10.9 15 9.5c0 1.4-1.3 2.5-3 2.5S9 10.9 9 9.5C9 10.9 7.9 12 6.5 12S4 10.9 4 9.5Z"/><path d="M5.5 12v8h13v-8M10 20v-4h4v4"/>',
  temple: '<path d="M3 10 12 4l9 6H3Zm3 3v6m12-6v6M3 21h18m-9-9-2 4 2 2 2-2-2-4Z"/>',
  pin: '<path d="M20 10c0 6-8 11-8 11S4 16 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>',
  map: '<path d="m3 6 6-2.5 6 2.5 6-2.5V18l-6 2.5L9 18l-6 2.5V6Z"/><path d="M9 3.5V18m6-12v14.5M5.5 14l1-1m5-2 1-1m5-1 1-1"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3.5 3.2 3.5 14.8 0 18M12 3c-3.5 3.2-3.5 14.8 0 18"/>',
  // sections
  build: '<path d="m4.5 19.5 8.5-8.5"/><path d="m10 6.5 3-3 7.5 7.5-3 3-1.5-1.5-1 1-4-4 1-1L10 6.5Z"/>',
  army: '<path d="M13 15 4 6 3.5 3.5 6 4l9 9m-3 3 4-4m-2 2 6 6m-2 1 3-3M14 8l4-4 2.5-.5L20 6l-4 4M8 12l4 4m-2-2-6 6m-1-2 3 3"/>',
  council: '<path d="M3 4h18v13H10l-6 4v-4H3zM7 9h10M7 13h6"/>',
  town: '<path d="M3 21V10l4-4 4 4v11m1-12V3h8v18H2m13-14h2m-2 4h2m-2 4h2M6 21v-6h2v6"/>',
  spy: '<path d="M3 12 7 4h10l4 8-3 8-6-3-6 3zM3 12q9-5 18 0M7 12l3 1m4 0 3-1"/>',
  tactics: '<circle cx="5" cy="18" r="2"/><circle cx="18" cy="18" r="2"/><path d="M5 15V9h9m-4-4 4 4-4 4m8 2V6m-3 0 3-3 3 3"/>',
  research: '<path d="M9.5 3.5h5M10.5 3.5v6L5 19a1.5 1.5 0 0 0 1.3 2h11.4a1.5 1.5 0 0 0 1.3-2l-5.5-9.5v-6"/><path d="M7.5 15h9"/>',
  senate: '<path d="M5 13a7 7 0 0 1 14 0H5Z"/><path d="M12 3.5V6M5.5 13v6.5m4.2-6.5v6.5m4.6-6.5v6.5m4.2-6.5v6.5M3.5 20.5h17"/>',
  diplomacy: '<path d="M4 9l4-3 4 2 4-2 4 3-2 6-5 4-5-4-3-1-1-5Zm4 6 3-4m2 7 3-4m-4-6 4 2"/>',
  trade: '<path d="M12 4v16M7.5 20h9M5 7h14"/><path d="M5 7 2.5 13.5a2.7 2.7 0 0 0 5 0L5 7Zm14 0-2.5 6.5a2.7 2.7 0 0 0 5 0L19 7Z"/>',
  provinces: '<path d="M12 21s-6-4.5-6-10.5a6 6 0 1 1 12 0C18 16.5 12 21 12 21Z"/><path d="M9.5 10.5 11.2 12.2 14.8 8.5"/>',
  hero: '<path d="M4.5 15.5a7.5 7.5 0 0 1 15 0V19h-4v-3H8.5v3h-4v-3.5Z"/><path d="M12 8V3.5M9.5 5.5h5M8.5 12.5h7"/>',
  journal: '<path d="M6 3.5h11.5a1.5 1.5 0 0 1 1.5 1.5v14a1.5 1.5 0 0 1-1.5 1.5H6A2 2 0 0 1 4 18.5V5.5a2 2 0 0 1 2-2Z"/><path d="M4 17.5a2 2 0 0 1 2-2h13M8 7.5h7M8 11h5"/>',
  save: '<path d="M5 4h11l3 3v12a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4Z"/><path d="M8 4v5h7V4M8 20v-6h8v6"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="m10 3.5-.5 2.2-1.8.9-2-1.1-2.2 2.2 1.1 2-.9 1.8-2.2.5v3l2.2.5.9 1.8-1.1 2 2.2 2.2 2-1.1 1.8.9.5 2.2h3l.5-2.2 1.8-.9 2 1.1 2.2-2.2-1.1-2 .9-1.8 2.2-.5v-3l-2.2-.5-.9-1.8 1.1-2-2.2-2.2-2 1.1-1.8-.9-.5-2.2h-3Z"/>',
  more: '<circle cx="5.500" cy="12" r="1.700" fill="currentColor"/><circle cx="12" cy="12" r="1.700" fill="currentColor"/><circle cx="18.500" cy="12" r="1.700" fill="currentColor"/>',
  // v2: one concept = one icon
  trash: '<path d="M4.500 7h15M9.500 7V4.500h5V7M6.500 7l1 13h9l1-13M10 11v5.500m4-5.500v5.500"/>',
  milestone: '<path d="M7.500 21h9M9 21V9.500a3 3 0 0 1 6 0V21M9 13.500h6M9 17h6"/>',
  objective: '<rect x="4.500" y="3.500" width="15" height="17" rx="2"/><path d="m8 9 1.500 1.500L12 8M8 15l1.500 1.500L12 14m2.500-4.500H16m-1.500 6H16"/>',
  nextYear: '<rect x="3.500" y="5" width="17" height="15.500" rx="2"/><path d="M3.500 10h17M8 3v4m8-4v4M9 15h6m-2.500-2.500L15 15l-2.500 2.500"/>',
  campaign: '<path d="M4 4.500h16M12 2.500v2M6.500 4.500v10.500l5.500 3.500 5.500-3.500V4.500M12 18.500v3M9.500 9h5"/>',
  builders: '<path d="M7 10.500a5 5 0 0 1 10 0M5 10.500h14M9 10.500v1.500a3 3 0 0 0 6 0v-1.500"/><path d="M4.500 21v-2a5 5 0 0 1 5-5h5a5 5 0 0 1 5 5v2"/>',
  soldiers: '<path d="M8.500 9.500a3.500 3.500 0 0 1 7 0v1.500a3.500 3.500 0 0 1-7 0V9.500Z"/><path d="M12 2.500v3.500M8.500 9.500h7"/><path d="M4.500 21v-1.500a5 5 0 0 1 5-5h5a5 5 0 0 1 5 5V21"/>',
  reserve: '<path d="M10 8.500h8v5.500c0 2.800-2 4.600-4 5.500-2-.9-4-2.700-4-5.500V8.500Z"/><path d="M6.500 14V4.500h8V8"/>',
  camera: '<path d="M4 8h3.500L9 5.500h6L16.500 8H20v11H4V8Z"/><circle cx="12" cy="13.500" r="3.200"/>',
  replay: '<path d="M4.500 12a7.500 7.500 0 1 0 2.400-5.500"/><path d="M4 4v4.500h4.500"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.500 9.500a2.500 2.500 0 1 1 3.500 2.300c-.7.400-1 .9-1 1.700M12 16.800h.01"/>',
  layers: '<path d="m12 3.500 9 4.500-9 4.500L3 8l9-4.500Z"/><path d="m3 12 9 4.500 9-4.500M3 16l9 4.500 9-4.500"/>',
  legend: '<rect x="4" y="3.500" width="16" height="17" rx="2"/><path d="M8 8h.01M8 12h.01M8 16h.01M11.500 8H16m-4.500 4H16m-4.500 4H16"/>',
  footprint: '<rect x="7" y="7" width="10" height="10" rx="1"/><path d="M3.500 7V3.500H7M17 3.500h3.500V7M20.500 17v3.500H17M7 20.500H3.500V17"/>',
  tier: '<path d="m6 11 6-6 6 6M6 18l6-6 6 6"/>',
  upgrade: '<path d="M12 20V7m-6 5 6-6 6 6M5 3.500h14"/>',
  culture: '<path d="M7 4c-1 6 0 11 5 14 5-3 6-8 5-14M7 4h10M12 18v3M10 21h4M10 7v9m4-9v9"/>',
  weather: '<path d="M7 18.500h10a4 4 0 0 0 .5-8 5.500 5.500 0 0 0-10.700 1.500A3.300 3.300 0 0 0 7 18.500Z"/>',
  // resources
  wheat: '<path d="M12 21V8"/><path d="M12 8c-2.5-.3-3.7-2-3.5-4.5 2.5.2 3.7 1.8 3.5 4.5Zm0 0c2.5-.3 3.7-2 3.5-4.5-2.5.2-3.7 1.8-3.5 4.5Zm0 5c-2.5-.3-4-1.8-4-4.3 2.5 0 4 1.5 4 4.3Zm0 0c2.5-.3 4-1.8 4-4.3-2.5 0-4 1.5-4 4.3Zm0 4.5c-2.5-.3-4-1.8-4-4.3 2.5 0 4 1.5 4 4.3Zm0 0c2.5-.3 4-1.8 4-4.3-2.5 0-4 1.5-4 4.3Z"/>',
  wood: '<path d="M4 8.5c0-1.7 3.6-3 8-3s8 1.3 8 3-3.6 3-8 3-8-1.3-8-3Z"/><path d="M4 8.5v7c0 1.7 3.6 3 8 3s8-1.3 8-3v-7"/><path d="M12 8.5m-2 0a2 1 0 1 0 4 0 2 1 0 1 0-4 0M8 14.5v3m4-2.5v3.5m4-3.5v3"/>',
  stone: '<path d="m3.5 12 4-6.5h9l4 6.5-4 6.5h-9l-4-6.5Z"/><path d="m3.5 12 8.5 1.5 8.5-1.5M12 13.5v5M7.5 5.5 12 13.5l4.5-8"/>',
  iron: '<path d="M3.5 9h13c2 0 3-1.2 4-3 .5 3-1 6-4 6.5V15H8v-2.5c0-2-2-3.5-4.5-3.5Z"/><path d="M8 15 6.5 19.5h11L16 15M5 20h14"/>',
  coins: '<ellipse cx="9.5" cy="8" rx="5.5" ry="3"/><path d="M4 8v4c0 1.7 2.5 3 5.5 3s5.5-1.3 5.5-3V8M4 12v4c0 1.7 2.5 3 5.5 3"/><path d="M15.5 11.5c2.5.2 4.5 1.2 4.5 2.5v4c0 1.5-2.5 2.8-5.5 3"/>',
  people: '<circle cx="9" cy="7.5" r="3.2"/><path d="M3 20v-2.5a5.5 5.5 0 0 1 11 0V20M16 4.5a3.2 3.2 0 0 1 0 6m2.5 3a5.2 5.2 0 0 1 2.5 4.5V20"/>',
  happy: '<circle cx="12" cy="12" r="9"/><path d="M8 14.5a5 5 0 0 0 8 0M9 9.8h.01M15 9.8h.01"/>',
  // actions & states
  arrow: '<path d="M5 12h14m-6-6 6 6-6 6"/>',
  chevron: '<path d="m9 6 6 6-6 6"/>',
  fast: '<path d="m5.5 6 6 6-6 6m7-12 6 6-6 6"/>',
  play: '<path d="M8 5.5v13l11-6.5L8 5.5Z"/>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>',
  check: '<path d="m4.5 12.5 5 5 10-11"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  target: '<circle cx="12" cy="12" r="6.5"/><path d="M12 2.5V6m0 12v3.5M2.5 12H6m12 0h3.5"/>',
  lock: '<rect x="5" y="11" width="14" height="9.5" rx="2.2"/><path d="M8 11V8a4 4 0 0 1 8 0v3M12 15v2"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5.5M12 7.8h.01"/>',
  alert: '<path d="M12 3.5 21.5 20h-19L12 3.5Z"/><path d="M12 10v4.5M12 17.3h.01"/>',
  time: '<circle cx="12" cy="12" r="9"/><path d="M12 6.5V12l3.5 2"/>',
  hourglass: '<path d="M6.5 3.5h11M6.5 20.5h11M7.5 3.5c0 4 2 5.5 4.5 8.5-2.5 3-4.5 4.5-4.5 8.5m9-17c0 4-2 5.5-4.5 8.5 2.5 3 4.5 4.5 4.5 8.5"/>',
  star: '<path d="m12 3.5 2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.8 6.8 19.6l1-5.8L3.5 9.7l5.9-.8L12 3.5Z"/>',
  shield: '<path d="M12 3.5 19.5 6v6c0 4.5-3.2 7.5-7.5 9-4.3-1.5-7.5-4.5-7.5-9V6L12 3.5Z"/><path d="M12 8v8"/>',
  sword: '<path d="M5 19 17.5 6.5 20 4l-.5 4.5L7 21M4 16l4 4M3 21l3-3"/>',
  crown: '<path d="m4 8 4.5 4L12 5.5 15.5 12 20 8l-1.5 10h-13L4 8Z"/><path d="M6 21h12"/>',
  flag: '<path d="M6 21V4m0 1c4-2 6 2 10 0v8c-4 2-6-2-10 0"/>',
  anvil: '<path d="M3.5 6h12c0 3 2 4.5 5 4.5-1.5 1.5-3 1.8-5 1.8H12l1 3.2H8.5l1-3.2C6 12.3 4 10 3.5 6Z"/><path d="M7 19.5h8"/>',
  column: '<path d="M6 4.5h12M7.5 7.5h9M9 7.5v10m6-10v10M7.5 17.5h9M6 20h12"/>',
  scroll: '<path d="M8 4h10a2 2 0 0 1 2 2v10.5a2.5 2.5 0 0 1-2.5 2.5H6.5A2.5 2.5 0 0 0 9 16.5V6a2 2 0 0 0-2-2"/><path d="M7 4a2 2 0 0 0-2 2v1.5h4M12.5 9h5m-5 3.5h5"/>',
  bell: '<path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15L6 16.5ZM10 21h4"/>',
  download: '<path d="M12 4v11m-4-4 4 4 4-4M5 20h14"/>',
  upload: '<path d="M12 15V4m-4 4 4-4 4 4M5 20h14"/>',
  glory: '<path d="M12 20V9"/><path d="M12 9c-1.2-2.8-4-4.2-8.5-4 .5 3.6 3.6 5.6 8.5 4Zm0 0c1.2-2.8 4-4.2 8.5-4-.5 3.6-3.6 5.6-8.5 4Z"/><path d="M9 20h6M12 5V3"/>',
  influence: '<path d="M7 4h10a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z"/><path d="M9 8h6M9 11h4"/><circle cx="16" cy="18" r="2.6"/>',
  dagger: '<path d="M12 2.5 14.5 12 12 14.5 9.5 12 12 2.5Z"/><path d="M8 14.5h8M12 14.5V21"/>',
  bond: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  olive: '<path d="M5 19c8 0 14-5 14-14-9 0-14 6-14 14Z"/><path d="M5 19 13 11"/>',
  flame: '<path d="M12 3c1 4 5 5.5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-5 1-9Z"/>',
  dove: '<path d="M3 13c3-1 5-3 6-6 2 1 3 3 3 5 2-1 5-1 9-4-1 5-4 9-9 10-4 .5-7-1-9-5Z"/><path d="M9 7c0-1.500.800-2.500 2-3"/>',
  embassy: '<path d="M5 20V9.500L12 4l7 5.500V20M3.500 20h17M9 20v-5h6v5M12 4V2"/>',
  pact: '<path d="M7 3.500h8l3 3V20.500H7zM15 3.500v3h3M10 11h5M10 14.500h5"/>',
  hands: '<path d="M3 12l4-4 4 1.500 3-2 4 3 3-1M3 12l3.500 4.500c1 1 2.500 1 3.500 0l1-1 1.500 1.500c1 1 2.500 1 3.500 0L21 12M9.500 12 12 14.500"/>',
  gift: '<path d="M4 10h16v10H4zM3 7h18v3H3zM12 7v13M12 7C10 3.500 6.500 4 7.500 6.500 8 7 10 7 12 7Zm0 0c2-3.500 5.500-3 4.500-.5C16 7 14 7 12 7Z"/>',
  ring: '<circle cx="12" cy="15" r="5"/><path d="M9 7l3-4 3 4-3 2-3-2Z"/>',
  chain: '<path d="M9 15l6-6M10 6.500l1-1a3.500 3.500 0 0 1 5 5l-1 1M14 17.500l-1 1a3.500 3.500 0 0 1-5-5l1-1"/>',
  eye: '<path d="M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12Z"/><circle cx="12" cy="12" r="2.800"/>',
  back: '<path d="M19 12H5m6-6-6 6 6 6"/>',
  drop: '<path d="m6 9 6 6 6-6"/>',
  heart: '<path d="M12 21s-7-4.500-7-10a4 4 0 0 1 7-2.500A4 4 0 0 1 19 11c0 5.500-7 10-7 10Z"/>',
  unrest: '<path d="M13 2 5 13h6l-1 9 8-11h-6l1-9Z"/>',
  farm: '<path d="M3 19c4-7 10-10 18-11M8 21c3-5 8-8 13-9m-6 9 6-5M4 13l4-4 3 2M17 7V3m-2 2h4"/>',
  sawmill: '<path d="M4 16 15 5l4 4L8 20H4v-4Z"/><path d="m8 16 2-1 1-3 3-1 1-3m2-2 3-1 2 2-2 3-3-4Z"/>',
  quarry: '<path d="M3 19h18M4 16l4-6 4 6H4Zm10 0 2-4 4 4m-7-8 4-5m-6 1c3-1 6 0 9 3"/>',
  granary: '<path d="M5 10 12 4l7 6v8H5v-8Zm2 8v3m10-3v3M3 21h18m-12-8h6"/>',
  barracks: '<path d="M3 20h18L12 4 3 20Zm9-12v12m-5 0 5-7 5 7m-5-16V2m0 1h6l-2 2"/>',
  horse: '<path d="M4 20h16l-2-4-1-8-4-3-2-3-2 5-5 5 3 4 4-3m3-4h.01"/>',
  curia: '<path d="M3 8 12 4l9 4m-16 2h14v10H5V10Zm4 10v-5h6v5m-7-8h8"/>',
  academy: '<path d="M3 9 12 5l9 4-9 4-9-4Zm4 2v5c3 2 7 2 10 0v-5m4-2v7M9 21h6"/>',
  library: '<path d="M4 4.5h16M4 20.5h16M5.5 4.5v16m13-16v16M5.5 12.5h13"/><circle cx="9.500" cy="8.500" r="2"/><circle cx="14.500" cy="8.500" r="2"/><circle cx="9.500" cy="16.500" r="2"/><circle cx="14.500" cy="16.500" r="2"/>',
  statue: '<path d="M8 20h8m-7-3h6m-2-8 4 2m-6-2-4 2 3 2m3-3 1 6m-4 0 1-5"/><circle cx="12" cy="5.5" r="2"/>',
  ship: '<path d="M3 16h18l-3 4H7l-4-4Zm9 0V3m2 2 5 8h-5V5Zm-4 2-4 6h4M3 22h18"/>',
  baths: '<path d="M4 15h16v2a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4v-2Zm4-3c-3-2 2-3 0-5m4 5c-3-3 2-5 0-8m4 8c-3-2 2-3 0-5"/>',
  aqueduct: '<path d="M3 6h18v13m-18 0V6m0 5h18M5 19v-3a2 2 0 0 1 4 0v3m2 0v-3a2 2 0 0 1 4 0v3m2 0v-3a2 2 0 0 1 4 0"/>',
  eagle: '<path d="m12 6 2-3 3 2-2 2m-3 0L3 5v4l6 5 3 6 3-6 6-5V5l-6 3m-6 13 3-1 3 1"/>',
  pilum: '<path d="M4 20 16 8m0 0 5-5-2 7-3-2ZM7 17l-2-2m4 0-2-2"/>',
  amphora: '<path d="M9 3h6m-5 0v5L7 12v3l3 5h4l3-5v-3l-3-4V3m-5 7H5a2 2 0 0 0 0 4h2m8-4h5a2 2 0 0 1 0 4h-3"/>',
  ram: '<path d="M4 20h16M6 17V8l6-4 6 4v9m-9-7v6m6-6v6M3 13h18l-2 2h-4"/>',
  mail: '<path d="M8 5h8l5 4-3 4-2-2v9H8v-9l-2 2-3-4 5-4Z"/><path d="M9 10h6m-6 3h6m-6 3h6"/>',
  lorica: '<path d="M6 4l4 2h4l4-2 1 4-2 3v9H7v-9L5 8l1-4Z"/><path d="M7 11h10M7 14h10M7 17h10"/>',
  scutum: '<path d="M6 3h12l1 3v10l-7 5-7-5V6l1-3Z"/><circle cx="12" cy="12" r="2"/><path d="M12 5v4m0 6v3"/>',
  training: '<path d="M5 5h9v16H5Zm8 7 6-7m-1 5 2-2 1 1-2 2M8 9v8"/>',
  reportBattle: '<path d="M5 3.500h14v17H5Z"/><path d="M12 6.500V15m-2.500-2.500h5M12 15v3"/>',
  reportEconomy: '<path d="M4 4h16v16H4Zm4 12v-3m4 3V9m4 7V7"/>',
  reportEvent: '<path d="M5 3h14v18H5Zm7 4 1 3 3 1-3 1-1 3-1-3-3-1 3-1Zm-4 10h8"/>',
  reportThreat: '<path d="M4 20 12 4l8 16H4Zm8-11-2 6h4l-2 3"/>',
  reportTreaty: '<path d="M6 3h12v18l-6-3-6 3V3Zm3 5h6m-5 4 2 1 2-1"/>',
  reportBuild: '<path d="M4 5h16v14H4zm0 5h16m-16 4h16m-8-9v5m-4 0v4m8 0v5"/>',
  reportCity: '<path d="M5 18h14v3H5zm2 0V7h10v11M5 7l7-4 7 4M10 10v5m4-5v5"/>',
  reportArmy: '<path d="M8 21V4m0 1h11l-2 4 2 4H8m3-4h3m-9 12h6"/>',
  reportResearch: '<path d="M4 5h16v14H4zm7 10 4-4m-1 4-3 2-3-2 2-3m6-2-5 1"/>',
  reportCampaign: '<path d="M4 20V4m0 1 4 6-4 4m4-4 6 4v-4l6-6-6 1-6 5"/>',
} as const

export type Icon = keyof typeof paths
export const icons = Object.keys(paths) as Icon[]
export const iconGeometry = (id: Icon) => paths[id]
/**
 * Pictogramas de recursos: dibujos pequeños con sus propios colores (no usan currentColor), como en Tribal Wars.
 * Si existe una versión pintada en public/art/icons/<nombre>.webp, añade su nombre a `painted` y se usará un <img>
 * (el SVG sigue de reserva). Nombres de archivo: wheat, wood, stone, iron, coins, happiness, people.
 */
export const painted = new Set<string>(['wheat', 'wood', 'stone', 'iron', 'coins', 'happiness', 'people', 'glory', 'influence'])
const pictograms: Partial<Record<Icon, { file: string; svg: string }>> = {
  wheat: { file: 'wheat', svg: '<path d="M12 22V9" stroke="#9a6b1f" stroke-width="1.6" stroke-linecap="round"/><g fill="#e3b92a" stroke="#a97a12" stroke-width=".8"><ellipse cx="12" cy="4.6" rx="1.6" ry="2.6"/><ellipse cx="8.6" cy="8" rx="1.5" ry="2.6" transform="rotate(-30 8.6 8)"/><ellipse cx="15.4" cy="8" rx="1.5" ry="2.6" transform="rotate(30 15.4 8)"/><ellipse cx="8.4" cy="12.6" rx="1.5" ry="2.6" transform="rotate(-30 8.4 12.6)"/><ellipse cx="15.6" cy="12.6" rx="1.5" ry="2.6" transform="rotate(30 15.6 12.6)"/></g><path d="M8 18.5c2.5-1.2 5.5-1.2 8 0" stroke="#b5532a" stroke-width="2" stroke-linecap="round" fill="none"/>' },
  wood: { file: 'wood', svg: '<g stroke="#5a3515" stroke-width=".9"><circle cx="7.5" cy="16.5" r="4.5" fill="#a9703a"/><circle cx="16.5" cy="16.5" r="4.5" fill="#a9703a"/><circle cx="12" cy="8.5" r="4.5" fill="#b87b42"/></g><g fill="none" stroke="#e3b57a" stroke-width=".9"><circle cx="7.5" cy="16.5" r="2.4"/><circle cx="16.5" cy="16.5" r="2.4"/><circle cx="12" cy="8.5" r="2.4"/></g><g fill="#7a4a20"><circle cx="7.5" cy="16.5" r=".8"/><circle cx="16.5" cy="16.5" r=".8"/><circle cx="12" cy="8.5" r=".8"/></g>' },
  stone: { file: 'stone', svg: '<path d="M12 3 20.5 7.5v9L12 21 3.5 16.5v-9L12 3Z" fill="#8f99a4" stroke="#4d5660" stroke-width=".9" stroke-linejoin="round"/><path d="M12 3 20.5 7.5 12 12 3.5 7.5 12 3Z" fill="#c3cad1" stroke="#4d5660" stroke-width=".9" stroke-linejoin="round"/><path d="M12 12v9l8.5-4.5v-9L12 12Z" fill="#6f7a86" stroke="#4d5660" stroke-width=".9" stroke-linejoin="round"/>' },
  iron: { file: 'iron', svg: '<path d="M2.5 18.5 5 11h14l2.5 7.5h-19Z" fill="#59687a" stroke="#27303b" stroke-width=".9" stroke-linejoin="round"/><path d="M5 11h14l-1.2-3.5H6.2L5 11Z" fill="#a9b6c4" stroke="#27303b" stroke-width=".9" stroke-linejoin="round"/><path d="M7 9.2h6" stroke="#fff" stroke-width="1" stroke-linecap="round" opacity=".7"/><path d="M5 14.5h14" stroke="#27303b" stroke-width=".8" opacity=".5"/>' },
  coins: { file: 'coins', svg: '<g stroke="#8a5a06" stroke-width=".8"><path d="M4 16v3c0 1.4 3.6 2.5 8 2.5s8-1.1 8-2.5v-3H4Z" fill="#d68f0c"/><ellipse cx="12" cy="16" rx="8" ry="2.5" fill="#f2c230"/><path d="M5 11.5v3c0 1.2 3 2.2 7 2.2s7-1 7-2.2v-3H5Z" fill="#d68f0c"/><ellipse cx="12" cy="11.5" rx="7" ry="2.2" fill="#f7d04a"/><path d="M6 7v3.5c0 1.1 2.7 2 6 2s6-.9 6-2V7H6Z" fill="#d68f0c"/><ellipse cx="12" cy="7" rx="6" ry="2" fill="#fbdc62"/></g><ellipse cx="12" cy="7" rx="2.6" ry=".8" fill="none" stroke="#b27a0a" stroke-width=".7"/>' },
  happy: { file: 'happiness', svg: '<circle cx="12" cy="12" r="9" fill="#f4cf4c" stroke="#a87a12" stroke-width=".9"/><circle cx="8.8" cy="10" r="1.2" fill="#5a3a0a"/><circle cx="15.2" cy="10" r="1.2" fill="#5a3a0a"/><path d="M7.5 14c1.2 2.6 7.8 2.6 9 0" stroke="#5a3a0a" stroke-width="1.5" stroke-linecap="round" fill="none"/>' },
  glory: { file: 'glory', svg: '<path d="M12 21V10" stroke="#8a5a06" stroke-width="1.6" stroke-linecap="round"/><path d="M12 10c-1.4-3-4.2-4.5-9-4.2.5 3.8 3.8 6 9 4.2Zm0 0c1.4-3 4.2-4.5 9-4.2-.5 3.8-3.8 6-9 4.2Z" fill="#e3b92a" stroke="#a97a12" stroke-width=".8" stroke-linejoin="round"/><circle cx="12" cy="5" r="2" fill="#f2c230" stroke="#a97a12" stroke-width=".8"/><path d="M8.5 21h7" stroke="#8a5a06" stroke-width="1.6" stroke-linecap="round"/>' },
  influence: { file: 'influence', svg: '<path d="M5 5h12a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Z" fill="#f0e0b8" stroke="#8a6a30" stroke-width=".9"/><path d="M7 9h8M7 12h5" stroke="#8a6a30" stroke-width=".9" stroke-linecap="round"/><circle cx="16.5" cy="17.5" r="3" fill="#b3282c" stroke="#7a1a1d" stroke-width=".8"/>' },
  people: { file: 'people', svg: '<circle cx="12" cy="6.5" r="3.4" fill="#e2b48a" stroke="#8a5530" stroke-width=".8"/><path d="M5 21v-4c0-3.2 3-5.2 7-5.2s7 2 7 5.2v4H5Z" fill="#b0603f" stroke="#7a3a22" stroke-width=".8" stroke-linejoin="round"/><path d="M9.5 21v-5m5 5v-5" stroke="#7a3a22" stroke-width=".7" opacity=".5"/>' },
}
const base = import.meta.env?.BASE_URL ?? '/'
export const icon = (id: Icon) => {
  const pict = pictograms[id]
  if (pict && painted.has(pict.file) && hasPainted(`icons/${pict.file}`)) return `<img class="pict" width="96" height="96" src="${base}art/icons/${pict.file}.webp" alt="" aria-hidden="true" draggable="false">`
  if (hasPainted(`icons/${id}`)) return `<img class="pict" width="96" height="96" src="${base}art/icons/${id}.webp" alt="" aria-hidden="true" draggable="false">`
  if (pict) return `<svg class="pict" viewBox="0 0 24 24" aria-hidden="true">${pict.svg}</svg>`
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[id]}</svg>`
}

const lineMark = (body: string) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`
export const unitMark = (id: string) => lineMark(unitGlyphs[id] ?? paths.army)
export const tacticMark = (id: TacticId) => lineMark(tacticGlyphs[id])
