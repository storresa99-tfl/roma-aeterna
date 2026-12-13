// Sistema «campaign»: hitos por época con recompensas, cadenas de transición de época (decisiones en varios pasos),
// puntuación de la campaña (reutiliza game/ending.ts) y la hoja de gloria e influencia.
// Páginas: 'campaign' (hitos, épocas y puntuación), 'campaign-step' (decisión de una cadena) y 'honour' (gloria e influencia).
// Slice: `campaign` (hitos cobrados, épocas cerradas, cadenas, marcas). Las marcas también pasan al slice de esdeveniments
// para que sus condiciones y el epílogo las vean.
import { chainById, stepOf, type ChainOption, type ChainStep } from '../data/campaign'
import { heroById } from '../data/heroes'
import { senateRules } from '../data/politics'
import { ord } from '../data/regions'
import { eras, rules } from '../data/rules'
import { campaignUi as ui, chainText } from '../data/text-campaign'
import { t } from '../data/text'
import {
  activePendingSteps, allFlags, campaignOf, chainStarts, claimGoals, eraAt, expiredChains, initCampaign, LOG_SIZE, liveStats, stepAllowed, validateCampaign,
  type CampaignState,
} from '../game/campaign'
import { chronicleNews } from '../game/news'
import type { Chronicle } from '../game/contracts'
import { affordable, eraAtYear, pricedEffects } from '../game/events'
import type { State } from '../game/types'
import { campaignPanel, honourPanel, stepCard, type StepView } from '../ui/campaign-panel'
import { eraBanner, painted } from '../ui/art'
import { effectLines } from '../ui/event-panel'
import { applyEventEffects, eventsOf, gameEnded } from './world'
import {tradeoffs} from '../game/choices'
import { pendingDecisions, registerPage, registerSystem, withSlice } from './registry'
import { addReport } from './reports'

export const CAMPAIGN = 'campaign'
export const campaignSlice = (state: State) => campaignOf(state)
const put = (state: State, slice: CampaignState) => withSlice(state, CAMPAIGN, slice)

/* ───────────── Cadenas ───────────── */

const stepCopy = (chain: string, step: string) => chainText[chain]?.steps[step]
/** Paso pendiente con sus opciones ya con el precio de la época. */
export function describeStep(state: State, chainId: string, stepId: string): StepView | undefined {
  const chain = chainById(chainId)
  const step = chain && stepOf(chain, stepId)
  const copy = stepCopy(chainId, stepId)
  const slice = campaignOf(state)
  const pending = activePendingSteps(slice, allFlags(state, slice)).find(p => p.chain === chainId && p.step === stepId)
  if (!chain || !step || !copy || !pending) return undefined
  const era = eraAtYear(pending.year)
  const adjusted=tradeoffs(step.options.map(o=>pricedEffects(o.effects,era,state.stock.coins)))
  const options = step.options.map((o,i) => {
    const effects = adjusted[i]
    const [label, detail] = copy.options[o.id] ?? [o.id, '']
    const lines = effectLines(effects)
    if (o.effects.glory) lines.push({ text: `Gloria ${o.effects.glory > 0 ? '+' : '−'}${Math.abs(o.effects.glory)}`, tone: o.effects.glory > 0 ? 'good' : 'bad' })
    return { id: o.id, label, detail, effects, lines, affordable: affordable(effects, state.stock) }
  })
  const alternates = chain.entry.length - 1
  const index = chain.entry.includes(stepId) ? 1 : chain.steps.findIndex(s => s.id === stepId) + 1 - alternates
  return { chain: chainId, step: stepId, year: pending.year, era: chain.era, name: chainText[chainId].name, kicker: copy.kicker, title: copy.title, text: copy.text,
    options, index, total: chain.steps.length - alternates }
}

/** Añade líneas a la entrada más reciente del diario (lo que ocurre entre turnos). */
function addToJournal(state: State, lines: Chronicle[]): State {
  if (!lines.length || !state.journal.length) return state
  const journal = state.journal.slice()
  const last = journal.at(-1)!
  journal[journal.length - 1] = { ...last, chronicle: [...(last.chronicle ?? []), ...lines], news: [...(last.news ?? []), ...lines.map(l => chronicleNews(CAMPAIGN, l))] }
  return { ...state, journal }
}
const pushFlags = (state: State, flags: readonly string[]): State => {
  if (!flags.length) return state
  const events = eventsOf(state)
  return withSlice(state, 'events', { ...events, flags: [...new Set([...events.flags, ...flags])] })
}

