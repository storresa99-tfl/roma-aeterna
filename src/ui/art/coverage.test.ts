import { afterEach, describe, expect, it } from 'vitest'
import { dimensions } from './dimensions'
import { asVector, clearFailures, hasPainted, markFailed, painted } from './painted'
import { vectorReplacement } from './recovery'

const resource = (path: string) => path.includes('/') ? path : 'buildings/' + path
afterEach(clearFailures)

describe('Catálogo e imágenes de reserva', () => {
  it('reserva las dimensiones del original y escapa los títulos', () => {
    for (const [path, [w,h]] of Object.entries(dimensions)) {
      const html = painted(resource(path), 'A & "B" <C>')
      expect(html, path).toContain(`art/${path}.webp`)
      expect(html).toContain(`width="${w}" height="${h}"`)
      expect(html).toContain('A &amp; &quot;B&quot; &lt;C&gt;')
    }
  })
  it('cubre cada ilustración con un SVG independiente salvo las capas de choque', () => {
    const bad: string[] = []
    for (const path of Object.keys(dimensions)) {
      const alt = vectorReplacement(path, 'Roma')
      if (path.startsWith('battle/clash-')) expect(alt).toBe('')
      else if (!alt.trim().startsWith('<svg') || /\.webp|NaN|undefined/.test(alt)) bad.push(path)
    }
    expect(bad).toEqual([])
    expect(vectorReplacement('unknown', 'Roma')).toBe('')
  })
  it('un fallo no elimina otros recursos y se puede reintentar', () => {
    markFailed('barracks-0')
    expect(hasPainted('buildings/barracks-0')).toBe(false)
    expect(hasPainted('buildings/curia-0')).toBe(true)
    clearFailures()
    expect(hasPainted('buildings/barracks-0')).toBe(true)
    expect(() => asVector(() => { throw Error('prueba') })).toThrow()
    expect(hasPainted('buildings/barracks-0')).toBe(true)
  })
})
