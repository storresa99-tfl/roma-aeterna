// Sistema «research» (Academia): cola de investigación, puntos anuales, modificadores y desbloqueos.
// Otros sistemas leen lo investigado con `researchDone` / `hasTech` / `unlockedIds` (no importan game/research).
import '../ui/research.css'
import { armyTechAliases, type Branch } from '../data/techs'
import { researchText } from '../data/text-research'
import { buildingLevel, hasBuilding } from '../game/city'
import type { Era, Mods } from '../game/contracts'
import {
  initResearch, researchMods, researchPoints, researchSlots, researchUnlocks, resolveResearchYear, validateResearch,
  type ResearchInputs, type ResearchState,
} from '../game/research'
import type { State } from '../game/types'
import { researchPanel, handleResearchAction, researchBranchAction } from '../ui/research-panel'
import { eraBanner } from '../ui/art'
import { gateText } from '../data/text-buildings'
import { buildNotice } from '../ui/building-gate'
import { eraIndex, registerPage, registerSystem, sliceOf, withSlice, type UiContext } from './registry'

const KEY = 'research'
const slice = (state: State) => sliceOf<ResearchState | undefined>(state, KEY) ?? initResearch()

/** Habitantes por punto de investigación extra al año (la población aporta sabios y escribas). */
export const peoplePerPoint = 150

/**
 * Puntos de investigación del año (documentado):
 *  - Los edificios `academy` / `library` suman sus niveles (1,5 y 2 puntos por nivel).
 *  - Sin Academia terminada no hay investigación: ni se puede encolar ni se acumulan puntos.
 *  - Siempre se suma 1 punto por cada 150 habitantes, además de la base de 2 puntos anuales.
 *  - Los modificadores `research` de otras tecnologías multiplican el total (en `researchPoints`).
 * Una ciudad recién fundada (300 habitantes, Foro 1) produce 5,5 puntos: la primera tecnología llega en 4-5 años.
 */
export function researchInputs(state: State): ResearchInputs {
  const academy = buildingLevel(state, 'academy')
  const library = buildingLevel(state, 'library')
  return { academy, library, bonus: state.people / peoplePerPoint }
}
export const yearlyResearchPoints = (state: State, mods: Mods = {}) =>
  hasBuilding(state, 'academy') ? researchPoints(researchInputs(state), mods) : 0

/** Ids de tecnología completados (nivel ≥ 1). */
export const researchDone = (state: State): Set<string> => new Set(Object.keys(slice(state).done))
/** ¿Está completada la tecnología? Acepta el id de la Academia o un id del ejército («military.maniple»). */
export const hasTech = (state: State, id: string) => {
  const real = armyTechAliases[id] ?? id
  return (slice(state).done[real] ?? 0) >= 1
}
/** Nivel alcanzado (0 si no investigada). */
export const techLevel = (state: State, id: string) => slice(state).done[armyTechAliases[id] ?? id] ?? 0
/** Ids desbloqueados por la investigación: edificios, tropas, tácticas y leyes. */
export const researchUnlocked = (state: State) => researchUnlocks(slice(state))
/** Ids de ejército («military.maniple»…) ya concedidos; se pasa a `unlocked` del combate. */
export const armyUnlockedIds = (state: State) =>
  Object.entries(armyTechAliases).filter(([, real]) => hasTech(state, real)).map(([id]) => id)

registerSystem({
  key: KEY,
  order: 70,
  init: () => initResearch(),
  validate: value => validateResearch(value),
  mods: state => researchMods(slice(state)),
  year: (state, ctx) => {
    const current = slice(state)
    const points = hasBuilding(state, 'academy') ? researchPoints(researchInputs(state), ctx.mods) : 0
    const out = resolveResearchYear(ctx, current, points, researchSlots(researchInputs(state).library))
    let next = withSlice(state, KEY, out.slice)
    if (out.stock) {
      const stock = { ...next.stock }
      for (const [k, v] of Object.entries(out.stock) as [keyof typeof stock, number][]) stock[k] = Math.max(0, stock[k] + v)
      next = { ...next, stock }
    }
    return { state: next, chronicle: out.chronicle, signals: out.signals }
  },
})

const branchOf = (ui: UiContext): Branch => (ui.view['research-branch'] as Branch | undefined) ?? 'military'
const infoFor = (state: State, ui: UiContext, mods: Mods) => ({
  era: eraIndex(state.year) as Era, year: state.year, ...researchInputs(state), mods, branch: branchOf(ui),
})

registerPage({
  id: 'academy',
  prefixes: ['research-'],
  title: () => researchText.title,
  render: (state, _value, ui) => {
    const era = eraIndex(state.year)
    const lock = hasBuilding(state, 'academy') ? '' : buildNotice('academy', gateText.noAcademy, 'Construir la Academia')
    return `<div class="academy-banner">${eraBanner(era as Era)}</div>${lock}${researchPanel(slice(state), infoFor(state, ui, researchMods(slice(state))))}`
  },
  click: (action, value, state, ui) => {
    const branch = researchBranchAction(action, value)
    if (branch) { ui.view['research-branch'] = branch; return {} }
    if (!hasBuilding(state, 'academy')) return { toast: { message: gateText.noAcademy, kind: 'error' } }
    const current = slice(state)
    const next = handleResearchAction(action, value, current, infoFor(state, ui, researchMods(current)))
    if (!next) return { toast: { message: researchText.errors.requires, kind: 'error' } }
    return { state: withSlice(state, KEY, next) }
  },
})
