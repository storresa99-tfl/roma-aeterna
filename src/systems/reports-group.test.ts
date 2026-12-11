import { describe, expect, it } from 'vitest'
import { startGame } from '../game/city'
import { addReport, groupReports, reportsOf, setRead, unreadCount, type Report } from './reports'

const make = (id: number, title: string, o: Partial<Report> = {}): Report =>
  ({ id, year: -100 + id, kind: 'city', tone: 'bad', icon: 'wheat', title, read: false, ...o })

describe('agrupación de informes repetidos', () => {
  it('une los repetidos con contador, conserva el más reciente y el año del primero', () => {
    const grouped = groupReports([make(1, 'Almacén lleno: trigo'), make(2, 'Otra cosa', { kind: 'event' }), make(3, 'Almacén lleno: trigo'), make(4, 'Almacén lleno: trigo')])
    expect(grouped.map(r => r.id)).toEqual([4, 2])
    expect(grouped[0].count).toBe(3)
    expect(grouped[0].firstYear).toBe(-99)
    expect(grouped[0].year).toBe(-96)
  })
  it('compara tipo y título (sin mayúsculas) y no mezcla tipos ni recursos', () => {
    expect(groupReports([make(1, 'Almacén lleno: trigo', { detail: 'Se pierden 300' }), make(2, 'almacén lleno: trigo', { detail: 'Se pierden 612' })])).toHaveLength(1)
    expect(groupReports([make(1, 'Almacén lleno: trigo'), make(2, 'Almacén lleno: madera')])).toHaveLength(2)
    expect(groupReports([make(1, 'Umbría resiste'), make(2, 'Umbría resiste', { kind: 'battle' })])).toHaveLength(2)
  })
  it('una repetición de algo ya leído no vuelve a avisar', () => {
    const [group] = groupReports([make(1, 'Decisión pendiente', { read: true }), make(2, 'Decisión pendiente')])
    expect(group.read).toBe(true)
    expect(groupReports([make(1, 'Decisión pendiente'), make(2, 'Decisión pendiente')])[0].read).toBe(false)
  })
  it('no agrupa una batalla con un triunfo o unos prisioneros por decidir', () => {
    const battle = { kind: 'defend', region: 'Umbría', enemy: 'x', result: 'victory', won: true, loot: {}, playerLosses: {}, enemyLosses: {} } as const
    const list = [make(1, 'Umbría resiste', { kind: 'battle', battle: { ...battle, prisoners: 4 } }), make(2, 'Umbría resiste', { kind: 'battle', battle: { ...battle } }), make(3, 'Umbría resiste', { kind: 'battle', battle: { ...battle } })]
    expect(groupReports(list).map(r => [r.id, r.count ?? 1])).toEqual([[3, 2], [1, 1]])
  })
  it('el contador de no leídos refleja los grupos, también en un guardado con 99 repetidos', () => {
    let state = startGame(7)
    const items = Array.from({ length: 99 }, (_, i) => make(i + 1, 'Almacén lleno: trigo', { detail: `Se pierden ${300 + i}` }))
    state = { ...state, systems: { ...state.systems, reports: { items, nextId: 100, lastYear: null } } }
    expect(reportsOf(state).items).toHaveLength(1)
    expect(unreadCount(state)).toBe(1)
    state = setRead(state, 'all', true)
    expect(unreadCount(state)).toBe(0)
    state = addReport(state, { kind: 'city', tone: 'bad', icon: 'wheat', title: 'Almacén lleno: trigo', detail: 'Se pierden 700' })
    expect(unreadCount(state)).toBe(0)
    expect(reportsOf(state).items[0].count).toBe(100)
  })
})