/** Aplica la decisión: efectos de la época, marcas, gloria y paso siguiente. */
export function chooseStep(state: State, chainId: string, stepId: string, optionId: string): { state: State; label: string; error?: string } {
  const view = describeStep(state, chainId, stepId)
  const chain = chainById(chainId)!
  const step = view && stepOf(chain, stepId)!
  const option: ChainOption | undefined = step?.options.find(o => o.id === optionId)
  const chosen = view?.options.find(o => o.id === optionId)
  if (!view || !option || !chosen) return { state, label: '', error: ui.noStep }
  if (!chosen.affordable) return { state, label: chosen.label, error: ui.cantAfford }
  const slice = campaignOf(state)
  const { glory, ...plain } = option.effects
  const flags = [...(option.flags ?? []), ...(plain.unlock ?? [])]
  let next = applyEventEffects(state, chosen.effects, view.title)
  if (glory) next = { ...next, glory: Math.max(0, next.glory + glory) }
  next = pushFlags(next, flags)
  const nextStep = option.next ? stepOf(chain, option.next) : undefined
  const progress = slice.chains[chainId]
  const due = ord(view.year) + (nextStep?.after ?? 0)
  const updated: CampaignState = {
    ...slice,
    flags: [...new Set([...slice.flags, ...flags])],
    pending: slice.pending.filter(p => !(p.chain === chainId && p.step === stepId)),
    chains: { ...slice.chains, [chainId]: nextStep
      ? { state: 'running', step: nextStep.id, due: Math.max(due, ord(next.year)) }
      : { state: 'done', due: progress?.due ?? due } },
    log: [...slice.log, { chain: chainId, step: stepId, option: optionId, year: next.year }].slice(-LOG_SIZE),
  }
  const tone: Chronicle['tone'] = (plain.happiness ?? 0) > 0 || (glory ?? 0) > 0 ? 'good' : (plain.happiness ?? 0) < 0 ? 'bad' : 'neutral'
  const line: Chronicle = { text: ui.chainLine(view.title, chosen.label), tone }
  const withLine = addReport(addToJournal(put(next, updated), [line]), {
    kind: 'campaign', tone: tone ?? 'neutral', icon: 'laurel', title: line.text, detail: chosen.detail, action: { page: 'campaign' },
  })
  return { state: withLine, label: chosen.label }
}

/* ───────────── Registro del sistema ───────────── */

/** Pasos con espera: arranca las cadenas que toquen y deja pendiente el paso que haya vencido. */
function runChains(state: State, year: number, slice: CampaignState): { slice: CampaignState; lines: Chronicle[]; ask: boolean } {
  const lines: Chronicle[] = []
  const flags = allFlags(state, slice)
  let next = { ...slice, pending: activePendingSteps(slice, flags) }
  for (const chain of expiredChains(next, year)) next = { ...next, chains: { ...next.chains, [chain.id]: { state: 'skipped', due: ord(year) } } }
  for (const { chain, step } of chainStarts(next, year, flags))
    next = { ...next, chains: { ...next.chains, [chain.id]: { state: 'running', step: step.id, due: Math.max(ord(chain.year), ord(year)) + step.after } } }
  const events = state.systems.events as { pending?: unknown[] } | undefined
  const busy = next.pending.length > 0 || (Array.isArray(events?.pending) && events.pending.length > 0)
  let ask = false
  if (!busy) {
    for (const [id, progress] of Object.entries(next.chains)) {
      const chain = chainById(id)
      if (!chain || progress.state !== 'running' || !progress.step || ord(year) < progress.due) continue
      const step: ChainStep | undefined = stepOf(chain, progress.step)
      if (!step || !stepAllowed(step, flags)) {
        next = { ...next, chains: { ...next.chains, [id]: { state: 'done', due: progress.due } } }
        continue
      }
      next = { ...next, pending: [...next.pending, { chain: id, step: step.id, year }] }
      lines.push({ text: ui.stepPending(chainText[id]?.steps[step.id]?.title ?? step.id), tone: 'neutral' })
      ask = true
      break
    }
  }
  return { slice: next, lines, ask }
}

