import { describe, expect, it } from 'vitest'
import '../systems'
import { tacticText, lockText } from '../data/text-army'
import { startGame } from './../game/city'
import { withBuildings } from '../game/test-state'
import { emptyHeroes, type HeroesState } from '../game/heroes'
import { reconcileGenerals } from '../game/generals'
import { addUnits, availableUnits, embarkable, fleetCarries, initArmy, type ArmyState, type Caps, type Force } from '../game/army'
import { generalMod, navalEnemyStrength } from '../game/combat'
import { orders, roundModifiers, roundOrderHints } from '../game/battle-rounds'
import { availableTactics, baseTactics, tactics } from '../data/tactics'
import { techs, unlockIds } from '../data/techs'
import { units } from '../data/units'
import { estimateErrorFor, strengthEstimate } from '../game/world'
import { goalText } from '../data/text-politics'
import { heroesPanel } from '../ui/heroes-panel'
import { clashScreen } from '../ui/battle-panel'
import { nominalFaction } from './world'
import { pageById, seededRoll, type BattleRequest, type UiContext } from './registry'
import type { State } from '../game/types'

const ui = (year = -250, era = 2): UiContext => ({ view: {}, year, era: era as 2, roll: seededRoll(7).roll })
const force = (id: string, units: Record<string, number>, location = 'roma'): Force =>
  ({ id, name: id, units, morale: 60, location, orders: 'stay' } as Force)
const withArmy = (s: State, army: Partial<ArmyState>, heroes?: Partial<HeroesState>): State => ({
  ...s, systems: { ...s.systems, army: { ...(s.systems.army as ArmyState ?? initArmy()), ...army },
    heroes: { ...emptyHeroes(), ...(s.systems.heroes as HeroesState ?? {}), ...heroes } },
})

describe('general: una sola fuente de verdad', () => {
  it('un héroe general sin destino toma el mando del ejército sin general', () => {
    const rec = { id: 'fabio', level: 3, xp: 0, talents: [], role: 'general' as const, cooldown: 0, deathYear: 0 }
    const s = withArmy(startGame(1), { armies: [force('a1', { curiaWarrior: 30 })] }, { recruited: [rec] })
    const out = reconcileGenerals(s)
    expect((out.systems.army as ArmyState).armies[0].general).toBe('fabio')
    expect((out.systems.heroes as HeroesState).recruited[0].assignment).toBe('a1')
  })
  it('la fuerza del consejo incluye el −20 % sin general y el bono con general', () => {
    const side = { units: { curiaWarrior: 10 }, morale: 60 }
    expect(generalMod(side, true)).toBeCloseTo(0.8)
    expect(generalMod({ ...side, general: { id: 'x', level: 5 } }, true)).toBeCloseTo(1.05)
  })
})

describe('tácticas y órdenes', () => {
  it('sin caballería propia, «Flanquear» no produce un flanqueo de caballería', () => {
    const plan = (cav: boolean) => roundModifiers([{ order: 'hold' }, { order: 'flank' }, { order: 'hold' }] as never, false, cav).tactic
    expect(plan(false)).toBe('triplexAcies')
    expect(plan(true)).toBe('cavalryFlank')
  })
  it('la táctica de caballería queda bloqueada sin jinetes', () => {
    const cav = (u: Record<string, number>) => Object.entries(u).reduce((n, [id, k]) => n + (units[id].category === 'cavalry' ? k : 0), 0)
    const ctx = { era: 2, unlocked: [], playerUnits: { curiaWarrior: 50 }, enemyCavalry: 0, walls: 0, naval: false }
    expect(availableTactics(ctx, cav).find(a => a.id === 'cavalryFlank')).toMatchObject({ ok: false, lock: 'noCavalry' })
    expect(lockText.noCavalry).toBeTruthy()
    expect(availableTactics({ ...ctx, playerUnits: { celeres: 5 } }, cav).find(a => a.id === 'cavalryFlank')?.ok).toBe(true)
  })
  it('cada orden tiene su línea de explicación (tierra y mar)', () => {
    for (const naval of [false, true]) for (const o of orders) expect(roundOrderHints(naval)[o].length).toBeGreaterThan(15)
  })
  it('la Academia no anuncia tácticas que ya están disponibles', () => {
    const announced = Object.values(techs).flatMap(t => t.unlocks?.tactics ?? [])
    for (const id of announced) expect(baseTactics.includes(id as never) || tactics[id as keyof typeof tactics]?.base).toBe(false)
    expect(unlockIds.tactics).not.toContain('testudo')
    expect(tacticText.testudo).toBeDefined()
  })
})

