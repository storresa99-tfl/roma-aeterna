import { expect, it } from 'vitest'
import { photoRatio } from './photo'

it('amplía la captura y respeta el ahorro de energía y el área disponible', () => {
  expect(photoRatio(400,480,1.6,8192,false)).toBe(3)
  expect(photoRatio(400,480,1,8192,true)).toBe(1)
  expect(photoRatio(0,0,1.6,4096,false)).toBe(1.6)
  expect(photoRatio(1000,1000,1,8192,false)).toBe(2)
  expect(photoRatio(1200,400,1,1800,false)).toBe(1.5)
  expect(photoRatio(2560,1440,1.8,8192,false)).toBe(1.8)
})
