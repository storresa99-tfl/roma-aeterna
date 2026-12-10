import type { District } from '../data/districts'
import { districtText } from '../data/text'

// A row of chips over the city view: «Centrar» plus one chip per unlocked district (and the Tiber bridge once
// Trastevere is open). The scene owns the camera; this only draws the buttons and reports taps.
export type NavTarget = District | 'bridge'
export type NavHandlers = { go: (target: NavTarget) => void; center: () => void }

const styleId = 'scene-nav-style'
const css = `
.scene-nav { position: absolute; z-index: 1; left: calc(var(--s-3, .75rem) + var(--safe-left, 0px)); right: calc(var(--s-3, .75rem) + var(--safe-right, 0px));
  top: calc(var(--s-3, .75rem) + 4.35rem); display: flex; gap: .4rem; padding: .15rem .1rem .45rem; overflow-x: auto; overscroll-behavior-x: contain;
  scrollbar-width: none; pointer-events: none; -webkit-overflow-scrolling: touch; mask-image: linear-gradient(90deg, #000 calc(100% - 1.4rem), transparent); }
.scene-nav::-webkit-scrollbar { display: none; }
.scene-nav[hidden] { display: none; }
.scene-nav button { flex: none; pointer-events: auto; min-height: 2.1rem; padding: .25rem .8rem; font: 600 var(--fs-1, .8125rem) var(--font-body, system-ui, sans-serif);
  color: var(--nav-ink, #2a2320); white-space: nowrap; border: 1px solid var(--line-gold, #dcc58e); border-radius: 999px;
  background: color-mix(in srgb, var(--nav, #fffdf8) 93%, transparent); box-shadow: 0 3px 10px #3a24102e; backdrop-filter: blur(6px); cursor: pointer; }
.scene-nav button[aria-pressed="true"] { color: #fff; border-color: var(--red, #a3262a); background: var(--red, #a3262a); }
.scene-nav button:focus-visible { outline: 2px solid var(--red, #a3262a); outline-offset: 2px; }
.scene-nav .scene-nav-center { padding-inline: .7rem; }
`

export const navLabels = { center: 'Centrar', bridge: 'Puente', group: 'Ir a un barrio' } as const

export function createNav(parent: HTMLElement, handlers: NavHandlers) {
  if (!document.getElementById(styleId)) {
    const style = document.createElement('style')
    style.id = styleId
    style.textContent = css
    document.head.append(style)
  }
  const bar = document.createElement('div')
  bar.className = 'scene-nav'
  bar.setAttribute('role', 'group')
  bar.setAttribute('aria-label', navLabels.group)
  bar.hidden = true
  parent.append(bar)
  let shown = ''
  const buttons = new Map<NavTarget, HTMLButtonElement>()

  function chip(label: string, target: NavTarget | 'center') {
    const button = document.createElement('button')
    button.type = 'button'
    button.textContent = label
    if (target === 'center') { button.className = 'scene-nav-center'; button.setAttribute('aria-label', 'Centrar la cámara') }
    else { button.setAttribute('aria-pressed', 'false'); buttons.set(target, button) }
    button.addEventListener('click', () => (target === 'center' ? handlers.center() : handlers.go(target)))
    bar.append(button)
  }
  return {
    /** Chips for the open districts (in the order they were unlocked) and, with Trastevere, the bridge. */
    set(open: readonly District[], bridge: boolean) {
      const key = open.join(',') + (bridge ? '+b' : '')
      if (key === shown) return
      shown = key
      bar.replaceChildren()
      buttons.clear()
      bar.hidden = open.length < 2
      if (bar.hidden) return
      chip(navLabels.center, 'center')
      for (const id of open) chip(districtText[id], id)
      if (bridge) chip(navLabels.bridge, 'bridge')
    },
    active(target: NavTarget | undefined) {
      for (const [id, button] of buttons) button.setAttribute('aria-pressed', String(id === target))
    },
    hide(on: boolean) { bar.hidden = on || !shown || !buttons.size },
    dispose() { bar.remove() },
  }
}
