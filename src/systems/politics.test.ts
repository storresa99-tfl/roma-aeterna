import { describe, expect, it } from 'vitest'
import './index'
import { heroById } from '../data/heroes'
import { laws } from '../data/laws'
import { startGame } from '../game/city'
import type { DiplomacyState } from '../game/diplomacy'
import type { HeroesState } from '../game/heroes'
import type { SenateState } from '../game/senate'
import type { State } from '../game/types'
import { advanceYear } from '../game/year'
import { applyBattle, initSystems, pageById, pageForAction, pendingDecisions, sliceOf, validateSystems, withSlice, type PageResult, type UiContext } from './registry'

const ui = (): UiContext => ({ view: {}, year: -753, era: 0, roll: () => 0.5 })
const node = null as unknown as HTMLElement
const click = (state: State, action: string, value: string, u = ui()): PageResult => {
  const page = pageForAction(action)!
  expect(page).toBeDefined()
  return page.click!(action, value, state, u, node)!
}
const at = (year: number, patch: Partial<State> = {}): State => initSystems({ ...startGame(1), year, systems: {}, ...patch })

describe('sistema politics', () => {
  it('una partida nueva trae los tres slices y Rómulo disponible', () => {
    const s = startGame(1)
    expect(Object.keys(s.systems)).toEqual(expect.arrayContaining(['diplomacy', 'senate', 'heroes']))
    expect(sliceOf<HeroesState>(s, 'heroes').available).toContain('romulo')
    expect(pageById('heroes')).toBeDefined()
    expect(pageById('senate')).toBeDefined()
    expect(pageById('diplomacy')).toBeDefined()
  })

  it('reclutar un héroe desde la página gasta gloria', () => {
    const cost = heroById.romulo.glory
    const s = { ...startGame(1), glory: cost + 5 }
    const out = click(s, 'hero-recruit', 'romulo')
    expect(out.state!.glory).toBe(5)
    expect(sliceOf<HeroesState>(out.state!, 'heroes').recruited.map(r => r.id)).toContain('romulo')
    // sin gloria suficiente no pasa nada y avisa
    const poor = click({ ...startGame(1), glory: 0 }, 'hero-recruit', 'romulo')
    expect(poor.state).toBeUndefined()
    expect(poor.toast?.kind).toBe('error')
  })

  it('una votación de ley desde la página gasta influencia y la registra', () => {
    const year = -450
    const law = laws.find(l => l.from <= year && !l.needs?.length)!
    const s = at(year, { influence: 100 })
    const out = click(s, 'senate-propose', `${law.id}/0`)
    expect(out.state).toBeDefined()
    expect(out.state!.influence).toBe(100 - law.cost)
    expect(sliceOf<SenateState>(out.state!, 'senate').proposed[law.id]).toBe(year)
    expect(out.toast?.message).toBeTruthy()
  })

  it('la pestaña del Senado se guarda en ui.view', () => {
    const u = ui()
    const s = startGame(1)
    click(s, 'senate-tab', 'laws', u)
    expect((u.view.senate as { tab: string }).tab).toBe('laws')
    expect(pageById('senate')!.render(s, '', u)).toContain('class="primary tab" data-action="senate-tab" data-value="laws"')
  })

  it('la influencia del Senado sigue a state.influence tras un año', () => {
    const s = { ...startGame(3), influence: 7 }
    const next = advanceYear(s)
    expect(next.influence).toBeGreaterThanOrEqual(7)
    expect(sliceOf<SenateState>(next, 'senate').influence).toBe(next.influence)
    // lo que gastan otros sistemas también cuenta
    const spent = advanceYear({ ...s, influence: 2 })
    expect(sliceOf<SenateState>(spent, 'senate').influence).toBe(spent.influence)
    expect(spent.influence).toBeLessThan(next.influence)
  })

  it('un héroe cae en batalla cuando su resultado es «dead»', () => {
    const recruited = click({ ...startGame(1), glory: 999 }, 'hero-recruit', 'romulo').state!
    const after = applyBattle(recruited, {
      kind: 'attack', region: 'latium', enemy: { strength: 10 }, result: 'disaster', won: false, general: 'romulo', generalFate: 'dead',
    })
    const heroes = sliceOf<HeroesState>(after, 'heroes')
    expect(heroes.recruited).toHaveLength(0)
    expect(heroes.dead).toContainEqual({ id: 'romulo', year: after.year, cause: 'battle' })
    // y con experiencia sube de nivel sin morir
    const xp = applyBattle(recruited, {
      kind: 'attack', region: 'latium', enemy: { strength: 10 }, result: 'victory', won: true, general: 'romulo', generalFate: 'safe', xp: 3,
    })
    expect(sliceOf<HeroesState>(xp, 'heroes').recruited[0].xp).toBe(3)
  })

  it('las partidas antiguas reciben los slices que faltan', () => {
    const old = { ...startGame(1), systems: {} }
    expect((old.systems as Record<string, unknown>).senate).toBeUndefined()
    const migrated = initSystems(old)
    expect(Object.keys(migrated.systems)).toEqual(expect.arrayContaining(['diplomacy', 'senate', 'heroes']))
    expect(sliceOf<SenateState>(migrated, 'senate').influence).toBe(old.influence)
    expect(validateSystems(migrated)).toBe(true)
  })

  it('declarar la guerra pide confirmación en dos pasos, dentro de la ficha del pueblo', () => {
    const s = startGame(1)
    const u = ui()
    click(s, 'diplo-open', 'sabines', u)
    click(s, 'diplo-more', '', u)
    expect(pageById('diplomacy')!.render(s, '', u)).toContain('data-value="sabines/ask"')
    const first = click(s, 'diplo-war', 'sabines/ask', u)
    expect(first.state).toBeUndefined()
    expect(pageById('diplomacy')!.render(s, '', u)).toContain('data-value="sabines/yes"')
    const cancelled = click(s, 'diplo-war', 'sabines/no', u)
    expect(cancelled.state).toBeUndefined()
    expect(pageById('diplomacy')!.render(s, '', u)).not.toContain('data-value="sabines/yes"')
    // el botón antiguo (diplo-act) tampoco declara la guerra directamente
    expect(click(s, 'diplo-act', 'sabines/declareWar', u).state).toBeUndefined()
    click(s, 'diplo-war', 'sabines/ask', u)
    const done = click(s, 'diplo-war', 'sabines/yes', u)
    expect(sliceOf<DiplomacyState>(done.state!, 'diplomacy').relations.sabines?.war).toBe(true)
  })

  it('la lista y la ficha enseñan insignias, «¿Por qué?» y la Fides', () => {
    const s = startGame(1)
    const u = ui()
    const list = pageById('diplomacy')!.render(s, '', u)
    expect(list).toContain('trait-badges')
    expect(list).toContain('Fides')
    click(s, 'diplo-open', 'latins', u)
    click(s, 'diplo-why', '', u)
    const sheet = pageById('diplomacy')!.render(s, '', u)
    expect(sheet).toContain('class="why"')
    expect(sheet).toContain('Carácter del pueblo')
    // una noticia abre la ficha con el valor de la página
    expect(pageById('diplomacy')!.render(s, 'sabines', ui())).toContain('data-faction="sabines"')
  })

  it('un slice de diplomacia antiguo se lee y se actualiza al pulsar', () => {
    const s = startGame(1)
    const old = { relations: { latins: { attitude: 20, war: false, lastEmbassy: -9, treaties: [{ kind: 'allianceMilitary', since: -750, until: -730 }] } }, demands: [], nextDemand: 1 }
    const state = { ...s, systems: { ...s.systems, diplomacy: old } } as unknown as State
    expect(validateSystems(state)).toBe(true)
    const out = click({ ...state, stock: { ...state.stock, coins: 500 } }, 'diplo-act', 'etruscans/embassy')
    const slice = sliceOf<DiplomacyState>(out.state!, 'diplomacy')
    expect(slice.fides).toBe(60)
    expect(slice.relations.latins!.treaties[0].kind).toBe('alliance')
  })

  it('una embajada cobra denarios del almacén', () => {
    const s = { ...startGame(1), stock: { ...startGame(1).stock, coins: 500 } }
    const out = click(s, 'diplo-act', 'latins/embassy')
    expect(out.state!.stock.coins).toBeLessThan(500)
  })

  it('una oferta de paz sale como decisión pendiente en las novedades y se acepta desde la página', () => {
    const s = startGame(1)
    const slice = sliceOf<DiplomacyState>(s, 'diplomacy')
    const year = s.journal.at(-1)?.year ?? s.year
    const withOffer = {
      ...slice,
      relations: { ...slice.relations, sabines: { ...slice.relations.sabines!, war: true } },
      offers: [{ id: 7, from: 'sabines' as const, year, deadline: year + 2, tribute: 30, hostages: false }],
      arrears: [{ id: 8, from: 'latins' as const, amount: 40, year, deadline: year + 2 }],
    }
    const state = { ...withSlice(s, 'diplomacy', withOffer), journal: s.journal.length ? s.journal : [{ year } as never] }
    const pending = pendingDecisions(state).filter(d => d.page === 'diplomacy')
    expect(pending.map(d => d.label)).toEqual(expect.arrayContaining(['Oferta de paz: Sabinos', 'Tributo impagado: Latinos']))
    expect(pageById('diplomacy')!.render(state, '', ui())).toContain('data-action="diplo-offer"')
    const out = click(state, 'diplo-offer', '7/yes')
    const next = sliceOf<DiplomacyState>(out.state!, 'diplomacy')
    expect(next.offers).toEqual([])
    expect(next.relations.sabines!.war).toBe(false)
    expect(next.relations.sabines!.treaties.some(t => t.kind === 'tributeIn')).toBe(true)
    // reclamar un impago con tirada favorable cobra los denarios
    const claimed = click({ ...state, stock: { ...state.stock, coins: 10 } }, 'diplo-arrear', '8/demand', { ...ui(), roll: () => 0.01 })
    expect(claimed.state!.stock.coins).toBeGreaterThan(10)
  })
})
