import { asVector, markFailed, clearFailures } from './painted'
import { dimensions } from './dimensions'
import { portrait, portraitIds, type PortraitId } from './portraits'
import { eventArt } from './events'
import { tacticArt, outcomeArt, type TacticArtId, type OutcomeArtId } from './tactics'
import { unitArt } from './units'
import { battleBackdrop } from '../battle-art'
import { buildingArt } from '../building-art'
import { icon, type Icon } from '../icons'
import type { BuildingKind } from '../../data/buildings'
import type { Era, Terrain, UnitCategory } from '../../game/contracts'

/** Solo interpreta claves locales inventariadas. Nunca se reinyecta HTML del archivo roto. */
export function vectorReplacement(key: string, label: string, tier = 0): string {
  if (!Object.hasOwn(dimensions, key)) return ''
  return asVector(() => {
    const [group, id] = key.split('/')
    if (!id) return buildingArt(group.split('-')[0] as BuildingKind, [1,2,5][tier] ?? 1, label)
    switch (group) {
      case 'icons': return icon((id === 'happiness' ? 'happy' : id) as Icon)
      case 'factions': case 'heroes':
        return portraitIds.includes(id as PortraitId) ? portrait(id as PortraitId) : ''
      case 'units': {
        const [type, age] = id.split('-')
        return unitArt(type as UnitCategory, Number(age) as Era)
      }
      case 'tactics': return tacticArt(id as TacticArtId)
      case 'outcomes': return outcomeArt(id as OutcomeArtId)
      case 'events': return eventArt(id)
      case 'battle': return id.startsWith('clash-') ? '' : battleBackdrop(id as Terrain)
      default: return ''
    }
  })
}

export function protectPictures(root: HTMLElement) {
  root.addEventListener('error', event => {
    const img = event.target
    if (img instanceof SVGImageElement && img.closest('.route-map')) {
      // La costa se carga solo si falla el fondo del mapa comercial.
      void import('../../data/geo').then(({geo}) => {
        if (!img.isConnected) return
        const land = document.createElementNS('http://www.w3.org/2000/svg', 'path')
        land.setAttribute('d',geo.land)
        land.setAttribute('fill-rule','evenodd')
        land.setAttribute('fill','#ddc595')
        land.setAttribute('stroke','#83623c')
        land.setAttribute('stroke-width','.5')
        img.replaceWith(land)
      }).catch(() => img.remove())
      return
    }
    if (!(img instanceof HTMLImageElement)) return
    const key = img.getAttribute('src')?.match(/(?:^|\/)art\/([\w/-]+)\.webp$/)?.[1]
    if (!key || !Object.hasOwn(dimensions, key)) return
    markFailed(key)
    // En el choque se mantiene el terreno que ya hay bajo la capa opcional.
    if (img.closest('.clash-paint')) { img.closest('.clash-paint')!.remove(); return }
    const holder = document.createElement('template')
    holder.innerHTML = vectorReplacement(key, img.alt, img.classList.contains('tier-2') ? 2 : img.classList.contains('tier-1') ? 1 : 0)
    const replacement = holder.content.querySelector('svg')
    if (!replacement) { img.remove(); return }
    if (img.matches('.war-emblem')) { img.remove(); return }
    if (img.parentElement?.matches('.war-art')) replacement.setAttribute('preserveAspectRatio','xMidYMid slice')
    replacement.classList.add(...Array.from(img.classList).filter(name=>name !== 'painted'))
    if (!img.alt) replacement.setAttribute('aria-hidden','true')
    if (img.closest('.tip-card')) replacement.classList.add('tip-bust')
    img.replaceWith(replacement)
  }, true)
  window.addEventListener('online',clearFailures)
}

