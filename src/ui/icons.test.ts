import { describe, expect, it } from 'vitest'
import { icon, iconGeometry, icons } from './icons'
import { unitGlyphs, tacticGlyphs } from './military-icons'
import { units } from '../data/units'
import { tactics } from '../data/tactics'
import { buildingIcon } from './panels'
import { reportIcons } from './reports-panel'

describe('iconos', () => {
  it('reserva un dibujo distinto para los conceptos del catálogo', () => {
    const geometry = icons.map(iconGeometry)
    expect(new Set(geometry).size).toBe(icons.length)
    for (const id of icons) expect(icon(id)).not.toContain('undefined')
  })

  it('da un dibujo distinto a cada unidad y táctica', () => {
    expect(Object.keys(unitGlyphs).sort()).toEqual(Object.keys(units).sort())
    expect(Object.keys(tacticGlyphs).sort()).toEqual(Object.keys(tactics).sort())
    const geometry = [...Object.values(unitGlyphs), ...Object.values(tacticGlyphs), ...icons.map(iconGeometry)]
    expect(new Set(geometry).size).toBe(geometry.length)
  })

  it('valida los iconos asignados a edificios e informes', () => {
    const used = [...Object.values(buildingIcon), ...Object.values(reportIcons)]
    expect(new Set(used).size).toBe(used.length)
    for (const id of used) expect(icons).toContain(id)
  })
})
