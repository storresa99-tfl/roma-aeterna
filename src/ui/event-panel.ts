// Tarjeta de esdeveniment (§14): título, relato y opciones con sus consecuencias claras. Las opciones llevan
// data-action="event-choose" y data-value="idEvento/idOpción" (también data-event y data-option); «Entendido» lleva "event-ack".
import { factions } from '../data/factions'
import type { Effects } from '../data/events'
import { regions } from '../data/regions'
import { resourceText } from '../data/text'
import { modLine, wt } from '../data/text-world'
import type { EventView } from '../game/events'
import { eraAtYear } from '../game/events'
import { delta, num } from './format'

export type EffectLine = { text: string; tone: 'good' | 'bad' | 'neutral' }
const pct = (n: number) => `${n > 0 ? '+' : '−'}${num(Math.round(Math.abs(n) * 100))} %`
const tone = (n: number): EffectLine['tone'] => (n > 0 ? 'good' : n < 0 ? 'bad' : 'neutral')

/** Consecuencias de unos efectos, una por línea y en castellano (para mostrarlas en cada opción). */
export function effectLines(fx: Effects): EffectLine[] {
  const out: EffectLine[] = []
  for (const [r, n] of Object.entries(fx.stock ?? {})) if (n) out.push({ text: `${resourceText[r as keyof typeof resourceText]} ${delta(n)}`, tone: tone(n) })
  if (fx.happiness) out.push({ text: `${wt.effect.happiness} ${delta(fx.happiness)}`, tone: tone(fx.happiness) })
  if (fx.influence) out.push({ text: `${wt.effect.influence} ${delta(fx.influence)}`, tone: tone(fx.influence) })
  if (fx.people) out.push({ text: `${wt.effect.people} ${pct(fx.people)}`, tone: tone(fx.people) })
  if (fx.army) out.push({ text: `${wt.effect.army} ${pct(fx.army)}`, tone: tone(fx.army) })
  for (const m of fx.mods ?? []) for (const [k, v] of Object.entries(m.mods) as [keyof typeof wt.mod, number][]) {
    const bad = (['tradeRisk', 'inflation', 'plague', 'recruitCost', 'upkeep', 'buildTime'] as const).includes(k as never) ? v > 0 : v < 0
    out.push({ text: `${modLine(k, v)} · ${wt.effect.years(m.years)}`, tone: v === 0 ? 'neutral' : bad ? 'bad' : 'good' })
  }
  for (const [g, p] of Object.entries(fx.prices ?? {})) out.push({ text: wt.effect.price(g in wt.good ? wt.good[g as keyof typeof wt.good] : resourceText[g as keyof typeof resourceText], p.pct, p.years), tone: 'neutral' })
  for (const s of fx.spawn ?? []) out.push({ text: wt.effect.spawn(factions[s.faction].name, regions[s.at].name), tone: 'bad' })
  for (const id of fx.conquer ?? []) out.push({ text: wt.effect.conquer(regions[id].name), tone: 'good' })
  for (const id of fx.release ?? []) out.push({ text: wt.effect.release(regions[id].name), tone: 'neutral' })
  for (const f of fx.dismiss ?? []) out.push({ text: wt.effect.dismiss(factions[f].name), tone: 'good' })
  return out
}
/** Separa «idEvento/idOpción» (valor de data-value). */
export const parseChoice = (value: string) => { const [event, option] = value.split('/'); return { event, option } }

/** Cabecera común: tipo de esdeveniment y fecha. */
const kicker = (e: EventView) => `${e.legend ? wt.event.legend : e.id.startsWith('scouts-') ? 'Aviso de campaña' : e.kind === 'historic' ? wt.event.historic : wt.event.random}${e.adapted ? ` · ${wt.event.adapted}` : ''}`

/** Tarjeta HTML de un esdeveniment. Con opciones: botones de decisión. Sin ellas: «Entendido». */
export function eventCard(e: EventView): string {
  const options = e.options.map(o => {
    const lines = effectLines(o.effects)
    if (o.followup) {
      lines.push({ text: `${o.followup.title} en ${wt.effect.years(o.followup.years)}`, tone: 'neutral' })
    }
    const hasNarrativeEffect = !!o.effects.unlock?.length
    return `<button type="button" class="event-option" data-action="event-choose" data-value="${e.id}/${o.id}" data-event="${e.id}" data-option="${o.id}"${o.affordable ? '' : ' disabled'}>
      <span class="event-label">${o.label}</span><span class="event-detail">${o.detail}</span>
      <span class="event-effects">${lines.length ? lines.map(l => `<span class="${l.tone}">${l.text}</span>`).join('') : hasNarrativeEffect ? '' : `<span class="neutral">${wt.effect.none}</span>`}</span>
      ${o.affordable ? '' : `<span class="event-warn">${wt.event.cantAfford}</span>`}</button>`
  }).join('')
  return `<article class="event event-${e.kind}${e.legend ? ' event-legend' : ''}" data-era="${eraAtYear(e.year)}" aria-labelledby="event-title-${e.id}">
    <header class="event-head"><p class="event-kicker">${kicker(e)}</p><h3 id="event-title-${e.id}">${e.title}</h3></header>
    <p class="event-text">${e.text}</p>
    ${e.options.length ? `<p class="event-prompt">${wt.event.choose}</p><div class="event-options">${options}</div>`
      : `<button type="button" class="event-ack primary" data-action="event-ack" data-value="${e.id}">${wt.event.read}</button>`}
  </article>`
}
