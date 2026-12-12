import { describe, expect, it } from 'vitest'
import { insetRects, detailRatio, maxZoom, parseTiles, tileRects, tileVisible, wantsTiles } from './map-tiles'

const hi = { w: 4096, h: 2876, cols: 4, rows: 4, ext: 'webp' }

describe('parseTiles', () => {
  it('acepta el manifest que escribe map-tiles.mjs', () => expect(parseTiles(hi)).toEqual(hi))
  it('rechaza lo que no es un manifest', () => {
    for (const bad of [null, undefined, 'x', {}, { ...hi, ext: '../x' }, { ...hi, cols: 0 }, { ...hi, w: 1.5 }, { ...hi, rows: 99 }, { ...hi, ext: 5 }]) expect(parseTiles(bad)).toBeNull()
  })
})

describe('tileRects', () => {
  it('cubre el lienzo entero sin huecos ni solapes', () => {
    const rects = tileRects(hi, 1000, 702)
    expect(rects).toHaveLength(16)
    expect(rects[0]).toMatchObject({ c: 0, r: 0, x0: 0, y0: 0 })
    expect(Math.max(...rects.map(t => t.x1))).toBeCloseTo(1000, 6)
    expect(Math.max(...rects.map(t => t.y1))).toBeCloseTo(702, 6)
    const area = rects.reduce((a, t) => a + (t.x1 - t.x0) * (t.y1 - t.y0), 0)
    expect(area).toBeCloseTo(1000 * 702, 4)
  })
  it('la última columna y fila absorben el resto cuando no divide exacto', () => {
    const odd = tileRects({ w: 4097, h: 2877, cols: 4, rows: 4, ext: 'jpg' }, 1000, 702)
    expect(odd[3].x1).toBeCloseTo(1000, 6)
    expect(odd[15].y1).toBeCloseTo(702, 6)
  })
})

describe('nitidez', () => {
  it('detailRatio: 2048 px en un móvil 375 px / DPR 3', () => {
    expect(detailRatio(2048, 1000, 3.35, 3)).toBeCloseTo(0.204, 3) // zoom inicial: 4,9 px de pantalla por píxel de pintura
    expect(detailRatio(2048, 1000, 1.157, 3)).toBeCloseTo(0.59, 2) // todo el mapa
    expect(detailRatio(4096, 1000, 3.35, 3)).toBeCloseTo(0.408, 3)
  })
  it('un DPR por debajo de 1 no mejora la cuenta', () => expect(detailRatio(2048, 1000, 2, 0.5)).toBeCloseTo(detailRatio(2048, 1000, 2, 1), 6))
  it('wantsTiles: solo cuando la base se amplía', () => {
    expect(wantsTiles(2048, 1000, 0.5, 1)).toBe(false)
    expect(wantsTiles(2048, 1000, 3.35, 3)).toBe(true)
    expect(wantsTiles(2048, 1000, 1.157, 1)).toBe(false)
  })
  it('maxZoom sube al llegar las teselas (4096 px) y nunca baja de 1,5× el mínimo', () => {
    expect(maxZoom(2048, 1000, 1.157)).toBeCloseTo(4.096, 3)
    expect(maxZoom(4096, 1000, 1.157)).toBeCloseTo(8.192, 3)
    expect(maxZoom(100, 1000, 1.157)).toBeCloseTo(1.157 * 1.5, 6)
  })
})

describe('tileVisible', () => {
  const t = { c: 1, r: 1, x0: 250, y0: 175, x1: 500, y1: 350 }
  it('detecta solape y exclusión', () => {
    expect(tileVisible(t, 0, 0, 260, 180)).toBe(true)
    expect(tileVisible(t, 600, 0, 900, 700)).toBe(false)
    expect(tileVisible(t, 0, 400, 1000, 700)).toBe(false)
    expect(tileVisible(t, 300, 200, 310, 210)).toBe(true)
  })
})

it('sitúa la lámina de Roma y descarta rutas o coordenadas inválidas', () => {
  const item = { file:'roma.webp',box:[608,592,992,880],w:1152,h:864,minScale:1.55 }
  const m = parseTiles({...hi,baseOnly:true,insets:[item,{...item,file:'../x.png'},{...item,box:[-1,2,3,4]}]})!
  expect(tileRects(m,1000,702)).toEqual([])
  const layers = insetRects(m,1000,702)
  expect(layers).toHaveLength(1)
  expect(layers[0].resolution).toBe(6144)
  expect(layers[0].x0).toBe(608000/2048)
  expect(maxZoom(2048,1000,1,3)).toBeLessThan(maxZoom(2048,1000,1,1))
})
