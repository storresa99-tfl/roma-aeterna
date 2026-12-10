// Insignias de caracter de los pueblos (DIPLOMACIA.md §2): lealtad y temperamento, como sellos ilustrados con una palabra y nunca con numeros.
// `traitBadges` lo usan tambien la ficha de region del mapa y las tarjetas de diplomacia.
import { factions } from '../data/factions'
import { uiText } from '../data/text-politics'
import type { FactionId } from '../game/contracts'
import { dIcon, type DIcon } from './diplo-art'

const T = uiText.diplo
type Pair = { loyalty: number; temper: number }
const clampTrait = (n: number) => Math.max(1, Math.min(5, Math.round(n)))
const seal = (icon: DIcon) => `<i class="tseal">${dIcon(icon)}</i>`

/** Dos sellos (lealtad y temperamento). Con `live` se usan los valores vivos de la partida; sin ellos, los de base. */
export function traitBadges(faction: FactionId, live?: Pair): string {
  const base = factions[faction]
  const loyalty = clampTrait(live?.loyalty ?? base.loyalty), temper = clampTrait(live?.temper ?? base.temper)
  const word = (list: string[], n: number) => list[n - 1]
  return `<span class="trait-badges">`
    + `<span class="trait loyalty t${loyalty}" title="${T.loyaltyHint}">${seal(loyalty <= 2 ? 'dagger' : 'bond')}<b>${word(T.loyalty, loyalty)}</b></span>`
    + `<span class="trait temper t${temper}" title="${T.temperHint}">${seal(temper <= 2 ? 'olive' : 'flame')}<b>${word(T.temper, temper)}</b></span>`
    + `</span>`
}
