import { afterEach, describe, expect, it } from 'vitest'
import { factionIds, type Era } from '../../game/contracts'
import {
  cssUrl, dataUri, divider, eraBanner, eraCssVars, eraPalettes, eventArt, eventArtKinds, frame, frameCorner, laurel, meander, ornaments,
  hasPainted, outcomeArt, outcomeArtIds, painted, paintedManifest, unitPaintedKey, plaque, playerPortrait, portrait, portraitIds, resolveEventArt, spqrSeal, tacticArt, tacticArtIds, unitArt, unitCategories,
} from './index'

const eras: Era[] = [0, 1, 2, 3, 4, 5, 6]

/** Comprobaciones estructurales de un SVG en línea. */
const check = (name: string, svg: string, maxBytes = 24000) => {
  if (svg.startsWith('<img')) { // ilustración pintada: img con alt y sin red externa
    expect(svg, `${name}: img pintada`).toMatch(/^<img class="art painted" src="[^"]+\.webp" alt="[^"]+" (?:width="\d+" height="\d+" )?loading="(?:lazy|eager)" decoding="async" draggable="false">$/)
    return
  }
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

  describe('imágenes pintadas (manifiesto y respaldo)', () => {
    const saved = Object.fromEntries(Object.entries(paintedManifest).map(([k, v]) => [k, new Set(v)]))
    afterEach(() => { for (const k of Object.keys(paintedManifest)) paintedManifest[k] = new Set(saved[k]) })

    it('sin imagen devuelve undefined y las funciones caen al SVG', () => {
      expect(painted('events/plague')).toBeUndefined()
      expect(hasPainted('nada/x')).toBe(false)
      expect(eventArt('plague').startsWith('<svg')).toBe(true)
      expect(eraBanner(2).startsWith('<svg')).toBe(true)
      expect(unitArt('siege', 3).startsWith('<svg')).toBe(true)
    })

    it('con imagen devuelve el <img> y conserva el alt accesible', () => {
      paintedManifest.events.add('plague'); paintedManifest.tactics.add('testudo'); paintedManifest.outcomes.add('victory'); paintedManifest.eras.add('2')
      for (const html of [eventArt('plague'), tacticArt('testudo'), outcomeArt('victory'), eraBanner(2)]) check('img', html)
      expect(eventArt('plague')).toContain('/art/events/plague.webp')
      expect(eventArt('plague')).not.toContain('alt=""')
      expect(eraBanner(2)).toContain('/art/eras/2.webp')
    })

    it('unidades romanas: época exacta, si no la anterior más cercana de la misma categoría, si no SVG', () => {
      paintedManifest.units.add('infantry-4')
      expect(unitArt('infantry', 4)).toContain('/art/units/infantry-4.webp')
      expect(unitArt('infantry', 3)).toContain('/art/units/infantry-2.webp')
      expect(unitArt('infantry', 6)).toContain('/art/units/infantry-4.webp')
      expect(unitArt('siege', 0).startsWith('<svg')).toBe(true)
      expect(unitArt('cavalry', 4)).toContain('/art/units/cavalry-2.webp')
      expect(unitPaintedKey('infantry', 5)).toBe('units/infantry-4')
    })

    it('unidades enemigas: imagen por cultura, sin caer a la romana', () => {
      paintedManifest.units.add('infantry-3'); paintedManifest.units.add('infantry-gauls')
      expect(unitArt('infantry', 3, { culture: 'gauls' })).toContain('/art/units/infantry-gauls.webp')
      expect(unitArt('infantry', 3, { culture: 'germanic' }).startsWith('<svg')).toBe(true)
      expect(unitArt('infantry', 3)).toContain('/art/units/infantry-3.webp')
    })

    it('retratos: héroes y pueblos usan su imagen; con rol o variante vuelve al SVG', () => {
      expect(portrait('cesar')).toContain('/art/heroes/cesar.webp')
      expect(portrait('cesar', { variant: 2 }).startsWith('<svg')).toBe(true)
      expect(portrait('cesar', { role: 'senator' }).startsWith('<svg')).toBe(true)
      paintedManifest.factions.delete('carthage')
      expect(portrait('carthage').startsWith('<svg')).toBe(true)
      paintedManifest.factions.add('carthage')
      for (const f of factionIds) expect(paintedManifest.factions.has(f)).toBe(true)
      expect(portrait('carthage')).toContain('/art/factions/carthage.webp')
      expect(portrait('carthage', { role: 'rival' }).startsWith('<svg')).toBe(true)
    })
  })
})
