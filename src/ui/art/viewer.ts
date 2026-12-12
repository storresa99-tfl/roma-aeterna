import { icon } from '../icons'
import './gallery.css'

const frames = [
  '.hq-thumb', '.building-window .hero', '.militia-row .art-frame', '.unit-row .art-frame',
  '.hx-portrait', '.war-art', '.war-hero-img', '.event-art', '.campaign-banner', '.pframe.lg', '.war-used .art-frame',
].join(',')
const artOf = (box: Element) => box.querySelector<HTMLImageElement | SVGSVGElement>('img.painted,svg[viewBox]:not(.pict)')
const caption = (art: HTMLImageElement | SVGSVGElement) =>
  (art.getAttribute('alt') || art.getAttribute('aria-label') || art.querySelector('title')?.textContent || 'Ilustración').trim()

/** El marco conserva el recorte editorial. Solo se añade un control a ilustraciones independientes. */
export function prepareArt(root: HTMLElement) {
  for (const box of root.querySelectorAll<HTMLElement>(frames)) {
    if (box.closest('button, a, summary, [role=button], .art-preview') || box.querySelector('button, a, .art-preview')) continue
    const art = artOf(box)
    if (!art) continue
    if (box.matches('.war-art') && art instanceof SVGSVGElement) art.setAttribute('preserveAspectRatio','xMidYMid slice')
    box.removeAttribute('aria-hidden')
    box.classList.add('art-preview')
    const open = document.createElement('button')
    open.type = 'button'
    open.className = 'inspect-art'
    open.setAttribute('aria-haspopup','dialog')
    open.setAttribute('aria-label','Ampliar · ' + caption(art))
    open.innerHTML = icon('inspectArt')
    box.append(open)
  }
}

export function installArtViewer(game: HTMLElement, sheet: HTMLDialogElement) {
  const view = document.createElement('dialog')
  view.className = 'folio'
  view.setAttribute('aria-labelledby','folio-title')
  view.innerHTML = `<header><h2 id="folio-title"></h2>
    <button class="folio-close" type="button" aria-label="Cerrar ilustración" autofocus>${icon('close')}</button></header>
    <div class="folio-scroll" tabindex="0" role="region" aria-label="Detalle de la ilustración"><div></div></div>
    <footer><button type="button" class="folio-zoom" aria-pressed="false">Ampliar al doble</button></footer>`
  game.append(view)
  const frame = view.querySelector<HTMLElement>('.folio-scroll')!
  const paper = frame.firstElementChild as HTMLElement
  const zoom = view.querySelector<HTMLButtonElement>('.folio-zoom')!
  function reset(enlarge: boolean) {
    zoom.setAttribute('aria-pressed',String(enlarge))
    zoom.textContent = enlarge ? 'Ver completa' : 'Ampliar al doble'
    frame.classList.toggle('zoom',enlarge)
    frame.scrollLeft = (frame.scrollWidth-frame.clientWidth)/2
    frame.scrollTop = (frame.scrollHeight-frame.clientHeight)/2
  }
  zoom.onclick = () => reset(!frame.classList.contains('zoom'))
  view.querySelector<HTMLButtonElement>('.folio-close')!.onclick = () => view.close()
  view.onclick = e => { if (e.target === view) view.close() }
  view.onclose = () => paper.replaceChildren()
  sheet.addEventListener('close', () => { if (view.open) view.close() })
  sheet.addEventListener('click', e => {
    const opener = (e.target as Element).closest<HTMLButtonElement>('.inspect-art')
    if (!opener || view.open) return
    const art = artOf(opener.parentElement!)
    if (!art) return
    e.stopPropagation()
    const label = caption(art)
    view.querySelector('h2')!.textContent = label
    const full = new Image()
    full.alt = label
    full.draggable = false
    if (art instanceof HTMLImageElement) full.src = art.currentSrc || art.src
    else {
      // Un documento SVG aislado evita colisiones de gradientes, títulos y máscaras.
      const copy = art.cloneNode(true) as SVGSVGElement
      copy.setAttribute('preserveAspectRatio','xMidYMid meet')
      full.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(copy))
    }
    paper.replaceChildren(full)
    view.showModal()
    reset(false)
  })
}
