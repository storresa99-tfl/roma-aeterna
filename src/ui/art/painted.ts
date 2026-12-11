// Ilustraciones pintadas (webp, generadas con Gemini) en public/art/<carpeta>/<id>.webp.
// Convención: units/<categoría>-<época 0-6> (romanos) y units/<categoría>-<cultura> (enemigos), tactics/<tacticId>,
// outcomes/<crushing|victory|defeat|disaster>, events/<tipo>, eras/<0-6>, factions/<factionId>, heroes/<heroId>.
// Si una clave no está en el manifiesto, las funciones de arte devuelven el SVG de siempre.
// (Se mantiene a mano: `import.meta.glob` no recorre public/. Añadir aquí cada archivo nuevo.)
import './painted.css'

const set = (s: string) => new Set(s.split(/\s+/).filter(Boolean))

/** Archivos disponibles por carpeta (id sin extensión). */
export const paintedManifest: Record<string, Set<string>> = {
  buildings: set(''),
  headers: set(''),
  battle: set('plain hills forest mountain river city coast desert clash-skirmish clash-charge clash-melee clash-pursuit'),
  icons: set(''),
  heroes: set('romulo numa servio bruto cincinato camilo escipionAfricano cesar augusto'),
  units: set('infantry-0 cavalry-0 ranged-0 infantry-1 cavalry-1 ranged-1 infantry-2 cavalry-2 ranged-2'),
  tactics: set('testudo triplexAcies cavalryFlank feignedRetreat starvationSiege nightAssault encirclement ram boarding maneuver'),
  outcomes: set('crushing victory defeat disaster'),
  events: set('founding'),
  eras: set(''),
  factions: set('etruscans latins sabines volsci samnites gauls italiots epirus carthage macedon seleucids ptolemies numidians iberians lusitanians illyrians pontus parthia germans britons dacians sassanids goths alamanni franks vandals huns palmyra gallicEmpire eastRome pirates'),
}

const split = (key: string): [string, string] => { const i = key.indexOf('/'); return [key.slice(0, i), key.slice(i + 1)] }

/** ¿Hay imagen pintada para `carpeta/id`? */
export const hasPainted = (key: string): boolean => { const [d, id] = split(key); return !!paintedManifest[d]?.has(id) }

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

/** `<img>` pintado para `carpeta/id`, o undefined si no existe. */
export const painted = (key: string, alt = ''): string | undefined =>
  hasPainted(key) ? `<img class="art painted" src="${import.meta.env.BASE_URL}art/${key}.webp" alt="${esc(alt)}" loading="lazy" decoding="async">` : undefined

/** Pintado si existe; si no, el SVG (construido solo en ese caso). */
export const paintedOr = (key: string, alt: string, svg: () => string): string => painted(key, alt) ?? svg()

/** Unidades: imagen exacta de la época o, si falta, la de la época anterior más cercana de la misma categoría. */
export const unitPaintedKey = (category: string, era: number, culture = 'rome'): string | undefined => {
  if (culture !== 'rome') return hasPainted(`units/${category}-${culture}`) ? `units/${category}-${culture}` : undefined
  for (let e = era; e >= 0; e--) if (hasPainted(`units/${category}-${e}`)) return `units/${category}-${e}`
  return undefined
}
