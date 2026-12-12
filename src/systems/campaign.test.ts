import { describe, expect, it } from 'vitest'
import './index'
import { chains, goals } from '../data/campaign'
import { historicEvents } from '../data/events'
import { chainText, goalText } from '../data/text-campaign'
import { startGame } from '../game/city'
import { campaignOf, campaignScore, claimGoals, chainStarts, goalViews, openGoals } from '../game/campaign'
import { decode, encode } from '../game/save'
import type { State } from '../game/types'
import { advanceYear } from '../game/year'
import { applyBattle, pageById, pageForAction, pendingDecisions, validateSystems, withSlice, type UiContext } from './registry'
import { chooseStep, describeStep } from './campaign'
import { endFacts, eventsOf, worldOf } from './world'
import { reportsOf, setRead, syncReports, unreadCount, filterReports, REPORTS_MAX, reportKindOf } from './reports'

const ui = (): UiContext => ({ view: {}, year: -753, era: 0, roll: () => 0.5 })
/** Partida en un año dado, con los esdeveniments al margen para que no estorben las cadenas. */
function at(year: number, flags: string[] = [], seed = 3): State {
  const state = startGame(seed)
  const events = eventsOf(state)
  return withSlice({ ...state, year }, 'events', { ...events, flags, cooldown: 99, done: historicEvents.map(e => e.id) })
}
const own = (state: State, ...ids: string[]) => {
  const world = worldOf(state)
  const regions = { ...world.regions }
  for (const id of ids) regions[id as keyof typeof regions] = { ...regions[id as keyof typeof regions], owner: 'rome' }
  return withSlice(state, 'world', { ...world, regions })
}

describe('datos de la campaña', () => {
  it('cada hito y cada paso tiene texto, y cada época tiene entre 3 y 5 hitos', () => {
    for (const g of goals) expect(goalText[g.id], g.id).toBeDefined()
    for (let era = 0; era < 7; era++) {
      const n = goals.filter(g => g.era === era).length
      expect(n, `época ${era}`).toBeGreaterThanOrEqual(3)
      expect(n).toBeLessThanOrEqual(5)
    }
    for (const chain of chains) {
      expect(chain.entry.every(id => chain.steps.some(s => s.id === id))).toBe(true)
      for (const step of chain.steps) {
        const copy = chainText[chain.id].steps[step.id]
        expect(copy, `${chain.id}/${step.id}`).toBeDefined()
        for (const o of step.options) {
          expect(copy.options[o.id], `${chain.id}/${step.id}/${o.id}`).toBeDefined()
          if (o.next) expect(chain.steps.some(s => s.id === o.next)).toBe(true)
        }
        // Siempre hay una salida sin coste en el almacén (nunca se bloquea la partida).
        expect(step.options.some(o => !Object.values(o.effects.stock ?? {}).some(n => n < 0))).toBe(true)
      }
    }
  })
})

describe('sistema campaign', () => {
  it('una partida nueva tiene sus slices y las páginas registradas; un guardado antiguo se completa', () => {
    const state = startGame(1)
    expect(campaignOf(state).claimed).toEqual({})
    expect(reportsOf(state).items).toEqual([])
    expect(validateSystems(state)).toBe(true)
    for (const page of ['campaign', 'campaign-step', 'honour', 'reports']) expect(pageById(page), page).toBeDefined()
    // Ninguna otra página se queda con sus acciones (p. ej. «campaign-» es del ejército).
    for (const [action, page] of [['camp-open', 'campaign'], ['camp-score-close', 'campaign'], ['chain-open', 'campaign-step'], ['chain-choose', 'campaign-step'], ['honour-open', 'honour'], ['reports-view', 'reports'], ['reports-list', 'reports']])
      expect(pageForAction(action)?.id, action).toBe(page)
    const old = decode(encode({ ...state, systems: Object.fromEntries(Object.entries(state.systems).filter(([k]) => k !== 'campaign' && k !== 'reports')) }))
    expect(campaignOf(old).eras).toEqual([])
    expect(old.systems.campaign).toBeDefined()
    expect(old.systems.reports).toBeDefined()
  })

  it('cobra los hitos cumplidos con su recompensa y lo anota en el diario', () => {
    let state = at(-700)
    state = { ...state, buildings: [...state.buildings, ...state.buildings.slice(0, 5).map((b, i) => ({ ...b, id: 100 + i }))] }
    state = own(state, 'latium', 'sabina')
    expect(goalViews(state).find(g => g.def.id === 'found-city')!.ready).toBe(true)
    const before = { glory: state.glory, influence: state.influence }
    const next = advanceYear(state)
    const slice = campaignOf(next)
    expect(Object.keys(slice.claimed)).toEqual(expect.arrayContaining(['found-city', 'unify-latium']))
    expect(next.glory).toBeGreaterThan(before.glory)
    expect(next.influence).toBeGreaterThan(before.influence)
    expect(next.journal.at(-1)!.news!.some(n => n.title.startsWith('Hito cumplido: Funda la ciudad'))).toBe(true)
    expect(claimGoals(next, slice).lines).toEqual([])
    // No se cobra dos veces.
    expect(advanceYear(next).glory).toBeLessThanOrEqual(next.glory + 1)
  })

  it('al cerrar una época guarda su foto y la puntuación suma por época', () => {
    const state = at(-510)
    const next = advanceYear(state)
    expect(next.year).toBe(-509)
    expect(campaignOf(next).eras.map(s => s.era)).toEqual([0])
    const score = campaignScore(next)
    expect(score.lines.map(l => l.era)).toEqual([0, 1])
    expect(score.total.total).toBe(score.lines.reduce((n, l) => n + l.score.total, 0))
    expect(score.goalsTotal).toBe(goals.length)
  })

  it('los hitos de épocas pasadas siguen abiertos y los más avanzados salen primero', () => {
    const state = own(at(-300), 'latium')
    const open = openGoals(state)
    expect(open.some(g => g.def.era === 0)).toBe(true)
    expect(open[0].def.era).toBe(1)
  })
})

