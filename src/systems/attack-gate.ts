// Puerta de ataque: atacar a un pueblo con quien Roma tiene paz, no agresion, alianza o vasallaje (o, en la Republica,
// a cualquier pueblo con el que no se esta en guerra) exige un aviso previo y, en la Republica, el voto del Senado.
// Se abre desde la eleccion de fuerza y desde el cerco; al confirmar se declara la guerra (se rompen pactos, Fides, influencia).
import { dipRules } from '../data/politics'
import { dipText, uiText } from '../data/text-politics'
import { regionName } from '../data/text-world'
import {
  attackFaction, breakCost, hasPact, kinOf, normalizeDiplomacy, pactKinds, relationOf, treatyOf, warMandate,
  type DiplomacyState, type TreatyKind,
} from '../game/diplomacy'
import type { FactionId, RegionId } from '../game/contracts'
import type { State } from '../game/types'
import { btn } from '../ui/format'
import { diplomaticTarget, dipWorld } from './politics'
import { eraIndex, globalMods, registerPage, sliceOf, withSlice, type PageResult, type UiContext } from './registry'

export type AttackGate = {
  faction: FactionId; region: RegionId
  /** Tratados que se romperan. */
  broken: TreatyKind[]
  /** Fides que se pierde al romper los pactos (mas la del mandato sin motivo). */
  fides: number
  mandate: ReturnType<typeof warMandate>
  /** Aliados del pueblo atacado que pueden sumarse a la guerra. */
  allies: FactionId[]
  /** El Senado no autoriza: falta influencia o votos. */
  denied: boolean
}

const diplomacyOf = (state: State) => normalizeDiplomacy(sliceOf<DiplomacyState>(state, 'diplomacy'))

/** Aviso previo de un ataque a `region`, o `undefined` si no hay nada que avisar (guerra ya declarada o pueblo sin trato). */
import {warVeto} from '../game/timeline'
export function attackGate(state: State, region: RegionId, enemy?: FactionId): AttackGate | undefined {
  if (state.systems.diplomacy === undefined) return undefined
  const faction = diplomaticTarget(state, region, enemy)
  if (!faction) return undefined
  const d = diplomacyOf(state)
  const rel = relationOf(d, faction)
  const broken = rel.treaties.map(t => t.kind).filter(k => pactKinds.includes(k) || k === 'client' || k === 'tributeOut')
  const era = eraIndex(state.year)
  const base = warMandate(d, faction, { era, year: state.year, world: dipWorld(state, globalMods(state)) })
  const mandate = rel.war ? { ...base, influence: 0, loss: 0 } : base
  // En guerra y sin pactos: nada que avisar. Sin guerra: hay que declararla (con voto del Senado en la Republica).
  if (rel.war && !hasPact(d, faction)) return undefined
  if (rel.war && !broken.length && !mandate.influence) return undefined
  const fides = breakCost(d, faction, pactKinds, state.year) + (treatyOf(d, faction, 'tributeOut') ? dipRules.fides.breakTribute : 0) + (rel.war ? 0 : mandate.loss)
  const denied = !!warVeto(state) || mandate.influence > 0 && (state.influence < mandate.influence || mandate.votes < 50)
  return { faction, region, broken, fides, mandate, allies: kinOf(d, faction).allies, denied }
}

/** Declara la guerra por el ataque: rompe pactos, resta Fides e influencia. */
export function declareAttack(state: State, gate: AttackGate): { state: State; ok: boolean; message: string } {
  if (gate.denied) return { state, ok: false, message: 'El Senado no autoriza la guerra.' }
  const d = diplomacyOf(state)
  const r = attackFaction(d, gate.faction, state.year)
  const extra = relationOf(d, gate.faction).war ? 0 : gate.mandate.loss
  const slice = { ...r.slice, fides: Math.max(0, r.slice.fides - extra) }
  const next = { ...withSlice(state, 'diplomacy', slice), influence: Math.max(0, state.influence - gate.mandate.influence) }
  return { state: next, ok: true, message: dipText.war(dipText.actor[gate.faction], r.loss + extra) }
}

