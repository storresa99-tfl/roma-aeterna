/* Carga diferida del mapa: el módulo del mapa y la geografía (≈250 kB) solo se descargan al abrir la hoja «Mapa».
 * Devuelve un controlador inmediato que reenvía las llamadas cuando el módulo ya está cargado. */
import type { MapAction, MapController, MapData, MapViewport } from './map-view'
import type { RegionId } from '../game/contracts'

export type { MapAction, MapController, MapData, MapViewport }

export function mountMap(container: HTMLElement, initial: MapData, onAction: (action: MapAction, value: string, extra?: string) => void, saved?: MapViewport): MapController {
  let real: MapController | undefined
  let gone = false
  let latest = initial
  let selected: { id: RegionId | null } | undefined
  let focus: { id: RegionId; zoom?: number } | undefined
  container.setAttribute('aria-busy', 'true')
  container.innerHTML = '<p class="map-loading" role="status">Cargando el mapa…</p>'
  void import('./map-view').then(module => {
    if (gone) return
    container.removeAttribute('aria-busy')
    container.innerHTML = ''
    real = module.mountMap(container, latest, onAction, saved)
    if (focus) real.focus(focus.id, focus.zoom)
    if (selected) real.select(selected.id)
  }).catch(() => {
    if (!gone) container.innerHTML = '<p class="map-loading" role="alert">No se pudo cargar el mapa. Comprueba la conexión.</p>'
  })
  return {
    // Sin módulo cargado se conserva el encuadre guardado (puede ser undefined: el llamante ya lo admite).
    viewport: () => (real?.viewport?.() ?? saved) as MapViewport,
    update: data => { latest = data; real?.update(data) },
    select: id => { selected = { id }; real?.select(id) },
    focus: (id, zoom) => { focus = { id, zoom }; real?.focus(id, zoom) },
    destroy: () => { gone = true; real?.destroy(); real = undefined },
  }
}