describe('cadenas de transición', () => {
  it('la caída de la monarquía es una cadena de tres decisiones reales', () => {
    let state = at(-509, ['republic'])
    expect(chainStarts(campaignOf(state), -509, new Set(['republic'])).map(s => s.chain.id)).toEqual(['fall-of-monarchy'])
    state = advanceYear(state)
    const decision = pendingDecisions(state).find(d => d.page === 'campaign-step')
    expect(decision).toMatchObject({ value: 'fall-of-monarchy/consuls' })
    expect(state.journal.at(-1)!.stops.some(s => s.kind === 'choice')).toBe(true)
    // No se elige una opción que no existe ni se puede responder dos veces.
    expect(chooseStep(state, 'fall-of-monarchy', 'consuls', 'nope').error).toBeDefined()
    const view = describeStep(state, 'fall-of-monarchy', 'consuls')!
    expect(view.options.map(o => o.id)).toEqual(['two-consuls', 'dictator'])
    expect(view.index).toBe(1)
    const before = { influence: state.influence, glory: state.glory }
    const out = chooseStep(state, 'fall-of-monarchy', 'consuls', 'two-consuls')
    expect(out.error).toBeUndefined()
    state = out.state
    expect(state.influence).toBe(before.influence + 2)
    expect(state.glory).toBe(before.glory + 3)
    expect(campaignOf(state).flags).toContain('consulate')
    expect(reportsOf(state).items[0]).toMatchObject({ kind: 'campaign', title: expect.stringContaining('Los primeros cónsules') })
    expect(eventsOf(state).flags).toContain('consulate')
    expect(campaignOf(state).chains['fall-of-monarchy']).toMatchObject({ state: 'running', step: 'porsena' })
    expect(pendingDecisions(state).some(d => d.page === 'campaign-step')).toBe(false)
    expect(chooseStep(state, 'fall-of-monarchy', 'consuls', 'two-consuls').error).toBeDefined()
    // Segundo paso, un año después; tercero y cuarto con sus esperas.
    state = advanceYear(state)
    expect(pendingDecisions(state).some(d => d.value === 'fall-of-monarchy/porsena')).toBe(true)
    state = chooseStep(state, 'fall-of-monarchy', 'porsena', 'bridge').state
    expect(campaignOf(state).flags).toContain('bridge-held')
    expect(campaignOf(state).log.map(l => l.option)).toEqual(['two-consuls', 'bridge'])
    let guard = 0
    while (!pendingDecisions(state).some(d => d.value === 'fall-of-monarchy/latin-league') && guard++ < 20) state = advanceYear(state)
    expect(state.year).toBeGreaterThanOrEqual(-496)
    state = chooseStep(state, 'fall-of-monarchy', 'latin-league', 'treaty').state
    expect(campaignOf(state).chains['fall-of-monarchy'].state).toBe('done')
    expect(campaignOf(state).flags).toContain('latin-treaty')
  })

  it('si el rey se queda, el primer paso es otro y la reforma abre la República', () => {
    const state = advanceYear(at(-509, ['monarchy-kept']))
    expect(pendingDecisions(state).find(d => d.page === 'campaign-step')!.value).toBe('fall-of-monarchy/king-holds')
    const next = chooseStep(state, 'fall-of-monarchy', 'king-holds', 'reform').state
    expect(eventsOf(next).flags).toContain('republic')
    expect(goalViews(next).find(g => g.def.id === 'expel-kings')!.ready).toBe(true)
  })

  it('las cadenas de época posteriores arrancan en su año', () => {
    for (const [id, year] of [['civil-wars', -88], ['principate', -27], ['crisis', 235], ['dominate', 284]] as const) {
      const state = advanceYear(at(year))
      expect(pendingDecisions(state).some(d => d.page === 'campaign-step' && d.value!.startsWith(id)), id).toBe(true)
    }
  })

  it('una decisión que no se puede pagar no se aplica', () => {
    let state = advanceYear(at(284))
    state = chooseStep(state, 'dominate', 'diocletian', 'keep-principate').state
    state = { ...state, stock: { ...state.stock, coins: 0 }, year: 324 }
    const slice = campaignOf(state)
    const pending = [{ chain: 'dominate', step: 'constantine', year: 324 }]
    const stale = withSlice(state, 'campaign', { ...slice, pending, chains: { ...slice.chains, dominate: { state: 'done', due: 324 } } })
    expect(pendingDecisions(stale).every(d => d.value !== 'dominate/constantine')).toBe(true)
    state = withSlice(state, 'campaign', { ...slice, pending,
      chains: { ...slice.chains, dominate: { state: 'running', step: 'constantine', due: 324 } } })
    const out = chooseStep(state, 'dominate', 'constantine', 'reunify')
    expect(out.error).toBeDefined()
    expect(chooseStep(state, 'dominate', 'constantine', 'divide').error).toBeUndefined()
  })
})

