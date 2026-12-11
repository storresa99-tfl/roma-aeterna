// Hoja «Ajustes»: tema, avance rápido, modo ahorro de batería e instalación como aplicación.
import { installState, installText, offlineReady, updateReady } from '../pwa'
import { btn } from './format'
import { icon } from './icons'

export const settingsText = {
  theme: 'Tema oscuro',
  fastLimit: 'Años por avance rápido',
  saver: 'Modo ahorro de batería',
  saverNote: 'Máximo 30 imágenes por segundo, sin vida ambiental (pájaros, humo, nubes y agua animada) y menor resolución. Dura más la batería y va más fluido en móviles lentos.',
  app: 'Aplicación',
  install: 'Instalar',
  update: 'Actualizar a la versión nueva',
  updateNote: 'Hay una versión nueva lista. Al actualizar se recarga la página; tu partida está guardada.',
  offlineOn: 'Sin conexión: disponible. Puedes jugar sin internet.',
  offlineOff: 'Sin conexión: se activará tras la primera carga completa.',
}

export type SettingsView = { dark: boolean; saver: boolean; fastLimit: number; fastMax: number; photo?: boolean }

/** HTML de la hoja. Las acciones `data-change="theme|limit|saver"` y `data-action="install-app|update-app"` las atiende main.ts. */
export function settingsPanel(view: SettingsView): string {
  const state = installState()
  const canInstall = state === 'available'
  return `
    <label class="control check-control">${settingsText.theme} <input type="checkbox" data-change="theme" ${view.dark ? 'checked' : ''}></label>
    <label class="control">${settingsText.fastLimit} <input type="number" inputmode="numeric" min="1" max="${view.fastMax}" value="${view.fastLimit}" data-change="limit"></label>
    <label class="control check-control">${settingsText.saver} <input type="checkbox" data-change="saver" ${view.saver ? 'checked' : ''}></label>
    <p class="settings-note">${settingsText.saverNote}</p>
    ${view.photo ? btn('Modo foto', 'photo-mode', '', 'quiet', 'target') : ''}
    <section class="settings-app" aria-label="${settingsText.app}">
      <h3>${icon('download')}${settingsText.app}</h3>
      <p class="settings-note">${installText[state]}</p>
      ${canInstall ? btn(settingsText.install, 'install-app', '', 'primary', 'download') : ''}
      <p class="settings-note">${offlineReady() ? settingsText.offlineOn : settingsText.offlineOff}</p>
      ${updateReady() ? `<p class="settings-note">${settingsText.updateNote}</p>${btn(settingsText.update, 'update-app', '', 'quiet', 'upload')}` : ''}
    </section>`
}
