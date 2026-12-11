import { describe, expect, it } from 'vitest'
import { icon, iconGeometry, icons } from './icons'
import { unitGlyphs, tacticGlyphs } from './military-icons'
import { units } from '../data/units'
import { tactics } from '../data/tactics'
import { buildingIcon } from './panels'
import { reportIcons } from './reports-panel'

const sources = import.meta.glob<string>(['../**/*.ts', '!../**/*.test.ts'], { query: '?raw', import: 'default', eager: true })
const docs = import.meta.glob<string>('../../docs/ICONES.md', { query: '?raw', import: 'default', eager: true })
const norm = (k: string) => k.replace(/^\.\.\//, '').replace(/^\.\//, 'ui/')
const src = (f: string) => Object.entries(sources).find(([k]) => norm(k) === f)?.[1] ?? ''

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

  it('no repite dibujo aunque cambien los decimales o los espacios', () => {
    const norm = (g: string) => g.replace(/-?\d*\.?\d+/g, n => String(parseFloat(n))).replace(/\s+/g, ' ')
    const seen = new Map<string, string>()
    for (const id of icons) {
      const key = norm(iconGeometry(id))
      expect(seen.get(key), `${id} repite el dibujo de ${seen.get(key)}`).toBeUndefined()
      seen.set(key, id)
    }
  })

  it('cada icon(\'id\') del código existe en el catálogo', () => {
    const missing: string[] = []
    for (const [file, text] of Object.entries(sources)) for (const m of text.matchAll(/\bicon\('([A-Za-z]+)'\)/g)) if (!(icons as string[]).includes(m[1])) missing.push(`${file}: ${m[1]}`)
    expect(missing).toEqual([])
  })

  it('un concepto, un icono: bloqueado, quitar, año siguiente, hitos y contadores no comparten dibujo', () => {
    expect(src('ui/headquarters.ts')).toMatch(/icon\(e\.status === 'locked' \? 'lock' : 'build'\)/)
    expect(src('main.ts')).toMatch(/end-turn', 'nextYear'\)/)
    expect(src('ui/research-panel.ts')).toMatch(/research-dequeue', id, 'quiet', 'trash'\)/)
    expect(src('ui/research-panel.ts')).toMatch(/research-queue', tech.id, 'primary', 'research'\)/)
    expect(src('ui/campaign-chip.ts')).toContain("icon('objective')")
    expect(src('ui/campaign-panel.ts')).toContain("'milestone'")
    expect(src('ui/queues.ts')).toMatch(/icon\('builders'\)[^]*icon\('soldiers'\)/)
    expect(src('ui/settings.ts')).toContain("'camera'")
    expect(src('ui/map-view.ts')).toContain("icon('layers')")
    expect(src('ui/map-view.ts')).toContain("icon('legend')")
    const ids = ['close', 'lock', 'trash', 'flag', 'nextYear', 'objective', 'milestone', 'campaign', 'laurel', 'build', 'builders', 'quarry', 'army', 'soldiers', 'reserve', 'target', 'camera', 'info', 'help', 'replay', 'map', 'footprint', 'research', 'journal', 'library', 'reportBattle', 'more', 'layers', 'legend', 'culture']
    expect(new Set(ids.map(id => iconGeometry(id as never))).size).toBe(ids.length)
  })

  it('docs/ICONES.md recoge todos los iconos', () => {
    const doc = Object.values(docs)[0] ?? ''
    expect(doc).not.toBe('')
    expect(icons.filter(id => !doc.includes(`\`${id}\``))).toEqual([])
  })
})
