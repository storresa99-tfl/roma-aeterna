import { describe, expect, it } from 'vitest'
import '../systems'
import { requiredIds as tacticIds } from '../data/tactics'
import { armyTechAliases, techs } from '../data/techs'
import { requiredIds as unitIds } from '../data/units'
import { startGame } from '../game/city'
import { withBuildings } from '../game/test-state'
import { advanceYear } from '../game/year'
import { initSystems, pageById, pageForAction, sliceOf, validateSystems, type UiContext } from './registry'
import { armyUnlockedIds, hasTech, researchDone, researchInputs, yearlyResearchPoints } from './research'
import type { ResearchState } from '../game/research'
import type { State } from '../game/types'

const node = {} as HTMLElement
const ui = (): UiContext => ({ view: {}, year: -753, era: 0, roll: () => 0.5 })
const research = (s: State) => sliceOf<ResearchState>(s, 'research')
const queue = (s: State, id: string) => {
  const page = pageForAction('research-queue')!
  const result = page.click!('research-queue', id, s, ui(), node)
  return result?.state ?? s
}

describe('sistema de investigación', () => {
  it('una partida nueva tiene su porción de investigación', () => {
    const state = startGame(1)
    expect(research(state)).toEqual({ done: {}, queue: [], progress: {} })
    expect(validateSystems(state)).toBe(true)
    expect(pageById('academy')).toBeDefined()
    expect(pageById('academy')!.render(state, '', ui())).toContain('research')
  })

  it('las partidas antiguas reciben la porción con initSystems', () => {
    const old: State = { ...startGame(1), systems: {} }
    expect(old.systems.research).toBeUndefined()
    expect(research(initSystems(old))).toEqual({ done: {}, queue: [], progress: {} })
  })

  it('calcula los puntos con la Academia y la población; sin Academia no hay investigación', () => {
    expect(researchInputs(startGame(1)).academy).toBe(0)
    expect(yearlyResearchPoints(startGame(1))).toBe(0)
    const state = withBuildings(startGame(1), 'academy')
    expect(researchInputs(state).academy).toBe(1)
    expect(yearlyResearchPoints(state)).toBeCloseTo(2 + 1.5 + 300 / 150, 5)
  })

  it('sin Academia no se puede poner nada en cola', () => {
    const state = queue(startGame(1), 'ploughing')
    expect(research(state).queue).toEqual([])
    const result = pageForAction('research-queue')!.click!('research-queue', 'ploughing', startGame(1), ui(), node)
    expect(result?.toast?.kind).toBe('error')
  })

  it('poner en cola desde la página funciona y rechaza lo no disponible', () => {
    const state = queue(withBuildings(startGame(1), 'academy'), 'ploughing')
    expect(research(state).queue).toEqual(['ploughing'])
    const again = pageForAction('research-queue')!.click!('research-queue', 'marianReforms', state, ui(), node)
    expect(again?.state).toBeUndefined()
    expect(again?.toast?.kind).toBe('error')
    const off = pageForAction('research-dequeue')!.click!('research-dequeue', 'ploughing', state, ui(), node)
    expect(research(off!.state!).queue).toEqual([])
  })

  it('al avanzar años completa una tecnología y aplica sus modificadores', () => {
    let state = queue(withBuildings(startGame(1), 'academy'), 'ploughing')
    for (let i = 0; i < 12 && !research(state).done.ploughing; i++) state = advanceYear(state)
    expect(research(state).done.ploughing).toBe(1)
    expect(hasTech(state, 'ploughing')).toBe(true)
    expect(researchDone(state).has('ploughing')).toBe(true)
    expect(state.year).toBeLessThan(-753 + 8)
  })

  it('el ejército y la Academia comparten ids: todo lo que pide el ejército existe', () => {
    const wanted = [...unitIds.techs, ...tacticIds].filter(id => !id.startsWith('talent.'))
    for (const id of wanted) expect(armyTechAliases[id], id).toBeDefined()
    for (const real of Object.values(armyTechAliases)) expect(techs[real], real).toBeDefined()
  })

  it('hasTech y armyUnlockedIds traducen los ids del ejército', () => {
    const base = startGame(1)
    const state = { ...base, systems: { ...base.systems, research: { done: { manipularLegion: 1, serviusPhalanx: 1 }, queue: [], progress: {} } } }
    expect(hasTech(state, 'military.maniple')).toBe(true)
    expect(hasTech(state, 'siege.ram')).toBe(false)
    expect(armyUnlockedIds(state)).toContain('military.maniple')
  })
})