export const gateCopy = {
  title: 'Declaración de guerra',
  intro: (n: string, region: string) => `Atacar ${region} es declarar la guerra a ${n}.`,
  broken: (kinds: string) => `Se romperán: ${kinds}.`,
  fides: (n: number) => `Fides de Roma −${n}: todos los pueblos se fiarán menos de tu palabra.`,
  esteem: (n: string) => `La estima de ${n} caerá por el ataque y por el pacto roto.`,
  allies: (names: string) => `Sus aliados pueden sumarse a la guerra: ${names}.`,
  senate: (votes: number, cost: number) => `El Senado vota la guerra: ${votes} % a favor. Coste: ${cost} de influencia.`,
  noSenate: 'No hay votos suficientes o te falta influencia: el Senado no autoriza la guerra.',
  confirm: 'Declarar la guerra y atacar', cancel: 'Mejor no',
}

const view = (ui: UiContext) => ui.view as { attackGate?: { region: RegionId; faction?: FactionId; next?: { page: string; value?: string } } }

/** Si hace falta avisar, deja la puerta preparada y devuelve la pagina que debe abrirse en su lugar. */
export function openGate(state: State, ui: UiContext, region: RegionId, enemy: FactionId | undefined, next: { page: string; value?: string }): PageResult | undefined {
  if (!attackGate(state, region, enemy)) return undefined
  view(ui).attackGate = { region, faction: enemy, next }
  return { open: { page: 'attack-gate', value: region } }
}

registerPage({
  id: 'attack-gate',
  title: () => gateCopy.title,
  prefixes: ['gate-'],
  render: (state, value, ui) => {
    const pending = view(ui).attackGate
    const region = (pending?.region ?? value) as RegionId
    const gate = region ? attackGate(state, region, pending?.faction) : undefined
    if (!gate) return `<div class="battle"><p>No hay nada que confirmar.</p>${btn('Volver al mapa', 'map-open', region ?? 'roma', 'quiet', 'map')}</div>`
    const name = dipText.actor[gate.faction]
    const kinds = gate.broken.map(k => uiText.treaty[k] ?? k).join(', ')
    return `<div class="battle attack-gate"><h3>${gateCopy.title}</h3>
      <p>${gateCopy.intro(name, regionName(region))}</p>
      <ul class="gate-list">
        ${kinds ? `<li>${gateCopy.broken(kinds)}</li>` : ''}
        ${gate.fides ? `<li>${gateCopy.fides(gate.fides)}</li>` : ''}
        <li>${kinds?gateCopy.esteem(name):'Se abrirá un frente con coste anual. La paz inmediata exige concesiones.'}</li>
        ${warVeto(state)?'<li>'+warVeto(state)+'</li>':''}
        ${gate.allies.length ? `<li>${gateCopy.allies(gate.allies.map(f => dipText.actor[f]).join(', '))}</li>` : ''}
        ${gate.mandate.influence ? `<li>${gate.denied ? gateCopy.noSenate : gateCopy.senate(gate.mandate.votes, gate.mandate.influence)}</li>` : ''}
      </ul>
      <div class="button-row">${gate.denied ? '' : btn(gateCopy.confirm, 'gate-confirm', region, 'primary', 'sword')}${btn(gateCopy.cancel, 'gate-cancel', region, 'quiet', 'map')}</div></div>`
  },
  click: (action, value, state, ui) => {
    const pending = view(ui).attackGate
    if (action === 'gate-cancel') { delete view(ui).attackGate; return { open: { page: 'map', value } } }
    if (action !== 'gate-confirm') return undefined
    const gate = attackGate(state, (pending?.region ?? value) as RegionId, pending?.faction)
    if (!gate) return { open: pending?.next ?? { page: 'map', value } }
    const done = declareAttack(state, gate)
    if (!done.ok) return { toast: { message: done.message, kind: 'error' } }
    delete view(ui).attackGate
    return { state: done.state, toast: { message: done.message, kind: 'info' }, open: pending?.next ?? { page: 'map', value } }
  },
})
