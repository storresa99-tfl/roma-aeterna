import { describe, expect, it } from 'vitest'
import { tipText, tutorialSteps } from '../data/text-tutorial'
import {
  clampStep, hasSeenTip, markTipSeen, placeBubble, readProgress, readTips, shouldAutoStart, startingStep, stepAfter, stepBefore,
  TIPS_KEY, TUTORIAL_KEY, unionRect, writeProgress, type Store,
} from './tutorial-state'

const memory = (initial: Record<string, string> = {}): Store & { data: Record<string, string> } => {
  const data = { ...initial }
  return { data, getItem: k => data[k] ?? null, setItem: (k, v) => { data[k] = v } }
}
const total = tutorialSteps.length

describe('progreso del tutorial', () => {
  it('sin guardado no hay progreso y arranca en una partida nueva', () => {
    const progress = readProgress(memory(), total)
    expect(progress).toBeUndefined()
    expect(shouldAutoStart(progress, 0)).toBe(true)
    expect(startingStep(progress)).toBe(0)
  })
  it('guarda y recupera el paso', () => {
    const store = memory()
    writeProgress(store, { done: false, step: 3 })
    expect(JSON.parse(store.data[TUTORIAL_KEY])).toEqual({ done: false, step: 3 })
    const progress = readProgress(store, total)
    expect(progress).toEqual({ done: false, step: 3 })
    expect(startingStep(progress)).toBe(3)
    expect(shouldAutoStart(progress, 0)).toBe(true)
  })
  it('terminado o saltado no vuelve a arrancar solo', () => {
    const store = memory()
    writeProgress(store, { done: true, step: 2 })
    expect(shouldAutoStart(readProgress(store, total), 0)).toBe(false)
    expect(startingStep(readProgress(store, total))).toBe(0)
  })
  it('no arranca solo si la partida ya tiene crónica', () => {
    expect(shouldAutoStart(undefined, 1)).toBe(false)
  })
  it('tolera valores corruptos y la ausencia de almacenamiento', () => {
    expect(readProgress(memory({ [TUTORIAL_KEY]: '{no es json' }), total)).toBeUndefined()
    expect(readProgress(memory({ [TUTORIAL_KEY]: 'null' }), total)).toBeUndefined()
    expect(readProgress(memory({ [TUTORIAL_KEY]: '{"done":false,"step":99}' }), total)?.step).toBe(total - 1)
    expect(readProgress(memory({ [TUTORIAL_KEY]: 'done' }), total)?.done).toBe(true)
    expect(readProgress(undefined, total)).toBeUndefined()
    expect(() => writeProgress(undefined, { done: true, step: 0 })).not.toThrow()
    const broken: Store = { getItem: () => { throw new Error('bloqueado') }, setItem: () => { throw new Error('bloqueado') } }
    expect(readProgress(broken, total)).toBeUndefined()
    expect(() => writeProgress(broken, { done: true, step: 0 })).not.toThrow()
  })
  it('avanza, retrocede y termina en los extremos', () => {
    expect(stepAfter(0, total)).toBe(1)
    expect(stepAfter(total - 1, total)).toBe('end')
    expect(stepBefore(0)).toBe(0)
    expect(stepBefore(4)).toBe(3)
    expect(clampStep(-3, total)).toBe(0)
    expect(clampStep(Number.NaN, total)).toBe(0)
    expect(clampStep(500, total)).toBe(total - 1)
  })
})

describe('contenido del tutorial', () => {
  it('termina con el objetivo y mantiene los pasos breves', () => {
    expect(tutorialSteps.map(s => s.id)).toEqual(['welcome', 'resources', 'upkeep', 'build', 'taxes', 'turns', 'war', 'more', 'unlock-learning', 'unlock-trade', 'unlock-heroes', 'recruitment', 'queues', 'reports', 'battery', 'objective'])
    for (const s of tutorialSteps) expect(s.text.length).toBeLessThan(260)
  })
  it('explica la diferencia entre Año siguiente y Avanzar y dónde repetir el tutorial', () => {
    const turns = tutorialSteps.find(s => s.id === 'turns')!
    expect(turns.text).toContain('Año siguiente')
    expect(turns.text).toContain('Avanzar')
    expect(tutorialSteps.find(s => s.id === 'more')!.text).toContain('Más → Cómo se juega')
    expect(tutorialSteps.at(-1)!.text).toContain('476 d. C.')
  })
  it('hay consejo para cada página registrada', () => {
    for (const id of ['academy', 'senate', 'diplomacy', 'trade', 'provinces', 'heroes', 'army', 'map', 'battle']) expect(tipText[id]).toBeTruthy()
  })
})

describe('colocación del globo', () => {
  const view = { width: 360, height: 740 }
  it('sin foco va centrado', () => {
    const p = placeBubble(undefined, view, 300)
    expect(p.side).toBe('center')
    expect(p.top).toBe(220)
    expect(p.left + p.width / 2).toBe(180)
  })
  it('un foco arriba deja el globo debajo, sin salirse de la pantalla', () => {
    const p = placeBubble({ left: 0, top: 80, width: 360, height: 60 }, view, 300)
    expect(p.side).toBe('below')
    expect(p.top).toBe(154)
    expect(p.top + 300).toBeLessThanOrEqual(view.height - 12)
  })
  it('un foco abajo deja el globo encima', () => {
    const p = placeBubble({ left: 200, top: 660, width: 80, height: 70 }, view, 320)
    expect(p.side).toBe('above')
    expect(p.top).toBe(326)
    expect(p.tail).toBeGreaterThanOrEqual(22)
    expect(p.tail).toBeLessThanOrEqual(p.width - 22)
  })
  it('respeta el ancho máximo y los márgenes', () => {
    expect(placeBubble(undefined, { width: 800, height: 600 }, 200).width).toBe(360)
    expect(placeBubble(undefined, { width: 320, height: 600 }, 200).width).toBe(296)
  })
  it('une varios rectángulos y descarta los vacíos', () => {
    expect(unionRect([{ left: 10, top: 10, width: 20, height: 20 }, { left: 50, top: 5, width: 10, height: 10 }, { left: 0, top: 0, width: 0, height: 0 }]))
      .toEqual({ left: 10, top: 5, width: 50, height: 25 })
    expect(unionRect([])).toBeUndefined()
  })
})

describe('consejos de primera visita', () => {
  it('se marcan una sola vez y se recuerdan', () => {
    const store = memory()
    expect(hasSeenTip(store, 'prueba-a')).toBe(false)
    expect(markTipSeen(store, 'prueba-a')).toBe(true)
    expect(markTipSeen(store, 'prueba-a')).toBe(false)
    expect(hasSeenTip(store, 'prueba-a')).toBe(true)
    expect(JSON.parse(store.data[TIPS_KEY])).toEqual(['prueba-a'])
    expect(markTipSeen(store, 'prueba-b')).toBe(true)
    expect(readTips(store)).toEqual(['prueba-a', 'prueba-b'])
  })
  it('sin almacenamiento no se repite dentro de la sesión', () => {
    expect(markTipSeen(undefined, 'prueba-sesion')).toBe(true)
    expect(markTipSeen(undefined, 'prueba-sesion')).toBe(false)
  })
})