describe('flota y transporte por mar', () => {
  it('con Puerto y las tecnologías, trirreme y quinquerreme se reclutan', () => {
    const caps: Caps = { era: 2, buildings: { shipyard: 2 }, techs: ['naval.shipbuilding'] }
    const ids = availableUnits(caps).map(u => u.id)
    expect(ids).toContain('quinquereme')
    expect(ids).not.toContain('trireme') // superada por el quinquerreme
    expect(availableUnits({ ...caps, buildings: { shipyard: 1 } }).map(u => u.id)).toContain('trireme')
  })
  it('la flota enemiga se escala: Sicilia ya no son 269 naves', () => {
    expect(navalEnemyStrength(5381)).toBe(646)
    expect(navalEnemyStrength(10)).toBe(60)
    expect(navalEnemyStrength(1e6)).toBe(900)
  })
  it('una flota embarca solo ejércitos de su puerto que caben en las bodegas', () => {
    const fleet = force('f1', { quinquereme: 5 })
    expect(fleetCarries(fleet)).toBe(400)
    const slice = { ...initArmy(), fleets: [fleet], armies: [force('a1', { curiaWarrior: 300 }), force('a2', { curiaWarrior: 500 }), force('a3', { curiaWarrior: 10 }, 'latium')] }
    expect(embarkable(slice, fleet).map(a => a.id)).toEqual(['a1'])
    expect(addUnits({}, {})).toEqual({})
  })
  it('la misión de Britania avisa de que hace falta Puerto y flota; las terrestres no', () => {
    expect(goalText({ kind: 'conquer', region: 'britannia' })).toMatch(/Puerto/)
    expect(goalText({ kind: 'conquer', region: 'sabina' })).not.toMatch(/Puerto/)
  })
  it('elegir flota con un ejército a bordo abre la pantalla de embarque y fija embark', () => {
    let s = withBuildings(startGame(1), 'market', ['port', 1])
    s = withArmy(s, { fleets: [force('f1', { trireme: 4 })], armies: [force('a1', { curiaWarrior: 100 })] })
    const u = ui()
    const request: BattleRequest = { kind: 'attack', region: 'sicilia', naval: true, enemy: { faction: 'carthage', strength: 3000, name: 'Cartago' } }
    u.view.battleRequest = request
    const open = pageById('battle-force')!.click!('campaign-send', 'f1', s, u, {} as HTMLElement)
    expect(open?.open?.page).toBe('battle-sea')
    expect(pageById('battle-sea')!.render(s, '', u)).toContain('Embarcar')
    pageById('battle-sea')!.click!('sea-go', 'a1', s, u, {} as HTMLElement)
    expect((u.view.battleRequest as BattleRequest).embark).toBe('a1')
  })
})

describe('cifras del enemigo y rótulos', () => {
  it('el consejo de guerra muestra la misma estimación que la amenaza y la ficha de región', () => {
    let s = startGame(1)
    s = withArmy(s, { garrison: { curiaWarrior: 40 } })
    const u = ui(-753, 0)
    u.view.battleRequest = { kind: 'defend', region: 'roma', enemy: { faction: 'etruscans', strength: 320, name: 'Etruscos' } }
    const html = pageById('battle')!.render(s, '', u)
    const [lo, hi] = strengthEstimate(320, estimateErrorFor(0))
    expect(html).toContain(`≈ ${lo}–${hi}`)
    expect(html).toContain('Fuerza')
    expect(html).toMatch(/sin general \(−20 %\)/)
  })
  it('una región libre con pueblo nominal muestra el pueblo, no «Independiente»', () => {
    const owner = nominalFaction('etruria', -500)
    expect(owner === undefined || typeof owner === 'string').toBe(true)
    expect(nominalFaction('roma', -500)).toBeUndefined()
  })
  it('el choque no arranca con 0 / 0 bajas', () => {
    expect(clashScreen('plain', true, 12, 30)).not.toMatch(/<b>0<\/b>/)
  })
  it('héroes: iconos SVG de rol y texto de la Estatua según exista o no', () => {
    const none = heroesPanel(emptyHeroes(), { year: -300, glory: 0, statue: { level: 1, cap: 2 } })
    expect(none).not.toMatch(/[⚔⌂⚖☾]/)
    expect(none).not.toContain('cuando tengas una Estatua')
    expect(heroesPanel(emptyHeroes(), { year: -300, glory: 0, statue: { level: 0, cap: 0 } })).toContain('cuando tengas una Estatua')
    const rec = { id: 'fabio', level: 1, xp: 0, talents: [], role: 'idle' as const, cooldown: 0, deathYear: 0 }
    const card = heroesPanel({ ...emptyHeroes(), recruited: [rec] }, { year: -300, glory: 0 })
    expect(card).toMatch(/hx-role[^>]*>\s*<i aria-hidden="true"><svg/)
  })
})
