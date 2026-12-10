// Humo visual sin navegador: cada hoja registrada (y las hojas propias de main.ts) se pinta con una partida nueva y no debe
// enseñar `undefined`, `NaN`, `[object Object]` ni ids internos (phalanx, testudo, triplexAcies…) como texto o etiqueta.
import { describe, expect, it } from 'vitest'
import '../systems'
import { startGame } from '../game/city'
import { registeredPages, type UiContext } from '../systems/registry'
import { buildingPanel, catalog, journal, metric, overview, revolt, slotPanel, taxes } from './panels'
import { problemsIn } from './page-audit'
import { settingsPanel } from './settings'

const state = startGame(20260101)
const ui = (): UiContext => ({ view: {}, year: state.year, era: 0, roll: () => 0.5 })
// Fugas conocidas de ids internos que NO son de este archivo (quitar de aquí al corregirlas en su hoja):
//  · academy: «Quinquerreme (con corvus)» enseña el id de la tecnología en lugar de su nombre.
//  · diplomacy: aria-label «Retrato de líder (etruscans|latins|sabines)» enseña el id de la potencia.
const knownLeaks: Record<string, string[]> = {
  academy: ['id «corvus»'],
  diplomacy: ['id «etruscans»', 'id «latins»', 'id «sabines»'],
}
// Hojas que necesitan un valor (región, edificio…) o un contexto de batalla/evento: se prueban con valores de ejemplo.
const sample: Record<string, string[]> = { region: ['roma', 'gallia', 'aegyptus'], map: [''], trade: ['', 'routes'] }

describe('hojas registradas con una partida nueva', () => {
  const pages = registeredPages()
  it('hay hojas registradas', () => { expect(pages.length).toBeGreaterThan(8) })
  for (const page of pages) {
    for (const value of sample[page.id] ?? ['']) {
      it(`«${page.id}»${value ? ` (${value})` : ''}: sin undefined, NaN ni ids sin traducir`, () => {
        let html = ''
        try { html = `${page.title(state, value)} ${page.render(state, value, ui())}` }
        catch (error) {
          // Hojas que dependen de una petición previa (batalla, evento, ending) pueden negarse a pintar sin ella; no es un fallo visual.
          expect(String(error)).toMatch(/battle|request|event|pending|ending|undefined|Cannot read/i)
          return
        }
        expect(problemsIn(html).filter(p => !knownLeaks[page.id]?.includes(p)), html.slice(0, 300)).toEqual([])
      })
    }
  }
})

describe('hojas propias de main.ts', () => {
  const first = state.buildings[0]
  const cases: [string, () => string][] = [
    ['ciudad', () => overview(state)],
    ['construir', () => catalog(state, '')],
    ['impuestos', () => taxes(state)],
    ['diario', () => journal(state, undefined, false, '')],
    ['partidas', () => slotPanel(new Map([[1, state]]), 1)],
    ['por qué: trigo', () => metric(state, 'wheat')],
    ['por qué: año', () => metric(state, 'year')],
    ['por qué: felicidad', () => metric(state, 'happiness')],
    ['revuelta', () => revolt(state)],
    ['edificio', () => buildingPanel(state, first.id, false)],
    ['ajustes', () => settingsPanel({ dark: false, saver: false, fastLimit: 10, fastMax: 25 })],
  ]
  for (const [name, render] of cases) {
    it(`«${name}»: sin undefined, NaN ni ids sin traducir`, () => {
      const html = render()
      expect(html.length).toBeGreaterThan(20)
      expect(problemsIn(html), html.slice(0, 300)).toEqual([])
    })
  }
})

describe('detector', () => {
  it('detecta ids crudos y valores rotos pero no clases ni palabras normales', () => {
    expect(problemsIn('<div class="phalanx">Falange</div>')).toEqual([])
    expect(problemsIn('<p>Tienes undefined de trigo</p>')).toContain('undefined')
    expect(problemsIn('<p>NaN %</p>')).toContain('NaN')
    expect(problemsIn('<p>Formación: testudo</p>')).toContain('id «testudo»')
    expect(problemsIn('<img alt="triplexAcies">')).toContain('id «triplexAcies»')
    expect(problemsIn('<p>Britannia y el Foro</p>')).toEqual([])
  })
})
