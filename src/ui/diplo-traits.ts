// Insignias de caracter de los pueblos (DIPLOMACIA.md §2): lealtad y temperamento, siempre con una palabra y nunca con numeros.
// `traitBadges` lo usan tambien la ficha de region del mapa y las tarjetas de diplomacia.
import { factions } from '../data/factions'
import { uiText } from '../data/text-politics'
import type { FactionId } from '../game/contracts'

const T = uiText.diplo
type Pair = { loyalty: number; temper: number }
const icons = {
  dagger: '<path d="M12 2.5 14.5 12 12 14.5 9.5 12 12 2.5Z"/><path d="M8 14.5h8M12 14.5V21"/>',
  bond: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  olive: '<path d="M5 19c8 0 14-5 14-14-9 0-14 6-14 14Z"/><path d="M5 19 13 11"/>',
  flame: '<path d="M12 3c1 4 5 5.5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-5 1-9Z"/>',
}
const svg = (body: string) => `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`
const clampTrait = (n: number) => Math.max(1, Math.min(5, Math.round(n)))

/** Dos insignias (lealtad y temperamento). Con `live` se usan los valores vivos de la partida; sin ellos, los de base. */
export function traitBadges(faction: FactionId, live?: Pair): string {
  const base = factions[faction]
  const loyalty = clampTrait(live?.loyalty ?? base.loyalty), temper = clampTrait(live?.temper ?? base.temper)
  const word = (list: string[], n: number) => list[n - 1]
  return `<span class="trait-badges">`
    + `<span class="trait loyalty t${loyalty}" title="${T.loyaltyHint}">${svg(loyalty <= 2 ? icons.dagger : icons.bond)}<b>${word(T.loyalty, loyalty)}</b></span>`
    + `<span class="trait temper t${temper}" title="${T.temperHint}">${svg(temper <= 2 ? icons.olive : icons.flame)}<b>${word(T.temper, temper)}</b></span>`
    + `</span>`
}
