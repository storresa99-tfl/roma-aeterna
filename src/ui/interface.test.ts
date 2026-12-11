import { describe, expect, it } from 'vitest'
import '../systems'
import { dispatch, startGame, storageCaps } from '../game/city'
import { calendarHtml, resourcesHtml } from './header'
import { catalog } from './panels'
import { queueBar, queueLines } from './queues'
import { honoursHtml } from './campaign-chip'
import { techIds } from '../data/techs'

describe('cabecera', () => {
  it('cifras compactas con el valor completo en el título y la etiqueta', () => {
    const state = startGame(3)
    state.stock = { ...state.stock, coins: 1165992, wheat: 19150, wood: 480 }
    const html = resourcesHtml(state, { coins: -19150, wheat: 12 })
    expect(html).toContain('1,17 M')
    expect(html).toContain('19,2 k')
    expect(html).toContain('<strong>480</strong>')
    expect(html).toContain('title="Denarios: 1.165.992')
    expect(html).toContain('aria-label="Trigo: 19.150 (+12 al año)"')
    expect(html).toContain('−19,2 k')
    expect(html).toMatch(/<strong>\d+%<\/strong>/)
  })
  it('año y época juntos', () => {
    const html = calendarHtml({ ...startGame(3), year: -264 })
    expect(html).toContain('264 a. C.')
    expect(html).toContain('Guerras púnicas y expansión')
  })
  it('gloria e influencia llevan etiqueta y cifra compacta', () => {
    const html = honoursHtml({ ...startGame(3), glory: 12345, influence: 7 })
    expect(html).toContain('Gloria')
    expect(html).toContain('Influencia')
    expect(html).toContain('12,3 k')
    expect(html).toContain('title="Gloria: 12.345"')
  })
})

describe('barra de colas', () => {
  it('no pinta nada si no hay nada en cola', () => {
    expect(queueBar(startGame(5))).toBe('')
    expect(queueLines(startGame(5))).toEqual([])
  })
  it('muestra las obras con los años que faltan', () => {
    let state = startGame(5)
    state.stock = storageCaps(state)
    state = dispatch(state, { kind: 'build', building: 'quarry' })
    const lines = queueLines(state)
    expect(lines).toHaveLength(1)
    expect(lines[0]).toMatchObject({ kind: 'works', count: 1 })
    expect(lines[0].years).toBeGreaterThan(0)
    expect(queueBar(state)).toMatch(/Obras · \d+ años?/)
  })
  it('incluye la investigación en cola', () => {
    const state = startGame(5)
    const research = { done: {}, queue: [techIds[0]], progress: {} }
    const lines = queueLines({ ...state, systems: { ...state.systems, research } })
    expect(lines.map(l => l.kind)).toContain('research')
  })
})

describe('lista de obras (estilo edificio principal)', () => {
  it('una sola lista con todos los edificios, sin grupos, y cada fila con su estado', () => {
    const state = startGame(9)
    state.stock = storageCaps(state)
    const html = catalog(state)
    expect(html).not.toContain('catalog-group')
    const kinds = [...html.matchAll(/data-kind="(\w+)"/g)].map(m => m[1])
    expect(new Set(kinds).size).toBe(kinds.length)
    expect(kinds).toHaveLength(19)
    const states = [...html.matchAll(/data-state="(\w+)"/g)].map(m => m[1])
    expect(states).toContain('ready')
    expect(states).toContain('locked')
  })
  it('sin parcelas, huellas, copias, «Consultar el Foro» ni «Gestión»', () => {
    const state = startGame(9)
    state.stock = storageCaps(state)
    for (const html of [catalog(state), catalog({ ...state, year: -60 })]) {
      for (const word of [/solar/i, /parcela/i, /\d×\d/, /copias?\b/i, /Consultar el Foro/, /Gestión/, /ranura/i]) expect(html).not.toMatch(word)
    }
  })
  it('el enlace «Construye X» de otras hojas sube ese edificio a la cabeza', () => {
    const html = catalog(startGame(9), 'quarry')
    expect(html.indexOf('data-kind="quarry"')).toBeLessThan(html.indexOf('data-kind="forum"'))
  })
})
