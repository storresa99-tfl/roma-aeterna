import { describe, expect, it } from 'vitest'
import '../systems'
import { journalNews, newsOf, newsPanel } from '../ui/news'
import { chronicleNews, normalizeNews, sortNews, yearNews } from './news'
import { dispatch, startGame } from './city'
import type { ArmyState } from './army'
import type { State } from './types'
import { advanceYear } from './year'
import { withSlice } from '../systems/registry'

const titles = (s: State) => s.journal.at(-1)!.news!.map(n => n.title)

describe('novedades del año', () => {
  it('una obra terminada genera una noticia con enlace al edificio', () => {
    let s = startGame(3)
    s = dispatch(s, { kind: 'build', building: 'quarry' })
    for (let i = 0; i < 8 && !s.journal.at(-1)?.news?.some(n => n.kind === 'construction'); i++) s = advanceYear(s)
    const item = s.journal.at(-1)!.news!.find(n => n.kind === 'construction')!
    expect(item.title).toContain('Obra terminada')
    expect(item.tone).toBe('good')
    expect(item.action).toMatchObject({ page: 'building' })
  })

  it('una unidad reclutada que termina el entrenamiento sale en las novedades', () => {
    let s = startGame(4)
    const army = s.systems.army as ArmyState
    s = withSlice(s, 'army', { ...army, queue: [{ unit: 'curiaWarrior', count: 5, years: 1 }] })
    s = advanceYear(s)
    const item = s.journal.at(-1)!.news!.find(n => n.kind === 'unit')
    expect(item).toBeDefined()
    expect(item!.action).toEqual({ page: 'army' })
  })

  it('las obras que acaban el año que viene se avisan como «pronto»', () => {
    let s = startGame(5)
    const b = s.buildings.find(x => x.kind !== 'forum')!
    s = { ...s, works: [{ building: b.id, target: b.level + 1, years: 2 }] }
    s = advanceYear(s)
    expect(s.journal.at(-1)!.news!.find(n => n.kind === 'soon')).toMatchObject({ action: { page: 'building', value: String(b.id) } })
  })

  it('las noticias importantes van antes que las de rutina', () => {
    const list = sortNews([
      { kind: 'soon', icon: 'hourglass', tone: 'neutral', title: 'a' },
      { kind: 'construction', icon: 'build', tone: 'good', title: 'b' },
      { kind: 'hunger', icon: 'wheat', tone: 'bad', title: 'c' },
      { kind: 'enemy', icon: 'sword', tone: 'bad', title: 'd' },
    ])
    expect(list.map(n => n.title)).toEqual(['d', 'c', 'b', 'a'])
  })

  it('el hambre y el almacén lleno aparecen como avisos', () => {
    const wasted = { wheat: 0, wood: 12, stone: 0, iron: 0, coins: 0 }
    const out = yearNews({
      finished: [], soon: [], stops: [{ kind: 'full', resource: 'wood' }], unlocked: [], population: -9, populationAfter: 180, housing: 300,
      foodDeficit: true, unmetWheat: 20, wasted, happinessAfter: 30, plebs: 25,
    })
    expect(out.map(n => n.kind)).toEqual(expect.arrayContaining(['hunger', 'storage', 'population', 'happiness']))
  })

  it('las líneas de crónica se convierten según el sistema', () => {
    expect(chronicleNews('research', { text: 'Terminada', tone: 'good' })).toMatchObject({ kind: 'research', action: { page: 'academy' } })
    expect(chronicleNews('events', { text: 'Gran incendio. Arde el Foro.', tone: 'bad' })).toMatchObject({ title: 'Gran incendio', detail: 'Arde el Foro.' })
  })

  it('lectura indulgente: partidas antiguas sin noticias y datos raros', () => {
    expect(normalizeNews(undefined)).toEqual([])
    expect(normalizeNews([{ nope: 1 }, { kind: 'xx', title: 'Algo', icon: 3, tone: 'rojo' }])).toEqual([{ kind: 'event', icon: 'journal', tone: 'neutral', title: 'Algo' }])
    const old = { ...startGame(1), journal: [] }
    expect(old.journal).toEqual([])
    const s = advanceYear(startGame(1))
    const entry = { ...s.journal[0], news: undefined, chronicle: [{ text: 'Línea antigua', tone: 'bad' as const }] }
    expect(newsOf(entry)[0].title).toBe('Línea antigua')
  })

  it('la hoja pinta un año tranquilo, la lista y «Ver todo»', () => {
    const s = advanceYear(startGame(9))
    const calm = { ...s, journal: [{ ...s.journal[0], news: [] }] }
    expect(newsPanel(calm, { count: 1, stops: [] })).toContain('tranquilo')
    const many = Array.from({ length: 11 }, (_, i) => ({ kind: 'event' as const, icon: 'scroll', tone: 'neutral' as const, title: `N${i}`, action: { page: 'map' } }))
    const busy = { ...s, journal: [{ ...s.journal[0], news: many }] }
    const html = newsPanel(busy, { count: 1, stops: [] })
    expect(html.match(/class="news-card (good|bad|neutral)/g)!.length).toBe(8)
    expect(html).toContain('Ver todo (11)')
    expect(newsPanel(busy, { count: 1, stops: [], all: true }).match(/class="news-card (good|bad|neutral)/g)!.length).toBe(11)
    expect(journalNews(many)).toContain('N10')
  })

  it('el avance de varios años agrupa por año y muestra el motivo', () => {
    let s = startGame(11)
    s = dispatch(s, { kind: 'build', building: 'quarry' })
    for (let i = 0; i < 3; i++) s = advanceYear(s)
    const html = newsPanel(s, { count: 3, stops: [{ kind: 'limit' }] })
    expect(html).toContain('3 años')
    expect(html).toContain('<h3>')
    expect(titles(s)).toBeDefined()
  })
})