describe('páginas de la campaña', () => {
  it('pintan hitos, puntuación, decisión y gloria sin romperse', () => {
    const state = advanceYear(at(-509, ['republic']))
    const view = ui()
    expect(pageById('campaign')!.render(state, '', view)).toContain('Transición de época')
    expect(pageById('campaign')!.render(state, 'era:0', view)).toContain('Funda la ciudad')
    expect(pageById('campaign')!.render(state, 'score', view)).toContain('Por época')
    expect(pageById('campaign-step')!.render(state, 'fall-of-monarchy/consuls', view)).toContain('Los primeros cónsules')
    expect(pageById('honour')!.render(state, 'influence', view)).toContain('Cómo se gana')
    expect(pageById('honour')!.render(state, 'glory', view)).toContain('Cómo se gasta')
    const chosen = pageForAction('chain-choose')!.click!('chain-choose', 'fall-of-monarchy/consuls/two-consuls', state, view, {} as HTMLElement)!
    expect(chosen.state).toBeDefined()
    expect(chosen.toast?.kind).toBe('ok')
  })
})

describe('final de la campaña', () => {
  it('tras el epílogo sale la puntuación por épocas y los hitos cobrados cuentan en la puntuación de la partida', () => {
    let state = advanceYear(at(475))
    state = { ...state, year: 476, journal: [{ ...state.journal[0], year: 476 }] }
    expect(pendingDecisions(state)[0]).toMatchObject({ page: 'ending' })
    expect(pendingDecisions(state).some(p => p.page === 'campaign')).toBe(false)
    const closed = pageForAction('ending-close')!.click!('ending-close', '', state, ui(), {} as HTMLElement)!
    const next = closed.state!
    expect(pendingDecisions(next)[0]).toMatchObject({ page: 'campaign', value: 'score' })
    expect(pageById('campaign')!.title(next, 'score')).toBe('Fin de la campaña')
    expect(pageById('campaign')!.render(next, 'score', ui())).toContain('camp-score-close')
    const done = pageForAction('camp-score-close')!.click!('camp-score-close', '', next, ui(), {} as HTMLElement)!
    expect(campaignOf(done.state!).scoreSeen).toBe(true)
    expect(pendingDecisions(done.state!).some(p => p.page === 'campaign')).toBe(false)
    // La puntuación de la partida cuenta los hitos cobrados.
    const withGoals = withSlice(state, 'campaign', { ...campaignOf(state), claimed: { ...campaignOf(state).claimed, 'found-city': -700, 'unify-latium': -690 } })
    expect(endFacts(withGoals).score - endFacts(state).score).toBe(300)
  })
})

