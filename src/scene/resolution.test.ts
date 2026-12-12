import { expect, it } from 'vitest'
import { adaptiveResolution } from './resolution'

it('se adapta a lentitud sostenida y recupera la nitidez sin oscilar en cada fotograma', () => {
  const scale = adaptiveResolution()
  for (let i=0;i<11;i++) expect(scale.sample(120,1.85)).toBe(1.85)
  expect(scale.sample(700,1.85)).toBe(1.85)
  for (let i=0;i<11;i++) expect(scale.sample(115,1.85)).toBe(1.85)
  expect(scale.sample(115,1.85)).toBe(1.28)
  expect(scale.sample(110,1)).toBe(1)
  for (let i=0;i<95;i++) expect(scale.sample(50,1.85)).toBe(1.28)
  expect(scale.sample(50,1.85)).toBe(1.85)
  for (let i=0;i<12;i++) scale.sample(99,1.85)
  scale.reset()
  expect(scale.sample(50,1.85)).toBe(1.85)
})
