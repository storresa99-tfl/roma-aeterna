import { describe, expect, it } from 'vitest'
import { birdLook } from './life'

// Las aves son un detalle de ambiente: de lejos pequeñas motas claras, nunca cuñas negras de 30–50 px (QA test-ui 5).
describe('aves de la ciudad', () => {
  it('son pequeñas y de color claro', () => {
    const luma = ((birdLook.color >> 16) & 255) * 0.299 + ((birdLook.color >> 8) & 255) * 0.587 + (birdLook.color & 255) * 0.114
    expect(luma).toBeGreaterThan(190)
    const span = 1.9 * (birdLook.minScale + birdLook.spread)
    expect(span).toBeLessThanOrEqual(0.7) // antes hasta 1,8 u de envergadura
  })
})
