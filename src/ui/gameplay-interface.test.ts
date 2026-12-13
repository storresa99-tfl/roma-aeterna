import { describe, expect, it } from 'vitest'
import '../systems'
import { senateText } from '../data/text-politics'
import { eventText } from '../data/text-world'
import { startGame } from '../game/city'
import { hqEntry } from '../game/headquarters'
import { applyWorldEffects } from '../game/world'
import { pageById, withSlice } from '../systems/registry'
import { worldOf } from '../systems/world'
import { decisionArt } from './art/events'
import './ending-ui'
import { metric } from './panels'

describe('Ayudas y avisos en móvil', () => {
  const state = startGame(27)
  const ui = { view: {}, year: state.year, era: 0 as const, roll: () => 0.5 }
  it('el Mercado bloqueado explica el requisito y abre una obra disponible', () => {
    const html = pageById('trade')!.render(state, '', ui)
    expect(html).toContain('350 habitantes')
    expect(html).toContain('Precios ×')
    expect(html).not.toContain('Construir el Mercado')
    const kind = html.match(/data-action="catalog" data-value="(\w+)"/)?.[1]
    expect(kind).toBeTruthy()
    expect(hqEntry(state, kind as Parameters<typeof hqEntry>[1]).status).toBe('ready')
    expect(metric(state, 'iron')).toContain('Etruria')
  })
  it('conserva los nombres propios en las misiones', () => {
    expect(senateText.missionNew({kind:'conquer',region:'latium'}, 14)).toContain('conquista Lacio en 14 años')
  })
  it('la ficha de una fuerza en marcha identifica el destino y descarta avisos caducados', () => {
    const world = applyWorldEffects({...worldOf(state), armies: []}, {spawn:[{at:'veii', target:'roma', faction:'etruscans', strength:300}]},state.year)
    const s = withSlice(state, 'world', world)
    const id = String(world.armies[0].id)
    const page = pageById('threat')!
    expect(page.title(s,id)).toContain('Roma')
    expect(page.render(s,id,ui)).toContain('amenaza Roma')
    expect(page.render(s,'9999',ui)).not.toContain('data-army')
  })
  it.each(['night-oracle','fire-watch','river-banks','alba-longa'])('escena de %s con su propio título', id => {
    const svg = decisionArt(id,eventText[id].title)!
    expect(svg).toContain(eventText[id].title)
    expect(svg).not.toMatch(/NaN|undefined|Infinity/)
  })
})
