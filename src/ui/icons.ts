const paths = {
  laurel: '<path d="M12 22C6 20 2 15 3 8m9 14c6-2 10-7 9-14M4 13c-2-2-3-4-2-6 2 1 4 3 4 5m1 5c-3 0-5-2-6-4 3 0 5 1 6 3M5 10c0-3 1-5 3-6 1 3 0 5-2 7m3 8c0-3 0-5 2-7 2 3 2 5 0 7m9-6c2-2 3-4 2-6-2 1-4 3-4 5m-1 5c3 0 5-2 6-4-3 0-5 1-6 3m2-6c0-3-1-5-3-6-1 3 0 5 2 7m-3 8c0-3 0-5-2-7-2 3-2 5 0 7"/><path d="M10 5h4m-2-2v4"/>',
  city: '<path d="M2 9h20L12 3 2 9Zm2 11h16M6 9v8m6-8v8m6-8v8M3 17h18"/>',
  build: '<path d="m6 21 9-9M4 7l4-4 2 2-1 2 3 3 2-1 3 3-4 4-3-3 1-2-3-3-2 1-2-2Z"/>',
  journal: '<path d="M5 3h12l2 2v16H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Zm0 14h14M7 7h8m-8 4h6"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="m9 3-.8 2.4-2 .9-2.4-.7L2 8.7l1.8 1.8v3l-1.6 1.8 1.8 3.1 2.5-.6 2 .9L9 21h5l.8-2.3 2-.9 2.3.6 1.8-3.1-1.5-1.8v-3L21 8.7l-1.8-3.1-2.5.7-2-.9L14 3Z"/>',
  wheat: '<path d="M4 21l15-17m-11 13c-3 0-5-3-4-6 3 1 4 3 4 6Zm4-4c-3 0-5-3-4-6 3 1 4 3 4 6Zm4-4c-3 0-4-3-3-6 3 1 4 3 3 6Zm-7 8c0-3 3-4 6-3-1 3-4 4-6 3Zm4-4c0-3 3-4 6-3-1 3-4 4-6 3Zm4-4c0-3 3-4 5-4-1 3-2 4-5 4Z"/>',
  wood: '<path d="m3 15 11-11c2-2 7 3 5 5L8 20c-2 2-7-3-5-5Z"/><path d="M3 15c2-2 7 3 5 5m2-8 6-6m-2 8 3-3"/>',
  stone: '<path d="m3 11 5-6 9-1 5 8-4 7H6L3 11Zm0 0 8 1 6-8m-6 8 1 7m-1-7 11 0"/>',
  iron: '<path d="m4 8 4-3h10l4 4-4 5h-9l-5-3V8Zm4 5-5 2v4h15l4-4v-3m-4 2v5M4 8h13l5 1"/>',
  coins: '<circle cx="10" cy="11" r="7"/><path d="M15 5a8 8 0 0 1 4 14 7 7 0 0 1-7 1m-2-13v8m-2-2h3a1 1 0 1 0 0-2H9a1 1 0 0 1 0-2h3"/>',
  people: '<circle cx="9" cy="7" r="3"/><path d="M3 20v-3a6 6 0 0 1 12 0v3M16 4a3 3 0 0 1 0 6m2 3a5 5 0 0 1 3 5v2"/>',
  happy: '<circle cx="12" cy="12" r="9"/><path d="M8 14a5 5 0 0 0 8 0M9 10h.01M15 10h.01"/>',
  arrow: '<path d="M5 12h14m-6-6 6 6-6 6"/>',
  chevron: '<path d="m9 6 6 6-6 6"/>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>',
  target: '<circle cx="12" cy="12" r="6"/><path d="M12 2v5m0 10v5M2 12h5m10 0h5"/>',
  pin: '<path d="M20 10c0 6-8 11-8 11S4 16 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2"/>',
  house: '<path d="m3 11 9-7 9 7m-2-1v10H5V10m5 10v-6h4v6"/>',
  wall: '<path d="M4 20V5h4v4h3V5h3v4h3V5h3v15H4Zm6 0v-5h4v5"/>',
  map: '<path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3V6Zm6-3v15m6-12v15"/>',
  time: '<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',
} as const

export type Icon = keyof typeof paths
export const icon = (id: Icon) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[id]}</svg>`
