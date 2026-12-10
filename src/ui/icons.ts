/*
 * Roma Aeterna · icon set. One coherent family: 24 × 24 grid, 1.6 stroke, round caps and joins,
 * drawn in `currentColor` so every surface can tint it. Add new icons here; never inline ad-hoc SVG in panels.
 * Usage: icon('wheat') → string of <svg>. Size comes from CSS (default 1.25rem; .icon-lg / .icon-xl helpers in style.css).
 */
const paths = {
  // brand / places
  laurel: '<path d="M12 21C6 19.5 2.5 15 3 8m9 13c6-1.5 9.5-6 9-13"/><path d="M5 12.5c-1.8-.5-3-2-3.2-3.8 2-.2 3.6.8 4.2 2.6M7 16.5C5.2 16.3 3.7 15.2 3 13.5c1.9-.4 3.5.2 4.6 1.7M4.5 8.5C4 6.7 4.6 5 6 3.8c1.2 1.3 1.5 3 .9 4.8M19 12.5c1.8-.5 3-2 3.2-3.8-2-.2-3.6.8-4.2 2.6M17 16.5c1.8-.2 3.3-1.3 4-3-1.9-.4-3.5.2-4.6 1.7M19.5 8.5C20 6.7 19.4 5 18 3.8c-1.2 1.3-1.5 3-.9 4.8"/><path d="M12 21v-3m-2-9.5L12 5l2 3.5L12 12 10 8.5Z"/>',
  city: '<path d="M3 9.5 12 4l9 5.5H3Z"/><path d="M5.5 12v6m4.5-6v6m4-6v6m4.5-6v6M3.5 20.5h17M4.5 18h15"/>',
  house: '<path d="m3 11 9-7 9 7"/><path d="M5.5 9.5V20h13V9.5M10 20v-6h4v6"/>',
  wall: '<path d="M4 20V5.5h3.5v3h2.2v-3h4.6v3h2.2v-3H20V20H4Z"/><path d="M10 20v-4.5a2 2 0 0 1 4 0V20"/>',
  market: '<path d="M4 9.5 5.5 4h13L20 9.5c0 1.4-1.1 2.5-2.5 2.5S15 10.9 15 9.5c0 1.4-1.3 2.5-3 2.5S9 10.9 9 9.5C9 10.9 7.9 12 6.5 12S4 10.9 4 9.5Z"/><path d="M5.5 12v8h13v-8M10 20v-4h4v4"/>',
  temple: '<path d="M3 9.5 12 4l9 5.5H3Z"/><path d="M6 12v5m4-5v5m4-5v5m4-5v5M3.5 20h17"/>',
  pin: '<path d="M20 10c0 6-8 11-8 11S4 16 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>',
  map: '<path d="m3 6 6-2.5 6 2.5 6-2.5V18l-6 2.5L9 18l-6 2.5V6Z"/><path d="M9 3.5V18m6-12v14.5"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3.5 3.2 3.5 14.8 0 18M12 3c-3.5 3.2-3.5 14.8 0 18"/>',
  // sections
  build: '<path d="m4.5 19.5 8.5-8.5"/><path d="m10 6.5 3-3 7.5 7.5-3 3-1.5-1.5-1 1-4-4 1-1L10 6.5Z"/>',
  army: '<path d="M4 4l10.5 10.5M11.5 16.5l5-5M14 14l5.5 5.5M20 4 9.5 14.5M12.5 16.5l-5-5M10 14l-5.5 5.5"/>',
  research: '<path d="M3 5.5C6 4 9 4.3 12 6.5c3-2.2 6-2.5 9-1V19c-3-1.5-6-1.2-9 1-3-2.2-6-2.5-9-1V5.5Z"/><path d="M12 6.5V20M6 9.5c1 0 2 .2 3 .8M15 10.3c1-.6 2-.8 3-.8"/>',
  senate: '<path d="M5 13a7 7 0 0 1 14 0H5Z"/><path d="M12 3.5V6M5.5 13v6.5m4.2-6.5v6.5m4.6-6.5v6.5m4.2-6.5v6.5M3.5 20.5h17"/>',
  diplomacy: '<path d="M8 4h10a2 2 0 0 1 2 2v10.5a2.5 2.5 0 0 1-2.5 2.5H6.5A2.5 2.5 0 0 0 9 16.5V6a2 2 0 0 0-2-2"/><path d="M7 4a2 2 0 0 0-2 2v1.5h4M12.5 9h5m-5 3.5h5"/>',
  trade: '<path d="M12 4v16M7.5 20h9M5 7h14"/><path d="M5 7 2.5 13.5a2.7 2.7 0 0 0 5 0L5 7Zm14 0-2.5 6.5a2.7 2.7 0 0 0 5 0L19 7Z"/>',
  provinces: '<path d="M12 21s-6-4.5-6-10.5a6 6 0 1 1 12 0C18 16.5 12 21 12 21Z"/><path d="M9.5 10.5 11.2 12.2 14.8 8.5"/>',
  hero: '<path d="M4.5 15.5a7.5 7.5 0 0 1 15 0V19h-4v-3H8.5v3h-4v-3.5Z"/><path d="M12 8V3.5M9.5 5.5h5M8.5 12.5h7"/>',
  journal: '<path d="M6 3.5h11.5a1.5 1.5 0 0 1 1.5 1.5v14a1.5 1.5 0 0 1-1.5 1.5H6A2 2 0 0 1 4 18.5V5.5a2 2 0 0 1 2-2Z"/><path d="M4 17.5a2 2 0 0 1 2-2h13M8 7.5h7M8 11h5"/>',
  save: '<path d="M5 4h11l3 3v12a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4Z"/><path d="M8 4v5h7V4M8 20v-6h8v6"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="m10 3.5-.5 2.2-1.8.9-2-1.1-2.2 2.2 1.1 2-.9 1.8-2.2.5v3l2.2.5.9 1.8-1.1 2 2.2 2.2 2-1.1 1.8.9.5 2.2h3l.5-2.2 1.8-.9 2 1.1 2.2-2.2-1.1-2 .9-1.8 2.2-.5v-3l-2.2-.5-.9-1.8 1.1-2-2.2-2.2-2 1.1-1.8-.9-.5-2.2h-3Z"/>',
  more: '<rect x="4" y="4" width="6.5" height="6.5" rx="1.8"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.8"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.8"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.8"/>',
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
} as const

export type Icon = keyof typeof paths
export const icons = Object.keys(paths) as Icon[]
export const icon = (id: Icon) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[id]}</svg>`
