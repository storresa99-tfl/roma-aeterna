import { afterEach, describe, expect, it, vi } from 'vitest'
import '../systems'
import { startGame } from '../game/city'
import { Saves } from '../game/save'
import { slotPanel } from './panels'
import { rules } from '../data/rules'

afterEach(() => vi.unstubAllGlobals())

describe('Protección de ranuras', () => {
  it.each(['{{{bad', '{"version":999,"state":{}}', ''])('recupera el texto original %s aunque no cargue', async original => {
    vi.stubGlobal('localStorage', { getItem: () => original })
    const saves = new Saves()
    await expect(saves.read(1)).rejects.toThrow()
    expect(await saves.readText(1)).toBe(original)
  })

  it('solo ofrece copia manual en ranuras libres y distingue el autoguardado', () => {
    const html = slotPanel(new Map([[2, startGame(10)]]), 2, new Map([[1, '<img src=x>']]), () => 'saving')
    expect(html).toContain('Guardando…')
    expect(html).not.toContain('<img src=x>')
    expect(html).toContain('Exportar texto original')
    expect(html.match(/data-action="save-copy"/g)).toHaveLength(1)
    expect(html).toContain('data-action="save-copy" data-value="3"')
    expect(html).not.toContain('data-action="import" data-value="1"')
    expect(html).not.toContain('data-action="new-slot" data-value="1"')
  })

  it('si fallan las tres ranuras permite exportar la partida temporal sin ofrecer escribir', () => {
    const html = slotPanel(new Map(), 1, new Map(rules.slots.map(n => [n, 'inválido'])))
    expect(html).toContain('Exportar partida temporal')
    expect(html.match(/Exportar texto original/g)).toHaveLength(3)
    expect(html).not.toMatch(/data-action="(import|save-copy|new-slot)"/)
  })
})
