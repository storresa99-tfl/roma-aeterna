// Tutorial guiado: capa con foco recortado sobre la interfaz real y un globo de Rómulo.
// Es solo visual: no toca el estado de la partida ni el guardado.
import { icon } from './icons'
import './tutorial.css'
import { tutorialSteps, tutorialUi, type TutorialStep } from '../data/text-tutorial'
import {
  browserStore, clampStep, placeBubble, readProgress, shouldAutoStart, startingStep, stepAfter, stepBefore, unionRect, writeProgress,
  type Rect, type Store,
} from './tutorial-state'

export type TutorialHost = {
  /** Contenedor donde se pinta la capa (el `.game`, para heredar el tema). */
  root: HTMLElement
  /** Se llama antes de empezar (p. ej. cerrar la hoja abierta). */
  before?: () => void
  store?: Store
}
export type Tutorial = {
  /** Arranca desde el principio (o desde `from`) aunque ya se hubiera terminado: es el «Cómo se juega». */
  start: (from?: number) => void
  /** Arranca solo si es una partida nueva y el tutorial no se ha terminado. Devuelve si arrancó. */
  maybeStart: (journalLength: number) => boolean
  stop: () => void
  active: () => boolean
}

const PAD = 6
const portrait = () => `${import.meta.env.BASE_URL}art/heroes/romulo.webp`
const html = (s: string) => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!)

export function createTutorial(host: TutorialHost): Tutorial {
  const store = host.store ?? browserStore()
  const steps = tutorialSteps
  let layer: HTMLElement | undefined
  let step = 0
  let returnFocus: HTMLElement | null = null

  const targetRect = (s: TutorialStep): Rect | undefined => {
    const rects = (s.target ?? []).map(sel => host.root.querySelector(sel)?.getBoundingClientRect()).filter((r): r is DOMRect => !!r)
    const u = unionRect(rects.map(r => ({ left: r.left, top: r.top, width: r.width, height: r.height })))
    return u && { left: u.left - PAD, top: u.top - PAD, width: u.width + PAD * 2, height: u.height + PAD * 2 }
  }

  function layout() {
    if (!layer) return
    const bubble = layer.querySelector<HTMLElement>('.tut-bubble')!
    const spot = layer.querySelector<HTMLElement>('.tut-spot')!
    const rect = targetRect(steps[step])
    spot.hidden = !rect
    layer.classList.toggle('no-target', !rect)
    if (rect) {
      spot.style.top = `${rect.top}px`; spot.style.left = `${rect.left}px`
      spot.style.width = `${rect.width}px`; spot.style.height = `${rect.height}px`
    }
    const view = { width: window.innerWidth, height: window.innerHeight }
    // Se mide con el ancho final para que el alto sea el real.
    const probe = placeBubble(rect, view, 0)
    bubble.style.width = `${probe.width}px`
    const place = placeBubble(rect, view, bubble.offsetHeight)
    bubble.dataset.side = place.side
    bubble.style.left = `${place.left}px`; bubble.style.top = `${place.top}px`
    bubble.style.setProperty('--tail', `${place.tail}px`)
  }

  function paint() {
    if (!layer) return
    const s = steps[step]
    const last = step === steps.length - 1
    const bubble = layer.querySelector<HTMLElement>('.tut-bubble')!
    bubble.setAttribute('aria-labelledby', 'tut-title')
    bubble.innerHTML = `<div class="tut-body"><div class="tut-head"><img class="tut-portrait" src="${portrait()}" alt="" width="56" height="56">
        <div class="tut-who"><strong>${tutorialUi.guide}</strong><small>${tutorialUi.stepOf(step + 1, steps.length)}</small></div></div>
      <h3 id="tut-title">${s.icon ? icon(s.icon) : ''}${html(s.title)}</h3><p>Al terminar esta guía podrás practicar en la ciudad. ${html(s.text)}</p>
      ${s.list ? `<ul>${s.list.map(l => `<li>${html(l)}</li>`).join('')}</ul>` : ''}
      <div class="tut-actions">
        <button type="button" class="tut-back quiet" data-tut="back"${step === 0 ? ' hidden' : ''}>${tutorialUi.back}</button>
        <button type="button" class="tut-next primary" data-tut="next">${last ? tutorialUi.finish : tutorialUi.next}</button>
      </div>
      ${last ? '' : `<button type="button" class="tut-skip" data-tut="skip">${tutorialUi.skip}</button>`}</div>`
    layout()
    // La cabecera puede reajustarse cuando llegan las fuentes y los pictogramas.
    requestAnimationFrame(layout)
    bubble.querySelector<HTMLElement>('.tut-next')!.focus({ preventScroll: true })
  }

  function go(next: number | 'end') {
    if (next === 'end') return finish()
    step = clampStep(next, steps.length)
    writeProgress(store, { done: false, step })
    paint()
  }
  function finish(done=true) {
    writeProgress(store, { done, step })
    stop()
  }
  function stop() {
    if (!layer) return
    document.removeEventListener('keydown', onKey, true)
    window.removeEventListener('resize', layout)
    window.removeEventListener('orientationchange', layout)
    layer.remove()
    layer = undefined
    if (returnFocus?.isConnected) returnFocus.focus({ preventScroll: true })
    returnFocus = null
  }

  function onKey(event: KeyboardEvent) {
    if (!layer) return
    if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); finish(false) }
    else if (event.key === 'ArrowRight') { event.preventDefault(); go(stepAfter(step, steps.length)) }
    else if (event.key === 'ArrowLeft') { event.preventDefault(); go(stepBefore(step)) }
    else if (event.key === 'Tab') {
      // El foco se queda dentro del globo mientras dura el tutorial.
      const items = [...layer.querySelectorAll<HTMLElement>('button:not([hidden])')]
      if (!items.length) return
      const at = items.indexOf(document.activeElement as HTMLElement)
      const next = event.shiftKey ? (at <= 0 ? items.length - 1 : at - 1) : (at === items.length - 1 ? 0 : at + 1)
      event.preventDefault()
      items[next].focus({ preventScroll: true })
    }
  }

  function start(from = 0) {
    host.before?.()
    stop()
    step = clampStep(from, steps.length)
    returnFocus = document.activeElement as HTMLElement | null
    layer = document.createElement('div')
    layer.className = 'tut'
    layer.innerHTML = `<div class="tut-spot" hidden></div><div class="tut-bubble" role="dialog" aria-modal="true" aria-label="${tutorialUi.aria}"></div>`
    layer.addEventListener('click', event => {
      const node = (event.target as HTMLElement).closest<HTMLElement>('[data-tut]')
      if (!node) return
      event.stopPropagation()
      if (node.dataset.tut === 'next') go(stepAfter(step, steps.length))
      else if (node.dataset.tut === 'back') go(stepBefore(step))
      else finish()
    })
    host.root.append(layer)
    document.addEventListener('keydown', onKey, true)
    window.addEventListener('resize', layout)
    window.addEventListener('orientationchange', layout)
    writeProgress(store, { done: false, step })
    paint()
  }

  return {
    start,
    stop,
    active: () => !!layer,
    maybeStart(journalLength) {
      const progress = readProgress(store, steps.length)
      if (layer || !shouldAutoStart(progress, journalLength)) return false
      start(startingStep(progress))
      return true
    },
  }
}
