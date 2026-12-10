import { describe, expect, it } from 'vitest'
import { factionIds, type Era } from '../../game/contracts'
import {
  cssUrl, dataUri, divider, eraBanner, eraCssVars, eraPalettes, eventArt, eventArtKinds, frame, frameCorner, laurel, meander, ornaments,
  outcomeArt, outcomeArtIds, plaque, playerPortrait, portrait, portraitIds, resolveEventArt, spqrSeal, tacticArt, tacticArtIds, unitArt, unitCategories,
} from './index'

const eras: Era[] = [0, 1, 2, 3, 4, 5, 6]

/** Comprobaciones estructurales de un SVG en línea. */
const check = (name: string, svg: string, maxBytes = 24000) => {
  expect(svg.startsWith('<svg'), `${name}: empieza por <svg`).toBe(true)
  expect(svg.endsWith('</svg>'), `${name}: termina en </svg>`).toBe(true)
  const root = svg.slice(0, svg.indexOf('>') + 1)
  expect(root, `${name}: viewBox`).toMatch(/viewBox="0 0 [\d.]+ [\d.]+"/)
  expect(root, `${name}: sin width/height fijos`).not.toMatch(/\s(width|height)=/)
  expect(svg, `${name}: <title> accesible`).toMatch(/<title id="[^"]+">[^<]+<\/title>/)
  expect(root, `${name}: aria-labelledby`).toMatch(/aria-labelledby="/)
  // ids únicos y referencias resueltas
  const ids = [...svg.matchAll(/\sid="([^"]+)"/g)].map(m => m[1])
  expect(new Set(ids).size, `${name}: ids únicos`).toBe(ids.length)
  for (const m of svg.matchAll(/url\(#([^)]+)\)/g)) expect(ids, `${name}: url(#${m[1]})`).toContain(m[1])
  for (const m of svg.matchAll(/href="#([^"]+)"/g)) expect(ids, `${name}: href #${m[1]}`).toContain(m[1])
  // etiquetas equilibradas
  const stack: string[] = []
  for (const m of svg.matchAll(/<(\/?)([a-zA-Z][\w:-]*)([^>]*?)(\/?)>/g)) {
    if (m[4] === '/') continue
    if (m[1]) expect(stack.pop(), `${name}: cierre </${m[2]}>`).toBe(m[2])
    else stack.push(m[2])
  }
  expect(stack, `${name}: etiquetas sin cerrar`).toEqual([])
  // sin basura ni imágenes externas ni emoji
  expect(svg, `${name}: NaN/undefined`).not.toMatch(/NaN|undefined|\[object/)
  expect(svg.replace('xmlns="http://www.w3.org/2000/svg"', ''), `${name}: sin red`).not.toMatch(/https?:|<image|<script|<foreignObject/)
  expect(svg, `${name}: sin emoji`).not.toMatch(/\p{Extended_Pictographic}/u)
  expect(svg.length, `${name}: peso`).toBeLessThan(maxBytes)
}

describe('biblioteca de arte SVG', () => {
  it('retratos: héroes, pueblos, roles y jugador', () => {
    expect(portraitIds.length).toBeGreaterThanOrEqual(32 + factionIds.length)
    for (const id of portraitIds) check(`portrait ${id}`, portrait(id))
    for (const id of ['senator', 'rival'] as const) for (const role of ['leader', 'senator', 'rival'] as const) check(`portrait ${id} ${role}`, portrait(id, { role, variant: 3 }))
    for (const id of factionIds) for (const role of ['leader', 'senator', 'rival'] as const) check(`portrait ${id}/${role}`, portrait(id, { role }))
    for (const e of eras) check(`player ${e}`, playerPortrait(e))
  })

  it('los retratos de héroes son distintos entre sí', () => {
    const heroes = portraitIds.slice(0, 32)
    const strip = (s: string) => s.replace(/ra[a-z]+[0-9a-z]+/g, '#')
    expect(new Set(heroes.map(h => strip(portrait(h)))).size).toBe(heroes.length)
  })

  it('unidades: 5 categorías × 7 épocas y variantes por pueblo', () => {
    for (const c of unitCategories) for (const e of eras) check(`unit ${c}/${e}`, unitArt(c, e))
    for (const f of factionIds) for (const c of unitCategories) check(`unit ${f}/${c}`, unitArt(c, 3, { faction: f }))
  })

  it('tácticas y desenlaces', () => {
    expect(tacticArtIds).toHaveLength(10)
    for (const id of tacticArtIds) check(`tactic ${id}`, tacticArt(id))
    expect(outcomeArtIds).toHaveLength(4)
    for (const id of outcomeArtIds) check(`outcome ${id}`, outcomeArt(id))
  })

  it('eventos aleatorios e históricos (y alias)', () => {
    expect(eventArtKinds).toHaveLength(21)
    for (const k of eventArtKinds) check(`event ${k}`, eventArt(k))
    expect(resolveEventArt('plebsSecession')).toBe('secession')
    expect(resolveEventArt('nada')).toBeUndefined()
    check('event fallback', eventArt('desconocido'))
  })

  it('banners y paletas de época', () => {
    expect(eraPalettes).toHaveLength(7)
    for (const e of eras) { check(`era ${e}`, eraBanner(e)); expect(eraCssVars(e)).toContain('--era-accent:') }
  })

  it('ornamentos', () => {
    check('frame', frame(300, 200)); check('corner', frameCorner()); check('meander', meander())
    check('laurel', laurel()); check('laurel closed', laurel({ closed: true, ribbon: false })); check('plaque', plaque('Senado & Pueblo'))
    for (const k of ['laurel', 'meander', 'diamond', 'fasces'] as const) check(`divider ${k}`, divider(k))
    check('seal', spqrSeal()); check('seal text', spqrSeal({ text: 'Roma' }))
    expect(dataUri(spqrSeal())).toMatch(/^data:image\/svg\+xml,%3Csvg/)
    expect(cssUrl(meander())).toMatch(/^url\("data:image\/svg\+xml,/)
    expect(ornaments.meanderTile()).toMatch(/^url\(/)
  })

  it('cada llamada usa ids propios (varias ilustraciones en la misma página)', () => {
    const ids = (s: string) => [...s.matchAll(/\sid="([^"]+)"/g)].map(m => m[1])
    const a = ids(portrait('cesar')), b = ids(portrait('cesar'))
    expect(a.some(x => b.includes(x))).toBe(false)
    const c = ids(unitArt('infantry', 4)), d = ids(eventArt('plague'))
    expect(c.some(x => d.includes(x))).toBe(false)
  })
})
