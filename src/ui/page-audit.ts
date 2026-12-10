// Detector de texto roto en el HTML de las hojas: `undefined`, `NaN`, `[object Object]` e ids internos (phalanx, testudo…).
// Lo usa pages.test.ts; vive aparte para poder reutilizarlo desde otras pruebas.
import { buildings } from '../data/buildings'
import { tacticIds } from '../data/tactics'
import { techIds } from '../data/techs'
import { unitIds } from '../data/units'
import { regionIds, factionIds } from '../game/contracts'

/** Texto que ve (o lee un lector de pantalla) el jugador: contenido sin etiquetas + title/alt/aria-label/placeholder. */
export function visibleText(html: string): string {
  const attrs = [...html.matchAll(/\b(?:title|alt|aria-label|placeholder)="([^"]*)"/g)].map(m => m[1])
  const body = html.replace(/<(script|style)[\s\S]*?<\/\1>/g, ' ').replace(/<[^>]+>/g, ' ')
  return `${body} ${attrs.join(' ')}`.replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ')
}

// Ids internos que nunca deben verse. Se excluyen los que coinciden con una palabra normal en castellano/latín.
const reservedWords = new Set(['forum', 'mine', 'wall'])
const rawIds = [...new Set([
  ...unitIds, ...tacticIds, ...techIds, ...Object.keys(buildings), ...regionIds, ...factionIds,
  'wheat', 'wood', 'stone', 'iron', 'coins', 'happiness', 'influence', 'glory', 'people',
])].filter(id => !reservedWords.has(id))

export function problemsIn(html: string): string[] {
  const text = visibleText(html)
  const found: string[] = []
  for (const bad of ['undefined', 'NaN', '[object Object]', 'null']) if (new RegExp(`(^|[^\\p{L}\\d_-])${bad.replace(/[[\]]/g, '\\$&')}([^\\p{L}\\d_-]|$)`, 'u').test(text)) found.push(bad)
  for (const id of rawIds) if (new RegExp(`(^|[^\\p{L}\\d_-])${id}([^\\p{L}\\d_-]|$)`, 'u').test(text)) found.push(`id «${id}»`)
  return found
}