describe('informes', () => {
  it('copian las noticias del diario una sola vez y se pueden marcar como leídos', () => {
    let state = startGame(2)
    for (let i = 0; i < 15 && !reportsOf(state).items.length; i++) state = syncReports(advanceYear(state))
    const first = reportsOf(state)
    expect(first.items.length).toBeGreaterThan(0)
    expect(first.items.every(r => !r.read)).toBe(true)
    expect(syncReports(state)).toBe(state)
    expect(unreadCount(state)).toBe(first.items.length)
    state = setRead(state, [first.items[0].id], true)
    expect(unreadCount(state)).toBe(first.items.length - 1)
    expect(filterReports(reportsOf(state).items, 'unread')).toHaveLength(first.items.length - 1)
    state = setRead(state, 'all', true)
    expect(unreadCount(state)).toBe(0)
    state = setRead(state, [first.items[0].id], false)
    expect(unreadCount(state)).toBe(1)
  })

  it('guarda los últimos cien', () => {
    let state = startGame(4)
    for (let i = 0; i < 40; i++) {
      state = { ...state, journal: [...state.journal, { ...advanceYear(startGame(4)).journal[0], year: -753 + i, news: Array.from({ length: 4 }, (_, n) => ({ kind: 'event' as const, icon: 'scroll', tone: 'neutral' as const, title: `Suceso ${i}-${n}` })) }] }
      state = syncReports(state)
    }
    const items = reportsOf(state).items
    expect(items).toHaveLength(REPORTS_MAX)
    expect(items.slice(0, 4).map(r => r.title)).toEqual(['Suceso 39-0', 'Suceso 39-1', 'Suceso 39-2', 'Suceso 39-3'])
    expect(new Set(items.map(r => r.id)).size).toBe(REPORTS_MAX)
  })

  it('una batalla deja un informe con bajas y botín, y su línea del diario no se repite', () => {
    const state = startGame(6)
    const outcome = {
      kind: 'attack' as const, region: 'latium' as const, enemy: { faction: 'latins' as const, strength: 40, name: 'Latinos' },
      result: 'victory' as const, won: true, general: 'Camilo', generalFate: 'wounded' as const, loot: { coins: 30, wheat: 20 },
      details: { tactic: 'testudo', playerForce: 55, enemyForce: 40, ownLossPct: 12, enemyLossPct: 60, playerLosses: { curiaWarrior: 6 }, enemyLosses: { x: 20 } },
    }
    const after = applyBattle(state, outcome)
    const report = reportsOf(after).items[0]
    expect(report).toMatchObject({ kind: 'battle', tone: 'good', title: 'Victoria en Lacio', read: false })
    expect(report.battle!.playerLosses).toEqual({ curiaWarrior: 6 })
    expect(report.battle!.loot).toEqual({ coins: 30, wheat: 20 })
    const html = pageById('reports')!.render(after, `r:${report.id}`, ui())
    expect(html).toContain('Tus bajas · 12 %')
    expect(html).toContain('Camilo')
    expect(pageForAction('reports-view')!.click!('reports-view', String(report.id), after, ui(), {} as HTMLElement)!.state).toBeDefined()
    // La línea del diario del mismo año sobre esa región se descarta.
    const withLine = { ...after, journal: [{ ...advanceYear(startGame(6)).journal[0], year: after.year, news: [
      { kind: 'battle' as const, icon: 'sword', tone: 'good' as const, title: 'Victoria en Lacio. Botín ingresado: 30 denarios.' },
      { kind: 'trade' as const, icon: 'trade', tone: 'neutral' as const, title: 'Llega una caravana' }] }] }
    const synced = reportsOf(syncReports(withLine)).items
    expect(synced.filter(r => r.kind === 'battle')).toHaveLength(1)
    expect(synced.some(r => r.title === 'Llega una caravana')).toBe(true)
  })

  it('cada tipo de noticia cae en un filtro y las pantallas se pintan', () => {
    expect(reportKindOf('construction')).toBe('build')
    expect(reportKindOf('soon')).toBeUndefined()
    expect(reportKindOf('senate')).toBe('event')
    let state = startGame(2)
    for (let i = 0; i < 15 && !reportsOf(state).items.length; i++) state = syncReports(advanceYear(state))
    const html = pageById('reports')!.render(state, '', ui())
    expect(html).toContain('report-row')
    expect(html).toContain('Marcar todo como leído')
    expect(pageById('reports')!.render(startGame(1), '', ui())).toContain('Aún no hay informes')
  })
})