registerSystem({
  key: CAMPAIGN,
  order: 25,
  init: state => initCampaign(state.year),
  validate: value => validateCampaign(value),
  year: (state, ctx) => {
    let slice = campaignOf(state)
    const chronicle: Chronicle[] = [...slice.lines]
    slice = { ...slice, lines: [] }
    // Fin de época: se guarda la foto de la que se cierra.
    const next = ctx.year === -1 ? 1 : ctx.year + 1
    if (ctx.year < rules.lastYear && eraAt(next) !== ctx.era) slice = { ...slice, eras: [...slice.eras.filter(s => s.era !== ctx.era), liveStats(state, slice)], era: eraAt(next) }
    const claimed = claimGoals(state, slice)
    chronicle.push(...claimed.lines)
    const chains = runChains(claimed.state, ctx.year, claimed.slice)
    chronicle.push(...chains.lines)
    return { state: put(claimed.state, chains.slice), chronicle, signals: chains.ask ? ['choice'] : [] }
  },
  pending: state => {
    const slice = campaignOf(state)
    const out: { page: string; value?: string; label: string }[] = (gameEnded(state) ? [] : activePendingSteps(slice, allFlags(state, slice))).map(p => ({
      page: 'campaign-step', value: `${p.chain}/${p.step}`, label: chainText[p.chain]?.steps[p.step]?.title ?? p.step,
    }))
    if (eventsOf(state).ended && gameEnded(state) && !slice.scoreSeen) out.push({ page: 'campaign', value: 'score', label: ui.scoreTitle })
    return out
  },
  onBattle: (state, outcome) => {
    let slice = campaignOf(state)
    slice = { ...slice, wins: slice.wins + (outcome.won ? 1 : 0), losses: slice.losses + (outcome.won ? 0 : 1) }
    const claimed = claimGoals(state, slice)
    return put(claimed.state, { ...claimed.slice, lines: [...claimed.slice.lines, ...claimed.lines] })
  },
})

/* ───────────── Páginas ───────────── */

registerPage({
  id: 'campaign',
  title: (state, value) => (value !== 'score' ? ui.title : eventsOf(state).ended && gameEnded(state) ? ui.scoreTitle : ui.scoreLive),
  prefixes: ['camp-'],
  render: (state, value) => campaignPanel(state, value, eventsOf(state).ended && gameEnded(state)),
  click: (action, value, state) => {
    if (action === 'camp-open') return { open: { page: 'campaign', value } }
    if (action === 'camp-score-close') {
      const next = put(state, { ...campaignOf(state), scoreSeen: true })
      const more = pendingDecisions(next)[0]
      return { state: next, ...(more ? { open: { page: more.page, value: more.value } } : { close: true }) }
    }
    return undefined
  },
})
// Acciones de la decisión: «chain-open» y «chain-choose».
registerPage({
  id: 'campaign-step',
  title: (_state, value) => {
    const [chain, step] = value.split('/')
    return chainText[chain]?.steps[step]?.title ?? ui.title
  },
  prefixes: ['chain-'],
  render: (state, value) => {
    const [chain, step] = value.split('/')
    const view = describeStep(state, chain, step) ?? (() => {
      const first = campaignOf(state).pending[0]
      return first ? describeStep(state, first.chain, first.step) : undefined
    })()
    if (!view) return `<p>${ui.noStep}</p><div class="map-actions"><button type="button" class="primary" data-action="camp-open" data-value="">${ui.open}</button></div>`
    const art = painted(`events/campaign-${view.chain}`, view.title) ?? eraBanner(view.era)
    return stepCard(view, art)
  },
  click: (action, value, state) => {
    if (action === 'chain-open') return { open: { page: 'campaign-step', value } }
    if (action !== 'chain-choose') return undefined
    const [chain, step, option] = value.split('/')
    const out = chooseStep(state, chain, step, option)
    if (out.error) return { toast: { message: out.error, kind: 'error' }, ...(out.label ? {} : { close: true }) }
    const more = pendingDecisions(out.state)[0]
    return { state: out.state, toast: { message: ui.chosen(chainText[chain].steps[step].title, out.label), kind: 'ok' },
      ...(more ? { open: { page: more.page, value: more.value } } : { close: true }) }
  },
})

const honourEra = (state: State) => Math.max(0, Math.min(eras.length - 1, eraAt(state.year)))
registerPage({
  id: 'honour',
  title: () => 'Gloria e influencia',
  prefixes: ['honour-'],
  render: (state, value) => {
    const kind = value === 'influence' ? 'influence' : 'glory'
    const era = honourEra(state)
    const cheapest = Math.min(...Object.values(heroById).map(h => h.glory))
    return honourPanel({
      kind, glory: state.glory, influence: state.influence, income: senateRules.incomeByEra[era] ?? 1,
      heroCost: Number.isFinite(cheapest) ? cheapest : 25, concession: rules.concessionCost, year: t.monthless(state.year),
    })
  },
  click: (action, value) => {
    if (action === 'honour-open') return { open: { page: 'honour', value } }
    if (action === 'honour-go') return { open: { page: value } }
    return undefined
  },
})
