import { describe, expect, it } from 'vitest'
import { tutorialSteps } from '../data/text-tutorial'

describe('pasos del tutorial', () => {
  it('texto corto: máximo 130 caracteres por paso', () => {
    for (const step of tutorialSteps) expect(step.text.length, step.id).toBeLessThanOrEqual(130)
  })
  it('los pasos de desbloqueo y reclutamiento señalan un control real', () => {
    for (const id of ['unlock-learning', 'unlock-trade', 'unlock-heroes', 'recruitment']) {
      const step = tutorialSteps.find(s => s.id === id)!
      expect(step.target?.length, id).toBeGreaterThan(0)
    }
  })
  it('ningún foco abarca la pantalla entera: como mucho dos controles y nunca la cabecera con el dock', () => {
    for (const step of tutorialSteps) {
      expect(step.target?.length ?? 0, step.id).toBeLessThanOrEqual(2)
      const header = step.target?.some(t => t.startsWith('.resource') || t === '.resources' || t === '.objective')
      const dock = step.target?.some(t => t.startsWith('.dock'))
      expect(header && dock, step.id).toBeFalsy()
    }
  })
  it('el paso de impuestos solo ilumina la felicidad', () => {
    expect(tutorialSteps.find(s => s.id === 'taxes')!.target).toEqual(['.resource[data-value="happiness"]'])
  })
})
