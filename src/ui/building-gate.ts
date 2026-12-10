// Aviso «Construye X» para las páginas que dependen de un edificio (Academia, Senado, héroes, comercio…).
import type { BuildingKind } from '../data/buildings'
import { btn } from './format'

/** Cuadro de aviso con acceso directo al catálogo, centrado en el edificio que falta. */
export const buildNotice = (kind: BuildingKind, message: string, label: string) =>
  `<div class="notice building-gate"><p><strong>${message}</strong></p>${btn(label, 'catalog', kind, 'primary', 'build')}</div>`
